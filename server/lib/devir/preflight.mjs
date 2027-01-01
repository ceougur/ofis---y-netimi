// 2.5.1 D3 — devir ÖN DENETİMİ (saf; DEVIR-PLANI §5 + G4; S-2 / S-3 = A — plan.mjs DEVIR_DECISIONS). Okuyucunun ön denetim olgularından (plan-reader.mjs preflightFacts) ve
// devir planının kendi sorunlarından (plan.sorunlar — kapanış = açılış tutmuyorsa) DURDURUR / UYARIR listesi üretir. Sihirbazın 2. adımı (D5) bu listeyi gösterir; DURDURUR varsa
// İleri pasif, nedeni görünür yazı (kalıcı ürün kararı). D4 başlamadan önce kopyada yeniden koşar.
// D3 tur 3 (DEVİR NEDEN DURDU — kullanıcı 27.11 11:39): HER madde iletiler.mjs devirIletisi'nden geçer (dört alan: ne oldu, neden duruyor, ne yapmalı, nereye); ilk durdurmada
// kesilmez — bütün nedenler birlikte, sıra kararlı (bu dosyadaki denetim sırası); uyarılar ayrı listede. S-KD-1 / S-KD-2 (kullanıcı 27.11, öneri A) kural farkı maddelerinde.
import { CHART, PLAN_SUBS, UNASSIGNED_SUBS } from "../general-ledger.mjs";
import { DEVIR_DECISIONS, MODULE_ACCOUNTS } from "./plan.mjs";
import { monthLastDay, vatCarryWalk } from "../vat-carry.mjs";
import { DEVIR_TARGETS, YENILE_BITIR_ADIMI, countText, dayText, devirIletisi, devirTakasIletisi, listText, localStamp, monthText, sideText, tlText } from "./iletiler.mjs";

/** Gidilecek yerler (D5 ekran yönlendirmesi bu anahtarlardan; ad yazım düzenine uygun) — iletiler.mjs DEVIR_TARGETS. */
export const PREFLIGHT_TARGETS = DEVIR_TARGETS;

const accountText = (code, sub = "") => `${code}${sub ? `.${sub.split(".").at(-1)}` : ""} ${CHART[code] || "Hesabı"}${sub && (PLAN_SUBS[sub] || UNASSIGNED_SUBS[sub]) ? ` (${PLAN_SUBS[sub] || UNASSIGNED_SUBS[sub]})` : ""}`;
const dayBefore = iso => {
  const at = new Date(`${iso}T00:00:00Z`);
  at.setUTCDate(at.getUTCDate() - 1);
  return at.toISOString().slice(0, 10);
};
const RESTART = "Yıl Sonu Devri'ne dönüp Ön Denetim adımında Yeniden Denetle'ye basın";
// 2.5.4 (3.1): RESTART'ın 2.5.3 ve öncesindeki tam cümlesi — saklı kayıtlarda durur; Yenile bağlamında yeni cümleyle AYNI adıma çevrilir.
const RESTART_ESKI = "Yıl Sonu Devri'ne dönüp Ön İzleme'yi yeniden başlatın";
/**
 * son-mm1 (2.5.2; S-MS-1 = A): Devri Yenile'nin ön denetimi durunca düzeltme oturumu açık kalır — neden satırının RESTART adımı (noktalı hâli dahil, TAM eşitlik) Yenile bağlamında
 * 'Düzeltme oturumunda Bitir'e yeniden basın' olur; öbür adımlar AYNEN. Ön denetimin koşulları / kodları / sayıları değişmez (iletiler plan-worker.mjs'te üretilir; dönüşüm durma
 * iletisi kurulurken — routes/devir.mjs runRenew).
 */
