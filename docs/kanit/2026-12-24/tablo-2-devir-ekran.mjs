// Tek seferlik ekran yürüyüşü: devredilmiş dosyanın Bilanço'su (H1-1, H1-3 birleşik: 2025 kârı 700, 2026 kârı 5.000, Ocak kârı 1.000).
const R = "/home/user/ofis---y-netimi/.claude/worktrees/agent-a719392e8b4cb7732/test/";
const { chromium } = await import(R + "../node_modules/playwright/index.mjs");
const { ROOT, boot, must, restart, takas } = await import(R + "fixtures/devir-d4b2-ortak.mjs");
const { ADMIN_PASSWORD, installPageClock } = await import(R + "helpers.mjs");
const at = d => ({ time: `${d}T10:00:00+03:00`, fixed: true });
let ctx = await boot({ now: at("2027-01-05") });
const kasa = (amount, date) => must("kasa", ctx.api.post("/api/workspace/cash", { kind: "in", amount: String(amount), method: "cash", date, description: "Danışmanlık" }));
await must("açılış", ctx.api.post("/api/workspace/cash/opening", { amount: "50.000", date: "2025-01-01" }));
await kasa(700, "2025-06-10"); await kasa(5000, "2026-06-10");
const { job } = await takas(ctx.api, { company: ROOT });
console.log("devir", job.state);
ctx = await restart(ctx, { now: at("2027-02-05") });
await kasa(1000, "2027-01-10");
const browser = await chromium.launch();
for (const [w, h] of [[1440, 1300], [390, 844]]) {
  const page = await (await browser.newContext({ viewport: { width: w, height: h }, locale: "tr-TR", timezoneId: "Europe/Istanbul" })).newPage();
  await installPageClock(page, ctx.app.config.now);
  await page.goto(ctx.server.base || ctx.server.url || ctx.server.origin);
  await page.fill("#hof-auth input[name=username]", "admin");
  await page.fill("#hof-auth input[name=password]", ADMIN_PASSWORD);
  await Promise.all([page.waitForEvent("load"), page.click('#hof-auth button[type="submit"]')]);
  await page.waitForFunction(() => window.HOF?.reportCenter);
  await page.waitForTimeout(1500);
  await page.evaluate(() => window.HOF.reportCenter.open("bilanco", { params: { preset: "", from: "2027-01-31", to: "2027-01-31" } }));
  await page.waitForTimeout(2500);
  await page.evaluate(() => { document.querySelector("select[name=bookType]")?.closest(".hof-modal")?.querySelector(".hof-modal-close")?.click(); });
  await page.waitForTimeout(500);
  await page.evaluate(() => { const b = document.querySelector(".hof-rc-table"); b.scrollTop = b.scrollHeight; b.scrollIntoView({ block: "end" }); });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `/root/destek-ortam/tablo-2/ekran-yeni/devir-bilanco-${w}.png` });
}
await browser.close();
await ctx.server.close();
