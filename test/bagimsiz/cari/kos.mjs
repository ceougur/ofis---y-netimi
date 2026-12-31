#!/usr/bin/env node
// Bağımsız CARİ / EVRAK kâhini — kara kutu koşucusu (2.4.4 madde 31a, B1–B2; dil "destekofis-cari/3", /2 ve /1, KARARLAR.md).
// /3 (2.4.5 madde 0b, 24.10.2026): kayıt tahsilatı kapısı (K1; POST/PUT 410 case-payments-closed, DELETE + Silinenler açık), Tablodan Aktar kapısı (410
// table-transfer-closed; eski aktarımın Geri Al'ı açık), uyarı kapısı (madde 4: /dues, Anlık Durum Vade Takip, Nakit Akış Projeksiyonu'nda tablo tutar kalemi yok;
// tutarsız tablo tarihleri `deadlines` KALIR), cari borç vadesi (madde 6: dueDate / expectedDate, S1 FIFO `remaining`, `account|<entryId>` kalemleri). Sunucu anahtarları
// startTestServer seçenekleri `legacyCasePayments` / `legacyTableTransfer` ile verilir (varsayılan KAPALI; senaryonun `anahtar`ı ve `sunucu_yeniden` adımı açar).
//   --legacy: BÜTÜN /1 /2 senaryoları (2.4.5 kararıyla geçersiz olanlar dahil) + rastgele UX18, üç anahtar AÇIK (legacyCasePayments, legacyTableTransfer,
//   legacyTableDues — K1, K4.1) sunucuda, 2.4.4 kurallarıyla. Varsayılan kipte üçü de AÇIKÇA false verilir (K1.2: test yardımcısı seçenek verilmezse açar).
// 2.4.6 (madde 0, 25.10.2026; KARARLAR.md §9): kural seti "2.4.6" VARSAYILAN — 2.4.5 + KS8 iade geri ödemesi (madde 9 / DB1: müşteriye cari "Ödeme" iadeye bağlanır),
// KS9 faturasız Alış İadesi (preturn) gerçek yol + simetrik geri tahsilat (madde 10), KS10 Nakit Akış Projeksiyonu'nda cari vadeli kalemler (madde 11). `--kural 2.4.5`
// 2.4.5 beklentileriyle koşar. Her /3 senaryoda "2.4.6 kararıyla değişen beklenti" (2.4.5 ↔ 2.4.6 kâhin çıktısı farkı) sayılır; programla her fark bu sınıfta mı yazılır.
// 2.4.9 (03.11.2026; KARARLAR.md §12): kural seti "2.4.9" VARSAYILAN — 2.4.6 + C1 HAREKETLİ CARİ SİLİNEMEZ (cari_sil 409 account-has-movements; hareketsiz cari Silinenler'e;
// silinmiş cariye para hareketi yazılamaz; Pasife Al; Geri Al Y2). `--kural 2.4.6` 2.4.6 beklentileriyle koşar; her senaryoda "2.4.9 kararıyla değişen beklenti" sayılır.
// Yeni adımlar: cari_geri_yukle, pasife_al, kart_sil, kart_geri_yukle, fatura_sil, fatura_geri_yukle, urun_sil; kart_ac tutar "0" (sıfır kart). Uç / alan adları kara kutu
// yoklamasından (ORTAM; not defteri kahin-cari-249-yokla/yokla1–4.mjs).
// /2 (23.10.2026): B3 Tablodaki Kişiler borcu (sekme türü "serbest": başlıklar ve hücre metinleri senaryodan aynen), B4 Nakit Akışı / Kasa raporu Kasa
// giriş-çıkışı (GET /api/workspace/reports/nakit-akis → report.totals.cashIn/cashOut; GET /api/workspace/cash?method=cash → totals.in/out), B5 Nihai
// Tüketici (POST /api/workspace/invoices/retail-account → {id, name, created}); uçlar test/nakit-akis-kasa-mm6, test/nihai-tuketici-u1-244 ÇAĞRI
// satırlarından, yanıt biçimi kara kutu yoklamasından (not defteri yokla3.mjs).
//
//   node test/bagimsiz/cari/kos.mjs [senaryo.json …] [--tohum 1-3 --islem 60] [--tur ux18|s1] [--cikti <klasör>] [--mutasyonsuz] [--legacy | --kural 2.4.5|2.4.6]
//   node test/bagimsiz/cari/kos.mjs --yapim-asamasi-yaz [--mutasyonsuz]   (S100: YAPIM-ASAMASI.json'u bugünkü farklardan yazar — aşağıda "YAPIM AŞAMASI listesi")
//
// Ne yapar:
//   1. Her senaryoyu ayrı, boş bir programda koşar (test/helpers.mjs startTestServer; sahte saat = senaryonun "bugun"ü 09:00'dan akar;
//      lisans servisi 127.0.0.1:9 — ders 30). Adımlar programın GERÇEK HTTP uçlarıyla gönderilir (uç adları KARARLAR.md §3'te,
//      nereden öğrenildikleriyle). Her kontrol adımında durum programın KENDİ uçlarından okunur (cari kartı, fatura kartı, taksit kartı,
//      Kasa, Ana Defter mizanı, Tablodaki Kişiler raporu); koşucu beklenen değer HESAPLAMAZ.
//   2. model.py'yi (programın kodunu görmeden yazılmış kâhin) ayrı süreçte çalıştırır, anahtar anahtar karşılaştırır. Fark sınıfı kuralın
//      etiketinden: KULLANICI / PLAN / GİB / EDM → BULGU; AJAN / YAYGIN → İNCELE (KURALLAR-244.md başı). Okunamayan değer fark sayılır (ders 4).
//   3. Mutasyon (kâhinin dişi): model.py --mutasyon N her senaryo kümesinde en az bir denetimi değiştirmeli; değiştirmeyen = YAKALANMADI.
// Çıkış: 0 yalnız fark yok + okuma hatası yok + yakalanmayan mutasyon yok. Son satır "N/M denetim geçti" (tools/kanit.mjs tanır).
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..", "..");
// Sınanan program: varsayılan bu depo; KAHIN_PROGRAM_KOKU=<klasör> ile başka bir kopya (ör. eski sürüm, ders 23: ayrı kopyada) koşulur.
const PROGRAM_KOKU = process.env.KAHIN_PROGRAM_KOKU ? path.resolve(process.env.KAHIN_PROGRAM_KOKU) : ROOT;
const { startTestServer, ADMIN_PASSWORD } = await import(pathToFileURL(path.join(PROGRAM_KOKU, "test", "helpers.mjs")).href);
const PYTHON = process.env.PYTHON || (process.platform === "win32" ? "python" : "python3");
const BIRINCIL = new Set(["KULLANICI", "PLAN", "GIB", "EDM", "BAŞ MİMAR"]);

const argv = process.argv.slice(2);
const opt = name => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : null);
const OUT = opt("--cikti") ? path.resolve(opt("--cikti")) : mkdtempSync(path.join(tmpdir(), "kahin-cari-"));
mkdirSync(OUT, { recursive: true });
let dosyalar = argv.filter((a, i) => a.endsWith(".json") && argv[i - 1] !== "--cikti");
// Bağımsız çağrı (dosya ve tohum verilmeden): bütün elle senaryolar + rastgele tohum 1–2 × 60 işlem (UX18 /2 ve S1 /3; --legacy'de rastgele yok).
const LEGACY = argv.includes("--legacy");
// Kural seti: --legacy → 2.4.4; değilse --kural (varsayılan 2.4.9; 2.4.6 / 2.4.5 karşılaştırma için)
// 2.5.0 (06.11.2026; KARARLAR.md §13): kural seti "2.5.0" VARSAYILAN — 2.4.9 + Ç5 (açılış 519, KG-5, S49, tek yükümlülük kuyruğu, B1 gecikmiş); `--kural 2.4.9` eski beklentiler
const KURAL = LEGACY ? "2.4.4" : opt("--kural") || "2.5.0";
if (!["2.4.4", "2.4.5", "2.4.6", "2.4.9", "2.5.0"].includes(KURAL)) throw new Error(`kural seti bilinmiyor: ${KURAL}`);
// "<KURAL> kararıyla değişen beklenti" sınıfı: bir önceki kural setinin kâhin çıktısıyla fark (2.4.6 ↔ 2.4.5, 2.4.9 ↔ 2.4.6, 2.5.0 ↔ 2.4.9)
const ONCEKI = { "2.4.6": "2.4.5", "2.4.9": "2.4.6", "2.5.0": "2.4.9" }[KURAL] || null;
// 2.5.0 C13.5: carinin B1 gecikmiş tutarını cari kartı yanıtından okuyan eşleme — Ç5-B kod ajanı verir (ör. r => r.totals?.overdue); null → "okunamadı"
const GECIKMIS_ALAN = r => r.totals?.overdueDebt; // 2.5.0 Ç5-B: cari kartının TYK gecikmişi (totals.overdue ESKİ anlam — WhatsApp Ç5-C'ye kadar)
// 2.5.0 bakım 2 C14.3 (KARARLAR.md §14): carisiz evrakın karşılıksızında programın "cari seç" sorusuna verilen yanıtın gövde alanı — Ç5-A kod ajanı verir
// (ör. (a, ids) => ({ accountId: ids.cari[a.cari] })); null → `karsiliksiz {cari}` adımı GÖNDERİLMEZ, okuma hatası yazılır (sonuç yeşil sayılmaz)
const KARSILIKSIZ_CARI = (a, ids) => ({ accountId: ids.cari[a.cari] }); // 2.5.0 Ç5-A (S48 / S66): karşılıksız ucunun isteğe bağlı cari alanı
const VARSAYILAN = !dosyalar.length && !opt("--tohum");
if (VARSAYILAN) dosyalar = readdirSync(path.join(HERE, "senaryolar")).filter(f => f.endsWith(".json")).sort().map(f => path.join(HERE, "senaryolar", f));
const TOHUM = opt("--tohum") || (VARSAYILAN ? "1-2" : null);
if (TOHUM) {
  const [bas, son] = TOHUM.split("-").map(Number);
  const turler = opt("--tur") ? [opt("--tur")] : LEGACY ? ["ux18"] : ["ux18", "s1"];
  for (let t = bas; t <= (son || bas); t += 1) {
    for (const tur of turler) {
      const yol = path.join(OUT, `rastgele-${tur}-${t}.json`);
      writeFileSync(yol, execFileSync(PYTHON, ["-I", path.join(HERE, "uretici.py"), "--tur", tur, "--tohum", String(t), "--islem", opt("--islem") || "60"], { encoding: "utf8" }));
      dosyalar.push(yol);
    }
  }
}
// 2.4.5 kararıyla geçersiz (/1 /2 senaryosu tablo para yoluna bağlı — KARARLAR.md C0): varsayılan kipte atlanır (sayısı yazılır); --legacy'de bütün /1 /2 koşar, /3 atlanır.
const gecersizOnbellek = new Map();
const gecersizMi = dosya => {
  if (!gecersizOnbellek.has(dosya)) gecersizOnbellek.set(dosya, JSON.parse(execFileSync(PYTHON, ["-I", path.join(HERE, "model.py"), dosya, "--gecersiz-mi"], { encoding: "utf8" })));
  return gecersizOnbellek.get(dosya);
};
const ATLANAN = [];
const dilOf = d => JSON.parse(readFileSync(d, "utf8")).dil;
dosyalar = dosyalar.filter(d => {
  const kos = LEGACY ? dilOf(d) !== "destekofis-cari/3" : !gecersizMi(d);
  if (!kos) ATLANAN.push(path.basename(d, ".json"));
  return kos;
});

const kurus = x => (x === null || x === undefined || x === "" ? null : Math.round(Number(x) * 100));
const tlMetin = k => `${Math.trunc(k / 100)},${String(k % 100).padStart(2, "0")}`;
const kurusOf = s => {
  const [t, o = "00"] = String(s).split(",");
  return Number(t) * 100 + Number((o + "00").slice(0, 2));
};
const TRY = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const hucreTutar = s => `${TRY.format(kurusOf(s) / 100)} ₺`;
const hucreTarih = iso => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;
const unwrap = r => (r.data && typeof r.data === "object" && "ok" in r.data ? (r.data.ok ? r.data.data : r.data) : r.data);

function tabloMatrisi(sk) {
  if (sk.tur === "taksit") {
    const n = Math.max(...sk.kayitlar.map(r => r.taksitler.length));
    const cols = ["Müşteri No", "Müşteri", "Telefon", "Toplam"];
    for (let i = 1; i <= n; i += 1) cols.push(`${i}. Taksit Tarihi`, `${i}. Taksit Tutarı`);
    const rows = sk.kayitlar.map(r => {
      const toplam = r.taksitler.reduce((s, [, v]) => s + kurusOf(v), 0);
      const row = [r.no, r.isim, r.tel || "", `${TRY.format(toplam / 100)} ₺`];
      for (let i = 0; i < n; i += 1) row.push(r.taksitler[i] ? hucreTarih(r.taksitler[i][0]) : "", r.taksitler[i] ? hucreTutar(r.taksitler[i][1]) : "");
      return row;
    });
    return [cols, ...rows];
  }
  if (sk.tur === "icra") return [["Dosya No", "Borçlu", "Telefon", "Alacak Tutarı", "Kalan"], ...sk.kayitlar.map(r => [r.no, r.isim, r.tel || "", hucreTutar(r.alacak), hucreTutar(r.kalan)])];
  if (sk.tur === "soz") return [["Dosya No", "Borçlu", "Söz Tarihi", "Söz Tutarı"], ...sk.kayitlar.map(r => [r.no, r.isim, hucreTarih(r.tarih), hucreTutar(r.tutar)])];
  // /2 B3: başlıklar ve hücre metinleri senaryodan AYNEN (kâhin aynı metinden okur)
  // /2 (23.10.2026, vergi sütunu + kayıt anahtarı): `ilk` ilk sütunların başlıkları — iki başlık ("Fatura No", "Müşteri"): kayıt no + ad; tek başlık ("Müşteri"):
  // Dosya No'suz tablo (yalnız ad; senaryodaki `no` kâhinin iç kimliğidir, tabloya yazılmaz).
  if (sk.tur === "serbest") {
    const ilk = sk.ilk || ["Dosya No", "Borçlu"];
    const bas = r => (ilk.length === 1 ? [r.isim] : [r.dosya ?? r.no, r.isim]); // `dosya`: tabloya yazılan Dosya No (yoksa kâhinin kayıt no'su)
    return [[...ilk, ...sk.basliklar], ...sk.kayitlar.map(r => [...bas(r), ...sk.basliklar.map(h => r.hucreler?.[h] ?? "")])];
  }
  throw new Error(`sekme türü bilinmiyor: ${sk.tur}`);
}

// Anahtarlar (config.legacyCasePayments / legacyTableTransfer; K1): --legacy'de ikisi AÇIK; değilse senaryonun `anahtar`ı / sunucu_yeniden adımı (verilmeyen KAPALI).
// startTestServer'a AÇIKÇA false da verilir: test yardımcısının varsayılanı ne olursa olsun kâhin kapalı kapıyı sınar (eski kodda seçenek yok sayılır).
const anahtarlar = verilen => (LEGACY ? { legacyCasePayments: true, legacyTableTransfer: true, legacyTableDues: true }
  : { legacyCasePayments: Boolean(verilen?.legacyCasePayments), legacyTableTransfer: Boolean(verilen?.legacyTableTransfer), legacyTableDues: Boolean(verilen?.legacyTableDues) });
const sirali = o => Object.fromEntries(Object.entries(o).sort(([x], [y]) => (x < y ? -1 : x > y ? 1 : 0)));
const gunEkle = (iso, n) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

