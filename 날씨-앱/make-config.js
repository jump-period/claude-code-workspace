// .env 의 OPENWEATHER_API_KEY 를 읽어 브라우저용 config.js 를 만듭니다.
// 사용법: 날씨-앱 폴더에서  node make-config.js
// (config.js 는 키가 들어 있으므로 .gitignore 로 깃에서 제외됩니다)
const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '.env');
if (!fs.existsSync(envPath)) {
  console.error('❌ .env 파일이 없어요. OPENWEATHER_API_KEY=... 를 넣은 .env 를 만들어 주세요.');
  process.exit(1);
}

const env = {};
for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
  const m = line.match(/^\s*([\w.]+)\s*=\s*(.*?)\s*$/);
  if (m && !line.trim().startsWith('#')) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
}

const key = env.OPENWEATHER_API_KEY;
if (!key || key.includes('여기에')) {
  console.error('❌ .env 에 OPENWEATHER_API_KEY 값이 비어 있어요.');
  process.exit(1);
}

fs.writeFileSync(
  path.join(__dirname, 'config.js'),
  `// 자동 생성 파일 — 직접 수정하지 말고 .env 를 고친 뒤 node make-config.js 를 다시 실행하세요.\nwindow.OPENWEATHER_API_KEY = ${JSON.stringify(key)};\n`
);
console.log('✅ config.js 를 만들었어요. 이제 index.html 을 열면 실제 날씨가 나옵니다.');