// 2.5.3 P2 — B 244 (DEVİR NEDEN DURDU — 'ne yapmalı' Devri Yenile bağlamında): olağan devrin '… sonra devri yeniden başlatın' ve '… Ön İzleme'yi yeniden başlatın' adımları da oturumun
// diliyle ('Düzeltme oturumunda …, sonra Bitir'e yeniden basın'); 'Ön İzleme'yi yeniden başlatın ve devri yeniden onaylayın' gibi başka biçimler AYNEN.
const lowerFirst = text => (text ? `${text.charAt(0).toLocaleLowerCase("tr-TR")}${text.slice(1)}` : text);
// 2.5.3 MS/UX (ORTA-2): Yenile bağlamında kilit adımları da oturumun kendi kilidini gösterir — Yönetim'deki kilit çalışma yılınındır (oturum sürerken bakımda, devir gününden geriye
// alınamaz); 'Yönetim › Sistem › Dönem Kilidi'nde …' adımı Bitir'in durma kartında uygulanamıyordu. 'Dönem Kilidi içinde' gibi durum sözleri AYNEN.
const OTURUM_KILIDI = "düzeltme oturumunun üstündeki şeritte Dönem Kilidi'nde";
const oturumKilidiAdimi = step => {
  if (typeof step !== "string") return step;
  const text = step.replaceAll("Yönetim › Sistem › Dönem Kilidi'nde", OTURUM_KILIDI);
  return text.startsWith(OTURUM_KILIDI) ? `D${text.slice(1)}` : text;
};
export const yenileAdimi = raw => {
  const step = oturumKilidiAdimi(raw);
  const text = String(step ?? "").trim().replace(/\.$/, "");
  // Tam eşitlik genel kalıplardan ÖNCE (yoksa 'Yıl Sonu Devri'ne dönüp düzeltme oturumunda …' çıkar).
  if (text === RESTART || text === RESTART_ESKI) return YENILE_BITIR_ADIMI;
  const before = text.match(/^Devirden önce (.+), sonra devri yeniden başlatın$/);
  if (before) return `Düzeltme oturumunda ${before[1]}, sonra Bitir'e yeniden basın`;
  const orElse = text.match(/^Ya da (.+), sonra devri yeniden başlatın$/);
  if (orElse) return `Ya da düzeltme oturumunda ${orElse[1]}, sonra Bitir'e yeniden basın`;
  const then = text.match(/^(.+), sonra devri yeniden başlatın$/);
  if (then) return `Düzeltme oturumunda ${lowerFirst(then[1])}, sonra Bitir'e yeniden basın`;
  // 2.5.4 (3.2): 'Ön Denetim adımında Yeniden Denetle'ye basın' biçimleri (oturumda o adım yok — Bitir'e basılır).
  const approve = text.match(/^(Sonra )?Ön Denetim adımında Yeniden Denetle'ye basın ve devri yeniden onaylayın$/);
  if (approve) return approve[1] ? `Sonra ${lowerFirst(YENILE_BITIR_ADIMI)}` : YENILE_BITIR_ADIMI;
  const recheck = text.match(/^(.+) Ön Denetim adımında Yeniden Denetle'ye basın$/);
  if (recheck) return `${recheck[1]} düzeltme oturumunda Bitir'e yeniden basın`;
  const preview = text.match(/^(.+) Ön İzleme'yi yeniden başlatın$/);
  if (preview) return `${preview[1]} düzeltme oturumunda Bitir'e yeniden basın`;
  return step;
};
const sampleText = (rows = [], max = 3) => {
  // Belgenin numarası (yoksa "numarasız"), carisi, tarihi ve tutarı — kullanıcı belgeyi listede bulabilsin.
  const shown = rows.slice(0, max).map(row => `${row.number || "numarasız belge"} — ${[row.cari, dayText(row.date), Number.isFinite(row.tutarMinor) ? tlText(row.tutarMinor) : ""].filter(Boolean).join(", ")}`);
  return shown.length ? ` (ör. ${listText(shown)}${rows.length > max ? " …" : ""})` : "";
};
const TEST_SERIES = /^(TEF|TEA|TES)/;
// D3 tur 4: modül farkı iletisinde hangi modülün açılışı (plan.mjs MODULE_ACCOUNTS → kullanıcının bildiği ad) ve değişmezlerin gidilecek yeri.
const MODULE_NAMES = Object.freeze({ kasa: "Kasa'nın", evrak: "Çek / Senet'in", banka: "Banka'nın", cari: "Cari'nin", kart: "taksit kartlarının", supheli: "Şüpheli Alacaklar'ın", stok: "Stok'un", vergi: "vergi hesaplarının" });
const INVARIANT_TARGETS = Object.freeze({ "stok-dss": "stok", "stok-acilis": "stok", "stok-urun": "stok", denge: "defterMutabakati", "gecici-hesap": "defterMutabakati", "donem-sonucu": "defterMutabakati", "onceki-yillar": "defterMutabakati", "sonuc-sifir": "defterMutabakati" });

/** Plan sorununun iletisi (plan.mjs sorunlar[].kod; okuyucunun sınıflandırılmamış tablosu). names: cari kimliği → ad. */
export function problemIletisi(problem, { names = new Map(), K = "" } = {}) {
  const party = id => (!id ? "" : String(id).startsWith("plan:") ? "carisiz taksit kartı" : names.get(id) || "adı okunamayan cari");
  const year = problem.yil || (K ? K.slice(0, 4) : "");
  const base = { kod: `plan-${problem.kod}`, seviye: "durdurur", nereye: DEVIR_TARGETS.devirRaporu, ayrinti: problem };
  const support = "Sorun sürerse Devir Raporu'nu (PDF) destek ekibine iletin";
  const neden = "Devirden sonra arşivin kapanışı ile yeni yılın açılışı kuruşu kuruşuna aynı olmalı; tutmayan hesapla devir yapılırsa yeni yılın bakiyeleri yanlış başlar";
  // D3 tur 4 (kâhin ↔ plan karşılaştırması §9 — EKSİK / KISMİ maddeler): her plan sorununda NE YAPMALI adım adım ve en sonda Ön İzleme'nin yeniden başlatılması; tutarlar yönüyle
  // (eksi işaret yerine "borç / alacak yönünde"), modül farkında hangi modül, cari farkında hangi hesap.
  const steps = (...list) => [...list, RESTART, support];
  switch (problem.kod) {
    case "yil-kapanmis":
      return devirIletisi({ ...base, baslik: "Bu Yıl Zaten Devredilmiş", neOldu: `${year} yılı için Kapanış Fişi zaten yazılmış`, neden: "Bir yıl yalnız bir kez devredilir; ikinci devir bakiyeleri iki kez taşır", neYapmali: ["Devir İçin Son İşlem Tarihi olarak henüz devredilmemiş yılın 31 Aralık'ını seçin", "Bu yılın devrini değiştirmek istiyorsanız Devri Yenile'yi kullanın"], nereye: DEVIR_TARGETS.yilSonuDevri });
    case "donem-sonucu-farki":
      return devirIletisi({ ...base, baslik: "Dönem Sonucu Tutmuyor", neOldu: `${year} yılının dönem sonucu Gelir Tablosu'nda ${tlText(problem.beklenenMinor)}, kapanışta ${tlText(problem.bulunanMinor)} (fark ${tlText(problem.beklenenMinor - problem.bulunanMinor)})`, neden, neYapmali: steps("Defter Mutabakatı'nı açıp farkı gösteren hesabı bulun", "Hesap planında olmayan bir gelir / gider hesabına kayıt varsa kaydı düzeltin"), nereye: DEVIR_TARGETS.defterMutabakati });
    case "onceki-yil-dengesiz":
      return devirIletisi({ ...base, baslik: "Önceki Yıl Sonucu Tutmuyor", neOldu: `${problem.yil} yılının Önceki Yıl Sonucu Fişi dengede değil (fark ${tlText(Math.abs(problem.farkMinor))})`, neden, neYapmali: steps(`Defter Mutabakatı'nı açıp ${problem.yil} yılının farkını gösteren hesabı bulun`, "Hesap planında olmayan bir gelir / gider hesabına kayıt varsa kaydı düzeltin"), nereye: DEVIR_TARGETS.defterMutabakati });
    case "sonuc-hesabi-kaldi":
      return devirIletisi({ ...base, baslik: "Gelir ve Gider Hesapları Kapanmıyor", neOldu: `Kapanıştan sonra gelir / gider hesaplarında bakiye kalıyor: ${listText((problem.hesaplar || []).map(row => `${accountText(row.hesap)} ${sideText(row.minor)}`))}`, neden, neYapmali: steps("Defter Mutabakatı'nı açıp bu hesapların kayıtlarını denetleyin", "Hesap planında olmayan bir alt hesaba yazılmış kayıt varsa kaydı düzeltin"), nereye: DEVIR_TARGETS.defterMutabakati });
    case "yedi-sinifi-kaldi":
      return devirIletisi({ ...base, baslik: "Maliyet Hesabı Kapanmıyor", neOldu: `${accountText(problem.hesap, problem.alt)} yansıtmayla kapanmıyor (${sideText(problem.minor)})`, neden, neYapmali: steps("Defter Mutabakatı'nı açıp bu hesabın kayıtlarını denetleyin", "Gider türü tanınmayan kayıt varsa gider türünü düzeltin"), nereye: DEVIR_TARGETS.defterMutabakati });
    case "modul-farki": {
      const module = MODULE_NAMES[MODULE_ACCOUNTS[problem.hesap]] || "ilgili modülün";
      return devirIletisi({ ...base, baslik: "Hesap Bakiyesi Modülle Tutmuyor", neOldu: `${accountText(problem.hesap, problem.alt)}${problem.cari ? ` (${party(problem.cari)})` : ""} hesabının ${dayText(K)} bakiyesi Ana Defter'de ${tlText(problem.beklenenMinor)}, ${module} açılışında ${tlText(problem.bulunanMinor)} (fark ${tlText(problem.beklenenMinor - problem.bulunanMinor)})`, neden, neYapmali: steps("Defter Mutabakatı'nı açıp bu hesabın farkını giderin", "Mutabakat Testi'ni çalıştırın; kırmızı madde kalmasın"), nereye: DEVIR_TARGETS.defterMutabakati });
    }
    case "cari-satir-farki":
      return devirIletisi({ ...base, baslik: "Cari Bakiyesi Tutmuyor", neOldu: `${party(problem.cari)} carisinin ${problem.hesap ? `${accountText(problem.hesap)} hesabındaki ` : ""}devir satırları ${dayText(K)} bakiyesini vermiyor (bakiye ${tlText(problem.beklenenMinor)}, satırların toplamı ${tlText(problem.bulunanMinor)})`, neden, neYapmali: steps("Carinin ekstresini açıp kesim günü bakiyesini denetleyin", "Mutabakat Testi'ni çalıştırın"), nereye: { ...DEVIR_TARGETS.cari, ...(problem.cari && !String(problem.cari).startsWith("plan:") ? { kayit: { tur: "cari", kimlik: problem.cari } } : {}) } });
    case "supheli-farki":
      return devirIletisi({ ...base, baslik: "Şüpheli Alacak Tutmuyor", neOldu: `${accountText(problem.hesap)}${problem.cari ? ` (${party(problem.cari)})` : ""} bakiyesi Ana Defter'de ${tlText(problem.beklenenMinor)}, şüpheli alacak kayıtlarında ${tlText(problem.bulunanMinor)}`, neden, neYapmali: steps("Cari › Şüpheli Alacaklar'da carinin kayıtlarını denetleyin", "Defter Mutabakatı'nı açıp şüpheli alacak hesabının farkını giderin", "Mutabakat Testi'ni çalıştırın"), nereye: DEVIR_TARGETS.supheli });
    case "siniflandirilmamis-tablo":
      return devirIletisi({ ...base, baslik: "Program Güncellemesi Gerekiyor", neOldu: "Veri dosyasında devirde ne olacağı bu sürümde tanımlı olmayan bir tablo var", neden: "Tanımsız tablonun kayıtları devirde kaybolabilir ya da iki yılda birden kalabilir", neYapmali: ["Programı en son sürüme güncelleyin", RESTART, support], nereye: DEVIR_TARGETS.yilSonuDevri });
    case "degismez": {
      const where = INVARIANT_TARGETS[problem.kod2] || (/^vergi-/.test(problem.kod2 || "") ? "kdvMahsup" : "defterMutabakati");
      const first = where === "stok" ? "Stok'ta bu ürünlerin kesim günü ve öncesindeki hareketlerini denetleyin" : where === "kdvMahsup" ? "Raporlar › Tüm Raporlar › KDV Özeti (Beyanname Hazırlığı) raporunda bu hesabın dönemlerini denetleyin" : "Defter Mutabakatı'nı açıp farkı gösteren hesabı bulun";
      return devirIletisi({ ...base, kod: `degismez-${problem.kod2 || "denetim"}`, baslik: "Devir Denetimi Tutmuyor", neOldu: invariantText(problem), neden, neYapmali: steps(first, "Mutabakat Testi'ni çalıştırın"), nereye: DEVIR_TARGETS[where] });
    }
    default:
      return devirIletisi({ ...base, baslik: "Devir Hesabı Tutmuyor", neOldu: "Devir hesabında beklenmeyen bir tutarsızlık bulundu", neden, neYapmali: ["Mutabakat Testi'ni çalıştırın", RESTART, support], nereye: DEVIR_TARGETS.mutabakatTesti });
  }
}

// Yılın (rakamla) belirtme hâli eki: 2026'yı, 2027'yi, 2025'i, 2029'u, 2023'ü, 2030'u … (son okunan sözcüğün ünlüsüne ve sonuna göre).
const YEAR_SUFFIX_ONES = ["", "'i", "'yi", "'ü", "'ü", "'i", "'yı", "'yi", "'i", "'u"];
const YEAR_SUFFIX_TENS = ["", "'u", "'yi", "'u", "'ı", "'yi", "'ı", "'i", "'i", "'ı"];
const yearAccusative = year => {
  const n = Number(year);
  if (!Number.isInteger(n)) return `${year}'ı`;
  if (n % 10) return `${year}${YEAR_SUFFIX_ONES[n % 10]}`;
  if (n % 100) return `${year}${YEAR_SUFFIX_TENS[(n % 100) / 10]}`;
  return `${year}${n % 1000 ? "'ü" : "'i"}`;
};
const monthAccusative = ym => `${monthText(ym).replace(/ \d{4}$/, "")} ${yearAccusative(ym.slice(0, 4))}`;

/**
 * 2.5.2 D4a TUR 8 (İş 2 — S-D4A2-1 = A; DEVİR NEDEN DURDU): KDV mahsubu yapılmamış aylar. Cümle kararın (2)'si AYNEN: ne oldu "<Ay Yıl> KDV mahsubu yapılmamış (Hesaplanan KDV <tutar>,
 * İndirilecek KDV <tutar>)"; neden — devredilen yılın günleri yeni yıl dosyasında kapalı, mahsup sonradan yazılamaz, devreden KDV yeni yıla geçmez; ne yapmalı "Devirden önce KDV Mahsubu'ndan
 * <Ay Yıl>'ı mahsup edin, sonra devri yeniden başlatın"; birden çok ay birlikte. Adım gerçekten yürüsün diye (DEVİR NEDEN DURDU): ay Dönem Kilidi içindeyse ya da sonraki bir ay mahsup
 * edilmişse (KDV Mahsup Fişi ekranı o durumda mahsubu reddeder) önce o engelin adımı yazılır.
 */
// 2.5.2 D4a TUR 9 (BM-D4A8-3 (3) — BAŞ MİMAR KARARI, metin): uzun ay listesinde (3'ten çok ay) 'ne oldu' ilk üç ay + "ve N ay daha", tam liste Devir Raporu'nun ayrıntısında
// (iletinin `tamListe` alanı → report.mjs "Ayrıntı" satırı); 'ne yapmalı' ilk ve son ayı söyler; kilit / sonraki mahsup adımlarındaki ay listeleri de aynı kısaltmayla (ilk – son ay + sayı).
export const KDV_AY_KISA = 3;
const monthSpan = months => (months.length > KDV_AY_KISA ? `${monthText(months[0])} ile ${monthText(months.at(-1))} arasındaki ${months.length} ay` : listText(months.map(monthText)));
// 2.5.2 KTB (a) (S-D4A8-2 = C, S-D4A11-1 = A; DEVİR NEDEN DURDU): eski 'ne yapmalı' cümlesi AYNEN kalır, ardına 'Sırayla Mahsup Et' düğmesi adıyla ve ekran yoluyla gelir — yalnız
// düğmenin yılı (bugünün yılı − 1; routes/tax.mjs sequenceState) bu ayların yılıysa (düğme başka yılı mahsup ederdi). today verilmezse (eski çağıran) adım yazılmaz.
export const SIRAYLA_DUGME = "Sırayla Mahsup Et";
export function kdvMahsupsuzIletisi(rows = [], { today = "" } = {}) {
  const list = [...rows].sort((a, b) => (a.ay < b.ay ? -1 : a.ay > b.ay ? 1 : 0));
  const later = [...new Set(list.flatMap(row => row.sonrakiMahsuplar || []))].sort();
  const locked = list.filter(row => row.kilitli);
  const steps = [];
  if (locked.length) {
    const first = list[0].ay;
    steps.push(`${monthSpan(locked.map(row => row.ay))} Dönem Kilidi içinde; önce Yönetim › Sistem › Dönem Kilidi'nde Son Kapalı Gün (Dahil) alanına ${dayText(dayBefore(`${first}-01`))} yazıp Kilitle'yi seçin (kilit geriye alınır)`);
  }
  if (later.length) steps.push(`Sonraki ay${later.length > 1 ? "ların" : "ın"} mahsubu yapılmış (${monthSpan(later)}); önce ${later.length > 1 ? "bu mahsupları en yeniden başlayarak" : "bu mahsubu"} geri alın`);
  const where = DEVIR_TARGETS.kdvMahsup.ekran;
  steps.push(list.length > KDV_AY_KISA
    ? `Devirden önce ${where} ile mahsubu yapılmamış ${list.length} ayı, ilki ${monthText(list[0].ay)} ve sonuncusu ${monthText(list.at(-1).ay)} olmak üzere en eskiden başlayarak sırayla mahsup edin, sonra devri yeniden başlatın`
    : `Devirden önce ${where} ile ${listText(list.map(row => monthAccusative(row.ay)))} ${list.length > 1 ? "sırayla " : ""}mahsup edin, sonra devri yeniden başlatın`);
  const buttonYear = /^\d{4}-/.test(today) ? String(Number(today.slice(0, 4)) - 1) : "";
  if (list.length && buttonYear && list.every(row => String(row.ay).slice(0, 4) === buttonYear)) {
    steps.push(`Ya da ${where} penceresindeki ${SIRAYLA_DUGME} düğmesiyle ${buttonYear} yılının mahsubu yapılmamış aylarını ilk aydan başlayarak tek seferde mahsup edin, sonra devri yeniden başlatın`);
  }
  const line = row => `${monthText(row.ay)} KDV mahsubu yapılmamış (Hesaplanan KDV ${tlText(row.hesaplananMinor)}, İndirilecek KDV ${tlText(row.indirilecekMinor)})`;
  const long = list.length > KDV_AY_KISA;
  return devirIletisi({
    kod: "kdv-mahsup-yapilmamis",
    seviye: "durdurur",
    baslik: list.length > 1 ? "KDV Mahsubu Yapılmamış Aylar Var" : "KDV Mahsubu Yapılmamış Ay Var",
    neOldu: long ? `${list.slice(0, KDV_AY_KISA).map(line).join("; ")}; ve ${list.length - KDV_AY_KISA} ay daha (tam liste Devir Raporu'nun ayrıntısında)` : list.map(line).join("; "),
    neden: "Devredilen yılın günleri yeni yıl dosyasında kapalıdır; mahsup fişi devirden sonra yazılamaz ve devreden KDV yeni yıla geçmez, bu yüzden devir duruyor",
    neYapmali: steps,
    nereye: DEVIR_TARGETS.kdvMahsup,
    ayrinti: list,
    // Tam liste (yalnız uzun listede): Devir Raporu'nun "Ayrıntı" satırı (report.mjs). Ekrandaki madde kısa kalır.
    ...(long ? { tamListe: `${list.map(line).join("; ")}.` } : {}),
    guvence: "Verileriniz değişmedi",
  });
}

/**
 * 2.5.2 D4a TUR 10 — İş 4 (S-D4A8-2 = B): devredilen yıldan ÖNCEKİ yılların KDV mahsubu yapılmamış ayları — UYARI (devri durdurmaz). Ne oldu: hangi yıllar, yıl başına ay sayısı ve Hesaplanan /
 * İndirilecek KDV toplamı (uzun listede ilk üç ay + "ve N ay daha", tam liste Devir Raporu'nun ayrıntısında); ne olur: bakiyeler bugünkü gibi dönemleriyle açılışla devreder, yeni yılın KDV
 * Özeti'nde 'Önceki Dönemden Devreden' devirsiz dosyadakinden farklı görünebilir (BİLİNEN FARK — kullanıcı kabul etti).
 */
export function oncekiYilKdvIletisi(rows = []) {
  const list = [...rows].sort((a, b) => (a.ay < b.ay ? -1 : a.ay > b.ay ? 1 : 0));
  const years = new Map();
  for (const row of list) {
    const y = String(row.ay).slice(0, 4);
    const sum = years.get(y) || { ay: 0, out: 0, input: 0 };
    sum.ay += 1;
    sum.out += row.hesaplananMinor || 0;
    sum.input += row.indirilecekMinor || 0;
    years.set(y, sum);
  }
  const yearLine = ([y, sum]) => `${y}: ${sum.ay} ay (Hesaplanan KDV ${tlText(sum.out)}, İndirilecek KDV ${tlText(sum.input)})`;
  const line = row => `${monthText(row.ay)} (Hesaplanan KDV ${tlText(row.hesaplananMinor)}, İndirilecek KDV ${tlText(row.indirilecekMinor)})`;
  const long = list.length > KDV_AY_KISA;
  const yearList = listText([...years.keys()]);
  return devirIletisi({
    kod: "onceki-yil-kdv-mahsubu",
    seviye: "uyarir",
    baslik: "Önceki Yıl KDV Mahsubu Yapılmamış",
    neOldu: `${yearList} ${years.size > 1 ? "yıllarında" : "yılında"} KDV mahsubu yapılmamış ${list.length} ay var — ${[...years].map(yearLine).join("; ")}. Aylar: ${long ? `${list.slice(0, KDV_AY_KISA).map(line).join("; ")}; ve ${list.length - KDV_AY_KISA} ay daha (tam liste Devir Raporu'nun ayrıntısında)` : list.map(line).join("; ")}`,
    neden: "Önceki yılların mahsupsuz ayları devri durdurmaz: 191 / 391 / 190 / 360 bakiyeleri bugünkü gibi dönemleriyle birlikte açılış olarak yeni yıla devreder; yeni yılın KDV Özeti'nde 'Önceki Dönemden Devreden' satırı devir yapılmamış dosyadakinden farklı görünebilir (hesap bakiyeleri aynıdır)",
    neYapmali: [
      "Bu ayların vergisi program dışında ödendiyse bir şey yapmanız gerekmez; devir sürer",
      `Mahsup etmek isterseniz devirden önce ${DEVIR_TARGETS.kdvMahsup.ekran} ile en eski aydan başlayarak sırayla mahsup edin`,
    ],
    nereye: DEVIR_TARGETS.kdvMahsup,
    ayrinti: list,
    ...(long ? { tamListe: `${list.map(line).join("; ")}.` } : {}),
  });
}

/** Değişmezin kullanıcı cümlesi (plan.mjs degismezler[].kod). */
function invariantText(row) {
  const a = tlText(row.beklenenMinor);
  const b = tlText(row.bulunanMinor);
  switch (row.kod2) {
    case "donem-sonucu":
      return `Kapanışta 590 / 591'e yazılacak dönem sonucu (${b}) Gelir Tablosu'nun dönem net kârıyla (${a}) tutmuyor`;
    case "onceki-yillar":
      return `Kapanmamış önceki yılların sonucu (${b}) Bilanço'daki geçmiş yıllar tutarıyla (${a}) tutmuyor`;
    case "stok-dss":
      return `Kapanıştan sonra 153 Ticari Mallar bakiyesi (${b}) dönem sonu stok değeriyle (${a}) tutmuyor`;
    case "stok-acilis":
      return `Stok açılış değerlerinin toplamı (${b}) arşivdeki 153 Ticari Mallar bakiyesiyle (${a}) tutmuyor`;
    case "stok-urun": {
      // D3 tur 4 (uzman görüşü (4)): ürün ürün — hangi ürün, arşivde ve açılışta kaç birim / kaç TL.
      const qty = (value, unit) => `${String(Math.round(Number(value) * 1000) / 1000).replace(".", ",")} ${unit || "Birim"}`;
      const list = (row.urunler || []).slice(0, 5).map(item => `${item.ad || item.kod || "adı okunamayan ürün"}: arşivde ${qty(item.arsivMiktar, item.birim)} / ${tlText(item.arsivDegerMinor)}, açılışta ${qty(item.acilisMiktar, item.birim)} / ${tlText(item.acilisDegerMinor)}`);
      return `${countText(row.bulunanMinor)} üründe kesim günü miktarı ya da değeri yeni yılın açılışıyla tutmuyor${list.length ? ` (${listText(list)}${row.bulunanMinor > list.length ? " …" : ""})` : ""}`;
    }
    case "sonuc-sifir":
      return `Kapanıştan sonra gelir / gider hesaplarında toplam ${b} bakiye kalıyor`;
    case "gecici-hesap":
      return `Yeni yılın 519 Eşleştirilecek Açılış Bakiyeleri (${b}) arşivdeki bakiyesiyle (${a}) tutmuyor`;
    case "denge":
      return `Arşivin kapanış bilançosu dengede değil (fark ${b})`;
    default:
      if (/^vergi-\d{3}$/.test(row.kod2 || "")) return `${accountText(row.kod2.slice(6))} açılışı (${b}) arşivdeki bakiyesiyle (${a}) tutmuyor`;
      return `Devir denetimi tutmadı (beklenen ${a}, bulunan ${b})`;
  }
}

/**
 * Ön denetim. facts: readDevirFacts().preflight; plan: buildDevirPlan() çıktısı; context: { isRoot (001), today, readProblems, names (cari kimliği → ad), repeats (hazırlanamayan tekrarlar: { stopped, unread }) }. decisions: test içindir (varsayılan
 * DEVIR_DECISIONS). Dönüş: { durdurur: [ileti], uyarir: [ileti], gecebilir: boolean } — ileti: iletiler.mjs devirIletisi (kod, seviye, baslik, neOldu, neden, neYapmali, nereye, git, metin,
 * adet?, ornek?, belirgin?, ayrinti?). Sıra kararlı: aşağıdaki denetim sırası (aynı olgu → aynı liste).
 */
export function devirPreflight(facts = {}, plan = null, { isRoot = false, today = "", readProblems = [], names = new Map(), repeats: unready = null, decisions = DEVIR_DECISIONS } = {}) {
  const stop = [];
  const warn = [];
  const K = plan?.meta?.K || facts.K || "";
  const Kt = dayText(K);
  const year = K ? K.slice(0, 4) : "";
  const block = spec => stop.push(devirIletisi({ ...spec, seviye: "durdurur" }));
  const notice = spec => warn.push(devirIletisi({ ...spec, seviye: "uyarir" }));
  // S-2 / S-3 kararının TEK dalı (A DURDURUR · B UYARIR · C söylenmez — plan.mjs DEVIR_DECISIONS).
  const byDecision = (decision, spec) => (decision === "A" ? block(spec) : decision === "B" ? notice(spec) : null);
  const count = value => Number(value?.adet) || 0;
  // ---- DURDURUR: AYNI YIL İKİNCİ KEZ DEVREDİLEMEZ (D3 tur 4 — BAŞ MİMAR KARARI 27.11, kullanıcının "devir yarıda kalırsa veya tekrar çalıştırılırsa çift kayıt oluşmasın" sorusu
  // üzerine): o yılın devri yapılmışsa (çalışma dosyasının devir yılları ya da şirketin arşiv kaydı o yılı gösteriyorsa) DURUR — çare Devri Yenile / Devri Geri Al; devredilmiş yıldan
  // ÖNCEKİ bir yılın devri de DURUR. Dosya ayarında olup arşiv kaydında olmayan yıl yarıda kalmış devirdir (tasarım §4.2) — ayrı neden, çare destek / Devir Yedekleri.
  // Takas öncesi aynı denetimin yinelenmesi devri UYGULAYAN pakette (D4).
  const years = facts.devirYillari || { dosya: [], kayit: [] };
  const registered = new Map((years.kayit || []).map(row => [row.yil, row]));
  const marked = new Map((years.dosya || []).map(row => [row.yil, row]));
  const half = [...marked.keys()].filter(item => !registered.has(item)).sort();
  if (year && registered.has(year)) {
    const entry = registered.get(year);
    const raw = String(marked.get(year)?.tarih || entry.tarih || "");
    const when = localStamp(raw).gun || dayText(raw.slice(0, 10));
    block({
      kod: "devir-yil-devredilmis", baslik: "Bu Yıl Zaten Devredildi",
      neOldu: `${year} yılı${when ? ` ${when} tarihinde` : ""} zaten devredilmiş; şirketin ${year} arşivi kayıtlı${entry.dosyaVar ? "" : ", ancak arşiv dosyası bulunamadı"}`,
      neden: "Bir yıl yalnız bir kez devredilir; ikinci devir aynı yılın bakiyelerini yeni yıla ikinci kez taşır ve kayıtlar çift sayılır",
      neYapmali: [
        ...(entry.dosyaVar ? [] : ["Yönetim › Yedekler › Devir Yedekleri'nde bu yılın devir yedeğini denetleyin; arşiv dosyası geri gelmeden Devri Yenile ve Devri Geri Al yapılamaz, gerekirse destek ekibine haber verin"]),
        `${year} yılında düzeltme yapmanız gerekiyorsa Yıl Sonu Devri'nde Devri Yenile'yi kullanın`,
        "Devri baştan yapmak istiyorsanız önce Devri Geri Al ile bu devri geri alın, sonra yeniden devredin",
      ],
      nereye: entry.dosyaVar ? DEVIR_TARGETS.yilSonuDevri : DEVIR_TARGETS.devirYedekleri, ayrinti: { yil: year, dosyaVar: entry.dosyaVar },
    });
  }
  const laterYears = year ? [...new Set([...registered.keys(), ...marked.keys()])].filter(item => item > year).sort() : [];
  if (laterYears.length) {
    const last = laterYears.at(-1);
    block({
      kod: "devir-sonraki-yil-devredilmis", baslik: "Sonraki Yıl Devredilmiş",
      neOldu: `${listText(laterYears)} yılı zaten devredilmiş; seçilen ${year} yılı ondan önce`,
      neden: `${last} yılı devredildiğinde ${year} ve öncesindeki kayıtlar arşive geçti; devredilmiş yıldan önceki bir yıl ayrıca devredilemez`,
      neYapmali: [`Devir İçin Son İşlem Tarihi olarak ${last} yılından sonraki, henüz bitmiş ve devredilmemiş bir yılın 31 Aralık'ını seçin`, `Eski yılda düzeltme gerekiyorsa ${last} yılının devri için Devri Yenile'yi kullanın`],
      nereye: DEVIR_TARGETS.yilSonuDevri, ayrinti: { yil: year, sonrakiYillar: laterYears },
    });
  }
  if (half.length) {
    block({
      kod: "devir-yarim-kalmis", baslik: "Önceki Devir Yarıda Kalmış",
      neOldu: `Veri dosyası ${listText(half)} yılının devredildiğini gösteriyor, ancak şirketin arşiv kaydında bu yılın arşivi yok`,
      neden: "Önceki devir tamamlanmadan kesilmiş olabilir; durum netleşmeden yeni devir yapılırsa aynı yıl iki kez taşınabilir",
      neYapmali: ["Programı kapatıp yeniden açın; yarıda kalan devir açılışta tanınırsa bu neden kalkar", "Sorun sürerse Yönetim › Yedekler › Devir Yedekleri'ndeki devir öncesi yedeği silmeden destek ekibine haber verin", RESTART],
      nereye: DEVIR_TARGETS.devirYedekleri, ayrinti: { yillar: half },
    });
  }
  // ---- DURDURUR (§5 + G4) ----
  if (count(facts.eBelgeBekleyen)) {
    const n = count(facts.eBelgeBekleyen);
    const tests = (facts.eBelgeBekleyen.ornek || []).filter(row => TEST_SERIES.test(row.number || ""));
    block({
      kod: "e-belge-bekleyen", baslik: "Gönderilecek e-Belge",
      neOldu: `${Kt} ve öncesi tarihli ${countText(n)} e-Belge Gönderilecekler'de bekliyor${sampleText(facts.eBelgeBekleyen.ornek)}`,
      neden: "Gönderilmemiş belge yeni yılda gönderilirse arşivdeki kaydıyla ayrışır; bu belgeler gönderilmeden ya da iptal edilmeden devir başlatılmaz",
      neYapmali: ["Faturalar › Gönderilecekler'i açın", "Gönderilecek belgeleri Gönder ile gönderin", "Gönderilmeyecek belgeyi iptal edin", ...(tests.length ? [`Test serisi numaralı belgeleri (${listText(tests.slice(0, 3).map(row => row.number))}) göndermeyin, iptal edin`] : []), RESTART],
      nereye: DEVIR_TARGETS.gonderilecekler, adet: n, ornek: facts.eBelgeBekleyen.ornek,
    });
  }
  if (count(facts.eBelgeListedenSilinen)) {
    const n = count(facts.eBelgeListedenSilinen);
    block({
      kod: "e-belge-listeden-silinen", baslik: "Listeden Silinen e-Belge",
      neOldu: `${Kt} ve öncesi tarihli ${countText(n)} e-Belge Listeden Sil ile gönderilmeyecek olarak bırakılmış${sampleText(facts.eBelgeListedenSilinen.ornek)}`,
      neden: "Bu belgeler yeni yılda gönderilirse numara sırası çakışabilir",
      neYapmali: ["Faturalar › Gönderilecekler'de bu belgeleri bulun", "Belgeyi gönderin ya da iptal edin", RESTART],
      nereye: DEVIR_TARGETS.gonderilecekler, adet: n, ornek: facts.eBelgeListedenSilinen.ornek,
    });
  }
  if (count(facts.eBelgeBelirsiz)) {
    const n = count(facts.eBelgeBelirsiz);
    block({
      kod: "e-belge-belirsiz", baslik: "Sonucu Belirsiz e-Belge Gönderimi",
      neOldu: `${countText(n)} e-Belgenin gönderim sonucu henüz belli değil${sampleText(facts.eBelgeBelirsiz.ornek)}`,
      neden: "Belgenin gidip gitmediği bilinmeden devredilirse yeni yılda ikinci kez gönderilebilir ya da hiç gönderilmemiş kalabilir",
      neYapmali: ["Faturalar'da belgeyi açın", "Durum Sorgula ile sonucunu öğrenin", "Gitmediyse yeniden gönderin; gittiyse başka bir şey yapmanız gerekmez", RESTART],
      nereye: DEVIR_TARGETS.faturalar, adet: n, ornek: facts.eBelgeBelirsiz.ornek,
    });
  }
  if (count(facts.taslakFatura)) {
    const n = count(facts.taslakFatura);
    block({
      kod: "taslak-fatura", baslik: "Taslak Fatura",
      neOldu: `${Kt} ve öncesi tarihli ${countText(n)} taslak fatura var${sampleText(facts.taslakFatura.ornek)}`,
      neden: "Taslak fatura devirde ne arşive ne yeni yıla kesin kayıt olarak geçer",
      neYapmali: ["Faturalar'da taslakları açın", "Taslağı kaydedin ya da silin", RESTART],
      nereye: DEVIR_TARGETS.faturalar, adet: n, ornek: facts.taslakFatura.ornek,
    });
  }
  if (count(facts.bankaIsi)) {
    const n = count(facts.bankaIsi);
    block({
      kod: "banka-isi", baslik: "Bekleyen Banka İşi",
      neOldu: `${countText(n)} banka / POS işi bekliyor (ör. ay sonu komisyon faturası)${facts.bankaIsi.enEski ? `; en eskisinin tarihi ${dayText(facts.bankaIsi.enEski)}` : ""}`,
      neden: "Bekleyen iş devirden sonra tamamlanırsa kaydı yanlış yıla düşer",
      neYapmali: ["Banka › Bekleyen İşler'i açın", "İşleri tamamlayın ya da iptal edin", RESTART],
      nereye: DEVIR_TARGETS.bankaIsleri, adet: n,
    });
  }
  if (facts.defterMutabakati && facts.defterMutabakati.ok === false) {
    const farklar = (facts.defterMutabakati.farklar || []).map(row => `${accountText(row.hesap)}: fark ${tlText(Math.round(Number(row.fark) * 100))}`);
    block({
      kod: "defter-mutabakati", baslik: "Defter Mutabakatı",
      neOldu: `Ana Defter alt defterlerle tutmuyor${facts.defterMutabakati.dengeli === false ? " (defter dengesiz)" : ""}${farklar.length ? `: ${listText(farklar)}` : ""}`,
      neden: "Tutmayan defterle devredilirse yeni yılın açılış bakiyeleri yanlış olur",
      neYapmali: ["Raporlar › Ana Defter › Defter Mutabakatı'nı açın", "Farkı gösteren hesabın alt defterindeki (cari, kasa, banka, stok ya da evrak) kayıtlarını Ana Defter'le karşılaştırıp yanlış kaydı düzeltin", "Farkı bulamazsanız Mutabakat Testi'ni çalıştırıp sonucunu destek ekibine iletin", RESTART],
      nereye: DEVIR_TARGETS.defterMutabakati, ayrinti: facts.defterMutabakati.farklar,
    });
  }
  // S-2 (KG-16): "Açılış Olabilir" onay bekleyen kayıt.
  if (count(facts.acilisOlabilir)) {
    const n = count(facts.acilisOlabilir);
    byDecision(decisions.S2, {
      kod: "acilis-olabilir", baslik: decisions.S2 === "A" ? "Açılış Olabilir Kayıtları Onaylayın" : "Açılış Olabilir Kayıtları",
      neOldu: `${Kt} ve öncesi tarihli ${countText(n)} kayıt "Açılış Olabilir" listesinde onay bekliyor`,
      neden: "Bu kayıtların açılış mı olağan hareket mi olduğu devirden sonra yalnız Devri Yenile ile değiştirilebilir",
      neYapmali: ["Yönetim › Sistem › Açılış Olabilir Kayıtlar'ı açın", "Her kaydı onaylayın ya da reddedin", RESTART],
      nereye: DEVIR_TARGETS.acilisOlabilir, adet: n,
    });
  }
  // S-3 (KG-15): düzeltilmemiş Kural Değişikliği Farkı. D3 tur 3: S-KD-1 (alt defter farkı ayrı madde, çare Kilidi Aç → Yeniden Kilitle) ve S-KD-2 (düzeltme fişi kilit yüzünden
  // K'den sonraya düşüyorsa ya da düşmüşse ayrı madde, çare kilidi geri al → fişi eski yılda yaz → yeniden kilitle). Üçü de S-3'ün dalıyla (A DURDURUR).
  const rule = facts.kuralFarki || {};
  if (rule.dondurmaSuruyor) {
    block({
      kod: "dondurma-suruyor", baslik: "Dönem Kilidi Dondurması Sürüyor",
      neOldu: "Kilitli dönemin defteri şu anda donduruluyor",
      neden: "Dondurma bitmeden kilitli dönemin kesin bakiyeleri okunamaz",
      neYapmali: ["Yönetim › Sistem › Dönem Kilidi'nde dondurmanın bitmesini bekleyin", RESTART],
      nereye: DEVIR_TARGETS.donemKilidi,
    });
  }
  const lineText = (rule.fisSatirlari || []).map(line => `${accountText(line.hesap, line.alt)} ${line.borc ? `borç ${tlText(line.borc)}` : `alacak ${tlText(line.alacak)}`}`);
  const sourceText = rule.kaynakSayisi ? `${countText(rule.kaynakSayisi)} kayıtta ` : "";
  const cover = rule.kapsam ? `${dayText(rule.kapsam)} ve öncesi` : "kilitli dönem";
  const old = rule.eskiYil || null;
  const profitText = old && old.karEtkisiMinor ? `${year} yılının dönem sonucu ${tlText(Math.abs(old.karEtkisiMinor))} ${old.karEtkisiMinor < 0 ? "azalır" : "artar"}` : "";
  // 2.5.1 KİLİT PAKETİ TUR 2 — BM (b): adımlar EKRANDAKİ adlarla (Yönetim › Sistem › Dönem Kilidi ve Mutabakat kartı: "Son Kapalı Gün (Dahil)" alanı, "Kilitle" ve "Kilidi Kaldır" düğmeleri —
  // client/admin.html); önceden "kilidi … gününe alın" / "Kilidi Aç" / "Yeniden Kilitle" (ekranda yok). BM (c) (BM-T5-3 ile aynı düzen; S-KD2-3 = A): etkin Kural Farkı Düzeltme Fişi varken
  // kilit geriye alınamaz / kaldırılamaz (sunucu reddeder) → önce fiş Ters Kaydet ile geri alınır. Etkin fişler ön denetimin olgusundan (rule.etkinFisler).
  const lockDay = day => `Son Kapalı Gün (Dahil) alanına ${dayText(day)} yazıp Kilitle'yi seçin`;
  const activeVouchers = rule.etkinFisler || [];
  // 2.5.2 D4a TUR 7 (İş 1 (c) BM-K2-1; d4a7-tasarim.md §0 (c)): adım SUNUCUNUN kilit kuralıyla (routes/ledger.mjs unlockBlock — KİLİT TUR 4a, S-KLDK-1 = A, kullanıcı 03.12.2026 03:57 UTC):
  // kilit, etkin fişin DÜZELTTİĞİ günün (fiş tarihi − 1) ÖNCESİNE alınamaz; o güne ya da sonrasına alınabilir (fiş yerinde kalır). lockTo verilirse YALNIZ o güne inişi engelleyen fişler
  // yazılır (engelleyen yoksa adım yok — kullanıcı gereksiz Ters Kaydet yapmaz); verilmezse (Kilidi Kaldır) bütün etkin fişler.
  // 2.5.2 D4c TUR 4 — İş 4 (K; S-DKK4A-1 = A): plan olgusu Dönem Kilidi'nin KENDİ iletisini taşıyorsa (rule.kilitPlani — K'den önceki güne iniş; rule.kaldirPlani — Kilidi Kaldır;
  // lib/lock-guide.mjs createLockGuide.unlock, PUT'un 409 iletisiyle aynı işlev) adımlar ondan: son adım (hedef) hariç hepsi — kilidin fişin düzelttiği güne alınması gerekiyorsa o da,
  // fişler düzelttiği güne göre gruplu. Plan yoksa (eski olgu / engelleyen fiş yok) bugünkü adım AYNEN.
  const reverseFirst = (what, lockTo = null) => {
    const planned = lockTo ? rule.kilitPlani : rule.kaldirPlani;
    if (planned && Array.isArray(planned.neYapmali)) return planned.neYapmali.slice(0, -1);
    const blocking = lockTo ? activeVouchers.filter(row => lockTo < dayBefore(row.tarih)) : activeVouchers;
    return blocking.length
      ? [`Önce ${DEVIR_TARGETS.kuralFarki.ekran}'nde Yazılmış Düzeltme Fişleri'nden ${listText(blocking.map(row => `${row.no} (${dayText(row.tarih)})`))} ${blocking.length > 1 ? "fişlerini" : "fişini"} Ters Kaydet ile geri alın; ${blocking.length > 1 ? "fişler" : "fiş"} etkinken kilit ${what}`]
      : [];
  };
  const lockSteps = (lockBack, fixSteps = []) => [
    // İş 4 (K): ilk adım Dönem Kilidi iletisinin hedef adımı (aynı cümle) — plan K'den önceki güne inişinse.
    rule.kilitPlani && lockBack === dayBefore(K) && Array.isArray(rule.kilitPlani.neYapmali) ? rule.kilitPlani.neYapmali.at(-1) : `Yönetim › Sistem › Dönem Kilidi'nde ${lockDay(lockBack)} (kilit geriye alınır)`,
    ...(old && old.tutarMinor ? [`Yönetim › Sistem › Kural Farkı Düzeltme Fişi'nde ön izlemedeki fişi kaydedin (tarihi ${dayText(K)}, tutarı ${tlText(old.tutarMinor)})`] : []),
    ...fixSteps,
    `Dönem Kilidi'nde yeniden ${lockDay(rule.kilit || K)}`,
    "Dondurma bitince Ön Denetim adımında Yeniden Denetle'ye basın",
  ];
  if ((Number(rule.satir) || 0) > 0) {
    if (K && rule.fisTarihi && rule.fisTarihi > K && rule.kOncesiFark) {
      // S-KD-2 = A: fiş kilit yüzünden K+1'e (yeni yıla) düşecek — devir DURUR, fark ait olduğu yılda düzeltilir.
      byDecision(decisions.S3, {
        kod: "kural-farki-kilit", baslik: "Kural Farkı Eski Yılda Düzeltilmeli",
        neOldu: `Dönem Kilidi ${dayText(rule.kilit)} gününde; kilitli dönemde (${cover}) ${sourceText}Kural Değişikliği Farkı var ve Kural Farkı Düzeltme Fişi kilit yüzünden ${dayText(rule.fisTarihi)} tarihine, yani yeni yıla düşüyor${lineText.length ? ` (bugünkü fiş: ${listText(lineText)})` : ""}`,
        neden: `Fark ${year} ve öncesindeki kayıtlara ait; fiş yeni yılda yazılırsa ${year} yılının kârı yanlış devreder${profitText ? `. Fiş ${year} içinde yazılınca ${profitText}` : ""}`,
        neYapmali: [...reverseFirst(`${dayText(dayBefore(K))} gününe alınamaz`, dayBefore(K)), ...lockSteps(dayBefore(K))],
        nereye: DEVIR_TARGETS.donemKilidi, ayrinti: { fisTarihi: rule.fisTarihi, eskiYil: old },
      });
    } else {
      byDecision(decisions.S3, {
        kod: "kural-farki", baslik: decisions.S3 === "A" ? "Kural Farkı Düzeltme Fişi'ni Yazın" : "Kural Değişikliği Farkı",
        neOldu: `Kilitli dönemde (${cover}) ${sourceText}düzeltilmemiş Kural Değişikliği Farkı var${rule.tutarMinor ? `; Kural Farkı Düzeltme Fişi'nin yazacağı tutar ${tlText(rule.tutarMinor)}` : ""}${lineText.length ? ` (${listText(lineText)})` : ""}`,
        neden: "Kilitli dönemin defteri eski kuralla donmuş; fark düzeltilmeden devredilirse arşivin kapanışı güncel kuralla tutmaz",
        neYapmali: ["Yönetim › Sistem › Kural Farkı Düzeltme Fişi'ni açın", `Ön izlemedeki fişi kaydedin${rule.fisTarihi ? ` (tarihi ${dayText(rule.fisTarihi)})` : ""}`, RESTART],
        nereye: DEVIR_TARGETS.kuralFarki,
      });
    }
  }
  if ((Number(rule.altDefter) || 0) > 0) {
    // S-KD-1 = A: fişin düzeltemediği alt defter farkı (cari / alt hesap başına; toplamı 0 olsa da) — devir DURUR, çare Kilidi Aç → Yeniden Kilitle.
    const rows = rule.altDefterSatirlari || [];
    const shown = rows.slice(0, 6).map(row => `${row.cari ? `${row.cariAd || "adı okunamayan cari"} — ` : ""}${accountText(row.hesap, row.alt)}: ${sideText(row.minor)}`);
    const byParty = new Map();
    for (const row of rows) if (row.cari) byParty.set(row.cari, (byParty.get(row.cari) || 0) + row.minor);
    const zero = [...byParty.values()].some(sum => sum === 0) ? " Carinin toplamı 0,00 TL görünse de hesaplar ayrı ayrı tutmuyor." : "";
    // 2.5.1 KİLİT PAKETİ — BM-T5-3 (S-KD2-3 = A): etkin Kural Farkı Düzeltme Fişi varken Dönem Kilidi kaldırılamaz (sunucu reddeder) → önce fiş Ters Kaydet ile geri alınır (reverseFirst,
    // yukarıda); fiş yokken ilk adım Kilidi Kaldır. Tur 2 — BM (b): adımlar ekrandaki adlarla.
    byDecision(decisions.S3, {
      kod: "kural-farki-alt-defter", baslik: "Kilidi Açıp Yeniden Kilitleyin",
      neOldu: `Kilitli dönemde (${cover}) alt defter hesaplarında Kural Değişikliği Farkı var: ${shown.length ? listText(shown) : `${countText(rule.altDefter)} hesap`}${rows.length > 6 ? ` ve ${countText(rows.length - 6)} satır daha` : ""}.${zero}`,
      neden: "Alt defter hesabının (cari, banka, kasa, evrak) farkı Kural Farkı Düzeltme Fişi'yle düzeltilemez; düzeltilmeden devredilirse yeni yılın açılışı alt defterle tutmaz",
      neYapmali: [...reverseFirst("kaldırılamaz"), "Yönetim › Sistem › Dönem Kilidi'nde Kilidi Kaldır'ı seçin", `Sonra ${lockDay(rule.kilit || rule.kapsam || K)}; kilitli dönem güncel kuralla yeniden donar`, "Dondurma bitince Ön Denetim adımında Yeniden Denetle'ye basın"],
      nereye: DEVIR_TARGETS.donemKilidi, ayrinti: rows,
    });
  }
  if (K && rule.kOncesiFark && (rule.yeniYilFisleri || []).length) {
    // S-KD-2 = A: düzeltme fişi yeni yılın içinde yazılmış (kilit K'deyken) — fark ait olduğu yılda olmalı.
    const vouchers = rule.yeniYilFisleri;
    byDecision(decisions.S3, {
      kod: "kural-farki-fis-yeni-yilda", baslik: "Kural Farkı Fişi Yeni Yılda",
      // 2.5.3 P3b (B 212 (4)): numara metni 'Fiş …' ile başlar — 'Kural Farkı Düzeltme Fişi Fiş …' yinelenmesi kalktı (kilit rehberinin 'Fiş … numaralı … Fişi' düzeni).
      neOldu: `${listText(vouchers.map(row => `${row.no} (${dayText(row.tarih)}, ${tlText(row.tutarMinor)})`))} numaralı Kural Farkı Düzeltme ${vouchers.length > 1 ? "Fişleri" : "Fişi"} yeni yılın içinde yazılmış; düzelttiği fark ${year} ve öncesindeki kayıtlara ait`,
      neden: `Fark ait olduğu yılda olmalı; fiş yeni yılda kalırsa ${year} yılının kârı yanlış devreder${profitText ? `. Fiş ${year} içinde yazılınca ${profitText}` : ""}`,
      // İş 4 (K): ters kayıt adımları Dönem Kilidi iletisinden (kilitli dönemdeki fiş için önce kilit fişin düzelttiği güne) — plan yoksa bugünkü adım.
      neYapmali: [...(rule.kilitPlani ? reverseFirst("", dayBefore(K)) : ["Yönetim › Sistem › Kural Farkı Düzeltme'de bu fişi Ters Kaydet ile geri alın"]), ...lockSteps(dayBefore(K)).filter(step => !step.startsWith("Dondurma")), "Dondurma bitince Ön Denetim adımında Yeniden Denetle'ye basın"].filter((step, index, all) => all.indexOf(step) === index),
      nereye: DEVIR_TARGETS.kuralFarki, ayrinti: { fisler: vouchers, eskiYil: old },
    });
  }
  // 2.5.2 D4a TUR 7 (İş 1 (b) / (e); d4a7-tasarim.md §0 (c)): açılışı bu sürümde yazılamayan banka bakiyesi — sahibi bulunamayan alt hesap ve bankaya geçmemiş POS tahsilatı (planın banka
  // satırları; seçim devri başlatan uçtakiyle AYNI — routes/devir.mjs) ÖN İZLEMEDE de DURDURUR. Önceden ön izleme "Devir Yapılabilir" diyor, kuru koşu yanlış nedenle ("Devir Denetimi
  // Tutmadı" — 108 farkı) duruyor, gerçek neden yalnız takas başlatılınca çıkıyordu (DEVİR NEDEN DURDU).
  const bankRows = plan?.newYear?.banka || [];
  const unassigned = bankRows.filter(row => row.atanmamis && row.minor && !((row.hesap === "102" && row.alt === "102.00") || (row.hesap === "108" && row.alt === "108.00"))).map(row => ({ hesap: row.hesap, alt: row.alt, ad: row.ad, minor: row.minor }));
  if (unassigned.length) stop.push(devirTakasIletisi("atanmamis-banka", { kalemler: unassigned, kesim: K, onIzleme: true }));
  // KTA-X (S-D4A11-2 = A): bankaya geçmemiş POS tahsilatı devri artık DURDURMAZ ('pos-bekleyen' kalktı) — açılışı yeni yılda POS kaydının iziyle (apply.mjs). Yalnız bu sürümde doğru
  // açılamayan alt durum DURDURUR (posKarsilanmayan — routes/devir.mjs takas şartıyla AYNI seçim).
  const posStop = posKarsilanmayan(bankRows, plan?.newYear?.pos);
  if (posStop.length) stop.push(devirTakasIletisi("pos-bekleyen-kismi", { kalemler: posStop, kesim: K, onIzleme: true }));
  // 2.5.2 D4a TUR 7 (İş 1 (d)): K'den sonra ters kaydedilmiş ≤K fiş — ön izlemede DURDURUR (cümle devri başlatan uçtakiyle AYNI: tersKayitKSonrasiIletisi).
  if (Number(facts.tersKayitKSonrasi?.adet) > 0) stop.push(tersKayitKSonrasiIletisi(facts.tersKayitKSonrasi, K));
  // 2.5.2 D4a TUR 8 (İş 2 — S-D4A2-1 = A, kullanıcı 03.12.2026 06:35 UTC "ÖNERİNİ UYGULA"): K ve öncesinde KDV mahsubu yapılmamış ay devri DURDURUR (bütün aylar tek maddede).
  // 2.5.2 D4a TUR 10 — İş 4 (S-D4A8-2 = B — kullanıcı 04.12.2026 05:56 UTC, BM-SORU-4 (1) AYNEN): yalnız DEVREDİLEN yılın (K'nin yılı, Ocak–Aralık) mahsupsuz ayları DURDURUR (cümle ve
  // kısaltma S-D4A2-1 = A'nınki AYNEN); ÖNCEKİ yılların mahsupsuz ayları devri durdurmaz — ön izleme UYARIR (kural kitabının 'Önceki Yıl KDV Mahsubu Yapılmamış' adıyla) ve 191 / 391 / 190 / 360
  // bakiyeleri bugünkü gibi dönem boyutlu açılışla devreder.
  const unoffsetAll = facts.kdvMahsupsuz || [];
  const kdvYear = String(K || "").slice(0, 4);
  const unoffset = unoffsetAll.filter(row => String(row.ay).slice(0, 4) === kdvYear);
  const unoffsetOld = unoffsetAll.filter(row => String(row.ay).slice(0, 4) < kdvYear);
  if (unoffset.length) stop.push(kdvMahsupsuzIletisi(unoffset, { today }));
  if (unoffsetOld.length) warn.push(oncekiYilKdvIletisi(unoffsetOld));
  // Planın kendi sorunları (kapanış = açılış tutmuyor, sınıflandırılmamış tablo) ve değişmezleri.
  for (const problem of [...readProblems, ...(plan?.sorunlar || [])]) stop.push(problemIletisi(problem, { names, K }));
  for (const invariant of plan?.degismezler || []) if (!invariant.ok) stop.push(problemIletisi({ ...invariant, kod: "degismez", kod2: invariant.kod }, { names, K }));
  // 2.5.2 KTA-2 (b) — S-DKD2-2 = A (KULLANICI 10.12.2026 03:46 UTC, AYNEN: "soruların için önerilerini uygula." — BM-SORU-21): devredilen yılın mahsubu yapılmış ama KDV Mahsup Fişi
  // listesinde 'Mahsuptan Sonra Değişti' olan ayı devri DURDURUR (S-D4A8-2 = B'nin ayrımı AYNEN: önceki yılların aynı durumdaki ayı UYARIR). Olgu: facts.kdvMahsupSonrasi
  // (kdvMahsupSonrasiAylar — KDV ekranının 'Mahsuptan Sonra Değişti' durumuyla aynı ölçü + O-1 / S-DKSON-1 = A: son mahsuptan sonra karşılanmamış İndirilecek azalışı, ekranda o durum
  // görünmeden); olgu yoksa (okuyucu vermiyorsa) madde çıkmaz.
  const changedAll = facts.kdvMahsupSonrasi || [];
  // 2.5.3 P2 (S-O1K-1 = A): düşülmemiş azalış (azalis — önceki yılın ayı dahil) DURDURUR; önceki yılın Hesaplanan değişimi / İndirilecek artışı yalnız bilgi (KB2-3 = B).
  const changed = changedAll.filter(row => row.azalis || String(row.ay).slice(0, 4) === kdvYear);
  const changedOld = changedAll.filter(row => !row.azalis && String(row.ay).slice(0, 4) < kdvYear);
  if (changed.length) stop.push(kdvMahsupSonrasiIletisi(changed));
  if (changedOld.length) warn.push(kdvMahsupSonrasiIletisi(changedOld, { onceki: true }));
  // ---- UYARIR (§5 + G4) ----
  const offset = facts.aralikMahsubu;
  // 2.5.2 D4a TUR 8 (İş 2): Aralık mahsupsuz ve KDV'si varsa DURDURUR (yukarıda) aynı şeyi söyler — uyarı yalnız durdurma yokken.
  // Mahsup edilecek tutarı olmayan Aralık'ta (bos) uyarı da yok: KDV Mahsup Fişi o ayı reddeder, uyarı giderilemezdi.
  if (offset && !offset.yapildi && !offset.bos && !unoffset.some(row => row.ay === offset.ay)) {
    // B-11 (BAŞ MİMAR önerisi): Ocak başındaki devirlerin çoğu buna düşer — belirgin uyarı + bağlantı.
    notice({
      kod: "aralik-mahsubu", baslik: "Önce Aralık Mahsubunu Yapın",
      neOldu: `${monthText(offset.ay)} KDV Mahsup Fişi yapılmamış`,
      neden: `Devirden sonra yalnız Devri Yenile ile yapılabilir; ${monthText(offset.ay)} indirilecek ve hesaplanan KDV'si yeni yılın hiçbir mahsubuna girmez`,
      // 2.5.3 P3b (B 229): yol DEVIR_TARGETS.kdvMahsup'tan (Tüm Raporlar basamağı ve raporun tam adı; ikinci yazılmış kopya kalktı).
      neYapmali: [`${DEVIR_TARGETS.kdvMahsup.ekran} ile Aralık mahsubunu yapın`, RESTART],
      nereye: DEVIR_TARGETS.kdvMahsup, belirgin: true,
    });
  }
  if (count(facts.iceAktarma)) {
    const n = count(facts.iceAktarma);
    notice({
      kod: "ice-aktarma", baslik: "İçe Aktarmaların Geri Alınması Kapanacak",
      neOldu: `${Kt} ve öncesinde yapılmış ${countText(n)} içe aktarma var`,
      neden: "Devirden sonra bu içe aktarmaların Geri Al'ı kullanılamaz",
      neYapmali: ["Geri almak istediğiniz içe aktarma varsa devirden önce Taksitler'de Geri Al'ı kullanın"],
      nereye: DEVIR_TARGETS.taksitler, adet: n,
    });
  }
  // S-258-94 = A: günü gelip taslağı hazırlanamayan tekrar (routes/devir.mjs ön denetimden önce hazırlar). Kapanan yılın faturası eksik kalmasın diye söylenir; devir durmaz.
  if (unready?.stopped) {
    notice({
      kod: "tekrar-hazirlanamadi", baslik: "Tekrarlayan Fatura Hazırlanamadı",
      neOldu: `Günü gelen ${countText(unready.stopped)} tekrarlayan faturanın taslağı hazırlanamadı`,
      neden: "Faturanın carisi ya da kalemindeki ürün silinmiş",
      neYapmali: [`Bu faturayı ${Kt} ve öncesi için kesecekseniz devirden önce Faturalar'da elle girin`, RESTART],
      nereye: DEVIR_TARGETS.faturalar, adet: unready.stopped,
    });
  }
  if (unready?.unread) {
    notice({
      kod: "tekrar-arsiv-okunamadi", baslik: "Tekrarlayan Fatura Hazırlanamadı",
      neOldu: `${unready.unread} arşivi açılamadı; o yıldan gelen tekrarlayan faturanın taslağı hazırlanamadı`,
      neden: "Arşiv dosyası bulunamadı ya da bozuk; taslak arşiv açılınca hazırlanır",
      neYapmali: ["Destek ekibini arayın; arşiv devir yedeğinde duruyor", RESTART],
      nereye: DEVIR_TARGETS.faturalar,
    });
  }
  const repeats = plan?.newYear?.sablonlar || [];
  if (repeats.length) {
    notice({
      kod: "tekrarlayan-sablon", baslik: "Tekrarlayan Fatura Yeni Yılda Sürer",
      neOldu: `${countText(repeats.length)} fatura için Tekrarla açık`,
      neden: "Yeni yılda da günü gelince taslağı, geçen yılın faturasındaki kalem ve tutarlarla hazırlanır",
      neYapmali: ["Tutar yeni yılda değişecekse gelen son taslağı düzeltip kaydedin; o faturada Tekrarı Durdur'a, sonra Tekrarla'ya basın"],
      nereye: DEVIR_TARGETS.faturalar, adet: repeats.length,
    });
  }
  if (count(facts.gelenKutusu)) {
    const n = count(facts.gelenKutusu);
    notice({
      kod: "gelen-kutusu", baslik: "Alınmamış Gelen e-Fatura",
      neOldu: `Gelen e-Faturalar'da ${Kt} ve öncesi tarihli ${countText(n)} belge alınmamış`,
      neden: "Aralık faturaları devirden önce alınmalı; sonra yalnız Devri Yenile ile girilebilir",
      neYapmali: ["Faturalar › Gelen e-Faturalar'da belgeleri alın", RESTART],
      nereye: DEVIR_TARGETS.gelenKutusu, adet: n,
    });
  }
  if (count(facts.karsiligiGirilmemis)) {
    // S-PG-9 = B (KULLANICI 02.12.2026): bilgi satırı — devir DURMAZ. Ödeme gerçekten avans olabilir; gider olduğunu yalnız kullanıcı bilir.
    const open = facts.karsiligiGirilmemis;
    const n = count(open);
    const names = (open.cariler || []).slice(0, 5);
    const rest = (open.cariler || []).length - names.length;
    const part = open.tek && open.tek.acikMinor < open.tek.tutarMinor ? `${tlText(open.tek.acikMinor)} tutarındaki kısmının` : "";
    notice({
      kod: "karsiligi-girilmemis", baslik: "Karşılığı Girilmemiş Ödeme",
      neOldu: open.tek
        ? `${open.tek.ad}: ${dayText(open.tek.tarih)} tarihli ${tlText(open.tek.tutarMinor)} ödemenin ${part ? `${part} ` : ""}karşılığı girilmemiş`
        : `${countText(n)} ödemenin karşılığı girilmemiş (toplam ${tlText(open.toplamMinor)}): ${rest > 0 ? `${names.join(", ")} ve ${countText(rest)} cari daha` : listText(names)}`,
      neden: `Gider ise devirden sonra ${n === 1 ? "bu ödemenin" : "bu ödemelerin"} karşılığı yazılamaz; yeni yılda carinin borcu görünür`,
      neYapmali: [
        ...(open.kilitli ? [`Gider ise önce ${DEVIR_TARGETS.donemKilidi.ekran}'nde kilidi kaldırın; ödeme kilitli dönemde`] : []),
        ...(open.elle ? ["Gider ise devirden önce Vade Takip'te Karşılığını Yaz ile kapatın"] : []),
        ...(open.evrak ? ["Çek / senetle ödediyseniz borcu devirden önce cari kartında Alacak Yaz ile girin"] : []),
        "Gerçekten avanssa bir şey yapmayın; devir sürer",
      ],
      nereye: open.elle ? DEVIR_TARGETS.vadeTakip : DEVIR_TARGETS.cari, adet: n,
    });
  }
  if (count(facts.iptalSuresi)) {
    const n = count(facts.iptalSuresi);
    notice({
      kod: "iptal-suresi", baslik: "İptal Süresi Dolmamış e-Belge",
      neOldu: `${Kt} ve öncesi tarihli ${countText(n)} e-Arşiv / e-SMM belgesinin iptal süresi dolmadı`,
      neden: "Arşivde iptal yapılamaz",
      neYapmali: ["İptal edilecek belge varsa devirden önce Faturalar'da iptal edin"],
      nereye: DEVIR_TARGETS.faturalar, adet: n,
    });
  }
  const negativeStock = plan?.sayilar?.stok?.eksi || 0;
  if (negativeStock) {
    notice({
      kod: "eksi-stok", baslik: "Eksi Stokla Devreden Ürünler",
      neOldu: `${countText(negativeStock)} ürün eksi miktarla devredecek (değeri 0,00 TL)`,
      neden: "Eksi miktar yeni yıla aynen geçer; ortalama maliyet yeni yılda sıfırdan başlar",
      neYapmali: ["Ürün listesini Devir Raporu'nda görün", "Eksik alış faturası varsa devirden önce girin"],
      nereye: DEVIR_TARGETS.stok, adet: negativeStock,
    });
  }
  const cash = plan?.newYear?.kasa?.minor || 0;
  if (cash < 0) {
    notice({
      kod: "eksi-kasa", baslik: "Eksi Kasa",
      neOldu: `Kasa ${Kt} itibarıyla eksi bakiyede (${tlText(cash)})`,
      neden: "Eksi kasa yeni yıla eksi açılışla geçer",
      neYapmali: ["Kasa hareketlerini denetleyin; eksik giriş varsa devirden önce girin"],
      nereye: DEVIR_TARGETS.kasa,
    });
  }
  const wa = facts.whatsapp || null;
  if (wa && wa.isSayisi > 0) {
    // S-C5C-9 = A (kullanıcı 27.11 12:01, ilke taslağı §8.1) + BAŞ MİMAR EKİ: devir uygulanınca o şirketin süren / duraklatılmış toplu işleri "Durduruldu (Devir)" olur (D4) — ön denetimde
    // UYARI (durdurmaz), sayılar şirketin gönderim kuyruğundan.
    const parts = [wa.suren ? `${countText(wa.suren)} süren` : "", wa.duraklatilmis ? `${countText(wa.duraklatilmis)} duraklatılmış` : ""].filter(Boolean);
    notice({
      kod: "whatsapp-gonderim", baslik: "WhatsApp Gönderimi Durdurulacak",
      neOldu: `${countText(wa.isSayisi)} toplu WhatsApp gönderimi bitmedi (${listText(parts)}); ${countText(wa.kisiSayisi)} kişiye ileti henüz gitmedi${wa.sinirda ? `, bunların ${countText(wa.sinirda)} kişisi sınır nedeniyle bekliyor` : ""}`,
      neden: "Devir uygulanınca bu gönderimler Durduruldu (Devir) olur ve kendiliğinden sürmez; iletisi gitmemiş kişiler almamış sayılır",
      neYapmali: ["Gönderimin bitmesini istiyorsanız devirden önce bitmesini bekleyin", "Devirden sonra gerekirse yeni gönderim başlatın"],
      nereye: DEVIR_TARGETS.whatsapp, adet: wa.kisiSayisi, ayrinti: wa,
    });
  }
  if (isRoot) {
    notice({
      kod: "yeniden-baslatma", baslik: "Program Yeniden Başlatılacak",
      neOldu: "İlk şirketin (001) devri programın yeniden başlatılmasını gerektirir",
      neden: "Devir sırasında öbür kullanıcıların bağlantısı kesilir",
      neYapmali: ["Devirden önce öbür kullanıcılara haber verin"],
      nereye: DEVIR_TARGETS.yilSonuDevri,
    });
  }
  if (today && K) {
    const gap = Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${K}T00:00:00Z`)) / 86_400_000);
    if (gap < 60) {
      notice({
        kod: "erken-devir", baslik: "Aralık Belgeleri Tamamlandı mı?",
        neOldu: `Son işlem tarihinin üzerinden ${gap} gün geçti`,
        neden: "Geç gelen Aralık belgesi devirden sonra yalnız Devri Yenile ile girilebilir",
        neYapmali: ["Aralık faturalarının geldiğini ve Aralık beyannamesinin verildiğini denetleyin"],
        nereye: DEVIR_TARGETS.faturalar,
      });
    }
  }
  return { durdurur: stop, uyarir: warn, gecebilir: stop.length === 0 };
}

// ---------- 2.5.2 D4b TUR 2 — BM-D4B1 (1): K'den SONRA ters kaydedilmiş ≤K saklanan fiş (YENİ DURDURUR maddesi; mevcut maddelere dokunulmadı) ----------
// ÖLÇÜLDÜ (d4b2-rapor.md "BM-D4B1 (1)"): ≤K tarihli fiş K'den sonra Ters Kaydet ile geri alınmışsa yeni yıl kopyasının budaması asıl fişi silemez (ters kayıt ona bağlı — yabancı
// anahtar) → devir "beklenmeyen" hatayla durur. Karar (BM-D4B1 (1), öneri (a)): ön denetim DURDURUR, DEVİR NEDEN DURDU cümlesiyle. Olgu salt okunur tek sorgu (fiş defteri küçük;
// dizinli). Okuyucu (plan-reader.mjs preflightFacts) bu turda yasak dosya → olgu devri UYGULAYAN uçta (routes/devir.mjs) okunur; ön izlemeye girmesi D4a TUR 2'YE.
const voucherNo = (year, no) => `Fiş ${year}-${String(Number(no) || 0).padStart(6, "0")}`;
/** Olgu: { adet, ornek: [{ no, tarih, tersNo, tersTarih }] } — K ve öncesi tarihli, K'den sonra ters kaydedilmiş fişler. Fiş defteri yoksa adet 0. */
export function tersKayitKSonrasiOlgusu(store, K) {
  const has = store.get("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = 'ledger_vouchers'");
  if (!has) return { adet: 0, ornek: [] };
  const rows = store.all(
    `SELECT o.year AS year, o.no AS no, o.date AS date, r.year AS ryear, r.no AS rno, r.date AS rdate FROM ledger_vouchers r JOIN ledger_vouchers o ON o.id = r.reversal_of
      WHERE r.type = 'reversal' AND o.date <= ? AND r.date > ? ORDER BY o.date, o.rowid`,
    K, K,
  );
  return { adet: rows.length, ornek: rows.slice(0, 5).map(row => ({ no: voucherNo(row.year, row.no), tarih: row.date, tersNo: voucherNo(row.ryear, row.rno), tersTarih: row.rdate })) };
}
/** DURDURUR iletisi (ön denetimin maddesi biçiminde — kod "ters-kayit-k-sonrasi"). */
export function tersKayitKSonrasiIletisi({ adet = 0, ornek = [] } = {}, K = "") {
  const samples = ornek.slice(0, 3).map(row => `${row.no} (${dayText(row.tarih)}) ${dayText(row.tersTarih)} tarihinde ${row.tersNo} ile`);
  return devirIletisi({
    kod: "ters-kayit-k-sonrasi",
    seviye: "durdurur",
    baslik: "Eski Yılın Fişi Yeni Yılda Ters Kaydedilmiş",
    neOldu: `${dayText(K) ? `${dayText(K)} ve öncesi` : "Devredilecek yıl içinde"} tarihli ${countText(adet)} fiş ${dayText(K) ? `${dayText(K)} tarihinden sonra` : "yeni yılda"} ters kaydedilmiş${samples.length ? `: ${listText(samples)}${adet > samples.length ? ` ve ${countText(adet - samples.length)} fiş daha` : ""}` : ""}`,
    neden: "Devir eski yılın fişlerini arşive ayırır; yeni yılda kalan ters kayıt asıl fişsiz kalır ve iki yılın defteri tutmaz, bu yüzden devir duruyor",
    neYapmali: ["Bu fişlerin listesini Fiş Defteri'nde inceleyin", "Ters kaydın eski yılın içinde yazılması gerekir; ters kayıt fişi silinemediği için destek ekibine başvurun", "Düzeltmeden sonra Ön Denetim adımında Yeniden Denetle'ye basın"],
    nereye: DEVIR_TARGETS.yilSonuDevri,
    guvence: "Verileriniz değişmedi",
    adet,
  });
}

/**
 * KTA-X: planın POS satırlarından (108.NN, sahibi POS tanımı) açılışı yeni yılda POS kaydının iziyle KARŞILANMAYANLAR — desteklenmeyen alt durum (plan-reader posCarryOf) ya da K bakiyesi
 * izlerin brüt − ≤K komisyonuna eşit değil (ör. 108.POS'a elle yazılmış Banka Fişi satırı). Dönüş: [{ alt, ad, minor, izMinor, nedenler: [...] }] (boşsa devir sürer).
 */
export function posKarsilanmayan(bankRows, posDevir) {
  const out = [];
  const byPos = posDevir?.posBazinda || {};
  const unsupported = posDevir?.desteklenmeyen || [];
  const seen = new Set();
  for (const row of bankRows || []) {
    if (!row.posTerminali || row.bankaHesabi) continue;
    seen.add(row.posTerminali);
    const reasons = unsupported.filter(item => item.posId === row.posTerminali);
    const carried = Number(byPos[row.posTerminali]?.netMinor) || 0;
    if (!reasons.length && carried === (Number(row.minor) || 0)) continue;
    out.push({ alt: row.alt, ad: row.ad, posId: row.posTerminali, minor: row.minor, izMinor: carried, nedenler: reasons });
  }
  // K bakiyesi sıfır olan POS'un (planda satırı yok) bekleyen kaydı: izlerin neti sıfır değilse ya da desteklenmeyen kayıt varsa.
  for (const [posId, sums] of Object.entries(byPos)) {
    if (seen.has(posId)) continue;
    const reasons = unsupported.filter(item => item.posId === posId);
    if (!reasons.length && !(Number(sums.netMinor) || 0)) continue;
    out.push({ alt: "", ad: "", posId, minor: 0, izMinor: Number(sums.netMinor) || 0, nedenler: reasons });
  }
  return out;
}

/**
 * 2.5.2 KTA-2 (b) — S-DKD2-2 = A: mahsubu yapılmış ama mahsuptan SONRA değişmiş KDV ayları. İki kol (2.5.3 P2 — S-KDVB-1 = A, KB2-1 = A, KB2-5 = A, S-O1K-1 = A; BM-253-P2-OKU):
 * (1) KDV Özeti › KDV Mahsup Fişi listesinin 'Mahsuptan Sonra Değişti' ölçüsü (routes/tax.mjs listOf; taşıma lib/vat-carry.mjs — TEK yürüyüş): ayın bugünkü Hesaplanan KDV'si fiştekinden
 *     farklı ya da İndirilecek KDV'si (aynı yılın önceki mahsuplarından sonra girilen AZALTAN kayıtlar — S4 — düşülerek) fiştekinden BÜYÜK.
 * (2) Düşülmemiş azalış — kesim gününe (K) kadarki etkin mahsupların yürüyüşünden sonra K'nin yılının işinde kalan azalış: devredilen yılın kendi azalışı (yalnız aynı yılın mahsubu
 *     düşer — K'den sonraki mahsup KARŞILAMAZ, 2.5.2'nin 'yeni yıl mahsubu karşıladı' istisnası kalktı), önceki yılın (K−1) azalışı (yalnız K'nin Aralık mahsubu düşer, ayrı satırla) ve
 *     — 2.5.3 P2b, KB2-2 = A, S-K2DUS-1 = A — iki yıldan eski artık (K−2 ve öncesi) K−1'inki gibi: yalnız K'nin Aralık mahsubu, ayrı satırla (kilitli ara yılın Aralık'ına dokunulmaz;
 *     ikiYilOnce: true). Satırın ayı AZALIŞIN ayıdır, tutarı azalışın TAMAMI; yenidenMahsup = düşecek
 *     (yeniden yapılacak) mahsup; aralikYok = K'nin Aralık mahsubu yok ('Aralık mahsubunu yapın'). L ile K arasında KDV hareketi olup mahsubu yapılmamış ay varsa azalış o mahsupta
 *     düşülür (o ay 'kdv-mahsup-yapilmamis' ile zaten durdurur) → bu kol satır açmaz (önceki yılın artığı için yalnız Aralık).
 * months: ay → { out, input } (KDV Mahsup Fişi'nin ay tablosu); active: etkin mahsuplar [{ month, outMinor, inMinor }]; K: kesim; lock: Dönem Kilidi günü. Dönüş (ay sırası):
 * [{ ay, eskiHesaplananMinor, hesaplananMinor, eskiIndirilecekMinor, indirilecekMinor, kilitli, sonrakiMahsuplar, yenidenMahsup, azalis?, tutarMinor?, oncekiYil?, aralikYok?, devreden? }].
 * 2.5.8 S-258-67 (6) — carry: devredeni eskimiş, farkı kapanmamış ilk mahsup (lib/vat-carry.mjs vatPendingCarry: { month, before, now }); ayın satırına devreden: [eski, bugünkü] olarak girer.
 */
// opening: 2.5.3 P2b (S-P2-ESKI-B = A) — 2.5.2 devrinin açılışındaki dönem etiketli 191 artığı (lib/vat-carry.mjs vatOpeningResidue); yılın ilk mahsubunun taşıması sayılır.
export function kdvMahsupSonrasiAylar({ months, active = [], K = "", lock = "", opening = [], carry = null }) {
  if (!K || !months) return [];
  const of = month => months.get(month) || { out: 0, input: 0 };
  const valid = active.filter(item => /^\d{4}-\d{2}$/.test(item.month)).sort((a, b) => (a.month < b.month ? -1 : a.month > b.month ? 1 : 0));
  const walk = vatCarryWalk(month => of(month).input, valid, { opening });
  const fis = new Map(valid.map(item => [item.month, item]));
  const locked = month => Boolean(lock) && monthLastDay(month) <= lock;
  const later = month => valid.filter(item => item.month > month).map(item => item.month);
  const rowOf = (row, input, extra = {}) => ({ ay: row.month, eskiHesaplananMinor: Number(row.outMinor) || 0, hesaplananMinor: of(row.month).out, eskiIndirilecekMinor: Number(row.inMinor) || 0, indirilecekMinor: input, kilitli: locked(row.month), sonrakiMahsuplar: later(row.month), yenidenMahsup: [row.month], ...extra });
  const out = [];
  for (const row of valid) {
    if (monthLastDay(row.month) > K) continue;
    const now = of(row.month);
    const input = now.input + (walk.steps.get(row.month)?.before.carriedMinor || 0);
    if (now.out === Number(row.outMinor) && !(input > Number(row.inMinor))) continue;
    out.push(rowOf(row, input));
  }
  // (2) Düşülmemiş azalış (K'nin yılının işinde) — aynı ayın (1) satırı varsa ona eklenir (tek satır — B 242).
  const year = Number(String(K).slice(0, 4));
  const upToK = valid.filter(item => monthLastDay(item.month) <= K);
  const last = upToK.at(-1);
  const left = walk.leftover(year, { until: K });
  const offsetMonths = new Set(valid.map(item => item.month));
  const busyUnoffset = month => !offsetMonths.has(month) && Boolean(of(month).out || of(month).input);
  const unoffsetBetween = last ? [...months].some(([month]) => /^\d{4}-\d{2}$/.test(month) && month > last.month && monthLastDay(month) <= K && busyUnoffset(month)) : false;
  const december = `${year}-12`;
  const decOffset = fis.get(december) && monthLastDay(december) <= K ? december : "";
  const decPending = !decOffset && monthLastDay(december) <= K && busyUnoffset(december);
  const add = (month, minor, extra) => {
    const same = out.find(row => row.ay === month && !row.azalis);
    const target = extra.yenidenMahsup;
    if (same) {
      Object.assign(same, { azalis: true, tutarMinor: -minor, yenidenMahsup: [...new Set([...same.yenidenMahsup, ...target])].sort(), ...(extra.oncekiYil ? { oncekiYil: true } : {}), ...(extra.ikiYilOnce ? { ikiYilOnce: true } : {}), ...(extra.aralikYok ? { aralikYok: true } : {}) });
      return;
    }
    const offset = fis.get(month) || { month, outMinor: of(month).out, inMinor: 0 };
    out.push({ ...rowOf(offset, Number(offset.inMinor) + minor), azalis: true, tutarMinor: -minor, ...extra, kilitli: target.some(locked), sonrakiMahsuplar: later(target[0] || extra.aralikYok || month) });
  };
  if (last && !unoffsetBetween) for (const item of left.own) add(item.month, item.minor, { yenidenMahsup: [last.month] });
  // Önceki yılların artığı (K−1 ve — 2.5.3 P2b, KB2-2 = A, S-K2DUS-1 = A — K−2 ve öncesi): yalnız K'nin Aralık mahsubu ayrı satırla düşer; reddin ayı azalışın ayı.
  const older = [...left.old.map(item => ({ ...item, two: true })), ...left.prev];
  if (!decPending) for (const item of older) add(item.month, item.minor, { ...(decOffset ? { yenidenMahsup: [decOffset] } : { yenidenMahsup: [], aralikYok: december }), oncekiYil: true, ...(item.two ? { ikiYilOnce: true } : {}) });
  if (carry && fis.has(carry.month)) {
    const same = out.find(row => row.ay === carry.month && !row.azalis);
    if (same) same.devreden = [carry.before, carry.now];
    else out.push(rowOf(fis.get(carry.month), Number(fis.get(carry.month).inMinor) || 0, { hesaplananMinor: Number(fis.get(carry.month).outMinor) || 0, devreden: [carry.before, carry.now] }));
  }
  return out.sort((a, b) => (a.ay < b.ay ? -1 : a.ay > b.ay ? 1 : 0));
}
// 2.5.3 P2c (madde 2; DEVİR NEDEN DURDU): eksi tutar "-60,00 TL" biçiminde yazılmaz — "eksi 60,00 TL" (İndirilecek KDV, önceki ayların düşülen azalışı ayın kendi İ'sinden büyükse eksidir).
const signedText = minor => (Number(minor) < 0 ? `eksi ${tlText(-Number(minor))}` : tlText(minor));
const changeText = (label, before, after) => (before === after ? "" : `${label} ${signedText(before)} iken ${signedText(after)} oldu (${tlText(Math.abs(after - before))} ${after > before ? "arttı" : "azaldı"})`);

// 2.5.3 P2 (S-KDVB-1 = A, KB2-1 = A, KB2-5 = A, S-O1K-1 = A): azalış satırlarının Neden'i — liste ve ön izleme aynı yürüyüşü okur (lib/vat-carry.mjs).
const DEVREDEN_NEDEN = "Mahsup eski devredenle kaldığı için ödenecek ve devreden KDV yeni yıla yanlış geçer";
const AZALIS_NEDEN = "İndirilecek KDV'yi azaltan fark yalnız aynı yılın sonraki mahsubunda düşülür, yeni yılın mahsubuna geçmez";
// 2.5.3 P2c (DÜŞÜK-3; DEVİR NEDEN DURDU): göreli yıl adı ("geçen yıl / bu yıl") yerine yıl sayısı — ileti yeni yılda okunur ("geçen yıl" devredilen yıl sanılıyordu).
const onceKiYilNeden = (fromYear, december) => `${fromYear} yılının mahsubundan sonra girilen azalışı yalnız ${monthText(december)} mahsubu ayrı satırla düşer`;
// 2.5.3 P2b (KB2-2 = A, S-K2DUS-1 = A): iki yıl ve daha önceki yılların artığı — kilitli ara yıla dokunulmaz.
const IKI_YIL_NEDEN = "Önceki yılların mahsubundan sonra girilen azalışı yalnız devredilen yılın Aralık mahsubu ayrı satırla düşer; aradaki yılların mahsuplarına dokunulmaz";
/**
 * 2.5.2 KTA-2 (b) — S-DKD2-2 = A, DEVİR NEDEN DURDU: mahsuptan sonra değişmiş KDV ayının iletisi (dört alan). onceki: true → önceki yılların ayı, UYARI (S-D4A8-2 = B'nin ayrımı; KB2-3 = B).
 * 2.5.3 P2 (B 215 D-2, B 243, B 241): azalış satırı azalışın AYINI ve TAM tutarını söyler; adımlar yeniden yapılacak mahsubu ve ondan sonra mahsubu yapılmış HER ayı adıyla söyler —
 * önce hepsi en yeniden başlayarak Geri Al (Geri Al yalnız en son mahsupta açıktır), sonra geri alınan her ay en eskiden başlayarak sırayla yeniden mahsup (K'nin Aralık mahsubu yoksa
 * 'Aralık mahsubunu yapın' — Aralık'ta KDV hareketi olmasa da yapılabilir); kilitli ay için önce kilit. KDV Mahsup Fişi listesi aynı mahsupları 'Mahsuptan Sonra Değişti' gösterir.
 * Dönüşün ayrinti'si satırlar; yenidenMahsupAylari = yeniden yapılması gereken (devredilen yılın) etkin mahsuplarının ayları — KDV Mahsup Fişi listesi bu ayları 'Mahsuptan Sonra Değişti'
 * gösterir (B 241; sonraki aylar yalnız Geri Al sırası için geri alınır).
 */
export function kdvMahsupSonrasiIletisi(rows = [], { onceki = false } = {}) {
  const list = [...rows].sort((a, b) => (a.ay < b.ay ? -1 : a.ay > b.ay ? 1 : 0));
  const where = DEVIR_TARGETS.kdvMahsup.ekran;
  const redoOf = row => row.yenidenMahsup || (row.aralikYok ? [] : [row.ay]);
  const line = row => {
    const parts = [changeText("Hesaplanan KDV", row.eskiHesaplananMinor, row.hesaplananMinor), changeText("İndirilecek KDV", row.eskiIndirilecekMinor, row.indirilecekMinor)].filter(Boolean);
    if (row.azalis) {
      const target = redoOf(row).length ? listText(redoOf(row).map(monthText)) : row.aralikYok ? monthText(row.aralikYok) : "";
      // 2.5.3 P2c (DÜŞÜK-3): Aralık DIŞI kendi yıl azalışında neden düşülmediği de yazılır (yeniden yapılacak mahsup azalıştan ÖNCE yapıldı — sonra yapılsaydı yürüyüş düşmüş olurdu).
      const where2 = row.oncekiYil ? (row.aralikYok ? `; ${target} mahsubu yapılmadığı için düşülmedi` : `; ${target} mahsubu bu kayıttan önce yapıldığı için düşülmedi`) : target && target !== monthText(row.ay) ? `; ${target} mahsubu bu kayıttan önce yapıldığı için düşülmedi, yeniden mahsupta düşülür` : "";
      // 2.5.3 P2b (KB2-2 = A): iki yıldan eski artık da kendi ayının satırında, azalışın ayı ve tutarıyla ('ya da önceki aylara' genel cümlesi kalktı).
      return `${monthText(row.ay)} KDV mahsubundan sonra bu aya İndirilecek KDV'yi azaltan kayıt girildi ya da değişti (ör. alış faturası silindi ya da iptal edildi)${parts.length ? `: ${parts.join(", ")}` : ""}${where2}`;
    }
    // 2.5.3 P2c (madde 2; DEVİR NEDEN DURDU — 'kayıt girildi' yalnız kayıt girildiyse): ayın İndirilecek KDV'si önceki ayların mahsubundan sonra girilen azalışları da içerir (S4);
    // önceki ayın azalışı geri gelince (ör. iptal edilen alış yeniden girildi) bu ayın İ'si bu aya kayıt girilmeden artar. Fişte ayın kendi payı saklanmadığından hangisi olduğu
    // ayrılamaz → İndirilecek KDV değiştiyse cümle iki yolu da söyler; yalnız Hesaplanan KDV değiştiyse (391 taşınmaz) bugünkü gibi 'bu aya'.
    // 2.5.8 S-258-67 (6): yalnız devredeni değişen ay — bu aya kayıt girilmedi.
    const carryText = row.devreden ? `bu aya gelen devreden KDV değişti (ör. ${Number(row.ay.slice(0, 4)) - 1} yılının son mahsubu Devri Yenile'de yeniden yapıldı): ${changeText("Devreden KDV", ...row.devreden)}` : "";
    if (carryText && !parts.length) return `${monthText(row.ay)} KDV mahsubundan sonra ${carryText}`;
    const inputChanged = Number(row.eskiIndirilecekMinor) !== Number(row.indirilecekMinor);
    const cause = inputChanged ? "bu aya ya da aynı yılın önceki aylarına KDV'li kayıt girildi ya da değişti (bu ayın İndirilecek KDV'si önceki ayların mahsubundan sonra girilen azalışları da içerir)" : "bu aya KDV'li kayıt girildi ya da değişti";
    return `${monthText(row.ay)} KDV mahsubundan sonra ${cause}${parts.length ? `: ${parts.join(", ")}` : ""}${carryText ? `; ayrıca ${carryText}` : ""}`;
  };
  // Yeniden yapılacak mahsuplar: satırların yeniden mahsubu + K'nin olmayan Aralık mahsubu; en eskisinden sonraki BÜTÜN etkin mahsuplar da geri alınır (Geri Al yalnız en sonda açık).
  // Satırın yeniden mahsubu (redoOf): yenidenMahsup; yoksa (eski olgu) satırın kendi ayı; K'nin Aralık mahsubu yoksa boş.
  const redo = [...new Set(list.flatMap(redoOf))].sort();
  const missing = [...new Set(list.map(row => row.aralikYok).filter(Boolean))].sort();
  const first = [...redo, ...missing].sort()[0] || "";
  const after = [...new Set(list.flatMap(row => row.sonrakiMahsuplar || []))].filter(month => first && month > first && !redo.includes(month));
  const again = [...new Set([...redo, ...after, ...missing])].sort();
  const lockedRows = list.filter(row => row.kilitli);
  const steps = [];
  if (onceki) steps.push("Bu ayın vergisi program dışında düzeltildiyse bir şey yapmanız gerekmez; devir sürer");
  if (lockedRows.length && first) steps.push(`${listText([...new Set(lockedRows.flatMap(row => (redoOf(row).length ? redoOf(row) : [row.ay])))].sort().map(monthText))} Dönem Kilidi içinde; önce Yönetim › Sistem › Dönem Kilidi'nde Son Kapalı Gün (Dahil) alanına ${dayText(dayBefore(`${first}-01`))} yazıp Kilitle'yi seçin (kilit geriye alınır)`);
  if (after.length) steps.push(`Sonraki ay${after.length > 1 ? "ların" : "ın"} mahsubu yapılmış (${listText(after.map(monthText))}); Geri Al yalnız en son mahsupta açıktır, önce ${after.length > 1 ? "bu mahsupları en yeniden başlayarak" : "bu mahsubu"} geri alın`);
  if (redo.length) steps.push(`${onceki ? "Düzeltmek isterseniz devirden önce " : ""}${where} penceresinin mahsup listesinde ${listText(redo.map(monthText))} satır${redo.length > 1 ? "larında" : "ında"} Geri Al'ı seçin${redo.length > 1 ? " (en yeniden başlayarak)" : ""}`);
  // B 215 D-2: geri alınan HER ay (yeniden yapılacak mahsup ve ondan sonraki mahsuplar) — en eskiden başlayarak sırayla yeniden mahsup.
  if (again.length) {
    const onlyNew = !redo.length && !after.length;
    const note = missing.length ? ` (${listText(missing.map(monthText))} ayında KDV hareketi olmasa da mahsup yapılabilir)` : "";
    steps.push(`${onceki && !redo.length ? "Düzeltmek isterseniz devirden önce " : ""}${listText(again.map(monthAccusative))} ${again.length > 1 ? "en eskiden başlayarak sırayla " : ""}${onlyNew ? "" : missing.length && again.length === 1 ? "" : "yeniden "}mahsup edin${note}`);
  }
  if (!onceki) steps.push(RESTART);
  // DÜŞÜK-3: K−1 artığının Neden'i yıl sayısıyla (azalışın yılı → K'nin Aralık'ı: yeniden yapılacak ya da yapılmamış Aralık mahsubu).
  const prevRow = list.find(row => row.oncekiYil && !row.ikiYilOnce);
  const prevDecember = prevRow ? (redoOf(prevRow)[0] || prevRow.aralikYok || `${Number(prevRow.ay.slice(0, 4)) + 1}-12`) : "";
  const carryOnly = list.every(row => row.devreden && row.hesaplananMinor === row.eskiHesaplananMinor && row.indirilecekMinor === row.eskiIndirilecekMinor);
  const reasons = [list.some(row => row.devreden) ? DEVREDEN_NEDEN : "", list.some(row => row.azalis && !row.oncekiYil) ? AZALIS_NEDEN : "", list.some(row => row.oncekiYil) ? (list.some(row => row.ikiYilOnce) ? IKI_YIL_NEDEN : onceKiYilNeden(prevRow.ay.slice(0, 4), prevDecember)) : ""].filter(Boolean);
  return devirIletisi({
    kod: onceki ? "onceki-yil-kdv-mahsup-sonrasi" : "kdv-mahsup-sonrasi-degisti",
    seviye: onceki ? "uyarir" : "durdurur",
    baslik: onceki ? "Önceki Yıl KDV Mahsubundan Sonra Değişiklik Var" : list.length > 1 ? "Mahsuptan Sonra Değişen KDV Ayları Var" : "Mahsuptan Sonra Değişen KDV Ayı Var",
    neOldu: list.map(line).join("; "),
    neden: carryOnly ? `${DEVREDEN_NEDEN}, bu yüzden devir duruyor` : `${reasons.length ? `${reasons.join("; ")}. ` : ""}${onceki
      ? "Önceki yılların ayları devri durdurmaz: mahsuptan sonraki fark dönemiyle birlikte açılış olarak yeni yıla devreder ve yeni yılda o ayın mahsubu yapılamaz"
      : "Devredilen yılın ayları yeni yıl dosyasında kapalıdır; mahsuptan sonraki fark yeni yıla geçerse hiçbir mahsupla kapanamaz, bu yüzden devir duruyor"}`,
    neYapmali: steps,
    nereye: DEVIR_TARGETS.kdvMahsup,
    ayrinti: list,
    yenidenMahsupAylari: redo,
    ...(onceki ? {} : { guvence: "Verileriniz değişmedi" }),
  });
}
