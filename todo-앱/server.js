const express = require('express');
const path = require('path');
const fs = require('fs');
const { Pool } = require('pg');

// ── App init & config ────────────────────────
// 로컬: .env 의 DATABASE_URL 을 읽음 / Vercel: 프로젝트 환경변수 사용
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(envPath);
}

const app = express();
const PORT = process.env.PORT || 3000;

// Supabase Transaction Pooler(6543) 연결. 서버리스라 연결 수는 작게 유지
const pool = new Pool({
  connectionString: (process.env.DATABASE_URL || '').trim(),
  ssl: { rejectUnauthorized: false },
  max: 3,
});

// 테이블이 없으면 처음 한 번 만든다
let ready = null;
const ensureTable = () => {
  if (!ready) {
    ready = pool.query(`
      CREATE TABLE IF NOT EXISTS todos (
        id         SERIAL PRIMARY KEY,
        text       TEXT NOT NULL,
        done       BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `).catch(err => { ready = null; throw err; });
  }
  return ready;
};

const cleanText = v => (typeof v === 'string' ? v.trim().slice(0, 500) : '');
const parseId = v => (/^\d+$/.test(v) ? Number(v) : null);

// ── Middleware ───────────────────────────────
app.use(express.json());
// 정적 파일은 index.html 만 공개 (.env·server.js 등이 새지 않도록)
app.get('/', (_req, res) => res.sendFile(path.join(__dirname, 'index.html')));

app.use('/api', async (_req, _res, next) => {
  try { await ensureTable(); next(); } catch (err) { next(err); }
});

// ── API routes ───────────────────────────────
// GET /api/todos → 전체 목록 (오래된 순)
app.get('/api/todos', async (_req, res, next) => {
  try {
    const { rows } = await pool.query('SELECT id, text, done FROM todos ORDER BY id');
    res.json({ success: true, data: rows });
  } catch (err) { next(err); }
});

// POST /api/todos { text } → 새 할 일
app.post('/api/todos', async (req, res, next) => {
  try {
    const text = cleanText(req.body?.text);
    if (!text) return res.status(400).json({ success: false, message: '할 일을 입력해 주세요' });
    const { rows } = await pool.query(
      'INSERT INTO todos (text) VALUES ($1) RETURNING id, text, done', [text]);
    res.status(201).json({ success: true, data: rows[0] });
  } catch (err) { next(err); }
});

// PATCH /api/todos/:id { text?, done? } → 수정 / 완료 토글
app.patch('/api/todos/:id', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ success: false, message: '잘못된 ID예요' });

    const { text, done } = req.body || {};
    const newText = text === undefined ? null : cleanText(text);
    if (newText === '') return res.status(400).json({ success: false, message: '내용이 비어 있어요' });
    if (done !== undefined && typeof done !== 'boolean') {
      return res.status(400).json({ success: false, message: 'done 값이 올바르지 않아요' });
    }

    const { rows } = await pool.query(
      `UPDATE todos SET text = COALESCE($2, text), done = COALESCE($3, done)
       WHERE id = $1 RETURNING id, text, done`,
      [id, newText, done ?? null]);
    if (!rows.length) return res.status(404).json({ success: false, message: '할 일을 찾을 수 없어요' });
    res.json({ success: true, data: rows[0] });
  } catch (err) { next(err); }
});

// DELETE /api/todos/:id → 삭제
app.delete('/api/todos/:id', async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (id === null) return res.status(400).json({ success: false, message: '잘못된 ID예요' });
    const { rowCount } = await pool.query('DELETE FROM todos WHERE id = $1', [id]);
    if (!rowCount) return res.status(404).json({ success: false, message: '할 일을 찾을 수 없어요' });
    res.json({ success: true });
  } catch (err) { next(err); }
});

// DELETE /api/todos?done=true → 완료 항목 일괄 삭제
app.delete('/api/todos', async (req, res, next) => {
  try {
    if (req.query.done !== 'true') return res.status(400).json({ success: false, message: 'done=true 가 필요해요' });
    const { rowCount } = await pool.query('DELETE FROM todos WHERE done = TRUE');
    res.json({ success: true, deleted: rowCount });
  } catch (err) { next(err); }
});

app.use('/api', (_req, res) => res.status(404).json({ success: false, message: 'Not found' }));

// ── Error handler ────────────────────────────
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ success: false, message: '서버 오류가 발생했어요' });
});

// Local: 서버 시작 / Vercel: app export
if (require.main === module) {
  app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
}
module.exports = app;