async function kos(senaryo) {
  const veri = mkdtempSync(path.join(tmpdir(), "kahin-cari-veri-"));
  const baslat = verilen => startTestServer({ dataDir: path.join(veri, "data"), now: `${senaryo.bugun}T09:00:00`, env: { HUKUK_LICENSE_URL: "http://127.0.0.1:9" }, ...anahtarlar(verilen) });
  let server = await baslat(senaryo.anahtar);
  let c = server.client();
  const gunluk = [];
  const api = async (method, url, body) => {
    const r = method === "GET" ? await c.get(url) : method === "DELETE" ? await c.del(url) : await c[method.toLowerCase()](url, body);
    const data = unwrap(r);
    gunluk.push({ method, url, body, status: r.status, ...(r.status === 200 ? {} : { yanit: data }) });
    return { status: r.status, data };
  };
  const P = {};
  const ham = {};
  const hatalar = [];
  const sorular = []; // programın sorduğu, sürücünün yanıtladığı onaylar (ders 34)
  const ids = { cari: {}, fatura: {}, faturaTutar: {}, faturaAdet: {}, faturaCari: {}, faturaTur: {}, kart: {}, evrak: {}, seri: {}, aktar: {}, anahtar: {}, hareket: {}, kartHareket: {}, kartTahsilat: {}, kayitOdeme: {}, yedek: {}, giris: {}, mizan: {}, anahtarSimdi: senaryo.anahtar };
  let urun = null;
  let seri = 0;
  const durum = (adim, r) => {
    P[`adim:${adim.id}:durum`] = r.status === 200 ? "ok" : r.status >= 500 ? "hata" : "ret";
    P[`adim:${adim.id}:http`] = r.status;
    if (r.status !== 200) {
      P[`adim:${adim.id}:yanit`] = `${r.data?.code || ""} ${String(r.data?.error || "").slice(0, 200)}`;
      // /3: kapı / doğrulama yanıtının gövdesi (K1 code + error; K6.1 field)
      P[`adim:${adim.id}:kod`] = r.data?.code ?? "yok";
      P[`adim:${adim.id}:ileti`] = r.data?.error ?? "yok";
      P[`adim:${adim.id}:alan`] = r.data?.field ?? "yok";
    }
  };
  // 2.5.1 cari sürücü eşlemesi (KARARLAR.md §45 Y33-2 (a) — "ret kümesi: tür + neden kodu"; yalnız `fatura_iptal` ve `iade`): `adim:<id>:neden` programın ret yanıtının KOD alanından
  // (ileti metninden DEĞİL): "doubtful-writeoff-balance" (Değersiz Alacak yüzünden eksiye düşüren iptal / iade — Değersiz sınırı tur 2'nin kodu, lib/bank/doubtful.mjs writeOffBalanceGuard)
  // → "S-DKM2-2"; başka kodlu ret → "kod:<kod>"; kabul → "yok". Kâhin anahtarı yalnız S-DKM2-2 reddinde yazar (öbür adımlarda denetim yok).
  // 2.5.2 SE2 (KC-35 köprüsü; KARARLAR.md §47 Y35-10 (b), BM-252-YA-1 / -2): aynı yardımcı (YALNIZ `code` alanı — ileti metnine BAĞLANMAZ, KİLİT TUR 4b-1 metni değiştiriyor)
  // hareket silme / düzeltme, fatura düzenleme, taksit kartı silme, Mahsup Et ve POS iadesinde de yazılır; "pos-refund-exceeds" (POS İşlemleri › İade, iade toplamı satışı aşar —
  // lib/bank/pos.mjs writeRefund) → "S-SUR-1". (SE2'de Mahsup Et retleri kodsuzdu → "kod:yok"; KİLİT TUR 4b-2 kodu ekledi — aşağıda.)
  // 2.5.2 KİLİT TUR 4b-2 (BM-SE2-1 (2), BM-DKKCSE-1 (3)): Mahsup Et'in retleri artık kodlu (routes/invoices.mjs addOffset): açığı aşan mahsup — mahsubun faturasının
  // ("offset-exceeds-open") ya da karşı belgenin ("offset-exceeds-counter") adım anındaki açığı — S-KSEML-1 = A'nın reddidir (kâhin §46 Y34-4: iki fatura da adım anındaki açığına
  // kadar). Öbür Mahsup Et kodları (offset-counter-not-open, offset-date-before, offset-planned …) "kod:<kod>" kalır (kâhin o retlerde neden yazmıyor).
  const NEDEN_KODU = { "doubtful-writeoff-balance": "S-DKM2-2", "pos-refund-exceeds": "S-SUR-1", "offset-exceeds-open": "S-KSEML-1", "offset-exceeds-counter": "S-KSEML-1" };
  const nedenYaz = (adim, r) => {
    P[`adim:${adim.id}:neden`] = r.status === 200 ? "yok" : NEDEN_KODU[r.data?.code] ?? `kod:${r.data?.code ?? "yok"}`;
  };
  // 2.5.2 SE2 (§47 Y35-10 (a)): POS ile tahsilat programda tanımlı POS terminali ister (POS yoksa tahsilat 108.00 "Hesabı Atanmamış"a düşer ve POS İşlemleri › İade
  // yolu olmaz). Senaryonun İLK POS tahsilatında bir kez: banka hesabı (açılış 0, senaryonun ilk günü) + POS (muhasebe sürücüsünün `posAc` gövdesi; tek etkin POS → tahsilat formu
  // kendiliğinden seçer, yine de posId gönderilir). Kurulum isteklerinin yanıtı ham'a yazılır; kurulamazsa adım gönderilmez, okuma hatası (başarı sayılmaz — ders 3).
  const ilkGun = senaryo.adimlar.map(x => x.tarih).filter(Boolean).sort()[0] || senaryo.bugun;
  const posKur = async () => {
    if (ids.posId) return ids.posId;
    const b = await api("POST", "/api/workspace/bank/accounts", { bankName: "Ziraat Bankası", name: "Kâhin POS Bankası", kind: "demand", currency: "TRY", opening: { date: ilkGun, amount: "0,00", confirmed: true } });
    const bid = b.data?.id || b.data?.account?.id;
    const ayar = bid ? await api("PUT", `/api/workspace/bank/accounts/${bid}`, { usePos: true }) : null;
    const gecerli = new Date(Date.parse(`${ilkGun}T00:00:00Z`) - 86400000).toISOString().slice(0, 10);
    const p = bid ? await api("POST", "/api/workspace/bank/pos", { name: "Kâhin POS", bankAccountId: bid, providerKind: "bank", tax: "bsmv_incl", valorRule: "calendar", valorDays: 1, installmentPayout: "monthly", refundCommission: "none", provisionDays: 0, validFrom: gecerli, rates: [{ installments: 1, rate: "2", valorDays: 1 }] }) : null;
    ham["pos:kurulum"] = { banka: b.status, ayar: ayar?.status ?? "yok", pos: p?.status ?? "yok", ...(p && p.status !== 200 ? { yanit: p.data } : {}) };
    ids.posId = p?.data?.id || p?.data?.pos?.id || null;
    if (!ids.posId) hatalar.push(`POS kurulamadı (banka ${b.status}, ayar ${ayar?.status ?? "yok"}, POS ${p?.status ?? "yok"})`);
    return ids.posId;
  };
  // 2.5.5 Gider Ödemesi (KARARLAR.md §47 Y35-1 … Y35-9): `odeme {gider}` → Ödeme'nin kutusu (expense / expenseCode; tür adı programın listesinden, listede yoksa adı olduğu gibi gider →
  // programın reddi), `odeme_duzenle` → hareketin Düzenle'si, `karsiligini_yaz` → Karşılığını Yaz (kalan programın kendi aday listesinden okunur). `<ödeme>:k` = ödemenin karşılık satırı.
  // Ret nedeni yanıtın KODUNDAN (ileti metninden değil); G11 = Dönem Kilidi yalnız bu adımlarda (kâhin başka adımda bu nedeni yazmaz).
  const GIDER_NEDEN = { "expense-linked": "G5", "expense-customer": "G9", "expense-linked-doc": "G9", "expense-code-invalid": "S-PG-1", "period-locked": "G11" };
  const giderNeden = (adim, r) => { P[`adim:${adim.id}:neden`] = r.status === 200 ? "yok" : GIDER_NEDEN[r.data?.code] ?? NEDEN_KODU[r.data?.code] ?? `kod:${r.data?.code ?? "yok"}`; };
  let giderTurleri = null;
  const giderKodu = async ad => {
    if (ad === undefined) return {};
    giderTurleri ??= (await api("GET", "/api/workspace/accounts/expense-candidates")).data?.types || [];
    return { expenseCode: giderTurleri.find(x => x.label === ad)?.code ?? ad };
  };
  const giderli = new Set(); // Gider Ödemesi kutusu işaretlenmiş (ya da karşılığı yazılmış) ödemeler: ret nedeni G5 / G11 yalnız bunlarda
  /** `<ödeme>:k` → ödemenin karşılık satırı (cari kartından, kaynağı ödeme olan "expense" satırı). */
  const hareketBul = async ad => {
    if (!String(ad ?? "").endsWith(":k")) return ids.hareket[ad];
    const odeme = ids.hareket[String(ad).slice(0, -2)];
    const r = await api("GET", `/api/workspace/accounts/${ids.cari[odeme?.cari]}`);
    const e = (r.data?.entries || []).find(x => x.source === "expense" && x.sourceId === odeme?.id);
    if (!e) hatalar.push(`${ad}: karşılık satırı cari kartında bulunamadı`);
    return e ? { cari: odeme.cari, id: e.id } : undefined;
  };
  const giderHareketi = ad => String(ad ?? "").endsWith(":k") || giderli.has(String(ad));
  // /3: hareketin cari kimliği — POST yanıtından sonra cari kartından `note` (= adım id) ile bulunur
  const hareketKaydet = async (ad, cariAd, bul) => {
    const r = await api("GET", `/api/workspace/accounts/${ids.cari[cariAd]}`);
    const e = (r.data?.entries || []).find(bul);
    if (e) ids.hareket[ad] = { cari: cariAd, id: e.id };
    else hatalar.push(`${ad}: carinin hareketlerinde bulunamadı (kimlik okunamadı)`);
  };
  const aySonra = (gun, ay) => {
    const [y, m, d] = gun.split("-").map(Number);
    const son = new Date(Date.UTC(y, m - 1 + ay + 1, 0)).getUTCDate();
    return new Date(Date.UTC(y, m - 1 + ay, Math.min(d, son))).toISOString().slice(0, 10);
  };
  const copBul = async (tur, ref) => {
    const cop = (await api("GET", "/api/admin/trash")).data;
    return (Array.isArray(cop) ? cop : cop?.items || []).find(x => x.kind === tur && (x.ref === ref || JSON.stringify(x).includes(ref)));
  };
  const evrakOku = async ad => (await api("GET", `/api/workspace/cheques?q=${encodeURIComponent(ids.seri[ad])}`)).data?.cheques?.find(x => x.id === ids.evrak[ad]);
  const cariAdi = id => Object.entries(ids.cari).find(([, v]) => v === id)?.[0] ?? `?${id}`;
  // /3 okumaları (2.4.5 madde 4 + madde 6): hareket alanları, takvim kalemleri, Anlık Durum Vade Takip, Nakit Akış Projeksiyonu, yetkisiz kullanıcının takvimi.
  // Koşucu beklenen değer HESAPLAMAZ; alan adları K6.1–K6.3 metninden ve kara kutu yoklamasından (yokla1–3.mjs, not defteri) — yoksa "alan yok" (ders 4).
  // 2.4.6: satırın bu cariye ait olup olmadığı — cari adı herhangi bir alanın TAM değeri, ya da cari / hareket / fatura / kart kimliği satırda geçiyor
  const cariAit = (ad, id, adlar) => {
    const kimlikler = [id, ...Object.values(ids.hareket).filter(h => h.cari === ad).map(h => h.id), ...Object.entries(ids.faturaCari).filter(([, c]) => c === ad).map(([f]) => ids.fatura[f]),
      ...Object.values(ids.kart).filter(x => x.cari === ad).map(x => x.id)].filter(Boolean);
    // 2.4.9 (c14d, aynı adlı iki cari): ad başka bir canlı cariyle ORTAKSA satır adla değil yalnız kimlikle eşleşir — yoksa öbür carinin satırı (ör. `ref.id` = öbür cari)
    // bu cariye de sayılır (koşucunun okuma hatası; ham satır `ref.id`'yi taşıyor — ders 38)
    const ayniAdli = adlar[ad] != null && Object.values(adlar).filter(n => n === adlar[ad]).length > 1;
    const isim = adlar[ad] && !ayniAdli ? JSON.stringify(adlar[ad]) : null;
    return r => { const j = JSON.stringify(r); return (isim && j.includes(`:${isim}`)) || kimlikler.some(x => j.includes(x)); };
  };
  async function kontrolV3(k, a, girisler, adlar = {}) {
    const alan = (e, f) => (!(f in e) ? "alan yok" : e[f] === null || e[f] === undefined ? "" : e[f]);
    for (const [ad, h] of Object.entries(ids.hareket)) {
      const e = (girisler[h.cari] || []).find(x => x.id === h.id);
      P[`${k}:hareket:${ad}:var`] = Boolean(e);
      if (!e) continue;
      P[`${k}:hareket:${ad}:kalan`] = "remaining" in e ? (e.remaining === null ? "boş" : kurus(e.remaining)) : "alan yok";
      P[`${k}:hareket:${ad}:vade`] = alan(e, "dueDate");
      P[`${k}:hareket:${ad}:beklenen`] = alan(e, "expectedDate");
    }
    const takvimR = (await api("GET", "/api/workspace/dues")).data || {};
    const items = Array.isArray(takvimR.items) ? takvimR.items : [];
    const cariKalem = items.filter(x => x.source === "account" || String(x.id || "").startsWith("account|"));
    P[`${k}:takvim:cariKalemSayisi`] = cariKalem.length;
    for (const [ad, h] of Object.entries(ids.hareket)) {
      const x = cariKalem.find(y => (y.entryId ?? String(y.id).slice("account|".length)) === h.id);
      P[`${k}:takvim:hareket:${ad}`] = x ? sirali({ amount: kurus(x.amount), dueDate: x.dueDate ?? x.due ?? "alan yok", direction: x.direction ?? "alan yok", label: x.label ?? "alan yok",
        state: x.state ?? "alan yok", days: x.days ?? "alan yok", cari: cariAdi(x.accountId), person: x.person ?? "alan yok" }) : "yok";
    }
    for (const [ad, id] of Object.entries(ids.fatura)) {
      const x = items.find(y => y.id === `invoice|${id}`);
      P[`${k}:takvim:fatura:${ad}`] = x ? sirali({ amount: kurus(x.amount), direction: x.direction }) : "yok";
    }
    for (const [ad, id] of Object.entries(ids.evrak)) {
      const x = items.find(y => y.id === `cheque|${id}`);
      P[`${k}:takvim:cek:${ad}`] = x ? sirali({ amount: kurus(x.amount), direction: x.direction }) : "yok";
    }
    // madde 4: tablodan gelen tutarlı kalem (2.4.4: kimliği "due|…", kaynak alanı yok) ve kayıt başına tablo tutarı; tutarsız tarihler `deadlines`
    const tabloKalemi = x => String(x.id || "").startsWith("due|") || ((!x.source || x.source === "table" || x.source === "promise") && (kurus(x.amount) || 0) > 0);
    P[`${k}:takvim:tabloTutarli`] = items.filter(tabloKalemi).length;
    for (const [no, anahtar] of Object.entries(ids.anahtar)) {
      P[`${k}:takvim:kalemTutar:${no}`] = items.filter(x => (x.caseKey ?? x.key) === anahtar && (!x.source || x.source === "table" || x.source === "promise")).reduce((t, x) => t + (kurus(x.amount) || 0), 0);
      P[`${k}:takvim:deadline:${no}`] = Array.isArray(takvimR.deadlines) ? [...new Set(takvimR.deadlines.filter(x => x.caseKey === anahtar).map(x => x.column ?? x.label))].sort() : "alan yok";
    }
    ham[`${k}:takvimV3`] = { items: items.map(x => Object.fromEntries(Object.entries(x).filter(([, v]) => v === null || typeof v !== "object"))), deadlines: takvimR.deadlines ?? null };
    // Anlık Durum → Vade Takip (GET /overview/vade-takip?preset=open — test çağrı satırları; satır biçimi yoklamadan: source, ref, date, amount, direction)
    const vt = (await api("GET", "/api/workspace/overview/vade-takip?preset=open")).data || {};
    const vtRows = Array.isArray(vt.rows) ? vt.rows : null;
    if (!vtRows) hatalar.push(`${k} Vade Takip okunamadı`);
    else {
      P[`${k}:vadeTakip:tablo`] = vtRows.filter(r => ["table", "promise"].includes(r.source) || (r.ref?.type === "record" && r.source !== "deadline")).length;
      for (const [no, anahtar] of Object.entries(ids.anahtar)) P[`${k}:vadeTakip:deadline:${no}`] = [...new Set(vtRows.filter(r => r.source === "deadline" && r.ref?.key === anahtar).map(r => r.label))].sort();
      for (const [ad, h] of Object.entries(ids.hareket)) {
        const r = vtRows.find(y => JSON.stringify(y).includes(h.id));
        P[`${k}:vadeTakip:hareket:${ad}`] = r ? sirali({ amount: kurus(r.amount), date: r.date ?? r.dueDate ?? "alan yok", direction: r.direction ?? "alan yok" }) : "yok";
      }
      ham[`${k}:vadeTakip`] = vtRows.slice(0, 200);
    }
    // Nakit Akış Projeksiyonu (GET /overview/nakit-akisi; gecikenler dahil, bugün → +30); "Tablo" seçeneği (table=1) de denenir
    const projeksiyon = async ek => {
      const d = (await api("GET", `/api/workspace/overview/nakit-akisi?from=${senaryo.bugun}&to=${gunEkle(senaryo.bugun, 30)}&overdue=1${ek}`)).data || {};
      return [...(Array.isArray(d.rows) ? d.rows : []), ...(Array.isArray(d.overdue) ? d.overdue : [])];
    };
    const tabloSatiri = r => ["table", "promise"].includes(r.source) || r.ref?.type === "record";
    const hIds = Object.values(ids.hareket).map(h => h.id);
    const pr = await projeksiyon("");
    P[`${k}:projeksiyon:tablo`] = pr.filter(tabloSatiri).length;
    P[`${k}:projeksiyon:cari`] = pr.filter(r => r.source === "account" || hIds.some(id => JSON.stringify(r).includes(id))).length;
    // 2.4.6 KS10 (madde 11): hareket başına projeksiyon kalemi (satır biçimi ORTAM yoklaması 25.10.2026: date, direction, amount (TL), source, label, party, ref) — satır
    // kimliği bilinmediği için hareket kimliğini taşıyan satır aranır (Vade Takip okumasıyla aynı); birden çok satır varsa liste yazılır (çift sayım görünür)
    for (const [ad, h] of Object.entries(ids.hareket)) {
      const rs = pr.filter(y => JSON.stringify(y).includes(h.id)).map(r => sirali({ amount: kurus(r.amount), date: r.date ?? r.dueDate ?? "alan yok", direction: r.direction ?? "alan yok" }));
      P[`${k}:projeksiyon:hareket:${ad}`] = rs.length === 0 ? "yok" : rs.length === 1 ? rs[0] : rs;
    }
    // KS10 "bir kez" + 2.4.6 görünüm toplamları: carinin satırlarının işaretli toplamı — cari adını (tam değer), cari kimliğini, hareket / fatura / Mevcut Borç kartı kimliğini
    // taşıyan bütün satırlar, kaynağı ne olursa olsun (takvim `items`, Vade Takip `rows`, projeksiyon `rows` + `overdue`)
    const toplam = liste => liste.reduce((t, r) => t + (r.direction === "out" ? -1 : 1) * (kurus(r.amount) || 0), 0);
    for (const [ad, id] of Object.entries(ids.cari)) {
      if (!id) continue;
      const ait = cariAit(ad, id, adlar);
      P[`${k}:projeksiyon:cariToplam:${ad}`] = toplam(pr.filter(ait));
      P[`${k}:takvim:cariToplam:${ad}`] = toplam(items.filter(ait));
      if (vtRows) P[`${k}:vadeTakip:cariToplam:${ad}`] = toplam(vtRows.filter(ait));
    }
    for (const [ad, id] of Object.entries(ids.fatura)) {
      if (!id) continue;
      const bul = liste => { const x = liste.find(y => JSON.stringify(y).includes(id)); return x ? sirali({ amount: kurus(x.amount), direction: x.direction }) : "yok"; };
      P[`${k}:projeksiyon:fatura:${ad}`] = bul(pr);
      if (vtRows) P[`${k}:vadeTakip:fatura:${ad}`] = bul(vtRows);
    }
    P[`${k}:projeksiyon:tabloSecenek`] = (await projeksiyon("&table=1")).filter(tabloSatiri).length;
    ham[`${k}:projeksiyon`] = pr.slice(0, 200);
    // K6.3: cari görüntüleme yetkisi kaldırılmış kullanıcının takvimi (kurulum denetimi: Cari listesi 403 olmalı — ders 38)
    for (const [ad, g] of Object.entries(ids.giris)) {
      if (!g.kaldir.includes("accounts.view")) continue;
      const kc = ids.kullanici[ad];
      if ((await kc.get("/api/workspace/accounts")).status === 200) hatalar.push(`${k} ${ad}: cari görüntüleme yetkisi kaldırılamadı (Cari listesi açık) — denetim geçersiz`);
      const yr = await kc.get("/api/workspace/dues");
      const yi = unwrap(yr)?.items;
      P[`${k}:yetkisizTakvim:${ad}:cariKalem`] = Array.isArray(yi) ? yi.filter(x => x.source === "account" || String(x.id || "").startsWith("account|")).length : `erisim-${yr.status}`;
    }
  }
  try {
    if ((await c.login("admin", ADMIN_PASSWORD)).status !== 200) throw new Error("giriş olmadı");
    await api("POST", "/api/workspace/bank/setup/dismiss", {});
    urun = (await api("POST", "/api/workspace/stock", { kind: "service", code: "KAHIN-HZM", name: "Kâhin Hizmeti", unit: "Adet", salePrice: "100" })).data?.id;
    for (const a of senaryo.adimlar) {
      const t = a.tarih || senaryo.bugun;
      switch (a.islem) {
        case "tablo_yukle": {
          // Bağ sürekliliği (baş mimar kararı 23.10.2026): "mod": "devam" → Devamı olarak ekle (commit mode "merge"; kara kutu yoklaması), yoksa Yerine koy ("replace").
          // İkinci ve sonraki yüklemede önce ONAYSIZ commit: 200 değilse program onay istedi (`adim:<id>:onay` true); uyarı adları önizleme (stage) yanıtında —
          // mapping (satır yankısı) ve preview.samples dışında — ya da onay isteyen yanıtta geçen tablo adları. Onay bayrağının adı bilinmiyor: aday bayraklar denenir.
          const sheets = a.sekmeler.map(sk => ({ name: sk.ad, matrix: tabloMatrisi(sk) }));
          const sahne = () => api("POST", "/api/workspace/dataset/stage", { kind: "excel", fileName: `${senaryo.ad}.xlsx`, sheets });
          const st = await sahne();
          const mode = a.mod === "devam" ? "merge" : "replace";
          let r = st.status === 200 ? await api("POST", "/api/workspace/dataset/commit", { stageId: st.data.stageId, mode }) : st;
          if (ids.tabloYuklendi && st.status === 200) {
            P[`adim:${a.id}:onay`] = r.status !== 200;
            const adlar = new Set([...(ids.tabloAdlari || []), ...a.sekmeler.flatMap(sk => sk.kayitlar.map(kay => kay.isim))]);
            const metin = [];
            // NETLEŞTİRME (3) (karar sahibi 23.10.2026): önizleme iki seçeneğin (merge = Devamı Olarak Ekle / replace = Yerine Koy) uyarılarını ayrı taşır; her seçeneğin
            // uyarısı yalnız o seçeneğe göre okunur → HER derinlikte öbür seçeneğin adını taşıyan alt ağaç (ör. preview.<öbür>, bonds.<öbür>) ve preview altındaki örnek
            // listeleri ("samples") okunmaz. Bağ önizlemesinde (bonds.<seçenek>) taşınacak bağların SAYISI (moved) uyarı değildir — yalnız adlar aranır.
            const obur = mode === "merge" ? "replace" : "merge";
            const tara = (o, yol) => {
              if (typeof o === "string") metin.push(o);
              else if (Array.isArray(o)) o.forEach(x => tara(x, yol));
              else if (o && typeof o === "object") {
                for (const [k2, v] of Object.entries(o)) {
                  if (yol === "" && k2 === "mapping") continue;
                  if (k2 === obur) continue;
                  if (yol.startsWith("preview") && k2 === "samples") continue;
                  tara(v, yol ? `${yol}.${k2}` : k2);
                }
              }
            };
            tara(st.data, "");
            if (r.status !== 200) tara(r.data, "");
            P[`adim:${a.id}:uyariAdlari`] = [...adlar].filter(ad => metin.some(m => m.includes(ad))).sort();
            ham[`adim:${a.id}:onizleme`] = { stage: Object.fromEntries(Object.entries(st.data || {}).filter(([k2]) => k2 !== "mapping")), ilkCommit: { status: r.status, data: r.data },
              adGecen: metin.filter(m => [...adlar].some(ad => m.includes(ad))).slice(0, 10) };
            if (r.status !== 200) {
              for (const ek of [{ confirm: true }, { confirmed: true }, { confirmUnmatched: true }, { acceptUnmatched: true }, { onay: true }, { force: true }]) {
                const st2 = await sahne();
                const r2 = st2.status === 200 ? await api("POST", "/api/workspace/dataset/commit", { stageId: st2.data.stageId, mode, ...ek }) : st2;
                if (r2.status === 200) {
                  ham[`adim:${a.id}:onayBayragi`] = ek;
                  r = r2;
                  break;
                }
              }
              if (r.status !== 200) hatalar.push(`${a.id} onay istendi ama onay bayrağı bulunamadı (okunamadı) — ${r.status} ${JSON.stringify(r.data).slice(0, 200)}`);
            }
          }
          durum(a, r);
          ids.tabloYuklendi = true;
          ids.tabloAdlari = [...new Set([...(a.mod === "devam" ? ids.tabloAdlari || [] : []), ...a.sekmeler.flatMap(sk => sk.kayitlar.map(kay => kay.isim))])];
          const pv = await api("GET", "/api/workspace/plans/from-table");
          ham[`tablo:${a.id}:onizleme`] = (pv.data?.records || []).slice(0, 200).map(x => Object.fromEntries(Object.entries(x).filter(([, v]) => typeof v !== "object")));
          for (const sk of a.sekmeler) {
            for (const kay of sk.kayitlar) {
              // Dosya No'suz sekme (`ilk` tek başlık): kayıt ADLA eşlenir (aynı adlı iki kayıt üretilmez); iki kez yüklenen tabloda aynı ad aynı kayda eşlenir.
              const dosya = kay.dosya ?? kay.no;
              const bul = sk.ilk && sk.ilk.length === 1 ? pv.data?.records?.find(x => x.name === kay.isim) : pv.data?.records?.find(x => x.caseNo === dosya && x.name === kay.isim);
              ids.anahtar[kay.no] = bul?.key || (sk.ilk ? ids.anahtar[kay.no] : dosya) || kay.no;
              ((ids.sekmeAd ||= {})[kay.no] ||= new Set()).add(sk.ad);
            }
          }
          // `ilk` sekmeleri (Fatura No + Müşteri / Dosya No'suz): kayıt anahtarı rapordan ADLA çözülür (kara kutu: Dosya No'suz satırın anahtarı "satir:<özet>";
          // önizleme bu kayıtları listelemiyor — yoklama 23.10.2026). Aynı adlı iki `ilk` kaydı üretilmez.
          // `ilk` sekmelerinin kayıtları (bu yüklemede gelenler + önceki yüklemelerden bilinenler — Devamı olarak ekle'de dosyada olmayan mevcut kayıtların anahtarı da
          // güncellemeyle değişebilir) anahtarı rapordan ADLA (aynı adlı birden çok satırda GİRDİ tutarıyla) çözülür; çözülemeyen kayıt `cozulemedi` (okunan değeri
          // "anahtar çözülemedi" yazılır — 0 sanılmaz, ders 4).
          // güncel tablonun Dosya No'suz kayıtları: Yerine koy'da yalnız bu dosyanınkiler (silinen satırın kaydı tabloda değildir), Devamı olarak ekle'de mevcutlar + yeniler
          if (a.mod !== "devam") ids.ilkKayit = a.sekmeler.some(x => x.ilk) ? {} : null;
          for (const sk of a.sekmeler.filter(x => x.ilk)) for (const kay of sk.kayitlar) (ids.ilkKayit ||= {})[kay.no] = kay;
          if (ids.ilkKayit) {
            const cozR = (await api("GET", "/api/workspace/reports/cari-ekstre?from=2000-01-01&to=2099-12-31")).data?.report;
            const satirdaVar = k2 => (cozR?.groups || []).some(g => g.lines.some(l => l.key === k2));
            ids.cozulemedi = new Set();
            for (const kay of Object.values(ids.ilkKayit)) {
              const gs = (cozR?.groups || []).filter(g => g.cari === kay.isim || String(g.cari || "").startsWith(`${kay.isim} (`));
              let keys = [...new Set(gs.flatMap(g => g.lines.map(l => l.key)))];
              if (keys.length > 1 && kay.hucreler?.Tutar) {
                // aynı adlı birden çok satır: satırın GİRDİ tutarıyla ayrılır (beklenen değer değil — tablonun kendi hücresi)
                const t = kurusOf(String(kay.hucreler.Tutar).replace(/[^\d,.-]/g, "").replace(/\./g, "").replace(",", "."));
                const kk = [...new Set(gs.flatMap(g => g.lines.filter(l => kurus(l.borc) === t).map(l => l.key)))];
                if (kk.length === 1) keys = kk;
                else if (kk.length > 1 && satirdaVar(ids.anahtar[kay.no])) keys = [ids.anahtar[kay.no]]; // önceki anahtar hâlâ raporda
              }
              if (keys.length === 1) ids.anahtar[kay.no] = keys[0];
              else if (!satirdaVar(ids.anahtar[kay.no])) ids.cozulemedi.add(kay.no);
              ((ids.anahtarGecmis ||= {})[kay.no] ||= []).push(keys.length === 1 ? keys[0] : keys.length ? `belirsiz:${keys.length}` : "yok");
            }
            // İkinci geçiş: aynı ad + aynı GİRDİ tutarlı çözülemeyen kayıtlar raporda birbirinden ayırt edilemez (satırda başka alan yok) — yalnız sayıları tutuyorsa ve
            // başka kayda ait olmayan anahtarlara sıralı atanır (kâhinin bütün denetimlerinde değiştirilebilirler: aynı ad, aynı borç; bağlı tahsilatı olan kayıtta YAPILMAZ).
            const kurusTablo = kay => (kay.hucreler?.Tutar ? kurusOf(String(kay.hucreler.Tutar).replace(/[^\d,.-]/g, "").replace(/\./g, "").replace(",", ".")) : null);
            const sahipli = new Set(Object.entries(ids.anahtar).filter(([n]) => !ids.cozulemedi.has(n)).map(([, k2]) => k2));
            const gruplar = {};
            for (const n of ids.cozulemedi) {
              const kay = ids.ilkKayit[n];
              (gruplar[`${kay.isim}|${kurusTablo(kay)}`] ||= []).push(n);
            }
            for (const nos of Object.values(gruplar)) {
              const kay = ids.ilkKayit[nos[0]];
              const t = kurusTablo(kay);
              if (nos.some(n => ids.odemeli?.has(n))) continue;
              const aday = [...new Set((cozR?.groups || []).filter(g => g.cari === kay.isim || String(g.cari || "").startsWith(`${kay.isim} (`))
                .flatMap(g => g.lines.filter(l => kurus(l.borc) === t).map(l => l.key)))].filter(k2 => !sahipli.has(k2)).sort();
              if (aday.length !== nos.length) continue;
              [...nos].sort().forEach((n, i) => {
                ids.anahtar[n] = aday[i];
                ids.cozulemedi.delete(n);
                ids.anahtarGecmis[n].push(`degistirilebilir:${aday[i]}`);
              });
            }
            ham[`tablo:${a.id}:anahtarlar`] = ids.anahtarGecmis;
          }
          break;
        }
        case "cari_ac": {
          const body = { name: a.isim, type: { tedarikci: "supplier", diger: "other" }[a.tur] ?? "customer", phone: a.tel || "", registeredOn: a.tarih || senaryo.bugun };
          if (a.kayit) Object.assign(body, { caseKey: ids.anahtar[a.kayit], caseTitle: a.isim });
          if (a.tckn) Object.assign(body, { partyKind: "person", firstName: a.isim.split(" ")[0], familyName: a.isim.split(" ").slice(1).join(" ") || a.isim, taxNo: a.tckn, city: "Ankara", district: "Çankaya", similarOk: true });
          if (a.acilis) Object.assign(body, { openingBalance: tlMetin(kurusOf(a.acilis)), openingSide: a.acilisYon === "alacak" ? "credit" : "auto" });
          // /3 K6.1: Açılış Bakiyesi'nin Vade Tarihi / Beklenen Ödeme Tarihi
          if ("acilisVade" in a) body.openingDueDate = a.acilisVade;
          if ("acilisBeklenen" in a) body.openingExpectedDate = a.acilisBeklenen;
          const r = await api("POST", "/api/workspace/accounts", body);
          durum(a, r);
          ids.cari[a.ad] = r.status === 200 ? r.data?.id : undefined;
          if (r.status === 200 && a.acilis) {
            const e = (r.data?.entries || []).find(x => /açılış/i.test(String(x.note || ""))) || (r.data?.entries || [])[0];
            if (e) ids.hareket[`acilis:${a.ad}`] = { cari: a.ad, id: e.id };
            else hatalar.push(`${a.id}: açılış hareketi bulunamadı`);
          }
          break;
        }
        case "tahsilat": {
          // /3 K6.1: tahsilata gönderilen Vade / Beklenen Ödeme Tarihi kaydedilmez (`vade`, `beklenen` yalnız denemek için)
          // 2.5.2 SE2 (§47 Y35-10 (a)): `yol: "pos"` → cari kartındaki Tahsilat formunun POS yolu (method "card" + posId, tek çekim)
          let pos = null;
          if (a.yol === "pos") {
            pos = await posKur();
            if (!pos) break;
          }
          const r = await api("POST", `/api/workspace/accounts/${ids.cari[a.cari]}/entries`, { kind: "in", amount: tlMetin(kurusOf(a.tutar)), date: t, method: a.yol === "havale" ? "bank" : a.yol === "pos" ? "card" : "cash", ...(pos ? { posId: pos, installments: 1 } : {}), cashForce: true, similarOk: true, note: a.id, ...(a.fatura ? { invoiceId: ids.fatura[a.fatura] } : {}), ...("vade" in a ? { dueDate: a.vade } : {}), ...("beklenen" in a ? { expectedDate: a.beklenen } : {}) });
          durum(a, r);
          if (r.status === 200) await hareketKaydet(a.id, a.cari, e => e.note === a.id);
          break;
        }
        case "tahsilat_iade": {
          // 2.5.2 SE2 (§47 Y35-10): POS İşlemleri › İade — satış, tahsilat ADIMININ kendi hareket kimliğinden (`account_entries:<id>`; cari / tutarla değil — aynı caride iki POS
          // tahsilatı karışmasın) → POST /bank/pos/sales/:id/refund {amount, date, note} (istemci hof-bank-pos.js İade penceresi). Ret nedeni yanıtın KODUNDAN (nedenYaz).
          const h = ids.hareket[a.tahsilat];
          // 2.5.2 KC-39 eşlemesi (ana oturum): kart_tahsilat {yol: "pos"} adımının satışı taksit hareketinin kimliğinden (`plan_entries:<id>`); cari tahsilatınınki eskisi gibi
          const kh = h ? null : ids.kartHareket[a.tahsilat];
          const satir = h ? `account_entries:${h.id}` : kh?.id ? `plan_entries:${kh.id}` : "";
          const satislar = satir ? await api("GET", `/api/workspace/bank/pos/sales?row=${encodeURIComponent(satir)}`) : null;
          const sale = (satislar?.data?.sales || []).find(x => x.kind === "sale");
          ham[`iade:${a.id}`] = { tahsilat: a.tahsilat, hareket: h?.id ?? kh?.id ?? null, satislar: satislar?.status ?? "yok", sale: sale?.id ?? null };
          if (!sale) {
            P[`adim:${a.id}:durum`] = "hata";
            hatalar.push(`${a.id}: POS satışı bulunamadı (tahsilat ${a.tahsilat}, hareket ${h?.id ?? kh?.id ?? "yok"})`);
            break;
          }
          const r = await api("POST", `/api/workspace/bank/pos/sales/${sale.id}/refund`, { amount: tlMetin(kurusOf(a.tutar)), date: t, note: a.id });
          durum(a, r);
          nedenYaz(a, r);
          // 2.5.2 7. adım (KC-38 birleşimi, ana oturum): iade carinin hareketlerine AYRI kalem yazdıysa (S-KC37-1 = B — kilitli dönem tahsilatının kilitten sonraki iadesi;
          // notu adımın kimliği) kimliği kaydedilir → kâhinin `hareket:<iade>` / takvim / Vade Takip / projeksiyon okumaları bu kalemi bulur (önceden kaydedilmiyordu → "okunamadı").
          // Ayrı kalem YOKSA (iade faturayı açtı) hata yazılmaz: kâhin o kalemi beklemiyorsa okuma yapılmaz, bekliyorsa fark "okunamadı" olarak kalır (ders 4).
          const sahip = h || kh; // KC-39: kartlı POS iadesinin ayrı kalemi kartın carisinde aranır
          if (r.status === 200 && sahip?.cari) {
            const g = await api("GET", `/api/workspace/accounts/${ids.cari[sahip.cari]}`);
            const e = (g.data?.entries || []).find(x => x.note === a.id);
            if (e) ids.hareket[a.id] = { cari: sahip.cari, id: e.id };
          }
          break;
        }
        case "borc":
        case "alacak": {
          // /3 K6.1: elle Borç (debt) / Alacak (credit) + Vade Tarihi (dueDate) + Beklenen Ödeme Tarihi (expectedDate)
          const yol = `/api/workspace/accounts/${ids.cari[a.cari]}/entries`;
          const govde = { kind: a.islem === "borc" ? "debt" : "credit", amount: tlMetin(kurusOf(a.tutar)), date: t, note: a.id, ...("vade" in a ? { dueDate: a.vade } : {}), ...("beklenen" in a ? { expectedDate: a.beklenen } : {}) };
          let r = await api("POST", yol, govde);
          // 2.5.5 S-MMI-7 = A: Değersiz Alacak'lı cariyi alacaklı yapan YENİ Alacak Yaz önce sorulur, onayla aynı deftere yazılır (kâhin dilinde soru yok). Ders 34: yalnız bu kod
          // yanıtlanır, yanıt nedeni ve tutarıyla senaryonun satırına yazılır.
          if (a.islem === "alacak" && r.status === 409 && r.data?.code === "credit-over-write-off") {
            sorular.push(`${a.id}: "${r.data.code}" (${r.data.creditBalance} TL alacaklı) → Yine de Kaydet`);
            r = await api("POST", yol, { ...govde, writeOffOk: true });
          }
          durum(a, r);
          if (r.status === 200) await hareketKaydet(a.id, a.cari, e => e.note === a.id);
          break;
        }
        case "odeme": {
          const r = await api("POST", `/api/workspace/accounts/${ids.cari[a.cari]}/entries`, { kind: "out", amount: tlMetin(kurusOf(a.tutar)), date: t, method: "cash", cashForce: true, similarOk: true, note: a.id, ...(a.fatura ? { invoiceId: ids.fatura[a.fatura] } : {}), ...("vade" in a ? { dueDate: a.vade } : {}),
            ...(a.gider === true ? { expense: true, ...(await giderKodu(a.giderTuru)) } : {}) });
          durum(a, r);
          if (a.gider === true) giderNeden(a, r);
          // Karşılık satırı ödemenin açıklamasını taşır: kimlik, ödemenin kendi satırından (kaynağı "expense" olmayan)
          if (r.status === 200) await hareketKaydet(a.id, a.cari, e => e.note === a.id && e.source !== "expense");
          if (r.status === 200 && a.gider === true) giderli.add(String(a.id));
          break;
        }
        case "odeme_duzenle": {
          const h = ids.hareket[a.odeme];
          const govde = { ...("tutar" in a ? { amount: tlMetin(kurusOf(a.tutar)) } : {}), ...("tarih" in a ? { date: a.tarih } : {}), ...("cari" in a ? { accountId: ids.cari[a.cari] } : {}),
            ...("gider" in a ? { expense: a.gider, ...(a.gider ? await giderKodu(a.giderTuru) : {}) } : {}), cashForce: true };
          const r = await api("PUT", `/api/workspace/accounts/${ids.cari[h?.cari]}/entries/${h?.id}`, govde);
          durum(a, r);
          giderNeden(a, r);
          if (r.status === 200 && "cari" in a) h.cari = a.cari; // satır yeni carinin kartında okunur
          if (r.status === 200 && "gider" in a) giderli[a.gider ? "add" : "delete"](String(a.odeme));
          if (r.status === 200 && a.gider === true) P[`adim:${a.id}:yazilan`] = (await hareketBul(`${a.odeme}:k`)) ? [a.odeme] : []; // sonradan işaretleme de Karşılığını Yaz'dır (Y35-6)
          break;
        }
        case "karsiligini_yaz": {
          const adaylar = (await api("GET", "/api/workspace/accounts/expense-candidates")).data;
          const ad = Object.fromEntries(a.odemeler.map(x => [ids.hareket[x]?.id, x]));
          const items = [];
          for (const x of a.odemeler) {
            // Adayda yoksa kalanı 0 gönderilir: neden programın "yazılamayanlar"ından okunur (tahmin edilmez)
            const aday = (adaylar?.items || []).find(y => y.entryId === ids.hareket[x]?.id);
            items.push({ entryId: ids.hareket[x]?.id, amount: tlMetin(aday ? kurus(aday.amount) : 0), ...(await giderKodu(a.giderTuru)) });
          }
          const r = await api("POST", "/api/workspace/accounts/expense-offsets", { items });
          durum(a, r);
          if (r.status === 200) {
            const yazilan = (r.data?.written || []).map(x => ad[x.entryId] ?? `?${x.entryId}`).sort();
            P[`adim:${a.id}:yazilan`] = yazilan;
            for (const x of yazilan) giderli.add(x);
            for (const x of r.data?.skipped || []) P[`adim:${a.id}:yazilamayan:${ad[x.entryId] ?? `?${x.entryId}`}`] = { locked: "kilit" }[x.code] ?? `kod:${x.code}`;
          }
          break;
        }
        case "hareket_sil": {
          const h = await hareketBul(a.hareket);
          const r = await api("DELETE", `/api/workspace/accounts/${ids.cari[h?.cari]}/entries/${h?.id}?cashForce=1`);
          durum(a, r);
          (giderHareketi(a.hareket) ? giderNeden : nedenYaz)(a, r); // SE2: BM-252-YA-1 / -2 (d73 e3s)
          break;
        }
        case "hareket_geri_yukle": {
          const h = ids.hareket[a.hareket];
          const kalem = await copBul("account-entry", h?.id);
          const r = await api("POST", "/api/admin/trash/restore", { id: kalem?.id || `account-entry:${h?.id}`, cashForce: true });
          durum(a, r);
          if (giderHareketi(a.hareket)) giderNeden(a, r);
          break;
        }
        case "hareket_duzenle": {
          // Düzenle: yalnız adımda verilen alanlar gönderilir (kısmi PUT — test çağrı satırları); verilmeyen alanların korunması K6.4
          const h = await hareketBul(a.hareket);
          const govde = { ...("tutar" in a ? { amount: tlMetin(kurusOf(a.tutar)) } : {}), ...("tarih" in a ? { date: a.tarih } : {}), ...("vade" in a ? { dueDate: a.vade } : {}), ...("beklenen" in a ? { expectedDate: a.beklenen } : {}) };
          const r = await api("PUT", `/api/workspace/accounts/${ids.cari[h?.cari]}/entries/${h?.id}`, govde);
          durum(a, r);
          (giderHareketi(a.hareket) ? giderNeden : nedenYaz)(a, r); // SE2: BM-252-YA-1 / -2 (d73 e4e)
          break;
        }
        case "donem_kilitle": {
          // K6.5: dönem kilidi (PUT /api/admin/period-lock — test çağrı satırları); boş tarih kilidi açar
          durum(a, await api("PUT", "/api/admin/period-lock", { lockedUntil: a.tarih || "", force: true }));
          break;
        }
        case "stok_iade":
        case "alis_iade":
        case "stok_satis_hesap": {
          // KS7 / KS7.1: faturasız stok hareketi — POST /api/workspace/stock/:id/moves (test çağrı satırları; yoklama 5), Cari Hesap: satış iadesi kind "in" + reason "return"
          // (müşteride alacak satırı); açık alış iadesi kind "out" + reason "preturn" (KS7.1: formda yolu yok — senaryoda kullanılmaz); nedensiz stok çıkışı ("Stok satışı",
          // tedarikçiye de olsa yükümlülük) kind "out", reason yok. Mal kartı ilk kullanımda açılır.
          if (!ids.mal) ids.mal = (await api("POST", "/api/workspace/stock", { kind: "goods", code: `KAHIN-MAL${ids.malSilinen ? `-${ids.malSilinen + 1}` : ""}`, name: "Kâhin Malı", unit: "Adet", openingQty: "100000", salePrice: "100" })).data?.id;
          const neden = { stok_iade: { kind: "in", reason: "return" }, alis_iade: { kind: "out", reason: "preturn" }, stok_satis_hesap: { kind: "out" } }[a.islem];
          const r = await api("POST", `/api/workspace/stock/${ids.mal}/moves`, { ...neden, qty: "1", unitPrice: tlMetin(kurusOf(a.tutar)), pay: "account", accountId: ids.cari[a.cari], date: t });
          durum(a, r);
          (ids.stokHareketi ||= {})[a.id] = r.data?.moveId;
          break;
        }
        case "stok_iade_sil": {
          // 2.5.8 bakım 55 eşlemesi (§67): faturasız iadenin satırı ürünün hareketlerinden silinir — DELETE /api/workspace/stock/:id/moves/:moveId
          const moveId = ids.stokHareketi?.[a.iade];
          if (!moveId) hatalar.push(`${a.id}: ${a.iade} adımının stok hareketi bilinmiyor`);
          durum(a, await api("DELETE", `/api/workspace/stock/${ids.mal}/moves/${moveId}?cashForce=1&force=1`));
          break;
        }
        case "stok_iade_geri_yukle": {
          const moveId = ids.stokHareketi?.[a.iade];
          const kalem = await copBul("stock-move", moveId);
          durum(a, await api("POST", "/api/admin/trash/restore", { id: kalem?.id || `stock-move:${moveId}`, cashForce: true, force: true }));
          break;
        }
        case "stok_satis_taksit": {
          // bakım 7 eşlemesi (ana oturum; yalnız eşleme): stoktan açık hesap satış + AYNI işlemde taksitlendirme — POST /api/workspace/stock/:id/moves {…, installments:
          // {count, firstDue, everyMonths: 1}}. Kart kimliği yanıtta yok → işlemden önce / sonra kart listesi karşılaştırılır (tam bir yeni kart beklenir); kart adı ids.kart'a yazılır
          // (kart_tahsilat ve kart:<ad>:… okumaları bu adla çalışır). Mal kartı ilk kullanımda açılır (stok_satis_hesap ile aynı).
          if (!ids.mal) ids.mal = (await api("POST", "/api/workspace/stock", { kind: "goods", code: `KAHIN-MAL${ids.malSilinen ? `-${ids.malSilinen + 1}` : ""}`, name: "Kâhin Malı", unit: "Adet", openingQty: "100000", salePrice: "100" })).data?.id;
          // status=all: avansla kapanmış satışın kartı "Bitti" doğar — varsayılan liste (etkin kartlar) onu göstermez
          const kartlarOnce = new Set(((await api("GET", "/api/workspace/plans?status=all")).data?.plans || []).map(x => x.id));
          const r = await api("POST", `/api/workspace/stock/${ids.mal}/moves`, { kind: "out", qty: "1", unitPrice: tlMetin(kurusOf(a.tutar)), pay: "account", accountId: ids.cari[a.cari], date: t,
            installments: { count: String(a.taksit || 1), firstDue: a.ilkVade, everyMonths: 1 } });
          durum(a, r);
          const yeniKartlar = ((await api("GET", "/api/workspace/plans?status=all")).data?.plans || []).filter(x => !kartlarOnce.has(x.id) && x.accountId === ids.cari[a.cari]);
          ids.kart[a.ad] = { id: yeniKartlar.length === 1 ? yeniKartlar[0].id : undefined, cari: a.cari };
          break;
        }
        case "supheli_al": {
          // KS7 / PLAN §3.11b/2: Şüpheli Alacağa Al — POST /api/workspace/accounts/:id/doubtful {amount, date, reason} → { record: { id } } (yoklama 5)
          const r = await api("POST", `/api/workspace/accounts/${ids.cari[a.cari]}/doubtful`, { amount: tlMetin(kurusOf(a.tutar)), date: t, reason: "other" });
          durum(a, r);
          (ids.supheli ||= {})[a.ad] = { id: r.data?.record?.id ?? r.data?.id, cari: a.cari };
          break;
        }
        case "degersiz": {
          // KS7 / PLAN §3.11b/3: Değersiz Alacak Yaz — POST …/doubtful/:id/write-off {amount, date}
          const sp = ids.supheli?.[a.supheli] || {};
          const r = await api("POST", `/api/workspace/accounts/${ids.cari[sp.cari]}/doubtful/${sp.id}/write-off`, { amount: tlMetin(kurusOf(a.tutar)), date: t });
          durum(a, r);
          // 2.5.1 cari sürücü eşlemesi (KARARLAR.md §45 Y33-2 (b) `degersiz_sil` için; yalnız kimlik okuma — istek aynı): bu yazımla doğan Değersiz Alacak satırının cari hareketi
          // kimliği (`entryId`) yanıtın kaydındaki `writeOffs` listesinden — daha önce bu sürücünün gördüğü satırlar dışındaki TEK satır (aynı kayıtta iki Değersiz / silinip yeniden
          // yazılan Değersiz). Okunamazsa kimlik boş kalır; okuma hatası yalnız `degersiz_sil` bu satırı isterse yazılır (bu adımın sonucu değişmez).
          if (r.status === 200) {
            const gorulen = new Set(Object.values(ids.degersizSatir || {}).map(x => x.entryId).filter(Boolean));
            const yeni = (Array.isArray(r.data?.record?.writeOffs) ? r.data.record.writeOffs : []).filter(w => w?.entryId && !gorulen.has(w.entryId));
            (ids.degersizSatir ||= {})[a.id] = { entryId: yeni.length === 1 ? yeni[0].entryId : null, supheli: a.supheli, okunan: yeni.length };
          }
          break;
        }
        case "degersiz_sil": {
          // 2.5.1 cari sürücü eşlemesi (KARARLAR.md §45 Y33-2 (b)): Değersiz Alacak satırını sil — cari kartı → Şüpheli Alacak → kaydın Değersiz satırındaki × düğmesi
          // (istemci hof-accounts.js doubtfulDelete) = DELETE /api/workspace/accounts/:id/doubtful/:did/write-offs/:entryId. Satır `degersiz` adımının yanıtından (ids.degersizSatir);
          // Değersiz adımı programda reddedildiyse satır yoktur → istek boş kimlikle gider, programın reddi okunur ('ret'); kabul edildiği hâlde kimlik okunamadıysa OKUMA HATASI (ders 4).
          const d = ids.degersizSatir?.[a.degersiz];
          const sp = ids.supheli?.[d?.supheli ?? senaryo.adimlar.find(x => x.id === a.degersiz)?.supheli] || {};
          if (P[`adim:${a.degersiz}:durum`] === "ok" && !d?.entryId) hatalar.push(`${a.id}: silinecek Değersiz Alacak satırının kimliği okunamadı (${a.degersiz} yanıtında ${d?.okunan ?? "?"} yeni satır)`);
          durum(a, await api("DELETE", `/api/workspace/accounts/${ids.cari[sp.cari]}/doubtful/${sp.id}/write-offs/${encodeURIComponent(d?.entryId || "yok")}`));
          break;
        }
        case "supheli_sil": {
          // 2.5.1 cari sürücü eşlemesi (KARARLAR.md §45 Y33-3): Şüpheli Alacak kaydını sil — cari kartı → Şüpheli Alacak → kaydın Sil düğmesi (hof-accounts.js doubtfulDelete, kayıt
          // hatası; Silinenler'e) = DELETE /api/workspace/accounts/:id/doubtful/:did. Kayıt `supheli_al` adımının yanıtından (ids.supheli, kayıt ADIYLA — tutarla / sırayla değil).
          const sp = ids.supheli?.[a.supheli] || {};
          const alAdimi = senaryo.adimlar.find(x => x.islem === "supheli_al" && x.ad === a.supheli);
          if (alAdimi && P[`adim:${alAdimi.id}:durum`] === "ok" && !sp.id) hatalar.push(`${a.id}: silinecek şüpheli kaydın kimliği okunamadı (${a.supheli})`);
          durum(a, await api("DELETE", `/api/workspace/accounts/${ids.cari[sp.cari]}/doubtful/${encodeURIComponent(sp.id || "yok")}`));
          break;
        }
        case "supheli_geri_yukle": {
          // 2.5.8 bakım 54 eşlemesi (§66 Y54-5): silinen şüpheli kayıt — Silinenler › Geri Yükle
          const sp = ids.supheli?.[a.supheli] || {};
          const kalem = await copBul("doubtful", sp.id);
          if (!kalem) hatalar.push(`${a.id}: silinen şüpheli kayıt Silinenler'de bulunamadı (${a.supheli})`);
          durum(a, await api("POST", "/api/admin/trash/restore", { id: kalem?.id || `doubtful:${sp.id}`, cashForce: true }));
          break;
        }
        case "mahsup": {
          // 2.5.1 cari sürücü eşlemesi (KARARLAR.md §45 Y33-5): Mahsup Et — satış faturasının kartı → "Mahsup Et" → Karşı Belge = aynı carinin alış faturası, Mahsup Tutarı, Tarih
          // (istemci hof-invoices.js offsetForm) = POST /api/workspace/invoices/:satış/offsets {counterType: "invoice", counterId: <alış>, amount, date, note}. Program TEK mahsup fişi
          // yazar (kâhinin iki para dışı bağı); fişin yönü formun açıldığı fatura (`fatura`) → karşı belge (`karsi`). Yanıt kodu + gövde durum()'da (ders 3).
          const r = await api("POST", `/api/workspace/invoices/${ids.fatura[a.fatura]}/offsets`, { counterType: "invoice", counterId: ids.fatura[a.karsi], amount: tlMetin(kurusOf(a.tutar)), date: t, note: a.id });
          durum(a, r);
          nedenYaz(a, r); // SE2: d71 mm, d74 n* — 2.5.2 KİLİT TUR 4b-2'den beri program ret KODU veriyor (yukarıda NEDEN_KODU)
          if (r.status === 200) (ids.mahsup ||= {})[a.id] = r.data?.offsetId;
          ham[`mahsup:${a.id}`] = { http: r.status, offsetId: r.data?.offsetId, ...(r.status === 200 ? { satisAcik: r.data?.open } : { yanit: r.data }) };
          break;
        }
        case "cari_kalem_odendi": {
          durum(a, await api("POST", "/api/workspace/dues/settle", { id: `account|${ids.hareket[a.hareket]?.id}` }));
          break;
        }
        case "sunucu_yeniden": {
          // /3: program kapanır, AYNI veriyle yeniden açılır; anahtarlar adımdakiler (K1: config.legacyCasePayments / legacyTableTransfer)
          await server.app.close();
          server = await baslat(a.anahtar);
          ids.anahtarSimdi = a.anahtar;
          c = server.client();
          const ok = (await c.login("admin", ADMIN_PASSWORD)).status === 200;
          if (!ok) hatalar.push(`${a.id}: yeniden açılışta giriş olmadı`);
          for (const [ad, g] of Object.entries(ids.giris)) {
            const kc = server.client();
            if ((await kc.login(g.kadi, g.parola)).status !== 200) hatalar.push(`${a.id}: ${ad} yeniden giriş olmadı`);
            ids.kullanici[ad] = kc;
          }
          P[`adim:${a.id}:durum`] = ok ? "ok" : "hata";
          break;
        }
        case "yedek_al": {
          const r = await api("POST", "/api/admin/backups", {});
          durum(a, r);
          ids.yedek[a.ad] = { name: r.data?.name, company: r.data?.company?.id, code: r.data?.company?.code };
          break;
        }
        case "yedek_geri_yukle": {
          const y = ids.yedek[a.yedek] || {};
          const r = await api("POST", "/api/admin/backups/restore", { name: y.name, company: y.company, confirm: y.code, password: ADMIN_PASSWORD });
          durum(a, r);
          // Geri yükleme hazırlanır ve programın yeniden açılışında uygulanır (yoklama 4: { staged: true, restartRequired: true }) → aynı veriyle yeniden aç
          if (r.status === 200 && (r.data?.restartRequired || r.data?.staged)) {
            await server.app.close();
            server = await baslat(ids.anahtarSimdi);
          }
          // geri yüklemeden sonra oturumlar yenilenir (kullanıcı tablosu da yedekten gelebilir)
          c = server.client();
          if ((await c.login("admin", ADMIN_PASSWORD)).status !== 200) hatalar.push(`${a.id}: geri yüklemeden sonra giriş olmadı`);
          for (const [ad, g] of Object.entries(ids.giris)) {
            const kc = server.client();
            await kc.login(g.kadi, g.parola);
            ids.kullanici[ad] = kc;
          }
          break;
        }
        case "kayit_tahsilat": {
          (ids.odemeli ||= new Set()).add(a.kayit);
          const r = await api("POST", `/api/workspace/cases/${encodeURIComponent(ids.anahtar[a.kayit] || a.kayit)}/payments`, { amount: tlMetin(kurusOf(a.tutar)), date: t, method: "cash" });
          durum(a, r);
          if (r.status === 200) ids.kayitOdeme[a.id] = r.data?.id;
          break;
        }
        case "kayit_tahsilat_duzenle": {
          // K1: eski kayıt tahsilatının düzeltmesi — PUT /api/workspace/payments/:id (test çağrı satırları)
          durum(a, await api("PUT", `/api/workspace/payments/${ids.kayitOdeme[a.odeme]}`, { amount: tlMetin(kurusOf(a.tutar)), date: t, method: "cash" }));
          break;
        }
        case "kayit_tahsilat_put": {
          // K1 metnindeki "PUT /api/workspace/cases/:key/payments" (2.4.4 yoklaması: 405)
          durum(a, await api("PUT", `/api/workspace/cases/${encodeURIComponent(ids.anahtar[a.kayit] || a.kayit)}/payments`, { amount: tlMetin(kurusOf(a.tutar)), date: t, method: "cash" }));
          break;
        }
        case "kayit_tahsilat_sil": {
          durum(a, await api("DELETE", `/api/workspace/payments/${ids.kayitOdeme[a.odeme]}?cashForce=1`));
          break;
        }
        case "kayit_tahsilat_geri_yukle": {
          const kalem = await copBul("payment", ids.kayitOdeme[a.odeme]);
          durum(a, await api("POST", "/api/admin/trash/restore", { id: kalem?.id || `payment:${ids.kayitOdeme[a.odeme]}`, cashForce: true }));
          break;
        }
        case "aktar": {
          const secenek = { accountIn: a.hesapIci !== false, coverDebt: a.mevcutBorc !== false };
          const sorgu = `?accountIn=${secenek.accountIn ? 1 : 0}&coverDebt=${secenek.coverDebt ? 1 : 0}`;
          const pv = await api("GET", `/api/workspace/plans/from-table${sorgu}`);
          if (a.araya) await api("POST", `/api/workspace/accounts/${ids.cari[a.araya.cari]}/entries`, { kind: "in", amount: tlMetin(kurusOf(a.araya.tutar)), date: a.araya.tarih || t, method: "cash", cashForce: true, similarOk: true, note: `${a.id}-araya` });
          const r = await api("POST", `/api/workspace/plans/from-table${sorgu}`, { keys: a.kayitlar.map(no => ids.anahtar[no]), fingerprint: pv.data?.fingerprint, ...secenek });
          durum(a, r);
          if (r.status === 200) {
            ids.aktar[a.ad] = r.data.importId;
            Object.assign(P, { [`adim:${a.id}:olusan`]: r.data.created, [`adim:${a.id}:tasinanAdet`]: r.data.accountEntriesMoved, [`adim:${a.id}:tasinanTutar`]: kurus(r.data.accountEntriesAmount), [`adim:${a.id}:kapsanan`]: r.data.covered, [`adim:${a.id}:atlanan`]: (r.data.skipped || []).length });
            P[`adim:${a.id}:atlamaNedeni`] = (r.data.skipped || []).map(s => s.reason).join(" | ");
          }
          break;
        }
        case "kart_ac": {
          // 2.4.6: Taksitler'den "Carinin Mevcut Borcunu Taksitlendir" — POST /api/workspace/plans {name, registeredOn, total, accountId, mode: "auto", count, firstDue,
          // coversBalance: true} (test çağrı satırları); kart kimliği yanıttan
          const ad = senaryo.adimlar.find(x => x.islem === "cari_ac" && x.ad === a.cari)?.isim;
          // 2.4.9 (C1.5 S2 A): tutarı sıfır kart — "Taksit kurulmadı" (gövde yalnız toplam; taksit bölümü yok — yoklama 2)
          // 2.5.8 bakım 55 eşlemesi (§67 'SÜRÜCÜ İÇİN'): `taksitler` — kart `tutar` kadar açılır, taksitler vadesi ve tutarıyla tek tek eklenir ("+ Taksit"); toplamları azsa kalan bölünmemiştir.
          // 2.5.8 bakım 54 eşlemesi (KARARLAR.md §66 'SÜRÜCÜ İÇİN'): `taksitli` — kart `tutar` kadar açılır, yalnız bu kadarı taksitlere bölünür ("0" = hiç). Taksit Planı'nda "Elle" + kartta "+ Taksit".
          const elle = a.taksitler || null;
          const bolunen = elle ? elle.reduce((q, [, tutar]) => q + kurusOf(tutar), 0) : "taksitli" in a ? kurusOf(a.taksitli) : null;
          const r = bolunen !== null
            ? await api("POST", "/api/workspace/plans", { name: ad, registeredOn: t, total: tlMetin(kurusOf(a.tutar)), accountId: ids.cari[a.cari], mode: "manual", coversBalance: a.mevcut !== false })
            : kurusOf(a.tutar) === 0
            ? await api("POST", "/api/workspace/plans", { name: ad, registeredOn: t, total: "0", accountId: ids.cari[a.cari] })
            : await api("POST", "/api/workspace/plans", { name: ad, registeredOn: t, total: tlMetin(kurusOf(a.tutar)),
              accountId: ids.cari[a.cari], mode: "auto", count: String(a.taksit || 1), firstDue: a.ilkVade, coversBalance: a.mevcut !== false });
          durum(a, r);
          ids.kart[a.ad] = { id: r.data?.id ?? r.data?.plan?.id, cari: a.cari };
          if (elle && r.status === 200) {
            for (const [vade, tutar] of elle) {
              const tr = await api("POST", `/api/workspace/plans/${ids.kart[a.ad].id}/items`, { dueDate: vade, amount: tlMetin(kurusOf(tutar)) });
              if (tr.status !== 200) hatalar.push(`${a.id}: ${vade} taksiti eklenemedi (${tr.status} ${tr.data?.error || ""})`);
            }
          } else if (bolunen && r.status === 200) {
            const adet = a.taksit || 1;
            if (bolunen % adet) hatalar.push(`${a.id}: ${a.taksitli} ${adet} taksite eşit bölünmüyor`);
            for (let i = 0; i < adet; i++) {
              const tr = await api("POST", `/api/workspace/plans/${ids.kart[a.ad].id}/items`, { dueDate: aySonra(a.ilkVade, i), amount: tlMetin(bolunen / adet) });
              if (tr.status !== 200) hatalar.push(`${a.id}: ${i + 1}. taksit eklenemedi (${tr.status} ${tr.data?.error || ""})`);
            }
          }
          break;
        }
        case "taksit_azalt": {
          // 2.5.8 bakım 54 eşlemesi (§66 Y54-7): faturanın kendi kartında son taksitler silinir, gerekirse son kalan küçültülür (taksitlerin toplamı `taksitli` olur)
          const pid = (await api("GET", `/api/workspace/invoices/${ids.fatura[a.fatura]}`)).data?.planId;
          const items = (await api("GET", `/api/workspace/plans/${pid}`)).data?.items || [];
          let fazla = items.reduce((q, it) => q + kurus(it.amount), 0) - kurusOf(a.taksitli);
          let r = { status: 0, data: { error: "azaltılacak taksit yok" } };
          for (const it of [...items].reverse()) {
            if (fazla <= 0) break;
            const tutar = kurus(it.amount);
            r = fazla >= tutar ? await api("DELETE", `/api/workspace/plans/${pid}/items/${it.id}`) : await api("PUT", `/api/workspace/plans/${pid}/items/${it.id}`, { amount: tlMetin(tutar - fazla) });
            if (r.status !== 200) break;
            fazla -= Math.min(fazla, tutar);
          }
          durum(a, r);
          break;
        }
        case "kart_tahsilat": {
          // bakım 17 eşlemesi (yalnız eşleme): adımın fazlasiniAvansYaz alanı = 'Kalanı Aşan Tutar' sorusuna 'Fazlasını Avans Yaz' yanıtı → isteğin overpay alanı; alan yoksa istek eskisi gibi (program kalanı aşan tutarı reddeder).
          // bakım 6 eşlemesi (yalnız eşleme): Taksitler'den açılan kartın (kart_ac) Taksit Tahsilatı — kart kimliği ids.kart'tan; Tablodan Aktar kartı kayıt anahtarıyla (eskisi gibi)
          // 2.5.2 KC-39 eşlemesi (ana oturum, B2 birleşimi; yalnız eşleme — §51 Y39-1 (iii) dil eki): `yol: "pos"` → Taksit Tahsilatı formunun POS yolu (method "card" + posId,
          // tek çekim; Kasa'ya yazılmaz — cari `tahsilat {yol: "pos"}` ile aynı istek alanları). Taksit hareketinin kimliği (yanıtın entryId'si) tahsilat_iade için saklanır
          // (`plan_entries:<id>`); kart hareketi carinin hareketleri arasında olmadığı için ids.hareket'e YAZILMAZ (hareket okumaları değişmez). `yol` yoksa istek eskisi gibi.
          let pos = null;
          if (a.yol === "pos") {
            pos = await posKur();
            if (!pos) break;
          }
          // 2.5.3 KB-1 eşlemesi (ana oturum, d3d birleşimi; yalnız eşleme — KB-1 raporu 'SÜRÜCÜ İÇİN', dil eki §3 (a)): `fatura` alanı → taksitli satış faturasının KENDİ kartından
          // Taksit Tahsilatı; kart kimliği adım anında fatura ayrıntısının GÜNCEL `planId`'sinden (kart_kapat yoklama 4 ve KC-40 okumasıyla aynı yol — iade / kilit değişimi kartı
          // yeniden kurabilir). Hareketin kimliği (yanıtın entryId'si) kart_tahsilat_sil için ADIM kimliğiyle saklanır (ids.kartTahsilat). `fatura` yoksa istek eskisi gibi.
          let pl;
          if (a.fatura) {
            const pid = (await api("GET", `/api/workspace/invoices/${ids.fatura[a.fatura]}`)).data?.planId || null;
            if (!pid) hatalar.push(`${a.id}: faturanın kendi kartının kimliği okunamadı (${a.fatura})`);
            pl = { id: pid };
          } else {
            const kartId = ids.kart[a.kayit]?.id;
            const planlar = kartId ? [] : (await api("GET", "/api/workspace/plans")).data?.plans || [];
            pl = kartId ? { id: kartId } : planlar.find(x => x.caseKey === ids.anahtar[a.kayit]);
          }
          const r = await api("POST", `/api/workspace/plans/${pl?.id}/entries`, { kind: "in", amount: tlMetin(kurusOf(a.tutar)), date: t, method: pos ? "card" : "cash", ...(pos ? { posId: pos, installments: 1 } : {}), cashForce: true, similarOk: true, ...(a.fazlasiniAvansYaz ? { overpay: true } : {}) });
          durum(a, r);
          if (pos && r.status === 200) ids.kartHareket[a.id] = { cari: a.fatura ? ids.faturaCari[a.fatura] : ids.kart[a.kayit]?.cari, id: r.data?.entryId ?? null };
          if (r.status === 200) ids.kartTahsilat[a.id] = { fatura: a.fatura ?? null, plan: pl?.id ?? null, id: r.data?.entryId ?? null };
          break;
        }
        case "kart_tahsilat_sil": {
          // 2.5.3 KB-1 eşlemesi (ana oturum; yalnız eşleme — KB-1 raporu 'SÜRÜCÜ İÇİN', dil eki §3 (b)): Taksitler'de kartın Hareketler satırından "Sil" (istemci hof-plans.js
          // deleteEntry) = DELETE /api/workspace/plans/:id/entries/:entryId. Hareket `kart_tahsilat` adımının yanıtından (ids.kartTahsilat; tutarla / sırayla değil). Kart: faturalı
          // tahsilatta silme anındaki GÜNCEL planId (kart yeniden kurulmuş olabilir), değilse tahsilat anındaki kart. Kasa sorusu cashForce=1 ile geçilir (hareket_sil /
          // kayit_tahsilat_sil ile aynı; kâhin dilinde Kasa sorusu yok — ders 34). Hareket o kartta yoksa KOŞUCU HATASI, istek gönderilmez (sessiz 'ret' kâhinin 'ret'iyle
          // yanlışlıkla tutmasın — ders 4).
          const kt = ids.kartTahsilat[a.tahsilat];
          let pid = kt?.plan ?? null;
          if (kt?.fatura) pid = (await api("GET", `/api/workspace/invoices/${ids.fatura[kt.fatura]}`)).data?.planId || pid;
          const pr = pid ? await api("GET", `/api/workspace/plans/${pid}`) : null;
          if (!kt?.id || !(pr?.data?.entries || []).some(e => e.id === kt.id)) {
            hatalar.push(`${a.id}: silinecek taksit tahsilatı kartta bulunamadı (${a.tahsilat}; kart ${pid ?? "yok"}, hareket ${kt?.id ?? "yok"})`);
            break;
          }
          durum(a, await api("DELETE", `/api/workspace/plans/${pid}/entries/${kt.id}?cashForce=1`));
          break;
        }
        case "geri_al": {
          durum(a, await api("POST", `/api/workspace/plans/imports/${ids.aktar[a.aktar]}/undo`, {}));
          break;
        }
        case "fatura": {
          const payment = a.taksit
            ? { rest: "installments", installments: { count: a.taksit.sayi, firstDue: a.taksit.ilkVade, everyMonths: 1 } }
            : a.evrak
              ? { cheques: [{ instrument: a.evrak.tur === "senet" ? "note" : "cheque", amount: tlMetin(kurusOf(a.evrak.tutar)), dueDate: t, serialNo: `KH-${(seri += 1)}`, bank: "Ziraat" }], rest: "open" }
              : { rest: "open" };
          const base = a.tur === "alis"
            ? { kind: "purchase", scenario: "expense_purchase", lines: [{ name: "Kâhin Gideri", qty: 1, unitPrice: tlMetin(kurusOf(a.tutar)), vatRate: 0, expenseCode: "general" }], number: `KH-A${(seri += 1)}` }
            : { kind: "sale", scenario: "service_sale", lines: [{ itemId: urun, qty: a.adet || 1, unitPrice: tlMetin(kurusOf(a.tutar) / (a.adet || 1)), vatRate: 0 }] }; // 2.4.6 `adet`: kısmi iade için
          const r = await api("POST", "/api/workspace/invoices", { ...base, accountId: ids.cari[a.cari], issueDate: t, payment, ...(a.taslak ? { status: "draft" } : {}) });
          durum(a, r);
          ids.fatura[a.ad] = r.data?.id;
          ids.faturaTutar[a.ad] = kurusOf(a.tutar);
          ids.faturaAdet[a.ad] = a.adet || 1;
          ids.faturaCari[a.ad] = a.cari;
          ids.faturaTur[a.ad] = a.tur === "alis" ? "alis" : "satis";
          if (a.evrak && r.status === 200) {
            ids.seri[a.evrak.ad] = `KH-${seri}`;
            ids.evrak[a.evrak.ad] = (await api("GET", `/api/workspace/cheques?q=${encodeURIComponent(`KH-${seri}`)}`)).data?.cheques?.[0]?.id;
          }
          break;
        }
        case "iade": {
          const asil = (await api("GET", `/api/workspace/invoices/${ids.fatura[a.fatura]}`)).data;
          // 2.4.6 dil eki `geri: "nakit"`: iade bedeli iade belgesinin KENDİ ödeme bölümünden geri ödenir (R1 düzeni) — gövde biçimi test/bagimsiz/surucu.mjs `iade`
          // (payment.cash[{amount, method, lineKey}]); tutar asıl faturanın tutarı (tek kalem, KDV 0, tamamı iade)
          const adet = a.adet || ids.faturaAdet[a.fatura] || 1; // 2.4.6 `adet`: asıl kalemin bu kadarı (yoksa tamamı)
          const iadeTutar = Math.round((ids.faturaTutar[a.fatura] * adet) / (ids.faturaAdet[a.fatura] || 1));
          const payment = a.geri === "nakit" ? { cash: [{ amount: tlMetin(iadeTutar), method: "cash", lineKey: "g1" }] } : {};
          const r = await api("POST", "/api/workspace/invoices", { kind: "sale_return", originalId: asil?.id, issueDate: t, lines: [{ originLineId: asil?.lines?.[0]?.id, qty: adet }], payment, ...(a.geri ? { cashForce: true, similarOk: true } : {}) });
          durum(a, r);
          nedenYaz(a, r);
          ids.fatura[a.ad] = r.data?.id;
          ids.faturaCari[a.ad] = ids.faturaCari[a.fatura];
          ids.faturaTur[a.ad] = "iade";
          break;
        }
        case "evrak": {
          const sn = `KH-${(seri += 1)}`;
          const r = await api("POST", "/api/workspace/cheques", { direction: "in", instrument: a.tur === "senet" ? "note" : "cheque", accountId: a.cari ? ids.cari[a.cari] : "", amount: tlMetin(kurusOf(a.tutar)), issueDate: t, dueDate: t, serialNo: sn, bank: "Ziraat", ...(a.fatura ? { invoiceId: ids.fatura[a.fatura] } : {}) });
          durum(a, r);
          ids.evrak[a.ad] = r.data?.id;
          ids.seri[a.ad] = sn;
          break;
        }
        case "karsiliksiz":
        case "tahsil":
        case "ciro": {
          const action = { karsiliksiz: "bounce", tahsil: "collect", ciro: "endorse" }[a.islem];
          if (a.islem === "karsiliksiz" && a.cari && !KARSILIKSIZ_CARI) {
            hatalar.push(`${a.id}: karşılıksızda cari seçimi eşlemesi yok (KARSILIKSIZ_CARI — Ç5-A verir) — adım gönderilmedi`);
            break;
          }
          durum(a, await api("POST", `/api/workspace/cheques/${ids.evrak[a.evrak]}/actions`, { action, date: t, method: "cash", cashForce: true, ...(a.islem === "ciro" ? { accountId: ids.cari[a.cari] } : {}), ...(a.islem === "karsiliksiz" && a.cari ? KARSILIKSIZ_CARI(a, ids) : {}) }));
          break;
        }
        case "evrak_sil": {
          durum(a, await api("DELETE", `/api/workspace/cheques/${ids.evrak[a.evrak]}`));
          break;
        }
        case "evrak_geri_yukle": {
          const cop = (await api("GET", "/api/admin/trash")).data;
          const kalem = (Array.isArray(cop) ? cop : cop?.items || []).find(x => x.id === `cheque:${ids.evrak[a.evrak]}`);
          durum(a, await api("POST", "/api/admin/trash/restore", { id: kalem?.id || `cheque:${ids.evrak[a.evrak]}` }));
          break;
        }
        case "bag_degistir": {
          const e = await evrakOku(a.evrak);
          durum(a, await api("PUT", `/api/workspace/cheques/${ids.evrak[a.evrak]}`, { invoiceId: a.fatura ? ids.fatura[a.fatura] : "", updatedAt: e?.updatedAt }));
          break;
        }
        case "kasa_cikis": {
          // /2 B4: carisiz elle Kasa çıkışı (POST /api/workspace/cash — test/nakit-akis-kasa-mm6 ÇAĞRI satırı)
          durum(a, await api("POST", "/api/workspace/cash", { kind: "out", amount: tlMetin(kurusOf(a.tutar)), date: t, description: a.id }));
          break;
        }
        case "kullanici_ac": {
          // /2 B5b (K5): Kasa'yı görme yetkisi kaldırılmış kullanıcı — POST /api/admin/users + PATCH /api/admin/users/:id { grants } (test ÇAĞRI satırları;
          // rol ve yetki adları kara kutu yoklamasından: "avukat" Nakit Akışı'nı açar, "cash.view" Kasa'yı gösterir)
          const parola = "Kahin-Yetkisiz-2026!";
          // Kullanıcı adı 3–60 karakter (harf, rakam, nokta, tire, alt çizgi) — programın ret iletisinden; senaryodaki ad anahtar olarak kalır.
          const kadi = `kahin-${a.ad.toLowerCase()}`;
          const r = await api("POST", "/api/admin/users", { username: kadi, name: a.ad, role: a.rol || "avukat", password: parola, mustChangePassword: false });
          durum(a, r);
          if (r.status >= 200 && r.status < 300 && (a.kaldir || ["cash.view"]).length) durum(a, await api("PATCH", `/api/admin/users/${r.data?.id}`, { grants: { add: [], remove: a.kaldir || ["cash.view"] } }));
          const kc = server.client();
          if ((await kc.login(kadi, parola)).status !== 200) hatalar.push(`${a.id} kullanıcı girişi olmadı`);
          (ids.kullanici ||= {})[a.ad] = kc;
          ids.giris[a.ad] = { kadi, parola, kaldir: a.kaldir || ["cash.view"] };
          break;
        }
        case "nihai_tuketici": {
          const r = await api("POST", "/api/workspace/invoices/retail-account", {});
          durum(a, r);
          if (r.status === 200) {
            let ad = Object.entries(ids.cari).find(([, id]) => id === r.data.id)?.[0];
            if (!ad) {
              ids.ntSayac = (ids.ntSayac || 0) + 1;
              ad = `@nt${ids.ntSayac}`;
              ids.cari[ad] = r.data.id;
            }
            P[`adim:${a.id}:secilen`] = ad;
            P[`adim:${a.id}:olusturuldu`] = r.data.created === true;
          }
          break;
        }
        case "cari_sil": {
          const r = await api("DELETE", `/api/workspace/accounts/${ids.cari[a.cari]}`);
          durum(a, r);
          // 2.4.9 C1.1: ret iletisinde "Pasife Al" önerisi var mı (KARAR A "program Pasife Al önerir")
          if (r.status !== 200) P[`adim:${a.id}:pasifeAl`] = /Pasife Al/i.test(String(r.data?.error || ""));
          (ids.silinen ||= new Set()).add(a.cari);
          break;
        }
        case "cari_geri_yukle": {
          // 2.4.9 C1.7: Silinenler → Cari Geri Yükle (kalem `account:<cariId>` — yoklama 1)
          const cop = (await api("GET", "/api/admin/trash")).data;
          const kalem = (Array.isArray(cop) ? cop : cop?.items || []).find(x => x.kind === "account" && (x.id === `account:${ids.cari[a.cari]}` || x.ref === ids.cari[a.cari]));
          durum(a, await api("POST", "/api/admin/trash/restore", { id: kalem?.id || `account:${ids.cari[a.cari]}`, cashForce: true }));
          break;
        }
        case "pasife_al": {
          // 2.4.9 C1.9: Pasife Al — PUT /accounts/:id tam gövde + status "passive" (cari_adlandir gibi; yoklama 1)
          const cur = (await api("GET", `/api/workspace/accounts/${ids.cari[a.cari]}`)).data || {};
          const govde = { name: cur.name, type: cur.type, taxNo: cur.taxNo, partyKind: cur.partyKind, firstName: cur.firstName, familyName: cur.familyName, city: cur.city, district: cur.district, phone: cur.phone, status: "passive", similarOk: true, ...(cur.updatedAt ? { updatedAt: cur.updatedAt } : {}) };
          durum(a, await api("PUT", `/api/workspace/accounts/${ids.cari[a.cari]}`, govde));
          break;
        }
        case "kart_sil": {
          const r = await api("DELETE", `/api/workspace/plans/${ids.kart[a.kart]?.id}`);
          durum(a, r);
          nedenYaz(a, r); // SE2: BM-252-YA-1 / -2 (d73 e7s)
          break;
        }
        case "kart_geri_yukle": {
          const cop = (await api("GET", "/api/admin/trash")).data;
          const id = ids.kart[a.kart]?.id;
          const kalem = (Array.isArray(cop) ? cop : cop?.items || []).find(x => x.kind === "plan" && (x.id === `plan:${id}` || x.ref === id));
          durum(a, await api("POST", "/api/admin/trash/restore", { id: kalem?.id || `plan:${id}`, cashForce: true }));
          break;
        }
        case "fatura_sil": {
          durum(a, await api("DELETE", `/api/workspace/invoices/${ids.fatura[a.fatura]}`));
          (ids.faturaSilinen ||= new Set()).add(a.fatura);
          break;
        }
        case "fatura_geri_yukle": {
          const kalem = await copBul("invoice", ids.fatura[a.fatura]);
          durum(a, await api("POST", "/api/admin/trash/restore", { id: kalem?.id || `invoice:${ids.fatura[a.fatura]}`, cashForce: true }));
          break;
        }
        case "urun_sil": {
          // 2.4.9 C1.11: stok adımlarının mal kartını sil (DELETE /stock/:id — yoklama 4); sonraki stok adımı yeni kodla yeni mal kartı açar
          durum(a, await api("DELETE", `/api/workspace/stock/${ids.mal}`));
          ids.mal = null;
          ids.malSilinen = (ids.malSilinen || 0) + 1;
          break;
        }
        case "cari_adlandir": {
          const cur = (await api("GET", `/api/workspace/accounts/${ids.cari[a.cari]}`)).data || {};
          const govde = { name: a.isim, type: cur.type, taxNo: a.tckn ?? cur.taxNo, partyKind: cur.partyKind, firstName: a.isim.split(" ")[0], familyName: a.isim.split(" ").slice(1).join(" ") || a.isim, city: cur.city, district: cur.district, phone: cur.phone, similarOk: true, ...(cur.updatedAt ? { updatedAt: cur.updatedAt } : {}) };
          durum(a, await api("PUT", `/api/workspace/accounts/${ids.cari[a.cari]}`, govde));
          break;
        }
        case "fatura_iptal": {
          const r = await api("POST", `/api/workspace/invoices/${ids.fatura[a.fatura]}/cancel`, { reason: "Kâhin denemesi" });
          durum(a, r);
          nedenYaz(a, r);
          break;
        }
        case "kart_kapat":
        case "kart_yeniden_ac": {
          // bakım 24 (KARARLAR.md §36 Y24-1; yalnız eşleme — kara kutu yoklaması 21.11, kahin-cari24-arac/yokla1.mjs / yokla3.mjs): Kartı Kapat 'Borçta Kalsın' = PUT /plans/:id {status: "closed"},
          // Yeniden Aç = {status: "active"} (kapanış günü sunucunun bugünü — gövdeden verilemiyor). Kart: kart_ac kartı (ids.kart) ya da taksitli faturanın KENDİ kartı (fatura kartının planId'si)
          let pid = a.kart ? ids.kart[a.kart]?.id : ids.faturaKart?.[a.fatura];
          if (!a.kart && !pid) {
            // yoklama 4 (kahin-cari24-arac/yokla4.mjs): taksitli faturanın kartı fatura kartının `planId` alanında (plan listesinde faturaya bağ alanı yok)
            pid = (await api("GET", `/api/workspace/invoices/${ids.fatura[a.fatura]}`)).data?.planId || null;
            if (pid) (ids.faturaKart ||= {})[a.fatura] = pid;
          }
          if (!pid) hatalar.push(`${a.id}: kapatılacak kartın kimliği okunamadı (${a.kart || a.fatura})`);
          durum(a, await api("PUT", `/api/workspace/plans/${pid}`, { status: a.islem === "kart_kapat" ? "closed" : "active" }));
          if (a.kart) (ids.kapatilan ||= new Set()).add(a.kart);
          break;
        }
        case "fatura_duzenle": {
          // bakım 25 (§37 Y25-1; yalnız eşleme — girdi §4 + kara kutu yoklaması kahin-cari25-arac/yokla*.mjs): KESİLMİŞ faturanın Düzenle'si = POST /invoices/:id/edit, gövde faturanın ayrıntısından
          // (scenario, accountId, issueDate, lines — tek kalemin qty = adet, payment — ayrıntının ödeme bölümü, force); yalnız miktar farklı. Yanıt kodu + gövde durum()'da (ders 3: 409 / 4xx "yapıldı" sayılmaz).
          // KAHIN_DUZENLE_UC=put: bakım 24'ün eski eşlemesi (PUT — yalnız taslak; bağdaştırıcı mutantı, kos'un dişi için)
          const fid = ids.fatura[a.fatura];
          const g = (await api("GET", `/api/workspace/invoices/${fid}`)).data || {};
          const lines = (g.lines || []).map(l => ({ ...l, qty: a.adet }));
          let rd;
          if (process.env.KAHIN_DUZENLE_UC === "put") {
            rd = await api("PUT", `/api/workspace/invoices/${fid}`, { ...g, lines, updatedAt: g.updatedAt });
          } else {
            const p0 = g.payment || {};
            // yoklama 1 / 2: ayrıntının payment'ında biçim `mode` ("open" / "installments"), `rest` TUTARDIR — gövdede `rest` = biçim; vade ayrıntının dueDate'i
            const payment = { cash: p0.cash || [], cheques: p0.cheques || [], endorse: p0.endorse || [], rest: p0.mode || "open", dueDate: g.dueDate || "", installments: p0.installments ?? null };
            rd = await api("POST", `/api/workspace/invoices/${fid}/edit`, { scenario: g.scenario, accountId: g.accountId, issueDate: g.issueDate, lines, payment, force: false });
          }
          durum(a, rd);
          nedenYaz(a, rd); // SE2: BM-252-YA-1 / -2 (d69 b12e, d73 e2e)
          ham[`duzenle:${a.id}`] = { http: rd.status, yanit: rd.status === 200 ? undefined : rd.data };
          // bakım 27 (§39 Y27-3 — yalnız okuma eşlemesi, kural DEĞİL): reddedilen Düzenle'den sonra da taksitli faturanın kendi kartı okunur ('kart DEĞİŞMEZ'in denetimi; kimlik Düzenle'den önceki ayrıntının planId'si)
          if (rd.status !== 200 && g.planId) (ids.faturaKart ||= {})[a.fatura] = g.planId;
          if (rd.status === 200) {
            ids.faturaTutar[a.fatura] = Math.round((ids.faturaTutar[a.fatura] * a.adet) / (ids.faturaAdet[a.fatura] || 1));
            ids.faturaAdet[a.fatura] = a.adet;
            // bakım 25 (yoklama 2): taksitli faturanın kendi kartı Düzenle'den sonra ayrıntının `planId`'sinden yeniden okunur (program yeni kart kimliği verebiliyor); kontrol `kart:fatura:<F>:*` yazar
            const pid2 = (await api("GET", `/api/workspace/invoices/${fid}`)).data?.planId;
            if (pid2) (ids.faturaKart ||= {})[a.fatura] = pid2;
          }
          break;
        }
        case "kontrol": {
          const k = a.id;
          const hesaplar = (await api("GET", "/api/workspace/accounts?status=all&limit=500")).data?.accounts || [];
          for (const [no, anahtar] of Object.entries(ids.anahtar)) {
            const ac = hesaplar.find(h => h.caseKey === anahtar && !Object.values(ids.cari).includes(h.id));
            if (ac) ids.cari[`@${no}`] = ac.id;
          }
          const girisler = {}; // /3: cari takma adı → hareketler (entries)
          const adlar = {}; // 2.4.6 KS10: cari takma adı → programdaki adı (projeksiyon satırının `party`si)
          // 2.4.9 C1: Silinenler'deki cari kimlikleri (kalem `kind: "account"`, `id: "account:<cariId>"` — yoklama 1); okunamazsa "okunamadı" (ders 4)
          const copR = await api("GET", "/api/admin/trash");
          const copListe = Array.isArray(copR.data) ? copR.data : copR.data?.items;
          const copCari = Array.isArray(copListe) ? new Set(copListe.filter(x => x.kind === "account").map(x => x.ref || String(x.id || "").replace(/^account:/, ""))) : null;
          for (const [ad, id] of Object.entries(ids.cari)) {
            if (!id) continue;
            const r = await api("GET", `/api/workspace/accounts/${id}`);
            if (r.status === 200) girisler[ad] = r.data?.entries || [];
            if (r.status === 200) adlar[ad] = r.data?.name ?? r.data?.account?.name ?? null;
            const canli = r.status === 200 && !r.data?.deletedAt;
            // 2.4.9: her cari için listede mi ve Silinenler'de mi (kâhin yalnız silme denenen / pasife alınan / geri yüklenen / Geri Al'da kalan carileri denetler)
            P[`${k}:cari:${ad}:var`] = canli;
            P[`${k}:cari:${ad}:silinenlerde`] = copCari ? copCari.has(id) : "okunamadı";
            if (!canli && (ids.silinen?.has(ad) || ad.startsWith("@")) && (r.status === 404 || r.status === 200)) continue; // silinmiş / kalkmış cari — beklenen kâhinde
            if (r.status !== 200) {
              hatalar.push(`${k} cari ${ad} okunamadı (${r.status})`);
              continue;
            }
            P[`${k}:cari:${ad}:bakiye`] = kurus(r.data.totals?.balance);
            P[`${k}:cari:${ad}:taksitDisi`] = (r.data.entries || []).filter(e => e.kind === "in").reduce((s, e) => s + kurus(e.amount), 0);
            // 2.4.9 C1.2: Sil düğmesi açık mı (kartın `deleteBlock`'u boş) ve pasif mi (`status`) — alan yoksa "okunamadı"
            P[`${k}:cari:${ad}:silinebilir`] = typeof r.data.deleteBlock === "string" ? r.data.deleteBlock === "" : "okunamadı";
            P[`${k}:cari:${ad}:pasif`] = r.data.status === "passive" ? true : r.data.status === "active" ? false : `durum:${r.data.status}`;
            ham[`${k}:cari:${ad}:deleteBlock`] = r.data.deleteBlock; // ders 38: nedenin metni
            // 2.5.0 C13.5 (KARARLAR.md §13): B1 gecikmiş tutarı — alan adı Ç5-B'nin ortak yardımcısında verilir (GECIKMIS_ALAN); verilene kadar "okunamadı" (ders 4)
            if (a.gecikmis) P[`${k}:cari:${ad}:gecikmis`] = GECIKMIS_ALAN ? kurus(GECIKMIS_ALAN(r.data)) : "okunamadı";
          }
          for (const [ad, id] of Object.entries(ids.fatura)) {
            if (!id) continue;
            const r = await api("GET", `/api/workspace/invoices/${id}`);
            if (ids.faturaSilinen?.has(ad)) {
              // 2.4.9 dil eki: silinen / geri yüklenen taslak fatura listede mi
              P[`${k}:fatura:${ad}:var`] = r.status === 200 && !r.data?.deletedAt;
              if (r.status !== 200) continue;
            }
            if (r.status !== 200) {
              hatalar.push(`${k} fatura ${ad} okunamadı (${r.status})`);
              continue;
            }
            // bakım 23 (KARARLAR.md §35 — S229 / S230 = A; API sözleşmesi girdi §2): `fatura:acik` faturanın KENDİ açığıdır (kapama kuralıyla) — `ownOpen`; eski program sürümlerinde
            // alan yoktur, orada `open` kendi açıktır. GÖSTERİLEN açık (`open`; Mevcut Borç kartının aldığı kısım düşülmüş), kartların aldığı kısım (`inPlan`) ve 'Taksitte' durumu
            // (ödeme durumu `payState` = "installment" — yoklama 21.11: belge durumu `status` ayrı alandır) ayrı anahtarlar. `inPlan` yoksa: `ownOpen` de yoksa `open` kendi açıktır → kartın aldığı kısım 0
            // (sözleşme: gösterilen = kendi − kartın aldığı); `ownOpen` varken `inPlan` yoksa "alan yok". Öbür alan yoksa "alan yok" (okunamayan boş değildir — ders 4).
            const sahip = (o, x) => Boolean(o) && typeof o === "object" && x in o;
            const kendi = sahip(r.data, "ownOpen") ? r.data.ownOpen : r.data.open;
            P[`${k}:fatura:${ad}:acik`] = kurus(kendi);
            P[`${k}:fatura:${ad}:gosterilen`] = sahip(r.data, "open") ? kurus(r.data.open) : "alan yok";
            P[`${k}:fatura:${ad}:kartta`] = sahip(r.data, "inPlan") ? kurus(r.data.inPlan) : !sahip(r.data, "ownOpen") && sahip(r.data, "open") ? 0 : "alan yok";
            P[`${k}:fatura:${ad}:taksitte`] = sahip(r.data, "payState") ? r.data.payState === "installment" : "alan yok";
            ham[`${k}:fatura:${ad}`] = { open: r.data.open, ownOpen: r.data.ownOpen, inPlan: r.data.inPlan, status: r.data.status, payState: r.data.payState, ownPayState: r.data.ownPayState }; // ders 38: ham alanlar (bakım 24: ownPayState — girdi §2, denetlenmez)
            if (r.data.status === "cancelled") P[`${k}:fatura:${ad}:durum`] = "iptal";
          }
          {
            // bakım 23 (S230 = A): Faturalar LİSTESİ'ndeki gösterilen açık ve durum — fatura kartıyla aynı olmalı (`liste:gosterilen` / `liste:taksitte`; satır bulunamazsa "satır yok")
            const lr = await api("GET", "/api/workspace/invoices?limit=500");
            const liste = Array.isArray(lr.data) ? lr.data : lr.data?.invoices || lr.data?.items || null;
            ham[`${k}:faturaListesi`] = { status: lr.status, anahtarlar: lr.data && typeof lr.data === "object" ? Object.keys(lr.data).slice(0, 20) : null, ilk: Array.isArray(liste) ? liste[0] ?? null : null };
            for (const [ad, id] of Object.entries(ids.fatura)) {
              if (!id || P[`${k}:fatura:${ad}:gosterilen`] === undefined) continue;
              const s = Array.isArray(liste) ? liste.find(x => x.id === id) : undefined;
              P[`${k}:fatura:${ad}:liste:gosterilen`] = !Array.isArray(liste) ? "okunamadı" : !s ? "satır yok" : "open" in s ? kurus(s.open) : "alan yok";
              P[`${k}:fatura:${ad}:liste:taksitte`] = !Array.isArray(liste) ? "okunamadı" : !s ? "satır yok" : "payState" in s ? s.payState === "installment" : "alan yok";
            }
          }
          const planlar = (await api("GET", "/api/workspace/plans")).data?.plans || [];
          for (const [no, anahtar] of Object.entries(ids.anahtar)) {
            const pl = planlar.find(x => x.caseKey === anahtar);
            P[`${k}:kart:${no}:var`] = Boolean(pl);
            if (!pl) continue;
            const d = (await api("GET", `/api/workspace/plans/${pl.id}`)).data;
            Object.assign(P, { [`${k}:kart:${no}:toplam`]: kurus(d?.totals?.total), [`${k}:kart:${no}:odenen`]: kurus(d?.totals?.paid), [`${k}:kart:${no}:kalan`]: kurus(d?.totals?.remaining), [`${k}:kart:${no}:mevcutBorc`]: Boolean(d?.coversBalance) });
            (d?.items || []).forEach((it, i) => (P[`${k}:kart:${no}:taksit${i + 1}:odenen`] = kurus(it.paid)));
          }
          for (const [ad, kt] of Object.entries(ids.kart)) {
            // 2.4.6 kart_ac kartları (kayıt anahtarı yok — kimlikle)
            // 2.4.9: silinen kart (kart_sil) 404 döner — yalnız 200 yanıtı kart sayılır (hata gövdesi kart değildir)
            const kr = kt.id ? await api("GET", `/api/workspace/plans/${kt.id}`) : null;
            const d = kr && kr.status === 200 ? kr.data : null;
            P[`${k}:kart:${ad}:var`] = Boolean(d && !d.deletedAt);
            if (!d) continue;
            Object.assign(P, { [`${k}:kart:${ad}:toplam`]: kurus(d?.totals?.total), [`${k}:kart:${ad}:odenen`]: kurus(d?.totals?.paid), [`${k}:kart:${ad}:kalan`]: kurus(d?.totals?.remaining), [`${k}:kart:${ad}:mevcutBorc`]: Boolean(d?.coversBalance) });
            (d?.items || []).forEach((it, i) => (P[`${k}:kart:${ad}:taksit${i + 1}:odenen`] = kurus(it.paid)));
            // 2.5.8 bakım 54 (§66): taksitlere bölünmemiş kısmın ödeneni = Tahsil Edilen − taksitlerin Ödenen toplamı
            P[`${k}:kart:${ad}:bolunmemis:odenen`] = kurus(d?.totals?.paid) - (d?.items || []).reduce((q, it) => q + kurus(it.paid), 0);
            // bakım 24 (§36 Y24-1; girdi §2 "kart kapalıyken (`status` 'closed') de `remaining` kartın güncel kalanı"): Kartı Kapat / Yeniden Aç görmüş kartın durumu
            if (ids.kapatilan?.has(ad)) P[`${k}:kart:${ad}:kapali`] = d.status === "closed" ? true : d.status === "active" ? false : `durum:${d.status}`;
            ham[`${k}:kart:${ad}`] = { status: d.status, closedAt: d.closedAt, total: d.totals?.total, remaining: d.totals?.remaining, items: (d.items || []).map(it => [it.dueDate, it.planDueDate, it.amount, it.paid]) }; // ders 38
          }
          // KC-40 birleşimi (yalnız okuma eşlemesi, kural DEĞİL): kâhin bakım 40'tan beri taksitli faturanın KENDİ kartını (`kart:fatura:<F>:*`) Kartı Kapat /
          // Düzenle görmemiş faturalarda da yazar → o faturaların kartı her kontrolde ayrıntının GÜNCEL `planId`'sinden okunur (yoklama 4 ile aynı yol). Kimlik
          // saklanmaz: iade, iade iptali ve kilit değişimi kartı yeniden kurabilir. Kâhinin yazmadığı anahtar karşılaştırılmaz (karsilastir yalnız kâhin anahtarlarını gezer).
          const faturaKartlari = { ...(ids.faturaKart || {}) };
          for (const [fad, fid] of Object.entries(ids.fatura)) {
            if (faturaKartlari[fad] || !fid) continue;
            const fr = await api("GET", `/api/workspace/invoices/${fid}`);
            // İptal edilmiş faturanın kartı silinir, ayrıntı eski planId'yi taşır (2.5.1'de de aynı — d50 FI4, 11.12.2026) → okunmaz; kâhin o kartı yazmaz.
            if (fr.status === 200 && fr.data?.planId && fr.data.status !== "cancelled") faturaKartlari[fad] = fr.data.planId;
          }
          for (const [fad, pid] of Object.entries(faturaKartlari)) {
            // bakım 24 (§36 Y24-1 / Y24-4): taksitli faturanın KENDİ kartı (Kartı Kapat / Yeniden Aç görmüş) — kapalı mı, tutarı, Kalan
            const pr = await api("GET", `/api/workspace/plans/${pid}`);
            if (pr.status !== 200) { hatalar.push(`${k} fatura ${fad} kartı okunamadı (${pr.status})`); continue; }
            P[`${k}:kart:fatura:${fad}:kapali`] = pr.data.status === "closed" ? true : pr.data.status === "active" ? false : `durum:${pr.data.status}`;
            P[`${k}:kart:fatura:${fad}:toplam`] = kurus(pr.data.totals?.total);
            P[`${k}:kart:fatura:${fad}:kalan`] = kurus(pr.data.totals?.remaining);
            ham[`${k}:kart:fatura:${fad}`] = { status: pr.data.status, total: pr.data.totals?.total, remaining: pr.data.totals?.remaining, items: (pr.data.items || []).map(it => [it.dueDate, it.planDueDate, it.amount, it.paid]) };
          }
          if (senaryo.adimlar.some(x => "taksitli" in x)) {
            // 2.5.8 bakım 54 (§66 Y54-9): carinin açık kartlarının (faturanın kendi kartı dahil) Kalan toplamı — listeden, Kalan her kartın kendi ayrıntısından
            const toplamlar = {};
            for (const x of (await api("GET", "/api/workspace/plans?status=all")).data?.plans || []) {
              if (x.status !== "active" || !x.accountId) continue;
              toplamlar[x.accountId] = (toplamlar[x.accountId] || 0) + kurus((await api("GET", `/api/workspace/plans/${x.id}`)).data?.totals?.remaining);
            }
            for (const [ad, id] of Object.entries(ids.cari)) P[`${k}:cari:${ad}:kartKalanToplam`] = toplamlar[id] || 0;
          }
          P[`${k}:kasa`] = kurus((await api("GET", "/api/workspace/cash")).data?.totals?.balance);
          const led = await api("GET", "/api/workspace/ledger");
          if (led.status === 200) {
            // Mizan okundu: bakiyesi sıfır olan hesap programın listesinde yer almayabilir → 0 (okunamadı değil).
            for (const kod of ["100", "101", "120", "121", "320", "500", "519", "600", "610", "770"]) P[`${k}:mizan:${kod}`] = 0; // 2.5.0 Ç5-A: 500 / 519 de (sıfır bakiye okundu)
            for (const h of led.data.trial.accounts) if (Math.round(h.balance * 100)) P[`${k}:mizan:${h.code}`] = Math.round(h.balance * 100);
            ids.mizan[k] = Object.fromEntries(led.data.trial.accounts.map(h => [h.code, Math.round(h.balance * 100)]).filter(([, v]) => v).sort());
            // /3: "Yevmiye DEĞİŞMEZ" — mizan önceki kontroldekiyle aynı mı (vade alanı değişikliğinden sonra)
            if (a.mizanKarsilastir) P[`${k}:mizanEsit`] = ids.mizan[a.mizanKarsilastir] ? JSON.stringify(ids.mizan[k]) === JSON.stringify(ids.mizan[a.mizanKarsilastir]) : "okunamadı";
          } else hatalar.push(`${k} mizan okunamadı (${led.status})`);
          {
            // /2 B4 (MM6): yıl başından bugüne Nakit Akışı Kasa giriş/çıkışı ve Kasa raporu (yalnız nakit)
            const aralik = `from=${senaryo.bugun.slice(0, 4)}-01-01&to=${senaryo.bugun}`;
            const na = await api("GET", `/api/workspace/reports/nakit-akis?${aralik}`);
            const tot = na.data?.report?.totals;
            // 2.4.5 madde 5 (öneri): Kasa sütunları Tablodaki Nakit Akışı'nda kalmayabilir — alan yok / null → "yok"
            const kasaAlani = v => (v === null || v === undefined ? "yok" : kurus(v));
            if (tot) Object.assign(P, { [`${k}:nakit:kasaGiris`]: kasaAlani(tot.cashIn), [`${k}:nakit:kasaCikis`]: kasaAlani(tot.cashOut) });
            else ham[`${k}:nakit`] = { status: na.status, data: na.data };
            // KS4: Tablodaki Nakit Akışı'nda Kasa sütunu var mı (yönetici gözüyle)
            P[`${k}:nakit:kasaSutunu`] = tot ? (kasaAlani(tot.cashIn) === "yok" && kasaAlani(tot.cashOut) === "yok" ? "yok" : "var") : "okunamadı";
            const kr = await api("GET", `/api/workspace/cash?${aralik}&method=cash`);
            // 2.5.1 cari sürücü eşlemesi (d71 — yıl dönümünü geçen ilk elle senaryo): süzgeçli Kasa raporunun dönem giriş / çıkışı yanıtın `period` alanında (Kasa ekranı
            // "Tahsilat · <dönem>" göstergesi data.period.in); `totals` BÜTÜN hareketlerin toplamıdır (süzgeçsiz) — önceki okuma tek yıllık senaryolarda aynı sayıyı veriyordu.
            if (kr.data?.period) Object.assign(P, { [`${k}:kasaRapor:giris`]: kurus(kr.data.period.in), [`${k}:kasaRapor:cikis`]: kurus(kr.data.period.out) });
            else hatalar.push(`${k} Kasa raporu okunamadı (${kr.status})`);
            // /2 B4b (K4): dört rapor aynı satır borcu (geniş dönem); Tahsilat Takvimi /dues (pencere), Vade Takip toplamı, Nakit Akışı Beklenen
            const genis = "from=2000-01-01&to=2099-12-31";
            // Tablodaki Kişiler geniş dönem: K4 toplamı + B3 dosya no başına borç (kâhin satır borcunu tarihe bakmadan hesaplar; tarih sütunu
            // satırı yıl başı–bugün süzgecinin dışına düşürebilir — b3b'de Ödeme Sözü bugünden sonra)
            const kisR = (await api("GET", `/api/workspace/reports/cari-ekstre?${genis}`)).data?.report;
            ids.genisRapor = kisR;
            const kis = kisR?.totals;
            const takvimR = (await api("GET", "/api/workspace/dues")).data;
            const takvim = takvimR?.items;
            if (Array.isArray(takvim)) ham[`${k}:takvim`] = takvim.map(x => Object.fromEntries(Object.entries(x).filter(([, v]) => v === null || typeof v !== "object"))); // K2/K4 kanıtı (ders 38)
            // Y1 (23.10.2026): "önce cari açın" Açılış Bakiyesi takvim kaleminin Kalan Borç'undan dolar (ORTAM: kalem `debt`) — kayıt başına; kalemi olmayan kayıt 0
            if (Array.isArray(takvim)) {
              for (const [no, anahtar] of Object.entries(ids.anahtar)) {
                const its = takvim.filter(x => (x.caseKey ?? x.key) === anahtar); // kara kutu: kalemin kayıt anahtarı `caseKey` (yoklama 23.10.2026, aday 18)
                // TAKVİM KALEMİ (23.10.2026): kaydın vade kalemi tutarı (kalem yoksa 0; birden çok kalemde liste)
                { const ts = its.map(x => kurus(x.amount) ?? 0); P[`${k}:kalem:${no}`] = ts.length === 0 ? 0 : ts.length === 1 ? ts[0] : ts; }
                P[`${k}:kalemVar:${no}`] = its.length > 0; // Z2 (23.10.2026): Kalan 0 / eksi satırın kalemi Takvim'de görünmez
                P[`${k}:kalemSoz:${no}`] = its.length === 1 ? its[0].promise === true : its.length ? its.map(x => x.promise === true) : false; // ÖDEME SÖZÜ: kalem söz kalemi mi
                if (its.some(x => !("debt" in x))) {
                  P[`${k}:acilis:${no}`] = "OKUNAMADI";
                  // yalnız Açılış Bakiyesi'nin denetlendiği (raporlar: true) kontrolde okuma hatası; taksit kalemlerinde alan yok (b1 senaryoları) — denetlenmez
                  if (a.raporlar && !ids.debtYok) hatalar.push(`${k} ${no}: takvim kaleminde Kalan Borç (debt) alanı yok — Açılış Bakiyesi okunamadı`);
                  if (a.raporlar) ids.debtYok = true;
                  continue;
                }
                // debt null: kalemde Kalan Borç yok → form Açılış Bakiyesi'ni boş getirir (ORTAM varsayımı; formun tutara düşüp düşmediği kara kutudan bilinmiyor) → "boş"
                const vs = its.map(x => (x.debt === null || x.debt === undefined || x.debt === "" ? "boş" : kurus(x.debt)));
                P[`${k}:acilis:${no}`] = vs.length === 0 ? 0 : vs.length === 1 ? vs[0] : vs;
              }
            }
            P[`${k}:takvim:cokSekmeNotu`] = cokSekmeNotu(JSON.stringify(takvimR ?? null)); // /2 B3 K2 (04:09): not Tahsilat Takvimi'nde de
            const vade = (await api("GET", `/api/workspace/reports/vade-takip?${genis}`)).data?.report?.totals;
            const akis = (await api("GET", `/api/workspace/reports/nakit-akis?${genis}`)).data?.report?.totals;
            Object.assign(P, {
              [`${k}:k4:kisiler`]: kis ? kurus(kis.debit) : "okunamadı",
              [`${k}:k4:takvim`]: Array.isArray(takvim) ? takvim.reduce((t, x) => t + (kurus(x.amount) || 0), 0) : "okunamadı",
              [`${k}:k4:vade`]: vade ? kurus(vade.amount) : "okunamadı",
              [`${k}:k4:akis`]: akis ? kurus(akis.expected) : "okunamadı",
            });
            // /2 B5b (K5): Kasa'yı görme yetkisi olmayan kullanıcının Nakit Akışı'nda Kasa giriş/çıkışı gizli + not
            for (const [ad, kc] of Object.entries(ids.kullanici || {})) {
              const yr = await kc.get(`/api/workspace/reports/nakit-akis?${aralik}`);
              const yd = unwrap(yr);
              const yt = yd?.report?.totals;
              P[`${k}:yetkisiz:${ad}:kasa`] = yr.status !== 200 ? `erisim-${yr.status}` : yt && (yt.cashIn === null || yt.cashIn === undefined) && (yt.cashOut === null || yt.cashOut === undefined) ? "gizli" : "gorunur";
              const metinler = [];
              const tara = o => (typeof o === "string" ? metinler.push(o) : o && typeof o === "object" ? Object.values(o).forEach(tara) : null);
              tara(yd);
              P[`${k}:yetkisiz:${ad}:not`] = metinler.some(m => /kasa/i.test(m) && /(yetki|göreme|görüntüle|gizli)/i.test(m));
              P[`${k}:yetkisiz:${ad}:kasaNotu`] = P[`${k}:yetkisiz:${ad}:not`]; // KS4 (2.4.5): not kalkar
              // Kurulum denetimi (ders 38): yetki gerçekten kalktı mı — Kasa sayfası bu kullanıcıya açılıyorsa K5 denetimi geçersizdir (okuma hatası).
              // /3: yalnız Kasa yetkisi kaldırılan kullanıcıda (cari görüntüleme yetkisi kaldırılanın Kasa'sı açıktır)
              const ks = (await kc.get("/api/workspace/cash")).status;
              if (ks === 200 && (ids.giris[ad]?.kaldir || ["cash.view"]).includes("cash.view")) hatalar.push(`${k} ${ad}: Kasa yetkisi kaldırılamadı (Kasa sayfası açık) — K5 denetimi geçersiz`);
              ham[`${k}:yetkisiz:${ad}`] = { status: yr.status, kasaSayfasi: ks, totals: yt ?? null, notlar: metinler.filter(m => /kasa/i.test(m)).slice(0, 5) };
            }
          }
          await kontrolV3(k, a, girisler, adlar);
          if (a.acikToplam) {
            // 2.4.6 KS8.1 değişmezi: programın açık kalemlerinin işaretli toplamı (fatura `open`: satış +, alış / iade −; elle kaydın `remaining`: Borç / borç yönlü Açılış +,
            // Alacak / alacak yönlü Açılış −) ve bakiyeye eşitliği
            for (const [ad] of Object.entries(ids.cari)) {
              if (ad.startsWith("@") || P[`${k}:cari:${ad}:bakiye`] === undefined) continue;
              let t = 0, okunamadi = false;
              for (const [f, c] of Object.entries(ids.faturaCari)) {
                if (c !== ad) continue;
                const v = P[`${k}:fatura:${f}:acik`];
                if (v === undefined || v === null) { okunamadi = true; continue; }
                t += ids.faturaTur[f] === "satis" ? v : -v;
              }
              for (const [hn, h] of Object.entries(ids.hareket)) {
                if (h.cari !== ad) continue;
                const st = senaryo.adimlar.find(x => x.id === hn);
                const yon = hn.startsWith("acilis:") ? (senaryo.adimlar.find(x => x.islem === "cari_ac" && x.ad === ad)?.acilisYon === "alacak" ? -1 : 1) : st?.islem === "borc" ? 1 : st?.islem === "alacak" ? -1 : 0;
                if (!yon) continue;
                const v = P[`${k}:hareket:${hn}:kalan`];
                if (v === "alan yok" || v === "boş") { okunamadi = true; continue; }
                if (typeof v === "number") t += yon * v;
              }
              P[`${k}:cari:${ad}:acikToplam`] = okunamadi ? "okunamadı" : t;
              P[`${k}:cari:${ad}:acikEsitBakiye`] = okunamadi ? "okunamadı" : t === P[`${k}:cari:${ad}:bakiye`];
            }
          }
          if (Object.keys(ids.anahtar).length) {
            const rp = await api("GET", `/api/workspace/reports/cari-ekstre?from=${senaryo.bugun.slice(0, 4)}-01-01&to=${senaryo.bugun}`);
            const rep = rp.data?.report;
            if (!rep) hatalar.push(`${k} Tablodaki Kişiler okunamadı (${rp.status})`);
            else {
              ham[`${k}:raporGenis`] = (ids.genisRapor?.groups || []).map(g => ({ cari: g.cari, debit: g.debit, credit: g.credit, keys: [...new Set(g.lines.map(l => l.key))] }));
              ham[`${k}:rapor`] = rep.groups.map(g => ({ cari: g.cari, debit: g.debit, credit: g.credit, lines: g.lines.map(l => ({ kind: l.kind, d: l.description, borc: l.borc, alacak: l.alacak, key: l.key })) }));
              for (const [no, anahtar] of Object.entries(ids.anahtar)) {
                const g = rep.groups.find(gr => gr.lines.some(l => l.key === anahtar));
                // Rapor okundu; kişinin satırı yoksa tahsilatı raporda 0'dır (okunamadı değil).
                P[`${k}:rapor:${no}:alacak`] = g ? kurus(g.credit) : 0;
                const gg = ids.genisRapor?.groups?.find(gr => gr.lines.some(l => l.key === anahtar));
                P[`${k}:rapor:${no}:borc`] = ids.genisRapor ? (gg ? kurus(gg.debit) : 0) : "okunamadı"; // /2 B3 (geniş dönem)
                if (ids.cozulemedi?.has(no)) {
                  // çözülemeyen anahtar: denetimler OKUNAMADI (fark değil, okuma hatası — ders 4)
                  for (const alan of ["borc", "alacak", "grup", "etiketKimlik", "ad", "gorunurVeyaNot"]) P[`${k}:rapor:${no}:${alan}`] = "OKUNAMADI";
                  hatalar.push(`${k} ${no}: kayıt anahtarı çözülemedi (aynı ad + aynı tutarlı ayırt edilemeyen satırlar) — rapor denetimleri okunamadı`);
                  continue;
                }
                // C3 (23.10.2026): kişi gruplaması — dosya no'nun borçlu satırının bulunduğu rapor satır(lar)ındaki borçlu dosya no'lar; birden çok satırdaysa liste listesi
                if (ids.genisRapor) {
                  // anahtar → kayıt no: İLK kayıt kazanır (Devamı olarak ekle'de içeriği aynı satır mevcut kaydın kendisidir; aynı anahtarı taşır — NETLEŞTİRME (1))
                  const keyNo = new Map();
                  for (const [n, a2] of Object.entries(ids.anahtar)) if (!keyNo.has(a2)) keyNo.set(a2, n);
                  const gruplar = ids.genisRapor.groups.filter(gr => gr.lines.some(l => l.key === anahtar && kurus(l.borc) > 0))
                    .map(gr => [...new Set(gr.lines.filter(l => kurus(l.borc) > 0).map(l => keyNo.get(l.key) ?? `?${l.key}`))].sort());
                  P[`${k}:rapor:${no}:grup`] = gruplar.length === 1 ? gruplar[0] : gruplar;
                  const etiket = String(gruplar.length ? ids.genisRapor.groups.find(gr => gr.lines.some(l => l.key === anahtar && kurus(l.borc) > 0))?.cari ?? "" : "");
                  P[`${k}:rapor:${no}:etiketKimlik`] = (/\d{10,11}/.exec(etiket) || [""])[0];
                  // karar A: borç sütunu belirlenemeyen kişi notsuz kaybolmaz — satırı raporda var mı, yoksa raporda sekme adını ya da "borç/tutar … sütun" diyen not
                  const gorunur = ids.genisRapor.groups.some(gr => gr.lines.some(l => l.key === anahtar));
                  const metinler = [];
                  const tara = o => (typeof o === "string" ? metinler.push(o) : o && typeof o === "object" ? Object.values(o).forEach(tara) : null);
                  tara(rp.data);
                  tara(ids.genisRapor);
                  const sekmeler = [...(ids.sekmeAd?.[no] || [])];
                  // not: sekme adını geçen VE borç/tutar/sütun/gösterilmedi diyen metin ya da "borç/tutar … sütun" kalıbı (yalnız sekme adı — ör. süzgeç seçenekleri — not değil)
                  // Kâhin düzeltmesi (23.10.2026, ders 38): genel "borç … sütun" kalıbı yalnız HİÇBİR sekmenin adını geçmeyen metinde not sayılır — başka sekmenin notu bu satırın
                  // notu değildir (b3n "Takip" kişileri "Masraflı" sekmesinin notuyla yanlışlıkla geçiyordu)
                  const tumSekmeler = [...new Set(Object.values(ids.sekmeAd || {}).flatMap(x => [...x]))];
                  const not = metinler.some(m => sekmeler.some(sa => m.includes(sa) && /(borç|tutar|sütun|gösteril|görün)/i.test(m))
                    || (!tumSekmeler.some(sa => m.includes(sa)) && /(borç|tutar)[^.]{0,40}sütun|sütun[^.]{0,40}(borç|tutar)/i.test(m)));
                  P[`${k}:rapor:${no}:gorunurVeyaNot`] = gorunur || not;
                  // A1 + tek tutar sütunu (23.10.2026): borcu belli satırın sekmesi için "borç sütunu belirlenemedi" türü not YOK (sekme adını geçen + sütun/belirleme sözcüğü)
                  const notMetin = metinler.filter(m => sekmeler.some(sa => m.includes(sa)) && /(borç sütun|tutar sütun|belirlenemed|belirlenemey|gösterilmed)/i.test(m));
                  P[`${k}:rapor:${no}:notYok`] = notMetin.length === 0;
                  if (notMetin.length) ham[`${k}:not:${no}`] = notMetin.slice(0, 5);
                  if (!gorunur) ham[`${k}:kayip:${no}`] = { not, notlar: metinler.filter(m => /sütun|sekme/i.test(m)).slice(0, 5) };
                }
                if (g) P[`${k}:rapor:${no}:ad`] = g.cari;
              }
              const top = (arr, f) => arr.reduce((s, x) => s + (kurus(f(x)) || 0), 0);
              // /2 B3 K2 (04:09): "N dosya no birden çok sekmede; ayrı sayıldı" notu — rapor yanıtının herhangi bir metninde (alan adı bilinmiyor)
              P[`${k}:rapor:cokSekmeNotu`] = cokSekmeNotu(JSON.stringify(rp.data) + JSON.stringify(ids.genisRapor ?? null));
              P[`${k}:rapor:tutarli`] = kurus(rep.totals.credit) === top(rep.groups, g => g.credit) && kurus(rep.totals.debit) === top(rep.groups, g => g.debit) && rep.groups.every(g => kurus(g.credit) === top(g.lines, l => l.alacak) && kurus(g.debit) === top(g.lines, l => l.borc));
            }
          }
          break;
        }
        default:
          throw new Error(`koşucu işlemi bilmiyor: ${a.islem}`);
      }
    }
  } finally {
    await server.app.close();
    rmSync(veri, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }
  return { program: P, hatalar, gunluk, ham, sorular };
}

const model = (dosya, mut = 0, kural = KURAL) => JSON.parse(execFileSync(PYTHON, ["-I", path.join(HERE, "model.py"), dosya, "--mutasyon", String(mut), ...(kural === "2.4.4" ? ["--legacy"] : ["--kural", kural])], { encoding: "utf8" }));
const esit = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// 2.4.6 sınıflama yardımcıları: denetim anahtarının carisi (fatura / hareket / cari takma adından; genel anahtarlarda null) ve faturasız Alış İadesi olan cariler
function anahtarCarisi(senaryo, anahtar) {
  const p = anahtar.split(":");
  const adim = id => senaryo.adimlar.find(x => x.id === id);
  const fatura = ad => { const f = senaryo.adimlar.find(x => (x.islem === "fatura" || x.islem === "iade") && x.ad === ad); return f ? (f.cari ?? fatura(f.fatura)) : null; };
  const hareket = ad => (ad.startsWith("acilis:") ? ad.slice(7) : adim(ad)?.cari ?? null);
  if (p[1] === "cari" || (p[1] === "projeksiyon" && p[2] === "cariToplam")) return p[p[1] === "cari" ? 2 : 3];
  if (p[1] === "fatura") return fatura(p[2]);
  if (["takvim", "vadeTakip", "projeksiyon"].includes(p[1]) && p[2] === "fatura") return fatura(p[3]);
  if (p[1] === "hareket") return hareket(p.slice(2, -1).join(":"));
  if (["takvim", "vadeTakip", "projeksiyon"].includes(p[1]) && p[2] === "hareket") return hareket(p.slice(3).join(":"));
  return null;
}
const ks9Cariler = senaryo => new Set(senaryo.adimlar.filter(x => x.islem === "alis_iade").map(x => x.cari));
// /2 B3 K2 ([KULLANICI] 23.10.2026 04:09 UTC): "N dosya no birden çok sekmede; ayrı sayıldı" → N. Not yoksa 0; 03:12 metni ("bir kez sayıldı") ya da sonu
// okunamayan not "bir-kez:N" / "metin:N" olarak yazılır (beklenenle tutmaz — fark; ders 38: hangi metin göründüğü raporda okunur).
function cokSekmeNotu(metin) {
  const m = /(\d+)\s*dosya no birden çok sekmede[^"\d]{0,20}?(ayrı|bir kez)\s*sayıldı/i.exec(metin);
  if (m) return /ayrı/i.test(m[2]) ? Number(m[1]) : `bir-kez:${m[1]}`;
  const e = /(\d+)\s*dosya no birden çok sekmede/i.exec(metin);
  return e ? `metin:${e[1]}` : 0;
}
function karsilastir(beklenen, program) {
  const farklar = [];
  let toplam = 0;
  for (const [anahtar, d] of Object.entries(beklenen.denetimler)) {
    toplam += 1;
    const p = program[anahtar];
    if (p === "OKUNAMADI") continue; // okuma hatası olarak sayıldı (hatalar), fark değil
    // /2: ÇATAL beklenen ({ catal: [...] }) — kural birden çok değere izin veriyor (K2 hangi sekme; not sayımı)
    const tutar = d.b && typeof d.b === "object" && Array.isArray(d.b.catal) ? d.b.catal.some(x => esit(p, x)) : esit(p, d.b);
    if (!tutar) farklar.push({ anahtar, beklenen: d.b, program: p === undefined ? "okunamadı" : p, etiket: d.e, kural: d.k, sinif: BIRINCIL.has(d.e) ? "BULGU" : "İNCELE" });
  }
  // Kâhinin bildiği kontrol noktalarında programda beklenmeyen bir mizan hesabı varsa (sıfırdan farklı) o da farktır.
  const kontroller = new Set(Object.keys(beklenen.denetimler).filter(k => k.includes(":mizan:")).map(k => k.split(":")[0]));
  for (const [anahtar, v] of Object.entries(program)) {
    const [k, tur] = anahtar.split(":");
    if (tur === "mizan" && v !== 0 && kontroller.has(k) && !(anahtar in beklenen.denetimler)) {
      toplam += 1;
      farklar.push({ anahtar, beklenen: 0, program: v, etiket: "PLAN", kural: "B2.6 kâhinin yazmadığı hesap", sinif: "BULGU" });
    }
  }
  return { toplam, farklar };
}

// ───────── BİLİNEN SINIR listesi (ana oturum 23.10.2026): ürün sahibinin ERTELEDİĞİ, kâhin beklentisi DOĞRU kalan farklar (BILINEN.json). Her kayıt TAM ad (senaryo +
// denetim anahtarı; joker / önek / kalıp YOK), karar kaynağı, kâhinin beklediği ve programın BİLİNEN değeri. Listedeki fark "BİLİNEN" diye ayrı yazılır, başarısız sayılmaz;
// program değeri (ya da kâhin beklentisi) listedekinden farklıysa BAŞARISIZ ("BİLİNEN DEĞİŞTİ"); listede olup farkı kalmayan kayıt BAŞARISIZ ("BİLİNEN KAPANDI — listeden çıkar");
// liste dışı her fark BAŞARISIZ. Liste mutantları (aşağıda) eşleştiricinin bir farkı yutmadığını sınar.
const BILINEN_YOLU = process.env.KAHIN_BILINEN || path.join(HERE, "BILINEN.json"); // KAHIN_BILINEN: yalnız mekanizmanın kendi denemesi için başka liste
function bilinenYukle() {
  const ham = JSON.parse(readFileSync(BILINEN_YOLU, "utf8"));
  const kayitlar = ham.kayitlar || [];
  const hatalar = [];
  const gorulen = new Set();
  const elleAdlar = new Set(readdirSync(path.join(HERE, "senaryolar")).filter(f => f.endsWith(".json")).map(f => f.replace(/\.json$/, "")));
  for (const [i, e] of kayitlar.entries()) {
    for (const alan of ["senaryo", "anahtar", "kaynak", "beklenen", "program"]) if (!(alan in e)) hatalar.push(`BILINEN.json kayıt ${i}: "${alan}" alanı yok`);
    if (/[*?\[\]]/.test(`${e.senaryo}${e.anahtar}`)) hatalar.push(`BILINEN.json kayıt ${i}: joker / kalıp karakteri yasak (tam ad gerekir): ${e.senaryo} ${e.anahtar}`);
    if (!elleAdlar.has(e.senaryo) && !String(e.senaryo).startsWith("rastgele-")) hatalar.push(`BILINEN.json kayıt ${i}: senaryo yok (bayat kayıt): ${e.senaryo}`);
    const ad = `${e.senaryo}|${e.anahtar}`;
    if (gorulen.has(ad)) hatalar.push(`BILINEN.json kayıt ${i}: çift kayıt ${ad}`);
    gorulen.add(ad);
  }
  return { kayitlar, hatalar };
}
// mut (yalnız liste mutantları için): 1 senaryo adı yok sayılır · 2 alt dizgi eşleşmesi (joker) · 3 program değeri karşılaştırılmaz · 4 kapanan kayıt denetlenmez ·
// 5 kâhin beklentisi karşılaştırılmaz
function bilinenAyir(senaryoAd, denetimler, farklar, liste, mut = 0) {
  const eslesir = (e, f) => (mut === 1 || e.senaryo === senaryoAd) && (mut === 2 ? f.anahtar.includes(e.anahtar) : e.anahtar === f.anahtar);
  const kalan = [], bilinen = [];
  for (const f of farklar) {
    const e = liste.find(x => eslesir(x, f));
    if (!e) { kalan.push(f); continue; }
    if ((mut === 3 || esit(f.program, e.program)) && (mut === 5 || esit(f.beklenen, e.beklenen))) bilinen.push({ ...f, sinif: "BİLİNEN", kaynak: e.kaynak });
    else kalan.push({ ...f, sinif: "BİLİNEN DEĞİŞTİ", kural: `${f.kural} · BİLİNEN listesinde program ${JSON.stringify(e.program)} / kâhin ${JSON.stringify(e.beklenen)} (${e.kaynak}) — liste ya da ürün yeniden incelenmeli` });
  }
  if (mut !== 4) {
    for (const e of liste.filter(x => (mut === 1 || x.senaryo === senaryoAd))) {
      if (farklar.some(f => eslesir(e, f))) continue;
      kalan.push({ anahtar: e.anahtar, beklenen: e.beklenen, program: e.anahtar in denetimler ? "tuttu" : "denetim yok", etiket: "BİLİNEN", sinif: "BİLİNEN KAPANDI",
        kural: `BİLİNEN KAPANDI — listeden çıkar (${e.kaynak})` });
    }
  }
  return { kalan, bilinen };
}
// Liste mutantlarının dişi: sentetik durumlarda doğru eşleştirici ile her mutant en az bir durumda farklı sonuç vermeli (ders 7).
function bilinenMutantlari() {
  const L = [{ senaryo: "S", anahtar: "k1:kalem:2026/101", kaynak: "deneme", beklenen: 1, program: 2 }, { senaryo: "S", anahtar: "k1:acilis:X", kaynak: "deneme", beklenen: 5, program: 6 }];
  const F = (anahtar, beklenen, program) => ({ anahtar, beklenen, program, etiket: "KULLANICI", kural: "deneme", sinif: "BULGU" });
  const durumlar = [
    ["S", { "k1:kalem:2026/101": {}, "k1:kalem:2026/1012": {}, "k1:acilis:X": {} }, [F("k1:kalem:2026/101", 1, 2), F("k1:kalem:2026/1012", 1, 2), F("k1:acilis:X", 5, 6)]],
    ["T", { "k1:kalem:2026/101": {} }, [F("k1:kalem:2026/101", 1, 2)]],
    ["S", { "k1:kalem:2026/101": {}, "k1:acilis:X": {} }, [F("k1:kalem:2026/101", 1, 3), F("k1:acilis:X", 5, 6)]],
    ["S", { "k1:kalem:2026/101": {}, "k1:acilis:X": {} }, [F("k1:acilis:X", 5, 6)]],
    ["S", { "k1:kalem:2026/101": {}, "k1:acilis:X": {} }, [F("k1:kalem:2026/101", 9, 2), F("k1:acilis:X", 5, 6)]],
  ];
  const imza = mut => JSON.stringify(durumlar.map(([s, d, f]) => { const r = bilinenAyir(s, d, f, L, mut); return [r.bilinen.map(x => x.anahtar), r.kalan.map(x => `${x.anahtar}:${x.sinif}`)]; }));
  const dogru = imza(0);
  const adlar = { 1: "senaryo adı yok sayılır", 2: "alt dizgi (joker) eşleşmesi", 3: "program değeri karşılaştırılmaz", 4: "kapanan kayıt denetlenmez", 5: "kâhin beklentisi karşılaştırılmaz" };
  return Object.entries(adlar).map(([n, ad]) => ({ n, ad, yakalandi: imza(Number(n)) !== dogru }));
}
const BILINEN = bilinenYukle();

// ───────── YAPIM AŞAMASI listesi (S100 = A, KULLANICI KARARI 10.11.2026 17:54 UTC; docs/2.5.0-IS-LISTESI.md D): Ç5 paket paket (K, B, A, C) ana dala giriyor, kâhin
// kullanıcı kararlarının TAMAMINI bekliyor. Bugünkü farklar kararı / bekleyen paketiyle etiketlenip SABİTLENİR (YAPIM-ASAMASI.json); kâhinin beklentisi DEĞİŞMEZ. BİLİNEN'den
// (kullanıcının ERTELEDİĞİ farklar) AYRI dosyadır, aynı katılıkta: TAM ad (senaryo + denetim anahtarı; joker yok), fark = senaryo + anahtar + beklenen + program dördüyle
// TAM eşleşir. Listedeki fark "YAPIM AŞAMASI" diye ayrı sayılır (geçti de başarısız da SAYILMAZ: "N/M denetim geçti" satırında payda ve paydan düşülür); listede OLMAYAN
// fark, değeri (beklenen ya da program) DEĞİŞEN fark ve KAPANDIĞI hâlde listede duran kayıt BAŞARISIZ (liste yalnız küçülür). Okuma hatası da kayıt olabilir
// (anahtar "OKUMA HATASI: <ileti>", beklenen null, program "okunamadı"). Yalnız varsayılan kural setinde (2.5.0) uygulanır; --legacy / --kural <eski> koşuları
// bugünkü gibi (liste okunmaz, çıktıya satır eklenmez). Yayın adayında liste BOŞ olmalı: tools/release.mjs dolu listeyle imzalı paket üretmez (kanit.mjs yapimAsamasiGate).
//   node test/bagimsiz/cari/kos.mjs --yapim-asamasi-yaz [--mutasyonsuz]   # yalnız geliştirici: bugünkü farklardan listeyi yazar (CI çağırmaz)
const YAPIM_UYGULANIR = !LEGACY && KURAL === "2.5.0";
const YAPIM_YAZ = argv.includes("--yapim-asamasi-yaz");
if (YAPIM_YAZ && !(YAPIM_UYGULANIR && VARSAYILAN)) throw new Error("--yapim-asamasi-yaz yalnız varsayılan koşuda (senaryo / tohum / --kural / --legacy verilmeden) çalışır");
const YAPIM_YOLU = process.env.KAHIN_YAPIM_ASAMASI || path.join(HERE, "YAPIM-ASAMASI.json"); // KAHIN_YAPIM_ASAMASI: yalnız mekanizmanın kendi denemesi için başka liste
const YAPIM_PAKETLER = ["Ç5-A", "Ç5-B tur 2", "Ç5-C", "eşleme", "Ç7b", "S255 izleyen tur 4", "Değersiz sınırı tur 2", "Kilit paketi", "Cari kâhini 34", "Mahsup Et sınırı (soru)", "Cari kâhini 35", "K1–K5 birleşik tur", "Gider Ödemesi (GÖ)", "KİLİT TUR 4b-2: S-KLDK-2", "KİLİT TUR 4b-2: S-K3-1", "Cari kâhini 36", "KTA-2 — S-K4B3-2 = B borç sırası (d81)", "KC-38 — d81 kart gösterimi", "Birleşik düzeltme turu — ayrı POS iadesi kaleminin Kalan'ı (BM-KALEM-KALAN)", "Birleşik düzeltme turu — d82 kilitsiz iade belgesi (KTA-2 gerilemesi)", "2.5.3 P1 — iadenin kestiği taksit kaydı (KS41)", "2.5.3 G1 — ayrı POS iadesi kaleminin Kalan'ı (plan 212 (3))", "2.5.3 KB-1f — d78 kâhin beklentisi (S-P1B2-2 kullanıcıda)", "2.5.3 P1d — P1c gerilemesi (KS42-4 = A: kilit kalkınca kart iade kaydına göre küçülür)", "2.5.3 P1d — S-P1C-1 (kilit yeniden ileri alınınca kapsayan kart; kullanıcıda)", "2.5.3 S-P1E-KAHIN-2 — kilit yeniden ileri alınınca eşik (k46-01 k3; kullanıcıda)", "AYRIŞTIRILMADI"]; // 2.5.3 P1c birleşimi (ana oturum, D BM-253-P1C-YK2): d78 KB-1f'e (S-P1B2-2), k40-10 / k40-13 gecikmiş P1d'ye (P1c gerilemesi), d71 k3 P1d'ye (S-P1C-1); // 2.5.3 d3d birleşimi (ana oturum, D BM-253-YAPIM-D3D): KB-1 bakımının (41) yeni farkları — KS41 kuralının gecikmiş farkları P1'e, KS39-1 = A ile susması kalkan ayrı POS iadesi kaleminin Kalan'ı G1'e (aynı sınıfın 2.5.2 kayıtları BILINEN'de); // 2.5.2 7. adım (BM-S7C-KAHIN): ayrı POS iadesi kaleminin Kalan'ı ve d82 gerilemesi birleşik düzeltme turuna; 2.5.2 KC-37 birleşimi (BM-KC37-D81): d81'in iki paketi — program hatası KTA-2'ye, kart toplamı kâhin kalıntısı KC-38'e; 2.5.2 birleşimi (2.5.1 BM-KS-1; "Cari kâhini 35" — BM-252-YA-2: SK-63 = C susması bakım 35'te; "K1–K5 birleşik tur" — 2.5.1 BM-KS-2: d71 taksit kartı Toplam / Ödenen kilit tur 2 kodunda da sürüyor): "Değersiz sınırı tur 2", "Kilit paketi", "Cari kâhini 34", "Mahsup Et sınırı (soru)" — sürücü eşlemesinin ayrım etiketleri (docs/kanit/2026-11-28/kseml-arac/etiketle.py); bakım 24: "Ç7b" — S234 / S237 kart küçülmesinin programda henüz yapılmayan kısmı (girdi §1 (e) / (f)); bakım 28: "S255 izleyen tur 4" — S255 = A'nın kodu (ayrı kod turu; görev metni)
const OKUMA_ONEKI = "OKUMA HATASI: ";
const YAPIM_ALANLAR = ["senaryo", "anahtar", "beklenen", "program", "sinif", "kural", "paket"];
function yapimYukle() {
  if (!YAPIM_UYGULANIR || YAPIM_YAZ) return { kayitlar: [], hatalar: [] };
  let ham;
  try {
    ham = JSON.parse(readFileSync(YAPIM_YOLU, "utf8"));
  } catch (e) {
    return { kayitlar: [], hatalar: [`YAPIM-ASAMASI.json okunamadı (${path.basename(YAPIM_YOLU)}: ${e.code || e.message}) — liste boş SAYILMAZ (ders 4)`] };
  }
  const kayitlar = Array.isArray(ham?.kayitlar) ? ham.kayitlar : [];
  const hatalar = Array.isArray(ham?.kayitlar) ? [] : ["YAPIM-ASAMASI.json: \"kayitlar\" dizisi yok"];
  const gorulen = new Set();
  const elleAdlar = new Set(readdirSync(path.join(HERE, "senaryolar")).filter(f => f.endsWith(".json")).map(f => f.replace(/\.json$/, "")));
  for (const [i, e] of kayitlar.entries()) {
    for (const alan of YAPIM_ALANLAR) if (!e || typeof e !== "object" || !(alan in e)) hatalar.push(`YAPIM-ASAMASI.json kayıt ${i}: "${alan}" alanı yok`);
    if (!e || typeof e !== "object") continue;
    if (typeof e.senaryo !== "string" || typeof e.anahtar !== "string") hatalar.push(`YAPIM-ASAMASI.json kayıt ${i}: senaryo / anahtar metin olmalı`);
    const okuma = String(e.anahtar).startsWith(OKUMA_ONEKI);
    // joker / kalıp karakteri yasak (tam ad gerekir); okuma hatası kaydında ileti metni serbesttir ama TAM eşleşir (alt dizgi yok)
    if (/[*?\[\]]/.test(`${e.senaryo}${okuma ? "" : e.anahtar}`)) hatalar.push(`YAPIM-ASAMASI.json kayıt ${i}: joker / kalıp karakteri yasak (tam ad gerekir): ${e.senaryo} ${e.anahtar}`);
    if (okuma && (e.beklenen !== null || e.program !== "okunamadı")) hatalar.push(`YAPIM-ASAMASI.json kayıt ${i}: okuma hatası kaydında beklenen null, program "okunamadı" olmalı: ${e.senaryo} ${e.anahtar}`);
    if (!elleAdlar.has(e.senaryo) && !String(e.senaryo).startsWith("rastgele-")) hatalar.push(`YAPIM-ASAMASI.json kayıt ${i}: senaryo yok (bayat kayıt): ${e.senaryo}`);
    if (!YAPIM_PAKETLER.includes(e.paket)) hatalar.push(`YAPIM-ASAMASI.json kayıt ${i}: paket bilinmiyor (${JSON.stringify(e.paket)}; geçerli: ${YAPIM_PAKETLER.join(", ")}): ${e.senaryo} ${e.anahtar}`);
    const ad = `${e.senaryo}|${e.anahtar}`;
    if (gorulen.has(ad)) hatalar.push(`YAPIM-ASAMASI.json kayıt ${i}: çift kayıt ${ad}`);
    gorulen.add(ad);
  }
  return { kayitlar, hatalar };
}
// Okuma hataları liste karşılaştırması için fark biçimine çevrilir (aynı ileti bir senaryoda iki kez görünürse ikincisi " #2" alır — tam ad korunur)
function okumaFarklari(hatalar) {
  const sayac = new Map();
  return hatalar.map(h => {
    const n = (sayac.get(h) || 0) + 1;
    sayac.set(h, n);
    return { anahtar: `${OKUMA_ONEKI}${h}${n > 1 ? ` #${n}` : ""}`, beklenen: null, program: "okunamadı", etiket: "OKUMA", kural: "okuma hatası (ders 4)", sinif: "OKUMA HATASI", okuma: true, metin: h };
  });
}
// mut (yalnız liste mutantları için; BİLİNEN mutantlarıyla aynı ilke): 1 senaryo adı yok sayılır · 2 alt dizgi eşleşmesi (joker) · 3 program değeri karşılaştırılmaz ·
// 4 kapanan kayıt denetlenmez · 5 kâhin beklentisi karşılaştırılmaz. BİLİNEN değişti / kapandı satırları listeyle eşleşmez (yalnız gerçek farklar ve okuma hataları).
function yapimAyir(senaryoAd, denetimler, farklar, liste, mut = 0) {
  const eslesir = (e, f) => (mut === 1 || e.senaryo === senaryoAd) && (mut === 2 ? f.anahtar.includes(e.anahtar) : e.anahtar === f.anahtar);
  const aday = f => !String(f.sinif).startsWith("BİLİNEN");
  const kalan = [], yapim = [];
  for (const f of farklar) {
    const e = aday(f) ? liste.find(x => eslesir(x, f)) : null;
    if (!e) { kalan.push(f); continue; }
    if ((mut === 3 || esit(f.program, e.program)) && (mut === 5 || esit(f.beklenen, e.beklenen))) yapim.push({ ...f, paket: e.paket });
    else kalan.push({ ...f, okuma: false, sinif: "YAPIM AŞAMASI DEĞİŞTİ", kural: `${f.kural} · değer değişti: liste program ${JSON.stringify(e.program)} / kâhin ${JSON.stringify(e.beklenen)} (${e.paket}) — şimdi program ${JSON.stringify(f.program)} / kâhin ${JSON.stringify(f.beklenen)}` });
  }
  if (mut !== 4) {
    for (const e of liste.filter(x => (mut === 1 || x.senaryo === senaryoAd))) {
      if (farklar.some(f => aday(f) && eslesir(e, f))) continue;
      kalan.push({ anahtar: e.anahtar, beklenen: e.beklenen, program: e.anahtar in denetimler ? "tuttu" : String(e.anahtar).startsWith(OKUMA_ONEKI) ? "okuma hatası yok" : "denetim yok", etiket: "YAPIM AŞAMASI",
        sinif: "YAPIM AŞAMASI KAPANDI", kural: `YAPIM AŞAMASI KAPANDI — listeden silin (${e.paket}; liste program ${JSON.stringify(e.program)})` });
    }
  }
  return { kalan, yapim };
}
// Liste mutantlarının dişi: sentetik durumlarda doğru eşleştirici ile her mutant en az bir durumda farklı sonuç vermeli (ders 7)
function yapimMutantlari() {
  const L = [{ senaryo: "S", anahtar: "k1:kalem:2026/101", beklenen: 1, program: 2, paket: "Ç5-A" }, { senaryo: "S", anahtar: "k1:acilis:X", beklenen: 5, program: 6, paket: "Ç5-B tur 2" },
    { senaryo: "S", anahtar: `${OKUMA_ONEKI}k1 mizan okunamadı (500)`, beklenen: null, program: "okunamadı", paket: "eşleme" }];
  const F = (anahtar, beklenen, program) => ({ anahtar, beklenen, program, etiket: "KULLANICI", kural: "deneme", sinif: "BULGU" });
  const O = metin => okumaFarklari([metin])[0];
  const durumlar = [
    ["S", { "k1:kalem:2026/101": {}, "k1:kalem:2026/1012": {}, "k1:acilis:X": {} }, [F("k1:kalem:2026/101", 1, 2), F("k1:kalem:2026/1012", 1, 2), F("k1:acilis:X", 5, 6), O("k1 mizan okunamadı (500)"), O("k1 mizan okunamadı (5001)")]],
    ["T", { "k1:kalem:2026/101": {} }, [F("k1:kalem:2026/101", 1, 2)]],
    ["S", { "k1:kalem:2026/101": {}, "k1:acilis:X": {} }, [F("k1:kalem:2026/101", 1, 3), F("k1:acilis:X", 5, 6), O("k1 mizan okunamadı (500)")]],
    ["S", { "k1:kalem:2026/101": {}, "k1:acilis:X": {} }, [F("k1:acilis:X", 5, 6)]],
    ["S", { "k1:kalem:2026/101": {}, "k1:acilis:X": {} }, [F("k1:kalem:2026/101", 9, 2), F("k1:acilis:X", 5, 6), O("k1 mizan okunamadı (500)")]],
    ["S", { "k1:kalem:2026/101": {} }, [{ ...F("k1:kalem:2026/101", 1, 2), sinif: "BİLİNEN KAPANDI" }, F("k1:acilis:X", 5, 6), O("k1 mizan okunamadı (500)")]],
  ];
  const imza = mut => JSON.stringify(durumlar.map(([s, d, f]) => { const r = yapimAyir(s, d, f, L, mut); return [r.yapim.map(x => x.anahtar), r.kalan.map(x => `${x.anahtar}:${x.sinif}`)]; }));
  const dogru = imza(0);
  const adlar = { 1: "senaryo adı yok sayılır", 2: "alt dizgi (joker) eşleşmesi", 3: "program değeri karşılaştırılmaz", 4: "kapanan kayıt denetlenmez", 5: "kâhin beklentisi karşılaştırılmaz" };
  return Object.entries(adlar).map(([n, ad]) => ({ n, ad, yakalandi: imza(Number(n)) !== dogru }));
}
// Paket etiketi (yalnız --yapim-asamasi-yaz): kural / ileti metni AÇIKÇA gösteriyorsa; göstermiyorsa ya da birden çok pakete işaret ediyorsa "AYRIŞTIRILMADI"
// (tahminle doldurulmaz — ana oturum ayrıştırır). Ölçütler görev metninden (ya-listesi-istem.txt §2): açılış karşılığı 519 / carisiz evrak S49 → Ç5-A;
// S91–S99 → Ç5-B tur 2; koşucudaki boş eşleme (KARSILIKSIZ_CARI; GECIKMIS_ALAN boşsa okunamayan değer) → eşleme.
function yapimPaketi(f) {
  const metin = `${f.kural ?? ""} ${f.okuma ? f.anahtar : ""}`;
  const isaret = new Set();
  if (/KARSILIKSIZ_CARI|GECIKMIS_ALAN/.test(metin)) isaret.add("eşleme");
  if (/açılış karşılığı 519|\bS49\b/.test(metin)) isaret.add("Ç5-A");
  if (/\bS9[1-9]\b/.test(metin)) isaret.add("Ç5-B tur 2");
  if (/\bÇ5-C\b/.test(metin)) isaret.add("Ç5-C");
  if (/§36 Y24-/.test(metin)) isaret.add("Ç7b"); // bakım 24: S234 / S237 / KAPSAM (a)–(f) kuralları (kart küçülmesi, Düzenle, iki kart)
  return isaret.size === 1 ? { paket: [...isaret][0] } : { paket: "AYRIŞTIRILMADI", not: isaret.size ? `kural metni birden çok pakete işaret ediyor: ${[...isaret].join(", ")}` : "kural metni paketi göstermiyor" };
}
const YAPIM = yapimYukle();

const GECERSIZ_DENETIM = [];
const DEGISEN = [];          // <KURAL> kararıyla değişen beklenti (senaryo başına; 2.4.6 ↔ 2.4.5, 2.4.9 ↔ 2.4.6)
const SINIF = { ic: 0, ks9: 0, dis: 0 }; // programla farkların bu sınıfta / KS9 madde 10 yolunda (yalnız 2.4.6) / dışında olanları
const SINIF_ADI = `${KURAL} kararıyla değişen`;
let genelToplam = 0;
let genelFark = 0;
let okumaHatasi = 0;
let genelBilinen = 0;
let genelYapim = 0;          // YAPIM AŞAMASI kayıtlarıyla eşleşen farklar + okuma hataları (geçti de başarısız da sayılmaz)
let genelYapimDenetim = 0;   // bunların denetim olanları (okuma hatası olmayanlar) — "N/M denetim geçti" satırında payda ve paydan düşülür
const yapimHepsi = [];
const yapimYazilacak = [];
const bilinenHepsi = [];
const ozet = [];
for (const dosya of dosyalar) {
  const senaryo = JSON.parse(readFileSync(dosya, "utf8"));
  const { program, hatalar: okumaHatalari, gunluk, ham, sorular } = await kos(senaryo);
  writeFileSync(path.join(OUT, `${senaryo.ad}.ham.json`), JSON.stringify(ham, null, 1));
  const beklenen = model(dosya);
  // 2.4.5 kararıyla geçersiz DENETİMLER (K4.1, C0): varsayılan kipte /1 /2 senaryosunda 2.4.4 kural setinin yazıp 2.4.5'in yazmadığı denetimler (yalnız --legacy'de koşar)
  if (!LEGACY && senaryo.dil !== "destekofis-cari/3") {
    const eski = model(dosya, 0, "2.4.4").denetimler;
    const atlananDenetim = Object.keys(eski).filter(x => !(x in beklenen.denetimler));
    if (atlananDenetim.length) GECERSIZ_DENETIM.push({ senaryo: senaryo.ad, adet: atlananDenetim.length, ornek: atlananDenetim.slice(0, 3) });
  }
  const { toplam, farklar: tumFarklar } = karsilastir(beklenen, program);
  // 2.4.6 kararıyla DEĞİŞEN beklenti (KARARLAR.md §9 C0b): 2.4.5 kâhininin bu anahtardaki beklentisi farklıysa (ya da anahtar yoksa) programla fark "beklenen sınıf"tadır —
  // 2.4.5 kodunda (değişmemiş program) yalnız bu sınıfta fark beklenir; sınıf dışı fark eski kuralın farkıdır (BULGU / İNCELE, ayrıca incelenir)
  let degisen = null;
  if (ONCEKI) {
    // 2.4.9 C0 (KARARLAR.md §12): 2.4.6 kâhininin bu anahtardaki beklentisi farklıysa (ya da anahtar yoksa) programla fark "2.4.9 kararıyla değişen" sınıftadır — C1 öncesi kodda
    // (35e90e47) yalnız bu sınıfta fark beklenir. 2.4.6 kipinde aynı mekanizma 2.4.5 ile (§9 C0b).
    const eski = model(dosya, 0, ONCEKI).denetimler;
    degisen = new Set(Object.keys(beklenen.denetimler).filter(x => !(x in eski) || !esit(eski[x].b, beklenen.denetimler[x].b)));
    DEGISEN.push({ senaryo: senaryo.ad, adet: degisen.size });
    // KS9 (madde 10): faturasız Alış İadesi (preturn) 2.4.4/2.4.5'te YALNIZ birim düzeyinde vardı (iş listesi "BİLİNEN SINIR: stok formunda faturasız Alış İadesi yok");
    // kuralı (KS7 simetri) 2.4.5 kâhininde de aynıdır ama yolu bu sürümde açılır → o carinin denetimlerindeki fark da beklenen sınıftır (ayrı sayılır; yalnız 2.4.6 kipinde)
    const ks9 = KURAL === "2.4.6" ? ks9Cariler(senaryo) : new Set();
    for (const f of tumFarklar) {
      const c = anahtarCarisi(senaryo, f.anahtar);
      f.sinif246 = degisen.has(f.anahtar) ? SINIF_ADI : c && ks9.has(c) ? "KS9 madde 10 yolu" : "SINIF DIŞI";
    }
    // Genel sayaçlar (takvimdeki / projeksiyondaki cari kalemi sayısı) carisiz anahtardır: aynı kontrolde o listenin kalem farkı varsa onun sınıfını alır (türev sayım)
    for (const f of tumFarklar.filter(x => x.sinif246 === "SINIF DIŞI")) {
      const [k, ...r] = f.anahtar.split(":");
      const liste = { "takvim:cariKalemSayisi": ":takvim:hareket:", "projeksiyon:cari": ":projeksiyon:hareket:" }[r.join(":")];
      const kaynak = liste && tumFarklar.find(x => x !== f && x.anahtar.startsWith(`${k}:`) && x.anahtar.includes(liste) && x.sinif246 !== "SINIF DIŞI");
      if (kaynak) f.sinif246 = kaynak.sinif246;
    }
  }
  // /3: BILINEN kaydının `kural` alanı varsa yalnız o kural setinde uygulanır (2.4.5'te konusu kalkan Takvim / Açılış Bakiyesi kayıtları "2.4.4")
  const { kalan: bilinenSonrasi, bilinen } = bilinenAyir(senaryo.ad, beklenen.denetimler, tumFarklar, BILINEN.kayitlar.filter(e => !e.kural || e.kural === KURAL));
  // YAPIM AŞAMASI (yalnız 2.5.0 varsayılan kural seti; öbür kiplerde farklar ve okuma hataları aynen geçer — çıktı bugünkü gibi)
  let farklar = bilinenSonrasi;
  let hatalar = okumaHatalari;
  let yapim = [];
  if (YAPIM_UYGULANIR) {
    const ayrim = yapimAyir(senaryo.ad, beklenen.denetimler, [...bilinenSonrasi, ...okumaFarklari(okumaHatalari)], YAPIM.kayitlar);
    yapim = ayrim.yapim;
    farklar = ayrim.kalan.filter(f => !f.okuma);
    hatalar = ayrim.kalan.filter(f => f.okuma).map(f => f.metin);
    // --yapim-asamasi-yaz: liste bugünkü farklardan (BİLİNEN değişti / kapandı satırları hariç — onlar BİLİNEN listesinin sorunu, yazım reddedilir)
    if (YAPIM_YAZ) for (const f of ayrim.kalan) yapimYazilacak.push({ senaryo: senaryo.ad, f, sinif246: f.sinif246 });
  }
  const yapimDenetim = yapim.filter(y => !y.okuma).length;
  genelToplam += toplam;
  genelFark += farklar.length;
  genelBilinen += bilinen.length;
  genelYapim += yapim.length;
  genelYapimDenetim += yapimDenetim;
  bilinenHepsi.push(...bilinen.map(b => ({ senaryo: senaryo.ad, ...b })));
  yapimHepsi.push(...yapim.map(y => ({ senaryo: senaryo.ad, anahtar: y.anahtar, paket: y.paket })));
  okumaHatasi += hatalar.length;
  writeFileSync(path.join(OUT, `${senaryo.ad}.program.json`), JSON.stringify(program, null, 1));
  writeFileSync(path.join(OUT, `${senaryo.ad}.kahin.json`), JSON.stringify(beklenen, null, 1));
  writeFileSync(path.join(OUT, `${senaryo.ad}.api-gunlugu.json`), JSON.stringify(gunluk, null, 1));
  writeFileSync(path.join(OUT, `${senaryo.ad}.fark.json`), JSON.stringify({ toplam, farklar, bilinen, hatalar, ...(YAPIM_UYGULANIR ? { yapimAsamasi: yapim } : {}) }, null, 1));
  const paketDagilimi = liste => Object.entries(liste.reduce((s, y) => ({ ...s, [y.paket]: (s[y.paket] || 0) + 1 }), {})).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([p, n]) => `${p} ${n}`).join(", ");
  console.log(`${senaryo.ad}: ${toplam - farklar.length - bilinen.length - yapimDenetim}/${toplam} tuttu${bilinen.length ? ` · BİLİNEN ${bilinen.length}` : ""}${yapim.length ? ` · YAPIM AŞAMASI ${yapim.length} (${paketDagilimi(yapim)})` : ""}${hatalar.length ? ` · OKUMA HATASI ${hatalar.length}: ${hatalar.join("; ")}` : ""}`);
  for (const soru of sorular) console.log(`  ? sürücünün yanıtladığı onay sorusu — ${soru}`);
  for (const b of bilinen) console.log(`  ≈ [BİLİNEN] ${b.anahtar}: program ${JSON.stringify(b.program)} · kâhin ${JSON.stringify(b.beklenen)} (${b.kaynak})`);
  if (degisen) {
    const ic = farklar.filter(f => f.sinif246 === SINIF_ADI).length;
    const k9 = farklar.filter(f => f.sinif246 === "KS9 madde 10 yolu").length;
    const dis = farklar.length - ic - k9;
    SINIF.ic += ic;
    SINIF.ks9 += k9;
    SINIF.dis += dis;
    if (degisen.size || farklar.length) console.log(`  ${SINIF_ADI} beklenti: ${degisen.size} denetim · farkların ${ic}/${farklar.length}'i bu sınıfta${k9 ? `, ${k9}'i KS9 (madde 10 yolu)` : ""}${dis ? ` — SINIF DIŞI ${dis}` : ""}`);
  }
  for (const f of farklar) console.log(`  ✗ [${f.sinif} ${f.etiket}${f.sinif246 === "SINIF DIŞI" ? " · SINIF DIŞI" : f.sinif246 === "KS9 madde 10 yolu" ? " · KS9" : ""}] ${f.anahtar}: program ${JSON.stringify(f.program)} · kâhin ${JSON.stringify(f.beklenen)} (${f.kural})${f.anahtar.endsWith(":durum") && program[f.anahtar.replace(/:durum$/, ":yanit")] ? ` · yanıt: ${program[f.anahtar.replace(/:durum$/, ":yanit")]}` : ""}`);
  ozet.push({ ad: senaryo.ad, toplam, fark: farklar.length, bulgu: farklar.filter(f => f.sinif === "BULGU").length, bilinen: bilinen.length });
}

// Mutasyon: her mutasyon senaryo kümesinin en az birinde kâhinin çıktısını değiştirmeli (kural bu senaryolarla gerçekten sınanıyor).
let kacan = 0;
if (!argv.includes("--mutasyonsuz")) {
  const mutasyonlar = JSON.parse(execFileSync(PYTHON, ["-I", path.join(HERE, "model.py"), "-", "--mutasyonlar"], { encoding: "utf8" }));
  // Mutasyon kümesi: koşulan dosyalar + BÜTÜN elle senaryolar (yalnız kâhin modeli koşar, program açılmaz). Böylece --tohum ile yalnız rastgele UX18 dizileri
  // koşulduğunda da (Uzun Doğrulama) /2 kurallarının (U1/U2/MM6) mutantları elle senaryolarda yakalanır (23.10.2026).
  const elle = readdirSync(path.join(HERE, "senaryolar")).filter(f => f.endsWith(".json")).sort().map(f => path.join(HERE, "senaryolar", f));
  // /3: her dosya kendi kural setinde değerlendirilir — geçersiz /1 /2 → 2.4.4 (legacy); /3 → 2.4.5; öbür /1 /2 → İKİSİ (2.4.5'te konusu kalkan 2.4.4 kurallarının — ör.
  // takvim kalemi, Açılış Bakiyesi ön dolumu — mutantları legacy değerlendirmesinde yakalanır). Program açılmaz.
  const mutKume = [...new Set([...elle, ...dosyalar])]; // elle senaryolar ÖNCE (küçük; mutantların çoğunu yakalar) — büyük rastgele dosyalar yalnız gerekince model koşar
  // 2.4.6: /3 dosyaları İKİ kipte (2.4.6 + 2.4.5 — 2.4.6 kararıyla geçersiz mutant 99 yalnız 2.4.5 değerlendirmesinde yakalanır), öbür /1 /2 2.4.6 + 2.4.4
  const kipler = d => {
    if (gecersizMi(d)) return ["2.4.4"];
    const ana = KURAL === "2.4.4" ? "2.4.5" : KURAL;
    if (JSON.parse(readFileSync(d, "utf8")).dil === "destekofis-cari/3") return ["2.5.0", "2.4.9", "2.4.6", "2.4.5"]; // her kipte dört kural seti (2.5.0 Ç5 mutantları 200–213 yalnız 2.5.0'da; 2.4.9 / 2.4.6 mutantları --legacy / --kural 2.4.5'te de)
    return [ana, "2.4.4"];
  };
  // Tek Python sürecinde (model.py --mutasyon-tara): her mutant için ilk 3 yakalayan (dosya, kip) — 100+ mutant × 40+ dosya × 1–2 kip, süreç başlatma maliyeti yok
  const liste = path.join(OUT, "mutasyon-listesi.json");
  writeFileSync(liste, JSON.stringify(mutKume.map(d => ({ dosya: d, kipler: kipler(d) }))));
  const tarama = JSON.parse(execFileSync(PYTHON, ["-I", path.join(HERE, "model.py"), "-", "--mutasyon-tara", liste], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }));
  for (const [n, ad] of Object.entries(mutasyonlar)) {
    const yakalayan = (tarama[n]?.yakalayan || []).map(y => `${path.basename(y.dosya, ".json")}${y.kip !== KURAL && !(y.kip === "2.4.4" && gecersizMi(y.dosya)) ? `[${y.kip}]` : ""}`);
    if (!yakalayan.length) kacan += 1;
    console.log(`  mutasyon ${n} (${ad}): ${yakalayan.length ? `YAKALANDI (${yakalayan.join(", ")}${yakalayan.length >= 3 ? " …" : ""})` : "YAKALANMADI"}`);
  }
}
// BİLİNEN listesi: geçersiz kayıt BAŞARISIZ; liste mutantları her koşuda (program açılmaz)
for (const h of BILINEN.hatalar) console.log(`  ✗ [BİLİNEN LİSTESİ] ${h}`);
genelFark += BILINEN.hatalar.length;
for (const m of bilinenMutantlari()) {
  if (!m.yakalandi) kacan += 1;
  console.log(`  liste mutasyonu ${m.n} (${m.ad}): ${m.yakalandi ? "YAKALANDI" : "YAKALANMADI"}`);
}
// YAPIM AŞAMASI listesi: geçersiz kayıt / okunamayan dosya BAŞARISIZ; liste mutantları (yalnız uygulandığı kipte — öbür kiplerde çıktı bugünkü gibi)
if (YAPIM_UYGULANIR) {
  for (const h of YAPIM.hatalar) console.log(`  ✗ [YAPIM AŞAMASI LİSTESİ] ${h}`);
  genelFark += YAPIM.hatalar.length;
  for (const m of yapimMutantlari()) {
    if (!m.yakalandi) kacan += 1;
    console.log(`  yapım aşaması listesi mutasyonu ${m.n} (${m.ad}): ${m.yakalandi ? "YAKALANDI" : "YAKALANMADI"}`);
  }
}
writeFileSync(path.join(OUT, "ozet.json"), JSON.stringify({ kip: LEGACY ? "legacy (2.4.4 kuralları, anahtarlar açık)" : KURAL, ozet, oncekiKural: ONCEKI, degisen: DEGISEN, farkSinifi: ONCEKI ? SINIF : null, genelToplam, genelFark, okumaHatasi, kacan, bilinen: genelBilinen, bilinenKayitlar: bilinenHepsi, bilinenListesiHatalari: BILINEN.hatalar, atlanan: ATLANAN, gecersizDenetim: GECERSIZ_DENETIM, ...(YAPIM_UYGULANIR ? { yapimAsamasi: genelYapim, yapimAsamasiDenetim: genelYapimDenetim, yapimAsamasiKayitlar: yapimHepsi, yapimAsamasiListesiHatalari: YAPIM.hatalar } : {}) }, null, 1));
// --yapim-asamasi-yaz: listeyi bugünkü farklardan yazar (sıralı, zaman damgasız — iki ardışık koşu aynı dosyayı üretmeli). BİLİNEN listesi sorunluysa YAZMAZ.
if (YAPIM_YAZ) {
  const bilinenSorun = yapimYazilacak.filter(({ f }) => String(f.sinif).startsWith("BİLİNEN"));
  if (bilinenSorun.length || BILINEN.hatalar.length) {
    console.log(`\n✗ YAPIM-ASAMASI.json YAZILMADI: BİLİNEN listesinde ${bilinenSorun.length + BILINEN.hatalar.length} sorun (değişti / kapandı / geçersiz kayıt) — önce BILINEN.json incelenir`);
    process.exit(1);
  }
  const sirala = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  // Ana oturumun ELLE ayrıştırdığı etiket korunur: kural metni paketi göstermiyorsa (AYRIŞTIRILMADI) ve eski dosyada aynı senaryo + anahtar için
  // elle verilmiş bir paket varsa o paket ve notu aynen kalır (yeniden üretim ayrıştırmayı silmesin). Eski dosya okunamıyorsa etiket korunmaz.
  // 2.5.3 d3d (ana oturum, D BM-253-YAPIM-D3D): sürüm numarasıyla başlayan elle etiket ("2.5.3 P1 — …") kural metni ESKİ bir paketi gösterse de korunur
  // (KS41 farklarının kural metni S92 / S93'ü anar → otomatik etiket 2.5.1'in "Ç5-B tur 2"si olurdu); yalnız etiket — beklenti ve karşılaştırma değişmez.
  const elle = new Map();
  // Birleşik tur 6 (dar kontrol DK-D2T3 DÜŞÜK-6): eski listenin bütün kayıtları (anahtar → beklenen / program / paket) — yeniden üretim eski listeyle karşılaştırılır
  // (yeni / kapanan / değeri değişen sayıları ve anahtarları yazılır); DEĞERİ değişen kayıtta elle etiket korunur ama nota "değer değişti: <eski> → <yeni>" eklenir
  // (önceden etiket ve not değer değişse de uyarısız taşınıyordu; c10'da program 999 + elle not → yeniden üretim 4 yazdı, etiket + not aynen).
  const eski = new Map();
  let eskiOkunamadi = "";
  try {
    for (const e of JSON.parse(readFileSync(YAPIM_YOLU, "utf8"))?.kayitlar ?? []) {
      if (!e || typeof e !== "object") continue;
      eski.set(`${e.senaryo}|${e.anahtar}`, e);
      if (YAPIM_PAKETLER.includes(e.paket) && e.paket !== "AYRIŞTIRILMADI") elle.set(`${e.senaryo}|${e.anahtar}`, { paket: e.paket, ...(e.not ? { not: e.not } : {}) });
    }
  } catch (e) {
    eskiOkunamadi = e.code || e.message; // eski liste yok / okunamıyor: etiketler yalnız kural metninden, karşılaştırma "okunamadı"
  }
  const deger = e => `program ${JSON.stringify(e.program)} / kâhin ${JSON.stringify(e.beklenen)}`;
  const degisen = [];
  const kayitlar = yapimYazilacak.map(({ senaryo, f, sinif246 }) => {
    const ad = `${senaryo}|${f.anahtar}`;
    const oto = yapimPaketi(f);
    const elleKorunur = elle.has(ad) && (oto.paket === "AYRIŞTIRILMADI" || /^\d+\.\d+\.\d+ /.test(elle.get(ad).paket));
    let { paket, not } = elleKorunur ? elle.get(ad) : oto;
    const onceki = eski.get(ad);
    if (onceki && !(esit(onceki.program, f.program) && esit(onceki.beklenen, f.beklenen))) {
      const iz = `değer değişti: ${deger(onceki)} → ${deger(f)}`;
      not = not ? `${not} · ${iz}` : iz;
      degisen.push({ ad, paket, iz, korundu: elleKorunur });
    }
    return { senaryo, anahtar: f.anahtar, beklenen: f.beklenen, program: f.program, sinif: `${f.sinif} ${f.etiket}${sinif246 ? ` · ${sinif246}` : ""}`, kural: f.kural, paket, ...(not ? { not } : {}) };
  }).sort((a, b) => sirala(a.senaryo, b.senaryo) || sirala(a.anahtar, b.anahtar));
  const yeniAdlar = new Set(kayitlar.map(k => `${k.senaryo}|${k.anahtar}`));
  const yeni = kayitlar.filter(k => !eski.has(`${k.senaryo}|${k.anahtar}`));
  const kapanan = [...eski.values()].filter(e => !yeniAdlar.has(`${e.senaryo}|${e.anahtar}`));
  const dosya = {
    aciklama: "Cari kâhini ↔ program YAPIM AŞAMASI listesi (S100 = A, KULLANICI KARARI 10.11.2026 17:54 UTC; docs/2.5.0-IS-LISTESI.md D). Ç5 paket paket ana dala girerken bugünkü farklar kararı / bekleyen paketiyle sabitlenir; kâhinin beklentisi DEĞİŞMEZ. Listede OLMAYAN fark, değeri DEĞİŞEN fark ve KAPANDIĞI hâlde listede duran kayıt kırmızıdır (liste yalnız küçülür). Yayın adayında liste BOŞ olmalı (tools/release.mjs). BİLİNEN.json'dan (kullanıcının ERTELEDİĞİ farklar) AYRIDIR.",
    kural: KURAL,
    uretim: "node test/bagimsiz/cari/kos.mjs --yapim-asamasi-yaz (varsayılan koşu: bütün elle senaryolar + rastgele tohum 1–2 × 60 işlem)",
    paketler: YAPIM_PAKETLER,
    kayitlar,
  };
  writeFileSync(YAPIM_YOLU, `${JSON.stringify(dosya, null, 1)}\n`);
  const dag = Object.entries(kayitlar.reduce((s, k) => ({ ...s, [k.paket]: (s[k.paket] || 0) + 1 }), {})).map(([p, n]) => `${p} ${n}`).join(", ");
  console.log(`\nYAPIM-ASAMASI.json YAZILDI (${path.relative(ROOT, YAPIM_YOLU) || YAPIM_YOLU}): ${kayitlar.length} kayıt (${kayitlar.filter(k => k.anahtar.startsWith(OKUMA_ONEKI)).length} okuma hatası) — paketlere göre: ${dag || "yok"}. Bu bir denetim sonucu DEĞİLDİR; liste varsayılan koşuyla denetlenir.`);
  // Eski listeyle fark (ana oturumun birleşim dökümü: her yeni kayıt paketine ayrılır, kapanan ve değeri değişen ayrıca okunur).
  if (eskiOkunamadi) console.log(`ESKİ LİSTEYLE FARK: eski liste okunamadı (${eskiOkunamadi}) — karşılaştırılmadı; ${kayitlar.length} kaydın hepsi yeni sayılmalı.`);
  else {
    console.log(`ESKİ LİSTEYLE FARK: yeni ${yeni.length}, kapanan ${kapanan.length}, değeri değişen ${degisen.length} (eski liste ${eski.size} kayıt → yeni ${kayitlar.length})`);
    for (const k of yeni) console.log(`  + yeni: ${k.senaryo} ${k.anahtar} · ${deger(k)} · paket ${k.paket}${k.not ? ` (${k.not})` : ""}`);
    for (const e of kapanan) console.log(`  − kapanan: ${e.senaryo} ${e.anahtar} · ${deger(e)} · paket ${e.paket}`);
    for (const d of degisen) console.log(`  ~ değeri değişen: ${d.ad.replace("|", " ")} · ${d.iz} · paket ${d.paket}${d.korundu ? " (elle etiket korundu — yeniden ayrıştırın)" : ""}`);
  }
  process.exit(0);
}
if (!LEGACY) console.log(`\nGEÇERSİZ DENETİM (2.4.5 kararıyla; --legacy'de koşar — KARARLAR.md §8 C0): ${GECERSIZ_DENETIM.reduce((t, x) => t + x.adet, 0)} denetim, ${GECERSIZ_DENETIM.length} senaryo${GECERSIZ_DENETIM.length ? ` — ${GECERSIZ_DENETIM.map(x => `${x.senaryo} ${x.adet}`).join(", ")}` : ""}`);
console.log(`\nATLANAN (${LEGACY ? "/3 — yalnız varsayılan kipte koşar" : "2.4.5 kararıyla geçersiz — --legacy ile koşar"}): ${ATLANAN.length}${ATLANAN.length ? ` — ${ATLANAN.join(", ")}` : ""}`);
if (KURAL === "2.4.6") console.log(`\n2.4.6 KARARIYLA DEĞİŞEN BEKLENTİ (KARARLAR.md §9 C0b): ${DEGISEN.reduce((t, x) => t + x.adet, 0)} denetim, ${DEGISEN.filter(x => x.adet).length} senaryo · programla farkların ${SINIF.ic}'i bu sınıfta, ${SINIF.ks9}'i KS9 (madde 10: faturasız Alış İadesi yolu 2.4.5'te yok), ${SINIF.dis}'i SINIF DIŞI`);
if (KURAL === "2.4.9") console.log(`\n2.4.9 KARARIYLA DEĞİŞEN BEKLENTİ (KARARLAR.md §12; 2.4.6 kâhinine göre): ${DEGISEN.reduce((t, x) => t + x.adet, 0)} denetim, ${DEGISEN.filter(x => x.adet).length} senaryo · programla farkların ${SINIF.ic}'i bu sınıfta, ${SINIF.dis}'i SINIF DIŞI`);
if (KURAL === "2.5.0") console.log(`\n2.5.0 KARARIYLA DEĞİŞEN BEKLENTİ (KARARLAR.md §13; 2.4.9 kâhinine göre): ${DEGISEN.reduce((t, x) => t + x.adet, 0)} denetim, ${DEGISEN.filter(x => x.adet).length} senaryo · programla farkların ${SINIF.ic}'i bu sınıfta, ${SINIF.dis}'i SINIF DIŞI`);
const yapimDagilimi = Object.entries(yapimHepsi.reduce((s, y) => ({ ...s, [y.paket]: (s[y.paket] || 0) + 1 }), {})).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([p, n]) => `${p} ${n}`).join(", ");
console.log(`\nÖZET [${LEGACY ? "legacy" : KURAL}]: ${dosyalar.length} senaryo, ${genelToplam} denetim, ${genelFark} fark (BULGU ${ozet.reduce((s, o) => s + o.bulgu, 0)}), ${genelBilinen} bilinen sınır (BILINEN.json; başarısız sayılmaz), ${YAPIM_UYGULANIR ? `${genelYapim} yapım aşaması (YAPIM-ASAMASI.json; paketlere göre: ${yapimDagilimi || "yok"}; ${genelYapimDenetim} denetim + ${genelYapim - genelYapimDenetim} okuma hatası; geçti de başarısız da sayılmaz — yayın adayında liste BOŞ olmalı), ` : ""}${okumaHatasi} okuma hatası, ${kacan} yakalanmayan mutasyon, ${ATLANAN.length} atlanan senaryo. Ham çıktı: ${OUT}`);
if (genelBilinen) console.log(`BİLİNEN SINIRLAR (${genelBilinen}): ${bilinenHepsi.map(b => `${b.senaryo} ${b.anahtar}`).join("; ")}`);
// "geçti" sayısı bilinen sınırları içerir (başarısız sayılmaz — CI kapısı); ayrıntısı yukarıdaki BİLİNEN satırlarında ve ozet.json "bilinen" alanında.
// YAPIM AŞAMASI kayıtları (S100) "geçti" SAYILMAZ: payda ve paydan düşülür (başarısız da sayılmaz; kanit.mjs başarısız = payda − pay = fark + okuma hatası + yakalanmayan mutasyon)
// Birleşik tur 6 (dar kontrol DK-D2T3 DÜŞÜK-5): paydan ve paydadan YALNIZ denetim olan yapım aşaması kayıtları düşülür (genelYapimDenetim) — okuma hatası kayıtları
// denetim değildir (genelToplam'da yoklar); önceden onlar da düşülüyor, satır gerçek denetim sayısından az yazıyordu (12.205 ↔ 12.212). Başarısız sayısı (payda − pay) aynı.
console.log(`${Math.max(0, genelToplam - genelFark - okumaHatasi - kacan - genelYapimDenetim)}/${genelToplam - genelYapimDenetim} denetim geçti${genelBilinen ? ` (${genelBilinen} bilinen sınır dahil)` : ""}${genelYapim ? ` (${genelYapim} yapım aşaması ayrı sayıldı — ${genelYapimDenetim} denetim + ${genelYapim - genelYapimDenetim} okuma hatası; geçti sayılmadı)` : ""}`);
process.exitCode = genelFark || okumaHatasi || kacan ? 1 : 0;
