// ANA EKRAN SAYIMI — uydurma ofislerin verisi (ana-ekran-sayim.mjs'in yardımcısı). Bütün veri, açılan program kopyasının KENDİ API'siyle bir kez üretilir ve klasörde saklanır.
// Saat sahte ve duruktur; her istekte bir dakika ilerletilir (kayıt anları her üretimde aynı çıkar). Dış servise istek yoktur; Google Sheets yanıtını yerel sahte okuyucu verir.
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const PAROLA = "Sayim-Admin-2026!";
export const KISI_PAROLASI = "Sayim-Kisi-2026!";
export const AN = "2026-12-28T10:24:00+03:00"; // ekranın açıldığı an (öbür ofisler)
export const AN_DEVIR = "2027-01-05T10:00:00+03:00"; // devredilmiş ofis: yıl bitmiş olmalı
export const SHEET_URL = "https://docs.google.com/spreadsheets/d/1SayimUydurmaTablo/edit#gid=0";
export const ROLLER = ["yonetici", "avukat", "muhasebe", "personel"];
/** Aşağıdaki veri değişince artırılır: saklanan ofis yeniden üretilir. Aynı klasör iki sürüme verilirse (--veri) ikisi de birebir aynı veriyi açar. */
const VERI_SURUMU = "2";
const W = "/api/workspace";
const iki = n => String(n).padStart(2, "0");

// ---------- Tablolar ----------
const ADLAR = ["Ayşe Demir", "Mehmet Kaya", "Zeynep Arslan", "Emre Şahin", "Yıldız Koleji", "Mavi Yapı Ltd.", "Elif Aydın", "Hakan Koç", "Selin Öztürk", "Akasya Sitesi", "Burak Yılmaz", "Derya Çelik"];
const URUNLER = ["Mutfak Dolabı", "Gardırop", "Vestiyer", "Kapı Takımı", "Merdiven"];
const DURUMLAR = ["Üretimde", "Montajda", "Teslim Edildi", "Ölçü Alındı"];
const siparis = [["Dosya No", "Müşteri", "Telefon", "Ürün", "İlçe", "Sipariş Tarihi", "Teslim Tarihi", "Toplam", "Ödenen", "Kalan", "Durum", "Sorumlu"]];
for (let i = 0; i < 44; i += 1) {
  const toplam = 24000 + i * 1500;
  const odenen = Math.round(toplam / 4);
  const gun = i < 20 ? `${iki(3 + i)}.01.2027` : `${iki(1 + (i % 27))}.${iki(3 + (i % 9))}.2026`;
  // 3. satır bilerek tutmaz (Akıllı Denetim bulgusu: Kalan ≠ Toplam − Ödenen).
  siparis.push([`2026/${101 + i}`, `${ADLAR[i % 12]}${i >= 12 ? ` ${Math.floor(i / 12) + 1}` : ""}`, "0500 111 22 33", URUNLER[i % 5], ["Üsküdar", "Kadıköy", "Ataşehir"][i % 3], `${iki(1 + (i % 28))}.${iki(1 + (i % 12))}.2026`, gun, toplam, odenen, i === 2 ? toplam * 3 : toplam - odenen, DURUMLAR[i % 4], ["Yusuf", "Merve", "Can"][i % 3]]);
}
const basit = (ad, adet) => ({ name: ad, matrix: [["Kayıt No", "Ad Soyad", "Telefon", "Tarih", "Tutar"], ...Array.from({ length: adet }, (_, i) => [`${ad.slice(0, 2).toLocaleUpperCase("tr-TR")}-${i + 1}`, `${ADLAR[i % 12]} ${ad}`, "0532 123 45 67", `${iki(i + 1)}.11.2026`, 1000 + i * 250])] });
const genis = { name: "Geniş Liste", matrix: [["Sıra No", "Ad Soyad", ...Array.from({ length: 36 }, (_, i) => `Bilgi ${i + 1}`)], ...Array.from({ length: 5 }, (_, r) => [`G-${r + 1}`, `${ADLAR[r]} Geniş`, ...Array.from({ length: 36 }, (_, i) => `d${r + 1}-${i + 1}`)])] };
const altTablolu = {
  name: "Şantiye",
  matrix: [
    ["KAPI İŞLERİ"], ["Sıra No", "Usta", "Daire", "Tutar"], ["1", "Ali Usta", "D-1", 5000], ["2", "Veli Usta", "D-2", 6000], ["3", "Can Usta", "D-3", 7000], [],
    ["BOYA İŞLERİ"], ["Sıra No", "Ekip", "Kat", "Tutar"], ["1", "Mavi Ekip", "1. Kat", 8000], ["2", "Yeşil Ekip", "2. Kat", 9000], ["3", "Sarı Ekip", "3. Kat", 9500],
  ],
};
const SIPARIS_DOSYASI = { fileName: "siparis-takip.xlsx", sheets: [{ name: "Siparişler", matrix: siparis }, altTablolu, genis, ...["Teklifler", "Servis", "Keşif", "Garanti", "Şikâyet", "Numune", "Fuar", "Bayi", "Arşiv"].map((ad, i) => basit(ad, 3 + i))] };
const REHBER_DOSYASI = { fileName: "servis-rehberi.xlsx", sheets: [basit("Rehber", 6)] };
const icra = [["DOSYA NO", "BORÇLU", "ALACAKLI", "İCRA DAİRESİ", "TELEFON", "TAKİP TARİHİ", "TUTAR", "DURUM"]];
for (let i = 0; i < 24; i += 1) icra.push([`2026/${501 + i}`, `${ADLAR[i % 12]}${i >= 12 ? " Jr" : ""}`, ["Örnek Banka", "Deneme Finans"][i % 2], `${1 + (i % 4)}. İcra Dairesi`, "0532 111 22 33", `${iki(1 + i)}.0${1 + (i % 9)}.2026`, 10000 + i * 750, ["Devam ediyor", "İcra aşamasında", "Beklemede", "Kapanmış"][i % 4]]);
const ICRA_DOSYASI = { fileName: "icra-dosyalari.xlsx", sheets: [{ name: "Dosyalar", matrix: icra }, { name: "Kapananlar", matrix: [icra[0], ...icra.slice(1, 5).map((r, i) => [`2025/${i + 1}`, ...r.slice(1)])] }] };
const csv = satirlar => satirlar.map(r => r.join(",")).join("\n");
const SHEET_BAS = ["Kayıt No", "Ad Soyad", "Telefon", "Tarih", "Tutar"];
const SHEET_SATIR = Array.from({ length: 6 }, (_, i) => [`S-${i + 1}`, `${ADLAR[i]}`, "0500 111 22 33", `${iki(i + 1)}.12.2026`, String(1500 + i * 100)]);

