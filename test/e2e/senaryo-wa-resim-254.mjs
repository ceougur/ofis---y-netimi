// 2.5.4 MI-2 EKRANDAN — seçilen resimler ve işaretlenen kart bilgileri TEK görselde WhatsApp'a (iş emri: docs/devir/2.5.4-DEVAM/waresim-girdi.md §5; hücre numaraları orada).
// Beklenen ölçü ve yerler programdan değil, onaylı dizgiden (test/fixtures/wa-resim-dizgi-254.mjs) hesaplanır; yapışan görsel sahte sohbette Ctrl+V ile alınıp piksel piksel okunur.
// Sahte sohbet (web.whatsapp.com yönlendirilir) gerçeğinin kısıtlarını taşır (ders 61): adreste yalnız phone kabul eder, adresten resim almaz, kendiliğinden göndermez.
// Ofis ağı adresi: deneme sunucusu yalnız 127.0.0.1 dinler; makinenin ağ adresinde düz TCP aktarıcı açılır → http, güvenli bağlam değil, navigator.clipboard yok.
// Saat bugünün sabahına alınır (ders 13, 22); lisans servisi yok (ders 30); en üstteki pencere (ders 39). DEPO=<kopya> ile başka kod kopyasına karşı koşulur
// (t254-taban: kartta seçim kutusu yok → kırmızı). Görüntüler test/e2e/artifacts/senaryo-wa-resim-254/ (CIKTI=<klasör> ile değişir).
// Çalıştırma: node test/e2e/senaryo-wa-resim-254.mjs   (CI listesine eklenecek)
import "../fixtures/surec-saati-sabah.mjs";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { deflateSync, crc32 as zlibCrc } from "node:zlib";
import { chromium } from "playwright";
import { kaynak, yerlestir } from "../fixtures/wa-resim-dizgi-254.mjs";

process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.DEPO ? path.resolve(process.env.DEPO) : path.resolve(HERE, "..", "..");
const { startTestServer, loginAdmin, createUser, installPageClock, ADMIN_PASSWORD } = await import(pathToFileURL(path.join(ROOT, "test/helpers.mjs")).href);
const { makeArchive } = await import(pathToFileURL(path.join(ROOT, "test/devir-d2-yardimci.mjs")).href);
const OUT = process.env.CIKTI ? path.resolve(process.env.CIKTI) : path.join(HERE, "artifacts", "senaryo-wa-resim-254");
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const MODAL = ".hof-modal-backdrop.is-visible";
const TOP = `${MODAL}:nth-last-child(1 of ${MODAL})`;
const PEN = ".hof-doc-share-modal";
let passed = 0;
let failed = 0;
const hatalar = [];
const ok = (cond, what) => {
  if (cond) passed += 1;
  else {
    failed += 1;
    hatalar.push(what);
  }
  console.log(`  ${cond ? "✓" : "✗"} ${what}`);
  return Boolean(cond);
};
const es = (gelen, beklenen, what) => ok(JSON.stringify(gelen) === JSON.stringify(beklenen), `${what}${JSON.stringify(gelen) === JSON.stringify(beklenen) ? "" : ` — gelen ${JSON.stringify(gelen)}, beklenen ${JSON.stringify(beklenen)}`}`);

// ---------- Resimler ----------
const crcTablo = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = zlibCrc || (buf => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTablo[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
});
function png(w, h, renk) {
  const ham = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) ham.set(renk(x / (w - 1), y / (h - 1)), y * (w * 3 + 1) + 1 + x * 3);
  const parca = (tur, veri) => {
    const govde = Buffer.concat([Buffer.from(tur, "latin1"), veri]);
    const boy = Buffer.alloc(4);
    const son = Buffer.alloc(4);
    boy.writeUInt32BE(veri.length);
    son.writeUInt32BE(crc(govde) >>> 0);
    return Buffer.concat([boy, govde, son]);
  };
  const baslik = Buffer.alloc(13);
  baslik.writeUInt32BE(w, 0);
  baslik.writeUInt32BE(h, 4);
  baslik.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), parca("IHDR", baslik), parca("IDAT", deflateSync(ham, { level: 1 })), parca("IEND", Buffer.alloc(0))]);
}
// Her resmin mavi kanalı kendi numarasıdır (sıra), kırmızı soldan sağa, yeşil yukarıdan aşağı artar (kırpma payı).
const MAVI = no => 20 + no * 22;
const resim = (no, w, h) => ({ ad: `resim-${no}.png`, w, h, no, veri: png(w, h, (x, y) => [Math.round(x * 255), Math.round(y * 255), MAVI(no)]) });
const R1 = resim(1, 1600, 900);
const R2 = resim(2, 900, 1200);
const R3 = resim(3, 1000, 1000);
const R4 = resim(4, 1600, 900);
// Onaylı çizimin ölçü kuralı (deneme2-uret.mjs gorsel): bilgi yokken.
const dizgi = (resimler, doldur = true) => yerlestir(resimler, { uzun: 3200, ekran: 1.9, kirp: resimler.length > 1 && doldur ? 0.2 : 0 });

// ---------- Sahte sohbet ----------
const SOHBET = `<!doctype html><meta charset="utf-8"><title>Sohbet</title><body><h1 id="kim"></h1><div id="kutu" contenteditable style="min-height:200px;border:1px solid"></div><script>
const p=new URLSearchParams(location.search);window.gonderilen=0;window.kabul=location.pathname==="/send"&&[...p.keys()].join()==="phone"&&/^\\d{8,15}$/.test(p.get("phone"));
document.getElementById("kim").textContent=window.kabul?p.get("phone"):"HATALI ADRES";window.yapisan=null;
document.getElementById("kutu").focus();
document.addEventListener("paste",async e=>{e.preventDefault();const d=[...e.clipboardData.files];if(!d.length){window.yapisan={adet:0};return}
 const b=await createImageBitmap(d[0]),c=document.createElement("canvas");c.width=b.width;c.height=b.height;const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(b,0,0);window.tuval=x;window.yapisan={adet:d.length,tur:d[0].type,w:b.width,h:b.height}});
</script>`;

const sunucu = await startTestServer({ now: { time: new Date(), fixed: false } });
const admin = await loginAdmin(sunucu);
const kisi2 = await createUser(sunucu, admin, { username: "wauzman", name: "İkinci Kişi", role: "avukat" });
await createUser(sunucu, admin, { username: "waiki", name: "İşaretsiz Kişi", role: "avukat" }); // hiç işaret koymamış kullanıcı
const must = async (ad, soz) => {
  const yanit = await soz;
  if (yanit.status !== 200) throw new Error(`${ad}: ${yanit.status} ${JSON.stringify(yanit.data).slice(0, 400)}`);
  return yanit.data?.data ?? yanit.data;
};
// Kişi ve sayılar uydurma. Ev sahibinin adı, telefonu, belge adı ve nottaki numara ayrı ayrı: hangi yazının tarandığı görülür.
const BASLIK = ["DOSYA NO", "EMLAK TİPİ", "ODA", "FİYAT", "DEPOZİTO", "EV SAHİBİ", "TELEFON", "AÇIKLAMA", "BALKON"];
const SATILIK = fiyat => [
  BASLIK.map(ad => (ad === "FİYAT" ? fiyat : ad)),
  ["2026/1", "Satılık Daire", "3+1", "4750000", "25000", "Örnek Kişi (eşi 0500 777 88 99)", "0500 111 22 33 - 0500 444 55 66", "Randevu 09:00, yedek +49 1512 3456789", ""],
  ["2026/2", "Satılık Dükkân", "2+0", "3200000", "18000", "Deneme Kişi", "0500 222 33 44", "Köşe başı", "Var"],
  ["2026/3", "Satılık Arsa", "1+1", "9100000", "40000", "Üçüncü Kişi", "0500 333 44 55", "Yola cephe", ""],
];
const yukleVeri = async (mode, fiyat = "FİYAT", ek = []) => {
  const kiralik = [BASLIK, ["2026/9", "Kiralık Daire", "2+1", "32000", "64000", "Kiralık Kişi", "0500 999 88 77", "Eşyalı", ""], ...ek];
  const sahne = await must("stage", admin.post("/api/workspace/dataset/stage", { kind: "excel", fileName: "portfoy.xlsx", sheets: [{ name: "Satılık", matrix: SATILIK(fiyat) }, { name: "Kiralık", matrix: kiralik }] }));
  return must("commit", admin.post("/api/workspace/dataset/commit", { stageId: sahne.stageId, mode, link: true, confirm: true }));
};
await yukleVeri("replace");
const A = "2026/1";
const B = "2026/2";
const C = "2026/3";
const K = "2026/9";
const belgeYukle = async (key, ad, veri, client = admin) => {
  const yanit = await client.raw("POST", `/api/workspace/cases/${encodeURIComponent(key)}/documents?name=${encodeURIComponent(ad)}`, { body: veri, headers: { "content-type": "application/octet-stream", "x-hof-upload": "1" } });
  if (yanit.status !== 200) throw new Error(`belge ${ad}: ${yanit.status} ${JSON.stringify(yanit.data)}`);
  return (yanit.data.data ?? yanit.data).id;
};
const PDF = Buffer.from("%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n");

