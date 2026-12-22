import { chromium, startTestServer, loginAdmin, yukle, giris, gun, iste } from "./ortak.mjs";
const sv = await startTestServer(), br = await chromium().launch(); try { const a = await loginAdmin(sv);
  await yukle(a, { "PORTFÖY": [["TARİH", "TİP", "MÜLK SAHİBİ", "TELEFON", "ADRES"], [gun(-1), "DAİRE", "", "0500 111 22 33", "Lale Sokak 12"], [gun(-2), "VİLLA", "Örnek Sahip", "", ""]] });
  const p = await (await br.newContext({ viewport: { width: 1500, height: 900 }, locale: "tr-TR" })).newPage(); p.setDefaultTimeout(8000); await giris(p, sv.base);
  await p.locator(".dynamic-table tbody tr").first().click(); await p.waitForSelector(".detail-title");
  console.log(await p.$$eval("button", l => l.filter(b => b.offsetParent).map(b => `${b.className}|${b.innerText.replace(/\s+/g, " ").trim()}|${b.title}`).join("\n")));
  await p.locator(".detail-panel button", { hasText: "Tahsilat" }).first().click().catch(e => console.log("yok", e.message.split("\n")[0])); await p.waitForSelector(".hof-modal-backdrop.is-visible"); console.log((await p.innerText(".hof-modal-backdrop.is-visible")).slice(0, 900)); console.log(await p.$$eval(".hof-modal-backdrop.is-visible input", l => l.map(i => `${i.name}=${i.value}`).join(" · ")));
} catch (e) { console.log("HATA", e.message.slice(0, 500)); } finally { await br.close(); await sv.close(); }