// ---------- Sunucu ----------
/** Program kopyasını açar. kapali: dış istek yok (Sheets sahte okuyucudan). */
export async function programAc(R, klasor, { an = AN, sheetEksik = true } = {}) {
  process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
  const { createApp } = await import(pathToFileURL(path.join(R, "server/app.mjs")).href);
  const durum = { sheetEksik, dis: [] };
  const fetchImpl = async url => {
    const hedef = String(url);
    durum.dis.push(hedef);
    if (!hedef.startsWith("https://docs.google.com/") || /format=xlsx/.test(hedef)) return new Response("", { status: 500 });
    if (/\/edit/.test(hedef)) return new Response('<html><head><title>Uydurma Tablo - Google Sheets</title></head><body><script>[{"gid":"0","name":"Kişiler"}]</script></body></html>', { status: 200, headers: { "content-type": "text/html; charset=utf-8" } });
    return new Response(csv([SHEET_BAS, ...(durum.sheetEksik ? SHEET_SATIR.filter((_, i) => i !== 3) : SHEET_SATIR)]), { status: 200, headers: { "content-type": "text/csv; charset=utf-8" } });
  };
  const secenek = {
    dataDir: path.join(klasor, "data"), backupDir: path.join(klasor, "yedek"), logLevel: "silent", scheduleBackups: false, fetchImpl, now: { time: an, fixed: true },
    env: { HUKUK_ADMIN_PASSWORD: PAROLA, HUKUK_DATASET_AUTOSYNC: "0" }, license: { enforce: false, machineId: "7f3a91c24be05d6e8a1b2c3d4e5f6071" },
  };
  const yan = { app: null, port: 0, durum, yenidenAcildi: 0 };
  const ac = async () => {
    yan.app = createApp({ ...secenek, startLicenseTimers: false });
    yan.app.onRestartRequest?.(async () => {
      await yan.app.close();
      await ac();
      yan.yenidenAcildi += 1;
    });
    yan.port = (await yan.app.listen(yan.port, "127.0.0.1")).port;
  };
  await ac();
  yan.taban = `http://127.0.0.1:${yan.port}`;
  yan.kapat = () => yan.app.close();
  return yan;
}

