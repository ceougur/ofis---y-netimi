import { createRequire } from 'module';
const require = createRequire('/home/user/ofis---y-netimi/.claude/worktrees/agent-a44ebfb9d24b223d9/package.json');
const { chromium } = require('playwright');
export const URL = process.env.URL;
export const SAAT = process.env.SAAT;
export async function ac() {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.clock.install({ time: new Date(SAAT) });
  const istekler = [];
  page.on('request', r => { if (r.url().includes('/api/')) istekler.push(r.method() + ' ' + r.url().replace(URL, '') + (r.postData() ? ' ' + r.postData().slice(0, 600) : '')); });
  await page.goto(URL);
  await page.waitForTimeout(1500);
  return { browser, ctx, page, istekler };
}
export async function giris(page) {
  const u = page.locator('input[type=text], input[name=username], input#username').first();
  await u.fill('admin');
  await page.locator('input[type=password]').first().fill(process.env.PAROLA);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(2500);
}
export async function oturum() {
  const o = await ac();
  await giris(o.page);
  return o;
}
export async function menu(page, ad) {
  await page.locator('nav, aside').getByText(ad, { exact: true }).first().click();
  await page.waitForTimeout(1500);
}
export async function metin(page, n = 4000) { return (await page.locator('body').innerText()).slice(0, n); }
export const MODAL = '.modal.is-visible, [role=dialog]';
export const ust = (page) => page.locator('.hof-modal-backdrop.is-visible section.hof-modal').last();
export async function alanlar(loc) {
  return loc.locator('input,select,textarea').evaluateAll(es => es.filter(e=>e.offsetParent).map(e => `${e.tagName} name=${e.name} id=${e.id} type=${e.type} ph=${e.placeholder} lbl=${(e.labels&&e.labels[0]?e.labels[0].innerText:'').slice(0,40)} val=${e.value}` + (e.tagName==='SELECT'? ' OPTS=' + [...e.options].map(o=>o.text).join('|') : '')).join('\n'));
}
export async function api(page, method, path, body) {
  return page.evaluate(async ([m, p, b]) => {
    const sep = p.includes('?') ? '&' : '?';
    const r = await fetch(p + sep + 'hofCompany=sirket-001', { method: m, headers: { 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined });
    return { status: r.status, text: await r.text() };
  }, [method, path, body]);
}