// ---------- Tarayıcı ----------
// Yönlendirme kaçsa bile dışarı istek çıkmaz: vekil kapalı, dış adlar çözülmez.
const browser = await chromium.launch({ args: ["--no-proxy-server", "--host-resolver-rules=MAP *.com ~NOTFOUND, MAP wa.me ~NOTFOUND"] });
const sayfaHatalari = [];
let sayfa = null;
let n = 0;
const goruntu = async (ad, p = sayfa) => {
  n += 1;
  await p.waitForTimeout(300); // pencere geçişi bitsin
  await p.screenshot({ path: path.join(OUT, `${String(n).padStart(2, "0")}-${ad}.png`) }).catch(() => null);
};
async function ac(taban, { kullanici = "admin", parola = ADMIN_PASSWORD, izin = true, boyut = { width: 1366, height: 900 }, adres = "/" } = {}) {
  const baglam = await browser.newContext({ viewport: boyut, locale: "tr-TR", timezoneId: process.env.TZ || "Europe/Istanbul" });
  if (izin) await baglam.grantPermissions(["clipboard-read", "clipboard-write"], { origin: taban });
  await baglam.route(/^https:\/\/(web\.whatsapp\.com|wa\.me)\//, route => route.fulfill({ contentType: "text/html; charset=utf-8", body: SOHBET }));
  const p = await baglam.newPage();
  await installPageClock(p, sunucu.app.config.now);
  p.on("pageerror", hata => sayfaHatalari.push(`pageerror ${hata.message}`));
  p.on("console", ileti => /Content Security Policy|Refused to/i.test(ileti.text()) && sayfaHatalari.push(`csp ${ileti.text().slice(0, 300)}`));
  // Görsele yazılan yazılar: her görselin yazıları toBlob'da kapanır (son çizilen görsel = window.sonYazilar).
  await p.addInitScript(() => {
    let yazilar = [];
    const yaz = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (t, x, y) {
      yazilar.push({ t, x, y, sag: x + this.measureText(t).width });
      return yaz.apply(this, arguments);
    };
    const blob = HTMLCanvasElement.prototype.toBlob;
    window.uretilen = 0;
    HTMLCanvasElement.prototype.toBlob = function () {
      window.sonYazilar = yazilar;
      window.uretilen += 1;
      yazilar = [];
      return blob.apply(this, arguments);
    };
  });
  await p.goto(`${taban}/`);
  await p.fill("#hof-auth input[name=username]", kullanici);
  await p.fill("#hof-auth input[name=password]", parola);
  await Promise.all([p.waitForEvent("load"), p.click('#hof-auth button[type="submit"]')]);
  if (adres !== "/") await p.goto(`${taban}${adres}`);
  await p.waitForFunction(() => Boolean(window.HOF?.documents && document.querySelector(".dynamic-table tbody tr")), null, { timeout: 60000 });
  await p.waitForTimeout(500);
  await kapat(p);
  return p;
}
async function kapat(p = sayfa) {
  for (let i = 0; i < 6 && (await p.$(MODAL)); i += 1) {
    await p.keyboard.press("Escape");
    await p.waitForTimeout(250);
  }
}
async function sekme(ad, p = sayfa) {
  await p.locator("button.category-tab", { hasText: ad }).first().click();
  await p.waitForTimeout(300);
}
async function kart(key, belge = null, p = sayfa) {
  await p.locator(".dynamic-table tbody tr", { hasText: key }).first().locator("td").nth(1).click();
  await p.waitForFunction(k => window.HOF.selectedCase()?.key === k, key, { timeout: 10000 });
  if (belge !== null) await p.waitForFunction(adet => document.querySelectorAll("#hof-documents .hof-doc-list li:not(.is-uploading)").length === adet, belge, { timeout: 15000 });
  await p.waitForTimeout(200);
}
const kutuKart = ad => `#hof-documents input[aria-label="Seç: ${ad}"]`;
const tikliKart = (p = sayfa) => p.$$eval("#hof-documents [data-doc-pick]", l => l.filter(k => k.checked).map(k => k.getAttribute("aria-label").slice(5)));
const kartDugmesi = '.hof-case-actions [data-case-action="whatsapp"]';
const hazirBekle = (p = sayfa) => p.waitForFunction(s => {
  const d = document.querySelector(s);
  return d && !d.querySelector("[data-share-copy]").disabled && !d.querySelector("[data-share-open]").disabled;
}, PEN, { timeout: 60000 });
async function hazirla(p = sayfa) {
  await p.click(kartDugmesi);
  await p.waitForSelector(`${TOP} ${PEN}`, { timeout: 10000 });
  await hazirBekle(p);
}
const durum = (p = sayfa) => p.$eval(`${PEN} [data-share-state]`, d => d.textContent);
const notlar = (p = sayfa) => p.$$eval(`${PEN} [data-share-notes] li`, l => l.map(d => d.textContent));
const onizleme = (p = sayfa) => p.$eval(`${PEN} img[alt="WhatsApp'a gidecek görsel"]`, r => ({ w: r.naturalWidth, h: r.naturalHeight, gorunur: r.getClientRects().length > 0 }));
const isaretli = (p = sayfa) => p.$$eval(`${PEN} fieldset label`, l => l.filter(k => k.querySelector("input")?.checked).map(k => k.querySelector("b").textContent));
const alan = (ad, p = sayfa) => p.locator(`${PEN} [data-share-fields] label`, { has: p.locator("b", { hasText: new RegExp(`^${ad}$`) }) });
async function isaretle(ad, p = sayfa) {
  await alan(ad, p).locator("input").click();
  await hazirBekle(p);
}
async function kopyala(p = sayfa) {
  await p.click(`${PEN} button:has-text("WhatsApp İçin Kopyala")`);
  await p.waitForFunction(s => /Kopyalan/.test(document.querySelector(s).textContent), `${PEN} [data-share-state]`, { timeout: 10000 });
}
// Yapıştırma: sahte sohbette Ctrl+V. Dönüş: { adet, tur, w, h, nokta(x, y) }.
async function yapistir(p) {
  await p.bringToFront();
  await p.waitForSelector("#kutu");
  await p.evaluate(() => { window.yapisan = null; document.getElementById("kutu").focus(); });
  await p.keyboard.press("Control+V");
  await p.waitForFunction(() => window.yapisan, null, { timeout: 15000 });
  const y = await p.evaluate(() => window.yapisan);
  return { ...y, nokta: (x, yy) => p.evaluate(([a, b]) => [...window.tuval.getImageData(a, b, 1, 1).data].slice(0, 3), [Math.round(x), Math.round(yy)]) };
}
async function sohbet(p) { // "kişi sohbeti kendi açar"
  const s = await p.context().newPage();
  await s.goto("https://web.whatsapp.com/send?phone=905000000000");
  return s;
}
// Yapışan görselin her kutusunda beklenen resim ve beklenen kırpma payı (onaylı dosyadan).
async function denetle(y, resimler, duzen, what) {
  const fark = [];
  for (const [i, q] of duzen.kutu.entries()) {
    const r = resimler[i];
    const [sx, sy, sw, sh] = kaynak(r.w, r.h, q);
    for (const [px, py] of [[0.5, 0.5], [0.02, 0.5], [0.98, 0.5], [0.5, 0.02], [0.5, 0.98]]) {
      const [k, yesil, m] = await y.nokta(q.x + q.w * px, q.y + q.h * py);
      const bk = ((sx + sw * px) / r.w) * 255;
      const by = ((sy + sh * py) / r.h) * 255;
      if (Math.abs(m - MAVI(r.no)) > 6 || Math.abs(k - bk) > 5 || Math.abs(yesil - by) > 5) fark.push(`kutu ${i + 1} (${px},${py}): ${k},${yesil},${m} beklenen ${bk.toFixed(0)},${by.toFixed(0)},${MAVI(r.no)}`);
    }
  }
  ok(!fark.length, `${what}${fark.length ? ` — ${fark.slice(0, 3).join(" | ")}` : ""}`);
}
async function baskaGorselKoy(p) {
  await p.evaluate(async () => {
    const c = document.createElement("canvas");
    c.width = 37;
    c.height = 23;
    c.getContext("2d").fillRect(0, 0, 37, 23);
    window.uretilen -= 1;
    await navigator.clipboard.write([new ClipboardItem({ "image/png": await new Promise(z => c.toBlob(z, "image/png")) })]);
  });
}
const adim = async (baslik, is) => {
  console.log(`\n■ ${baslik}`);
  try {
    await is();
  } catch (hata) {
    failed += 1;
    hatalar.push(`${baslik}: beklenmeyen hata`);
    console.log(`  ✗ beklenmeyen hata: ${String(hata?.stack || hata).split("\n").slice(0, 4).join(" ")}`);
    await goruntu("hata");
  }
};

// Ofis ağı adresi: makinenin döngü dışı IPv4 adresinde düz TCP aktarıcı.
const agAdresi = Object.values(os.networkInterfaces()).flat().find(a => a && a.family === "IPv4" && !a.internal)?.address || "";
const hedef = new URL(sunucu.base);
const baglantilar = new Set();
const aktarici = net.createServer(gelen => {
  const giden = net.connect(Number(hedef.port), hedef.hostname);
  for (const [a, b] of [[gelen, giden], [giden, gelen]]) {
    baglantilar.add(a);
    a.pipe(b);
    a.on("error", () => b.destroy());
    a.on("close", () => { baglantilar.delete(a); b.destroy(); });
  }
});
let ofis = "";
if (agAdresi) {
  await new Promise(z => aktarici.listen(0, agAdresi, z));
  ofis = `http://${agAdresi}:${aktarici.address().port}`;
}

const YAZI = { FIYAT: "4.750.000,00" };
let kimlik = {};
try {
  console.log(`TZ ${process.env.TZ || "(sistem)"} · kod ${ROOT} · ${sunucu.base} · ofis ağı ${ofis || "YOK"}`);
  for (const r of [R1, R2, R3, R4]) kimlik[r.ad] = await belgeYukle(A, r.ad, r.veri);
  for (const r of [R1, R4]) await belgeYukle(B, `b-${r.ad}`, r.veri);
  await belgeYukle(K, "k-resim.png", R1.veri);
  sayfa = await ac(sunucu.base);
  let sohbetim = null;

  await adim("Hücre 1, 13 — 4, 1, 2 sırasıyla tikle, kopyala, Ctrl+V: tek PNG, resimler belge sırasında, yazı yok", async () => {
    await kart(A, 4);
    es(await sayfa.textContent(kartDugmesi), "WhatsApp", "tik yokken kart düğmesi 'WhatsApp'");
    for (const r of [R4, R1, R2]) await sayfa.click(kutuKart(r.ad));
    es(await sayfa.textContent(kartDugmesi), "WhatsApp (3 Resim)", "kart düğmesi");
    ok(/3 Resim Seçili/.test(await sayfa.textContent("#hof-documents .hof-activity-head")), "kart başlığında '3 Resim Seçili'");
    await goruntu("kart-3-tikli");
    sohbetim = await sohbet(sayfa);
    await sayfa.bringToFront();
    await baskaGorselKoy(sayfa);
    const once = await yapistir(sohbetim);
    es([once.w, once.h], [37, 23], "panoda önce başka görsel");
    await sayfa.bringToFront();
    await hazirla();
    es(await isaretli(), [], "ilk açılışta işaretli alan 0");
    es(await sayfa.inputValue(`${PEN} input[type=tel]`), "", "'Kime?' boş");
    es(await sayfa.evaluate(() => window.sonYazilar.length), 0, "görselde yazı yok");
    const pencere = await sayfa.evaluate(s => [...document.querySelectorAll(`${s} [data-share-copy], ${s} [data-share-open]`)].map(d => { const k = d.getBoundingClientRect(); return k.top >= 0 && k.bottom <= innerHeight && document.elementFromPoint(k.x + 5, k.y + 5) === d; }), PEN);
    es(pencere, [true, true], "1366×900'de iki düğme kaydırmadan görünür");
    await goruntu("pencere");
    await kopyala();
    es(await durum(), "Kopyalandı. WhatsApp'ta sohbeti açıp Ctrl+V yapın.", "başarı yazısı");
    es(await sayfa.evaluate(() => document.activeElement?.textContent), "WhatsApp İçin Kopyala", "odak basılan düğmede");
    const y = await yapistir(sohbetim);
    const duzen = dizgi([R1, R2, R4]);
    es([y.adet, y.tur, y.w, y.h], [1, "image/png", duzen.w, duzen.h], "tek PNG, onaylı dizginin ölçüsü");
    await denetle(y, [R1, R2, R4], duzen, "resimler 1, 2, 4 sırasında, kırpma payları onaylı dosyadaki gibi");
    await sayfa.bringToFront();
    const on = await onizleme();
    es([on.w, on.h, on.gorunur], [duzen.w, duzen.h, true], "ön izleme giden görselin kendisi");
    await kapat();
    es(await tikliKart(), [R1.ad, R2.ad, R4.ad], "pencere kapanınca seçim durur");
  });

  await adim("Hücre 3 — 'Ekranı Doldur' açık / kapalı; tek resimde yok", async () => {
    await sayfa.click("#hof-documents [data-doc-pick-clear]");
    es(await tikliKart(), [], "'Seçimi Temizle'");
    es(await sayfa.textContent(kartDugmesi), "WhatsApp", "düğme eski yazısına döner");
    await sayfa.click(kutuKart(R1.ad));
    await sayfa.click(kutuKart(R4.ad));
    await hazirla();
    ok(await sayfa.isChecked(`${PEN} [data-share-fill]`), "'Ekranı Doldur' işaretli gelir");
    await kopyala();
    let y = await yapistir(sohbetim);
    let duzen = dizgi([R1, R4], true);
    es([y.w, y.h], [duzen.w, duzen.h], "açık: ölçü");
    es(kaynak(1600, 900, duzen.kutu[0]).map(v => Math.round(v / 10)), [16, 0, 128, 90], "beklenen (onaylı dizgi): iki yandan %10");
    await denetle(y, [R1, R4], duzen, "açık: iki yandan %10 kırpılmış");
    await sayfa.bringToFront();
    es(await sayfa.evaluate(s => { document.querySelector(`${s} [data-share-fill]`).click(); return [...document.querySelectorAll(`${s} [data-share-copy], ${s} [data-share-open]`)].map(d => d.disabled); }, PEN), [true, true], "tik değişince düğmeler aynı anda pasif");
    es(await sayfa.evaluate(s => /Kopyalandı/.test(document.querySelector(`${s} [data-share-state]`).textContent), PEN), false, "önceki durum yazısı silinir");
    await hazirBekle();
    await kopyala();
    y = await yapistir(sohbetim);
    duzen = dizgi([R1, R4], false);
    es([y.w, y.h], [duzen.w, duzen.h], "kapalı: ölçü");
    await denetle(y, [R1, R4], duzen, "kapalı: kırpma 0");
    await sayfa.bringToFront();
    await kapat();
    await sayfa.click(kutuKart(R4.ad));
    await hazirla();
    es(await sayfa.isVisible(`${PEN} [data-share-fill]`), false, "tek resimde 'Ekranı Doldur' yok");
    await kopyala();
    y = await yapistir(sohbetim);
    duzen = dizgi([R1]);
    es([y.w, y.h], [duzen.w, duzen.h], "tek resim: ölçü");
    await denetle(y, [R1], duzen, "tek resim: kırpma 0");
    await sayfa.bringToFront();
    await kapat();
  });

  const acilanSekme = async is => {
    const [s] = await Promise.all([sayfa.context().waitForEvent("page", { timeout: 10000 }), is()]);
    await s.waitForLoadState();
    return s;
  };
  await adim("Hücre 4 — 'WhatsApp'ta Aç' iki ayrı numarayla: iki sekme, adreste yalnız phone", async () => {
    await hazirla();
    const kime = `${PEN} input[type=tel]`;
    const sekmeSayisi = () => sayfa.context().pages().length;
    const once = sekmeSayisi();
    for (const [yazi, neden] of [["", "Kime? kutusuna cep telefonu yazın."], ["0212 555 44 33", "Sabit hat; WhatsApp cep numarası ister."], ["49 1512 3456789", "Yurt dışı numarasının başına + ve ülke kodunu yazın."], ["0500 111 22", "Numara eksik ya da fazla haneli."]]) {
      await sayfa.fill(kime, yazi);
      await sayfa.click(`${PEN} [data-share-open]`);
      es([await durum(), sekmeSayisi() - once, await sayfa.evaluate(() => document.activeElement?.type)], [neden, 0, "tel"], `'${yazi}': neden yazılır, sekme açılmaz, odak kutuda`);
    }
    await sayfa.locator(`${PEN} [data-share-phones] button`, { hasText: "0500 111 22 33 · TELEFON" }).click();
    es(await sayfa.inputValue(kime), "0500 111 22 33", "numara düğmesi yalnız kutuyu doldurur");
    es(sekmeSayisi() - once, 0, "numara düğmesi sekme açmaz");
    const s1 = await acilanSekme(() => sayfa.click(`${PEN} [data-share-open]`));
    es(s1.url(), "https://web.whatsapp.com/send?phone=905001112233", "ilk sohbet, adreste yalnız phone");
    es(await s1.evaluate(() => [window.opener === null, window.kabul]), [true, true], "açan bağı kesik, sahte sohbet adresi kabul etti");
    const y = await yapistir(s1);
    const duzen = dizgi([R1]);
    es([y.adet, y.w, y.h], [1, duzen.w, duzen.h], "açılan sohbette Ctrl+V ile görsel yapışır");
    await sayfa.bringToFront();
    es(await durum(), "Resim kopyalandı, sohbet açılıyor. Açılınca Ctrl+V yapın.", "başarı yazısı");
    await sayfa.fill(kime, "+49 1512 3456789");
    const s2 = await acilanSekme(() => sayfa.click(`${PEN} [data-share-open]`));
    es(s2.url(), "https://web.whatsapp.com/send?phone=4915123456789", "ikinci sohbet yeni sekmede");
    ok(s1 !== s2 && s1.url().endsWith("905001112233"), "ilk sohbet yerinde");
    await s1.close();
    await s2.close();
    await sayfa.bringToFront();
    // Sekme engellenirse.
    await sayfa.evaluate(() => { window.eskiAc = window.open; window.open = () => null; });
    await sayfa.click(`${PEN} [data-share-open]`);
    await sayfa.waitForFunction(s => /engelledi/.test(document.querySelector(s).textContent), `${PEN} [data-share-state]`);
    es(await durum(), "Tarayıcı yeni sekmeyi engelledi. Resim kopyalandı; WhatsApp'ta sohbeti açıp Ctrl+V yapın.", "sekme engellenince yol gösterilir");
    await sayfa.evaluate(() => { window.open = window.eskiAc; });
  });

  await adim("Hücre 5 — kopya zorla düşer: hata yazısı, sekme 0, pano eski", async () => {
    await baskaGorselKoy(sayfa);
    await sayfa.evaluate(() => { window.eskiYaz = navigator.clipboard.write; navigator.clipboard.write = () => Promise.reject(new Error("zorla")); });
    const once = sayfa.context().pages().length;
    for (const dugme of ["copy", "open"]) {
      await sayfa.click(`${PEN} [data-share-${dugme}]`);
      await sayfa.waitForTimeout(400);
      es([await durum(), sayfa.context().pages().length - once], ["Kopyalanamadı, yeniden basın.", 0], `${dugme}: hata yazısı, sekme açılmaz`);
    }
    await goruntu("kopyalanamadi");
    const y = await yapistir(sohbetim);
    es([y.w, y.h], [37, 23], "panoda eski görsel");
    await sayfa.bringToFront();
    await sayfa.evaluate(() => { delete navigator.clipboard.write; });
    await kapat();
  });

  await adim("Hücre 6 — hazırlanırken tik değişir: düğmeler aynı anda pasif, yapışan son hâl", async () => {
    await sayfa.click(kutuKart(R2.ad));
    await sayfa.route(/\/api\/workspace\/documents\/[^/]+\/file/, async route => { await new Promise(z => setTimeout(z, 700)); await route.continue(); });
    await sayfa.click(kartDugmesi);
    await sayfa.waitForSelector(`${PEN} [data-share-fields]:not([disabled])`);
    ok(/^Görsel hazırlanıyor… \d \/ 2$/.test(await durum()), `hazırlanıyor yazısı: ${await durum()}`);
    es(await sayfa.$$eval(`${PEN} [data-share-copy], ${PEN} [data-share-open]`, l => l.map(d => d.disabled)), [true, true], "hazırlanırken pasif");
    // Hazırlık sürerken üç değişiklik arka arkaya; geç biten eskiler atılmalı.
    await sayfa.evaluate(s => { const k = document.querySelectorAll(`${s} [data-share-field]`); k[2].click(); k[3].click(); k[2].click(); }, PEN);
    await hazirBekle();
    es(await sayfa.evaluate(() => window.sonYazilar.map(y => y.t)), ["FİYAT", YAZI.FIYAT].sort((a, b) => (a === "FİYAT") - (b === "FİYAT")), "son hâl: yalnız FİYAT");
    const on = await onizleme();
    await kopyala();
    const y = await yapistir(sohbetim);
    es([y.w, y.h], [on.w, on.h], "yapışan = ön izleme");
    const yalin = dizgi([R1, R2]);
    ok(y.w !== yalin.w || y.h !== yalin.h, "eski (bilgisiz) görsel değil");
    await sayfa.bringToFront();
    // Hazırken: aynı olay içinde pasif.
    es(await sayfa.evaluate(s => { document.querySelectorAll(`${s} [data-share-field]`)[3].click(); return [...document.querySelectorAll(`${s} [data-share-copy], ${s} [data-share-open]`)].map(d => d.disabled); }, PEN), [true, true], "hazırken alan işareti kalkınca aynı anda pasif");
    await hazirBekle();
    es(await isaretli(), [], "işaretler kaldırıldı");
    await sayfa.unroute(/\/api\/workspace\/documents\/[^/]+\/file/);
    await kapat();
  });

  await adim("Hücre 7, 8, 22 — 'Belgeler' penceresi ile kart aynı küme; yalnız PDF tikli; düğme görünümü", async () => {
    await sayfa.click("#hof-documents [data-doc-pick-clear]");
    await sayfa.click("#hof-documents [data-doc-gallery]:not(.hof-doc-name)");
    await sayfa.waitForSelector(`${TOP} .hof-doc-gallery-modal .hof-tile`);
    const dugme = `${TOP} [data-bulk-whatsapp]`;
    es(await sayfa.isDisabled(dugme), true, "seçim yokken pasif");
    for (const r of [R3, R1]) await sayfa.click(`${TOP} .hof-doc-gallery-modal input[aria-label="Seç: ${r.ad}"]`);
    es(await sayfa.isDisabled(dugme), false, "resim seçilince etkin");
    es((await sayfa.textContent(dugme)).trim(), "WhatsApp", "yazısı hep 'WhatsApp'");
    const stil = secici => sayfa.$eval(secici, d => { const s = getComputedStyle(d); return [s.fontFamily, s.fontSize, s.fontWeight, s.color, s.backgroundColor, s.border, s.borderRadius, s.padding, s.gap, Math.round(d.getBoundingClientRect().height)]; });
    // 'İndir' ile aynı durumda (ikisi de etkin) karşılaştırılır; hemen sağında 'Yazdır'dan sonra durur.
    es(await stil(dugme), await stil(`${TOP} [data-bulk-download]`), "hücre 22: hesaplanmış stil 'İndir' ile aynı");
    es(await sayfa.$eval(dugme, d => d.previousElementSibling.hasAttribute("data-bulk-print")), true, "'Yazdır'ın hemen sağında");
    await goruntu("belgeler-penceresi");
    await sayfa.click(dugme);
    await sayfa.waitForSelector(`${TOP} ${PEN}`);
    await hazirBekle();
    await kopyala();
    const y = await yapistir(sohbetim);
    const duzen = dizgi([R1, R3]);
    es([y.w, y.h], [duzen.w, duzen.h], "Belgeler penceresinden: ölçü");
    await denetle(y, [R1, R3], duzen, "Belgeler penceresinden: 1 ve 3");
    await sayfa.bringToFront();
    await sayfa.keyboard.press("Escape");
    await sayfa.waitForSelector(PEN, { state: "detached" });
    ok(await sayfa.isVisible(`${TOP} .hof-doc-gallery-modal`), "Esc yalnız üstteki pencereyi sormadan kapatır; 'Belgeler' altta durur");
    await kapat();
    es(await tikliKart(), [R1.ad, R3.ad], "kartta 1 + 3 tikli");
    await kart(B, 2);
    es([await tikliKart(), await sayfa.textContent(kartDugmesi)], [[], "WhatsApp"], "kart B'de seçim yok");
    await kart(A, 4);
    es([await tikliKart(), await sayfa.textContent(kartDugmesi)], [[], "WhatsApp"], "A'ya dönünce seçim 0");
    // Yalnız PDF.
    await belgeYukle(C, "sozlesme.pdf", PDF);
    await belgeYukle(C, "salon.png", R2.veri);
    await kart(C, 2);
    await sayfa.click(kutuKart("sozlesme.pdf"));
    es([await sayfa.textContent(kartDugmesi), await sayfa.isVisible("#hof-documents [data-doc-picked]")], ["WhatsApp", false], "yalnız PDF: kart düğmesi ve başlık değişmez");
    const s = await acilanSekme(() => sayfa.click(kartDugmesi));
    es(s.url(), "https://wa.me/905003334455", "yalnız PDF: kart düğmesi bugünkü gibi wa.me");
    await s.close();
    await sayfa.bringToFront();
    await sayfa.click("#hof-documents [data-doc-gallery]:not(.hof-doc-name)");
    await sayfa.waitForSelector(`${TOP} .hof-doc-gallery-modal .hof-tile`);
    es([await sayfa.isDisabled(dugme), await sayfa.textContent(`${TOP} [data-whatsapp-why]`), await sayfa.isVisible(`${TOP} [data-whatsapp-why]`)], [true, "Seçilenlerde resim yok; PDF ve Excel WhatsApp görseline girmez.", true], "yalnız PDF: pasif + görünür neden");
    await goruntu("yalniz-pdf");
    await kapat();
  });

  await adim("Hücre 21 — güvenlik satırı değişince PDF önizleme çerçevesi açılır", async () => {
    await sayfa.click('#hof-documents li[data-kind="pdf"] .hof-mini[data-doc-view]');
    await sayfa.waitForSelector(".hof-doc-viewer iframe");
    await sayfa.waitForTimeout(800);
    es(sayfaHatalari.filter(h => h.startsWith("csp")), [], "güvenlik satırı engeli yok");
    const csp = (await fetch(`${sunucu.base}/`)).headers.get("content-security-policy");
    ok(/frame-src 'self' blob:/.test(csp), "ana sayfada frame-src 'self' blob:");
    await goruntu("pdf-onizleme");
    await kapat();
  });

  await adim("Hücre 9, 10, 12 — resim + PDF + TIFF + bozuk jpg; EXIF yön 6; pencere açıkken silinen resim", async () => {
    await belgeYukle(C, "plan.tiff", Buffer.from([0x49, 0x49, 0x2a, 0x00, 8, 0, 0, 0, 0, 0]));
    await belgeYukle(C, "bozuk.jpg", Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from("bu bir resim degil".repeat(20))]));
    // Ham 1600 × 1200, sol 200 piksel mavi, gerisi sarı; EXIF yön 6 → ekranda 1200 × 1600, mavi üstte.
    const jpg = Buffer.from(await sayfa.evaluate(async () => {
      const c = document.createElement("canvas");
      c.width = 1600;
      c.height = 1200;
      const x = c.getContext("2d");
      x.fillStyle = "#ffdd00";
      x.fillRect(0, 0, 1600, 1200);
      x.fillStyle = "#0000ff";
      x.fillRect(0, 0, 200, 1200);
      return c.toDataURL("image/jpeg", 0.95).split(",")[1];
    }), "base64");
    const exif = Buffer.concat([Buffer.from([0xff, 0xe1, 0x00, 0x22]), Buffer.from("Exif\0\0", "latin1"), Buffer.from([0x4d, 0x4d, 0, 0x2a, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, 6, 0, 0, 0, 0, 0, 0])]);
    const exifId = await belgeYukle(C, "telefon.jpg", Buffer.concat([jpg.subarray(0, 2), exif, jpg.subarray(2)]));
    await sayfa.evaluate(() => window.HOF.documents.reload());
    await kart(C, 5);
    es(await tikliKart(), ["sozlesme.pdf"], "sonradan eklenen belgeler tiksiz gelir, önceki tik durur");
    for (const ad of ["plan.tiff", "bozuk.jpg", "telefon.jpg"]) await sayfa.click(kutuKart(ad));
    es(await sayfa.textContent(kartDugmesi), "WhatsApp (2 Resim)", "PDF ve TIFF sayılmaz");
    await hazirla();
    es(await notlar(), ["“sozlesme.pdf” resim değil, görsele girmedi.", "“plan.tiff” tarayıcıda açılmıyor, görsele girmedi.", "“bozuk.jpg” açılamadı (dosya bozuk olabilir), görsele girmedi."], "üç ayrı neden, adıyla");
    await goruntu("girmeyenler");
    await kopyala();
    let y = await yapistir(sohbetim);
    const duzen = yerlestir([{ w: 1200, h: 1600 }], { uzun: 3200, ekran: 1.9, kirp: 0 });
    es([y.w, y.h], [duzen.w, duzen.h], "EXIF 6: dik ölçü");
    const ust = await y.nokta(y.w / 2, y.h * 0.03);
    const alt = await y.nokta(y.w / 2, y.h * 0.97);
    ok(ust[2] > 200 && ust[0] < 60 && alt[0] > 200 && alt[2] < 60, `EXIF 6: ham sol kenar (mavi) üstte — üst ${ust}, alt ${alt}`);
    await sayfa.bringToFront();
    await kapat();
    // Pencere açıkken başka kullanıcı seçili resmi siler.
    await sayfa.click(kutuKart("bozuk.jpg"));
    await sayfa.click(kutuKart("salon.png"));
    await hazirla();
    const silen = await createUser(sunucu, admin, { username: "wayonetici", name: "Üçüncü Kişi", role: "admin" });
    await must("silme", silen.del(`/api/workspace/documents/${exifId}`));
    await sayfa.waitForFunction(s => /telefon\.jpg” silinmiş/.test(document.querySelector(s)?.textContent || ""), `${PEN} [data-share-notes]`, { timeout: 15000 });
    await hazirBekle();
    ok((await notlar()).includes("“telefon.jpg” silinmiş, görsele girmedi."), "silinen resmin adı yazılır");
    await kopyala();
    y = await yapistir(sohbetim);
    const kalan = dizgi([R2]);
    es([y.w, y.h], [kalan.w, kalan.h], "görsel kalan tek resimle yeniden hazırlandı");
    await denetle(y, [R2], kalan, "silinen resim görselde yok");
    await sayfa.bringToFront();
    await kapat();
    es(await tikliKart(), ["sozlesme.pdf", "salon.png", "plan.tiff"], "silinen belge kümeden düştü");
    // Aynı kullanıcının öbür penceresinde silinen (olay gelmeyen) resim: dosya isteği 404.
    const kendi = await belgeYukle(C, "mutfak.png", R3.veri);
    await sayfa.evaluate(() => window.HOF.documents.reload());
    await kart(C, 5);
    await sayfa.click(kutuKart("mutfak.png"));
    await must("silme", admin.del(`/api/workspace/documents/${kendi}`));
    await hazirla();
    ok((await notlar()).includes("“mutfak.png” silinmiş, görsele girmedi."), "404: silinmiş diye yazılır");
    await kapat();
  });

  await adim("Hücre 14, 15 — işaretlenen bilgiler resmin en altında, kart sırasıyla, tablodaki biçimle; hatırlanır", async () => {
    await kart(A, 4);
    await sayfa.click(kutuKart(R1.ad));
    await sayfa.click(kutuKart(R2.ad));
    await hazirla();
    es(await isaretli(), [], "hiçbir alan kendiliğinden işaretli değil");
    es(await sayfa.$$eval(`${PEN} [data-share-fields] label`, l => l.map(d => `${d.querySelector("b").textContent}=${d.querySelector("span").textContent}`)), ["DOSYA NO=2026/1", "EMLAK TİPİ=Satılık Daire", "ODA=3+1", "FİYAT=4.750.000,00", "DEPOZİTO=25.000,00", "EV SAHİBİ=Örnek Kişi (eşi 0500 777 88 99)", "TELEFON=0500 111 22 33 - 0500 444 55 66", "AÇIKLAMA=Randevu 09:00, yedek +49 1512 3456789", "BALKON=—"], "alan listesi kartın sırasıyla; boş alan '—'");
    es(await sayfa.textContent('.dynamic-table tbody tr:has-text("2026/1") td:nth-child(4)'), "4.750.000,00", "tablodaki fiyat aynı yazı");
    for (const ad of ["DEPOZİTO", "BALKON", "FİYAT", "ODA"]) await isaretle(ad);
    const cizilen = await sayfa.evaluate(() => window.sonYazilar);
    const satirlar = [...new Set(cizilen.map(c => c.y))].sort((a, b) => a - b).map(y => cizilen.filter(c => c.y === y).sort((a, b) => a.x - b.x).map(c => c.t).join(": "));
    es(satirlar, ["ODA: 3+1", "FİYAT: 4.750.000,00", "DEPOZİTO: 25.000,00"], "görselde üç satır, kart sırasıyla; boş BALKON yazılmaz, kart başlığı yok");
    await goruntu("bilgili");
    await kopyala();
    const y = await yapistir(sohbetim);
    ok(y.h > 3300 && y.h <= 3610, `toplam boy 3.600 dolayında (${y.h}; küçültülmeseydi ${3200 + Math.round(y.h / 10)}+)`);
    const ilkSatir = Math.min(...cizilen.map(c => c.y));
    const ustteki = await y.nokta(y.w * 0.3, ilkSatir - y.w * 0.06);
    ok(ustteki[2] === MAVI(1) || ustteki[2] === MAVI(2) || Math.abs(ustteki[2] - MAVI(2)) < 6, `bilginin hemen üstü resim (${ustteki})`);
    es(await y.nokta(2, y.h - 2), [255, 255, 255], "en alt beyaz bilgi bölümü");
    fs.writeFileSync(path.join(OUT, "yapisan-bilgili.png"), Buffer.from(await sohbetim.evaluate(() => window.tuval.canvas.toDataURL("image/png").split(",")[1]), "base64"));
    await sayfa.bringToFront();
    await isaretle("BALKON");
    await kapat();
    await kart(B, 2);
    await sayfa.click(kutuKart("b-resim-1.png"));
    await hazirla();
    es(await isaretli(), ["ODA", "FİYAT", "DEPOZİTO"], "başka kartta aynı üç işaret");
    es(await sayfa.evaluate(() => window.sonYazilar.map(c => c.t).filter(t => /\d/.test(t)).sort()), ["18.000,00", "2+0", "3.200.000,00"].sort(), "başka kartın kendi değerleri");
    await kapat();
    await sekme("Kiralık");
    await kart(K, 1);
    await sayfa.click(kutuKart("k-resim.png"));
    await hazirla();
    es(await isaretli(), [], "başka tabloda 0");
    await kapat();
    const p2 = await ac(sunucu.base, { kullanici: "wauzman", parola: "Personel-2026!" });
    await sekme("Satılık", p2);
    await kart(A, 4, p2);
    await p2.click(kutuKart(R1.ad));
    await hazirla(p2);
    es(await isaretli(p2), [], "başka kullanıcıda 0");
    await p2.context().close();
    const p3 = await ac(sunucu.base);
    await sekme("Satılık", p3);
    await kart(A, 4, p3);
    await p3.click(kutuKart(R1.ad));
    await hazirla(p3);
    es(await isaretli(p3), ["ODA", "FİYAT", "DEPOZİTO"], "aynı kullanıcı başka tarayıcıda: üç işaret");
    await p3.context().close();
  });

  await adim("Hücre 19 — karttaki numaralar: alanlar + eklenen telefon; belge adı ve nottaki numara yok", async () => {
    await must("telefon", admin.post(`/api/workspace/cases/${encodeURIComponent(A)}/phones`, { phone: "0500 666 77 88", label: "Yakını" }));
    await must("not", admin.post(`/api/workspace/cases/${encodeURIComponent(A)}/notes`, { note: "Yan komşu 0500 123 12 12" }));
    await belgeYukle(A, "tel 0500 321 32 32.png", R3.veri);
    await sayfa.reload();
    await sayfa.waitForFunction(() => Boolean(window.HOF?.documents && document.querySelector(".dynamic-table tbody tr")), null, { timeout: 60000 });
    await sekme("Satılık");
    await kart(A, 5);
    es(await tikliKart(), [], "sayfa yenilenince seçim boş");
    await sayfa.click(kutuKart(R1.ad));
    await hazirla();
    await sayfa.waitForFunction(s => /Yakını/.test(document.querySelector(s).textContent), `${PEN} [data-share-phones]`);
    es(await sayfa.$$eval(`${PEN} [data-share-phones] button`, l => l.map(d => d.textContent)), ["0500 777 88 99 · EV SAHİBİ", "0500 111 22 33 · TELEFON", "0500 444 55 66 · TELEFON", "+4915123456789 · AÇIKLAMA", "0500 666 77 88 · Yakını"], "numara düğmeleri");
    await goruntu("numaralar");
    await kapat();
  });

  await adim("Hücre 16 — hücre düzelt, sütunu ve sekmeyi yeniden adlandır, sütun ekle / sil", async () => {
    await must("düzeltme", admin.post("/api/workspace/overrides", { caseKey: A, field: "ODA", value: "4+1", force: true }));
    await must("ad", admin.put("/api/workspace/columns", { columns: { "FİYAT": "Satış Fiyatı" } }));
    await must("ekle", admin.post("/api/workspace/columns/add", { tab: "Satılık", after: "ODA", name: "KAT" }));
    await must("sil", admin.post("/api/workspace/columns/hide", { tab: "Satılık", column: "EMLAK TİPİ" }));
    await must("sekme", admin.post("/api/workspace/tabs/rename", { tab: "Satılık", name: "Satılık Portföy" }));
    await sayfa.reload();
    await sayfa.waitForFunction(() => Boolean(window.HOF?.documents && document.querySelector(".dynamic-table tbody tr")), null, { timeout: 60000 });
    await sekme("Satılık Portföy");
    await kart(A, 5);
    await sayfa.click(kutuKart(R1.ad));
    await hazirla();
    es(await isaretli(), ["ODA", "Satış Fiyatı", "DEPOZİTO"], "üç işaret durur, sütun yeni adıyla");
    const adlar = await sayfa.$$eval(`${PEN} [data-share-fields] b`, l => l.map(d => d.textContent));
    ok(adlar.includes("KAT") && !adlar.includes("EMLAK TİPİ"), `KAT listede ve işaretsiz, silinen sütun yok: ${adlar}`);
    const yazilar = await sayfa.evaluate(() => window.sonYazilar.map(c => c.t));
    ok(["4+1", "Satış Fiyatı", "4.750.000,00", "25.000,00"].every(t => yazilar.includes(t)) && !yazilar.includes("3+1"), `görselde yeni değerler: ${yazilar}`);
    await kapat();
  });

  await adim("Hücre 18 — Excel'de FİYAT → FİYATI, birleştir", async () => {
    await must("ad", admin.put("/api/workspace/columns", { columns: {} }));
    await yukleVeri("merge", "FİYATI");
    await sayfa.reload();
    await sayfa.waitForFunction(() => Boolean(window.HOF?.documents && document.querySelector(".dynamic-table tbody tr")), null, { timeout: 60000 });
    await sekme("Satılık Portföy");
    await kart(A, 5);
    await sayfa.click(kutuKart(R1.ad));
    await hazirla();
    es(await isaretli(), ["ODA", "DEPOZİTO"], "FİYATI işaretsiz, öbürleri durur");
    ok((await sayfa.$$eval(`${PEN} [data-share-fields] b`, l => l.map(d => d.textContent))).includes("FİYATI"), "FİYATI listede");
    await kapat();
  });

  await adim("Uzun değer: boşluksuz bağlantı harften bölünür, sağdan taşmaz; uzun bilgi uyarısı", async () => {
    const baglanti = `https://ornek.invalid/${"abcdefghij".repeat(12)}`;
    await must("düzeltme", admin.post("/api/workspace/overrides", { caseKey: A, field: "AÇIKLAMA", value: `${"Uzun ilan açıklaması ".repeat(25)}${baglanti}`, force: true }));
    await sayfa.evaluate(() => window.HOF.refreshData());
    await sayfa.waitForFunction(() => /ornek\.invalid/.test(document.querySelector(".detail-panel").textContent), null, { timeout: 15000 });
    await hazirla();
    es(await sayfa.isVisible(`${PEN} [data-share-long]`), false, "kısa bilgide uyarı yok");
    await isaretle("AÇIKLAMA");
    es([await sayfa.isVisible(`${PEN} [data-share-long]`), await sayfa.textContent(`${PEN} [data-share-long]`)], [true, "Bilgiler uzun, resimler telefonda küçülür. Uzun alanların işaretini kaldırın."], "uyarı görünür, engel değil");
    const { w, h } = await onizleme();
    const yazilar = await sayfa.evaluate(() => window.sonYazilar);
    ok(yazilar.every(c => c.sag <= w), `hiçbir satır sağdan taşmaz (en sağ ${Math.round(Math.max(...yazilar.map(c => c.sag)))} / ${w})`);
    ok(yazilar.map(c => c.t).join("").includes(baglanti), "bağlantının hiçbir harfi kaybolmaz");
    ok(h <= 3620, `boy ${h}`);
    await goruntu("uzun-bilgi");
    await isaretle("AÇIKLAMA");
    await kapat();
  });

  await adim("Hücre 11 — 11 resim pasif + sayı; 10 resim çalışır", async () => {
    await sekme("Kiralık");
    for (let i = 2; i <= 11; i += 1) await belgeYukle(K, `k-${String(i).padStart(2, "0")}.png`, png(400 + i * 10, i % 2 ? 600 : 300, () => [200, 200, MAVI(i % 10)]));
    await sayfa.evaluate(() => window.HOF.documents.reload());
    await kart(K);
    await sayfa.waitForFunction(() => /\b11\b/.test(document.querySelector("#hof-documents h3 em")?.textContent || ""), null, { timeout: 15000 });
    await sayfa.click("#hof-documents .hof-doc-more");
    await sayfa.waitForSelector(`${TOP} .hof-doc-gallery-modal .hof-tile`);
    await sayfa.check(`${TOP} [data-pick-all]`);
    await sayfa.click(`${TOP} [data-bulk-whatsapp]`);
    await sayfa.waitForSelector(`${TOP} ${PEN}`);
    await sayfa.waitForFunction(s => /En çok/.test(document.querySelector(s).textContent), `${PEN} [data-share-state]`);
    await sayfa.waitForTimeout(500);
    es([await durum(), await sayfa.$$eval(`${PEN} [data-share-copy], ${PEN} [data-share-open]`, l => l.map(d => d.disabled))], ["En çok 10 resim gönderilebilir (şu an 11 seçili).", [true, true]], "11 resim: pasif + sayı");
    await sayfa.keyboard.press("Escape");
    await sayfa.waitForSelector(PEN, { state: "detached" });
    await sayfa.click(`${TOP} input[aria-label="Seç: k-11.png"]`);
    await sayfa.click(`${TOP} [data-bulk-whatsapp]`);
    await sayfa.waitForSelector(`${TOP} ${PEN}`);
    const bas = Date.now();
    await hazirBekle();
    await kopyala();
    console.log(`    10 resim hazırlık ${Date.now() - bas} ms`);
    const y = await yapistir(sohbetim);
    ok(y.adet === 1 && y.h > 1000, `10 resim: tek görsel ${y.w} × ${y.h}`);
    await sayfa.bringToFront();
    await goruntu("on-resim");
    es(await sayfa.evaluate(() => document.querySelectorAll("iframe.hof-doc-share-frame").length), 1, "tek hazır çerçeve");
    await kapat();
    es(await sayfa.evaluate(() => document.querySelectorAll("iframe.hof-doc-share-frame").length), 0, "kapanınca çerçeve kalmaz");
  });

  await adim("Hücre 2 — http ofis ağı adresinde (navigator.clipboard yok): kopyala, yapıştır, zorla düşen kopya", async () => {
    if (!ok(Boolean(ofis), "makinede döngü dışı ağ adresi var")) return;
    const p = await ac(ofis, { izin: false });
    es(await p.evaluate(() => [window.isSecureContext, typeof navigator.clipboard]), [false, "undefined"], "güvenli bağlam değil");
    await sekme("Satılık Portföy", p);
    await kart(A, 5, p);
    for (const r of [R4, R1, R2]) await p.click(kutuKart(r.ad));
    await hazirla(p);
    for (const ad of await isaretli(p)) await isaretle(ad, p);
    // Üst üste on iki kopya: basıştan önce hazır duran çerçevede hiçbiri düşmez.
    let dusen = 0;
    for (let i = 0; i < 12; i += 1) {
      await kopyala(p);
      if (!/^Kopyalandı/.test(await durum(p))) dusen += 1;
    }
    es(dusen, 0, "12 kopyada düşen 0");
    es(await p.evaluate(() => document.activeElement?.textContent), "WhatsApp İçin Kopyala", "odak düğmeye döner");
    const s = await sohbet(p);
    const y = await yapistir(s);
    const duzen = dizgi([R1, R2, R4]);
    es([y.adet, y.w, y.h], [1, duzen.w, duzen.h], "ofis ağında da onaylı dizginin ölçüsü");
    await denetle(y, [R1, R2, R4], duzen, "ofis ağında resimler 1, 2, 4");
    await p.bringToFront();
    await p.fill(`${PEN} input[type=tel]`, "0500 111 22 33");
    const once = p.context().pages().length;
    const [s1] = await Promise.all([p.context().waitForEvent("page"), p.click(`${PEN} [data-share-open]`)]);
    await s1.waitForLoadState();
    es([s1.url(), p.context().pages().length - once], ["https://web.whatsapp.com/send?phone=905001112233", 1], "ofis ağında 'WhatsApp'ta Aç'");
    const y1 = await yapistir(s1);
    es([y1.w, y1.h], [duzen.w, duzen.h], "açılan sohbette yapışır");
    await p.bringToFront();
    await p.evaluate(() => { document.querySelector("iframe.hof-doc-share-frame").contentDocument.execCommand = () => false; });
    const adet = p.context().pages().length;
    await p.click(`${PEN} [data-share-open]`);
    await p.waitForTimeout(400);
    es([await durum(p), p.context().pages().length - adet], ["Kopyalanamadı, yeniden basın.", 0], "ofis ağında düşen kopya: sekme açılmaz");
    await goruntu("ofis-agi", p);
    await p.context().close();
  });

  // Bağımsız kontrolün (dk-waresim) üç bulgusu.
  await adim("Aynı kayıt numarası iki sekmede: işaretler ve sütun türü açık sekmeninki", async () => {
    await yukleVeri("replace", "FİYAT", [[A, "Kiralık Daire", "3+1", "45000", "90000", "Gizli Kişi", "0500 777 66 55", "Kiralık açıklaması", ""]]);
    const p = await ac(sunucu.base, { kullanici: "waiki", parola: "Personel-2026!" });
    const sec = async (tab, key, ad) => {
      await sekme(tab, p);
      await kart(key, null, p);
      await p.waitForSelector(kutuKart(ad));
      if (!(await tikliKart(p)).includes(ad)) await p.click(kutuKart(ad));
      await hazirla(p);
      return isaretli(p);
    };
    const sakli = async tab => (await p.evaluate(ad => window.HOF.api(`/api/workspace/document-share/fields?tab=${encodeURIComponent(ad)}`), tab)).fields;
    es(await sec("Satılık", A, R1.ad), [], "ilk açılışta işaret yok");
    for (const ad of ["EV SAHİBİ", "TELEFON"]) await isaretle(ad, p);
    await kapat(p);
    es(await sec("Kiralık", A, R1.ad), [], "Kiralık'taki aynı numaralı kartta işaret 0");
    es(await p.evaluate(() => window.sonYazilar.length), 0, "görselde ev sahibinin adı ve telefonu yok");
    await isaretle("ODA", p);
    await goruntu("iki-sekme", p);
    await kapat(p);
    await p.evaluate(() => new Promise(z => setTimeout(z, 300)));
    es([await sakli("Kiralık"), (await sakli("Satılık")).sort()], [["ODA"], ["EV SAHİBİ", "TELEFON"]], "işaretler kendi tablosunda saklanır");
    es(await sec("Satılık", B, "b-resim-1.png"), ["EV SAHİBİ", "TELEFON"], "Satılık'ın başka kartında Satılık'ın işaretleri");
    await kapat(p);
    await p.context().close();
  });

  await adim("Klavye: pencere açılınca odak 'Kime?' kutusunda; ikinci Enter ikinci pencere açmaz", async () => {
    await sayfa.reload();
    await sayfa.waitForFunction(() => Boolean(window.HOF?.documents && document.querySelector(".dynamic-table tbody tr")), null, { timeout: 60000 });
    await sekme("Satılık");
    await kart(A);
    await sayfa.waitForSelector(kutuKart(R1.ad));
    await sayfa.click(kutuKart(R1.ad));
    await kart(B, 2);
    es(await tikliKart(), [], "başka kartta tik yok");
    await kart(A);
    await sayfa.waitForSelector(kutuKart(R1.ad));
    es([await tikliKart(), await sayfa.textContent(kartDugmesi)], [[], "WhatsApp"], "karta dönünce eski tikler geri gelmez");
    await sayfa.click(kutuKart(R1.ad));
    await sayfa.focus(kartDugmesi);
    await sayfa.keyboard.press("Enter");
    await sayfa.waitForSelector(`${TOP} ${PEN}`);
    es(await sayfa.evaluate(() => document.activeElement?.closest("label")?.textContent.trim()), "Kime?", "odak");
    await hazirBekle();
    await sayfa.keyboard.press("Enter");
    await sayfa.keyboard.press("Space");
    await sayfa.waitForTimeout(400);
    es(await sayfa.locator(PEN).count(), 1, "tek pencere");
    await kapat();
  });

  await adim("Arşiv yılı: işaret değişince 'Arşiv Yalnız Görüntülenir' çıkmaz, kopyalama çalışır, canlıdaki işaretler durur", async () => {
    await makeArchive(sunucu.app, "sirket-001", { year: "2025" });
    const oku = async () => (await must("işaretler", admin.get(`/api/workspace/document-share/fields?tab=${encodeURIComponent("Satılık")}`))).fields;
    const once = await oku();
    const p = await ac(sunucu.base, { adres: "/?arsiv=2025&sirket=sirket-001" });
    es(await p.evaluate(() => String(window.HOF.archiveYear)), "2025", "arşiv yılı açık");
    await sekme("Satılık", p);
    await kart(A, null, p);
    await p.waitForSelector(kutuKart(R1.ad));
    await p.click(kutuKart(R1.ad));
    await hazirla(p);
    const bas = await isaretli(p);
    es(bas, once, "canlıda konmuş işaretler gelir");
    for (const ad of ["AÇIKLAMA", "DOSYA NO"]) await isaretle(ad, p);
    await p.waitForTimeout(500);
    es(await p.$$eval("[data-archive-refusal]", l => l.length), 0, "ret penceresi yok");
    await goruntu("arsiv", p);
    const on = await onizleme(p);
    await kopyala(p);
    es(await durum(p), "Kopyalandı. WhatsApp'ta sohbeti açıp Ctrl+V yapın.", "kopyalama çalışır");
    const y = await yapistir(await sohbet(p));
    es([y.adet, y.w, y.h], [1, on.w, on.h], "yapışan = ön izleme");
    es(await oku(), once, "canlıdaki işaretler değişmedi");
    await p.context().close();
  });

  await adim("Dar ekran: tek sütun, yatay taşma yok", async () => {
    await sayfa.setViewportSize({ width: 420, height: 860 });
    await sayfa.evaluate(() => window.HOF.docShare.open());
    const acik = await sayfa.$(PEN);
    if (!acik) { // seçim kartta durmuyorsa yeniden seç
      await sayfa.evaluate(() => { const k = document.querySelector("#hof-documents [data-doc-pick]"); if (!k.checked) k.click(); window.HOF.docShare.open(); });
    }
    await sayfa.waitForSelector(PEN);
    await hazirBekle();
    const olcu = await sayfa.$eval(PEN, d => ({ tasma: d.scrollWidth - d.clientWidth, sutun: getComputedStyle(d.querySelector(".hof-doc-share")).gridTemplateColumns.split(" ").length }));
    es(olcu, { tasma: 0, sutun: 1 }, "dar ekran");
    await goruntu("dar-ekran");
    await kapat();
  });
  es(sayfaHatalari, [], "sayfa hatası / güvenlik satırı engeli yok");
} catch (hata) {
  failed += 1;
  console.log(`✗ ${hata.stack}`);
  await goruntu("hata-genel");
} finally {
  await browser.close();
  for (const b of baglantilar) b.destroy();
  aktarici.close();
  await sunucu.close();
}
console.log(`\nSONUÇ: ${passed} geçti, ${failed} kaldı (görüntüler ${OUT})`);
for (const h of hatalar) console.log(`  ✗ ${h.slice(0, 300)}`);
process.exitCode = failed ? 1 : 0;