/** API istemcisi: 200 dışı yanıt hata verir (ders 3). Her yazımda sahte saat bir dakika ilerler. */
export function istemci(yan) {
  let cerez = "";
  const iste = async (yontem, adres, govde, { ham } = {}) => {
    if (yontem !== "GET") yan.app.config.now.advance?.({ minutes: 1 });
    const r = await fetch(yan.taban + adres, { method: yontem, headers: { origin: yan.taban, cookie: cerez, ...(ham ? { "content-type": "application/octet-stream", "x-hof-upload": "1" } : { "content-type": "application/json" }) }, body: ham ? govde : govde === undefined ? undefined : JSON.stringify(govde) });
    const c = r.headers.getSetCookie?.() || [];
    if (c.length) cerez = c.map(x => x.split(";")[0]).join("; ");
    const j = await r.json().catch(() => ({}));
    if (r.status !== 200) throw Object.assign(new Error(`${yontem} ${adres} → ${r.status} ${JSON.stringify(j).slice(0, 400)}`), { status: r.status, govde: j });
    return j.data ?? j;
  };
  return { al: a => iste("GET", a), yaz: (a, b = {}) => iste("POST", a, b), koy: (a, b = {}) => iste("PUT", a, b), dosya: (a, b) => iste("POST", a, b, { ham: true }), giris: (username, password) => iste("POST", "/api/auth/login", { username, password }) };
}

async function kisiler(api) {
  for (const [role, name] of [["avukat", "Avukat Kişi"], ["muhasebe", "Muhasebe Kişi"], ["personel", "Personel Kişi"]]) await api.yaz("/api/admin/users", { username: role, name, role, password: KISI_PAROLASI, mustChangePassword: false });
}
async function tablo(api, dosya, { mode = "replace", sector = "" } = {}) {
  const s = await api.yaz(`${W}/dataset/stage`, { kind: "excel", ...dosya });
  await api.yaz(`${W}/dataset/commit`, { stageId: s.stageId || s.id, mode, name: dosya.fileName, confirm: true });
  if (sector) await api.yaz(`${W}/insight/sector`, { sectorId: sector, source: "manual" });
  await api.yaz(`${W}/insight/intro`);
}
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAIAAAACUFjqAAAAEklEQVR4nGP4z8CAB+GTG8HSALfKY52fTcuYAAAAAElFTkSuQmCC", "base64");
const PDF = Buffer.from("%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n");
const kayitYolu = key => `${W}/cases/${encodeURIComponent(key)}`;
async function kayitDoldur(api, key, title) {
  const y = kayitYolu(key);
  await api.yaz(`${y}/notes`, { note: "Ölçü yeniden alınacak." });
  await api.yaz(`${y}/phones`, { phone: "05321112233", label: "Eşi" });
  for (const [ad, govde] of [["kapi.png", PNG], ["mutfak.png", PNG], ["sozlesme.pdf", PDF]]) await api.dosya(`${y}/documents?name=${encodeURIComponent(ad)}&title=${encodeURIComponent(title)}`, govde);
}

