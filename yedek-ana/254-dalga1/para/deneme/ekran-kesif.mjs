import { ac, chromium, ADMIN_PASSWORD } from "../ortak.mjs";
const d = await ac("2026-12-01"); await d.tablo([["D-100", "Deniz Kendi", "0500 000 00 01"], ["D-101", "Başka Kişi", "0500 000 00 02"]]);
const C = await d.cari("Deniz Kendi", { caseKey: "D-100", caseTitle: "D-100 · Deniz Kendi" }); const f = await d.fatura(C, "2026-12-01", 3, 300, { rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } });
const br = await chromium().launch(); const p = await br.newPage({ viewport: { width: 1440, height: 950 }, locale: "tr-TR", timezoneId: "Europe/Istanbul" }); const fs = await import("node:fs"); fs.mkdirSync("resim", { recursive: true });
await p.goto(d.s.base); await p.fill("#hof-auth input[name=username]", "admin"); await p.fill("#hof-auth input[name=password]", ADMIN_PASSWORD); await Promise.all([p.waitForEvent("load"), p.click('#hof-auth button[type="submit"]')]);
await p.waitForSelector(".dynamic-table tbody tr"); await p.waitForTimeout(1500); await p.screenshot({ path: "resim/k1.png" });
console.log(await p.$$eval("button, a", l => l.filter(b => b.offsetParent).map(b => (b.innerText || b.title || b.ariaLabel || "").trim().replace(/\s+/g, " ")).filter(Boolean).slice(0, 90).join(" | ")));
await p.locator(".dynamic-table tbody tr", { hasText: "D-100" }).first().click(); await p.waitForTimeout(1200); await p.screenshot({ path: "resim/k2.png" });
await br.close(); await d.kapat();
