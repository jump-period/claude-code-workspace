const express = require('express');
const path = require('path');
const fs = require('fs');

// ── App init & config ────────────────────────
// 로컬: .env 의 OPENWEATHER_API_KEY 를 읽음 / Vercel: 프로젝트 환경변수 사용
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(envPath);
}

const app = express();
const PORT = process.env.PORT || 3000;
const OWM_BASE = 'https://api.openweathermap.org/data/2.5';
const ALLOWED_ENDPOINTS = new Set(['weather', 'forecast', 'air_pollution']);
const getApiKey = () => (process.env.OPENWEATHER_API_KEY || '').trim();

// ── Middleware ───────────────────────────────
app.use(express.json());
// 정적 파일은 index.html 만 공개 (.env·server.js 등이 새지 않도록)
app.get('/', (_req, res) => res.sendFile(path.join(__dirname, 'index.html')));

// ── API routes ───────────────────────────────
// GET /api/weather/:endpoint?lat=..&lon=..  → OpenWeather 프록시 (키는 서버에서만 붙임)
app.get('/api/weather/:endpoint', async (req, res) => {
  try {
    const { endpoint } = req.params;
    if (!ALLOWED_ENDPOINTS.has(endpoint)) {
      return res.status(404).json({ success: false, message: '지원하지 않는 날씨 정보예요' });
    }

    const lat = Number(req.query.lat);
    const lon = Number(req.query.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
      return res.status(400).json({ success: false, message: '위도·경도 값이 올바르지 않아요' });
    }

    const apiKey = getApiKey();
    if (!apiKey) {
      return res.status(500).json({ success: false, message: '서버에 날씨 API 키가 설정되지 않았어요' });
    }

    const qs = new URLSearchParams({ lat, lon, appid: apiKey, units: 'metric', lang: 'kr' });
    const upstream = await fetch(`${OWM_BASE}/${endpoint}?${qs}`);

    if (!upstream.ok) {
      const messages = {
        401: '서버의 날씨 API 키가 유효하지 않아요',
        429: 'API 호출 한도를 넘었어요. 잠시 후 다시 시도해 주세요.',
      };
      return res.status(upstream.status === 401 ? 502 : upstream.status).json({
        success: false,
        message: messages[upstream.status] || `날씨 정보를 불러오지 못했어요 (${upstream.status})`,
      });
    }

    res.set('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=600');
    res.json({ success: true, data: await upstream.json() });
  } catch (err) {
    console.error(err);
    res.status(502).json({ success: false, message: '날씨 서버에 연결하지 못했어요' });
  }
});

// ── SPA fallback (Express 5 문법) ─────────────
app.get('/{*splat}', (req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ success: false, message: 'Not found' });
  }
  res.sendFile(path.join(__dirname, 'index.html'));
});

// ── Error handler ────────────────────────────
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ success: false, message: 'Internal server error' });
});

// Local: 서버 시작 / Vercel: app export
if (require.main === module) {
  app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
}
module.exports = app;
