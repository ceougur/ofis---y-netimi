// KABUL 4/4 — MI-3 kaydın adı ve EH-1 WhatsApp numarası, ekrandan. Koş: kos.sh tablo kabul-ekran-2.mjs [--bugun]
import { bolum, hucre, bitir, yukle, satir, sirala, duzelt, gorunum, gun, iste, ekranSira } from "./ortak.mjs";
import { P, tarayici, ac, gor, dene, tablo, baslik, sec, formAc, kutu, yaz, kapat, yeniKayit, dugme } from "./ekran-ortak.mjs";
const S = "PORTFÖY", B = ["TARİH", "TİP", "MÜLK SAHİBİ", "TELEFON", "ADRES", "KAT NO"], A = "Kayıt Adı";
// Dört satır başlığın dört hâlini ayırır; kişi, adres ve ad hep farklı metin.
const R = [[gun(-3), "DAİRE", "Örnek Sahip Bir", "0500 111 22 33", "Lale Sokak 12", "7"], [gun(-4), "VİLLA", "", "0500 111 22 44", "Gül Sokak 3", "9"], [gun(-5), "ARSA", "", "", "", ""]];
const br = await tarayici();
const ad = async (p, metin, bek, ms) => { await sec(p, metin); return gor(() => baslik(p), bek, ms); };
await bolum(["201", "202", "203", "204", "205", "206", "207", "208", "209", "210"], async (a, sv) => {
  await yukle(a, { [S]: [B, ...R] }); const p = await ac(br, sv.base);
  hucre("201", "DEĞİŞMEZ ad yokken başlık: kişi / kişi boşsa Adres / ikisi de boşsa Kayıt N", ["Örnek Sahip Bir", "Gül Sokak 3", "Kayıt 3"], [await ad(p, "DAİRE", "Örnek Sahip Bir"), await ad(p, "VİLLA", "Gül Sokak 3"), await ad(p, "ARSA", "Kayıt 3")]);
  const f = await formAc(p), m = await dene(async () => { const k = kutu(p, A); return [await k.getAttribute("maxlength", { timeout: 1000 }), (await p.innerText(P)).includes("Boş bırakırsanız program adı kendisi seçer.")]; });
  const uzun = await dene(async () => { await kutu(p, A).fill("x".repeat(81)); await kutu(p, "TİP").fill("UZUNAD"); await p.locator(`${P} button[type=submit]`).last().click(); await p.getByText("Kayıt Adı en çok 80 karakter olabilir.").first().waitFor({ timeout: 3000 }); return [(await kutu(p, A).inputValue()).length, Boolean(await satir(a, r => r.TİP === "UZUNAD"))]; });
  hucre("202", "Yeni Kayıt formunun ilk kutusu 'Kayıt Adı', yardım metni; öbür kutular tablo sırasında; 81 karakter kesilmez, açık iletiyle durur, kayıt oluşmaz", [[A, ...B], [null, true], [81, false]], [f, m, uzun]); await p.reload(); await p.waitForSelector(".hof-toolbar-new"); await p.waitForFunction(() => window.HOF?.data?.rows?.length);
  const d = await dene(async () => { await formAc(p); await kutu(p, A).click({ timeout: 1000 }); await kapat(p); await yeniKayit(p, { [A]: "Köşe Portföy", TİP: "DÜKKAN", "MÜLK SAHİBİ": "Örnek Sahip İki", ADRES: "Menekşe Sokak 5" }); }); await kapat(p);
  const x = await gor(async () => (await satir(a, r => r.TİP === "DÜKKAN"))?.[A], "Köşe Portföy", 1500);
  hucre("203", "formda yazılan ad kartın başlığı ve kayıtta durur; Mülk Sahibi aynen", ["oldu", "Köşe Portföy", "Köşe Portföy", "Örnek Sahip İki"], [d, d === "oldu" ? await ad(p, "Menekşe", "Köşe Portföy") : null, x, (await satir(a, r => r.TİP === "DÜKKAN"))?.["MÜLK SAHİBİ"]]);
  const adYaz = async (metin, deger) => dene(async () => { await sec(p, metin); await p.locator('.detail-panel button[aria-label="Kayıt Adını Değiştir"]').click({ timeout: 1500 }); await yaz(p, A, deger); await dugme(p, "Kaydet").click(); await p.waitForSelector(P, { state: "detached" }); });
  const e = await adYaz("Lale Sokak", "Deniz Manzaralı"); await kapat(p);
  hucre("204", "Excel'den gelen kayda karttan ad verilir", ["oldu", "Deniz Manzaralı", "Örnek Sahip Bir"], [e, await ad(p, "Lale Sokak", "Deniz Manzaralı", 3000), (await satir(a, r => r.ADRES === "Lale Sokak 12"))["MÜLK SAHİBİ"]]);
  await p.fill(".search-field input", "deniz manz"); const say = await gor(() => p.locator(".dynamic-table tbody tr").count(), 1, 2000), ilk = await p.locator(".dynamic-table tbody tr").first().innerText().catch(() => ""); await p.fill(".search-field input", ""); await gor(async () => (await p.locator(".dynamic-table tbody tr").count()) >= 3, true);
  hucre("205", "arama kayıt adını bulur", [1, true], [say, ilk.includes("Lale Sokak 12")]);
  const g = await adYaz("Lale Sokak", ""); await kapat(p);
  hucre("206", "ad boşaltılınca başlık bugünkü kurala döner", ["oldu", "Örnek Sahip Bir"], [g, await ad(p, "Lale Sokak", "Örnek Sahip Bir", 3000)]);
  hucre("207", "ad sütunu varken adsız, kişisiz kayıtta başlık yine Adres; ikisi de boşsa Kayıt N", [true, "Gül Sokak 3", true], [await gor(async () => (await tablo(p)).includes(A), true, 1500), await ad(p, "VİLLA", "Gül Sokak 3"), /^Kayıt \d+$/.test(await ad(p, "ARSA", "Kayıt 4", 1500))]);
  const D = ["KAT NO", ...(await ekranSira(a, S)).filter(k => k !== "KAT NO")], r = await sirala(a, S, D); await p.reload(); await p.waitForSelector(".dynamic-table tbody tr");
  hucre("208", "yönetici KAT NO'yu başa alınca adsız kayıtların başlığı değişmez", [200, "KAT NO", "Gül Sokak 3", "Örnek Sahip Bir"], [r.status, (await gor(async () => (await tablo(p))[0], "KAT NO", 1500)), await ad(p, "VİLLA", "Gül Sokak 3"), await ad(p, "Lale Sokak", "Örnek Sahip Bir")]);
  await sec(p, "DAİRE"); await p.locator(".detail-panel button", { hasText: "Düzenle" }).click(); await p.waitForSelector(P); const h = await p.innerText(`${P} h2`); await kapat(p);
  hucre("209", "DEĞİŞMEZ karttaki Düzenle penceresi açılır", true, /Bilgilerini Düzenle/.test(h));
  hucre("210", "DEĞİŞMEZ kalem (sütun adı) kart alanlarında durur, ad düğmesiyle karışmaz", true, (await p.locator('.detail-panel .hof-col-edit[aria-label^="Kolonun adını"]').count()) >= B.length);
});
await bolum(["211", "212", "213"], async (a, sv) => {
  await yukle(a, { [S]: [B, ...R] }); const g = await gorunum(a); await duzelt(a, g.rows[1].__hofKey, A, "Köşe Portföy"); await duzelt(a, g.rows[0].__hofKey, A, "Deniz Manzaralı"); const p = await ac(br, sv.base);
  const once = async (metin, bek) => { await sec(p, metin); await gor(() => baslik(p), bek, 2000); await p.evaluate(() => { HOF.workspace.payment(); }); await p.waitForSelector(`${P} input[name="name"]`); const v = await p.inputValue(`${P} input[name="name"]`); await kapat(p); return v; };
  hucre("211", "DEĞİŞMEZ kaydın carisi yokken Tahsilat → cari formu: Cari Adı'na Kayıt Adı DOLMAZ (kişi varsa kişi, yoksa bugünkü başlık)", ["Örnek Sahip Bir", "Gül Sokak 3"], [await once("Lale Sokak", "Deniz Manzaralı"), await once("Gül Sokak", "Köşe Portföy")]);
  await p.locator(".hof-side-item", { hasText: "Cari" }).first().click(); await p.locator(`${P} button`, { hasText: "+ Yeni Cari" }).first().click(); const k = p.locator(`${P} input[name="caseTitle"]`).last(); await k.waitFor(); await k.click(); await p.keyboard.type("Gül Sokak", { delay: 15 }); const o = p.locator(`${P} li[role=option]`).first(); await o.waitFor(); const et = await o.innerText(); await o.click();
  const n = await gor(() => p.locator(`${P} input[name="name"]`).last().inputValue(), "x", 600); await kapat(p);
  hucre("212", "Cari → 'Tablodaki Kayıt' seçimi: listede Kayıt Adı da yazar", true, et.includes("Köşe Portföy"));
  hucre("213", "DEĞİŞMEZ aynı seçimde Cari Adı'na Kayıt Adı girmez", [true, false], [n.length > 0, n.includes("Köşe Portföy")]);
});
// EH-1: karttaki WhatsApp düğmesi hangi adresi açıyor; TUTAR hemen TELEFON'dan önce (",00" tuzağı).
const TEL = [["+49 1512 3456789", "4915123456789"], ["+1 (505) 123-4567", "15051234567"], ["0049 1512 3456789", "4915123456789"], ["+44 7500 123456", "447500123456"], ["Tel:0049 1512 3456789", "4915123456789"]];
const TR = ["0500 111 22 33", "500 111 22 33", "05001112233", "+90 500 111 22 33", "+905001112233", "0090 500 111 22 33", "90 500 111 22 33", "0 (500) 111 22 33", "0500-111-22-33", "0500.111.22.33", "+0500 111 22 33"];
await bolum(["221", "222", "223", "224", "225"], async (a, sv) => {
  const T = ["AD SOYAD", "TUTAR", "TELEFON"], hepsi = [...TEL.map(x => x[0]), ...TR, "+49 1512 3456789 / 0500 111 22 33", "0500 111 22 33 / +49 1512 3456789", "0212 555 44 33"];
  await yukle(a, { [S]: [T, ...hepsi.map((t, i) => [`Örnek Kişi ${String.fromCharCode(65 + i)}`, "1.250,00", t])] }); const p = await ac(br, sv.base);
  const bas = async i => { await sec(p, `Örnek Kişi ${String.fromCharCode(65 + i)}`); await gor(() => p.getAttribute(".detail-panel", "data-hof-key").then(k => k === (window_k[i])), true, 2000); await p.evaluate(() => { window.__acilan = []; }); await p.locator(".detail-panel button", { hasText: "WhatsApp" }).first().click(); return p.evaluate(() => (window.__acilan[0] || "").replace("https://wa.me/", "")); };
  const window_k = (await gorunum(a)).rows.map(r => r.__hofKey); const l = []; for (let i = 0; i < hepsi.length; i += 1) l.push(await bas(i)); const n = TEL.length, m = n + TR.length;
  hucre("221", `karttaki WhatsApp düğmesi yurt dışı numarayı olduğu gibi açar: ${TEL.map(x => x[0]).join(" · ")}`, TEL.map(x => x[1]), l.slice(0, n));
  hucre("222", "DEĞİŞMEZ Türk numarasının on bir yazılışı (önünde 1.250,00 tutarı) aynı numara", TR.map(() => "905001112233"), l.slice(n, m));
  hucre("223", "hücrede iki numara varsa soldaki açılır", ["4915123456789", "905001112233"], [l[m], l[m + 1]]);
  hucre("224", "DEĞİŞMEZ sabit hatta WhatsApp açılmaz", "", l[m + 2]);
  // Cari, taksit ve fatura düğmeleri aynı yardımcıyı kullanır: carinin kartındaki düğmenin adresi.
  const c = await iste(a.post("/api/workspace/accounts", { name: "Örnek Yurtdışı", phone: "+49 1512 3456789", registeredOn: new Date().toISOString().slice(0, 10) }), "cari");
  await p.evaluate(() => { HOF.toast = HOF.toast; }); await p.locator(".hof-side-item", { hasText: "Cari" }).first().click(); await p.locator(`${P}`).getByText("Örnek Yurtdışı").first().click(); const w = p.locator(`${P} button.hof-whatsapp[data-act="whatsapp"]`).first(); await w.waitFor();
  hucre("225", "cari kartındaki WhatsApp düğmesi de aynı kuralla", [true, "4915123456789"], [Boolean(c.id), await w.getAttribute("data-wa")]);
});
// 90'ı unutulmuş Türk cebi bugün doğru açılıyor, öyle kalır; ilk öbeği iki hane olan +53 … ülke kodudur (tablo sayfası 20 satır: ayrı bölüm).
await bolum(["227", "228"], async (a, sv) => {
  const K = [["Örnek Kişi A", "+500 111 22 33"], ["Örnek Kişi B", "+5001112233"], ["Örnek Kişi C", "00500 111 22 33"], ["Örnek Kişi D", "+53 5001 1122"]];
  await yukle(a, { [S]: [["AD SOYAD", "TUTAR", "TELEFON"], ...K.map(([x, t]) => [x, "1.250,00", t])] }); const p = await ac(br, sv.base), l = [];
  for (const [x] of K) { await sec(p, x); await gor(() => baslik(p), x); await p.evaluate(() => { window.__acilan = []; }); await p.locator(".detail-panel button", { hasText: "WhatsApp" }).first().click(); l.push(await p.evaluate(() => (window.__acilan[0] || "").replace("https://wa.me/", ""))); }
  hucre("227", "DEĞİŞMEZ 90'ı unutulmuş Türk cebi: +500 111 22 33 · +5001112233 · 00500 111 22 33", ["905001112233", "905001112233", "905001112233"], l.slice(0, 3));
  hucre("228", "+53 5001 1122 (ilk öbek iki hane) ülke koduyla", "5350011122", l[3]);
});
await bolum(["226"], async (a, sv) => {
  await yukle(a, { [S]: [["AD SOYAD", "TELEFON"], ["Örnek Kişi A", "+49 1512 3456789"], ["Örnek Kişi B", "0500 111 22 33"]] }); const p = await ac(br, sv.base); const l = [];
  for (const k of ["A", "B"]) { await sec(p, `Örnek Kişi ${k}`); await gor(() => baslik(p), `Örnek Kişi ${k}`); await p.locator(".detail-panel button", { hasText: "Telefon" }).first().click(); await p.waitForSelector(P); l.push(await p.locator(`${P} .hof-phone-list strong`).allInnerTexts()); await kapat(p); }
  hucre("226", "Telefon penceresi yurt dışı numarayı ülke koduyla, Türk numarasını bugünkü gibi yazar", [["+4915123456789"], ["0500 111 22 33"]], l);
});
await br.close();
const BUGUN_TUTMAZ = ["202", "203", "204", "205", "206", "207", "208", "212", "221", "223", "225", "226", "228"];
bitir(BUGUN_TUTMAZ);
