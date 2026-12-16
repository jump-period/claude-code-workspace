// 사용: node publish.js <스크린샷.png> [--confirm]
// --confirm 없이: 발행 설정 창만 열고 스크린샷을 찍는다(설정 확인용).
// --confirm: 최종 발행 버튼까지 누르고, 발행된 글 주소를 출력한다.
const { attach, fail } = require('./common');
(async () => {
  const shot = process.argv[2], confirm = process.argv.includes('--confirm');
  const { p, frame } = await attach();
  const f = frame();
  const dialogOpen = await f.locator('button[class*="confirm_btn"]').first().isVisible().catch(() => false);
  if (!dialogOpen) { await f.locator('button[class*="publish_btn"]').first().click(); await p.waitForTimeout(2000); }
  if (confirm) {
    await f.locator('button[class*="confirm_btn"]').first().click();
    await p.waitForURL(u => !/Redirect=Write|PostWriteForm|PostUpdateForm/.test(u.toString()), { timeout: 30000 }).catch(() => {});
    await p.waitForTimeout(4000);
    const v = p.url().match(/blogId=([^&]+).*logNo=(\d+)/) || p.url().match(/blog\.naver\.com\/([^/?]+)\/(\d+)/);
    console.log('PUBLISHED ' + (v ? `https://blog.naver.com/${v[1]}/${v[2]}` : p.url()));
  }
  await p.screenshot({ path: shot });
  process.exit(0);
})().catch(fail);
