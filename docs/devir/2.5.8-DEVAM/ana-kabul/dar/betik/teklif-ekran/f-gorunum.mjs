import { basla, T, F, UST, W, MODAL, satir, duz } from "./ortak.mjs";
const x = await basla("f"); const { o, api, store, post } = x;
try {
const masa = await post("/stock", { name:"Yemek Masası Meşe Kaplama Açılır 240 cm", code:"8690001000123", unit:"Adet", unitPrice: 1, salePrice:10000, vatRate:10, openingQty:10 });
const ayse = await o.cari("Ayşe Demir İnşaat Taahhüt Sanayi ve Ticaret Limited Şirketi", "customer", { phone: "0532 123 45 67", email:"a@b.test", address:"Uzun Sok. 5", city:"İzmir" });
const L = [{ itemId: masa.id, name:"Yemek Masası Meşe Kaplama Açılır 240 cm", unit:"Adet", qty: 8, unitPrice: 1234567.89, vatRate: 10, discountRate: 12.5, description:"240 × 90 cm, meşe, mat vernik" },{ name:"Montaj ve nakliye", qty:1, unitPrice:750.5, vatRate:20 }];
const t1 = await post("/offers", { kind:"offer", accountId: ayse, lines:L, paymentTerms:"Siparişte %30, teslimde kalan", note:"Fiyatlar 15 gün geçerlidir.\nMontaj dahildir." });
await post("/offers", { kind:"offer", party:{name:"Yıldız Mobilya", phone:"0500 111 22 33"}, currency:"USD", rate:"43,15", lines:L });
const r = await post("/offers", { kind:"offer", party:{name:"Retli"}, lines:[{name:"x", qty:1, unitPrice:1, vatRate:20}] }); await post(`/offers/${r.id}/reject`, { updatedAt:r.updatedAt });
await post("/offers", { kind:"offer", party:{name:"Eski"}, issueDate:"2026-09-01", validUntil:"2026-09-10", lines:[{name:"x", qty:1, unitPrice:1, vatRate:20}] });
const s1 = await post("/offers", { kind:"order", accountId: ayse, lines:L, deliveryDate:"2026-12-01" });
const page = await o.giris();
const tasma = async ad => { const v = await page.evaluate(() => { const m = [...document.querySelectorAll(".hof-modal-backdrop.is-visible .hof-modal")].pop(); const b = m.getBoundingClientRect(); const out = []; for (const n of m.querySelectorAll("button, input, select, td, th, h3, h4, small, p, strong, a, label")) { const r = n.getClientRects().length && n.getBoundingClientRect(); if (!r || !r.width) continue; let a = n.parentElement, kay = false; while (a && a !== m) { const s = getComputedStyle(a); if (/auto|scroll|hidden/.test(s.overflowX) && a.scrollWidth > a.clientWidth + 1) kay = true; a = a.parentElement; } if (!kay && (r.right > b.right + 1 || r.left < b.left - 1)) out.push(`${n.tagName}.${n.className} ${n.textContent.slice(0,30)} ${Math.round(r.right)}>${Math.round(b.right)}`); if (n.matches("input,select") && n.tagName==="INPUT" && n.scrollWidth > n.clientWidth + 2) out.push(`kutu dar: ${n.dataset.f||n.dataset.p} "${n.value}" ${n.scrollWidth}>${n.clientWidth}`); } return { modalKayma: m.scrollWidth - m.clientWidth, sayfa: document.documentElement.scrollWidth - innerWidth, out: out.slice(0,8) }; }); console.log(ad, JSON.stringify(v)); await o.shot(`f-${ad}`); };
for (const [w,h] of [[1366,768],[1024,768],[390,844]]) {
  await o.kapat(); await page.setViewportSize({ width:w, height:h }); await page.waitForTimeout(500);
  await page.evaluate(() => void window.HOF.offers.open({ kind:"offer", fresh:true })); await page.waitForSelector(`${T} tr[data-offer]`); await page.waitForTimeout(400); await tasma(`${w}-liste`);
  await page.evaluate(id => void window.HOF.offers.open({ id }), t1.id); await page.waitForSelector(`${T} .hof-offer-doc-lines`); await page.waitForTimeout(300); await tasma(`${w}-kart`);
  await page.click(`${T} [data-act="edit"]`); await page.waitForTimeout(900); await tasma(`${w}-form`);
  await page.evaluate(s => { const m = document.querySelector(s); m.scrollTop = m.scrollHeight; }, T); await page.waitForTimeout(200); await o.shot(`f-${w}-form-alt`);
  await page.click(`${T} .hof-actions [data-act="cancel-form"]`); await page.waitForSelector(`${T} [data-act="accept"]`); await page.click(`${T} [data-act="accept"]`); await page.waitForTimeout(500); await tasma(`${w}-kabul`); await o.kapat();
  await page.evaluate(id => void window.HOF.offers.open({ id }), s1.id); await page.waitForSelector(`${T} .hof-offer-doc-lines`); await page.waitForTimeout(300); await tasma(`${w}-siparis`);
}
} catch (e) { console.log("DÜŞTÜ", e.stack?.slice(0,900)); await o.shot("f-hata"); }
await x.bitir();
