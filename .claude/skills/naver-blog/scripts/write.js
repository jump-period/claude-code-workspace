// 사용: node write.js <post.json> <스크린샷.png>
// post.json = {"title": "...", "body": ["첫 줄", "", "둘째 문단"], "image": "C:/.../a.png"(선택, 본문 맨 위)}
// 열린 새 글쓰기 화면에 제목·본문(·이미지)을 입력한다. 발행은 하지 않는다.
const fs = require('fs');
const { attach, closeHelp, fail } = require('./common');
(async () => {
  const post = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const { p, frame } = await attach();
  const f = frame();
  await closeHelp(f);
  await f.locator('.se-documentTitle .se-text-paragraph').first().click();
  await p.keyboard.type(post.title, { delay: 20 });
  await f.locator('.se-component.se-text .se-text-paragraph').first().click();
  for (let i = 0; i < post.body.length; i++) {
    if (post.body[i]) await p.keyboard.type(post.body[i], { delay: 10 });
    if (i < post.body.length - 1) await p.keyboard.press('Enter');
  }
  if (post.image) {
    await f.locator('.se-component.se-text .se-text-paragraph').first().click();
    await p.keyboard.press('Home');
    const [fc] = await Promise.all([p.waitForEvent('filechooser', { timeout: 15000 }), f.locator('button[data-name="image"]').first().click()]);
    await fc.setFiles(post.image);
    await p.waitForTimeout(6000);
  }
  await p.screenshot({ path: process.argv[3] });
  console.log('typed');
  process.exit(0);
})().catch(fail);
