// DK-K1 (b): arşiv şeridinin görünümü — programın GERÇEK CSS'i (index.html sırası) + GERÇEK HOF.outputButton (hof-core.js) + seritKur'un işaretlemesi
// (hof-devir.js 503–529, t253-k1). 1366 / 390 px, kısa / uzun şirket adı; şeritteki 'Devir Raporu - PDF' ile komşusu ve bir rapor ekranının 'PDF'i
// (hof-overview.js exportButtons işaretlemesi) hesaplanmış stilde karşılaştırılır. Kullanım: node serit-gorunum.mjs <ağaç> <çıktı klasörü>
import path from "node:path";
import fs from "node:fs";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
const [agac, out] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const a = rel => pathToFileURL(path.join(agac, "client", rel)).href;
const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8">${["assets/app-8cf49bb5a6.css", "assets/hukuk-ofisi-enhancements.css", "assets/hof-ui.css", "assets/hof-devir.css"].map(h => `<link rel="stylesheet" href="${a(h)}">`).join("")}<script src="${a("assets/hof-core.js")}"></script></head><body><main style="padding:16px"><div class="hof-rep-export" role="group" aria-label="Dışa aktar" id="rapor-ornek"></div></main></body></html>`;
const file = path.join(out, "serit.html");
fs.writeFileSync(file, html);
const browser = await chromium.launch();
const sonuc = [];
for (const [vw, ad] of [[1366, "001 · Örnek Ofis"], [390, "001 · Örnek Ofis"], [1366, "001 · Çok Uzun Adlı Mali Müşavirlik ve Danışmanlık Hizmetleri Limited Şirketi Kadıköy Şubesi"], [390, "001 · Çok Uzun Adlı Mali Müşavirlik ve Danışmanlık Hizmetleri Limited Şirketi Kadıköy Şubesi"]]) {
  const page = await browser.newPage({ viewport: { width: vw, height: 700 }, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(file).href);
  const r = await page.evaluate(ad => {
    const HOF = window.HOF;
    const esc = HOF.esc;
    document.getElementById("rapor-ornek").innerHTML = HOF.outputButton({ kind: "pdf", href: "/x.pdf", what: "Cari Bakiye", attrs: 'target="_blank" rel="noopener"' }) + HOF.outputButton({ kind: "xlsx", href: "/x.xlsx", what: "Cari Bakiye", attrs: "download" });
    const bar = HOF.el("div", { id: "hof-archive-bar", class: "hof-devir-arsiv-serit", role: "status", "data-archive-bar": "" },
      `<b>${esc("2026")} Arşivi — Yalnız Görüntüleme</b><span data-archive-company>${esc(ad)}</span><span data-archive-cutoff>Son İşlem Tarihi 31.12.2026</span><span data-archive-renewed>Devir Yenilendi 05.01.2027 10:00</span><span class="hof-devir-arsiv-uyari" data-archive-warning hidden></span><a class="hof-button hof-button-small" href="/" data-working-year>Çalışma Yılına Dön</a>`);
    document.body.prepend(bar);
    document.documentElement.classList.add("hof-has-archive-bar");
    const q = new URLSearchParams({ company: "sirket-001", year: "2026" });
    bar.querySelector("[data-working-year]")?.insertAdjacentHTML("beforebegin", HOF.outputButton({ kind: "pdf", label: "Devir Raporu - PDF", href: `/api/admin/devir/rapor.pdf?${q.toString()}`, tip: "Bu yılın Devir Raporu PDF olarak açılır", attrs: 'target="_blank" rel="noopener" data-archive-devir-rapor' }));
    document.documentElement.style.setProperty("--hof-arsiv-serit", `${Math.ceil(bar.getBoundingClientRect().height)}px`);
    const st = n => { const s = getComputedStyle(n); const b = n.getBoundingClientRect(); return { metin: n.textContent.trim(), aile: s.fontFamily.split(",")[0], punto: s.fontSize, kalinlik: s.fontWeight, yuk: Math.round(b.height), ust: Math.round(b.top), sol: Math.round(b.left), sag: Math.round(b.right), radius: s.borderTopLeftRadius, zemin: s.backgroundColor, renk: s.color, cerceve: `${s.borderTopWidth} ${s.borderTopStyle} ${s.borderTopColor}`, ml: s.marginLeft }; };
    const link = bar.querySelector("[data-archive-devir-rapor]");
    return { serit: Math.round(bar.getBoundingClientRect().height), belge: document.documentElement.scrollWidth, href: link.getAttribute("href"), aria: link.getAttribute("aria-label"), title: link.getAttribute("title"), target: link.getAttribute("target"), adet: bar.querySelectorAll("[data-archive-devir-rapor]").length, devir: st(link), komsu: st(bar.querySelector("[data-working-year]")), raporPdf: st(document.querySelector("#rapor-ornek .is-pdf")) };
  }, ad);
  const ad2 = `${vw}-${ad.length > 30 ? "uzun" : "kisa"}`;
  await page.screenshot({ path: path.join(out, `serit-${ad2}.png`), clip: { x: 0, y: 0, width: vw, height: Math.min(700, r.serit + 80) } });
  sonuc.push({ durum: ad2, ...r });
  await page.close();
}
await browser.close();
fs.writeFileSync(path.join(out, "serit-gorunum.json"), JSON.stringify(sonuc, null, 1));
for (const s of sonuc) console.log(JSON.stringify(s));
