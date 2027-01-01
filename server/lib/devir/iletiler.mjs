// 2.5.1 D3 tur 3 — DEVİR NEDEN DURDU: ileti düzeni (KULLANICI 27.11.2026 11:39 UTC, AYNEN: "devir yapılırken bir sebeple duruyorya, nedenini kullanıcıya açıkça türkçe yazsın
// program, önerilerine ek olarak bunuda uygula."). TEK yardımcı: devri durduran ya da uyaran HER neden — ön denetim (preflight.mjs), planın kendi sorunları, ön izleme uçlarının reddi ve
// beklenmeyen hatası (routes/devir.mjs) — bu dosyadan geçer; devri UYGULAYAN paket (D4: yarıda kesilme, kilitli dosya, yer yok, Devri Geri Al / Devri Yenile redleri) ve sihirbaz (D5)
// da bunu kullanır. Her ileti dört alanlıdır:
//   neOldu     — NE oldu (hangi kayıt / cari / tutar / tarih; gerçek değerlerle — tutar Türk para biçiminde, tarih gün.ay.yıl)
//   neden      — devir NEDEN duruyor (uyarıda: neden önemli)
//   neYapmali  — NE YAPMALI, adım adım (dizi; her adım bir cümle)
//   nereye     — NEREYE gidilecek: { ekran (yazım düzeninde ekran adı), hedef (D5 yönlendirme anahtarı), kayit? ({ tur, kimlik } — kayda götüren bağlantı) }
// İç kod (`kod`) ve ayrıntı (`ayrinti`) makine alanıdır; kullanıcıya giden metinde (`metin`, dört alan, `baslik`) GÖRÜNMEZ. İngilizce sözcük, alan adı, 'undefined' / 'null' / 'NaN' /
// '[object' / yığın izi YOK (iletiDenetimi; kalıcı test test/devir-d3-ileti.test.mjs). `metin` dört alanın birleşik cümlesidir (Devir Raporu'nun PDF / Excel'i ve eski okuyucular).

const MONEY = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const COUNT = new Intl.NumberFormat("tr-TR");
const QTY = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 3 });
const MONTHS = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

/** Kuruş → "1.234,50 TL" (eksi tutar "-1.234,50 TL"; -0 yok). */
export const tlText = minor => {
  const value = Math.round(Number(minor) || 0);
  return `${MONEY.format(value / 100).replace(/^-0,00$/, "0,00")} TL`;
};
/** Kuruş → yönlü tutar: "borç yönünde 4.000,00 TL" / "alacak yönünde 4.000,00 TL". */
export const sideText = minor => `${Number(minor) >= 0 ? "borç" : "alacak"} yönünde ${tlText(Math.abs(Number(minor) || 0))}`;
/** YYYY-MM-DD → gün.ay.yıl ("" → ""). */
export const dayText = iso => (/^\d{4}-\d{2}-\d{2}/.test(String(iso || "")) ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}` : "");
/** YYYY-MM → "Aralık 2026". */
export const monthText = ym => (/^\d{4}-\d{2}/.test(String(ym || "")) ? `${MONTHS[Number(ym.slice(5, 7)) - 1]} ${ym.slice(0, 4)}` : "");
/** ISO an ("2027-01-05T10:15:00.000Z") → yerel saatle { gun: "05.01.2027", saat: "13:15" } (sunucunun saat dilimi; program kullanıcının bilgisayarında çalışır). Geçersizse boş. */
export const localStamp = iso => {
  const at = new Date(String(iso || ""));
  if (!/^\d{4}-\d{2}-\d{2}T/.test(String(iso || "")) || Number.isNaN(at.getTime())) return { gun: "", saat: "" };
  const local = new Date(at.getTime() - at.getTimezoneOffset() * 60_000).toISOString();
  return { gun: dayText(local.slice(0, 10)), saat: local.slice(11, 16) };
};
/** Sayı → "1.234". */
export const countText = value => COUNT.format(Number(value) || 0);
/** "a, b ve c" */
export const listText = items => {
  const list = items.filter(Boolean);
  if (list.length <= 1) return list.join("");
  return `${list.slice(0, -1).join(", ")} ve ${list.at(-1)}`;
};

// 2.5.2 D4a TUR 6 (İş 4 (b)): "Devir Denetimi Tutmadı"nın fark satırı — hesap (alt hesap) adıyla, beklenen ve bulunan tutar yönüyle.
// KTA-2 (f) (BM-D4A5-1 (3) (b), DEVİR NEDEN DURDU; BAŞ MİMAR NETLEŞTİRMESİ 10.12.2026): satır hangi dosyada olduğunu (arşiv / yeni yıl) ve carinin / ürünün ADINI söyler (devir-worker iç
// kimliğin yanına cariAd / urunAd koyar; ad yoksa kimlik yazılmaz); tutarı olmayan Mutabakat maddesi kaç kayıtta tutmadığını yazar.
const diffText = row =>
  row.beklenenMinor === undefined
    ? `${row.yer ? `${row.yer} ` : ""}${row.hesapAdi}${row.adet ? ` ${countText(row.adet)} kayıtta tutmadı` : " tutmadı"}`
    : `${row.yer ? `${row.yer} ` : ""}${row.hesapAdi || row.hesap}: beklenen ${amountSide(row.beklenenMinor)}, bulunan ${amountSide(row.bulunanMinor)}`;
// Sıfır tutar yönsüz yazılır ("beklenen 0,00 TL"; "borç yönünde 0,00 TL" değil).
const amountSide = minor => (Number(minor) ? sideText(minor) : tlText(0));
const YER = { arsiv: "Arşivde", "yeni-yil": "Yeni yılda" };
/**
 * Tutmayan değişmezlerden fark listesi (iletinin NE OLDU kısmı için; sıra değişmezlerin sırası, içinde kendi sırası): hesap / alt hesap / cari bakiyesi farkları (beklenen ↔ bulunan),
 * kapanıştan sonra kalan gelir / gider bakiyeleri, dönem sonucu (590 / 591), Mutabakat Testi'nin kırmızı maddeleri (tutarlıysa alt defter ↔ Ana Defter, değilse kayıt sayısı), ürün açılış
 * değeri. chart: hesap kodu → ad (general-ledger CHART; çağıran verir — bu dosya defter modülünü içe aktarmaz). Cari / ürün adı satırın cariAd / urunAd alanından (devir-worker ekler).
 */
export function degismezFarklari(degismezler = [], chart = {}) {
  const out = [];
  const name = (code, sub = "") => `${sub && sub !== code ? sub : code} ${chart[code] || "Hesabı"}`;
  const accountName = (key, cariAd) => {
    const [hesap = "", alt = "", cari = ""] = String(key || "").split("|");
    return { hesap, hesapAdi: `${name(hesap, alt)}${cari ? (cariAd ? ` — “${cariAd}” carisi` : " (cari)") : ""}` };
  };
  for (const row of degismezler) {
    if (row?.ok !== false) continue;
    const a = row.ayrinti || {};
    const yer = YER[row.dosya] || "";
    for (const diff of a.farklar || []) out.push({ ...accountName(diff.anahtar || diff.hesap, diff.cariAd), yer, beklenenMinor: Number(diff.beklenenMinor) || 0, bulunanMinor: Number(diff.bulunanMinor) || 0 });
    for (const left of a.hesaplar || []) out.push({ ...accountName(left.anahtar, left.cariAd), yer, beklenenMinor: 0, bulunanMinor: Number(left.minor) || 0 });
    if (a.beklenenMinor !== undefined && a.bulunanMinor !== undefined) out.push({ hesap: "590", hesapAdi: "590 / 591 Dönem Net Kârı / Zararı", yer, beklenenMinor: Number(a.beklenenMinor) || 0, bulunanMinor: Number(a.bulunanMinor) || 0 });
    for (const red of a.kirmizi || []) {
      const madde = `Mutabakat Testi'nin “${red.ad || "adsız"}” maddesi`;
      if (red.defter === undefined || red.beklenen === undefined) out.push({ hesap: "", hesapAdi: madde, yer, adet: Number(red.adet) || 0 });
      else out.push({ hesap: "", hesapAdi: `${madde} (alt defter ↔ Ana Defter)`, yer, beklenenMinor: Math.round(Number(red.beklenen) * 100) || 0, bulunanMinor: Math.round(Number(red.defter) * 100) || 0 });
    }
    for (const item of a.urunler || []) {
      if (item.planDegerMinor === undefined || item.acilisDegerMinor === undefined) continue;
      out.push({ hesap: "153", hesapAdi: item.urunAd ? `153 Ticari Mallar — “${item.urunAd}” ürününün açılış değeri` : "153 Ticari Mallar (ürün açılış değeri)", yer: YER["yeni-yil"], beklenenMinor: Number(item.planDegerMinor) || 0, bulunanMinor: Number(item.acilisDegerMinor) || 0 });
    }
  }
  return out;
}
// KTA-2 (f): değişmezlerin teknik adları (apply.mjs measureInvariants 'ad') ekranda GÖRÜNMEZ — kısa kullanıcı cümlesi. Bilinmeyen ad tek genel cümle olur (teknik ad yine yazılmaz).
const DEGISMEZ_KISA = new Map([
  ["Arşivde Kesim Gününden Sonra Satır Yok", "arşivde kesim gününden sonra tarihli kayıt kaldı"],
  ["Arşivde Kesim Gününden Sonra Ana Defter Maddesi Yok", "arşivin Ana Defter'inde kesim gününden sonra tarihli madde kaldı"],
  ["Yeni Yılda Kesim Günü ve Öncesi Satır Yok (Budanan Tablolar)", "yeni yılda kesim günü ve öncesi tarihli kayıt kaldı"],
  ["Yeni Yılda Kesim Günü ve Öncesi Tarihli Ana Defter Maddesi Yok", "yeni yılın Ana Defter'inde kesim günü ve öncesi tarihli madde kaldı"],
  ["Arşiv Kapanıştan Sonra 6 / 7 Sınıfı Sıfır", "arşivde yıl kapanışından sonra gelir / gider hesaplarında bakiye kaldı"],
  ["Arşiv 590 / 591 = Planın Dönem Sonucu", "arşivin dönem kârı / zararı beklenenden farklı çıktı"],
  ["Arşiv Hesap Bakiyeleri = Planın Kapanış Bakiyeleri (Hesap, Alt Hesap, Cari)", "arşivin kapanış bakiyeleri devrin hazırladığı bakiyelerle tutmadı"],
  ["Arşiv Kilidi ve Donmuş Defter Kapsamı = Kesim Günü", "arşivin Dönem Kilidi kesim gününe kurulamadı"],
  ["Yeni Yıl Kilidi, Kapsamı ve Devir Tabanı", "yeni yılın Dönem Kilidi kesim gününe kurulamadı"],
  ["Şemadaki Her Tablonun Devir Kuralı Var", "programın bir kayıt türü için devir kuralı yok"],
  ["Tablo Sayıları (Arşiv ≤K + Yeni Yıl >K = Devir Öncesi; Dokunulmazlar Aynı)", "arşiv ve yeni yılın kayıt sayıları devirden önceki sayılarla tutmadı"],
  ["Stok Ürün Ürün: Arşiv Kesim Günü Miktarı = Yeni Yıl Açılışı (Miktar ve Değer)", "ürünlerin yeni yıl açılışı kesim günündeki stokla tutmadı"],
  ["Her Ürün: Arşiv Kesim Günü Miktarı ve Değeri = Yeni Yıl Açılışı", "ürünlerin yeni yıl açılışı kesim günündeki stokla tutmadı"],
  ["Hesap Bazında Devirli = Devirsiz (Tek Borç Sırasına Bağlı Olmayan Hesaplar)", "yeni yılın hesap bakiyeleri devir yapılmamış hâliyle tutmadı"],
  ["Hesap Bazında Devirli = Devirsiz (Cari, 519, KDV, 6 / 7 Sınıfı)", "yeni yılın cari, açılış, KDV ya da gelir / gider bakiyeleri devir yapılmamış hâliyle tutmadı"],
  ["Mutabakat Testi (Arşiv)", "arşivin Mutabakat Testi kırmızı çıktı"],
  ["Mutabakat Testi (Yeni Yıl)", "yeni yılın Mutabakat Testi kırmızı çıktı"],
]);
/** KTA-2 (f): değişmezin kullanıcıya görünen kısa cümlesi (teknik ad yerine). */
export const degismezKisaAdi = ad => DEGISMEZ_KISA.get(String(ad || "")) || "";
/** KTA-2 (f): tutmayan değişmezlerin kısa cümleleri (aynısı bir kez); tanınmayan adlar tek cümlede sayılır (teknik ad yazılmaz). */
const degismezKisaListesi = adlar => {
  const known = [...new Set(adlar.map(degismezKisaAdi).filter(Boolean))];
  const unknown = adlar.filter(ad => !degismezKisaAdi(ad)).length;
  return unknown ? [...known, unknown === 1 ? "devrin bir iç denetimi tutmadı" : `devrin ${countText(unknown)} iç denetimi tutmadı`] : known;
};

/** Gidilecek yerler (ekran adları yazım düzeninde; hedef D5 yönlendirme anahtarı). preflight.mjs PREFLIGHT_TARGETS bunun takma adıdır. */
export const DEVIR_TARGETS = Object.freeze({
  gonderilecekler: { ekran: "Faturalar › Gönderilecekler", hedef: "invoices:waiting" },
  faturalar: { ekran: "Faturalar", hedef: "invoices" },
  gelenKutusu: { ekran: "Faturalar › Gelen e-Faturalar", hedef: "invoices:inbox" },
  bankaIsleri: { ekran: "Banka › Bekleyen İşler", hedef: "bank:jobs" },
  defterMutabakati: { ekran: "Raporlar › Ana Defter › Defter Mutabakatı", hedef: "ledger:reconcile" },
  acilisOlabilir: { ekran: "Yönetim › Sistem › Açılış Olabilir Kayıtlar", hedef: "admin:opening-review" },
  kuralFarki: { ekran: "Yönetim › Sistem › Kural Farkı Düzeltme Fişi", hedef: "admin:rule-diff" },
  // 2.5.2 D4a TUR 9 (BM-D4A8-2): programdaki gerçek yol — KDV Mahsup Fişi Raporlar › KDV Özeti'nin iş düğmesidir (önceden "Vergi › KDV Mahsup Fişi" — böyle bir menü yok).
  // 2.5.3 P3b (B 229 — UX-8): ekrandaki yolun 'Tüm Raporlar' basamağı ve raporun TAM adı (Rapor Merkezi kataloğu: 'KDV Özeti (Beyanname Hazırlığı)'; ekrandan okundu).
  kdvMahsup: { ekran: "Raporlar › Tüm Raporlar › KDV Özeti (Beyanname Hazırlığı) › KDV Mahsup Fişi Oluştur", hedef: "tax:vat-offset" },
  donemKilidi: { ekran: "Yönetim › Sistem › Dönem Kilidi", hedef: "admin:period-lock" },
  // 2.5.3 MS/UX (ORTA-2): Devri Yenile düzeltme oturumunun kendi kilidi (oturum şeridindeki düğme; istemci hedefi yalnız oturum penceresinde açar).
  oturumKilidi: { ekran: "Devir Düzeltme Oturumu şeridi › Dönem Kilidi", hedef: "oturum:donem-kilidi" },
  taksitler: { ekran: "Taksitler", hedef: "plans" },
  stok: { ekran: "Stok", hedef: "stock" },
  kasa: { ekran: "Kasa", hedef: "cash" },
  cari: { ekran: "Cari", hedef: "accounts" },
  supheli: { ekran: "Cari › Şüpheli Alacaklar", hedef: "accounts:doubtful" },
  vadeTakip: { ekran: "Raporlar › Vade Takip", hedef: "reports:vade" }, // 2.5.5 (S-PG-9): 'Karşılığını Yaz' düğmesi bu listededir
  whatsapp: { ekran: "WhatsApp › Gönderimler", hedef: "whatsapp:batches" },
  mutabakatTesti: { ekran: "Yönetim › Sistem › Mutabakat Testi", hedef: "admin:integrity" },
  devirRaporu: { ekran: "Devir Raporu", hedef: "devir:report" },
  // 2.5.2 D4c TUR 2 (D5 TUR 2 girdisi (4)): Yıl Sonu Devri Yönetim menüsünde (önceden "Ayarlar › …" — böyle bir menü yolu yok).
  yilSonuDevri: { ekran: "Yönetim › Yıl Sonu Devri", hedef: "devir:wizard" },
  devirYedekleri: { ekran: "Yönetim › Yedekler › Devir Yedekleri", hedef: "admin:backups:devir" },
  // 2.5.2 D4b tur 2
  yedekler: { ekran: "Yönetim › Yedekler", hedef: "admin:backups" },
  bankaEskiHareketler: { ekran: "Banka › Hesabı Atanmamış Eski Hareketler", hedef: "bank:legacy" },
  pos: { ekran: "Banka › POS", hedef: "bank:pos" },
  // 2.5.2 D4a TUR 6 (İş 4 (a)): tanımı bulunamayan banka alt hesabı — hesap / kart / kredi tanımları.
  bankaHesaplari: { ekran: "Banka › Hesaplar", hedef: "bank:accounts" },
});

const sentence = value => {
  const s = String(value ?? "").trim();
  if (!s) return "";
  return /[.!?…]$/.test(s) ? s : `${s}.`;
};

/** Seviye adları (Devir Raporu başlıkları ve ekran). */
export const DEVIR_LEVELS = Object.freeze({ durdurur: "Devri Durduran Nedenler", uyarir: "Uyarılar" });

/** Dört alanın birleşik cümlesi (metin). Güvence (ör. "Verileriniz değişmedi.") sona eklenir. */
export function iletiMetni({ neOldu, neden, neYapmali = [], nereye = null, guvence = "" }) {
  const steps = (neYapmali || []).map(sentence).filter(Boolean);
  const parts = [sentence(neOldu), sentence(neden)];
  if (steps.length === 1) parts.push(`Yapılacak: ${steps[0]}`);
  else if (steps.length > 1) parts.push(`Yapılacaklar: ${steps.map((step, index) => `(${index + 1}) ${step}`).join(" ")}`);
  if (nereye?.ekran) parts.push(sentence(`Gidilecek yer: ${nereye.ekran}`));
  if (guvence) parts.push(sentence(guvence));
  return parts.filter(Boolean).join(" ");
}