async function isletme(api) {
  await api.yaz(`${W}/cash/opening`, { amount: "18.500", date: "2026-01-02" });
  const zir = await api.yaz(`${W}/bank/accounts`, { bankName: "Ziraat Bankası", name: "Ana Hesap", kind: "demand", currency: "TRY", opening: { date: "2026-01-02", amount: "142.000", confirmed: true } });
  const gar = await api.yaz(`${W}/bank/accounts`, { bankName: "Garanti BBVA", name: "Tahsilat Hesabı", kind: "demand", currency: "TRY", opening: { date: "2026-01-02", amount: "68.250", confirmed: true } });
  const cari = async (name, type) => (await api.yaz(`${W}/accounts`, { name, type, registeredOn: "2026-01-02" })).id;
  const mus = [];
  for (const ad of ADLAR.slice(0, 10)) mus.push(await cari(ad, "customer"));
  const ted = [];
  for (const ad of ["Deniz Ahşap", "Koçak Hırdavat", "Lamine Dünyası"]) ted.push(await cari(ad, "supplier"));
  const ev = await cari("Dükkân Sahibi", "other");
  const st = {};
  for (const [n, al, sa, q, min] of [["MDF Lam 18 mm", 1450, 2100, 64, 30], ["Menteşe", 42, 75, 38, 100], ["Ray 45 cm", 185, 290, 22, 40], ["Tutkal 5 Kg", 540, 780, 6, 10], ["Cam Raf", 320, 510, 31, 15]])
    st[n] = (await api.yaz(`${W}/stock`, { name: n, unit: "Adet", unitPrice: String(al), salePrice: String(sa), openingQty: String(q), minQty: String(min), openingCash: false, openingDate: "2026-01-05" })).id;
  const kalem = (name, qty, unitPrice, ek = {}) => ({ name, qty, unitPrice, discountRate: 0, vatRate: 20, ...ek });
  const zorla = { similarOk: true, cashForce: true, bankForce: true };
  for (let ay = 9; ay <= 12; ay += 1) {
    const k = ay - 9;
    for (let j = 0; j < 3; j += 1) {
      const m = mus[(k * 3 + j) % mus.length];
      const tut = [18500, 32000, 24500][j] + k * 2600;
      await api.yaz(`${W}/invoices`, { scenario: "goods_sale", accountId: m, issueDate: `2026-${iki(ay)}-${iki(4 + j * 6)}`, lines: [kalem(URUNLER[j], 1, tut)], payment: { rest: "open", dueDate: ay === 12 ? `2027-01-${iki(8 + j * 5)}` : `2026-${iki(ay + 1)}-${iki(10 + j * 4)}` }, force: true });
      if (ay < 12) await api.yaz(`${W}/accounts/${m}/entries`, { kind: "in", amount: String(Math.round(tut * (j === 2 ? 0.6 : 1.1))), date: `2026-${iki(ay)}-${iki(12 + j * 6)}`, ...(j % 2 ? { method: "bank", bankAccountId: gar.id } : { method: "cash" }), ...zorla, note: "Tahsilat" });
    }
    await api.yaz(`${W}/invoices`, { scenario: "goods_purchase", accountId: ted[k % 3], number: `T-${101 + k}`, issueDate: `2026-${iki(ay)}-06`, pricesIncludeVat: false, lines: [kalem("MDF Lam 18 mm", 8 + k, 1450, { itemId: st["MDF Lam 18 mm"] })], payment: { rest: "open", dueDate: `2026-${iki(Math.min(12, ay + 1))}-28` }, force: true });
    await api.yaz(`${W}/accounts/${ev}/entries`, { kind: "out", amount: "22000", date: `2026-${iki(ay)}-05`, method: "bank", bankAccountId: zir.id, expense: true, expenseCode: "rent", ...zorla, note: "Dükkân kirası" });
  }
  await api.yaz(`${W}/accounts/${mus[0]}/entries`, { kind: "in", amount: "12500", date: "2026-12-28", method: "cash", similarOk: true, note: "Tahsilat" });
  await api.yaz(`${W}/accounts/${mus[4]}/entries`, { kind: "in", amount: "28000", date: "2026-12-28", method: "bank", bankAccountId: gar.id, similarOk: true, note: "Havale" });
  await api.yaz(`${W}/accounts/${ted[1]}/entries`, { kind: "out", amount: "3400", date: "2026-12-28", method: "cash", ...zorla, note: "Hırdavat" });
  for (const [direction, serialNo, bank, amount, dueDate, accountId] of [["in", "A-20418", "Akbank", "45000", "2027-01-05", mus[5]], ["in", "S-771", "", "18000", "2026-12-30", mus[7]], ["out", "Z-3301", "Ziraat Bankası", "26500", "2026-12-31", ted[0]]])
    await api.yaz(`${W}/cheques`, { direction, instrument: serialNo.startsWith("S") ? "note" : "cheque", serialNo, bank, amount, issueDate: "2026-12-10", dueDate, accountId });
  for (const [i, total, count, firstDue] of [[1, 36000, 6, "2026-10-15"], [2, 24000, 4, "2026-11-28"], [6, 48000, 8, "2026-12-29"]]) await api.yaz(`${W}/plans`, { accountId: mus[i], name: ADLAR[i], total: String(total), mode: "auto", count, firstDue });
  return { mus, ted };
}

