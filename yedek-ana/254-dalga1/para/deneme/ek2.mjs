import { ac, chromium, ADMIN_PASSWORD } from "../ortak.mjs";
const d = await ac("2026-12-01"); await d.tablo([["D-100", "Deniz Kendi", "0500 000 00 01"]]); const C = await d.cari("Deniz Kendi"); await d.fatura(C, "2026-12-01", 3, 300, { rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } });
const br = await chromium().launch(); const p = await br.newPage({ viewport: { width: 1440, height: 950 }, locale: "tr-TR" }); p.setDefaultTimeout(8000);
await p.goto(d.s.base); await p.fill("#hof-auth input[name=username]", "admin"); await p.fill("#hof-auth input[name=password]", ADMIN_PASSWORD); await Promise.all([p.waitForEvent("load"), p.click('#hof-auth button[type="submit"]')]); await p.waitForSelector(".dynamic-table tbody tr");
console.log(await p.$$eval("button, a, [role=button]", l => l.filter(b => /Taksitler|Cari\s*$/.test(b.textContent)).map(b => b.outerHTML.slice(0, 300))));
for (const m of ["Taksitler", "Cari"]) { await p.locator("button:visible, a:visible").filter({ hasText: new RegExp(`${m}\\s*\\d*\\s*$`) }).first().click(); await p.waitForTimeout(1500); await p.screenshot({ path: `resim/m-${m}.png` });
console.log(m, (await p.$eval(".hof-modal-backdrop.is-visible tbody tr", r => r.outerHTML)).slice(0, 1500)); await p.keyboard.press("Escape"); await p.waitForTimeout(500); }
await br.close(); await d.kapat();