/**
 * Devir iletisi (TEK kurucu). seviye: "durdurur" | "uyarir". kod: makine alanı (kullanıcıya gösterilmez). baslik: yazım düzeninde kısa ad. neOldu / neden: cümle; neYapmali: adımlar;
 * nereye: DEVIR_TARGETS'ten biri (+ isteğe bağlı kayit { tur, kimlik }). extra: adet, ornek, belirgin, ayrinti (makine), guvence (cümle).
 * Dönüş: { kod, seviye, baslik, neOldu, neden, neYapmali, nereye, git (= nereye; eski okuyucular), metin, ...extra }.
 */
export function devirIletisi({ kod, seviye = "durdurur", baslik, neOldu, neden, neYapmali = [], nereye = null, guvence = "", ...extra }) {
  const target = nereye ? { ekran: nereye.ekran, hedef: nereye.hedef, ...(nereye.kayit ? { kayit: nereye.kayit } : {}) } : null;
  const steps = (neYapmali || []).map(sentence).filter(Boolean);
  const out = {
    kod: String(kod || "devir-nedeni"),
    seviye: seviye === "uyarir" ? "uyarir" : "durdurur",
    baslik: String(baslik || "").trim(),
    neOldu: sentence(neOldu),
    neden: sentence(neden),
    neYapmali: steps,
    nereye: target,
    git: target,
    metin: iletiMetni({ neOldu, neden, neYapmali: steps, nereye: target, guvence }),
  };
  if (guvence) out.guvence = sentence(guvence);
  for (const [key, value] of Object.entries(extra)) if (value !== undefined) out[key] = value;
  return out;
}