const OFISLER = {
  /** Genel sektör: Excel (12 sekme; biri alt tablolu, biri 38 kolonlu), ikinci Excel sayfası, boş (serbest) sayfa, günlük para hareketleri, dolu kayıt, görev, ileti. */
  async genel(api) {
    await kisiler(api);
    await tablo(api, REHBER_DOSYASI);
    await tablo(api, SIPARIS_DOSYASI, { mode: "session", sector: "genel" });
    await isletme(api);
    await kayitDoldur(api, "2026/101", "Ayşe Demir");
    await api.yaz(`${W}/plans`, { name: "Ayşe Demir", caseKey: "2026/101", caseTitle: "Ayşe Demir", registeredOn: "2026-12-01", total: "24000", mode: "auto", count: 4, firstDue: "2026-12-15" });
    const liste = await api.al("/api/admin/users");
    const personel = (liste.users || liste).find(u => u.username === "personel");
    await api.yaz(`${W}/tasks`, { title: "Montaj gününü ara", caseKey: "2026/101", assigneeId: personel.id, dueDate: "2026-12-29", priority: "urgent" });
    const serbest = await api.yaz(`${W}/free`, { name: "Not Defteri", columns: 4, rows: 6, names: ["İş", "Adet", "Fiyat", "Tutar"] });
    const hucre = [["Kapı", "2", "1500", "=B1*C1"], ["Raf", "5", "300", "=B2*C2"], ["Toplam", "", "", "=TOPLA(D1:D2)"]].flatMap((satir, r) => satir.flatMap((raw, c) => (raw ? [{ r, c, raw }] : [])));
    await api.koy(`${W}/free/${serbest.id}/cells`, { cells: hucre });
  },
  /** İcra takibi açık sektör, iki şirket, haciz kaydı. */
  async icra(api) {
    await kisiler(api);
    await tablo(api, ICRA_DOSYASI, { sector: "hukuk-icra" });
    await kayitDoldur(api, "2026/501", "Ayşe Demir");
    await api.yaz(`${kayitYolu("2026/501")}/liens`, { title: "34 ABC 101 plakalı araç", placedAt: "2026-01-02" });
    await api.yaz(`${W}/cash/opening`, { amount: "7.500", date: "2026-01-02" });
    await api.yaz("/api/companies", { code: "002", name: "İkinci Ofis" });
  },
  /** Hiç veri yok. */
  async bos(api) {
    await kisiler(api);
  },
  /** Yalnız cari ve kasa var; Excel hiç yüklenmemiş. */
  async excelsiz(api) {
    await kisiler(api);
    await isletme(api);
  },
  /** Google Sheets bağlı sayfa; bir satır bağlı tablodan silinmiş. */
  async sheets(api, yan) {
    await kisiler(api);
    yan.durum.sheetEksik = false;
    const s = await api.yaz(`${W}/dataset/stage`, { kind: "sheets", url: SHEET_URL });
    await api.yaz(`${W}/dataset/commit`, { stageId: s.stageId || s.id, mode: "replace", name: "Uydurma Tablo", link: true, confirm: true });
    await api.yaz(`${W}/insight/sector`, { sectorId: "genel", source: "manual" });
    await api.yaz(`${W}/insight/intro`);
    await kayitDoldur(api, "S-4", "Emre Şahin");
    yan.durum.sheetEksik = true;
    await api.yaz(`${W}/dataset/sync`);
  },
  /** 2026 yılı devredilmiş ofis (2.5.5'in Yıl Sonu Devri). */
  async devir(api, yan) {
    await kisiler(api);
    await tablo(api, REHBER_DOSYASI, { sector: "genel" });
    const c = (await api.yaz(`${W}/accounts`, { name: "Kapalı Müşteri", type: "customer" })).id;
    await api.yaz(`${W}/cash/opening`, { amount: "50000", date: "2026-01-01" });
    const hareket = (kind, amount, date, note, ek = {}) => api.yaz(`${W}/accounts/${c}/entries`, { kind, amount, date, note, ...ek });
    await hareket("debt", "1000", "2026-12-05", "Aralık satışı");
    await hareket("in", "1000", "2026-12-20", "Aralık tahsilatı", { method: "cash", cashForce: true });
    await hareket("debt", "333", "2027-01-01", "Ocak borcu");
    await api.yaz(`${W}/cash`, { kind: "out", amount: "25", date: "2026-12-31", description: "Yıl sonu gideri" });
    const govde = { company: "sirket-001", cutoff: "2026-12-31", option: "borc-alacak" };
    const bekle = async (adres, bitti) => {
      for (let i = 0; i < 2400; i += 1) {
        const is = await api.al(adres).catch(e => (e.status === 503 || !e.status ? { state: "running" } : Promise.reject(e)));
        if (bitti(is)) return is;
        await new Promise(r => setTimeout(r, 25));
      }
      throw new Error(`${adres}: süre doldu`);
    };
    const on = await api.yaz("/api/admin/devir/preview", govde);
    const onizleme = await bekle(`/api/admin/devir/preview/${on.id}`, is => is.state !== "running");
    if (onizleme.state !== "done") throw new Error(`devir ön izlemesi: ${JSON.stringify(onizleme.error || onizleme).slice(0, 500)}`);
    const is = await api.yaz("/api/admin/devir/uygula", { ...govde, previewId: on.id });
    const son = await bekle(`/api/admin/devir/uygula/${is.id}`, x => x.state !== "running");
    if (son.state !== "done") throw new Error(`devir: ${JSON.stringify(son.error || son).slice(0, 500)}`);
  },
};
export const OFIS_ADLARI = Object.keys(OFISLER);
export const anOf = ofis => (ofis === "devir" ? AN_DEVIR : AN);

