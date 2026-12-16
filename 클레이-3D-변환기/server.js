// 클레이메이커 백엔드: 업로드한 사진을 fal.ai(Nano Banana Edit)로 클레이 3D 스타일로 변환한다.
const express = require('express');
const path = require('path');

// ── App init & config ────────────────────────
// 로컬에서는 같은 폴더의 .env를 읽는다 (Vercel에서는 대시보드 환경변수 사용)
try { process.loadEnvFile(path.join(__dirname, '.env')); } catch (_) { /* .env 없음: 시스템 환경변수 사용 */ }

const app = express();
const PORT = process.env.PORT || 3000;
const FAL_MODEL = 'fal-ai/nano-banana/edit';
const getFalKey = () => (process.env.FAL_KEY || '').trim();

const STYLES = {
  pastel: 'soft pastel pink and lavender clay, candy-like colors',
  vivid: 'bright vivid primary-colored play-dough, toy-like and cheerful',
  terracotta: 'warm terracotta and earthy orange-brown clay, handmade pottery feel',
  mint: 'fresh mint and teal clay, soda-like cool tones',
};

// ── In-memory store ──────────────────────────
let generations = []; // 최근 생성 기록 (메타데이터만, 재시작 시 초기화)
let nextId = 1;

// ── Middleware ───────────────────────────────
app.use(express.json({ limit: '25mb' })); // 최대 15MB 사진의 base64 data URL

// ── Helpers ──────────────────────────────────
function buildPrompt(styleId, intensity, smooth) {
  const clay = intensity < 35 ? 'subtle, lightly clay-like' : intensity < 70 ? 'clearly sculpted from clay' : 'heavily sculpted, chunky, exaggerated clay forms';
  const surface = smooth < 35 ? 'visible fingerprints and handmade tool marks' : smooth < 70 ? 'slightly textured matte surface' : 'very smooth, glossy polished surface';
  return [
    'Transform this photo into a 3D claymation / plasticine sculpture render.',
    'Keep the same composition, subjects, poses and recognizable features.',
    `Style: ${STYLES[styleId]}. Look: ${clay}, ${surface}.`,
    'Soft studio lighting, gentle shadows, shallow depth of field, cute stop-motion diorama aesthetic. No text.',
  ].join(' ');
}

async function callFal(imageDataUrl, prompt) {
  const res = await fetch(`https://fal.run/${FAL_MODEL}`, {
    method: 'POST',
    headers: { Authorization: `Key ${getFalKey()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, image_urls: [imageDataUrl], num_images: 1, output_format: 'png' }),
    signal: AbortSignal.timeout(180_000),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail || body).slice(0, 300);
    const err = new Error(`fal.ai ${res.status}: ${detail}`);
    err.status = res.status;
    throw err;
  }
  const url = body.images?.[0]?.url;
  if (!url) throw new Error('fal.ai 응답에 이미지가 없습니다.');
  return url;
}

// 결과 이미지를 data URL로 바꿔 돌려준다 (브라우저에서 바로 PNG 저장 가능하도록)
async function toDataUrl(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error('생성된 이미지를 내려받지 못했습니다.');
  const type = res.headers.get('content-type') || 'image/png';
  const buf = Buffer.from(await res.arrayBuffer());
  return `data:${type};base64,${buf.toString('base64')}`;
}

// ── API routes ───────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({ success: true, data: { falKeyConfigured: !!getFalKey(), model: FAL_MODEL } });
});

app.get('/api/generations', (_req, res) => {
  res.json({ success: true, data: generations });
});

app.post('/api/clay', async (req, res) => {
  const { image, styleId = 'pastel', intensity = 60, smooth = 50 } = req.body || {};

  if (!getFalKey()) {
    return res.status(500).json({ success: false, message: '서버에 FAL_KEY가 설정되지 않았어요. .env 파일을 확인해 주세요.' });
  }
  if (typeof image !== 'string' || !/^data:image\/(png|jpe?g|webp|gif);base64,/.test(image)) {
    return res.status(400).json({ success: false, message: 'image는 이미지 data URL이어야 해요.' });
  }
  if (!STYLES[styleId]) {
    return res.status(400).json({ success: false, message: `알 수 없는 스타일: ${styleId}` });
  }
  const k = Number(intensity), s = Number(smooth);
  if (![k, s].every((v) => Number.isFinite(v) && v >= 0 && v <= 100)) {
    return res.status(400).json({ success: false, message: 'intensity·smooth는 0~100 사이 숫자여야 해요.' });
  }

  try {
    const started = Date.now();
    const prompt = buildPrompt(styleId, k, s);
    const falUrl = await callFal(image, prompt);
    const result = await toDataUrl(falUrl);
    const record = { id: nextId++, styleId, intensity: k, smooth: s, falUrl, ms: Date.now() - started, createdAt: Date.now() };
    generations = [record, ...generations].slice(0, 50);
    res.status(201).json({ success: true, data: { ...record, image: result } });
  } catch (err) {
    console.error('[clay]', err.message);
    const message = err.status === 401 || err.status === 403
      ? 'fal.ai API 키가 올바르지 않아요.'
      : err.name === 'TimeoutError'
        ? 'AI 생성 시간이 너무 오래 걸렸어요. 다시 시도해 주세요.'
        : 'AI 이미지 생성에 실패했어요. 잠시 후 다시 시도해 주세요.';
    res.status(502).json({ success: false, message });
  }
});

// ── Static / SPA fallback (Express 5 문법) ────
// 폴더 전체를 정적 서빙하지 않는다 (.env·server.js 노출 방지)
app.get('/{*splat}', (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// ── Error handler ────────────────────────────
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ success: false, message: '사진이 너무 커요. 15MB 이하로 올려 주세요.' });
  }
  console.error(err);
  res.status(500).json({ success: false, message: 'Internal server error' });
});

// Local: 서버 시작 / Vercel: app export
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    if (!getFalKey()) console.warn('⚠️  FAL_KEY가 없습니다. .env에 FAL_KEY=... 를 넣어 주세요.');
  });
}
module.exports = app;
