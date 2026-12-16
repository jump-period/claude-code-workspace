// 사용: node open.js <프로필폴더>
// 원격 디버깅 포트 9333으로 Chrome을 띄우고, 로그인을 기다린 뒤 새 글쓰기 화면을 연다. 창을 닫을 때까지 계속 실행된다.
const { pw, log, fail, closeHelp } = require('./common');
(async () => {
  const ctx = await pw.chromium.launchPersistentContext(process.argv[2], {
    headless: false, channel: 'chrome', viewport: null, locale: 'ko-KR',
    args: ['--remote-debugging-port=9333', '--start-maximized'],
  });
  const p = ctx.pages()[0] || await ctx.newPage();
  const loggedIn = async () => (await ctx.cookies('https://www.naver.com')).some(c => c.name === 'NID_AUT');
  if (!(await loggedIn())) {
    await p.goto('https://nid.naver.com/nidlogin.login?url=' + encodeURIComponent('https://blog.naver.com/MyBlog.naver'));
    log('LOGIN_NEEDED');
    while (!(await loggedIn())) await new Promise(r => setTimeout(r, 2000));
    log('LOGGED_IN');
  }
  await p.goto('https://blog.naver.com/MyBlog.naver');
  await p.waitForTimeout(2500);
  const m = p.url().match(/blog\.naver\.com\/([A-Za-z0-9_-]+)/);
  const blogId = m && !/MyBlog|PostList/.test(m[1]) ? m[1] : null;
  log('BLOG_ID ' + blogId);
  await p.goto(blogId ? `https://blog.naver.com/${blogId}?Redirect=Write` : 'https://blog.naver.com/GoBlogWrite.naver');
  await p.waitForTimeout(5000);
  const f = p.frame({ name: 'mainFrame' });
  if (f) await closeHelp(f);
  log('WRITE_READY ' + p.url());
  ctx.on('close', () => process.exit(0));
})().catch(fail);
