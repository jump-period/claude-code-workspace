// 공용: 9333 포트로 열린 블로그 창에 붙는다.
const pw = require('playwright');
exports.pw = pw;
exports.attach = async () => {
  const b = await pw.chromium.connectOverCDP('http://127.0.0.1:9333');
  const p = b.contexts()[0].pages().find(x => x.url().includes('naver.com')) || b.contexts()[0].pages()[0];
  return { b, p, frame: () => p.frame({ name: 'mainFrame' }) || p.mainFrame() };
};
exports.closeHelp = async (f) => {
  const c = f.locator('.se-help-panel-close-button, button[class*="help"][class*="close"]').first();
  if (await c.count() && await c.isVisible()) await c.click();
};
exports.log = (m) => console.log(new Date().toTimeString().slice(0, 8) + ' ' + m);
exports.fail = (e) => { console.error('ERR ' + e.message.split('\n')[0]); process.exit(1); };
