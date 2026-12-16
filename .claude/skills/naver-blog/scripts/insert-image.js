// 사용: node insert-image.js <blogId> <logNo> <이미지경로> <스크린샷.png>
// 이미 발행한 글의 수정 화면을 열고 본문 맨 위에 이미지를 넣는다. 발행은 하지 않는다.
const { attach, closeHelp, fail } = require('./common');
(async () => {
  const [blogId, logNo, img, shot] = process.argv.slice(2);
  const { p, frame } = await attach();
  await p.goto(`https://blog.naver.com/PostUpdateForm.naver?blogId=${blogId}&logNo=${logNo}`);
  await p.waitForTimeout(5000);
  const f = frame();
  await closeHelp(f);
  await f.locator('.se-component.se-text .se-text-paragraph').first().click();
  await p.keyboard.press('Home');
  const [fc] = await Promise.all([p.waitForEvent('filechooser', { timeout: 15000 }), f.locator('button[data-name="image"]').first().click()]);
  await fc.setFiles(img);
  await p.waitForTimeout(6000);
  await p.screenshot({ path: shot });
  console.log('images in editor:', await f.locator('.se-component.se-image').count());
  process.exit(0);
})().catch(fail);
