// 사용: FAL_KEY 환경변수 설정 후 node gen-image.js "<영어 프롬프트>" <저장경로.png> [가로세로비, 기본 4:3]
// fal.ai Nano Banana로 이미지 1장을 만든다.
const fs = require('fs');
(async () => {
  const [prompt, out, ratio = '4:3'] = process.argv.slice(2);
  if (!process.env.FAL_KEY) throw new Error('FAL_KEY 환경변수가 없습니다');
  const r = await fetch('https://fal.run/fal-ai/nano-banana', {
    method: 'POST',
    headers: { Authorization: 'Key ' + process.env.FAL_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, num_images: 1, aspect_ratio: ratio }),
  });
  const j = await r.json();
  const url = j.images && j.images[0] && j.images[0].url;
  if (!url) throw new Error('생성 실패: ' + JSON.stringify(j).slice(0, 300));
  fs.writeFileSync(out, Buffer.from(await (await fetch(url)).arrayBuffer()));
  console.log('saved ' + out);
})().catch(e => { console.error('ERR ' + e.message); process.exit(1); });