/** Ofisi üretir (klasörde bu veri sürümünün "tamam" işareti varsa dokunmaz). Dönüş: klasör. */
export async function ofisKur(R, kok, ofis) {
  const klasor = path.join(kok, ofis);
  const isaret = path.join(klasor, "tamam");
  if (existsSync(isaret) && readFileSync(isaret, "utf8") === VERI_SURUMU) return klasor;
  // Yarıda kalan ya da aynı anda iki süreçte üretilen ofis yarım klasör bırakmasın: ayrı adla üretilir, bitince yerine konur.
  const yapim = `${klasor}-yapim-${process.pid}`;
  rmSync(yapim, { recursive: true, force: true });
  mkdirSync(yapim, { recursive: true });
  // Kayıtlar ekranın açıldığı andan önce, aynı gün girilir.
  const yan = await programAc(R, yapim, { an: ofis === "devir" ? "2027-01-05T07:00:00+03:00" : "2026-12-28T07:00:00+03:00" });
  try {
    const api = istemci(yan);
    await api.giris("admin", PAROLA);
    await OFISLER[ofis](api, yan);
    await new Promise(r => setTimeout(r, 300));
  } finally {
    await yan.kapat();
  }
  writeFileSync(path.join(yapim, "tamam"), VERI_SURUMU);
  if (!(existsSync(isaret) && readFileSync(isaret, "utf8") === VERI_SURUMU)) {
    rmSync(klasor, { recursive: true, force: true });
    renameSync(yapim, klasor);
  } else rmSync(yapim, { recursive: true, force: true });
  return klasor;
}
