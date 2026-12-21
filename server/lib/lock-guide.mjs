// 2.5.2 D4c TUR 4 — İş 4 (K; d4c3-rapor §10 yaması, S-DKK4A-1 = A): Dönem Kilidi'nin kilit / ters kayıt hesabı (lockGuide) TEK yerde — server/routes/ledger.mjs'in kapanışından
// AYNEN taşındı (davranış bayt bayt aynı); devrin ön denetimi (devir/plan-reader.mjs facts.kuralFarki.kilitPlani → preflight.mjs) aynı işlevi okur, iki ileti ayrışmaz.
import { postedRuleDiffCorrections } from "./ledger-opening.mjs";
import { voucherNoText } from "./ledger-vouchers.mjs";
import { DEVIR_TARGETS, dayText as devirDay, iletiMetni, listText, tlText } from "./devir/iletiler.mjs";

// 2.5.1 KİLİT PAKETİ — S-KD2-3 = A (KULLANICI 27.11 18:16 UTC, AYNEN: "önerlerini uygula" — Kural Değişikliği Farkı Düzeltme Fişi etkinken Dönem Kilidi'nin 'Kilidi Aç'ı REDDEDİLİR;
// program açık Türkçe iletiyle 'önce düzeltme fişini ters kaydedin' der — DEVİR NEDEN DURDU düzeninin dört alanıyla). Fiş kilitli dönemin (kilit ve öncesi) farkını ilk açık güne
// alır; kilit açılırsa dönem yeniden donar ve fark ikinci bir fişle yeniden düzeltilebilir (602 / 519 iki kez sayılır). "Açma" = kilidi kaldırmak ya da daha erken bir güne almak
// (BAŞ MİMAR KD3-4 KABUL: donmuş satır düşürmeyen kısmi açma da); ileri almak / aynı güne yeniden kaydetmek açma değildir. Etkin fiş = ters kaydedilmemiş Kural Farkı Düzeltme Fişi
// (lib/ledger-opening.mjs postedRuleDiffCorrections — Kural Farkı Düzeltme ekranının listesiyle aynı tanım). Dönüş: null ya da ileti { baslik, neOldu, neden, neYapmali, nereye, fisler }.
//
// 2.5.2 KİLİT TUR 4a — S-KLDK-1 = A (KULLANICI 03.12.2026 03:57 UTC, BM-SORU-1, AYNEN: "sorularına önerini uygula"): ret YALNIZ kilit, etkin fişin DÜZELTTİĞİ günün ÖNCESİNE
// alınmak (ya da kaldırılmak) istendiğinde; o güne ya da sonrasına geri alma serbest, fiş yerinde kalır, ikinci fiş açılmaz (2.5.1'deki gibi). İleti fişin düzelttiği dönemi ve üç adımı
// yazar (kilidi o güne al → Ters Kaydet (kendi tarihiyle) → kilidi istenen güne al). Birden çok etkin fiş: kural HER fişe ayrı (her fiş kendi düzelttiği günü korur); adımlar en geç
// düzelttiği günden başlayarak. (BM KD3-4'ün "her açmayı reddet" okuması bu kararla değişti.)
// FİŞİN DÜZELTTİĞİ GÜN = fiş tarihinin bir önceki günü: fiş YALNIZ POST rule-diff-correction'la, kilit + 1 tarihiyle yazılır (correctionView date = nextDayOf(lock); fiş
// değiştirilemez) — yazıldığı andaki kilit günü, açıklamasındaki "Kilitli Dönem: … ve Öncesi" ve kilit izinin o anki kapsamıyla aynı (docs/devir/2.5.2-DEVAM/kilit4a-tasarim.md).
export const correctedThrough = date => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date || ""))) return "";
  const at = new Date(`${date}T00:00:00Z`);
  at.setUTCDate(at.getUTCDate() - 1);
  return at.toISOString().slice(0, 10);
};
// 2.5.2 KİLİT TUR 4b-1 — S-DKK4A-1 = A (KULLANICI 03.12.2026 14:55 UTC, AYNEN: "önerini uygula,"; KİLİT 4a dar kontrolü DÜŞÜK-1 / DÜŞÜK-2 + BM-K4A-2): ret iletisi (PUT 409), kilit
// kartı (GET kilit) ve Kural Farkı ekranındaki fiş başına ters kayıt ipucu (GET rule-diff-correction) TEK hesaptan — lockGuide — kilidin ŞİMDİKİ yerinden; istemci tarih hesabı yapmaz.
// KURAL DEĞİŞMEDİ (S-KLDK-1 = A: açmada hedef < düzelttiği gün olan etkin fiş varsa ret). Adım planı: fişler düzelttiği güne göre en geçten; kilit adımı YALNIZ kilit o günden
// SONRAYSA (kilit zaten o günde / gerisindeyse adım yok, kilit olduğu yerde kalır — hiçbir adım kilidi İLERİ aldırmaz; 4a'da kilit grubun gününe taşınıyordu → gereksiz ileri adım).
// "En erken X gününe geri alınabilir" yalnız X < şimdiki kilit; değilse "kilit daha geriye alınamaz". Dönem günü = min(düzelttiği gün, şimdiki kilit) (BM-K4A-2). Tasarım notu
// docs/devir/2.5.2-DEVAM/kilit4b1-tasarim.md.
// oturum (2.5.3 MS/UX — dar kontrol dk-msux BULGU 2; DEVİR NEDEN DURDU 'ne yapmalı' uygulanabilir olmalı): Devri Yenile düzeltme oturumunun örneği. Fişin ters kaydı ve yeni düzeltme fişi
// oturumda yazılamaz (lib/devir/renew.mjs RENEW_WRITE_ALLOWED; Yönetim'deki kart çalışma yılınındır) → ret iletisi oturumun yolunu yazar: fişin düzelttiği günden sonrası oturumda, öncesi
// Devri Geri Al ile. KURAL, kod ve makine alanları AYNEN.
export function createLockGuide({ store, previous, oturum = false }) {
  const active = postedRuleDiffCorrections(store).active;
  const rows = active.map(voucher => ({ id: voucher.id, no: voucherNoText(voucher.year, voucher.no), tarih: voucher.date, duzelttigiGun: correctedThrough(voucher.date) }));
  // Etkin fişlerin düzelttiği günlerin en geçi; kilit fişler yerinde kalarak ancak bu güne kadar geri alınabilir — yalnız şimdiki kilitten önceyse bir geri alma günüdür.
  const latest = rows.reduce((max, row) => (row.duzelttigiGun > max ? row.duzelttigiGun : max), "");
  const earliest = latest && latest < previous ? latest : "";
  const many = rows.length > 1;
  // Düzelttiği güne göre (en geç önce) gruplar: aynı gün düzelten fişler tek adımda ters kaydedilir.
  const groupsOf = list => [...new Set(list.map(row => row.duzelttigiGun))].sort().reverse().map(day => ({ day, rows: list.filter(row => row.duzelttigiGun === day) }));
  // Adımlar (yapısal; metin stepText'ten 1:1): ters kayıt fişin kendi tarihiyle → kilit fişin düzelttiği günde ya da gerisinde olmalı.
  const plan = groups => {
    const steps = [];
    let lockAt = previous;
    for (const group of groups) {
      if (lockAt > group.day) steps.push({ tur: "kilit", gun: group.day });
      lockAt = lockAt < group.day ? lockAt : group.day;
      steps.push({ tur: "ters", fisler: group.rows.map(row => ({ id: row.id, no: row.no, tarih: row.tarih })) });
    }
    return steps;
  };
  const stepText = step => (step.tur === "kilit"
    ? `Dönem Kilidi'nde Son Kapalı Gün (Dahil) alanına ${devirDay(step.gun)} yazıp Kilitle'yi seçin (fişin düzelttiği gün; fiş yerinde kalır)`
    : `${DEVIR_TARGETS.kuralFarki.ekran}'nde Yazılmış Düzeltme Fişleri'nden ${listText(step.fisler.map(row => row.no))} için Ters Kaydet'i seçin (ters kayıt fişin kendi tarihiyle yazılır: ${listText([...new Set(step.fisler.map(row => devirDay(row.tarih)))])})`);
  return {
    earliest,
    unlock(target) {
      if (!active.length) return null;
      const blocking = active.filter(voucher => !target || target < correctedThrough(voucher.date));
      if (!blocking.length) return null;
      const totalOf = id => Number(store.get("SELECT COALESCE(SUM(debit_minor), 0) AS n FROM ledger_voucher_lines WHERE voucher_id = ?", id)?.n) || 0;
      const fisler = blocking.map(voucher => ({ id: voucher.id, no: voucherNoText(voucher.year, voucher.no), tarih: voucher.date, duzelttigiGun: correctedThrough(voucher.date), tutarMinor: totalOf(voucher.id) }));
      const fisOf = row => `${row.no} (${devirDay(row.tarih)}, ${tlText(row.tutarMinor)})`;
      // Dönem: fişin düzelttiği gün; kilit o günden önceyse ŞİMDİKİ kilit (kilitli dönem o kadar). Aynı görünen günlü fişler tek grupta.
      const shownDay = day => (day < previous ? day : previous);
      const shownGroups = [...new Set(fisler.map(row => shownDay(row.duzelttigiGun)))].sort().reverse().map(day => ({ day, rows: fisler.filter(row => shownDay(row.duzelttigiGun) === day) }));
      const neOldu = shownGroups.length === 1
        ? `${listText(shownGroups[0].rows.map(fisOf))} numaralı Kural Farkı Düzeltme ${shownGroups[0].rows.length > 1 ? "Fişleri" : "Fişi"} kilitli dönemin (${devirDay(shownGroups[0].day)} ve öncesi) Kural Değişikliği Farkını düzeltiyor`
        : `Kural Farkı Düzeltme Fişleri kilitli dönemlerin Kural Değişikliği Farkını düzeltiyor: ${listText(shownGroups.map(group => `${listText(group.rows.map(fisOf))} ${devirDay(group.day)} ve öncesini`))}`;
      const adimlar = plan(groupsOf(fisler));
      const neYapmali = adimlar.map(stepText);
      neYapmali.push(target
        ? `Sonra Dönem Kilidi'nde Son Kapalı Gün (Dahil) alanına ${devirDay(target)} yazıp Kilitle'yi seçin; o dönemde fark hâlâ varsa program yeni düzeltme fişini önerir`
        : "Sonra Dönem Kilidi'nde Kilidi Kaldır'ı seçin; kilit yeniden konduğunda o dönemde fark hâlâ varsa program yeni düzeltme fişini önerir");
      adimlar.push({ tur: "hedef", gun: target || "" });
      const ileti = {
        baslik: "Önce Düzeltme Fişini Ters Kaydedin",
        neOldu,
        neden: `Kilit ${target ? `${devirDay(target)} gününe alınırsa` : "kaldırılırsa"} ${fisler.length > 1 ? "fişlerin" : "fişin"} düzelttiği dönem yeniden donar ve aynı fark ikinci bir fişle yeniden düzeltilebilir; fark iki kez sayılır, defter tutmaz. ${earliest
          ? `Kilit, ${many ? "fişler" : "fiş"} yerinde kalarak en erken ${devirDay(earliest)} gününe geri alınabilir`
          : `${many ? "Fişler" : "Fiş"} yerinde kalırken kilit şimdiki gününden (${devirDay(previous)}) daha geriye alınamaz`}`,
        neYapmali,
        nereye: DEVIR_TARGETS.kuralFarki,
      };
      if (oturum) {
        ileti.baslik = "Bu Dönem Düzeltme Oturumunda Açılamaz";
        ileti.neden = `${ileti.neden}; ${fisler.length > 1 ? "fişlerin" : "fişin"} ters kaydı düzeltme oturumunda yapılamaz`;
        ileti.neYapmali = [
          ...(earliest ? [`Düzelteceğiniz kayıt ${devirDay(earliest)} gününden sonraysa Son Kapalı Gün (Dahil) alanına ${devirDay(earliest)} yazıp Kilitle'ye basın`] : []),
          `${earliest ? "Daha eski tarihli" : "Kilitli dönemdeki"} kayıt bu oturumda düzeltilemez; oturumu Vazgeç ile kapatın ve Yönetim › Yıl Sonu Devri'nde Devri Geri Al ile devri geri alın`,
          `Sonra ${fisler.length > 1 ? "fişleri" : "fişi"} ters kaydedip kaydı düzeltin (Dönem Kilidi'ni geriye alırken program adımları yazar) ve devri yeniden yapın`,
        ];
        ileti.nereye = DEVIR_TARGETS.yilSonuDevri;
      }
      return { ...ileti, metin: iletiMetni(ileti), fisler, enErken: earliest, adimlar };
    },
    // Kural Farkı ekranında fiş başına Ters Kaydet ipucu: fiş kilitli dönemdeyse (tarih ≤ kilit) önce daha geç günü düzelten etkin fişler ters kaydedilir, sonra kilit fişin düzelttiği
    // güne alınır — PUT'un kabul edeceği sırayla (ilk kilit günü = en geç düzelttiği gün). adimlar fişin kendi Ters Kaydet'iyle biter.
    reverse(id) {
      const row = rows.find(item => item.id === id);
      if (!row || !previous || row.tarih > previous) return { serbest: true };
      const blockers = rows.filter(other => other.duzelttigiGun > row.duzelttigiGun);
      const adimlar = plan([...groupsOf(blockers), { day: row.duzelttigiGun, rows: [row] }]);
      const head = `Fiş kilitli dönemde (${devirDay(previous)} ve öncesi kilitli); ters kayıt fişin kendi tarihiyle (${devirDay(row.tarih)}) yazılır.`;
      const before = adimlar.slice(0, -1).map(stepText);
      const neden = blockers.length
        ? `${head} Önce daha geç günü düzelten ${listText(groupsOf(blockers).flatMap(group => group.rows.map(item => item.no)))} ters kaydedilmeli: ${before.map((text, index) => `(${index + 1}) ${text}.`).join(" ")} Sonra bu fiş için Ters Kaydet'i seçin.`
        : `${head} Önce ${before[0]}.`;
      return { serbest: false, neden, adimlar };
    },
  };
}