/** Ön izleme / devir işinin BEKLENMEYEN hatası: Türkçe cümle + güvence; ham hata iletisi yanıt gövdesine girmez (çağıran sunucu günlüğüne yazar). */
export function beklenmeyenHataIletisi({ is = "Devir ön izlemesi", veriDegismedi = true } = {}) {
  return devirIletisi({
    kod: "beklenmeyen-hata",
    seviye: "durdurur",
    baslik: "Hesap Tamamlanamadı",
    neOldu: `${is} hesaplanırken beklenmeyen bir sorun çıktı ve hesap tamamlanamadı`,
    neden: "Hesabın sonucu bilinmeden devir başlatılmaz",
    neYapmali: ["Yıl Sonu Devri'ne dönüp Ön Denetim adımında Yeniden Denetle'ye basın", "Sorun sürerse Mutabakat Testi'ni çalıştırın ve sonucunu destek ekibine iletin"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: veriDegismedi ? "Verileriniz değişmedi" : "",
  });
}

/** Ön izleme isteğinin REDDİ (400; kod makine alanında): kesim tarihi yıl sonu değil / geçmiş yıl değil, Cari Bakiye Tipi geçersiz. Bilinmeyen kod → beklenmeyen hata iletisi. */
export function onIzlemeReddiIletisi(code, { cutoff = "", today = "" } = {}) {
  const chosen = dayText(cutoff) || "geçersiz bir tarih";
  switch (code) {
    case "DEVIR_K_31_ARALIK":
      return devirIletisi({ kod: code, baslik: "Son İşlem Tarihi Yıl Sonu Değil", neOldu: `Seçilen son işlem tarihi (${chosen}) bir yılın son günü değil`, neden: "Devir yalnız yıl sonunda (31 Aralık) yapılır", neYapmali: ["Devir İçin Son İşlem Tarihi olarak geçmiş bir yılın 31 Aralık'ını seçin"], nereye: DEVIR_TARGETS.yilSonuDevri, guvence: "Verileriniz değişmedi" });
    case "DEVIR_K_GELECEK":
      return devirIletisi({ kod: code, baslik: "Yıl Henüz Bitmedi", neOldu: `Seçilen son işlem tarihi (${chosen}) bu yılın ya da gelecek bir yılın sonu${dayText(today) ? ` (bugün ${dayText(today)})` : ""}`, neden: "Devir yalnız bitmiş bir yıl için yapılır; yıl bitmeden devredilirse yılın kalan kayıtları yanlış yıla düşer", neYapmali: ["Geçmiş bir yılın 31 Aralık'ını seçin", "Bu yılı devretmek için yıl bittikten sonra yeniden deneyin"], nereye: DEVIR_TARGETS.yilSonuDevri, guvence: "Verileriniz değişmedi" });
    case "DEVIR_SECENEK":
      return devirIletisi({ kod: code, baslik: "Cari Bakiye Tipi Seçilmedi", neOldu: "Cari Bakiye Tipi geçerli bir seçenek değil", neden: "Carilerin açılış satırları bu seçime göre hesaplanır", neYapmali: ["Borç ve Alacakları Aktar ya da Sadece Bakiyeyi Aktar'ı seçin", "Yıl Sonu Devri'ne dönüp Ön Denetim adımında Yeniden Denetle'ye basın"], nereye: DEVIR_TARGETS.yilSonuDevri, guvence: "Verileriniz değişmedi" });
    default:
      return beklenmeyenHataIletisi();
  }
}

/**
 * D3 tur 4 — uzman görüşü (2) → BAŞ MİMAR KARARI 27.11: ön izlemeden SONRA veri değişti (plan-reader.mjs onIzlemedenSonraDegisti) — DURDURUR. Kullanımı devri UYGULAYAN pakette (D4: kopyada
 * yeniden hesaplanan planın damgası ön izlemeninkiyle aynı değilse devir bu iletiyle durur, kullanıcı yeni ön izlemeyi inceleyip yeniden onaylar). Veri yazılmadan önce durulduğu için güvence var.
 */
export function onIzlemeBayatIletisi({ onIzlemeAni = "" } = {}) {
  const stamp = localStamp(onIzlemeAni);
  const at = stamp.gun ? ` (${stamp.gun} saat ${stamp.saat})` : "";
  return devirIletisi({
    kod: "on-izleme-bayat",
    seviye: "durdurur",
    baslik: "Ön İzlemeden Sonra Kayıt Girildi",
    neOldu: `Onayladığınız ön izlemeden${at} sonra şirkette kayıt girildi ya da bir kayıt değişti`,
    neden: "Devir, onayladığınız ön izlemenin sayılarıyla yapılmalı; araya giren kayıt açılış bakiyelerini değiştirir, bu yüzden devir durdu",
    neYapmali: ["Yıl Sonu Devri'ne dönüp Ön Denetim adımında Yeniden Denetle'ye basın", "Yeni ön izlemenin sayılarını ve Devir Raporu'nu inceleyin", "Sayılar doğruysa devri yeniden onaylayın"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: "Verileriniz değişmedi",
  });
}

// ---------- 2.5.2 D4b TUR 1 — devri UYGULAYAN kodun durma nedenleri (kopyada üret → doğrula; tasarım notu docs/devir/2.5.2-DEVAM/d4b1-tasarim.md) ----------
// Kodlar tablonun anahtarıdır (makine alanı). Kalıcı test: test/devir-d4b1-ileti.test.mjs — tablodaki HER neden üretilir, dört alanı temiz (iletiDenetimi + tablo adı yok), adım adım.
// Ön izlemenin bayatlaması (onIzlemeBayatIletisi) ve ön denetimin kendi maddeleri (preflight.mjs) aynen kullanılır; burada yalnız uygulayıcının YENİ nedenleri.
const KOPYA_GUVENCE = "Verileriniz değişmedi; hazırlanan kopyalar silindi";
const fileSize = bytes => {
  const value = Number(bytes) || 0;
  if (value >= 1024 ** 3) return `${MONEY.format(value / 1024 ** 3)} GB`;
  return `${MONEY.format(value / 1024 ** 2)} MB`;
};
// Devrin, Geri Al'ın ve Yenile'nin ZORUNLU yedeği alınamadı: adım, yedeği yazanın nedenine göre (devir-backups.mjs writeFailure); neden bilinmiyorsa sık nedenler birlikte.
const zorunluYedekAdimi = why => {
  if (/yer kalmadı/.test(why)) return "Yedeklerin bulunduğu diskte yer açın";
  if (/çok uzun/.test(why)) return "Şirketin adı çok uzunsa Yönetim › Şirketler'den kısaltın; programın yedek klasörüne yazabildiğini denetleyin";
  return "Yedeklerin bulunduğu diskte yer açın, yedek klasörünün salt okunur olmadığını denetleyin ve dosyaları kullanan başka program (virüs tarayıcısı, eşitleme) varsa kapatın";
};
const DEVIR_UYGULAMA_NEDENLERI = Object.freeze({
  "on-izleme-gerekli": () => ({
    baslik: "Önce Ön İzleme Gerekli",
    neOldu: "Devir, onaylanmış bir ön izleme olmadan başlatılmak istendi (ön izleme yok, bitmemiş ya da başka bir şirketin, tarihin veya Cari Bakiye Tipi'nin)",
    neden: "Devir yalnız incelediğiniz ön izlemenin sayılarıyla yapılır",
    neYapmali: ["Yıl Sonu Devri'ne dönüp Ön Denetim adımında Yeniden Denetle'ye basın", "Ön izleme bitince sayıları ve Devir Raporu'nu inceleyin", "Aynı şirket, tarih ve Cari Bakiye Tipi ile devri yeniden onaylayın"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: "Verileriniz değişmedi",
  }),
  "on-denetim": ({ adet = 0 } = {}) => ({
    baslik: "Ön Denetim Devri Durdurdu",
    neOldu: `Ön denetimde devri durduran ${countText(adet)} neden var (her biri aşağıda ayrıca yazılı)`,
    neden: "Bu nedenler giderilmeden yapılan devir yeni yılın açılış bakiyelerini yanlış kurar; devir başlatılmadı, yedek de alınmadı",
    neYapmali: ["Aşağıdaki her nedenin yapılacaklarını sırayla uygulayın", "Yıl Sonu Devri'ne dönüp Ön Denetim adımında Yeniden Denetle'ye basın", "Durduran neden kalmayınca devri yeniden onaylayın"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: "Verileriniz değişmedi",
  }),
  "devir-suruyor": ({ sirket = "" } = {}) => ({
    baslik: "Başka Bir Devir Sürüyor",
    neOldu: `${sirket ? `“${sirket}” şirketinde ` : ""}şu anda bir yıl sonu devri yapılıyor`,
    neden: "Aynı anda yalnız bir devir yapılır; iki devir aynı yedek ve dosya işlemlerini paylaşır",
    neYapmali: ["Süren devrin bitmesini bekleyin", "Devir bitince bu şirketin devrini yeniden başlatın"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: "Verileriniz değişmedi",
  }),
  bakimda: ({ sirket = "" } = {}) => ({
    baslik: "Şirket Bakımda",
    neOldu: `${sirket ? `“${sirket}” şirketi` : "Şirket"} şu anda bakımda (devir, devri yenileme ya da devri geri alma sürüyor)`,
    neden: "Bakımdaki şirkette yeni devir başlatılmaz",
    neYapmali: ["Süren işlemin bitmesini bekleyin", "Yönetim › Sistem'de bakımın bittiğini görünce devri yeniden başlatın"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: "Verileriniz değişmedi",
  }),
  // 2.5.5 (DEVİR NEDEN DURDU): zorunlu yedek yazılamadı — önceden 'beklenmeyen bir sorun' deniyordu. neden: yedeği yazanın kısa Türkçe nedeni.
  "yedek-alinamadi": ({ neden: why = "" } = {}) => ({
    baslik: "Devir Öncesi Yedek Alınamadı",
    neOldu: `Devirden önce alınması zorunlu “Devir Öncesi” yedeği alınamadı${why ? ` (${why})` : ""}`,
    neden: "Devri Geri Al şirketi bu yedeğe döndürür; o olmadan devir yapılmaz",
    neYapmali: [zorunluYedekAdimi(why), "Yıl Sonu Devri'nden devri yeniden başlatın"],
    nereye: DEVIR_TARGETS.devirYedekleri,
    guvence: "Verileriniz değişmedi",
  }),
  "disk-dolu": ({ gerekBayt = 0, bosBayt = null } = {}) => ({
    baslik: "Diskte Yer Yok",
    neOldu: gerekBayt
      ? `Devir için diskte en az ${fileSize(gerekBayt)} boş yer gerekiyor${bosBayt !== null ? `, ${fileSize(bosBayt)} var` : ""}`
      : "Devir kopyaları hazırlanırken disk doldu",
    neden: "Devir önce şirket dosyasının iki kopyasını hazırlar; yer yetmezse kopyalar tamamlanamaz, devir durdu",
    neYapmali: ["Programın kurulu olduğu diskte yer açın (gereksiz dosyaları silin ya da başka diske taşıyın)", "Yer açtıktan sonra devri yeniden başlatın"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: KOPYA_GUVENCE,
  }),
  // 2.5.2 D4a TUR 6 (İş 4; BM-D4A5-1 (3) (b)): NE OLDU'da tutmayan hesap, beklenen ve bulunan tutar (en çok ilk 3 fark — degismezFarklari); canliKirmizi: canlının kırmızı Mutabakat
  // maddeleri (devir-worker yalnız bir değişmez tutmayınca ölçer; ölçülemediyse null).
  // KTA-2 (f) (BAŞ MİMAR NETLEŞTİRMESİ 10.12.2026): (1) Ne Oldu kullanıcı dilinde — tutmayan denetimin kısa cümlesi (teknik ad görünmez; aynı cümle bir kez) ve hangi dosyada hangi hesap /
  // alt hesap / cari, beklenen ve bulunan (en çok ilk 3 fark); (2) Ne Yapmalı — canlı dosyada da Mutabakat kırmızıysa o maddeyi düzeltme + Mutabakat Testi'ni çalıştırma; canlı yeşilse bunun
  // bir program hatası olduğu açıkça (destek tek çıkış, nedeniyle); ölçülemediyse Mutabakat adımı kalır (ders 4). Değişmezlerin hesabı DEĞİŞMEZ — yalnız ileti.
  // secenek (2.5.7 A37): Sadece Bakiyeyi Aktar seçiliyken veride düzeltilecek kayıt görünmüyorsa öbür seçim önerilir; açılış iki seçimde ayrı kurulur, açık kalemler ikisinde de geçer.
  // bagliPara (2.5.8 ET-55, S-258-41 = B; devir-worker.mjs bagliParalar): canlı yeşilken farkı doğuran seçili Kapatılacak Fatura'lar — neden ve çare onlarla yazılır (program hatası denmez).
  degismez: ({ adlar = [], farklar = [], canliKirmizi = null, secenek = "", bagliPara = [] } = {}) => {
    const shown = farklar.slice(0, 3);
    const live = Array.isArray(canliKirmizi);
    const liveRed = live && canliKirmizi.length > 0;
    const kisa = degismezKisaListesi(adlar);
    const what = kisa.length ? `: ${listText(kisa.length > 3 ? [...kisa.slice(0, 3), `${countText(kisa.length - 3)} denetim daha`] : kisa)}` : "";
    const diffs = shown.length ? `. ${shown.length === 1 ? "Fark" : `İlk ${countText(shown.length)} fark`}: ${shown.map(diffText).join("; ")}${farklar.length > shown.length ? ` (ve ${countText(farklar.length - shown.length)} fark daha)` : ""}` : "";
    const liveNames = live ? canliKirmizi.slice(0, 3).map(ad => `“${ad}”`) : [];
    const liveList = liveRed ? listText(canliKirmizi.length > 3 ? [...liveNames, `${countText(canliKirmizi.length - 3)} madde daha`] : liveNames) : "";
    const obur = secenek === "sadece-bakiye" ? ["Seçenekler adımında Cari Bakiye Tipi'ni “Borç ve Alacakları Aktar” yapıp devri yeniden deneyin (açık faturalar, taksitler ve borçlar iki seçimde de yeni yıla geçer)"] : [];
    const base = "Denetimden geçmeyen devir arşivin ve yeni yılın bakiyelerini bozardı; devir uygulanmadı";
    if (live && !liveRed && bagliPara.length) {
      const ilk = bagliPara.slice(0, 5);
      const tek = bagliPara.length === 1;
      const kayit = row => `“${row.cari}” carisinin ${dayText(row.tarih)} tarihli ${tlText(row.tutarMinor)} tutarındaki ${{ cheque: "çeki", note: "senedi" }[row.tur] || "tahsilatı"}${row.no ? ` (${row.tur === "in" ? "Makbuz" : "Evrak No"} ${row.no}${row.faturaNo ? `, Fatura ${row.faturaNo}` : ""})` : row.faturaNo ? ` (Fatura ${row.faturaNo})` : ""}`;
      // Bağı bu hâliyle değişmeyen evrak (Çek / Senet formu ve sunucu reddeder): çare önce geri almadır.
      const engelli = (tur, yaz) => {
        const evrak = bagliPara.filter(row => row.engel === tur);
        const nolar = evrak.map(row => row.no).filter(Boolean).slice(0, 5);
        return evrak.length ? [yaz(nolar.length ? ` (Evrak No ${nolar.join(", ")}${evrak.length > nolar.length ? " …" : ""})` : "")] : [];
      };
      const liste = listText([...ilk.map(kayit), ...(bagliPara.length > ilk.length ? [`${countText(bagliPara.length - ilk.length)} kayıt daha`] : [])]);
      return {
        baslik: "Devir Denetimi Tutmadı",
        neOldu: `Devrin hazırladığı arşiv ve yeni yıl kopyaları son denetimden geçmedi${what}${diffs}`,
        neden: `${base}. Şüpheli alacağı olan caride ${liste} geçen yılın bir faturasına bağlı. Fatura taksit kartına alındığı ya da kapandığı için ${tek ? "bu para" : "bu paralar"} bugün şüpheli alacaktan düşmüyor; devirden sonra fatura arşivde kalır ve ${tek ? "para" : "paralar"} şüpheli alacaktan düşerdi`,
        neYapmali: [
          `${tek ? "Bu kaydı" : "Bu kayıtları sırayla"} Düzenle ile açın (tahsilat cari kartında, çek ve senet Çek / Senet penceresinde), Kapatılacak Fatura'yı “Otomatik” yapıp kaydedin; ${tek ? "para" : "paralar"} o zaman carinin şüpheli alacağından düşer`,
          ...engelli("islem", nolar => `Tahsil ya da ciro edilmiş evrakta${nolar} bu kutu açılmaz: önce evrakın kartında son işlemi geri alın, Kapatılacak Fatura'yı “Otomatik” yapın, sonra işlemi aynı günle yeniden girin`),
          ...engelli("banka", nolar => `Bankaya tahsile verilmiş evrakta${nolar} bu kutu açılmaz: önce “Bankadan Geri Al”a basın, Kapatılacak Fatura'yı “Otomatik” yapın, sonra evrakı yeniden bankaya verin`),
          "Ön Denetim adımında Yeniden Denetle'ye basıp devri yeniden deneyin",
          ...obur,
          "Yine durursa Devir Raporu'nu (PDF) indirip destek ekibine iletin",
        ],
        nereye: DEVIR_TARGETS.cari,
        guvence: KOPYA_GUVENCE,
      };
    }
    return {
      baslik: "Devir Denetimi Tutmadı",
      neOldu: `Devrin hazırladığı arşiv ve yeni yıl kopyaları son denetimden geçmedi${what}${diffs}`,
      neden: liveRed
        ? `${base}. Canlı dosyanızın Mutabakat Testi'nde de kırmızı madde var (${liveList}); fark büyük olasılıkla bu kayıtlardan geliyor`
        : live
          ? `${base}. Canlı dosyanızın Mutabakat Testi yeşil: verilerinizde düzeltilecek bir tutarsızlık yok, fark devrin kendi hesabında — bu bir program hatasıdır`
          : base,
      neYapmali: liveRed
        ? [`Mutabakat Testi'nde kırmızı maddeyi (${liveList}) açın ve gösterdiği kayıtları düzeltin`, "Mutabakat Testi'ni yeniden çalıştırın; kırmızı madde kalmasın", "Ön Denetim adımında Yeniden Denetle'ye basıp devri yeniden deneyin", ...obur, "Mutabakat Testi yeşilken devir yine durursa Devir Raporu'nu (PDF) destek ekibine iletin"]
        : live
          ? [...(obur.length ? [...obur, "Yine durursa Devir Raporu'nu (PDF) indirip destek ekibine iletin"] : ["Devir Raporu'nu (PDF) indirip destek ekibine iletin; program hatası düzeltilmeden devir yeniden denense de aynı yerde durur"]), "Bu arada programı her zamanki gibi kullanabilirsiniz; devir yapılmadı, verileriniz yerinde"]
          : ["Mutabakat Testi'ni çalıştırın; kırmızı madde varsa gösterdiği kayıtları düzeltin", "Ön Denetim adımında Yeniden Denetle'ye basıp devri yeniden deneyin", ...obur, "Mutabakat Testi yeşilken devir yine durursa Devir Raporu'nu (PDF) destek ekibine iletin"],
      nereye: liveRed || !live ? DEVIR_TARGETS.mutabakatTesti : DEVIR_TARGETS.devirRaporu,
      guvence: KOPYA_GUVENCE,
    };
  },
  // KTA-2 (d) — S-DKD2-1 = A (B1): Devri Yenile'nin yeni yıla yazdığı devir açılışları devrin denetlenmiş yeni yılıyla tutmadı (lib/devir/renew.mjs renewDevirDiff). Ne Oldu: hangi cari /
  // ürün / kart / hesap, beklenen ve bulunan (ilk 3 fark). Kullanıcının verisinden doğmaz (iki yazım aynı plandan) — program hatası olduğu açıkça yazılır; Yenile uygulanmadı.
  "yenile-denetim": ({ farklar = [], adet = 0 } = {}) => {
    const shown = farklar.slice(0, 3);
    const total = Math.max(Number(adet) || 0, farklar.length);
    const value = (row, minor) => (row.miktar ? QTY.format((Number(minor) || 0) / 1000) : tlText(minor));
    const list = shown.map(row => `${row.ad || "bir devir açılışı"}: beklenen ${value(row, row.beklenen)}, bulunan ${value(row, row.bulunan)}`);
    return {
      baslik: "Yenilenen Yeni Yıl Devirle Tutmadı",
      neOldu: `Yeni yıla yazılan devir açılışları, Devri Yenile'nin denetlediği tutarlarla tutmadı${list.length ? `. ${list.length === 1 ? "Fark" : `İlk ${countText(list.length)} fark`}: ${list.join("; ")}${total > list.length ? ` (ve ${countText(total - list.length)} fark daha)` : ""}` : ""}`,
      neden: "Denetlenen tutarlardan farklı yazılan açılış yeni yılın bakiyelerini bozardı; bu bir program hatasıdır (düzeltmenizden kaynaklanmaz), yenileme uygulanmadı",
      neYapmali: ["Devri Yenile'yi yeniden başlatın", "Fark yine çıkarsa bu iletiyi ve Devir Raporu'nu (PDF) destek ekibine iletin; verilerinizde düzeltilecek kayıt görünmüyor"],
      nereye: DEVIR_TARGETS.yilSonuDevri,
      guvence: "Verileriniz değişmedi; şirketin verisi ve arşivi yenilemeden önceki hâlinde, düzeltme oturumunda yaptıklarınız uygulanmadı",
    };
  },
  kesinti: () => ({
    baslik: "Devir Yarıda Kesildi",
    neOldu: "Devir kopyaları hazırlanırken işlem beklenmedik biçimde durdu (program kapandı ya da bilgisayar yeniden başladı)",
    neden: "Yarım kalan kopya kullanılmaz; devir uygulanmadı",
    neYapmali: ["Programı açık tutup devri yeniden başlatın", "Sorun sürerse destek ekibine haber verin"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: KOPYA_GUVENCE,
  }),
  "yazim-reddedildi": () => ({
    baslik: "Açılış Kayıtları Yazılamadı",
    neOldu: "Yeni yılın açılış kayıtları kopyaya yazılırken bir kayıt programın kuralına uymadı",
    neden: "Eksik yazılan açılış yeni yılın bakiyelerini bozar; devir uygulanmadı",
    neYapmali: ["Mutabakat Testi'ni çalıştırın; kırmızı madde kalmasın", "Yıl Sonu Devri'ne dönüp Ön Denetim adımında Yeniden Denetle'ye basın", "Sorun sürerse destek ekibine haber verin"],
    nereye: DEVIR_TARGETS.mutabakatTesti,
    guvence: KOPYA_GUVENCE,
  }),
  beklenmeyen: () => ({
    baslik: "Devir Tamamlanamadı",
    neOldu: "Devir kopyaları hazırlanırken beklenmeyen bir sorun çıktı",
    neden: "Sonucu bilinmeyen devir uygulanmaz",
    neYapmali: ["Devri yeniden başlatın", "Sorun sürerse Mutabakat Testi'ni çalıştırın ve sonucunu destek ekibine iletin"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: KOPYA_GUVENCE,
  }),
});
// ---------- 2.5.2 D4b TUR 2 — TAKASIN iletileri (ayrı katalog: tur 1'in tablosu ve testi aynen; D3'ün ileti taraması iki kataloğu da okur — test/devir-d3-ileti-tum.test.mjs) ----------
// Durdurur: başlatma redleri (devir başlamaz; yedek alınmaz) ve takas şartı / takas sırasındaki kesinti. Uyarır (seviye "uyarir"): devir UYGULANDI, kullanıcının bilmesi gereken durum.
// KTA-X: 'pos-bekleyen-kismi' iletisinde kalemin nedeni (plan-reader.mjs posCarryOf desteklenmeyen.neden).
// KTA-POS (S-KTAX-1 = A): fatura peşini ve kısmi aktarım artık taşınır (nedenleri kalktı); 'kismi-iade' eklendi. Eski adlar sözlükte durur (ileti yine okunur cümle verir).
// 2.5.3 P2 (temizlik, B 208): KTA-POS2'den beri üretilmeyen 'kayit-tahsilati' / 'stok-satisi' / 'kismi-iade' cümleleri kaldırıldı (plan-reader.mjs posCarryOf yalnız
// 'onarim' / 'banka-fisi' / 'kaynaksiz' üretir); sözlükte olmayan ad yine okunur cümle verir ('bu sürümde yeni yıla taşınamıyor').
const POS_KISMI_NEDEN = Object.freeze({
  "onarim": "Onarım Bekliyor durumunda",
  "banka-fisi": "Banka Fişi'nden yazılmış; bu tür yeni yıla bu sürümde taşınamıyor",
  "kaynaksiz": "asıl işlemi (cari tahsilatı, fatura, taksit kartı tahsilatı ya da stok satışı) bulunamıyor",
  "fatura-pesini": "bir faturanın peşin tahsilatı olarak alınmış",
  "kismi-aktarim": "taksitli ve taksitlerinin bir kısmı son işlem tarihinde ya da öncesinde bankaya geçmiş",
});
const DEVIR_TAKAS_NEDENLERI = Object.freeze({
  // Başlatma redleri (devir başlamaz; yedek alınmaz, bakım açılmaz).
  // 2.5.2 D4a TUR 6 (İş 4; BM-D4A5-1 (3) (a)): S-D4B2-1 = A'dan beri hesabı atanmamış 102.00 / 108.00 bakiyesi yeni yıla açılışla taşınıyor (ret değil); ret yalnız SAHİBİ BULUNAMAYAN alt hesap
  // (tanımı kalmamış banka hesabı, kredi kartı ya da kredinin 102 / 300 / 309 alt hesabı) için kalır — ileti yalnız bu alt hesapların gerçeğini söyler. Başlık AYNEN.
  // 2.5.2 D4a TUR 7 (İş 1 (b) / (e); d4a7-tasarim.md §0 (c)): iki ret ön izlemenin DURDURUR maddesi olarak da verilir (onIzleme: true) — nedenin sonu "bu yüzden devir duruyor" (henüz
  // başlatılmadı denmez); devri başlatan uçta (onIzleme yok) cümle AYNEN.
  "atanmamis-banka": ({ kalemler = [], kesim = "", onIzleme = false } = {}) => ({
    baslik: "Hesabı Atanmamış Banka Bakiyesi Var",
    neOldu: `${dayText(kesim) ? `Devir için son işlem tarihinde (${dayText(kesim)}) ` : "Kesim gününde "}${kalemler.length > 1 ? "tanımı bulunamayan banka alt hesaplarında" : "tanımı bulunamayan bir banka alt hesabında"} bakiye var${kalemler.length ? `: ${listText(kalemler.slice(0, 4).map(row => `${row.alt || row.hesap}${row.ad ? ` ${row.ad}` : ""} ${sideText(row.minor)}`))}` : ""}${kalemler.length > 4 ? ` ve ${countText(kalemler.length - 4)} alt hesap daha` : ""}`,
    neden: `Bu alt hesabın banka hesabı, kredi kartı ya da kredi tanımı programda bulunamıyor (silinmiş ya da kaldırılmış); bakiyesinin yeni yılda hangi hesaba açılış olarak yazılacağı bilinmediğinden devredilirse yeni yılda kaybolur, bu yüzden devir ${onIzleme ? "duruyor" : "başlatılmadı"}`,
    neYapmali: [
      "Banka › Hesaplar'da bu alt hesabın banka hesabını, kredi kartını ya da kredisini yeniden tanımlayıp bakiyeyi ona aktarın; bakiye artık geçerli değilse ödeme ya da kapatma kaydıyla sıfırlayıp hesabı kapatın",
      "Kayıtlar kilitli dönemdeyse önce Dönem Kilidi'ni bu kayıtların tarihinden önceye çekin",
      "Ön Denetim adımında Yeniden Denetle'ye basın ve devri yeniden onaylayın",
    ],
    nereye: DEVIR_TARGETS.bankaHesaplari,
    guvence: "Verileriniz değişmedi",
  }),
  // KTA-X (S-D4A11-2 = A — kullanıcı 04.12.2026 17:14 UTC): bankaya geçmemiş POS tahsilatı devri artık DURDURMAZ — yeni yıla brüt + ≤K komisyonunun ters satırıyla açılır; eski
  // 'pos-bekleyen' iletisi KALKTI. Yalnız bu sürümde doğru açılamayan alt durum durdurur (preflight.mjs posKarsilanmayan): kalem başına neden cümlesi; ne yapmalı nedene göre.
  // KTA-POS (5) — DÜRÜST İLETİ: bekleyen küme son işlem tarihindeki duruma göre seçilir. Valörü son işlem tarihinde ya da öncesinde olan taksitin bankaya geçişi işlenince geçiş günü
  // valördür (lib/bank/pos.mjs settleDateOf) ve kayıt kümeden çıkar (o gün dönem kilidi altında değilse) — yalnız bu durumda "geçişini işleyin" denir. Valörü sonra olanda beklemek nedeni
  // gidermez ("devri bekletin" YOK); ekrandan giderilemeyen türde tek çıkış destek ve cümle nedenini söyler.
  "pos-bekleyen-kismi": ({ kalemler = [], kesim = "", onIzleme = false } = {}) => {
    const items = kalemler.flatMap(row => row.nedenler || []);
    const reasons = new Set(items.map(item => item.neden));
    const mismatch = kalemler.some(row => !(row.nedenler || []).length);
    const early = items.some(item => item.valor && kesim && item.valor <= kesim);
    const late = items.some(item => !(item.valor && kesim && item.valor <= kesim));
    const itemText = row => {
      const name = row.ad || row.alt || "POS";
      const parts = (row.nedenler || []).slice(0, 3).map(item => `${dayText(item.tarih)} tarihli ${tlText(item.tutarMinor)} tahsilat ${POS_KISMI_NEDEN[item.neden] || "bu sürümde yeni yıla taşınamıyor"}${dayText(item.valor) ? ` (valör ${dayText(item.valor)})` : ""}`);
      if (!(row.nedenler || []).length) parts.push(`POS hesabının bakiyesi ${tlText(row.minor)}, bekleyen tahsilatların neti ise ${tlText(row.izMinor)}; aradaki fark bir POS tahsilatına bağlı değil`);
      return `${name}: ${parts.join("; ")}`;
    };
    const stuck = [
      reasons.has("kayit-tahsilati") ? "kayıt tahsilatından" : "",
      reasons.has("stok-satisi") ? "stok satışından" : "",
      reasons.has("kismi-iade") ? "iadesi yapılmış taksitli tahsilattan" : "",
      reasons.has("kaynaksiz") ? "asıl işlemi bulunamayan kayıttan" : "",
    ].filter(Boolean);
    return {
      baslik: "Bankaya Geçmemiş POS Tahsilatı Yeni Yıla Taşınamıyor",
      neOldu: `${dayText(kesim) ? `Devir için son işlem tarihinde (${dayText(kesim)}) ` : "Kesim gününde "}bankaya geçmemiş POS tahsilatlarından ${kalemler.length > 1 ? "bazıları" : "biri"} yeni yıla taşınamıyor — ${kalemler.slice(0, 4).map(itemText).join(" · ")}${kalemler.length > 4 ? ` ve ${countText(kalemler.length - 4)} POS daha` : ""}`,
      neden: `Bankaya geçmemiş POS tahsilatı yeni yıla POS kaydıyla birlikte açılır; bu tahsilatların ${mismatch && !reasons.size ? "POS hesabındaki bakiyesi bekleyen kayıtlarla tutmadığı" : "türü programın bu sürümünde yeni yıla taşınamadığı"} için devredilirse yeni yıldaki banka aktarımı yanlış bakiye üretir, bu yüzden devir ${onIzleme ? "duruyor" : "başlatılmadı"}`,
      neYapmali: [
        ...(early ? ["Valörü son işlem tarihinde ya da öncesinde olan tahsilat için: Banka › POS'ta bankaya geçişini işleyin — geçiş valör gününe yazılır ve tahsilat artık bekleyen sayılmaz (o gün Dönem Kilidi altındaysa önce kilidi o günün öncesine çekin)"] : []),
        ...(late && reasons.size ? ["Valörü son işlem tarihinden sonra olan tahsilat son işlem tarihinde bekleyen sayılır; bankaya geçmesini ya da devri beklemek bu nedeni gidermez"] : []),
        ...(reasons.has("onarim") ? ["Onarım Bekliyor kaydı için: Banka › POS'ta kaydın onarımını tamamlayın (Mutabakat Testi'nin POS maddesi hangi kayıt olduğunu gösterir)"] : []),
        ...(reasons.has("banka-fisi") ? ["Banka Fişi'nden yazılmış POS tahsilatı için: fişi ters kaydedip tahsilatı cari ekranından ya da faturadan POS ile yeniden girin (kayıt Dönem Kilidi altındaysa önce kilidi o günün öncesine çekin)"] : []),
        ...(stuck.length && late ? [`${stuck.join(", ").replace(/^./, letter => letter.toLocaleUpperCase("tr-TR"))} alınmış POS tahsilatını program bu sürümde yeni yıla taşıyamıyor ve bunu ekrandan giderecek bir yol yok; destek ekibine başvurun`] : []),
        ...(mismatch ? ["Mutabakat Testi'ni çalıştırın; POS hesabına elle yazılmış Banka Fişi satırı varsa ters kaydedip POS ekranından yeniden girin"] : []),
        "Sonra Ön Denetim adımında Yeniden Denetle'ye basın ve devri yeniden onaylayın",
      ],
      nereye: DEVIR_TARGETS.pos,
      guvence: "Verileriniz değişmedi",
    };
  },
  // Yedeğin dosya adı iletiye yazılmaz (adındaki zaman damgası ISO biçimli — iletiDenetimi); hazırlayan ve an gün.ay.yıl saatle.
  "bekleyen-geri-yukleme": ({ hazirlayan = "", an = "" } = {}) => {
    const stamp = localStamp(an);
    const detail = [hazirlayan ? `hazırlayan ${hazirlayan}` : "", stamp.gun ? `${stamp.gun} saat ${stamp.saat}` : ""].filter(Boolean).join(", ");
    return {
      baslik: "Bekleyen Geri Yükleme Var",
      neOldu: `İlk şirkette (001) program yeniden başlayınca uygulanacak bir yedekten geri yükleme bekliyor${detail ? ` (${detail})` : ""}`,
      neden: "Devir de ilk şirketin dosyasını program yeniden başlarken değiştirir; ikisi birlikte hazırlanırsa biri öbürünü ezer, bu yüzden devir başlatılmadı",
      neYapmali: ["Geri yüklemeyi istiyorsanız programı yeniden başlatın; istemiyorsanız Yönetim › Yedekler'de bekleyen geri yüklemeyi iptal edin", "Sonra Ön Denetim adımında Yeniden Denetle'ye basıp devri yeniden onaylayın"],
      nereye: DEVIR_TARGETS.yedekler,
      guvence: "Verileriniz değişmedi",
    };
  },
  // Takas şartı (kopyalar hazır, canlı dosya henüz aynen).
  "yazilamayan-kalem": ({ kalemler = [] } = {}) => ({
    baslik: "Açılışı Henüz Yazılamayan Kalem Var",
    neOldu: `${kalemler.length ? "Şu kalemlerin" : "Bazı kalemlerin"} yeni yıla açılışı programın bu sürümünde henüz yazılamıyor${kalemler.length ? ": " : ""}${listText(kalemler.slice(0, 5).map(row => `${row.ad} (${countText(row.adet)} kalem${row.minor ? `, ${tlText(Math.abs(row.minor))}` : ""})`))}`,
    neden: "Bu kalemler yeni yıla taşınmadan devir uygulanırsa yeni yılın bakiyeleri eksik kalır; devir uygulanmadı",
    neYapmali: ["Kalemlerin listesini Ön İzleme'nin Devir Raporu'nda inceleyin", "Devri, programın bu kalemleri taşıyan sürümüne güncelledikten sonra yeniden başlatın"],
    nereye: DEVIR_TARGETS.devirRaporu,
    guvence: KOPYA_GUVENCE,
  }),
  // Takas sırasında (dosyalar yerine konurken).
  // 2.5.2 D4c TUR 2 (BM-DKF-0 DÜŞÜK-3): güvence OLANI anlatır — yarım kalan arşiv bu sırada kaldırılmış arşivlere taşındıysa "taşındı" (önceden her durumda "bir sonraki devirde taşınır").
  "kilitli-dosya": ({ arsivTasindi = false } = {}) => ({
    baslik: "Devir Dosyası Kullanımda",
    neOldu: "Devir dosyaları yerine konurken bir dosya başka bir program (ör. virüs tarayıcısı, yedekleme ya da eşitleme programı) tarafından kullanılıyordu; program birkaç kez bekleyip yeniden denedi",
    neden: "Dosya serbest kalmadan takas güvenle tamamlanamaz; devir uygulanmadı",
    neYapmali: ["Veri klasörünü tarayan ya da eşitleyen programları kapatın ya da bu klasörü onların dışında bırakın", "Devri yeniden başlatın"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: arsivTasindi
      ? "Şirketin verisi devirden önceki hâlinde; yarım kalan arşiv dosyası silinmedi, kaldırılmış arşivlere taşındı"
      : "Şirketin verisi devirden önceki hâlinde; yarım kalan arşiv dosyası silinmedi, bir sonraki devirde kaldırılmış arşivlere taşınır",
  }),
  "takas-kesildi": () => ({
    baslik: "Devir Yerine Konurken Kesildi",
    neOldu: "Devir dosyaları yerine konurken beklenmeyen bir sorun çıktı ve takas tamamlanamadı",
    neden: "Yarım kalan takas uygulanmaz; şirket devirden önceki hâlinde bırakıldı",
    neYapmali: ["Devri yeniden başlatın", "Sorun sürerse Mutabakat Testi'ni çalıştırın ve sonucunu destek ekibine iletin"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: "Şirketin verisi devirden önceki hâlinde; devirden önce alınan yedek Yönetim › Yedekler › Devir Yedekleri'nde",
  }),
  // Bilgi / uyarı (devir uygulandı).
  "yeniden-baslatma": ({ sirket = "", yil = "", istendi = false } = {}) => ({
    seviye: "uyarir",
    baslik: "Program Yeniden Başlatılacak",
    neOldu: `${sirket ? `“${sirket}” şirketinin ` : "Şirketin "}${yil ? `${yil} yılı ` : ""}devri hazırlandı ve arşivi yerine kondu; yeni yıl dosyası program yeniden başlarken devreye girer`,
    neden: "İlk şirketin (001) dosyası kullanıcı ve oturum bilgileriyle birlikte tutulduğu için çalışırken değiştirilemez; yeniden başlatmaya kadar bu şirkette kayıt girilemez",
    neYapmali: istendi
      ? ["Program birkaç saniye içinde kendiliğinden yeniden başlayacak; sonra yeniden giriş yapın", "Açılışta Devir Raporu'nu inceleyin ve Mutabakat Testi'ni çalıştırın"]
      : ["Programı kapatıp yeniden açın (bu kurulumda program kendiliğinden yeniden başlayamıyor)", "Açılışta Devir Raporu'nu inceleyin ve Mutabakat Testi'ni çalıştırın"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
  }),
  "kayit-diskten": ({ yil = "" } = {}) => ({
    seviye: "uyarir",
    baslik: "Arşiv Kaydı Diskten Tanındı",
    neOldu: `Devir uygulandı; ${yil ? `${yil} ` : ""}arşivinin kaydı yazılırken bir sorun çıktı, program arşivi dosyasının kendi işaretinden tanıdı`,
    neden: "Arşivin bütünlük özeti ilk açılışta yeniden alınır",
    neYapmali: ["Yönetim › Yedekler › Devir Yedekleri'nde arşivi “Doğrula” ile denetleyin"],
    nereye: DEVIR_TARGETS.devirYedekleri,
  }),
  "rapor-yazilamadi": () => ({
    seviye: "uyarir",
    baslik: "Devir Raporu Kaydedilemedi",
    neOldu: "Devir uygulandı ama Devir Raporu arşiv klasörüne kaydedilemedi",
    neden: "Rapor devrin kalıcı izidir; devrin kendisi tamam",
    neYapmali: ["Ön İzleme'nin Devir Raporu'nu PDF ya da Excel olarak indirip saklayın"],
    nereye: DEVIR_TARGETS.devirRaporu,
  }),
  "hazirlik-uygulanmadi": ({ yil = "" } = {}) => ({
    baslik: "Devir Program Açılırken Uygulanamadı",
    neOldu: `İlk şirketin (001) ${yil ? `${yil} yılı ` : ""}devri program açılırken uygulanamadı (devir yarıda kesilmiş, program o sırada güncelleniyor ya da hazırlanan dosya okunamıyor olabilir)`,
    neden: "Yarım devir uygulanmaz; arşiv kaydı geri alındı, şirket devirden önceki hâliyle açıldı",
    neYapmali: ["Yıl Sonu Devri'ne dönüp Ön Denetim adımında Yeniden Denetle'ye basın", "Devri yeniden onaylayın"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: "Şirketin verisi devirden önceki hâlinde; arşiv dosyası silinmedi, kaldırılmış arşivlere taşındı",
  }),
});
/** Takasın ileti kodları (durdurur + uyarır). */
export const DEVIR_TAKAS_KODLARI = Object.freeze(Object.keys(DEVIR_TAKAS_NEDENLERI));
/** Takasın uyarı / bilgi iletileri (devir uygulandı — durma nedeni değil). */
export const DEVIR_TAKAS_UYARILARI = Object.freeze(["yeniden-baslatma", "kayit-diskten", "rapor-yazilamadi"]);
/** Takasın nedeni → dört alanlı ileti. Bilinmeyen kod → "takas-kesildi". */
export function devirTakasIletisi(kod, ayrinti = {}) {
  const key = Object.hasOwn(DEVIR_TAKAS_NEDENLERI, kod) ? kod : "takas-kesildi";
  return devirIletisi({ kod: key, seviye: "durdurur", ...DEVIR_TAKAS_NEDENLERI[key](ayrinti || {}) });
}
/**
 * 2.5.2 D4b tur 2 (görev maddesi 4 (g)): bakım kapısının (D2 — bakımdaki şirkete yazma isteği 503) iletisi DEVİR NEDEN DURDU'nun dört alanıyla. entry: bakım kipinin kaydı
 * (maintenance.get — label, reason). yenidenBaslatma: 001'in devri hazırlandı, program yeniden başlatılmayı bekliyor.
 */
const BAKIM_NEDENLERI = Object.freeze({ devir: "yıl sonu devri yapılıyor", "devri-yenile": "devir yenileniyor", "devri-geri-al": "devir geri alınıyor" });
export function bakimKapisiIletisi(entry = null, { yenidenBaslatma = false } = {}) {
  const sirket = entry?.label ? `“${entry.label}” şirketinde ` : "";
  // 2.5.2 D4c tur 1: Devri Geri Al'ın bakımı ve 001'in Geri Al bekleyişi kendi cümlesiyle (devir cümleleri aynen).
  const undo = entry?.reason === "devri-geri-al";
  const what = yenidenBaslatma ? (undo ? "devri geri alma hazırlandı, program yeniden başlatılmayı bekliyor" : "yıl sonu devri hazırlandı, program yeniden başlatılmayı bekliyor") : BAKIM_NEDENLERI[entry?.reason] || "bakım yapılıyor";
  return devirIletisi({
    kod: "bakim-kapisi",
    seviye: "durdurur",
    baslik: yenidenBaslatma ? "Program Yeniden Başlatılmayı Bekliyor" : "Şirket Bakımda",
    neOldu: `${sirket ? sirket : ""}${sirket ? what : what.charAt(0).toLocaleUpperCase("tr-TR") + what.slice(1)}; bu sırada kayıt girilemez`,
    neden: yenidenBaslatma
      ? undo
        ? "Devir öncesi dosya program yeniden başlarken devreye girer; şimdi girilen kayıt o dosyada olmazdı"
        : "Yeni yıl dosyası program yeniden başlarken devreye girer; şimdi girilen kayıt o dosyada olmazdı"
      : undo
        ? "Devir geri alınırken şirketin dosyası devir öncesi yedekle değiştirilir; araya giren kayıt kaybolurdu"
        : "Devir şirketin verisini arşiv ve yeni yıl olarak ayırırken araya giren kayıt iki dosyadan birinde kaybolurdu",
    neYapmali: yenidenBaslatma
      ? ["Programın yeniden başlamasını bekleyin; kendiliğinden başlamazsa programı kapatıp yeniden açın", "Sonra kaydı yeniden girin"]
      : ["Birkaç dakika sonra yeniden deneyin", "Devrin durumunu Yıl Sonu Devri'nde izleyebilirsiniz"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: "Bu istekle hiçbir kayıt yazılmadı",
  });
}
// ---------- 2.5.2 D4c TUR 1 — DEVRİ GERİ AL'ın ret / durma / uyarı iletileri (tasarım notu docs/devir/2.5.2-DEVAM/d4c1-tasarim.md; DEVİR NEDEN DURDU — dört alan) ----------
// Ayrı katalog (tur 1 / tur 2 tabloları ve testleri aynen); D3'ün ileti taraması bu kataloğu da üretir (test/devir-d4c1-ileti.test.mjs — her kod, iletiDenetimi temiz, tablo adı yok).
const GERI_AL_GUVENCE = "Verileriniz değişmedi; şirket devirli hâlinde (arşiv ve yeni yıl dosyası aynen)";
const yearOf = value => (/^\d{4}$/.test(String(value || "")) ? String(value) : "");
const DEVIR_GERI_AL_NEDENLERI = Object.freeze({
  // Başlatma redleri (bakım açılmaz, yedek alınmaz).
  "arsiv-yok": ({ yil = "" } = {}) => ({
    baslik: "Geri Alınacak Devir Yok",
    neOldu: `Bu şirkette ${yearOf(yil) ? `${yearOf(yil)} yılına ait ` : ""}geri alınabilecek bir yıl sonu devri bulunamadı`,
    neden: "Devri Geri Al yalnız yapılmış bir devrin arşivi kayıtlıyken çalışır",
    neYapmali: ["Yıl Sonu Devri'nde şirketin devir geçmişini ve arşivlerini kontrol edin", "Başka bir şirketin devrini geri almak istiyorsanız o şirketi seçin"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: "Verileriniz değişmedi",
  }),
  "son-devir-degil": ({ yil = "", sonYil = "" } = {}) => {
    const eski = yearOf(yil) ? `${yearOf(yil)} yılının devri` : "önceki bir yılın devri";
    const son = yearOf(sonYil) ? `${yearOf(sonYil)} yılının` : "son yılın";
    return {
      baslik: "Yalnız Son Devir Geri Alınır",
      neOldu: `${eski.charAt(0).toLocaleUpperCase("tr-TR")}${eski.slice(1)} geri alınmak istendi; şirketin son devri ${yearOf(sonYil) ? `${yearOf(sonYil)} yılına ait` : "daha sonraki bir yıla ait"}`,
      neden: `Devirler zincir hâlindedir: ${son} açılışları önceki devrin sonucuna dayanır; önceki bir devir geri alınırsa sonraki yılın arşivi dayanaksız kalır`,
      neYapmali: [`Önce ${son} devrini geri alın`, `Sonra gerekiyorsa ${eski}ni geri alın`],
      nereye: DEVIR_TARGETS.yilSonuDevri,
      guvence: "Verileriniz değişmedi",
    };
  },
  "devir-tutarsiz": ({ yil = "" } = {}) => ({
    baslik: "Devir Kaydı Tutarsız",
    neOldu: `${yearOf(yil) ? `${yearOf(yil)} arşivinin` : "Arşivin"} kaydı ile şirketin çalışma dosyasındaki devir bilgisi birbirini tutmuyor`,
    neden: "Hangi devrin geri alınacağı kesin bilinmeden geri alma yapılırsa yılın kayıtları iki dosyada birden ya da hiçbirinde görünebilir",
    neYapmali: ["Yönetim › Yedekler › Devir Yedekleri'nde arşivi “Doğrula” ile denetleyin", "Sorun sürerse bu iletiyi destek ekibine iletin"],
    nereye: DEVIR_TARGETS.devirYedekleri,
    guvence: "Verileriniz değişmedi",
  }),
  "yedek-yok": ({ yil = "" } = {}) => ({
    baslik: "Devir Öncesi Yedek Bulunamadı",
    neOldu: `${yearOf(yil) ? `${yearOf(yil)} devrinden` : "Devirden"} önce alınan kalıcı yedek yedek klasöründe bulunamadı (silinmiş, taşınmış ya da adı değiştirilmiş olabilir)`,
    neden: "Devri Geri Al şirketi devirden önceki yedeğe döndürür; o yedek olmadan geri alma yapılamaz",
    neYapmali: ["Yönetim › Yedekler › Devir Yedekleri'nde “Devir Öncesi” yedeğin listede olup olmadığına bakın", "Yedek klasörünü taşıdıysanız eski yerine geri koyun ve yeniden deneyin"],
    nereye: DEVIR_TARGETS.devirYedekleri,
    guvence: "Verileriniz değişmedi",
  }),
  "yedek-bozuk": ({ yil = "", eksik = 0, degismis = 0, fazla = 0, durum = "" } = {}) => ({
    baslik: "Devir Öncesi Yedek Bozuk",
    neOldu: `${yearOf(yil) ? `${yearOf(yil)} devrinden` : "Devirden"} önce alınan yedek ${durum === "yarim" ? "yarım kalmış (yazımı tamamlanmamış)" : `denetimden geçmedi${eksik || degismis || fazla ? ` (${[eksik ? `${countText(eksik)} dosya eksik` : "", degismis ? `${countText(degismis)} dosya değişmiş` : "", fazla ? `${countText(fazla)} fazladan dosya` : ""].filter(Boolean).join(", ")})` : ""}`}`,
    neden: "Bozuk yedekten geri dönülürse devirden önceki kayıtlar eksik ya da yanlış gelir; geri alma yapılmadı",
    neYapmali: ["Yönetim › Yedekler › Devir Yedekleri'nde yedeği “Doğrula” ile denetleyin", "Yedeği başka bir kopyadan geri koyabiliyorsanız koyun ve yeniden deneyin", "Sorun sürerse destek ekibine haber verin"],
    nereye: DEVIR_TARGETS.devirYedekleri,
    guvence: "Verileriniz değişmedi",
  }),
  "yedek-baska": ({ yil = "", neden: why = "", sirket = "" } = {}) => ({
    baslik: "Yedek Bu Devrin Değil",
    neOldu: why === "sirket"
      ? `Devir öncesi yedek olarak bulunan dosya başka bir şirkete ait${sirket.replace(/[·\s]/g, "") ? ` (${sirket})` : ""}`
      : why === "sonra"
        ? `Devir öncesi yedek olarak bulunan dosya ${yearOf(yil) ? `${yearOf(yil)} ` : ""}devrinden sonra alınmış`
        : `Bulunan yedek ${yearOf(yil) ? `${yearOf(yil)} yılının ` : ""}geri alınacak devrine ait değil (başka bir devrin ya da arşivlerle uyuşmayan bir yedek)`,
    neden: "Yanlış yedeğe dönülürse yılın kayıtları hiçbir dosyada görünmeyebilir ya da iki kez sayılır; geri alma yapılmadı",
    neYapmali: ["Yönetim › Yedekler › Devir Yedekleri'nde bu devirden hemen önce alınan “Devir Öncesi” yedeği kontrol edin", "Sorun sürerse bu iletiyi destek ekibine iletin"],
    nereye: DEVIR_TARGETS.devirYedekleri,
    guvence: "Verileriniz değişmedi",
  }),
  "onay-eksik": ({ kod = "", sozcuk = "GERİ AL" } = {}) => ({
    baslik: "Onay Eksik",
    neOldu: `Devri geri almak için şirket kodu${kod ? ` (${kod})` : ""} ve “${sozcuk}” sözcüğü eksik ya da yanlış yazıldı`,
    neden: "Devri Geri Al devirden sonra girilen kayıtları çalışma dosyasından çıkarır; yanlışlıkla başlatılmasın diye iki onay istenir",
    neYapmali: [`Şirket kodunu${kod ? ` (${kod})` : ""} ve “${sozcuk}” sözcüğünü yazın`, "Parolanızı girip yeniden onaylayın"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: "Verileriniz değişmedi",
  }),
  "gerekce-eksik": () => ({
    baslik: "Gerekçe Yazılmadı",
    neOldu: "Devri geri almanın gerekçesi yazılmadı",
    neden: "Geri alma şirketin bütün yılını etkiler; gerekçe işlem geçmişine yazılır",
    neYapmali: ["Gerekçe alanına devri neden geri aldığınızı kısaca yazın", "Yeniden onaylayın"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: "Verileriniz değişmedi",
  }),
  parola: () => ({
    baslik: "Parola Doğrulanamadı",
    neOldu: "Girilen parola oturum açan yöneticinin parolasıyla eşleşmedi",
    neden: "Devri Geri Al yalnız parolasını doğrulayan yönetici tarafından yapılır",
    neYapmali: ["Kendi parolanızı yeniden yazın", "Parolanızı hatırlamıyorsanız Yönetim › Kullanıcılar'dan sıfırlatın"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: "Verileriniz değişmedi",
  }),
  "ikinci-onay": ({ sayi = 0, onayli = null, tablolar = [], yil = "" } = {}) => ({
    baslik: "Devirden Sonra Kayıt Girilmiş",
    neOldu: `${yearOf(yil) ? `${yearOf(yil)} devrinden` : "Devirden"} sonra şirkette ${countText(sayi)} kayıt girildi ya da değişti${tablolar.length ? ` (${listText(tablolar.slice(0, 5).map(row => `${row.ad} ${countText((row.eklenen || 0) + (row.degisen || 0) + (row.silinen || 0))}`))}${tablolar.length > 5 ? ` ve ${countText(tablolar.length - 5)} tür daha` : ""})` : ""}${onayli !== null && onayli !== undefined && Number(onayli) !== Number(sayi) ? `; onayladığınız sayı ${countText(onayli)} idi` : ""}`,
    neden: "Geri alma şirketi devirden önceki yedeğe döndürür; bu kayıtlar çalışma dosyasından çıkar (geri almadan önce alınan “Devri Geri Al Öncesi” yedeğinde durur), bu yüzden ikinci onay gerekiyor",
    neYapmali: ["Kayıtların listesini ve sayısını inceleyin", `Kaybolmasını kabul ediyorsanız ${countText(sayi)} sayısıyla ikinci kez onaylayın`, "Kabul etmiyorsanız geri almayı bırakın; kayıtları gerekirse yeni yılda düzeltin"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: "Verileriniz değişmedi",
  }),
  "geri-al-suruyor": ({ sirket = "" } = {}) => ({
    baslik: "Başka Bir Devir İşlemi Sürüyor",
    neOldu: `${sirket ? `“${sirket}” şirketinde ` : ""}şu anda bir yıl sonu devri ya da devri geri alma sürüyor`,
    neden: "Aynı anda yalnız bir devir işlemi yapılır; iki işlem aynı yedek ve dosya işlemlerini paylaşır",
    neYapmali: ["Süren işlemin bitmesini bekleyin", "Bitince devri geri almayı yeniden başlatın"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: "Verileriniz değişmedi",
  }),
  "bekleyen-geri-yukleme": ({ hazirlayan = "", an = "" } = {}) => {
    const stamp = localStamp(an);
    const detail = [hazirlayan ? `hazırlayan ${hazirlayan}` : "", stamp.gun ? `${stamp.gun} saat ${stamp.saat}` : ""].filter(Boolean).join(", ");
    return {
      baslik: "Bekleyen Geri Yükleme Var",
      neOldu: `İlk şirkette (001) program yeniden başlayınca uygulanacak bir yedekten geri yükleme ya da devir bekliyor${detail ? ` (${detail})` : ""}`,
      neden: "Devri Geri Al da ilk şirketin dosyasını program yeniden başlarken değiştirir; ikisi birlikte hazırlanırsa biri öbürünü ezer, bu yüzden geri alma başlatılmadı",
      neYapmali: ["Bekleyen işi istiyorsanız programı yeniden başlatın; istemiyorsanız Yönetim › Yedekler'de bekleyen geri yüklemeyi iptal edin", "Sonra devri geri almayı yeniden başlatın"],
      nereye: DEVIR_TARGETS.yedekler,
      guvence: "Verileriniz değişmedi",
    };
  },
  // Bakımda (kip açıldıktan sonra) durma nedenleri — geri yükleme olmadan önce: canlı aynen.
  "yedek-alinamadi": ({ neden: why = "" } = {}) => ({
    baslik: "Geri Al Öncesi Yedek Alınamadı",
    neOldu: `Devri geri almadan önce alınması zorunlu “Devri Geri Al Öncesi” yedeği alınamadı${why ? ` (${why})` : ""}`,
    neden: "Bu yedek devirden sonra girilen kayıtların tek kopyasıdır; o olmadan geri alma yapılmaz",
    neYapmali: [zorunluYedekAdimi(why), "Devri geri almayı yeniden başlatın"],
    nereye: DEVIR_TARGETS.devirYedekleri,
    guvence: GERI_AL_GUVENCE,
  }),
  "disk-dolu": ({ gerekBayt = 0, bosBayt = null } = {}) => ({
    baslik: "Diskte Yer Yok",
    neOldu: gerekBayt
      ? `Devri geri almak için diskte en az ${fileSize(gerekBayt)} boş yer gerekiyor${bosBayt !== null && bosBayt !== undefined ? `, ${fileSize(bosBayt)} var` : ""}`
      : "Devri geri alma hazırlanırken diskte yer kalmadı",
    neden: "Geri alma devir öncesi yedeği hazırlamak ve şirketin şu anki dosyasının güvenlik kopyasını almak için yer ister; yer yetmezse yarım kalır, bu yüzden başlatılmadı",
    neYapmali: ["Programın kurulu olduğu diskte yer açın", "Devri geri almayı yeniden başlatın"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: GERI_AL_GUVENCE,
  }),
  "kayit-degisti": ({ sayi = 0, onayli = 0 } = {}) => ({
    baslik: "Onaydan Sonra Kayıt Girildi",
    neOldu: `İkinci onayda ${countText(onayli)} kayıt sayılmıştı; geri alma başlarken devirden sonra girilen kayıt sayısı ${countText(sayi)}`,
    neden: "Onayladığınızdan farklı sayıda kaydın kaybolmasına izin verilmez; geri alma yapılmadı",
    neYapmali: ["Devri Geri Al penceresini yeniden açıp yeni sayıyı inceleyin", "Kabul ediyorsanız yeni sayıyla yeniden onaylayın"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: GERI_AL_GUVENCE,
  }),
  "kilitli-dosya": () => ({
    baslik: "Dosya Kullanımda",
    neOldu: "Şirketin veri dosyası değiştirilirken dosya başka bir program (ör. virüs tarayıcısı, yedekleme ya da eşitleme programı) tarafından kullanılıyordu; program birkaç kez bekleyip yeniden denedi",
    neden: "Dosya serbest kalmadan geri alma güvenle tamamlanamaz; geri alma yapılmadı",
    neYapmali: ["Veri klasörünü tarayan ya da eşitleyen programları kapatın ya da bu klasörü onların dışında bırakın", "Devri geri almayı yeniden başlatın"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: GERI_AL_GUVENCE,
  }),
  kesinti: () => ({
    baslik: "Devri Geri Alma Yarıda Kesildi",
    neOldu: "Devri geri alma, şirketin dosyası değişmeden önce beklenmedik biçimde durdu (program kapandı ya da bilgisayar yeniden başladı)",
    neden: "Yarım kalan geri alma uygulanmaz; şirket devirli hâlinde bırakıldı",
    neYapmali: ["Programı açık tutup devri geri almayı yeniden başlatın", "Sorun sürerse destek ekibine haber verin"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: GERI_AL_GUVENCE,
  }),
  beklenmeyen: () => ({
    baslik: "Devri Geri Alma Tamamlanamadı",
    neOldu: "Devri geri alırken, şirketin dosyası değişmeden önce beklenmeyen bir sorun çıktı",
    neden: "Sonucu bilinmeyen geri alma uygulanmaz",
    neYapmali: ["Devri geri almayı yeniden başlatın", "Sorun sürerse Mutabakat Testi'ni çalıştırın ve sonucunu destek ekibine iletin"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: GERI_AL_GUVENCE,
  }),
  "acilista-uygulanamadi": ({ yil = "" } = {}) => ({
    baslik: "Devri Geri Alma Program Açılırken Uygulanamadı",
    neOldu: `İlk şirketin (001) ${yearOf(yil) ? `${yearOf(yil)} ` : ""}devrini geri alma program açılırken uygulanamadı (program o sırada güncelleniyor, geri alma yarıda kesilmiş ya da hazırlanan dosya okunamıyor olabilir)`,
    neden: "Yarım geri alma uygulanmaz; şirket devirli hâliyle açıldı",
    neYapmali: ["Yıl Sonu Devri'nde devri geri almayı yeniden başlatın", "Sorun sürerse destek ekibine haber verin"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: GERI_AL_GUVENCE,
  }),
  // 2.5.4 (3.4): sonuç ne kayıttan ne bellekten okunabildi — 'geri alındı' DENMEZ, nereden bakılacağı söylenir (güvence yazılmaz: şirketin hâli bilinmiyor).
  "sonuc-okunamadi": ({ yil = "" } = {}) => {
    const year = yearOf(yil);
    return {
      baslik: "Geri Almanın Sonucu Okunamadı",
      neOldu: `${year ? `${year} yılının devrini` : "Devri"} geri alma işinin sonucu okunamadı (program yeniden başlamış olabilir)`,
      neden: "Sonucu okunmadan devrin geri alındığı söylenemez",
      neYapmali: [`Yıl Sonu Devri'nin Durum kutusunda ${year ? `${year} yılının` : "son devredilen yılın"} arşiv listesinde olup olmadığına bakın`, "Listede değilse devir geri alınmıştır; listedeyse devri geri almayı yeniden başlatın", "Emin olamazsanız destek ekibine haber verin"],
      nereye: DEVIR_TARGETS.yilSonuDevri,
      guvence: "",
    };
  },
  // Uyarı / bilgi (geri alma UYGULANDI).
  "yeniden-baslatma": ({ sirket = "", yil = "", istendi = false } = {}) => ({
    seviye: "uyarir",
    baslik: "Program Yeniden Başlatılacak",
    neOldu: `${sirket ? `“${sirket}” şirketinin ` : "Şirketin "}${yearOf(yil) ? `${yearOf(yil)} ` : ""}devrini geri alma hazırlandı; devir öncesi dosya program yeniden başlarken devreye girer`,
    neden: "İlk şirketin (001) dosyası kullanıcı ve oturum bilgileriyle birlikte tutulduğu için çalışırken değiştirilemez; yeniden başlatmaya kadar bu şirkette kayıt girilemez",
    neYapmali: istendi
      ? ["Program birkaç saniye içinde kendiliğinden yeniden başlayacak; sonra yeniden giriş yapın", "Açılışta Mutabakat Testi'ni çalıştırın"]
      : ["Programı kapatıp yeniden açın (bu kurulumda program kendiliğinden yeniden başlayamıyor)", "Açılışta Mutabakat Testi'ni çalıştırın"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
  }),
  "arsiv-tasinamadi": ({ yil = "" } = {}) => ({
    seviye: "uyarir",
    baslik: "Arşiv Klasörü Taşınamadı",
    neOldu: `Devir geri alındı; ${yearOf(yil) ? `${yearOf(yil)} ` : ""}arşivinin klasörü kaldırılmış arşivlere taşınamadı (dosya başka bir programca kullanılıyor olabilir)`,
    neden: "Arşivin kaydı kaldırıldı, klasör yerinde kaldı; program onu kayıtsız arşiv olarak gösterir ve bir sonraki devirde kaldırılmış arşivlere taşır",
    neYapmali: ["Veri klasörünü kullanan programları kapatın", "Yönetim › Yedekler › Devir Yedekleri'nde kayıtsız arşivi görebilirsiniz; ayrıca bir şey yapmanız gerekmez"],
    nereye: DEVIR_TARGETS.devirYedekleri,
  }),
  "eksik-dosya": ({ adet = 0 } = {}) => ({
    seviye: "uyarir",
    baslik: "Bazı Belgeler Tamamlanamadı",
    neOldu: `Devir geri alındı; devir öncesi yedekten tamamlanması gereken ${countText(adet)} belge ya da mesaj arşivi dosyası kopyalanamadı`,
    neden: "Bu dosyalar devirden sonra silinmiş olabilir; kayıtları onları gösterir ama dosyası açılmaz",
    neYapmali: ["Yönetim › Yedekler › Devir Yedekleri'ndeki “Devir Öncesi” yedeği “Doğrula” ile denetleyin", "Sorun sürerse destek ekibine haber verin"],
    nereye: DEVIR_TARGETS.devirYedekleri,
  }),
  "tamamlanmasi-acilista": ({ yil = "" } = {}) => ({
    seviye: "uyarir",
    baslik: "Geri Alma Program Açılırken Tamamlanacak",
    neOldu: `Devir geri alındı (şirket devir öncesi dosyasına döndü); ${yearOf(yil) ? `${yearOf(yil)} ` : ""}arşivinin kaydı kaldırılırken bir sorun çıktı`,
    neden: "Arşivin kaydı program bir sonraki açılışında kaldırılır; o zamana kadar arşiv listede görünebilir",
    neYapmali: ["Programı yeniden başlatın", "Açılışta Yıl Sonu Devri'nde arşivin kalktığını kontrol edin"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
  }),
});
/** Geri Al'ın ileti kodları (durdurur + uyarır). */
export const DEVIR_GERI_AL_KODLARI = Object.freeze(Object.keys(DEVIR_GERI_AL_NEDENLERI));
/** Geri Al'ın uyarı / bilgi iletileri (geri alma uygulandı). */
export const DEVIR_GERI_AL_UYARILARI = Object.freeze(["yeniden-baslatma", "arsiv-tasinamadi", "eksik-dosya", "tamamlanmasi-acilista"]);
/** Geri Al'ın nedeni → dört alanlı ileti. Bilinmeyen kod → "beklenmeyen". */
export function devirGeriAlIletisi(kod, ayrinti = {}) {
  const key = Object.hasOwn(DEVIR_GERI_AL_NEDENLERI, kod) ? kod : "beklenmeyen";
  return devirIletisi({ kod: `geri-al:${key}`, seviye: "durdurur", ...DEVIR_GERI_AL_NEDENLERI[key](ayrinti || {}) });
}

// ---------- 2.5.2 D4c TUR 2 — DEVRİ YENİLE (DEVİR NEDEN DURDU: dört alan; iç kod / İngilizce / ISO tarih yok) ----------
const YENILE_GUVENCE = "Şirketin verisi ve arşivi değişmedi; düzeltme oturumunda yaptıklarınız uygulanmadı";
const kalemNedeni = row => {
  // 2.5.4: iade faturasının ve çekin / senedin bağı tutarsızdır; tutarı olan kayıt varsa o yazılır, yoksa tutar yazılmaz ('kayıt 0,00 TL' bir şey söylemiyordu).
  const satirlar = row.satirlar || [];
  const ilk = satirlar.find(item => item.minor) || satirlar.find(item => item.tablo !== "invoices") || satirlar[0];
  // 2.5.2 D4c TUR 4 — İş 7 (BM-D5T3-1 (4)): kalem carinin adı ve belgenin numarasıyla başlar (aynı adlı iki cari belge no ile ayrışır); alanlar yoksa (eski iş kaydı) cümle AYNEN.
  const kim = [row.cariAd || "", row.belgeNo ? `${row.belgeNo} numaralı belge` : ""].filter(Boolean).join(", ");
  const ad = ilk && (ilk.tablo === "invoice_offsets" ? "mahsup" : ilk.tablo === "invoices" ? "iade faturası" : ilk.tablo === "cheque_events" ? "çek / senet" : ilk.tur === "in" ? "tahsilat" : ilk.tur === "out" ? "ödeme" : "kayıt");
  const tutar = ["invoices", "cheque_events"].includes(ilk?.tablo) && !row.bagliMinor ? "" : ` ${tlText(row.bagliMinor)}`;
  const kayit = `${kim ? `${kim} — ` : ""}${ilk ? `${dayText(ilk.tarih) || "tarihsiz"} tarihli ${ad}${tutar}` : `bağlı kayıtlar${tutar}`}`;
  if (row.neden === "kalem-yok") return `${kayit}: bağlı olduğu devir kalemi düzeltmeden sonra kalmıyor (önceki tutar ${tlText(row.eskiMinor || 0)})`;
  if (row.neden === "cari-degisti") return `${kayit}: bağlı olduğu devir kalemi düzeltmede başka bir cariye geçiyor`;
  return `${kayit}, düzeltilen kalem ${tlText(row.yeniMinor || 0)} (önceki ${tlText(row.eskiMinor || 0)})`;
};
const KART_DUZELTMESI = "bu kartın taksitlerini azaltan düzeltmeyi (iade, iptal, taksitleri yeniden dağıtma, kartı silme)";
const TASINAN = { evrak: "yeni yıla taşınan açık çek / senet", supheli: "yeni yıla taşınan şüpheli alacak", pos: "bankaya geçmemiş POS satışı", tablo: "yeni yılda da duran kayıt" };
// 2.5.4 yenile (DEVİR NEDEN DURDU): durak kaydın adıyla, tutarıyla ve günüyle yazılır.
const posSatislari = kalemler => {
  const rows = kalemler.flatMap(row => row.satislar || []);
  const adet = kalemler.reduce((sum, row) => sum + (row.satislar ? Number(row.adet) || 0 : 0), 0);
  if (!rows.length) return "";
  const list = rows.map(row => `${dayText(row.tarih)} tarihli ${tlText(row.minor)} POS satışı (${row.cari ? `cari “${row.cari}”, ` : ""}bankaya geçiş günü ${dayText(row.valor) || "belli değil"})`);
  return `: ${listText(list)}${adet > rows.length ? ` ve ${countText(adet - rows.length)} satış daha` : ""}`;
};
// 2.5.5: düzeltmenin dokunduğu kayıtlar adıyla (renew.mjs namedRecords): “ABC Ltd” carisinin 05.01.2027 tarihli 500,00 TL tahsilatı. [carili ad, carisiz ad].
const KAYIT_ADI = Object.freeze({
  in: ["tahsilatı", "tahsilat"], out: ["ödemesi", "ödeme"], debt: ["Borç Yaz kaydı", "Borç Yaz kaydı"], credit: ["Alacak Yaz kaydı", "Alacak Yaz kaydı"], offset: ["mahsubu", "mahsup"],
  "plan-in": ["taksit tahsilatı", "taksit tahsilatı"], "plan-out": ["taksit iadesi", "taksit iadesi"], plan: ["taksit kartı", "taksit kartı"], doubtful: ["şüpheli alacağı", "şüpheli alacak"],
  sale: ["satış faturası", "satış faturası"], purchase: ["alış faturası", "alış faturası"], sale_return: ["satıştan iadesi", "satıştan iade"], purchase_return: ["alıştan iadesi", "alıştan iade"],
  cheque: ["çeki", "çek"], note: ["senedi", "senet"], payment: ["kayıt tahsilatı", "kayıt tahsilatı"], "stock-in": ["stok girişi", "stok girişi"], "stock-out": ["stok çıkışı", "stok çıkışı"],
  "cash-in": ["kasa girişi", "kasa girişi"], "cash-out": ["kasa çıkışı", "kasa çıkışı"], voucher: ["muhasebe fişi", "muhasebe fişi"], bank: ["banka işlemi", "banka işlemi"],
});
const kayitAdi = row => {
  const evrak = row.tur === "cheque" || row.tur === "note";
  const [own, plain] = KAYIT_ADI[row.tur] || ["kaydı", "kayıt"];
  const gun = evrak && row.vade ? `${dayText(row.vade)} vadeli ` : dayText(row.gun) ? `${dayText(row.gun)} tarihli ` : "";
  return `${row.cari ? `“${row.cari}” carisinin ` : ""}${gun}${tlText(row.minor)} ${row.cari ? own : plain}${row.no ? ` (no ${row.no})` : row.ad ? ` (“${row.ad}”)` : ""}`;
};
/** ": a, b ve N kayıt daha" — en çok beş kayıt adıyla; adı bilinmiyorsa boş (sayı cümlede). */
const kayitListesi = (kayitlar, adet) => {
  const list = kayitlar.slice(0, 5).map(kayitAdi);
  if (!list.length) return "";
  return `: ${adet > list.length ? `${list.join(", ")} ve ${countText(adet - list.length)} kayıt daha` : listText(list)}`;
};
const tasinanKayitlar = kalemler => {
  const evrak = kalemler.filter(row => row.tur !== "supheli").flatMap(row => row.kayitlar || []);
  const supheli = kalemler.filter(row => row.tur === "supheli" || row.tablo === "doubtful_receivables").flatMap(row => row.kayitlar || []);
  const others = evrak.filter(row => row.tur !== "doubtful");
  const seen = new Set();
  const tek = rows => rows.filter(row => !seen.has(JSON.stringify(row)) && seen.add(JSON.stringify(row)));
  return [kayitListesi(tek(others), others.length).slice(2), supheli.length ? `şüphelide: ${kayitListesi(tek(supheli), 0).slice(2)}` : ""].filter(Boolean).join(" · ");
};
const KART_ADI = { plans: "taksit kartı", accounts: "cari kartı", stock_items: "ürün kartı", bank_accounts: "banka hesabı" };
const ikiYerdeAdlari = (adlar, adet) => {
  if (!adlar.length) return "";
  const names = adlar.map(row => `“${row.ad}” ${KART_ADI[row.tur] || "kartı"}${row.cari ? ` (cari “${row.cari}”)` : ""}`);
  const rest = adet - adlar.length;
  return rest > 0 ? `${names.join(", ")} ve ${countText(rest)} kart daha` : listText(names);
};
const kalkanTaksit = row => {
  const kart = `“${row.kart}” taksit kartı${row.cari ? ` (cari “${row.cari}”)` : ""}`;
  const bagli = (row.tahsilatlar || []).slice(0, 5).map(item => `${dayText(item.tarih)} günü ${tlText(item.minor)} ${item.evrak ? "çek / senet" : "tahsilat"}`);
  const fazla = (row.tahsilatlar || []).length - bagli.length;
  const ona = `yeni yılda ${listText(bagli)}${fazla > 0 ? ` ve ${countText(fazla)} tahsilat daha` : ""} bağlanmış`;
  return row.kartKalkiyor ? `${kart} düzeltme oturumunda kaldırılıyor, ama bu karta ${ona}` : `${kart}: ${dayText(row.vade)} vadeli ${tlText(row.tutarMinor)} taksit düzeltme oturumunda kalkıyor, ama bu taksite ${ona}`;
};
// 2.5.4: yeni yılda iadesi olan ve düzeltme oturumunda iptal edilen / düzenlenen / miktarından çok iade edilen fatura.
const miktarText = (miktar, birim) => `${QTY.format(Number(miktar) || 0)}${birim ? ` ${birim}` : ""}`;
const iadeliFatura = ({ no, tarih, cari, neden, iadeler = [], asan }) => {
  const fatura = `${dayText(tarih)} tarihli${no ? ` ${no} numaralı` : ""} fatura${cari ? ` (cari “${cari}”)` : ""}`;
  const list = iadeler.slice(0, 5).map(row => `${dayText(row.tarih)} tarihli${row.no ? ` ${row.no} numaralı` : ""} iade (${miktarText(row.miktar, row.birim)}${row.ad ? ` “${row.ad}”` : ""})`);
  const belgeler = `${listText(list)}${iadeler.length > list.length ? ` ve ${countText(iadeler.length - list.length)} iade daha` : ""}`;
  if (!asan) return `${fatura} düzeltme oturumunda ${neden === "iptal" ? "iptal edilmiş" : "düzenlenmiş"}, ama bu faturanın yeni yılda iadesi var: ${belgeler}`;
  return `${fatura}: ${asan.ad ? `“${asan.ad}” ` : ""}faturada ${miktarText(asan.faturada, asan.birim)}, önceki yılda iade edilen ${miktarText(asan.once, asan.birim)} (oturumda girdikleriniz dahil), yeni yılda iade edilen ${miktarText(asan.sonra, asan.birim)} — iadelerin toplamı faturayı aşıyor: ${belgeler}`;
};
const DEVIR_YENILE_NEDENLERI = Object.freeze({
  // 2.5.2 D4c TUR 3 (İş 1): 001'in Devri Yenile'si takasın 001 deseniyle (yeniden başlatmada uygulanır) — önceki "yenile-001" reddi kalktı.
  "bekleyen-hazirlik": () => ({
    baslik: "Bekleyen Başka Bir İşlem Var",
    neOldu: "İlk şirkette (001) program yeniden başlatılınca uygulanacak başka bir işlem (yedekten geri yükleme, devir ya da devri geri alma) bekliyor",
    neden: "İlk şirketin dosyası yalnız program yeniden başlarken değiştirilebilir; aynı anda iki değişiklik hazırlanırsa biri öbürünü bozar",
    neYapmali: ["Programı yeniden başlatın; bekleyen işlem uygulanınca Devri Yenile'yi yeniden başlatın", "Bekleyen işlem bir geri yüklemeyse ve istemiyorsanız Yönetim › Yedekler'den vazgeçebilirsiniz"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: "Verileriniz değişmedi",
  }),
  "yeniden-baslatma": ({ sirket = "", yil = "", istendi = false } = {}) => ({
    seviye: "uyarir",
    baslik: "Program Yeniden Başlatılacak",
    neOldu: `${sirket ? `“${sirket}” şirketinin ` : "Şirketin "}${yearOf(yil) ? `${yearOf(yil)} yılı ` : ""}devri yenilendi; düzeltilmiş arşiv yerine kondu, düzeltilmiş açılışlarla yeni yıl dosyası program yeniden başlarken devreye girer`,
    neden: "İlk şirketin (001) dosyası kullanıcı ve oturum bilgileriyle birlikte tutulduğu için çalışırken değiştirilemez; yeniden başlatmaya kadar bu şirkette kayıt girilemez",
    neYapmali: istendi
      ? ["Program birkaç saniye içinde kendiliğinden yeniden başlayacak; sonra yeniden giriş yapın", "Açılışta Devir Raporu'nu inceleyin ve Mutabakat Testi'ni çalıştırın"]
      : ["Programı kapatıp yeniden açın (bu kurulumda program kendiliğinden yeniden başlayamıyor)", "Açılışta Devir Raporu'nu inceleyin ve Mutabakat Testi'ni çalıştırın"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: "Program yeniden başlayana kadar şirketin dosyası yenilemeden önceki hâlinde; yenilemeden önce alınan yedek Yönetim › Yedekler › Devir Yedekleri'nde",
  }),
  // Durum yanıtı (Yıl Sonu Devri › Devri Yenile düğmesinin nedeni): 001'de yenileme / devir / geri alma hazırlandı, yeniden başlatma bekleniyor.
  // bekleyen (2.5.4): bekleyen işin türü — Devri Geri Al'da Devir Raporu yoktur; sonuç Yıl Sonu Devri'nin Durum kutusunda yazar.
  "yeniden-baslatma-bekliyor": ({ sirket = "", bekleyen = "" } = {}) => ({
    seviye: "uyarir",
    baslik: "Program Yeniden Başlatılınca Uygulanacak",
    neOldu: `${sirket ? `“${sirket}” şirketinde` : "Bu şirkette"} hazırlanmış bir yıl sonu devri işlemi program yeniden başlatılınca uygulanacak`,
    neden: "İlk şirketin (001) dosyası yalnız program yeniden başlarken değiştirilebilir; o zamana kadar yeni bir devir işlemi başlatılamaz",
    neYapmali: ["Programı yeniden başlatın", bekleyen === "devri-geri-al" ? "Açılışta Yıl Sonu Devri'nde geri almanın sonucunu kontrol edin" : "Açılışta Yıl Sonu Devri'nde sonucu ve Devir Raporu'nu kontrol edin"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: "Şirketin dosyası program yeniden başlayana kadar değişmez",
  }),
  // Açılışta 001'in yenileme hazırlığı uygulanamadı (app.mjs — devir.lastSwap): şirket ve arşiv yenilemeden önceki çiftte.
  "hazirlik-uygulanmadi": ({ yil = "" } = {}) => ({
    baslik: "Devri Yenileme Program Açılırken Uygulanamadı",
    neOldu: `İlk şirketin (001) ${yearOf(yil) ? `${yearOf(yil)} yılı ` : ""}devrinin yenilemesi program açılırken uygulanamadı (yenileme yarıda kesilmiş, program o sırada güncelleniyor ya da hazırlanan dosya okunamıyor olabilir)`,
    neden: "Yarım yenileme uygulanmaz; şirket ve arşiv yenilemeden önceki hâline döndü, düzeltme oturumunda yaptıklarınız uygulanmadı",
    neYapmali: ["Yıl Sonu Devri'nde Devri Yenile'yi yeniden başlatıp düzeltmeleri yeniden girin", "Sorun sürerse destek ekibine haber verin"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: "Şirketin verisi ve arşivi yenilemeden önceki hâlinde; yenilemeden önce alınan yedek Yönetim › Yedekler › Devir Yedekleri'nde",
  }),
  "arsiv-yok": ({ yil = "" } = {}) => ({
    baslik: "Yenilenecek Devir Yok",
    neOldu: `Bu şirkette ${yearOf(yil) ? `${yearOf(yil)} yılına ait ` : ""}yenilenebilecek bir yıl sonu devri bulunamadı`,
    neden: "Devri Yenile yalnız yapılmış bir devrin arşivi kayıtlıyken çalışır",
    neYapmali: ["Yıl Sonu Devri'nde şirketin devir geçmişini ve arşivlerini kontrol edin"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: "Verileriniz değişmedi",
  }),
  "son-devir-degil": ({ yil = "", sonYil = "" } = {}) => ({
    baslik: "Yalnız Son Devir Yenilenir",
    neOldu: `${yearOf(yil) ? `${yearOf(yil)} yılının devri` : "Önceki bir yılın devri"} yenilenmek istendi; şirketin son devri ${yearOf(sonYil) ? `${yearOf(sonYil)} yılına ait` : "daha sonraki bir yıla ait"}`,
    neden: "Sonraki yılın açılışları önceki devrin sonucuna dayanır; önceki bir devir yenilenirse sonraki yılın arşivi dayanaksız kalır",
    neYapmali: ["Düzeltmeyi son devredilen yılda yapın ya da düzeltme kaydıyla girin"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: "Verileriniz değişmedi",
  }),
  "devir-tutarsiz": ({ yil = "" } = {}) => ({
    baslik: "Devir Kaydı Tutarsız",
    neOldu: `${yearOf(yil) ? `${yearOf(yil)} arşivinin` : "Arşivin"} kaydı ile şirketin çalışma dosyasındaki devir bilgisi birbirini tutmuyor`,
    neden: "Hangi devrin yenileneceği kesin bilinmeden yenileme yapılırsa yılın kayıtları iki dosyada birden ya da hiçbirinde görünebilir",
    neYapmali: ["Yönetim › Yedekler › Devir Yedekleri'nde arşivi “Doğrula” ile denetleyin", "Sorun sürerse bu iletiyi destek ekibine iletin"],
    nereye: DEVIR_TARGETS.devirYedekleri,
    guvence: "Verileriniz değişmedi",
  }),
  "devir-suruyor": ({ sirket = "" } = {}) => ({
    baslik: "Başka Bir Devir İşlemi Sürüyor",
    neOldu: `${sirket ? `“${sirket}” şirketinde` : "Bu kurulumda"} bir devir, devri geri alma ya da devri yenileme işlemi sürüyor`,
    neden: "Aynı anda yalnız bir devir işlemi yapılır",
    neYapmali: ["Süren işlemin bitmesini bekleyin", "Sonra Devri Yenile'yi yeniden başlatın"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: "Verileriniz değişmedi",
  }),
  "uyari-onayi": () => ({
    baslik: "Uyarı Onaylanmadı",
    neOldu: "Devri Yenile uyarısı onaylanmadan başlatılmak istendi",
    neden: "Bu yılın beyannamesi verildiyse ya da e-Defter beratı yüklendiyse burada yapacağınız düzeltme yasal defterinizi ve beyannamenizi değiştirmez; düzeltme beyannamesi gerekebilir",
    neYapmali: ["Uyarıyı okuyup onay kutusunu işaretleyin", "Mali müşavirinizle görüşün"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: "Verileriniz değişmedi",
  }),
  "ikinci-onay": ({ yil = "" } = {}) => ({
    baslik: "İkinci Onay Gerekli",
    neOldu: `${yearOf(yil) ? `${yearOf(yil)} yılının` : "Bu yılın"} yıllık beyan dönemi geçti (${yearOf(yil) ? `30.04.${Number(yil) + 1}` : "30 Nisan"} sonrası)`,
    neden: "Beyan dönemi geçmiş bir yılın düzeltmesi verilmiş beyannameyi ve e-Defteri değiştirmez; ikinci kez onaylanmadan başlamaz",
    neYapmali: ["Mali müşavirinizle görüşün", "Düzeltmeye devam edecekseniz ikinci onay kutusunu da işaretleyin"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: "Verileriniz değişmedi",
  }),
  "gerekce-eksik": () => ({
    baslik: "Gerekçe Eksik",
    neOldu: "Devri Yenile gerekçe yazılmadan başlatılmak istendi",
    neden: "Devrin neden yenilendiği denetim izine ve Devir Raporu'na yazılır; en az üç harflik bir gerekçe gerekir",
    neYapmali: ["Gerekçe kutusuna düzeltmenin nedenini yazın (ör. Aralık faturasının tutarı yanlış girilmiş)"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: "Verileriniz değişmedi",
  }),
  "kural-farki": ({ yil = "" } = {}) => ({
    baslik: "Arşivin Defter Kuralı Farklı",
    neOldu: `${yearOf(yil) ? `${yearOf(yil)} arşivi` : "Arşiv"} programın şimdiki defter kuralından farklı bir kuralla dondurulmuş`,
    neden: "Devri yenilemek arşivi şimdiki kuralla yeniden üretir; eski kuralla dondurulmuş defter sessizce değişirdi",
    neYapmali: ["Düzeltmeyi yeni yılda düzeltme kaydıyla girin", "Sorun sürerse bu iletiyi destek ekibine iletin"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: "Verileriniz değişmedi",
  }),
  "sema-farki": () => ({
    baslik: "Devir Kaynağı Eski Sürümde",
    neOldu: "Devrin kaynak dosyası programın daha eski bir sürümünde alınmış",
    neden: "Düzeltme oturumu kaynak dosyayı programın sürümüne taşımadan açılamaz; bu sürümde bu taşıma yapılmıyor",
    neYapmali: ["Düzeltmeyi yeni yılda düzeltme kaydıyla girin", "Sorun sürerse bu iletiyi destek ekibine iletin"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: "Verileriniz değişmedi",
  }),
  // 2.5.5 (DEVİR NEDEN DURDU): zorunlu yedek yazılamadı (disk dolu, dosya kullanılıyor, klasöre yazılamıyor) — önceden 'Beklenmeyen Hata' deniyordu.
  "yedek-alinamadi": ({ neden: why = "" } = {}) => ({
    baslik: "Devri Yenile Öncesi Yedek Alınamadı",
    neOldu: `Devri yenilemeden önce alınması zorunlu “Devri Yenile Öncesi” yedeği alınamadı${why ? ` (${why})` : ""}`,
    neden: "Yenileme arşivi ve yeni yılı yeniden üretir; bu yedek olmadan önceki hâle dönülemez, bu yüzden başlatılmadı",
    neYapmali: [zorunluYedekAdimi(why), "Devri Yenile'yi yeniden başlatın"],
    nereye: DEVIR_TARGETS.devirYedekleri,
    guvence: "Şirketin verisi ve arşivi değişmedi",
  }),
  // 2.5.5 (DEVİR NEDEN DURDU): düzeltme oturumu başlarken yer yetmedi — önceden 'Beklenmeyen Hata' deniyordu. gerekBayt yoksa yer kopya hazırlanırken bitti.
  "disk-dolu": ({ gerekBayt = 0, bosBayt = null } = {}) => ({
    baslik: "Diskte Yer Yok",
    neOldu: gerekBayt
      ? `Devri yenilemek için diskte en az ${fileSize(gerekBayt)} boş yer gerekiyor${bosBayt !== null && bosBayt !== undefined ? `, ${fileSize(bosBayt)} var` : ""}`
      : "Düzeltme oturumunun kopyası hazırlanırken diskte yer kalmadı",
    neden: "Düzeltme oturumu devrin kaynağının kopyasında açılır ve arşiv ile yeni yıl bu kopyadan yeniden üretilir; yer yetmezse yenileme yarım kalır, bu yüzden başlatılmadı",
    neYapmali: ["Programın kurulu olduğu diskte yer açın", "Devri Yenile'yi yeniden başlatın"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: "Şirketin verisi ve arşivi değişmedi",
  }),
  "kaynak-yok": ({ yil = "" } = {}) => ({
    baslik: "Devrin Kaynağı Bulunamadı",
    neOldu: `${yearOf(yil) ? `${yearOf(yil)} devrinden` : "Devirden"} önce alınan kalıcı yedek ya da önceki yenilemenin kaynak dosyası bulunamadı veya denetimden geçmedi`,
    neden: "Devri Yenile düzeltmeyi devrin okuduğu dosyanın kopyasında yapar; o dosya olmadan arşiv yeniden üretilemez",
    neYapmali: ["Yönetim › Yedekler › Devir Yedekleri'nde yedeği “Doğrula” ile denetleyin", "Yedek yoksa düzeltmeyi yeni yılda düzeltme kaydıyla girin"],
    nereye: DEVIR_TARGETS.devirYedekleri,
    guvence: "Verileriniz değişmedi",
  }),
  "oturum-yok": () => ({
    baslik: "Düzeltme Oturumu Bulunamadı",
    neOldu: "İstenen devir düzeltme oturumu bulunamadı ya da kapanmış (süresi dolmuş, vazgeçilmiş ya da program yeniden başlatılmış olabilir)",
    neden: "Düzeltme oturumu yalnız açıkken kullanılabilir",
    neYapmali: ["Yıl Sonu Devri'nde Devri Yenile ile yeni bir oturum açın"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: "Şirketin verisi ve arşivi değişmedi",
  }),
  "oturum-durumu": () => ({
    baslik: "Oturum Şu Anda Bitirilemez",
    neOldu: "Düzeltme oturumu zaten bitiriliyor ya da kapanmış",
    neden: "Aynı oturum iki kez bitirilemez",
    neYapmali: ["Oturumun durumunu yenileyip izleyin"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: "Verileriniz değişmedi",
  }),
  "k-sonrasi": ({ tablolar = [], kayit = 0, kayitlar = [], kesim = "" } = {}) => ({
    baslik: "Düzeltme Yeni Yıla Dokunuyor",
    neOldu: `Düzeltme oturumunda ${dayText(kesim) ? `${dayText(kesim)} tarihinden` : "kesim gününden"} sonra tarihli ${countText(Number(kayit) || tablolar.reduce((sum, row) => sum + (Number(row.adet) || 0), 0))} kayıt eklendi, değiştirildi ya da silindi${kayitListesi(kayitlar.map(({ vade, ...row }) => row), Number(kayit) || 0)}`,
    neden: "Devri Yenile yalnız devredilen yılı (kesim gününe kadar) düzeltir; yeni yılın kayıtları şirketin kendi ekranlarında düzeltilir",
    neYapmali: ["Oturumu Vazgeç ile kapatın", "Yeni yılın kayıtlarını şirketin olağan ekranlarında düzeltin", "Devredilen yılın düzeltmesi için Devri Yenile'yi yeniden başlatın"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: YENILE_GUVENCE,
  }),
  // 2.5.4 yenile: Bitir oturumda geriye alınan kilidi geri koyamadı → Bitir başlamadı (engel: Dönem Kilidi'nin kendi ret cümlesi).
  "kilit-konamadi": ({ kilit = "", engel = "" } = {}) => ({
    baslik: "Dönem Kilidi Geri Konamadı",
    neOldu: `Düzeltme oturumunda geriye alınan Dönem Kilidi ${dayText(kilit) || "devirdeki"} gününe geri konamadı${engel ? `: ${String(engel).trim().replace(/\.$/, "")}` : ""}`,
    neden: "Geçen yıl kilitli devredilmişti; kilit geri konmadan düzeltmeler uygulanmaz",
    neYapmali: [`${OTURUMA_DON}; şeritteki Dönem Kilidi'nden kilidi elle geri koyun`, YENILE_BITIR_ADIMI, "Sorun sürerse oturumu Vazgeç ile kapatın ve bu iletiyi destek ekibine iletin"],
    nereye: DEVIR_TARGETS.oturumKilidi,
    guvence: YENILE_ACIK_GUVENCE,
  }),
  cakisma: ({ cakisma = [] } = {}) => ({
    baslik: "Yeni Yıldaki Bağlı Kayıt Çakışıyor",
    neOldu: `Düzeltme, yeni yılda ona bağlı kayıt bulunan ${countText(cakisma.length)} devir kalemini bağlı tutarın altına indiriyor ya da kaldırıyor: ${listText(cakisma.slice(0, 5).map(kalemNedeni))}${cakisma.length > 5 ? ` ve ${countText(cakisma.length - 5)} kalem daha` : ""}`,
    neden: "Yeni yıldaki tahsilat / ödeme / mahsup bu kalemi kapatıyor; kalem küçülürse bu kayıtlar açıkta kalır ya da fazla kapatır",
    neYapmali: ["Yeni yılda bu kalemlere bağlı kayıtların tutarını ya da bağını önce düzeltin", "Ya da Aralık düzeltmesini bağlı tutarı karşılayacak biçimde yapın", "Sonra Devri Yenile'yi yeniden başlatın"],
    nereye: DEVIR_TARGETS.cari,
    guvence: YENILE_GUVENCE,
  }),
  "tasinan-kalem": ({ kalemler = [] } = {}) => ({
    baslik: "Düzeltme Yeni Yıla Taşınan Kalemi Değiştiriyor",
    neOldu: tasinanKayitlar(kalemler) && !kalemler.some(row => row.satislar) ? `Düzeltme yeni yıla taşınan kaydı değiştiriyor: ${tasinanKayitlar(kalemler)}` : `Düzeltme ${listText([...new Set(kalemler.map(row => TASINAN[row.tur] || "yeni yıla taşınan kalem"))])} kümesini değiştiriyor${posSatislari(kalemler)}`,
    neden: "Açık çek / senet, şüpheli alacak ve bekleyen POS satışı yeni yıl dosyasında da durur; bunların Aralık düzeltmesi bu sürümde Devri Yenile ile yapılamaz",
    neYapmali: ["Oturumu Vazgeç ile kapatın", "Bu düzeltmeyi yeni yılda ilgili ekrandan yapın ya da Devri Geri Al ile devri geri alıp Aralık'ı düzeltin"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: YENILE_GUVENCE,
  }),
  "iki-yerde": ({ adet = 0, adlar = [] } = {}) => ({
    baslik: "Aynı Kayıt İki Yerde Değişti",
    neOldu: `${ikiYerdeAdlari(adlar, adet) || `${countText(adet)} kart (cari, ürün, banka hesabı ya da taksit kartı)`} hem düzeltme oturumunda hem devirden sonra yeni yılda değiştirilmiş`,
    neden: "Hangi değişikliğin geçerli olacağı bilinmeden birleştirme yapılırsa biri sessizce kaybolurdu",
    neYapmali: ["Oturumda bu kartlara dokunmadan yalnız Aralık kayıtlarını düzeltin", "Kartın bilgisini yeni yılda düzeltin"],
    nereye: DEVIR_TARGETS.cari,
    guvence: YENILE_GUVENCE,
  }),
  // Yenileme uygulandı: yeni yılda iptal edilen iade kartı büyütürdü, ama kullanıcı kartın taksitlerini yeni yılda değiştirmiş.
  "kart-yeni-yilda-kaldi": ({ kartlar = [], adet = 0 } = {}) => {
    const adlar = rows => rows.map(row => `“${row.ad}”${row.cari ? ` (${row.cari})` : ""}`).join(", ");
    const [degisen, kapanan] = [kartlar.filter(row => !row.kapandi), kartlar.filter(row => row.kapandi)];
    const kalan = adet > kartlar.length ? `${countText(adet - kartlar.length)} kart daha` : "";
    const degisti = degisen.length || !kapanan.length; // taksitleri değişen kart var (ya da ad verilmedi)
    return {
      seviye: "uyarir",
      baslik: "Taksit Kartı Yeni Yıldaki Hâliyle Kaldı",
      neOldu: [
        degisti ? `${adlar(degisen)}${kalan && !kapanan.length ? ` ve ${kalan}` : ""}: taksitlerini yeni yılda değiştirdiğiniz için Devri Yenile karta dokunmadı` : "",
        kapanan.length ? `${adlar(kapanan)}: kartı yeni yılda kapattığınız için Devri Yenile karta dokunmadı` : "",
        kalan && kapanan.length ? `ayrıca ${kalan}` : "",
      ].filter(Boolean).join("; "),
      neden: `Kartın faturasına yazılan iade yeni yılda iptal edilmiş; ${degisti ? "kart iadeden önceki tutarına dönseydi sizin verdiğiniz taksitler silinirdi" : "kapatılmış kart kendiliğinden açılmaz, tutarı değişmez"}`,
      neYapmali: [
        ...(degisti ? ["Kartın toplamı faturanın tutarından azsa fark cari hesabında açık borç olarak durur; onu da taksitlendirmek isterseniz cari kartında + Taksit Planı → Carinin Mevcut Borcu ile yeni kart açın"] : []),
        ...(kapanan.length ? ["Kapattığınız kart öyle kalacaksa bir şey yapmayın; borç cari hesabında durur"] : []),
      ],
      nereye: DEVIR_TARGETS.taksitler,
      guvence: "Yenileme tamamlandı; carinin bakiyesi doğru",
    };
  },
  // 2.5.4 yenile (S-254-D2-1 = A): oturumdaki iade / iptal bir taksiti (ya da kartı) kaldırıyor, yeni yılda ona tahsilat bağlanmış.
  "taksit-tahsilati": ({ taksitler = [], adet = 0 } = {}) => ({
    baslik: "Kalkan Taksite Yeni Yılda Tahsilat Bağlı",
    neOldu: taksitler.length ? `${taksitler.map(kalkanTaksit).join("; ")}${adet > taksitler.length ? `; ayrıca ${countText(adet - taksitler.length)} taksit daha` : ""}` : "Düzeltme oturumunda kalkan bir taksite yeni yılda tahsilat bağlanmış",
    neden: "Taksit ya da kart kalkarsa ona bağlı tahsilat karşılıksız kalır; hangi taksiti kapatacağına program karar veremez",
    neYapmali: [`Oturumda ${KART_DUZELTMESI} yapmadan öbür Aralık kayıtlarını düzeltin`, "Bu düzeltmeyi yeni yılda girin"],
    nereye: DEVIR_TARGETS.taksitler,
    guvence: YENILE_GUVENCE,
  }),
  "iadeli-fatura": ({ faturalar = [], adet = 0 } = {}) => ({
    baslik: "Yeni Yılda İadesi Olan Fatura Değişmiş",
    neOldu: faturalar.length ? `${faturalar.map(iadeliFatura).join("; ")}${adet > faturalar.length ? `; ayrıca ${countText(adet - faturalar.length)} fatura daha` : ""}` : "Yeni yılda iadesi olan bir fatura düzeltme oturumunda değiştirilmiş",
    neden: "İadesi olan fatura iptal edilir, düzenlenir ya da miktarından çok iade edilirse iade karşılıksız kalır; carinin bakiyesi ve stok yanlış olur. Program devredilmemiş yılda da buna izin vermez",
    neYapmali: ["Fatura düzeltilecekse önce yeni yıldaki iadeyi iptal edin, sonra Devri Yenile'yi yeniden başlatın; yenileme bitince iadeyi yeniden girin", "Fatura düzeltilmeyecekse ona dokunmadan öbür Aralık kayıtlarını düzeltin"],
    nereye: DEVIR_TARGETS.faturalar,
    guvence: YENILE_GUVENCE,
  }),
  "fis-ters": () => ({
    baslik: "Açılış Fişi Ters Kaydedilmiş",
    neOldu: "Devrin yeni yıla yazdığı açılış fişi devirden sonra ters kaydedilmiş",
    neden: "Ters kaydı duran fiş kaldırılamaz; yenileme yeni açılış fişini yazamaz",
    neYapmali: ["Fişin ters kaydını Ana Defter'den kaldırın", "Sonra Devri Yenile'yi yeniden başlatın"],
    nereye: DEVIR_TARGETS.defterMutabakati,
    guvence: YENILE_GUVENCE,
  }),
  mutabakat: ({ kirmizi = [] } = {}) => ({
    baslik: "Yenilemeden Sonra Mutabakat Tutmadı",
    neOldu: `Yenilenmiş yeni yıl dosyasında Mutabakat Testi'nde yeni kırmızı çıktı (${countText(kirmizi.length)} denetim)`,
    neden: "Yenileme ancak bütün denetimler yenilemeden önceki gibi tutarsa uygulanır",
    neYapmali: ["Yönetim › Sistem › Mutabakat Testi'ni çalıştırın", "Sorun sürerse bu iletiyi destek ekibine iletin"],
    nereye: DEVIR_TARGETS.mutabakatTesti,
    guvence: YENILE_GUVENCE,
  }),
  "sure-doldu": () => ({
    baslik: "Düzeltme Oturumunun Süresi Doldu",
    neOldu: "Düzeltme oturumu iki saat içinde bitirilmediği için kapatıldı",
    neden: "Oturum açıkken şirket bakımdadır; uzun süre açık kalmasın diye oturum iki saatle sınırlıdır",
    neYapmali: ["Gerekirse Devri Yenile'yi yeniden başlatın ve düzeltmeyi iki saat içinde bitirin"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: YENILE_GUVENCE,
  }),
  // 2.5.5 para-1: oturum açılırken yeni yılda iptal edilmiş (2.5.8: ya da silinmiş) iade kopyada da iptal edilir (routes/devir.mjs cancelLateReturns); program kopyada iptali kabul etmezse nedeni kendi cümlesiyle.
  "iade-iptali": ({ no = "", tarih = "", cari = "", neden = "", silinmis = false } = {}) => ({
    baslik: `Yeni Yılda ${silinmis ? "Silinen" : "İptal Edilen"} İade`,
    neOldu: `Yeni yılda ${silinmis ? "sildiğiniz" : "iptal ettiğiniz"} ${no ? `${no} numaralı ` : ""}${dayText(tarih) ? `${dayText(tarih)} tarihli ` : ""}iade faturası${cari ? ` (cari “${cari}”)` : ""} geçen yılın kopyasında iptal edilemedi, düzeltme oturumu açılmadı`,
    neden: `Kopyada iptal edilmeden açılan oturum yeni yıldaki ${silinmis ? "silme işlemiyle" : "iptalle"} çelişirdi. Programın yanıtı: ${String(neden || "").replace(/[.\s]+$/, "") || "yok"}`,
    neYapmali: ["Programın yanıtında yazan durumu yeni yılda düzeltip Devri Yenile'yi yeniden deneyin", "Sorun sürerse bu iletiyi destek ekibine iletin"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: "Verileriniz değişmedi",
  }),
  vazgecildi: () => ({
    baslik: "Düzeltmeden Vazgeçildi",
    neOldu: "Düzeltme oturumu Vazgeç ile kapatıldı",
    neden: "Oturumda yapılanlar yalnız oturumun kopyasındaydı",
    neYapmali: ["Gerekirse Devri Yenile'yi yeniden başlatın"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: YENILE_GUVENCE,
  }),
  "kilitli-dosya": () => ({
    baslik: "Devir Dosyası Kullanımda",
    neOldu: "Yenilemenin son adımında şirketin dosyası ya da arşiv klasörü başka bir program tarafından kullanıldığı için taşınamadı",
    neden: "Dosya kullanımdayken arşiv ve yeni yıl birlikte değiştirilemez",
    neYapmali: ["Şirketin klasörünü açık tutan programları (yedekleme, eşitleme, virüs tarayıcı) kapatın", "Devri Yenile'yi yeniden başlatın"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: "Şirketin verisi ve arşivi yenilemeden önceki hâlinde",
  }),
  // 2.5.2 D4c TUR 4 (İş 2 — BM-D5T3-1 (3)): takas dosya kullanımı DIŞINDA bir nedenle kesildi (ör. hedef klasör dolu, dosya bulunamadı) — önceden 'Devir Dosyası Kullanımda' gösteriliyordu.
  "takas-kesildi": () => ({
    baslik: "Yenileme Yerine Konurken Kesildi",
    neOldu: "Yenilenmiş arşiv ve yeni yıl dosyası yerine konurken beklenmeyen bir dosya sorunu çıktı ve takas tamamlanamadı",
    neden: "Yarım kalan takas uygulanmaz; şirket ve arşivi yenilemeden önceki hâlinde bırakıldı",
    neYapmali: ["Devri Yenile'yi yeniden başlatın", "Sorun sürerse Yönetim › Sistem › Mutabakat Testi'ni çalıştırın ve sonucunu destek ekibine iletin"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: "Şirketin verisi ve arşivi yenilemeden önceki hâlinde",
  }),
  beklenmeyen: () => ({
    baslik: "Beklenmeyen Hata",
    neOldu: "Devri Yenile beklenmeyen bir hata yüzünden tamamlanamadı",
    neden: "Program bu durumu öngörmüyordu",
    neYapmali: ["Devri Yenile'yi yeniden deneyin", "Sorun sürerse bu iletiyi destek ekibine iletin"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: "Veriniz değişmedi",
  }),
});
export const DEVIR_YENILE_KODLARI = Object.freeze(Object.keys(DEVIR_YENILE_NEDENLERI));
/** Devri Yenile'nin uyarı / durum iletileri (durma nedeni değil — 2.5.2 D4c TUR 3: 001'in yeniden başlatmalı yenilemesi). */
export const DEVIR_YENILE_UYARILARI = Object.freeze(["yeniden-baslatma", "yeniden-baslatma-bekliyor", "kart-yeni-yilda-kaldi"]);
/** Devri Yenile'nin nedeni → dört alanlı ileti. Bilinmeyen kod → "beklenmeyen". Geri Al ile ortak başlatma redleri (arşiv yok, son devir değil, tutarsız, yedek) devirGeriAlIletisi'nden. */
export function devirYenileIletisi(kod, ayrinti = {}) {
  const key = Object.hasOwn(DEVIR_YENILE_NEDENLERI, kod) ? kod : "beklenmeyen";
  const base = DEVIR_YENILE_NEDENLERI[key](ayrinti || {});
  // son-mm1 (S-MS-1 = A): Bitir takas başlamadan durdu → oturum AÇIK (adımlar oturumda yapılır); takas aşamasında durdu → oturum kapandı, düzeltmeler AKTARILAMADI (dürüst).
  const acik = ayrinti?.oturumAcik === true && Object.hasOwn(YENILE_ACIK_ADIMLAR, key);
  const takas = !acik && ayrinti?.takas === true && YENILE_TAKAS_KODLARI.includes(key);
  const extra = acik
    ? { neYapmali: kilitAdimli(YENILE_ACIK_ADIMLAR[key], ayrinti?.kilit), nereye: YENILE_ACIK_HEDEF[key] || base.nereye, guvence: YENILE_ACIK_GUVENCE }
    : takas
      ? { neden: `${base.neden}; düzeltme oturumunda girdiğiniz düzeltmeler yeni yıla aktarılamadı ve oturum kapandı`, neYapmali: yenidenGirin(base.neYapmali), guvence: YENILE_TAKAS_GUVENCE }
      : {};
  return devirIletisi({ kod: `yenile:${key}`, seviye: "durdurur", ...base, ...extra });
}

// son-mm1: takas aşamasında duran Yenile'de "Devri Yenile'yi yeniden başlatın / deneyin" adımı (tek başına ya da adımın sonunda) "… başlatıp düzeltmeleri yeniden girin" olur; böyle adım yoksa sona eklenir.
const YENIDEN = /Devri Yenile'yi yeniden (başlatın|deneyin)$/;
const yenidenGirin = steps => (steps.some(step => YENIDEN.test(step)) ? steps.map(step => step.replace(YENIDEN, "Devri Yenile'yi yeniden başlatıp düzeltmeleri yeniden girin")) : [...steps, "Devri Yenile'yi yeniden başlatıp düzeltmeleri yeniden girin"]);

// ---------- son-mm1 (2.5.2; MM-1 + UX-13; S-MS-1 = A — kullanıcı 11.12.2026 01:39 UTC, 5 dk yetkisiyle) ----------
// Devri Yenile'nin Bitir'i TAKAS BAŞLAMADAN durunca düzeltme oturumu AÇIK kalır, girilen düzeltmeler durur. İleti devrin cümlelerini ('devir başlatılmadı', 'Ön İzleme'yi yeniden
// başlatın', 'devri yeniden onaylayın', tek başına 'Verileriniz değişmedi') KULLANMAZ: ne yapılacağı oturumda söylenir. Olağan devrin iletileri DEĞİŞMEZ.
const YENILE_ACIK_GUVENCE = "Canlı veriniz ve arşiv değişmedi; düzeltme oturumunuz açık, girdiğiniz düzeltmeler duruyor";
const YENILE_TAKAS_GUVENCE = "Canlı veriniz ve arşiv değişmedi (yenilemeden önceki hâlinde); düzeltme oturumu kapandı, düzeltmeleriniz uygulanmadı";
/** Yenile'de ön izlemenin yeniden başlatma adımının (preflight.mjs RESTART) yerine geçen adım. */
export const YENILE_BITIR_ADIMI = "Düzeltme oturumunda Bitir'e yeniden basın";
const YENILE_OTURUMA_DON = Object.freeze({ ekran: "Yönetim › Yıl Sonu Devri › Düzeltme Oturumuna Dön", hedef: DEVIR_TARGETS.yilSonuDevri.hedef });
const OTURUMA_DON = "Yıl Sonu Devri'nde Düzeltme Oturumuna Dön ile oturuma girin";
// 2.5.4 yenile: iptal edilmiş fatura geri alınamaz → o durakta tek çıkış Vazgeç'tir (ileti yazar).
const GERI_ALINAMIYORSA = "Değişiklik geri alınamıyorsa (ör. iptal edilmiş fatura) oturumu Vazgeç ile kapatıp Devri Yenile'yi yeniden başlatın";
const VAZGEC_DESTEK = "Sorun sürerse oturumu Vazgeç ile kapatın ve bu iletiyi destek ekibine iletin";
const YENILE_TAKAS_KODLARI = Object.freeze(["kilitli-dosya", "takas-kesildi", "bekleyen-hazirlik", "beklenmeyen"]);
const YENILE_ACIK_ADIMLAR = Object.freeze({
  "k-sonrasi": [`${OTURUMA_DON}; kesim gününden sonra tarihli eklediğiniz ya da değiştirdiğiniz kayıtları silin ya da eski hâline getirin`, "Yeni yılın kayıtlarını oturumu bitirdikten sonra şirketin olağan ekranlarında düzeltin", YENILE_BITIR_ADIMI, "Silinmiş bir kaydı geri getiremiyorsanız ya da kaydı sildiğiniz hâlde bu ileti sürüyorsa (ters kaydedilmiş fiş, iptal edilmiş fatura) oturumu Vazgeç ile kapatıp Devri Yenile'yi yeniden başlatın"],
  cakisma: [`${OTURUMA_DON}; Aralık düzeltmesini bağlı tutarı karşılayacak biçimde yapın`, YENILE_BITIR_ADIMI, "Yeni yıldaki bağlı kaydı değiştirmeniz gerekiyorsa oturumu Vazgeç ile kapatın, yeni yılda bu kalemlere bağlı kayıtları düzeltin ve Devri Yenile'yi yeniden başlatın"],
  "tasinan-kalem": [`${OTURUMA_DON}; yeni yıla taşınan kalemlere (açık çek / senet, şüpheli alacak, bekleyen POS satışı) yaptığınız değişikliği geri alın`, YENILE_BITIR_ADIMI, "Bu düzeltme gerekiyorsa ya da geri alınamıyorsa (ör. bankaya geçiş fişi yazılmış POS satışı) oturumu Vazgeç ile kapatın ve düzeltmeyi yeni yılda ilgili ekrandan yapın ya da Devri Geri Al ile devri geri alıp Aralık'ı düzeltin"],
  "iki-yerde": [`${OTURUMA_DON}; bu kartlara oturumda yaptığınız değişikliği (kart düzeltmesi, iade) geri alın ve yalnız Aralık kayıtlarını düzeltin`, YENILE_BITIR_ADIMI, "Kartın bilgisini ya da iadeyi oturumu bitirdikten sonra yeni yılda girin", GERI_ALINAMIYORSA],
  "taksit-tahsilati": [`${OTURUMA_DON}; ${KART_DUZELTMESI} geri alın`, YENILE_BITIR_ADIMI, "Düzeltmeyi oturum bittikten sonra yeni yılda girin", GERI_ALINAMIYORSA],
  "iadeli-fatura": [`${OTURUMA_DON}; bu faturaya oturumda iade girdiyseniz o iadeyi iptal edin`, YENILE_BITIR_ADIMI, "Faturayı oturumda iptal ettiyseniz ya da düzenlediyseniz oturumu Vazgeç ile kapatın, Devri Yenile'yi yeniden başlatın ve bu faturaya dokunmadan öbür düzeltmeleri yapın", "Fatura mutlaka düzeltilecekse Devri Yenile'den önce yeni yıldaki iadeyi iptal edin; yenileme bitince iadeyi yeniden girin"],
  "fis-ters": ["Açılış fişinin ters kaydı yeni yılda duruyor; oturumu Vazgeç ile kapatın ve fişin ters kaydını Ana Defter'den kaldırın", "Sonra Devri Yenile'yi yeniden başlatıp düzeltmeleri yeniden girin"],
  mutabakat: [`${OTURUMA_DON}; oturumdaki düzeltmeleri gözden geçirin`, YENILE_BITIR_ADIMI, VAZGEC_DESTEK],
  "sema-farki": [YENILE_BITIR_ADIMI, VAZGEC_DESTEK],
  beklenmeyen: [YENILE_BITIR_ADIMI, VAZGEC_DESTEK],
});
// Bitir Dönem Kilidi'ni geri koyar: oturuma dönen kullanıcının ilk düzeltmesi kilide takılmasın.
const kilitAdimli = (steps, kilit) => (dayText(kilit) && steps[0].startsWith(OTURUMA_DON) ? [steps[0], `Dönem Kilidi yeniden ${dayText(kilit)} gününde duruyor; şeritteki Dönem Kilidi'nden onu düzelteceğiniz günden bir gün öncesine alın`, ...steps.slice(1)] : steps);
const YENILE_ACIK_HEDEF = Object.freeze({ "k-sonrasi": YENILE_OTURUMA_DON, "tasinan-kalem": YENILE_OTURUMA_DON, "iki-yerde": YENILE_OTURUMA_DON, "taksit-tahsilati": YENILE_OTURUMA_DON, "iadeli-fatura": YENILE_OTURUMA_DON, mutabakat: YENILE_OTURUMA_DON, "sema-farki": YENILE_OTURUMA_DON, beklenmeyen: YENILE_OTURUMA_DON });

/**
 * Yenile'nin Bitir'i devrin iş parçacığında durdu (takas başlamadan) — oturum AÇIK. kod: devrin durma kodu (on-denetim, degismez, yenile-denetim, disk-dolu, yazim-reddedildi; öbürü
 * 'beklenmeyen'). Dönüş: ileti DİZİSİ (on-denetim: özet + her neden satırı Yenile bağlamında). Kodlar olağan devirdekiyle aynı (makine alanı); özet satırı `ozet: true` taşır (başlık
 * sayısına girmez — UX-13). ayrinti: { adet, iletiler (ön denetim maddeleri), adlar, farklar, gerekBayt, bosBayt }; adim: neden satırındaki adımın Yenile karşılığı (preflight.mjs yenileAdimi).
 */
export function devirYenileDurmaIletileri(kod, ayrinti = {}, { adim = step => step } = {}) {
  const a = ayrinti || {};
  const ileti = (key, fields) => devirIletisi({ kod: key, seviye: "durdurur", guvence: YENILE_ACIK_GUVENCE, ...fields });
  if (kod === "on-denetim") {
    const items = (a.iletiler || []).map(item => yenileOturumundaNeden(item, adim));
    return [
      ileti("on-denetim", {
        ozet: true,
        baslik: "Ön Denetim Devri Yenilemeyi Durdurdu",
        neOldu: `Devri yenileme ön denetimde durdu: düzeltilmiş yılda devri durduran ${countText(items.length)} neden var (her biri aşağıda ayrıca yazılı)`,
        neden: "Bu nedenler giderilmeden yeniden üretilen yılın açılış bakiyeleri yanlış kurulur; yenileme uygulanmadı",
        neYapmali: [OTURUMA_DON, "Aşağıdaki her nedeni oturumda giderin", YENILE_BITIR_ADIMI],
        nereye: YENILE_OTURUMA_DON,
      }),
      ...items,
    ];
  }
  if (kod === "degismez" && a.supheli?.length) {
    const olan = row => `“${row.cari}”: ${listText(row.belgeler.slice(0, 5).map(item => (item.iadeMinor ? `${item.no}: ${tlText(item.minor)} fatura için ${tlText(item.iadeMinor)} iade yazıldı` : `${item.no} (${tlText(item.minor)}) iptal edildi`)))}; carinin borcu ${tlText(row.borcMinor)}, şüphelideki ${tlText(row.supheliMinor)}`;
    return [ileti("degismez", {
      baslik: "Şüphelideki Tutar Borçtan Büyük Kaldı",
      neOldu: `${a.supheli.slice(0, 5).map(olan).join("; ")}${a.supheli.length > 5 ? `; ayrıca ${countText(a.supheli.length - 5)} cari daha` : ""}`,
      neden: "Şüpheliye alınan tutar carinin borcundan büyük olamaz",
      neYapmali: ["Oturumu Vazgeç ile kapatın", "Yeni yılda önce şüpheli alacağı azaltın, sonra bu faturanın iadesini girin"],
      nereye: YENILE_OTURUMA_DON,
    })];
  }
  if (kod === "degismez") {
    const base = DEVIR_UYGULAMA_NEDENLERI.degismez({ adlar: a.adlar || [], farklar: a.farklar || [], canliKirmizi: null });
    return [ileti("degismez", { baslik: base.baslik, neOldu: base.neOldu.replace(/^Devrin hazırladığı/, "Devri yenilemenin hazırladığı"), neden: "Denetimden geçmeyen yenileme arşivin ve yeni yılın bakiyelerini bozardı; yenileme uygulanmadı", neYapmali: [`${OTURUMA_DON}; oturumdaki düzeltmeleri gözden geçirin, farkı gösterilen hesabı bozan düzeltme varsa düzeltin`, YENILE_BITIR_ADIMI, VAZGEC_DESTEK], nereye: YENILE_OTURUMA_DON })];
  }
  if (kod === "yenile-denetim") {
    const base = DEVIR_UYGULAMA_NEDENLERI["yenile-denetim"](a);
    return [ileti("yenile-denetim", { baslik: base.baslik, neOldu: base.neOldu, neden: base.neden, neYapmali: [YENILE_BITIR_ADIMI, "Fark yine çıkarsa bu iletiyi destek ekibine iletin; verilerinizde düzeltilecek kayıt görünmüyor", "Oturumu kapatmak isterseniz Vazgeç'i seçin"], nereye: YENILE_OTURUMA_DON })];
  }
  if (kod === "disk-dolu") {
    const base = DEVIR_UYGULAMA_NEDENLERI["disk-dolu"](a);
    return [ileti("disk-dolu", { baslik: base.baslik, neOldu: base.neOldu.replace(/^Devir için/, "Devri yenilemek için").replace(/^Devir kopyaları/, "Devri yenilemenin kopyaları"), neden: "Devri yenileme önce şirket dosyasının kopyalarını hazırlar; yer yetmezse kopyalar tamamlanamaz, yenileme durdu", neYapmali: ["Programın kurulu olduğu diskte yer açın (gereksiz dosyaları silin ya da başka diske taşıyın)", YENILE_BITIR_ADIMI], nereye: YENILE_OTURUMA_DON })];
  }
  if (kod === "yazim-reddedildi") {
    const base = DEVIR_UYGULAMA_NEDENLERI["yazim-reddedildi"]();
    return [ileti("yazim-reddedildi", { baslik: base.baslik, neOldu: base.neOldu, neden: "Eksik yazılan açılış yeni yılın bakiyelerini bozar; yenileme uygulanmadı", neYapmali: [`${OTURUMA_DON}; oturumdaki düzeltmeleri gözden geçirin`, YENILE_BITIR_ADIMI, VAZGEC_DESTEK], nereye: YENILE_OTURUMA_DON })];
  }
  return [devirYenileIletisi("beklenmeyen", { oturumAcik: true })];
}

/** Ön denetimin neden satırı Yenile bağlamında (oturum açık): adımlar `adim` ile (RESTART ve — 2.5.3 P2, B 244 — '… sonra devri yeniden başlatın' / '… Ön İzleme'yi yeniden başlatın' biçimleri), 'Verileriniz değişmedi' güvencesi açık oturumun güvencesiyle; gerisi AYNEN. */
export function yenileOturumundaNeden(ileti, adim = step => step) {
  if (!ileti || typeof ileti !== "object") return ileti;
  const { kod, seviye, baslik, neOldu, neden, neYapmali = [], nereye = null, git, metin, guvence = "", ...extra } = ileti;
  const yeniGuvence = /^Verileriniz değişmedi/.test(String(guvence)) ? YENILE_ACIK_GUVENCE : guvence;
  // 2.5.3 MS/UX (dar kontrol dk-msux BULGU 1): kilit adımı oturumun şeridini gösterir (preflight.mjs yenileAdimi) → 'Nereye' de çalışma yılının Dönem Kilidi değil, oturum.
  const yeniYer = nereye?.hedef === DEVIR_TARGETS.donemKilidi.hedef ? YENILE_OTURUMA_DON : nereye;
  return devirIletisi({ kod, seviye, baslik, neOldu, neden, neYapmali: (neYapmali || []).map(adim), nereye: yeniYer, guvence: yeniGuvence, ...extra });
}

/** Uygulayıcının durma nedenleri (kodlar). */
export const DEVIR_UYGULAMA_KODLARI = Object.freeze(Object.keys(DEVIR_UYGULAMA_NEDENLERI));
/** Devri UYGULAYAN kodun (D4b) durma nedeni → dört alanlı ileti. Bilinmeyen kod → "beklenmeyen". ayrinti: nedene özgü değerler (adet, şirket, bayt, denetim adları). */
export function devirUygulamaIletisi(kod, ayrinti = {}) {
  const key = Object.hasOwn(DEVIR_UYGULAMA_NEDENLERI, kod) ? kod : "beklenmeyen";
  return devirIletisi({ kod: key, seviye: "durdurur", ...DEVIR_UYGULAMA_NEDENLERI[key](ayrinti || {}) });

}

// Yasak kalıplar (kullanıcıya giden metinde): değer sızıntısı, iç kod biçimi, yığın izi, İngilizce iletiler, ISO tarih, nokta ondalıklı tutar.
const FORBIDDEN = [
  [/\bundefined\b/i, "undefined"],
  [/\bnull\b/i, "null"],
  [/\bNaN\b/, "NaN"],
  [/\[object/i, "[object"],
  [/\bInfinity\b/, "Infinity"],
  [/\n\s+at\s|\bat\s+\S+\s+\(.*:\d+:\d+\)/, "yığın izi"],
  [/\b(error|failed|cannot|invalid|unexpected|not found|timeout|exception|warning|true|false)\b/i, "İngilizce sözcük"],
  [/\b(plan|devir|kural|e-belge|degismez)-[a-z0-9-]+\b/, "iç kod"],
  [/\b[a-z]+_[a-z_]+\b/, "alan adı"],
  [/\b(account|invoice|plan|cheque|doubtful|voucher|onizleme)-[0-9a-f]{6,}/i, "iç kimlik"],
  [/\b\d{4}-\d{2}-\d{2}\b/, "ISO tarih"],
  [/\d\.\d{2} TL|\d+\.\d{1,2}(?!\d)\s*TL/, "nokta ondalıklı tutar"],
];

/** Kullanıcıya giden alanların denetimi (test). Dönüş: [{ alan, neden, metin }] — boşsa ileti temiz. */
export function iletiDenetimi(ileti) {
  const problems = [];
  const fields = { baslik: ileti?.baslik, neOldu: ileti?.neOldu, neden: ileti?.neden, metin: ileti?.metin, ekran: ileti?.nereye?.ekran };
  (ileti?.neYapmali || []).forEach((step, index) => (fields[`neYapmali.${index + 1}`] = step));
  for (const [alan, value] of Object.entries(fields)) {
    const textValue = String(value ?? "");
    if (["baslik", "neOldu", "neden", "metin", "ekran"].includes(alan) && !textValue.trim()) problems.push({ alan, neden: "boş", metin: textValue });
    for (const [pattern, why] of FORBIDDEN) if (pattern.test(textValue)) problems.push({ alan, neden: why, metin: textValue });
  }
  if (!ileti?.neYapmali?.length) problems.push({ alan: "neYapmali", neden: "adım yok", metin: "" });
  return problems;
}
