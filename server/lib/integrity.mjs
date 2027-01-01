// Mutabakat testi ve doğrulama katmanı (v2.0.13).
//
// Ne yapar: para taşıyan tablolara (Kasa, cari, taksit, stok, çek/senet) yazan HER işlem, en dış COMMIT'ten hemen
// önce aynı veritabanı işleminin içinde şu denetimlerden geçer (store.addCommitGuard):
//   1. Çift yönlü kayıt: her yevmiye maddesinde borç = alacak; mizanda borç toplamı = alacak toplamı.
//   2. Alt defter ↔ ana defter: Nakit Kasa, Banka, Kredi Kartı (Kasa alt defteri, yola göre), müşteri / tedarikçi /
//      diğer cariler (cari alt defteri — taksit alacakları dahil), carisiz taksit kartları (taksit alt defteri),
//      portföydeki ve ödenecek çek/senet: ana defter bakiyesi alt defterin kendi hesabına kuruşu kuruşuna eşit.
//   3. Kuruş: hiçbir tutar kuruştan küçük küsurat taşımaz, eksi olmaz.
//   4. Stok ↔ cari / Kasa bağı: açık hesaba yazılan her stok hareketinin carideki karşılığı aynı tutarda var; karşılığı
//      olmayan (sızan) ya da hareketi silinmiş (yetim) cari satırı yok; miktar sıfırdan büyük.
//   5. Çek/senet ↔ cari bağı: evraktan gelen her cari satırı var olan bir evraka ve onun tutarına bağlı.
//   6. Fatura (v2.0.15): başlık = kalemler; TL karşılığı denk; cari, stok, çek/senet ve taksit bağları; iade ≤ satılan.
// Sapma bulunursa işlem ROLLBACK edilir (hiçbir satırı diske yazılmaz), kullanıcıya nedeni söylenir (409) ve
// integrity_log'a yazılır.
//
// Eski veri: güncellemeden önce oluşmuş bir sapma (ör. eski sürümde kalmış kuruş farkı) açılışta bulunur ve günlüğe
// "baseline" olarak yazılır; o sapma yüzünden ilgisiz işlemler engellenmez. Kural: hiçbir işlem YENİ bir sapma
// eklemez ve var olanı büyütemez (denetim her işlemde "işlem öncesi durum" ile karşılaştırır).
//
// v2.1.0 (docs/BANKA-MODULU-PLAN.md §3.11 kararı; ölçüm tools/kapi-olcum.mjs, docs/2.1.0-KANIT.md): yukarıdaki tam denetim veriyle doğrusal
// büyür (10.000 para satırında ~0,7 sn, 100.000'de ~8 sn / COMMIT). COMMIT'te önce "dokunulan varlıklar" süzgeci (lib/integrity-scope.mjs)
// çalışır: yalnız işlemin dokunduğu cari, kart, çek, fatura, ürün ve para satırları aynı kurallarla denetlenir. Süzgeç temizse tam
// denetim çalışmaz; bir şey görürse (sapma, açılış sapması olan alan, kilit izine giren satır, store dışı yazım, çözülemeyen yazım)
// karar tam denetimindir (aynı kural, aynı hata metni). Testlerde (config.gateVerify) ikisi de her işlemde çalışır: süzgeç "temiz" deyip
// tam denetim reddederse işlem 500 "gate-equivalence" ile kırılır. Tam tarama (açılış, Mutabakat Testi, 15 dakikada bir) değişmedi.
import { createHash } from "node:crypto";
import { HttpError } from "./http.mjs";
import { eachRow } from "./lean-rows.mjs";
import { boundedDetail } from "./log-detail.mjs";
import { UNASSIGNED_SUBS, partyBalances, subBalances } from "./general-ledger.mjs";
import { byEntity, createBankChecks } from "./bank/checks.mjs";
import { collectionProblems } from "./bank/collections.mjs";
import { doubtfulProblems, doubtfulSummary, doubtfulUsed } from "./bank/doubtful.mjs";
import { unreadableHistories } from "./devir/history.mjs";
import { voucherProblems } from "./ledger-vouchers.mjs";
import { BANK_SUBS, DOCUMENT_MAINS, DOCUMENT_SUB_NAMES, RECEIVED_MAINS, documentGl, documentWanted } from "./cheque-gl.mjs";
import { compareVersions } from "./semver.mjs";
import { CHEQUE_BOND_BAD, createScopedGate, familyOf } from "./integrity-scope.mjs";
import { runScanWorker } from "./integrity-scan-runner.mjs";
import { cashBeforeOpening, cashExplained, cashRestoreMark } from "./cash-opening.mjs";
import { ledgerBalanceOf, openingCounterpart, openingMatchState, openingReviewDrift, unlockedPastYears } from "./ledger-opening.mjs";
import { systemClock } from "./clock.mjs";
import { devirPosTraceOf } from "./bank/pos-commission.mjs";
import { DEVIR_YEARS_KEY, devirBaseOf } from "./devir/kurallar.mjs";
import { RULE_SHIFT_KEY } from "./ledger-rule-shift.mjs";
import { roundMoney, toCents } from "./money.mjs";
import { closeDaySql, waivedOf, waivesSql } from "./accounts.mjs";

const CHEQUE_BOND_SQL = `SELECT ev.id FROM cheque_events ev JOIN cheques c ON c.id = ev.cheque_id LEFT JOIN invoices i ON i.id = ev.invoice_id WHERE ${CHEQUE_BOND_BAD} LIMIT 5`;
const AMOUNT_COLUMNS = [
  ["payments", "amount", ""],
  ["cash_entries", "amount", ""],
  ["account_entries", "amount", ""],
  ["plans", "total", "deleted_at IS NULL"],
  ["plan_items", "amount", ""],
  ["plan_entries", "amount", ""],
  ["stock_moves", "amount", ""],
  ["cheques", "amount", "deleted_at IS NULL"],
  ["cheque_events", "amount", ""],
  ["invoices", "try_payable", "status <> 'draft'"],
  ["invoices", "try_net", "status <> 'draft'"],
  ["invoices", "try_vat", "status <> 'draft'"],
  ["invoices", "try_withheld", "status <> 'draft'"],
  ["invoices", "try_stoppage", "status <> 'draft'"],
  ["invoices", "payable_total", ""],
  ["invoice_lines", "net", ""],
  ["invoice_lines", "vat", ""],
];
const money = value => `${new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value) || 0)} TL`;
// Alt hesabı olan para hesapları (v2.1.0 §3.11): banka, POS, kurumsal kart, kredi.
const SUB_ACCOUNTS = new Set(["102", "108", "309", "300"]);
// Alınan evrakın alt hesapları (Bankaya Tahsile Ver, plan §3.14): 101.01 / 121.01 portföy, 101.02 / 121.02 bankaya tahsile verilen (2.2.0 İz 4.2:
// senet 121; lib/cheque-gl.mjs).
const CHEQUE_MAIN = RECEIVED_MAINS;

/** Testlerde (gateVerify) dokunulan varlıklar yolu "temiz" dedi ama tam kapı reddetti: süzgeç eksik (eşdeğerlik ihlali). */
export class GateEquivalenceError extends HttpError {
  constructor(failures, decision) {
    super(500, `Kapı eşdeğerlik ihlali: dokunulan varlıklar yolu temiz dedi, tam kapı reddetti (${failures.map(item => item.code).join(", ")}).`, { code: "gate-equivalence", failures, decision });
  }
}

// Birleşik tur 8 (S145 = A, S155 = A — KULLANICI KARARI 13.11 08:35 AYNEN: "Şüpheli Alacak kuralının ölçüsü TOPLAM borçtur: bir kayıt … ancak 'kayıttan sonra carinin borcu açık
// şüpheli tutarın altına düşüyorsa' reddedilir … anlaşılır ileti bu kurala göre yazılır"): yalnız ret nedeni şüpheli kuralıysa (doubtful:balance) ileti anlaşılır cümle; KURAL,
// durum kodu (409 ledger-integrity) ve kapının öbür nedenlerdeki genel iletisi AYNEN.
// 2.5.1 M2 tur 2 (görev: "kapı reddinde writeoff-limit / writeoff-balance nedenlerinin anlaşılır Türkçe iletisi (S155 deseniyle)"; S270 = A değişmezi AYNEN: "hiçbir sırada bir şüpheli kaydın
// Değersiz toplamı, o kayda şüpheliye alınan tutardan kayda düşmüş tahsilatlar çıkınca kalanı aşamaz; Değersiz yazımı cariyi alacaklıya (eksi bakiyeye) düşürmez"): ret YALNIZ bu nedenle
// ise ne oldu / neden / ne yapmalı / nereye; KURAL, durum kodu ve öbür nedenlerdeki genel ileti AYNEN.
const WRITEOFF_WHERE = "cari kartı → Şüpheli Alacak → kaydın Değersiz satırındaki × düğmesi";
const writeOffText = failures => {
  if (!failures.length || !failures.every(item => item.code === "doubtful:records" && Array.isArray(item.writeOffs) && item.writeOffs.length)) return "";
  const first = failures[0].writeOffs[0];
  const day = String(first.date || "").split("-").reverse().join(".");
  const what = `${day} tarihli ${money((first.minor || 0) / 100)} Değersiz Alacak satırı`;
  const fix = `Ne yapmalı: önce Değersiz Alacak satırını silin (${WRITEOFF_WHERE}), sonra bu kaydı yeniden girin; gerekirse Değersiz Alacak'ı yeniden yazın (form yazılabilecek tutarı gösterir). Hiçbir değişiklik yazılmadı.`;
  if (first.kind === "writeoff-balance") return `Bu kayıtla carinin ${what} cariyi alacaklıya (eksi bakiye ${money((first.balanceMinor || 0) / 100)}) düşürür; Değersiz Alacak yazımı cariyi alacaklıya düşüremez. ${fix}`;
  return `Bu kayıtla carinin ${what} şüpheli kaydın kalanını aşar: Değersiz Alacak, kayda düşen tahsilatlar çıkınca kalanı (en çok ${money((first.roomMinor || 0) / 100)}) aşamaz. ${fix}`;
};

// 2.5.7 A6: şüpheliden çıkarılmış alacakta çıkarma gününden önceye yazılan kayıt (tahsilat, Alacak Yaz, çek, iade) çıkarılan tutarı değiştirir. Ret aynen; ileti ne olduğunu ve iki yolu yazar.
const releaseText = failures => {
  if (!failures.length || !failures.every(item => item.code === "doubtful:records" && Array.isArray(item.releases) && item.releases.length)) return "";
  const [first] = failures[0].releases;
  const day = String(first.date || "").split("-").reverse().join(".");
  return `Bu kayıt, ${day} tarihinde şüpheliden çıkarılan ${money((first.minor || 0) / 100)} tutarını değiştirir (bu kayıtla ${money((first.leftMinor || 0) / 100)} kalırdı). Ne yapmalı: yeni bir kayıt giriyorsanız ${day} ya da sonraki bir tarihle girin. Kayıt gerçekten daha önceyse ya da var olan bir kaydı düzeltiyor veya siliyorsanız: önce cari kartı → Şüpheli Alacak'ta o şüpheli kaydını silin, sonra bu işlemi yeniden yapın; gerekiyorsa alacağı yeniden şüpheliye alın. Hiçbir değişiklik yazılmadı.`;
};

// 2.5.5: Mutabakat Testi'ndeki Şüpheli Alacak sapması hangi cari, hangi satır ve ne yapmalı diye yazar (yalnız yazı; denetim aynen).
const SPLIT_PAYMENT = "Bir faturaya kalanından fazla tahsilat yazılmışsa ikiye bölün: faturanın kalanı kadarını faturaya, artanını fatura seçmeden girin.";
// Karar numarası cümlenin sonundadır; carinin adındaki "(S12)" silinmez.
const plainSample = sample => String(sample).replace(/ ?\b[a-z]+-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\b/g, "").replace(/ ?\(S\d+\)$/, "").replace(/ ?\(doubtful_[a-z]+\)/g, "").replace(/^ ?\((.*?)\): /, "$1: ").trim();
// Kapı, carinin borcu açık şüpheli tutarın altındaysa ve bu birden çok carideyse tek carinin düzeltmesini de reddeder (sapmanın sayısı değişince yeni sapma sayılır): tek tek düzeltme yolu yazılmaz.
const MANY_PARTIES = "Birden çok caride olduğu için program tek tek düzeltmeyi kabul etmez; DestekOfis desteğine başvurun.";
const doubtfulRecordsHint = (problems, nameOf) => {
  const parties = new Map(); // cari → satır → cümle (aynı satırın iki sapması bir kez yazılır)
  for (const item of problems) {
    const figure = item.figure || item.line;
    const party = figure?.party || item.party || `?${item.sample}`;
    if (!parties.has(party)) parties.set(party, new Map());
    const rows = parties.get(party);
    const key = figure ? `${figure.date}|${figure.minor}` : plainSample(item.sample);
    if (rows.has(key)) continue;
    const line = figure && `${nameOf(figure.party)}: ${figure.date.split("-").reverse().join(".")} tarihli ${money(figure.minor / 100)} Değersiz Alacak satırı`;
    rows.set(key, !figure ? `${item.party ? `${nameOf(item.party)}: ` : ""}${plainSample(item.sample)}`
      : figure.kind === "writeoff-balance" ? `${line} cariyi alacaklıya düşürüyor (bakiye ${money(figure.balanceMinor / 100)})`
      : `${line}, o gün kayıtta kalan şüpheli tutarı (${money(figure.roomMinor / 100)}) aşıyor`);
  }
  const many = parties.size > 1;
  const texts = many ? [...parties.values()].map(rows => rows.values().next().value) : [...parties.values()].flatMap(rows => [...rows.values()]);
  const what = `${texts.slice(0, 3).join("; ")}${texts.length > 3 ? ` (ve ${texts.length - 3} ${many ? "cari" : "satır"} daha)` : ""}`;
  if (!problems.every(item => item.figure || item.line)) return `${what}. Ne yapmalı: cari kartındaki Şüpheli Alacak kaydını açıp düzeltin.`;
  return `${what}. Ne yapmalı: önce ${texts.length > 1 ? "bu satırları" : "bu satırı"} silin (${WRITEOFF_WHERE}). ${SPLIT_PAYMENT} Şüpheli tutar kalırsa Değersiz Alacak'ı yeniden yazın.`;
};
const doubtfulBalanceHint = (figures, count, nameOf) =>
  `${figures.slice(0, 3).map(item => `${nameOf(item.party)}: borcu ${money(item.balanceMinor / 100)}, açık şüpheli tutarı ${money(item.openMinor / 100)}`).join("; ")}${count > 3 ? ` (ve ${count - 3} cari daha)` : ""}. Ne yapmalı: ${count > 1 ? MANY_PARTIES : `${SPLIT_PAYMENT} Tahsilat, şüpheliye alma gününden önceki bir tarihle yazılmışsa tarihini düzeltin.`}`;
const doubtfulText = failures => {
  const writeOff = writeOffText(failures);
  if (writeOff) return writeOff;
  const release = releaseText(failures);
  if (release) return release;
  if (!failures.length || !failures.every(item => item.code === "doubtful:balance")) return "";
  const party = failures[0].figures?.[0];
  if (!party) return "";
  return `Bu kayıt carinin borcunu açık şüpheli tutarın altına düşürür (borç ${money((party.balanceMinor || 0) / 100)}, açık şüpheli ${money((party.openMinor || 0) / 100)}); kaydı şüpheliye alma tarihinden sonraya girin ya da önce şüpheli kaydını düzeltin.`;
};

export class IntegrityError extends HttpError {
  constructor(failures) {
    const first = failures[0];
    super(409, doubtfulText(failures) || `İşlem geri alındı: kayıt defterler arasında sapma oluşturacaktı (${first.name}${first.difference ? `: ${money(first.difference)} fark` : ""}). Hiçbir değişiklik yazılmadı; yöneticinize bildirin.`, { code: "ledger-integrity", failures });
    this.failures = failures;
  }
}

/**
 * @param {{ store, ledger: () => ({ check, expected }), log?, newId? }} options
 */
const AUDITOR = { id: "integrity", role: "admin", permissions: [] };
// v2.0.26 (B7): tanınmayan yol (nakit/havale/kart dışı) üç okuma yolunda üç ayrı biçimde sayılıyordu (Kasa özeti: bakiyede var, yol
// kırılımında yok; Kasa satırları: nakit; yevmiye: 100). Yeni işlem böyle satır yazamaz ("money:method"); açılışta bulunan eski satırlar
// kimlikleriyle tabandır (A13 kuralı). v2.1.0 (K5): denetim tek kaynaktan (moneyLines'ın yol türetmesi "unknown" veren para satırları;
// havale yolunun kurumsal kart / kredi hesabına bağlanması da).
// v2.0.26 (A6): çek/senet olayları da (alındı/verildi, tahsil, ciro, ödeme, karşılıksız) tarihli harekettir; eski veride kalan
// ileri tarihli olaylar A13 kuralıyla (açılıştaki kimlikler taban) yeni işlemleri engellemez.
// v2.1.0 (§5.5): fin_events (İşlem No'lu işlem başlığı) de tarihli harekettir. Denetim satırları Banka Fişi olayı (kaynak modül
// satırı olmayan, src_table '') yazılınca görünür: bugünkü modüllerin (Kasa, cari, fatura, taksit, stok, çek) her para satırı da
// olay alır (bank.post, Aşama 2) ama olayın tarihi satırın tarihinin kopyasıdır ve satırın kendi tarih denetimi zaten var; Banka
// modülü kullanılmayan kurulumda Mutabakat Testi'nin denetim listesi ve sayısı ("N denetim tamam") değişmez. Banka Fişi yazıldığı
// anda kapı tarihi denetler.
const DATED = ["payments", "cash_entries", "account_entries", "stock_moves", "plan_entries", "cheque_events", "fin_events"];
const DATED_WHEN_USED = new Map([["fin_events", "SELECT 1 AS found FROM fin_events WHERE src_table = '' LIMIT 1"]]);
// 2. gözden geçirme İ8: denetim adlarında tablo adı yerine kullanıcının bildiği ad (Yönetim'de, Defter Mutabakatı'nda, günlükte görünür).
const TABLE_LABEL = {
  payments: "Kayıt Tahsilatları",
  cash_entries: "Kasa Hareketleri",
  account_entries: "Cari Hareketleri",
  stock_moves: "Stok Hareketleri",
  plan_entries: "Taksit Tahsilatları",
  plan_items: "Taksitler",
  plans: "Taksit Kartları",
  cheque_events: "Çek/Senet Hareketleri",
  cheques: "Çek/Senet",
  invoices: "Faturalar",
  invoice_lines: "Fatura Kalemleri",
  fin_events: "Finansal İşlemler",
};
const labelOf = table => TABLE_LABEL[table] || table;
// 2.5.0 Ç3: LOCK_SQL tanımının sürümü — en yeni girdinin "since"i (test/donmus-defter-250.test.mjs denetler). Donmuş defter koşusu kaynak izini bu tanımla saklar
// (ledger_snapshot_runs.digest_version); tanım büyüyünce bu sürüm yükselir, eski koşunun izi kendi sürümüyle karşılaştırılır (lockDigestOf version).
// 2.5.0 Ç7b (B-7): "2.5.1" — kalem istisna kodu girdisi (invoice_lines_export_lock); 2.5.0'ın koşuları kendi tanımıyla karşılaştırılır.
// 2.5.0 Ç7b tur 2d (tur 2c kararı (2)): "2.5.2" — kural geçiş günü ve eski KDV mahsubunun kural sürümü (rule_shift_lock, vat_offsets_rule_lock); 2.5.1 ve öncesinin koşuları kendi tanımıyla.
// 2.5.0 Ç7b tur 2e (B-12): aynı sürüme faturanın KDV İndirim Dönemi (invoices_vat_period_lock) — 2.5.2 yayımlanmadığından numara değişmez.
// 2.5.5: gider türü / Alacak Yaz nedeni ve Gider Ödemesi'nin açık borca giden kısmı (account_expense_lock); 2.5.2 ve öncesinin koşuları kendi tanımıyla.
export const LOCK_SQL_VERSION = "2.5.5";
// Kapanmış dönemin parmak izi: kilit tarihi ve öncesindeki her para satırı (tutar, yön, yol, tarih, cari/kalem bağı) ve
// o dönemde cariye borç yazan kartlar. Kilit altındaki tek bir satır değişirse, silinirse ya da eklenirse iz değişir.
const LOCK_SQL = {
  payments: "SELECT id, amount, date, method FROM payments WHERE date <= ? ORDER BY id",
  cash_entries: "SELECT id, kind, amount, date, method FROM cash_entries WHERE date <= ? ORDER BY id",
  account_entries: "SELECT id, account_id, kind, amount, date, method FROM account_entries WHERE date <= ? ORDER BY id",
  stock_moves: "SELECT id, item_id, kind, qty, amount, date, pay, method, account_id FROM stock_moves WHERE date <= ? ORDER BY id",
  plan_entries: "SELECT id, plan_id, kind, amount, date, method FROM plan_entries WHERE date <= ? ORDER BY id",
  plans: "SELECT id, total, account_id, registered_on FROM plans WHERE deleted_at IS NULL AND covers_balance = 0 AND registered_on <> '' AND registered_on <= ? ORDER BY id",
  // v2.0.15: kapanmış dönemde kesilmiş fatura iptal edilemez, o döneme fatura eklenemez (taslak deftere girmez, sayılmaz).
  invoices: "SELECT id, kind, status, account_id, issue_date, try_payable, try_vat FROM invoices WHERE status <> 'draft' AND issue_date <= ? ORDER BY id",
  // v2.0.26: yukarıdaki 7 girdinin SQL'i ve sırası değişmez; yeni girdiler sona eklenir ve { requires, sql } biçimindedir
  // (anahtar tablo adı değildir). SQL'deki ?1 kilit tarihidir.
  // A3 — party_lock: kapanmış dönemde HERHANGİ bir hareketi (tahsilat/ödeme, Borç Yaz/Alacak Yaz, açılış; taksit kartı borcu
  // ya da tahsilatı) olan her cari, türü ve silinmemiş olduğu bilgisiyle. Silinmiş carinin bütün satırları yevmiyeden düşer
  // (routes/ledger.mjs rows), tür değişikliği 120/320/336 sınıfını kaydırır: ikisi de kilitli mizanı değiştirir.
  party_lock: {
    requires: ["accounts", "account_entries", "plans", "plan_entries"],
    sql: `SELECT a.id, a.type, a.deleted_at IS NULL AS live FROM accounts a
          WHERE EXISTS (SELECT 1 FROM account_entries e WHERE e.account_id = a.id AND e.date <= ?1)
             OR EXISTS (SELECT 1 FROM plans p WHERE p.account_id = a.id AND p.deleted_at IS NULL
                          AND ((p.covers_balance = 0 AND p.registered_on <> '' AND p.registered_on <= ?1)
                               OR EXISTS (SELECT 1 FROM plan_entries pe WHERE pe.plan_id = p.id AND pe.date <= ?1)))
          ORDER BY a.id`,
  },
  // A6 — çek/senet: kapanmış dönemdeki olaylar (alındı/verildi, tahsil, ciro, ödeme, karşılıksız) ve o dönemde alınmış/verilmiş
  // evrakın tutarı, tarihi ve silinmemiş olduğu. Evrakın durumu (status) girmez: kilitli ayda alınan çek bugün tahsil edilir.
  cheque_events_lock: { requires: ["cheque_events"], sql: "SELECT id, cheque_id, kind, amount, date, method FROM cheque_events WHERE date <= ?1 ORDER BY id" },
  cheques_lock: { requires: ["cheques"], sql: "SELECT id, direction, amount, issue_date, deleted_at IS NULL AS live FROM cheques WHERE issue_date <= ?1 ORDER BY id" },
  // Gözden geçirme G2 — kapanmış dönemde tahsilatı olan kartın carisi: tahsilat carinin hesabına (120/320/336) yazılır; kart başka
  // cariye taşınırsa (iki cari de party_lock'ta olsa bile) kilitli dönemin cari bakiyeleri kayar. Silinen kart da izden düşer.
  plans_party_lock: {
    requires: ["plans", "plan_entries"],
    sql: `SELECT p.id, p.account_id FROM plans p
          WHERE p.deleted_at IS NULL AND EXISTS (SELECT 1 FROM plan_entries pe WHERE pe.plan_id = p.id AND pe.date <= ?1)
          ORDER BY p.id`,
  },
  // Gözden geçirme G1 — kapanmış dönemde kapatılmış kart: vazgeçilen kalan (689) kapatıldığı gün yazılır (routes/ledger.mjs: closed_at,
  // 2.0.13 öncesi kapatılmışta son güncelleme günü; Kayıt Tarihi'nden önce değil — aynı ifade). Kartın yeniden açılması, silinmesi,
  // tutarı, carisi (ve carinin türü) ya da sonradan gelen tahsilatı kilitli mizanı değiştirir. Kart güncellenirken eski kartın
  // kapanış günü yazılır (plans.mjs FREEZE_CLOSE); gün aynı kaldığı için iz değişmez.
  // 2.5.0 Ç7b tur 3b (karar (6) "Borçta Kalsın"; docs/erp/C7B-FATURA-TASARIM.md §17.1): YALNIZ kalanı düşülen (eski kural, göç 53 '2.4.9') kart — Borçta Kalsın kartının kapanışı
  // defter olayı değildir (689 yok), kilide girmez. Göç 53'ten sonra v2.4.9 verisinde bütün kapalı kartlar '2.4.9' → satırlar AYNEN (eski koşuların izi değişmez). Kural işaretinin
  // kendisi ayrıca plans_close_rule_lock'ta.
  plans_close_lock: {
    requires: ["plans", "plan_entries", "accounts", "plans.close_rule"],
    sql: `SELECT * FROM (
            SELECT p.id, p.account_id, COALESCE(a.type, '') AS party, p.total,
                   MAX(COALESCE(p.closed_at, substr(p.updated_at, 1, 10)), COALESCE(NULLIF(p.registered_on, ''), substr(p.created_at, 1, 10))) AS closed_on,
                   ROUND(p.total - COALESCE((SELECT SUM(CASE WHEN e.kind = 'in' THEN e.amount ELSE -e.amount END) FROM plan_entries e WHERE e.plan_id = p.id), 0), 2) AS waived
            FROM plans p LEFT JOIN accounts a ON a.id = p.account_id AND a.deleted_at IS NULL
            WHERE p.deleted_at IS NULL AND ${waivesSql("p")})
          WHERE closed_on <= ?1 ORDER BY id`,
  },
  // v2.1.0 (v20, §5.5): banka girdileri. Eski veride satır üretmezler (yeni kolonlar boş, yeni tablolar boş): göçten sonra kilit izi
  // göç öncesiyle birebir aynıdır (K11). "tablo.kolon" gereksinimi kolonun varlığını da arar (v19 dosyasında atlanır).
  // money_refs: kapanmış dönemdeki para satırının hesap/POS bağı ve İşlem No'su — kilitli satıra "Bu Hesaba Ata" 409 alır.
  money_refs: {
    requires: ["payments.fin_ref", "cash_entries.fin_ref", "account_entries.fin_ref", "plan_entries.fin_ref", "stock_moves.fin_ref", "cheque_events.fin_ref"],
    sql: ["payments", "cash_entries", "account_entries", "plan_entries", "stock_moves", "cheque_events"]
      .map(table => `SELECT '${table}' AS t, id, fin_ref, event_id FROM ${table} WHERE date <= ?1 AND (fin_ref <> '' OR event_id <> '')`)
      .join(" UNION ALL ")
      .concat(" ORDER BY t, id"),
  },
  // fx_refs: döviz hesabına cari tahsilatı/ödemesi (13b) satırının döviz tutarı ve kuru.
  fx_refs: {
    requires: ["account_entries.fx_minor"],
    sql: "SELECT id, fx_currency, fx_minor, fx_rate_e6, fx_source FROM account_entries WHERE date <= ?1 AND (fx_currency <> '' OR fx_minor <> 0 OR fx_rate_e6 <> 0 OR fx_source <> '') ORDER BY id",
  },
  // İşlem başlığının değişmeyen alanları (durum ve ters kayıt bağı girmez: kilitli işlem bugün ters kaydedilebilir) ve fişi.
  fin_events_lock: { requires: ["fin_events"], sql: "SELECT id, type, date, reversal_of, bank_ref, counter_ref, amount_minor, try_minor FROM fin_events WHERE date <= ?1 ORDER BY id" },
  bank_lines_lock: {
    requires: ["bank_lines", "fin_events"],
    sql: "SELECT l.id, l.event_id, l.seq, l.role, l.gl, l.sub, l.ref, l.side, l.try_minor, l.currency, l.fx_minor, l.rate_e6 FROM bank_lines l JOIN fin_events e ON e.id = l.event_id WHERE e.date <= ?1 ORDER BY l.id",
  },
  // POS satışının değişmeyen alanları (plan §4.4/6; durum, güncelleme ve sonradan değişebilen iade/bloke alanları girmez). Yargıç 2.2.0 Y1:
  // bank_account_id da girmez — "Bekleyenleri Yeni Hesaba Taşı" (§4.6, lib/bank/pos.mjs movePending) kilitli satışın BEKLEYEN kalemlerinin
  // geçeceği hesabı değiştirir; satışın kendi fişi (bank_lines, kilit izinde) ve kilitli dönemin mizanı değişmez, para yeni hesaba valör günü
  // (açık dönemde) yazılır. 2.1.0'da pos_sales'e yazan yol yoktu (POS Aşama 10–11 2.2.0'da): eski sürümün kaydettiği iz bu değişiklikten etkilenmez.
  pos_sales_lock: {
    requires: ["pos_sales"],
    sql: "SELECT id, event_id, pos_id, kind, src, origin_id, date, installments, rate_ppm, tax_kind, tax_mode, tax_ppm, fixed_minor, refund_commission, payout, block_days, provider_account_id, gross_minor, commission_minor, tax_minor, net_minor, auth_code FROM pos_sales WHERE date <= ?1 ORDER BY id",
  },
  // Bankaya Tahsile Ver (§3.14): verilme ve kapanış ayrı (kilitli ayda verilen çek açık ayda tahsil edilebilir).
  cheque_collections_given: { requires: ["cheque_collections"], sql: "SELECT id, cheque_id, bank_account_id, given_date FROM cheque_collections WHERE given_date <= ?1 ORDER BY id" },
  cheque_collections_closed: { requires: ["cheque_collections"], sql: "SELECT id, status, closed_date, close_event_id FROM cheque_collections WHERE closed_date <> '' AND closed_date <= ?1 ORDER BY id" },
  // 2.2.0 İz 4.2 (plan §3.11a): evrakın türü Ana Defter'in hesabını belirler (çek 101 / 103, senet 121 / 321) — kapanmış dönemdeki evrakın türü
  // değişirse kilitli mizan 101 ↔ 121 ya da 103 ↔ 321 kayar. Yalnız SENETLER satır üretir: çekleri olan eski verinin izi aynı kalır; senedi olan
  // verinin izi bu girdiyle değişir, bu yüzden girdi sürüme bağlıdır (since): önceki sürümün iziyle karşılaştırma lockDigestOf(…, { version }).
  // Kartta tür değişikliği kilitli dönemde zaten 409 period-locked (routes/cheques.mjs coreChanged); bu girdi store dışı / eski sürüm / elle
  // değişikliği yakalar.
  cheques_instrument_lock: { requires: ["cheques"], since: "2.2.0", sql: "SELECT id, instrument FROM cheques WHERE instrument <> 'cheque' AND issue_date <= ?1 ORDER BY id" },
  // 2.3.0 İz 1 (plan §3.11b; lib/bank/doubtful.mjs): şüpheli alacak kaydı (cari, tarih, tutar, neden) ve iptali; kapanış (çıkarma) ayrı girdi
  // (kilitli ayda alınan kayıt açık ayda çıkarılır: durum open → released ize girmez, closed_date kendi girdisiyle); karşılık (kayıt, tarih,
  // tutar, iptali). Girdiler sürüme bağlı (since): 2.2.0'ın kaydettiği izle karşılaştırma lockDigestOf(…, { version: "2.2.0" }) ile aynı kalır;
  // şüpheli kaydı olmayan veride satır üretmezler (iz 2.2.0 ile birebir).
  doubtful_lock: { requires: ["doubtful_receivables"], since: "2.3.0", sql: "SELECT id, account_id, date, amount_minor, reason, cheque_id, CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END AS cancelled, event_id FROM doubtful_receivables WHERE date <= ?1 ORDER BY id" },
  doubtful_closed_lock: { requires: ["doubtful_receivables"], since: "2.3.0", sql: "SELECT id, status, closed_date, close_event_id FROM doubtful_receivables WHERE closed_date <> '' AND closed_date <= ?1 ORDER BY id" },
  doubtful_provisions_lock: { requires: ["doubtful_provisions"], since: "2.3.0", sql: "SELECT id, doubtful_id, date, amount_minor, CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END AS cancelled, event_id FROM doubtful_provisions WHERE date <= ?1 ORDER BY id" },
  // 2.4.3 MM3: KDV mahsup fişi (ay sonu tarihli) ve geri alınması kapanmış dönemin 391 / 191 / 190 / 360'ını değiştirir; Kasa'dan vergi ödemesinin vergi
  // ayrıntısı (tax_json: 360 / 689 / 770 ayrımı). Mahsubu ya da vergi ödemesi olmayan veride satır üretmez (iz 2.4.2 ile birebir).
  vat_offsets_lock: { requires: ["vat_offsets"], since: "2.4.3", sql: "SELECT id, month, date, out_minor, in_minor, carry_in_minor, carry_out_minor, payable_minor, status FROM vat_offsets WHERE date <= ?1 ORDER BY id" },
  // MM4: açılış stoku (B 153 / A 500) değeri miktar × birim fiyattır; kapanmış dönemdeki açılışın birim fiyatı ya da işareti değişirse mizan kayar.
  stock_opening_lock: { requires: ["stock_moves.is_opening"], since: "2.4.3", sql: "SELECT id, qty, unit_price, is_opening FROM stock_moves WHERE is_opening = 1 AND date <= ?1 ORDER BY id" },
  cash_tax_lock: { requires: ["cash_entries.tax_json"], since: "2.4.3", sql: "SELECT id, tax_json FROM cash_entries WHERE tax_json <> '' AND date <= ?1 ORDER BY id" },
  // 2.5.0 Ç2: saklanan fiş defteri — kapanmış dönemdeki fişin her satırı (hesap, alt hesap, cari, tutar) ve fişin türü / sınıfı / ters kayıt bağı. Fiş tetikleyiciyle
  // değiştirilemez; bu girdi kilitli tarihe eklenen (kilit değişmeden) ya da store dışından silinen fişi yakalar. Fişi olmayan veride satır üretmez (iz 2.4.9 ile birebir).
  ledger_vouchers_lock: {
    requires: ["ledger_vouchers", "ledger_voucher_lines"],
    since: "2.5.0",
    sql: `SELECT v.id, v.year, v.no, v.date, v.type, v.journal_class, COALESCE(v.reversal_of, '') AS reversal_of, v.total_minor, l.seq, l.account, l.sub, l.party, l.debit_minor, l.credit_minor
          FROM ledger_vouchers v JOIN ledger_voucher_lines l ON l.voucher_id = v.id WHERE v.date <= ?1 ORDER BY v.id, l.seq`,
  },
  // 2.5.0 Ç5-A tur 1e (dar kontrol G-1; docs/erp/C5-ACILIS-TASARIM.md §15): Ç5-A'nın açılışı İŞARETTEN tanıyan türetmesinin girdileri — kilitli dönemdeki açılış işaretli Kasa
  // satırı, açılış işaretli cari satırı, açılış evrakı ve Kayıt Tarihi kilitte olan YÜKLENMİŞ kartın yükleme bağı / yükleme damgası (KG-5). Kapıdan geçen hiçbir yol kilitli satırda bu
  // alanları değiştirmez (yalnız göçler ve INSERT'ler yazar; kilitli tarihe INSERT / DELETE zaten izde); kapı dışı değişiklik (eski sürüm, elle) böylece kilitli kaynak değişikliği gibi
  // bulunur (period-lock, ledger:snapshot "Donmuş Dönemin Kaynağı Değişti"). Satır KİMLİKLERİYLE (sayı / toplam değil): hesap dağılımını değiştiren yer değiştirme de izi değiştirir.
  // KG-16 durumu (opening_review) İZE GİRMEZ (K8-2: kilitli satırda kapıdan geçerek değişir) — onun kapı dışı değişikliği "opening:review" denetimiyle bulunur (lib/ledger-opening.mjs).
  // Süzgeç (lib/integrity-scope.mjs LOCK_FIELDS) aynı alanları bilir. İşaretsiz / yüklenmemiş veride satır üretmez.
  cash_opening_lock: { requires: ["cash_entries.is_opening"], since: "2.5.0", sql: "SELECT id FROM cash_entries WHERE is_opening = 1 AND date <= ?1 ORDER BY id" },
  account_opening_lock: { requires: ["account_entries.is_opening"], since: "2.5.0", sql: "SELECT id FROM account_entries WHERE is_opening = 1 AND date <= ?1 ORDER BY id" },
  cheques_opening_lock: { requires: ["cheques.is_opening"], since: "2.5.0", sql: "SELECT id FROM cheques WHERE is_opening = 1 AND issue_date <= ?1 ORDER BY id" },
  plans_import_lock: {
    requires: ["plans.import_id", "plan_imports"],
    since: "2.5.0",
    sql: `SELECT p.id, p.import_id, COALESCE((SELECT x.created_at FROM plan_imports x WHERE x.id = p.import_id), '') AS imported FROM plans p
          WHERE p.deleted_at IS NULL AND p.covers_balance = 0 AND p.registered_on <> '' AND p.registered_on <= ?1 AND p.import_id <> '' ORDER BY p.id`,
  },
  // 2.5.0 Ç5-A tur 1f (dar kontrol G-1'; S146 = A; docs/erp/C5-ACILIS-TASARIM.md §16): Ana Defter türetmesinin (routes/ledger.mjs rows) okuduğu, kilitli tarihli satırda kapıdan
  // geçen HİÇBİR yolun yazmadığı alanlar (yalnız INSERT ya da kilitte 409 — §16.2 tablosu, betikle) — kapı dışı değişiklikleri (eski sürüm, dış araç, elle) böylece period-lock +
  // ledger:snapshot ("Donmuş Dönemin Kaynağı Değişti") olarak bulunur. Satır KİMLİKLERİYLE; bağ / işaret alanı boş / 0 olan satır girmez (boş → dolu yeni satır olarak görünür).
  // Kasa ↔ Banka transferinin bağı (transfer ↔ 649 / 770; ikizin banka bacağı).
  cash_transfer_lock: { requires: ["cash_entries.transfer_id"], since: "2.5.0", sql: "SELECT id, transfer_id FROM cash_entries WHERE transfer_id <> '' AND date <= ?1 ORDER BY id" },
  // Cari satırının kaynağı ve kaynak kimliği (çek / fatura / stok / banka: madde türü, evrağın yönü ve türü, stok hareketinin nedeni) ve şüpheli alacakta "Normal Cariye İşlendi" işareti (120 ↔ 128).
  // Tek tarama (hız, §16.8): üç alan bir girdide. doubtful_skip 2.3.0'dan beri var; alanı olmayan eski şemada girdi atlanır (araçlar / göç testleri — üretimde şema güncel).
  account_source_lock: {
    requires: ["account_entries.source", "account_entries.source_id", "account_entries.doubtful_skip"],
    since: "2.5.0",
    sql: "SELECT id, source, source_id, doubtful_skip FROM account_entries WHERE (source <> '' OR source_id <> '' OR doubtful_skip <> 0) AND date <= ?1 ORDER BY id",
  },
  // 2.5.5 (S-PG-1, S-MMI-2): gl_reason yevmiyenin hesabını (770 / 760 / 770.90 / 611), expense_open_minor düzeltmede karşılığın tutarını belirler. Yalnız dolu satırlar: eski veride satır yok.
  account_expense_lock: {
    requires: ["account_entries.gl_reason", "account_entries.expense_open_minor"],
    since: "2.5.5",
    sql: "SELECT id, gl_reason, expense_open_minor FROM account_entries WHERE (gl_reason <> '' OR expense_open_minor >= 0) AND date <= ?1 ORDER BY id",
  },
  // 2.5.5 (S-MMI-5): Değersiz Alacak satırının KDV payı (B 191). Yalnız payı olan satırlar: eski veride satır yok.
  account_vat_share_lock: { requires: ["account_entries.vat_minor"], since: "2.5.5", sql: "SELECT id, vat_minor, vat_detail FROM account_entries WHERE vat_minor > 0 AND date <= ?1 ORDER BY id" },
  // Taksit satırının evrak bağı (101 / 121 ↔ para hesabı; evrağın "cariye işlenmemiş" sayılması) ve açılış alanı (B 519 ↔ para; yüklenen kartın T − P'si).
  plan_entries_bond_lock: { requires: ["plan_entries.cheque_id", "plan_entries.opening"], since: "2.5.0", sql: "SELECT id, cheque_id, opening FROM plan_entries WHERE (cheque_id <> '' OR opening <> 0) AND date <= ?1 ORDER BY id" },
  // Stok hareketinin nedeni (peşin ve cari satış / iade / alış iadesi: 600 ↔ 610 ↔ 153).
  stock_reason_lock: { requires: ["stock_moves.reason"], since: "2.5.0", sql: "SELECT id, reason FROM stock_moves WHERE reason <> '' AND date <= ?1 ORDER BY id" },
  // Kesilmiş faturanın muhasebe kırılımı (matrah hesapları) ve tevkifat / stopaj tutarları (391 / 360, 193 / 360).
  invoices_gl_lock: {
    requires: ["invoices.gl_json", "invoices.try_withheld", "invoices.try_stoppage"],
    since: "2.5.0",
    sql: "SELECT id, gl_json, try_withheld, try_stoppage FROM invoices WHERE status <> 'draft' AND issue_date <= ?1 ORDER BY id",
  },
  // 2.5.0 Ç7b (B-7 — BAŞ MİMAR KARARI 19.11 04:35; KG-24 = A, B-3 = A; docs/erp/C7B-FATURA-TASARIM.md §11.5): ihracat istisna kodlu kalemin 601 payı (routes/ledger.mjs rows exportJson)
  // kesilmiş satış / SMM faturasının kalemlerinden okunur — kalemin hesabı, istisna kodu ve neti. Yalnız ihracat (301 / 302) kalemi OLAN faturanın kalemleri satır üretir (ihracatsız veride
  // satır yok; bir kaleme ihracat kodu yazılırsa fatura izde belirir). Sürüme bağlı (since "2.5.1" — kilit izi TANIMININ sürümü, program sürümü değil): bu tanımdan önce kaydedilmiş
  // donmuş defter koşusunun kaynak izi kendi sürümüyle (girdi atlanarak) karşılaştırılır → var olan kilitler güncellemede yanlış "değişti" alarmı vermez.
  invoice_lines_export_lock: {
    requires: ["invoices", "invoice_lines.exemption_code", "invoice_lines.gl_account", "invoice_lines.net"],
    since: "2.5.1",
    sql: `SELECT l.id, l.invoice_id, l.gl_account, l.exemption_code, l.net FROM invoices i JOIN invoice_lines l ON l.invoice_id = i.id
          WHERE i.status <> 'draft' AND i.kind IN ('sale', 'smm') AND i.issue_date <= ?1
            AND EXISTS (SELECT 1 FROM invoice_lines x WHERE x.invoice_id = i.id AND x.exemption_code IN ('301', '302'))
          ORDER BY l.invoice_id, l.id`,
  },
  // 2.5.0 Ç7b tur 2d (tur 2c kararı (2) — BAŞ MİMAR KARARI 19.11 06:39; B-6 / B-8 = A; lib/ledger-rule-shift.mjs; docs/erp/C7B-FATURA-TASARIM.md §13, §14.6): kural geçiş günü (göç 51'in
  // 'ledger.ruleShiftThrough' ayarı — tarihi ≤ geçiş günü olan kayıt tahsilatı / iade KDV'si eski yönde) ve güncellemeden önce yazılmış KDV mahsubunun işareti (rule_version '2.4.9' — etkin eski
  // mahsubun ayında iade KDV'si eski yönde). İkisini de yalnız göç 51 yazar (Sıfırla siler, kilidi de kaldırır): program yolundan kilitli dönemde değişmez. Satır yalnız işaret VARSA (kilitsiz
  // geçişsiz dosyada ve güncel kuralla yazılmış mahsupta satır yok). Sürüme bağlı (since "2.5.2"): önceki tanımla kaydedilmiş koşu kendi sürümüyle — yanlış alarm yok.
  rule_shift_lock: { requires: ["settings"], since: "2.5.2", sql: `SELECT key, value FROM settings WHERE key = '${RULE_SHIFT_KEY}' AND value <> '' AND ?1 <> ''` },
  vat_offsets_rule_lock: { requires: ["vat_offsets.rule_version"], since: "2.5.2", sql: "SELECT id, rule_version FROM vat_offsets WHERE rule_version <> '' AND date <= ?1 ORDER BY id" },
  // 2.5.0 Ç7b tur 2e (B-12 = A — BAŞ MİMAR KARARI 19.11 09:29; KG-7; docs/erp/C7B-FATURA-TASARIM.md §15.2): alış faturasının "KDV İndirim Dönemi" (göç 52) — kilitli faturanın KDV'si
  // dönem ayının mahsubuna girer (routes/tax.mjs figureTable; açık ay kilitli belgeye bağlı). Program yolundan kilitli belgede değişmez (Düzenle 409); kapı dışı değişiklik izde görünür.
  // Yalnız DOLU dönemli faturalar satır üretir (dönemsiz veride iz aynı). Aynı tanım sürümü (2.5.2 yayımlanmadı): önceki tanımla kaydedilmiş koşu kendi sürümüyle — yanlış alarm yok.
  // 2.5.0 Ç7b tur 3b (§17.1): Kartı Kapat kuralının kart başına işareti (göç 53) — yalnız eski kurallı (işaretli) kartlar satır üretir; kapı dışı '2.4.9' ↔ '' değişimi kilitli dönemde izi
  // değiştirir. Sürüme bağlı (since "2.5.2"; tanım sürümü AYNI — 2.5.2 yayımlanmadı): önceki tanımla kaydedilmiş koşu kendi sürümüyle.
  plans_close_rule_lock: { requires: ["plans.close_rule"], since: "2.5.2", sql: `SELECT p.id, p.close_rule FROM plans p WHERE p.close_rule <> '' AND ${closeDaySql("p")} <= ?1 ORDER BY p.id` },
  invoices_vat_period_lock: { requires: ["invoices.vat_period"], since: "2.5.2", sql: "SELECT id, vat_period FROM invoices WHERE status <> 'draft' AND vat_period <> '' AND issue_date <= ?1 ORDER BY id" },
  // 2.5.5 S-MMI-1 = A: iptalin deftere yazıldığı gün (göç 69). Koşul FATURANIN günüyle: gün boşaltılırsa kilitli aydaki asıl madde de defterden düşer. Yalnız deftere yazılmış iptal satır üretir.
  invoices_cancel_date_lock: { requires: ["invoices.cancel_date"], since: "2.5.5", sql: "SELECT id, cancel_date FROM invoices WHERE cancel_date <> '' AND issue_date <= ?1 ORDER BY id" },
  // Bankaya Tahsile Ver kaydının işlem başlığı (101.01 / 101.02 maddesinin tutarı).
  cheque_collections_event_lock: { requires: ["cheque_collections.event_id"], since: "2.5.0", sql: "SELECT id, event_id FROM cheque_collections WHERE given_date <= ?1 ORDER BY id" },
  // Kayıt Tarihi BOŞ kartın oluşturma anı (madde tarihi = oluşturma günü; yukarıdaki plans girdisi yalnız dolu Kayıt Tarihli kartları kapsar). API boş Kayıt Tarihi yazmaz,
  // göç 9 boşları doldurur: normal veride satır üretmez.
  plans_unregistered_lock: {
    requires: ["plans"],
    since: "2.5.0",
    sql: "SELECT id, total, account_id, created_at FROM plans WHERE deleted_at IS NULL AND covers_balance = 0 AND registered_on = '' AND substr(created_at, 1, 10) <= ?1 ORDER BY id",
  },
  // 2.5.0 Ç5-A tur 1f — SINIF 2 (§16.2; kilitli satırda kapıdan geçerek değişebilen alanların yanlış alarmsız alt kümesi / türetilen olgusu):
  // Kapanmış dönemde KARŞILIKSIZ olayı olan evrak: durumu, türetmenin seçtiği karşılıksız günü (routes/ledger.mjs bouncedOn: en son oluşturulan karşılıksız olayı) ve carinin karşılıksız
  // borç satırı var mı (hasDebt) — cariye işlenmemiş evrakın karşılıksız maddesi bunlardan doğar. Karşılıksız son durumdur, kilitli karşılıksızın geri alınması 409: bu evrakta durumu
  // değiştiren meşru yol yok. Öbür evrakın durumu (bugünkü tahsil / ciro / karşılıksız) girmez.
  cheques_bounce_lock: {
    requires: ["cheques", "cheque_events", "account_entries", "accounts"],
    since: "2.5.0",
    sql: `SELECT c.id, c.status,
                 COALESCE((SELECT ev.date FROM cheque_events ev WHERE ev.cheque_id = c.id AND ev.kind = 'bounce' ORDER BY ev.created_at DESC LIMIT 1), '') AS bounced_on,
                 EXISTS (SELECT 1 FROM account_entries e JOIN accounts a ON a.id = e.account_id AND a.deleted_at IS NULL
                         WHERE e.source = 'cheque' AND e.source_id = c.id AND e.account_id = c.account_id AND e.kind = 'debt') AS has_debt
          FROM cheques c WHERE c.id IN (SELECT cheque_id FROM cheque_events WHERE kind = 'bounce' AND date <= ?1) ORDER BY c.id`,
  },
  // Kapanmış dönemde alınmış / verilmiş evraktan türetmenin "cariye işlenmemiş" saydıkları (routes/ledger.mjs ile AYNI koşul: canlı taksit kartında evrakla satırı yok, canlı
  // carisinde alış / veriliş satırı yok). Evrağın carisi (cheques.account_id) yalnız bu olgu üzerinden kilitli maddeyi belirler; carisiz evrakın karşılıksızında cari seçimi (meşru)
  // olguyu DEĞİŞTİRMEZ (seçilen carinin alış satırı yoktur), carili evrağın carisinin dışarıdan silinmesi ya da başka cariye geçmesi değiştirir (çift / eksik madde).
  cheques_free_lock: {
    requires: ["cheques", "plan_entries.cheque_id", "plans", "account_entries", "accounts"],
    since: "2.5.0",
    sql: `SELECT c.id FROM cheques c
          WHERE c.issue_date <= ?1 AND c.deleted_at IS NULL
            AND NOT EXISTS (SELECT 1 FROM plan_entries pe JOIN plans p ON p.id = pe.plan_id AND p.deleted_at IS NULL WHERE pe.cheque_id = c.id)
            AND NOT EXISTS (SELECT 1 FROM account_entries e JOIN accounts a ON a.id = e.account_id AND a.deleted_at IS NULL
                            WHERE e.source = 'cheque' AND e.source_id = c.id AND e.account_id = c.account_id
                              AND e.kind = CASE WHEN c.direction = 'in' THEN 'credit' ELSE 'debt' END)
          ORDER BY c.id`,
  },
};

/**
 * Kapanmış dönemin parmak izi (sha256): LOCK_SQL'in her girdisi, kilit tarihi (ve öncesi) için. Gereksinim "tablo" ya da
 * "tablo.kolon"; karşılanmayan girdi atlanır (eski şema). Göç testleri ve araçlar da kullanır (v2.1.0; K11 ölçütü).
 * version (2.2.0 İz 4.2): o sürümün iz tanımı — girdinin "since" sürümü daha yeniyse atlanır (eski sürümün kaydettiği izle karşılaştırma;
 * çalışma anındaki kapı her zaman güncel tanımı kullanır: iz açılışta ölçülür, saklanmaz).
 */
// 2.5.0 Ç5-A tur 1f (hız; ders 47, 53; docs/erp/C5-ACILIS-TASARIM.md §16.8): aynı veri durumunda iz yeniden hesaplanmaz — Mutabakat Testi aynı izi iki kez ister (taramanın
// period-lock denetimi ve donmuş defterin kaynak izi; ikincisi `version: LOCK_SQL_VERSION` ile = güncel tanım). Veri durumu: bu bağlantının total_changes()'ı (kendi yazımları, işlem
// içindekiler dahil), öbür bağlantıların kesinleşmiş yazımları (PRAGMA data_version) ve şema (PRAGMA schema_version); biri değişmişse yeniden hesaplanır. AÇIK İŞLEMDE önbellek ne
// okunur ne yazılır (COMMIT kapısı: işlem geri alınırsa total_changes geri dönmez, işlem içindeki iz geri alınan veriye ait kalırdı). Okunamazsa (sahte depo) önbellek yok.
const digestMemo = new WeakMap();
function dataStamp(store) {
  if (store.db?.isTransaction !== false) return "";
  try {
    return `${store.get("SELECT total_changes() AS n").n}|${store.get("PRAGMA data_version").data_version}|${store.get("PRAGMA schema_version").schema_version}`;
  } catch {
    return "";
  }
}
export function lockDigestOf(store, lock, { version = "" } = {}) {
  if (!lock) return "";
  // Güncel tanım ("" ya da LOCK_SQL_VERSION ve sonrası) aynı anahtar: hiçbir girdi atlanmaz.
  const effective = version && compareVersions(version, LOCK_SQL_VERSION) < 0 ? version : LOCK_SQL_VERSION;
  const stamp = store && typeof store === "object" ? dataStamp(store) : "";
  const key = `${lock}|${effective}|${stamp}`;
  if (stamp) {
    const kept = digestMemo.get(store);
    if (kept?.has(key)) return kept.get(key);
  }
  const digest = computeLockDigest(store, lock, version);
  if (stamp) {
    // total_changes / data_version okuması hesaplama sırasında değişmez (yalnız okuma); en çok birkaç anahtar tutulur (kilit / tanım çiftleri).
    const kept = digestMemo.get(store) || new Map();
    if (kept.size >= 8) kept.clear();
    kept.set(key, digest);
    digestMemo.set(store, kept);
  }
  return digest;
}
function computeLockDigest(store, lock, version) {
  const tables = new Set(store.all("SELECT name FROM sqlite_master WHERE type = 'table'").map(row => row.name));
  const columns = new Map();
  const has = requirement => {
    const [table, column] = requirement.split(".");
    if (!tables.has(table)) return false;
    if (!column) return true;
    if (!columns.has(table)) columns.set(table, new Set(store.all(`PRAGMA table_info(${table})`).map(row => row.name)));
    return columns.get(table).has(column);
  };
  const hash = createHash("sha256");
  for (const [name, entry] of Object.entries(LOCK_SQL)) {
    const { requires, sql, since = "" } = typeof entry === "string" ? { requires: [name], sql: entry } : entry;
    if (version && since && compareVersions(since, version) > 0) continue;
    if (!requires.every(has)) continue;
    // 2.5.0 Ç3 tamamlama (ders 47; lib/lean-rows.mjs): kilitli dönemin bütün kaynak satırları dizi kurulmadan, birer birer — iz aynı (aynı satırlar, aynı sıra, aynı değerler).
    for (const row of eachRow(store, sql, [lock])) hash.update(`${name}|${Object.values(row).join("|")}\n`);
  }
  return hash.digest("hex");
}

/**
 * Birleşik tur 7: uyarı kimlik kümesini (kod → Map(kimlik → örnek)) sonuca SAYILMAYAN alan olarak bağlar — Mutabakat Testi yanıtına / JSON'a girmez; iş parçacığı
 * taraması kümeyi iletisinde ayrıca taşır (lib/integrity-scan-worker.mjs) ve ana iş parçacığı yeniden bağlar.
 */
export function withNoticeKeys(result, keys) {
  if (result && typeof result === "object") Object.defineProperty(result, "noticeKeys", { value: keys instanceof Map ? keys : new Map(), enumerable: false, configurable: true });
  return result;
}

export function createIntegrity({ store, ledger, accounts = () => null, stock = () => null, plans = () => null, period = () => null, money = () => null, pos = () => null, events = null, strict = false, verify = false, partyRows = 2000, dbPath = "", log = null, newId = () => `int-${crypto.randomUUID()}`, now = systemClock, canWrite = () => true }) {
  const has = table => Boolean(store.get("SELECT 1 AS found FROM sqlite_master WHERE type = 'table' AND name = ?", table));
  // v2.1.0 (§3.11): banka çekirdeğinin denetimleri (lib/bank/checks.mjs) — olay bazlı (COMMIT'te dokunulan olaylar) ve tam tarama.
  let bankChecks = null;
  const bank = () => (bankChecks ??= createBankChecks({ store, money: money() }));
  const hasColumn = (table, column) => has(table) && store.all(`PRAGMA table_info(${table})`).some(row => row.name === column);
  // İ8: eski sürümden kalan ileri tarihli satır için kullanıcının yapacağı (tablo adı yok). Çek/senet: 2.0.25'te ileri alış/veriliş
  // tarihi girilebiliyordu; Düzenle ile gerçek güne çekilir (işlem görmemiş evrakta), tahsil/ciro/ödeme tarihi ileriyse geri alınıp
  // doğru tarihle yeniden yapılır.
  function futureHint(table, rows, today) {
    if (table === "cheque_events") {
      const cheques = store.get("SELECT COUNT(DISTINCT cheque_id) AS n FROM cheque_events WHERE date > ?", today).n;
      return `Çek/Senet'te ${cheques} evrakta tarihi ileri hareket var (eski sürümden). Alış/Veriliş Tarihi ileriyse evrakın kartında Düzenle ile gerçek güne çekin; tahsil, ciro ya da ödeme tarihi ileriyse o işlemi geri alıp doğru tarihle yeniden yapın. Düzeltilmezse tarihi gelince kendiliğinden kalkar.`;
    }
    return `${labelOf(table)} içinde tarihi ileri ${rows.length} eski hareket var. Tarihi gelince kendiliğinden kalkar; tarih yanlışsa hareketi kendi kartında düzeltin.`;
  }

  /**
   * Tüm denetimler; her biri { code, name, ok, difference?, count?, sample? }.
   * scope.events: COMMIT'te dokunulan işlem başlıkları (olay bazlı denetimler yalnız bunlara; null = tam tarama). includeHidden: banka
   * kullanılmayan kurulumda gizlenen (tamam olan) banka denetimlerini de döndür (tanı ve testler için; API döndürmez).
   */
  // Gözden geçirme B6 (bozma bulanıklaştırması, Aşama 2): çek/senet tek tek (evrak bazında 101/103 = evrakın durumu) — tam kapı yalnız
  // TOPLAMI denetler, süzgeç dokunulan evrakı tek tek. Toplamda birbirini götüren iki evrak sapması (ör. bir evrakın olayı ötekine
  // taşınmış) tam kapıdan geçer; sonra yalnız birine dokunan yazımda süzgeç "temiz", tam kapı "sapma" der. Bu evrakların kimlikleri her tam
  // çalışmada ölçülür; süzgeç onlara dokunan yazımı tam kapıya bırakır.
  let drift = new Set();
  function chequeDriftOf(entries) {
    const out = new Set();
    if (!has("cheques")) return out;
    const owner = new Map();
    if (has("account_entries")) for (const row of store.all("SELECT id, source_id AS c FROM account_entries WHERE source = 'cheque'")) owner.set(`account:${row.id}`, row.c);
    if (has("cheque_events")) for (const row of store.all("SELECT id, cheque_id AS c FROM cheque_events")) owner.set(`cheque:${row.id}`, row.c);
    if (has("plan_entries")) for (const row of store.all("SELECT id, cheque_id AS c FROM plan_entries WHERE cheque_id <> ''")) owner.set(`plan-entry:${row.id}`, row.c);
    const got = new Map();
    for (const entry of entries) {
      // 2.5.2 D4a TUR 10 — İş 2 (DK-D4a2345 B1): devir evrakının açılış satırı (routes/ledger.mjs `account:devir-cheque:<evrak>`, yeni yıl dosyası) da sahibine bağlanır — bağlanmazsa
      // her devir evrakı kalıcı "evrak bazında eski sapma" sayılır, ona dokunan yazım tam doğrulamaya düşer (100 bin veride yazım başına ~8 sn). Devirsiz dosyada böyle satır yok.
      const cheque = owner.get(entry.id) || /^account:(?:free-(?:in|out|bounce)|devir-cheque):(.+)$/.exec(entry.id)?.[1];
      if (!cheque) continue;
      // 2.2.0 İz 4.2: evrak hesapları 101 / 103 (çek) ve 121 / 321 (senet); evrakın türüne ait OLMAYAN hesaptaki satır da sapmadır.
      for (const line of entry.lines) {
        if (!DOCUMENT_MAINS.has(line.account)) continue;
        const sums = got.get(cheque) || {};
        sums[line.account] = (sums[line.account] || 0) + line.debit - line.credit;
        got.set(cheque, sums);
      }
    }
    const seen = new Set();
    for (const row of store.all("SELECT id, direction, instrument, status, amount, deleted_at AS deletedAt FROM cheques")) {
      seen.add(row.id);
      const live = !row.deletedAt;
      const gl = documentGl(row.instrument);
      const value = Math.round((Number(row.amount) || 0) * 100);
      const want = { [gl.received]: live && row.direction === "in" && row.status === "portfolio" ? value : 0, [gl.given]: live && row.direction === "out" && row.status === "pending" ? -value : 0 };
      const sums = got.get(row.id) || {};
      if ([...DOCUMENT_MAINS].some(code => (sums[code] || 0) !== (want[code] || 0))) out.add(row.id);
    }
    for (const [cheque, sums] of got) if (!seen.has(cheque) && Object.values(sums).some(Boolean)) out.add(cheque);
    return out;
  }

  const nameOf = id => store.get("SELECT name FROM accounts WHERE id = ?", id)?.name || "Cari";
  function run({ events: touched = null, includeHidden = false } = {}) {
    const started = performance.now();
    const noticeKeys = new Map(); // uyarı kodu → Map(kimlik → örnek) (birleşik tur 7; withNoticeKeys)
    // Bölüm süreleri (v2.1.0, §3.11 kapı ölçümü; tools/kapi-olcum.mjs): stats() ile okunur, sonuca ve API'ye girmez.
    const timings = {};
    let lapAt = started;
    const lap = name => {
      const at = performance.now();
      timings[name] = (timings[name] || 0) + at - lapAt;
      lapAt = at;
    };
    const checks = [];
    const bankItems = [];
    const service = ledger();
    let groups = null;
    let chequeSubs = null;
    let lastEntries = null;
    if (service?.check) {
      // Cari listesi bir kez hesaplanır: Ana Defter'in beklenen bakiyeleri (120/320/336) ve cari bazında denetim aynı
      // listeyi kullanır (v2.0.22; önceden her yazmada iki kez hesaplanıyordu — aynı veri, aynı sonuç).
      const list = accounts()?.list ? accounts().list(AUDITOR, { status: "all" }).accounts : null;
      lap("accounts");
      const { reconciliation, entries, groups: moneyGroups } = service.check({ accountList: list });
      groups = moneyGroups || null;
      lastEntries = entries;
      lap("ledger");
      drift = chequeDriftOf(entries);
      chequeSubs = subBalances(entries, CHEQUE_MAIN);
      lap("cheques");
      checks.push({ code: "balance", name: "Çift yönlü kayıt (borç = alacak)", ok: reconciliation.balanced, difference: 0 });
      // v2.1.0 (§3.11 bank:sub, E1.16): alt hesap mutabakatı — yevmiyedeki alt hesap (102.01, 108.00 …) = tek kaynağın (yol, hesap) grubu.
      // Varlık bazında kod: bir hesaptaki sapma yalnız kendi kodunu (bank:sub:<alt hesap>) kilitler.
      if (service.expectedSubs && groups) {
        const fromLedger = subBalances(entries, SUB_ACCOUNTS);
        const fromSource = service.expectedSubs(groups);
        const names = {};
        if (has("bank_accounts")) for (const row of store.all("SELECT gl_sub AS sub, code, name FROM bank_accounts")) names[row.sub] = `${row.code} · ${row.name}`;
        if (has("pos_terminals")) for (const row of store.all("SELECT gl_sub AS sub, code, name FROM pos_terminals")) names[row.sub] = `${row.code} · ${row.name}`;
        for (const sub of [...new Set([...fromLedger.keys(), ...fromSource.keys()])].sort()) {
          const got = fromLedger.get(sub) || 0;
          const want = fromSource.get(sub) || 0;
          bankItems.push({ code: `bank:sub:${sub}`, name: `Alt Hesap Mutabakatı (${sub}${names[sub] || UNASSIGNED_SUBS[sub] ? ` ${names[sub] || UNASSIGNED_SUBS[sub]}` : ""})`, ok: got === want, difference: roundMoney((got - want) / 100), ledger: roundMoney(got / 100), subledger: roundMoney(want / 100) });
        }
        // Aşama 3 (§3.11, kabul "Mizanda 102 = Σ102.*"): para hesaplarının (102, 108, 309, 300) her yevmiye satırı bir alt hesaba yazılır;
        // alt hesabı boş satır ana hesabı alt hesapların toplamından ayırırdı.
        const bare = [];
        let bareCents = 0;
        for (const entry of entries) for (const line of entry.lines) if (SUB_ACCOUNTS.has(line.account) && !line.sub) {
          bare.push(`${entry.id} (${line.account})`);
          bareCents += line.debit - line.credit;
        }
        bankItems.push({ code: "bank:sub", name: "Alt Hesap Toplamı (102, 108, 300, 309 = Σ alt hesaplar)", ok: bare.length === 0, count: bare.length, difference: roundMoney(bareCents / 100), sample: bare.slice(0, 5) });
        lap("bank");
      }
      for (const item of reconciliation.checks) checks.push({ code: `gl:${item.code}`, name: `${item.code} ${item.name}`, ok: item.ok, difference: item.difference, ledger: item.ledger, subledger: item.subledger });
      // Cari bazında: her carinin ana defterdeki bakiyesi = cari kartındaki bakiye (toplamlar tutup kişiler arasında
      // kayma olmasın). Carisiz taksit kartları da kart bazında: kalan alacak = kart tutarı − net tahsilat.
      const parties = partyBalances(entries);
      if (list) {
        const wrong = [];
        let difference = 0;
        const seen = new Set();
        for (const account of list) {
          seen.add(account.id);
          const d = (parties.get(account.id) || 0) - toCents(account.balance);
          if (d) { wrong.push(`${account.refNo || account.id} ${account.name}: defter ${(parties.get(account.id) || 0) / 100} / kart ${account.balance}`); difference += d; }
        }
        for (const [party, value] of parties) if (!party.startsWith("plan:") && !seen.has(party) && value) { wrong.push(`${party}: listede yok, defterde ${value / 100}`); difference += value; }
        checks.push({ code: "party:accounts", name: "Cari bazında mutabakat (her cari ayrı)", ok: wrong.length === 0, count: wrong.length, difference: roundMoney(difference / 100), sample: wrong.slice(0, 5) });
      }
      if (has("plans")) {
        const wrong = [];
        for (const plan of store.all(
          `SELECT p.id, p.name, p.total, p.status, p.close_rule AS closeRule, p.covers_balance AS coversBalance,
                  COALESCE((SELECT SUM(CASE WHEN e.kind = 'in' THEN e.amount ELSE -e.amount END) FROM plan_entries e WHERE e.plan_id = p.id), 0) AS paid
           FROM plans p LEFT JOIN accounts a ON a.id = p.account_id AND a.deleted_at IS NULL WHERE p.deleted_at IS NULL AND a.id IS NULL`,
        )) {
          const total = plan.coversBalance ? 0 : toCents(plan.total);
          // 2.5.0 Ç7b tur 3b: düşülen kalan TEK yardımcıdan (lib/accounts.mjs waivedOf).
          const want = total - toCents(plan.paid) - toCents(waivedOf(plan, plan.paid));
          const got = parties.get(`plan:${plan.id}`) || 0;
          if (got !== want) wrong.push(`${plan.name}: defter ${got / 100} / kart ${want / 100}`);
        }
        checks.push({ code: "party:plans", name: "Carisiz taksit kartları (kart bazında)", ok: wrong.length === 0, count: wrong.length, sample: wrong.slice(0, 5) });
      }
      if (doubtfulUsed(store)) {
      // Eleştirmen E2 (15.10.2026): kayıt tarihinden ÖNCE tarihli (geriye tarihli) tahsilat şüpheliden düşmez (K3) → carinin normal alacağı (120 =
        // kart − açık şüpheli) eksiye düşebilir; bu kural dışıdır ve burada KIRMIZI görünür (düzeltme: kaydı Şüpheliden Çıkar ya da tutarını düzelt).
        const negatives = [];
        const figures = [];
        for (const row of store.all("SELECT DISTINCT d.account_id AS party, COALESCE(a.name, '') AS name FROM doubtful_receivables d LEFT JOIN accounts a ON a.id = d.account_id WHERE d.status = 'open' AND a.deleted_at IS NULL")) {
          const open = doubtfulSummary(store, row.party).openMinor;
          const normal = (parties.get(row.party) || 0) - open;
          if (open > 0 && normal < 0) {
            negatives.push(`${row.name || row.party}: 120 = ${(normal / 100).toFixed(2)} (açık şüpheli ${(open / 100).toFixed(2)}; geriye tarihli tahsilat/alacak kaydın tarihinden önce)`);
            // Birleşik tur 8 (S155 = A): reddin anlaşılır iletisi için carinin borcu ve açık şüpheli tutarı (kuruş; yalnız ihlal varsa).
            if (figures.length < 5) figures.push({ party: row.party, balanceMinor: normal + open, openMinor: open });
          }
        }
        checks.push({ code: "doubtful:balance", name: "Şüpheli Alacak — Carinin Normal Alacağı Eksi Değil (120 = kart − açık şüpheli ≥ 0)", ok: negatives.length === 0, count: negatives.length, sample: negatives.slice(0, 5), ...(figures.length ? { figures, hint: doubtfulBalanceHint(figures, negatives.length, nameOf) } : {}) });
      }
      lap("parties");
    }
    // Şüpheli Ticari Alacaklar (2.3.0 İz 1; plan §3.11b/4): kayıt ↔ başlık ↔ karşılık ↔ Değersiz Alacak satırı tutarlılığı (lib/bank/doubtful.mjs);
    // 128/129 toplamı gl:128 / gl:129 (reconciliation) ile. Yalnız şüpheli alacak kullanılmış veride görünür (denetim sayısı 2.2.0 ile aynı kalır).
    if (doubtfulUsed(store)) {
      const problems = doubtfulProblems(store);
      // 2.5.1 M2 tur 2: ret yalnız Değersiz Alacak sınırı (S270 — writeoff-limit / writeoff-balance) nedeniyse anlaşılır ileti için rakamlar (doubtfulText); alan yalnız o zaman var.
      const writeOffs = problems.length && problems.every(item => item.figure) ? problems.slice(0, 5).map(item => item.figure) : null;
      const releases = problems.length && problems.every(item => item.release) ? problems.slice(0, 5).map(item => item.release) : null;
      const records = { code: "doubtful:records", name: "Şüpheli Alacak Kayıtları (kayıt = başlık = karşılık = değersiz satırı)", ok: problems.length === 0, count: problems.length, sample: problems.slice(0, 5).map(item => item.sample), ...(writeOffs ? { writeOffs } : {}), ...(releases ? { releases } : {}), ...(problems.length ? { hint: doubtfulRecordsHint(problems, nameOf) } : {}) };
      // Kapı, bozuk kayıtların kimliğini tabandakilerle karşılaştırır; yanıta ve günlüğe girmez (sayılmayan alan).
      Object.defineProperty(records, "keys", { value: problems.map(item => item.key), enumerable: false });
      checks.push(records);
      lap("doubtful");
    }
    // 2.5.0 Ç3 (lib/ledger-snapshots.mjs checks): donmuş defter ("ledger:snapshot") ve Kural Değişikliği Farkı ("ledger:rule-diff", uyarı). YALNIZ tam taramada (açılış, Mutabakat
    // Testi, arka plan taraması, Defter Mutabakatı) — COMMIT kapısında yok: kural yalnız sürümle değişir, kilitli dönemin kaynağını COMMIT'te kilit izi korur. Sağlıklıyken
    // görünmez (kilitli şirketin denetim listesi 2.4.9 ile aynı).
    if (!touched && lastEntries && service?.snapshots?.checks) {
      checks.push(...service.snapshots.checks({ entries: lastEntries, includeHidden }));
      lap("snapshots");
    }
    // 2.5.0 Ç2 (lib/ledger-vouchers.mjs): saklanan fiş defterinin yapısı — yalnız fiş varsa görünür (fişsiz veride denetim listesi 2.4.9 ile aynı kalır).
    if (has("ledger_vouchers") && store.get("SELECT 1 AS found FROM ledger_vouchers LIMIT 1")) {
      const problems = voucherProblems(store);
      checks.push({ code: "ledger:vouchers", name: "Fiş Defteri (her fiş dengeli, satırları tam, hesapları planda, ters kaydı asıl fişin aynası)", ok: problems.length === 0, count: problems.length, sample: problems.slice(0, 5) });
      lap("vouchers");
    }
    // Taksit alt defteri: Taksitler ekranının her kart için gösterdiği toplam ve tahsilat = kartın satırları.
    if (plans()?.list && has("plans")) {
      const raw = new Map(store.all(
        `SELECT p.id, p.total, COALESCE((SELECT SUM(CASE WHEN e.kind = 'in' THEN e.amount ELSE -e.amount END) FROM plan_entries e WHERE e.plan_id = p.id), 0) AS paid
         FROM plans p WHERE p.deleted_at IS NULL`,
      ).map(row => [row.id, row]));
      const wrong = [];
      for (const plan of plans().list(AUDITOR, { status: "all" }).plans || []) {
        const row = raw.get(plan.id);
        if (!row) continue;
        // S129 = A: listede totals.paid / remaining GÖSTERİLEN (kuyruk) sayıdır; kartın kendi hesabı ownPaid / ownRemaining — denetim onları satırlarla karşılaştırır.
        const own = { paid: plan.totals.ownPaid ?? plan.totals.paid, remaining: plan.totals.ownRemaining ?? plan.totals.remaining };
        if (toCents(plan.totals.total) !== toCents(row.total) || toCents(own.paid) !== toCents(row.paid)) wrong.push(`${plan.refNo || plan.id} ${plan.name}: ekran ${plan.totals.total}/${own.paid} · satır ${row.total}/${row.paid}`);
        else if (plan.status !== "closed" && toCents(own.remaining) !== Math.max(0, toCents(row.total) - toCents(row.paid))) wrong.push(`${plan.refNo || plan.id} ${plan.name}: kalan ${own.remaining}`);
      }
      checks.push({ code: "plans:totals", name: "Taksit kartları (tutar, tahsilat, kalan)", ok: wrong.length === 0, count: wrong.length, sample: wrong.slice(0, 5) });
      lap("plans");
    }
    // Stok: ekrandaki mevcut = girişler − çıkışlar (hareketlerin kendisinden, bağımsız toplam).
    if (stock()?.list && has("stock_moves")) {
      // KTA-POS2 (S-KTAPOS-2 = A; göç 67): devrin bekleyen POS izi (stok satışı, devir_role 'pos') stok hareketi değil — Stok Listesi de süzer (routes/stock.mjs).
      const raw = new Map(store.all(`SELECT item_id AS id, SUM(CASE WHEN kind = 'in' THEN qty ELSE -qty END) AS qty FROM stock_moves${hasColumn("stock_moves", "devir_role") ? " WHERE devir_role = ''" : ""} GROUP BY item_id`).map(row => [row.id, row.qty]));
      const wrong = [];
      for (const item of stock().list(AUDITOR).items || []) {
        if (item.kind === "service" || item.service) continue;
        const want = Math.round((raw.get(item.id) || 0) * 1000);
        if (Math.round((Number(item.qty) || 0) * 1000) !== want) wrong.push(`${item.name}: ekran ${item.qty} / hareketler ${want / 1000}`);
      }
      checks.push({ code: "stock:qty", name: "Stok miktarı (girişler − çıkışlar)", ok: wrong.length === 0, count: wrong.length, sample: wrong.slice(0, 5) });
      lap("stock");
    }
    // MM4 (2.4.3, göç 29): açılış stoku ↔ Ana Defter — her işaretli açılış hareketi yevmiyede tek madde B 153 / A 500, tutarı miktar × birim fiyat
    // (bu denetimde tamsayı aritmetiğiyle, yevmiyeden bağımsız: miktar 1/1000, fiyat 1/10000 → kuruş, yarım yukarı). Fazla, eksik ya da başka
    // hesaba yazılmış madde sapmadır. Yalnız açılış stoku olan veride görünür (denetim listesi 2.4.2 ile aynı kalır).
    if (lastEntries && hasColumn("stock_moves", "is_opening") && store.get("SELECT 1 AS found FROM stock_moves WHERE is_opening = 1 LIMIT 1")) {
      const want = new Map();
      // 2.5.2 D4a TUR 6 (S-D4A4-1 = A): devir izli açılışta denetim DEĞER üzerinden — beklenen, hareketin tutarı (kuruş; devir arşivin kapanış değerini kuruşu kuruşuna taşır);
      // öbür açılışlar AYNEN miktar × birim fiyat (devirsiz dosyada sonuç değişmez).
      const devirRun = hasColumn("stock_moves", "devir_run") ? "devir_run" : "''";
      for (const row of store.all(`SELECT id, qty, unit_price AS price, amount, ${devirRun} AS devirRun FROM stock_moves WHERE is_opening = 1 AND kind = 'in' AND pay = 'none'`)) {
        if (row.devirRun) {
          want.set(`stock-open:${row.id}`, Math.round((Number(row.amount) || 0) * 100));
          continue;
        }
        const units = BigInt(Math.round((Number(row.qty) || 0) * 1000)) * BigInt(Math.round((Number(row.price) || 0) * 10000));
        want.set(`stock-open:${row.id}`, Number((units + 50_000n) / 100_000n));
      }
      const wrong = [];
      const seen = new Set();
      for (const entry of lastEntries) {
        if (!entry.id.startsWith("stock-open:")) continue;
        seen.add(entry.id);
        const value = want.get(entry.id);
        // 2.5.0 Ç5-A (M-07; C5-ACILIS-TASARIM §2.8): karşı hesap 519 (2.4.9: 500).
        const debit = entry.lines.filter(line => line.account === "153").reduce((sum, line) => sum + line.debit - line.credit, 0);
        const credit = entry.lines.filter(line => line.account === "519").reduce((sum, line) => sum + line.credit - line.debit, 0);
        const other = entry.lines.some(line => line.account !== "153" && line.account !== "519");
        if (value === undefined || debit !== value || credit !== value || other) wrong.push(`${entry.id}: defter 153 ${debit / 100} / 519 ${credit / 100} · hareket ${value === undefined ? "yok" : value / 100}`);
      }
      for (const [id, value] of want) if (value && !seen.has(id)) wrong.push(`${id}: hareket ${value / 100} · defterde yok`);
      checks.push({ code: "stock:opening", name: "Açılış Stoku ↔ Ana Defter (B 153 / A 519)", ok: wrong.length === 0, count: wrong.length, sample: wrong.slice(0, 5) });
    }
    // 2.5.0 Ç5-A (C5-ACILIS-TASARIM §2.8; BAŞ MİMAR KARARI B2): "Açılış Karşılığı" — 519 = −(Σ modül açılışları) + fiş satırlarının 519'u, 500 = fiş satırlarının 500'ü; ikinci
    // yükleyici modüllerin kendi tablolarından (lib/ledger-opening.mjs openingCounterpart; journal() okunmaz). `expected()`'e GİRMEZ (K6 fiş koruması ve Kural Farkı fişi — §3.4).
    // YALNIZ tam taramada (açılış, Mutabakat Testi, arka plan taraması, Defter Mutabakatı); COMMIT kapısında yok. Kullanılmayan veride (açılışsız, fişsiz) denetim listede yok.
    if (lastEntries && !touched) {
      const want = openingCounterpart(store);
      // KTA-X (S-D4A11-2 = A): K'de bankaya geçmemiş POS kaydının izinin devir açılışı (A 519 brüt, ≤K komisyonunun ters satırı B 519 — routes/ledger.mjs rows) da açılıştır:
      // 519'un beklenenine eklenir (ikinci yükleyici modülün kendi tablolarından — lib/bank/pos-commission.mjs devirPosTraceOf; Ana Defter okunmaz). Devirsiz dosyada 0.
      const posTrace = devirPosTraceOf(store, devirBaseOf(store.setting?.(DEVIR_YEARS_KEY, "") || ""));
      if (posTrace.sales.size) want[519] -= posTrace.grossMinor - posTrace.sigmaMinor;
      const got = { 519: ledgerBalanceOf(lastEntries, "519"), 500: ledgerBalanceOf(lastEntries, "500") };
      if (want[519] || want[500] || got[519] || got[500]) {
        for (const code of ["519", "500"]) {
          const difference = got[code] - want[code];
          checks.push({ code: `opening:${code}`, name: `Açılış Karşılığı (${code} ${code === "519" ? "Eşleştirilecek Açılış Bakiyeleri = Kasa, cari, banka, stok, taksit ve evrak açılışları + fişler" : "Sermaye = fişler"})`, ok: difference === 0, count: difference === 0 ? 0 : 1, difference: roundMoney(difference / 100), ledger: roundMoney(got[code] / 100), subledger: roundMoney(want[code] / 100), ...(code === "519" ? { parts: want.parts } : {}) });
        }
      }
      // Ç5-A tur 2c İş 1 (C5-ACILIS-TASARIM §2.7, §17.10): Açılış Eşleştirme Fişi'nden SONRA açık dönemde açılış silinir / değişir de 519 fişlerin yönünün tersine geçerse ENGELLENMEZ —
      // BİLGİ satırı (ok, info; sapma / uyarı değil, zil / tarama günlüğü üretmez — "ledger:unlocked-years" kalıbı). Eşleştirme fişi yoksa satır yok (tek LIMIT 1 sorgusu).
      const match = openingMatchState(store, lastEntries);
      if (match?.inverse) {
        const side = minor => `${(Math.abs(minor) / 100).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${minor > 0 ? "borç" : "alacak"}`;
        checks.push({ code: "opening:519-inverse", name: "Eşleştirilecek Açılış Bakiyeleri (519) Eşleştirme Fişlerinin Tersine Geçti", ok: true, count: 0, info: true, ledger: roundMoney(match.total / 100), matched: roundMoney(match.matched / 100), hint: `Açılış Eşleştirme fişlerinden sonra bir açılış silindi ya da değişti: 519 bakiyesi ${side(match.total)} (eşleştirme fişleri ${side(match.matched)}). Fazla eşleştirilen tutar için Açılış Eşleştirme fişini ters kaydedip yeniden yazın.` });
      }
      // S53 = A (C5-ACILIS-TASARIM §3.5; K8-4 "yalnız bilgi"): kilitsiz geçmiş yıl yeni kuralla hesaplandı — BİLGİ satırı: ok true (sapma da uyarı da değil; Mutabakat Testi'nin
      // sonucunu, "N denetim tamam"ı bozmaz, zil / tarama günlüğü üretmez — notice DEĞİL). Defter Mutabakatı'nda adıyla ve önerisiyle görünür ("Tutarlı"). Tur 2'nin ekranı
      // (ya da rapor merkezinde ayrı bir "Bilgi" durumu) bu satırı `info` alanıyla ayırabilir.
      const years = unlockedPastYears(lastEntries, { lock: period()?.lockedUntil?.() || "", today: period()?.today?.() || now.today() });
      if (years.length) {
        checks.push({ code: "ledger:unlocked-years", name: `Kilitlenmemiş Geçmiş Yıl (${years.join(", ")}) Yeni Kuralla Hesaplandı — Beyan Edildiyse Yılı Kilitleyin`, ok: true, count: 0, info: true, years, hint: `Dönem kilidi konmamış geçmiş yıl (${years.join(", ")}) 2.5.0'ın açılış kurallarıyla hesaplandı (açılış karşı hesabı 519, açılış çekleri ve Excel taksit kartları gelir / gider değil). O yılın beyannamesi verildiyse Yönetim → Dönem Kilidi ile yılı kilitleyin; kilitli dönemin defteri değişmez.` });
      }
    }
    // 2.5.0 Ç5-A tur 1e (dar kontrol G-1; C5-ACILIS-TASARIM §15.2 (2)): KG-16 durumu kapının yazdığıyla aynı — kapı dışı (elle, dış araçla) değiştirilen "Açılış Olabilir" durumu
    // defteri 519 ↔ 602 / 770 sessizce kaydırır (kilitli dönemde Kural Farkı'na da karışır). YALNIZ tam taramada; yalnız bozukken görünür (sağlıklı şirketin denetim listesi değişmez).
    if (!touched) {
      const review = openingReviewDrift(store);
      if (review?.count) {
        checks.push({ code: "opening:review", name: "Açılış Olabilir Kararları (kapının yazdığıyla aynı)", ok: false, count: review.count, sample: review.sample, hint: `${review.count} cari hareketinin Açılış Olabilir durumu programın dışından (elle ya da dış bir araçla) değişmiş. Cariler → Açılış Olabilir Kayıtlar'da bu satırlara yeniden karar verin (Açılış ya da Açılış Değil).` });
      }
    }
    // Kuruş ve işaret: 12,345 TL ya da −5 TL gibi tutar yok.
    for (const [table, column, where] of AMOUNT_COLUMNS) {
      if (!hasColumn(table, column)) continue;
      const rows = store.all(`SELECT id, ${column} AS amount FROM ${table} WHERE (ABS(${column} * 100 - ROUND(${column} * 100)) > 0.0001 OR ${column} < 0)${where ? ` AND ${where}` : ""} LIMIT 5`);
      checks.push({ code: `cents:${table}`, name: `Kuruş ve işaret (${labelOf(table)})`, ok: rows.length === 0, count: rows.length, sample: rows.map(row => `${row.id}=${row.amount}`) });
    }
    lap("cents");
    if (has("stock_moves") && has("account_entries")) {
      // Açık hesaba yazılmış stok hareketi → carideki karşılığı aynı tutarda (sızıntı yok).
      const leaks = store.all(
        `SELECT m.id, m.amount, e.amount AS entryAmount FROM stock_moves m
           JOIN stock_items i ON i.id = m.item_id AND i.deleted_at IS NULL
           LEFT JOIN account_entries e ON e.source = 'stock' AND e.source_id = m.id
         WHERE m.pay = 'account' AND m.amount > 0 AND (e.id IS NULL OR ABS(e.amount - m.amount) > 0.004) LIMIT 5`,
      );
      checks.push({ code: "stock:account", name: "Stok ↔ cari bağı (açık hesap)", ok: leaks.length === 0, count: leaks.length, sample: leaks.map(row => `${row.id}: stok ${row.amount} / cari ${row.entryAmount ?? "yok"}`) });
      const orphans = store.all("SELECT e.id FROM account_entries e LEFT JOIN stock_moves m ON m.id = e.source_id WHERE e.source = 'stock' AND m.id IS NULL LIMIT 5");
      checks.push({ code: "stock:orphan", name: "Stok hareketi silinmiş cari satırı", ok: orphans.length === 0, count: orphans.length, sample: orphans.map(row => row.id) });
      const qty = store.all("SELECT id, qty FROM stock_moves WHERE NOT (qty > 0) LIMIT 5");
      checks.push({ code: "stock:qty", name: "Stok miktarı (sıfırdan büyük)", ok: qty.length === 0, count: qty.length, sample: qty.map(row => `${row.id}=${row.qty}`) });
    }
    if (has("cheques") && has("account_entries")) {
      const bad = store.all(
        `SELECT e.id, e.amount, c.amount AS chequeAmount FROM account_entries e LEFT JOIN cheques c ON c.id = e.source_id
         WHERE e.source = 'cheque' AND (c.id IS NULL OR ABS(c.amount - e.amount) > 0.004) LIMIT 5`,
      );
      checks.push({ code: "cheque:account", name: "Çek/senet ↔ cari bağı", ok: bad.length === 0, count: bad.length, sample: bad.map(row => `${row.id}: cari ${row.amount} / evrak ${row.chequeAmount ?? "yok"}`) });
    }
    // Fatura (v2.0.15): belge ↔ kalemler ↔ cari ↔ stok ↔ çek/senet ↔ taksit bağları.
    if (has("invoices") && has("invoice_lines")) {
      const c = column => `CAST(ROUND(${column} * 100) AS INTEGER)`;
      // 1. Başlık = kalemlerin toplamı (belgenin para biriminde).
      const head = store.all(
        // Takma adlar kolon adlarından ayrı (SQLite HAVING'de "net" önce kalemin net kolonunu bulur).
        `SELECT i.id, i.number, ${c("i.net_total")} AS hnet, ${c("i.vat_total")} AS hvat, ${c("i.withheld_total")} AS hwithheld, ${c("i.payable_total")} AS hpayable, ${c("i.stoppage_total")} AS hstoppage,
                COALESCE(SUM(${c("l.net")}), 0) AS lnet, COALESCE(SUM(${c("l.vat")}), 0) AS lvat, COALESCE(SUM(${c("l.withheld")}), 0) AS lwithheld, COALESCE(SUM(${c("l.payable")}), 0) AS lpayable, COUNT(l.id) AS lcount
         FROM invoices i LEFT JOIN invoice_lines l ON l.invoice_id = i.id GROUP BY i.id
         HAVING lcount = 0 OR hnet <> lnet OR hvat <> lvat OR hwithheld <> lwithheld OR hpayable <> lpayable - hstoppage LIMIT 5`,
      );
      checks.push({ code: "invoice:lines", name: "Fatura toplamı = kalemlerin toplamı", ok: head.length === 0, count: head.length, sample: head.map(row => `${row.number || row.id}: başlık ${row.hpayable / 100} (matrah ${row.hnet / 100}, KDV ${row.hvat / 100}) / kalemler ${(row.lpayable - row.hstoppage) / 100} (matrah ${row.lnet / 100}, KDV ${row.lvat / 100})`) });
      // 2. TL karşılığı: ödenecek = matrah + KDV − tevkifat − stopaj; hesap dağılımı (gl_json) matraha eşit.
      const money = store.all(`SELECT id, number, ${c("try_net")} AS net, ${c("try_vat")} AS vat, ${c("try_withheld")} AS withheld, ${c("try_stoppage")} AS stoppage, ${c("try_payable")} AS payable, gl_json AS gl FROM invoices WHERE status <> 'draft'`);
      const wrongTry = [];
      for (const row of money) {
        let gl = 0;
        try {
          gl = JSON.parse(row.gl || "[]").reduce((sum, item) => sum + Math.round(Number(item.net) || 0), 0);
        } catch {
          gl = Number.NaN;
        }
        if (row.payable !== row.net + row.vat - row.withheld - row.stoppage || gl !== row.net) wrongTry.push(`${row.number || row.id}: ödenecek ${row.payable / 100}, hesaplar ${gl / 100} / matrah ${row.net / 100}`);
      }
      checks.push({ code: "invoice:try", name: "Fatura TL karşılığı (matrah + KDV − tevkifat − stopaj)", ok: wrongTry.length === 0, count: wrongTry.length, sample: wrongTry.slice(0, 5) });
      // 3. Cari: kesilmiş faturanın cari satırı tek ve ödenecek tutar kadar; taslak/iptal faturanın cari satırı yok.
      if (has("account_entries")) {
        const party = store.all(
          `SELECT * FROM (
             SELECT i.id, i.number, i.status, i.kind, ${c("i.try_payable")} AS hpayable,
                    COALESCE((SELECT SUM(${c("e.amount")}) FROM account_entries e WHERE e.source = 'invoice' AND e.source_id = i.id AND e.kind IN ('debt', 'credit') AND e.account_id = i.account_id
                              AND e.kind = CASE WHEN i.kind IN ('sale', 'smm', 'purchase_return') THEN 'debt' ELSE 'credit' END), 0) AS posted,
                    (SELECT COUNT(*) FROM account_entries e WHERE e.source = 'invoice' AND e.source_id = i.id AND e.kind IN ('debt', 'credit')) AS postedRows,
                    (SELECT COUNT(*) FROM account_entries e WHERE e.source = 'invoice' AND e.source_id = i.id) AS anyRows
             FROM invoices i)
           WHERE (status = 'issued' AND (posted <> hpayable OR postedRows <> 1)) OR (status <> 'issued' AND anyRows > 0) LIMIT 5`,
        );
        checks.push({ code: "invoice:account", name: "Fatura ↔ cari bağı", ok: party.length === 0, count: party.length, sample: party.map(row => `${row.number || row.id} (${row.status}): fatura ${row.hpayable / 100} / cari ${row.posted / 100} (${row.postedRows} satır)`) });
        const orphans = store.all("SELECT e.id FROM account_entries e LEFT JOIN invoices i ON i.id = e.source_id WHERE e.source = 'invoice' AND i.id IS NULL LIMIT 5");
        checks.push({ code: "invoice:orphan", name: "Faturası olmayan cari satırı", ok: orphans.length === 0, count: orphans.length, sample: orphans.map(row => row.id) });
        // v2.0.17: fatura bağı ve mahsup fişi yalnız aynı carinin kesilmiş faturasına; mahsup toplamı faturayı aşmaz.
        if (has("invoice_offsets") && store.all("PRAGMA table_info(account_entries)").some(col => col.name === "invoice_id")) {
          // 2.5.2 D4a TUR 4 (BM-D4A3-1 (1) = A; d4a4-tasarim.md §2c): DEVİRLİ dosyada (devir satırı var) bağ / mahsup hedefi devir kalemi de olabilir — devir ≤K faturanın açık kalemini yeni
          // yıla `devir-<yıl>-kalem-inv:<fatura>` cari satırı olarak yazar ve K sonrası bağı ona yöneltir (BM-T2-1 = (b); tek borç sırası onu faturanın kalemi gibi okur — lib/obligation-
          // queue.mjs withDevir (3)). Kalem AYNI carinin devir satırıysa bağ geçerlidir. İki tarafı da ≤K belgeye yönelen K sonrası Mahsup Et (bağ değerleri devir kalemi ya da '') yeni yılda
          // yeniden uygulanmaz (BM-T4-1 — withDevir (4)): denetim onu saymaz. Devirsiz dosyada (devir satırı yok) sorgular ÖNCEKİYLE AYNI (eşdeğerlik testi devir-d4a4-bekleyen).
          // 2.5.8: bütün carileri 31.12'de netleşmiş dosyada devir satırı olmayabilir; devrin tabanı da devirli dosyayı gösterir.
          const devirFile = store.all("PRAGMA table_info(account_entries)").some(col => col.name === "devir_run") && Boolean(store.get("SELECT 1 AS found FROM account_entries WHERE devir_run <> '' LIMIT 1") || devirBaseOf(store.setting?.(DEVIR_YEARS_KEY, "") || ""));
          const KALEM = "'devir-[0-9][0-9][0-9][0-9]-kalem-*'";
          const KALEM_INV = "'devir-[0-9][0-9][0-9][0-9]-kalem-inv:*'";
          // Mahsubun bir tarafı devrin yazdığı biçimdeyse (devir kalemi ya da devrin boşalttığı bağ — '' + archive_refs başvurusu, apply.mjs 9b) BM-T4-1 sayılır; başvurusuz '' bozuk
          // veridir (devirsiz dosyadaki gibi kırmızı). Tutar denetimi (amount <= 0) her mahsupta.
          const archivedSide = field => `(o.${field} = ''${has("archive_refs") ? ` AND EXISTS (SELECT 1 FROM archive_refs r WHERE r.src_table = 'invoice_offsets' AND r.src_id = o.id AND r.field = '${field}')` : ""})`;
          const devirSide = field => `(o.${field} GLOB ${KALEM} OR ${archivedSide(field)})`;
          const badLinks = devirFile
            ? store.all(
                `SELECT e.id FROM account_entries e LEFT JOIN invoices i ON i.id = e.invoice_id
                   LEFT JOIN account_entries d ON d.id = e.invoice_id AND d.devir_run <> '' AND d.id GLOB ${KALEM_INV}
                 WHERE e.invoice_id <> '' AND (i.id IS NULL OR i.status <> 'issued' OR i.account_id <> e.account_id) AND (d.id IS NULL OR d.account_id <> e.account_id) LIMIT 5`,
              )
            : store.all("SELECT e.id FROM account_entries e LEFT JOIN invoices i ON i.id = e.invoice_id WHERE e.invoice_id <> '' AND (i.id IS NULL OR i.status <> 'issued' OR i.account_id <> e.account_id) LIMIT 5");
          const badOffsets = devirFile
            ? store.all(
                `SELECT o.id FROM invoice_offsets o LEFT JOIN invoices i ON i.id = o.invoice_id
                   LEFT JOIN invoices ci ON ci.id = o.counter_id AND o.counter_type = 'invoice' LEFT JOIN account_entries ce ON ce.id = o.counter_id AND o.counter_type = 'entry'
                   LEFT JOIN account_entries di ON di.id = o.invoice_id AND di.devir_run <> '' AND di.id GLOB ${KALEM_INV}
                   LEFT JOIN account_entries dc ON dc.id = o.counter_id AND o.counter_type = 'invoice' AND dc.devir_run <> '' AND dc.id GLOB ${KALEM_INV}
                 WHERE o.amount <= 0 OR (NOT (${devirSide("invoice_id")} AND ${devirSide("counter_id")})
                   AND ((i.id IS NULL AND di.id IS NULL AND NOT ${archivedSide("invoice_id")}) OR (i.id IS NOT NULL AND (i.status <> 'issued' OR i.account_id <> o.account_id)) OR (di.id IS NOT NULL AND di.account_id <> o.account_id)
                     OR (o.counter_type = 'invoice' AND ((ci.id IS NULL AND dc.id IS NULL AND NOT ${archivedSide("counter_id")}) OR (ci.id IS NOT NULL AND (ci.status <> 'issued' OR ci.account_id <> o.account_id)) OR (dc.id IS NOT NULL AND dc.account_id <> o.account_id)))
                     OR (o.counter_type = 'entry' AND ((ce.id IS NULL AND NOT ${archivedSide("counter_id")}) OR ce.account_id <> o.account_id)))) LIMIT 5`,
              )
            : store.all(
                `SELECT o.id FROM invoice_offsets o LEFT JOIN invoices i ON i.id = o.invoice_id
               LEFT JOIN invoices ci ON ci.id = o.counter_id AND o.counter_type = 'invoice' LEFT JOIN account_entries ce ON ce.id = o.counter_id AND o.counter_type = 'entry'
             WHERE i.id IS NULL OR i.status <> 'issued' OR i.account_id <> o.account_id OR (o.counter_type = 'invoice' AND (ci.id IS NULL OR ci.status <> 'issued' OR ci.account_id <> o.account_id))
                OR (o.counter_type = 'entry' AND (ce.id IS NULL OR ce.account_id <> o.account_id)) OR o.amount <= 0 LIMIT 5`,
              );
          const over = store.all(`SELECT i.number FROM invoices i WHERE i.status = 'issued' AND (SELECT COALESCE(SUM(${c("o.amount")}), 0) FROM invoice_offsets o WHERE o.invoice_id = i.id OR (o.counter_type = 'invoice' AND o.counter_id = i.id)) > ${c("i.try_payable")} LIMIT 5`);
          // 2.4.4 UX18: Kapatılacak Fatura ile bağlanan çek/senet (yalnız alış/veriliş olayının bağı; faturanın kendi evrakı değil) — cari kartındaki
          // bağın kuralı: evrakın carisinin kaydedilmiş, taksitsiz, yön uyumlu faturası; taksite sayılan evrak bağlanmaz. Silinen evrak sayılmaz.
          // 2.5.2 D4a TUR 7 (İş 2 — 'bekleyen' sınıfının kaldırılması; d4a7-tasarim.md §0 (b)): DEVİRLİ dosyada K'den sonra Kapatılacak Fatura ile bağlanan evrağın hedefi devir kalemi de
          // olabilir (fatura ≤K'de açık kaldı — bağ `devir-<yıl>-kalem-inv:<fatura>` AYNI carinin devir satırına yönelir; TUR 4'ün bağ / mahsup dalıyla aynı kural). Yön kuralı faturalınınkiyle
          // aynı: alınan evrak alacak kalemini (borç yönlü satır — satış / SMM / alıştan iade), verilen evrak borç kalemini (alacak yönlü satır — alış / satıştan iade) kapatır; taksite sayılan
          // evrak bağlanmaz. Devirsiz dosyada sorgu ÖNCEKİYLE AYNI (CHEQUE_BOND_SQL).
          const badBonds = has("cheques") && has("cheque_events")
            ? devirFile
              ? store.all(
                  `SELECT ev.id FROM cheque_events ev JOIN cheques c ON c.id = ev.cheque_id LEFT JOIN invoices i ON i.id = ev.invoice_id
                     LEFT JOIN account_entries d ON d.id = ev.invoice_id AND d.devir_run <> '' AND d.id GLOB ${KALEM_INV} AND d.account_id = c.account_id
                   WHERE ${CHEQUE_BOND_BAD} AND (d.id IS NULL OR c.plan_id <> '' OR (c.direction = 'in' AND d.kind <> 'debt') OR (c.direction = 'out' AND d.kind <> 'credit')) LIMIT 5`,
                )
              : store.all(CHEQUE_BOND_SQL)
            : [];
          const bad = [...badLinks.map(row => `bağ ${row.id}`), ...badOffsets.map(row => `mahsup ${row.id}`), ...over.map(row => `mahsup toplamı faturayı aşıyor: ${row.number}`), ...badBonds.map(row => `evrak bağı ${row.id}`)];
          checks.push({ code: "invoice:offset", name: "Fatura kapama bağı ve mahsup fişleri", ok: bad.length === 0, count: bad.length, sample: bad.slice(0, 5) });
        }
      }
      // 4. Stok: kesilmiş faturanın stoklu kalemi kendi hareketine bağlı ve miktarı aynı; taslak/iptal faturanın hareketi yok.
      if (has("stock_moves")) {
        const moves = store.all(
          `SELECT l.id, i.number, l.qty, m.qty AS moved FROM invoice_lines l JOIN invoices i ON i.id = l.invoice_id AND i.status = 'issued'
             LEFT JOIN stock_moves m ON m.id = l.move_id AND m.invoice_id = i.id
           WHERE l.move_id <> '' AND (m.id IS NULL OR ABS(m.qty - l.qty) > 0.0005) LIMIT 5`,
        );
        const stray = store.all("SELECT m.id FROM stock_moves m LEFT JOIN invoices i ON i.id = m.invoice_id WHERE m.invoice_id <> '' AND (i.id IS NULL OR i.status <> 'issued') LIMIT 5");
        checks.push({ code: "invoice:stock", name: "Fatura ↔ stok bağı", ok: moves.length + stray.length === 0, count: moves.length + stray.length, sample: [...moves.map(row => `${row.number}: kalem ${row.qty} / hareket ${row.moved ?? "yok"}`), ...stray.map(row => `${row.id}: faturası kesilmiş değil`)] });
      }
      // 5. Çek/senet ve taksit: faturayla açılan evrak/kart yalnız kesilmiş faturada yaşar.
      if (has("cheques")) {
        // 2.5.2 D4a TUR 5 (İş 3; BM-D4A4-1 (1)): DEVİRLİ dosyada faturayla kaydedilen evrağın bağı devir kalemine de yönelebilir (fatura ≤K'de açık kaldı — lib/devir/plan-reader.mjs linksAfter;
        // `devir-<yıl>-kalem-inv:<fatura>` aynı carinin devir satırı). ≤K kapanmış faturaya bağ yeni yılda '' (+ arşiv başvurusu) — denetime zaten girmez. Devirsiz dosyada sorgu ÖNCEKİYLE AYNI.
        const devirCheques = has("account_entries") && store.all("PRAGMA table_info(account_entries)").some(col => col.name === "devir_run") && Boolean(store.get("SELECT 1 AS found FROM account_entries WHERE devir_run <> '' LIMIT 1"));
        const stray = devirCheques
          ? store.all(
              `SELECT c.id FROM cheques c LEFT JOIN invoices i ON i.id = c.invoice_id
                 LEFT JOIN account_entries d ON d.id = c.invoice_id AND d.devir_run <> '' AND d.id GLOB 'devir-[0-9][0-9][0-9][0-9]-kalem-inv:*' AND d.account_id = c.account_id
               WHERE c.invoice_id <> '' AND c.deleted_at IS NULL AND (i.id IS NULL OR i.status <> 'issued') AND d.id IS NULL LIMIT 5`,
            )
          : store.all("SELECT c.id FROM cheques c LEFT JOIN invoices i ON i.id = c.invoice_id WHERE c.invoice_id <> '' AND c.deleted_at IS NULL AND (i.id IS NULL OR i.status <> 'issued') LIMIT 5");
        checks.push({ code: "invoice:cheque", name: "Fatura ↔ çek/senet bağı", ok: stray.length === 0, count: stray.length, sample: stray.map(row => row.id) });
      }
      if (hasColumn("plans", "invoice_id")) {
        const stray = store.all("SELECT p.id FROM plans p LEFT JOIN invoices i ON i.id = p.invoice_id WHERE p.invoice_id <> '' AND p.deleted_at IS NULL AND (i.id IS NULL OR i.status <> 'issued') LIMIT 5");
        checks.push({ code: "invoice:plan", name: "Fatura ↔ taksit kartı bağı", ok: stray.length === 0, count: stray.length, sample: stray.map(row => row.id) });
      }
      // 6. İade: bir kalemden iade edilen toplam miktar asıl miktarı aşmaz.
      const over = store.all(
        `SELECT o.id, i.number, o.qty, SUM(r.qty) AS returned FROM invoice_lines r JOIN invoices ri ON ri.id = r.invoice_id AND ri.status = 'issued'
           JOIN invoice_lines o ON o.id = r.origin_line_id JOIN invoices i ON i.id = o.invoice_id
         WHERE r.origin_line_id <> '' GROUP BY o.id HAVING SUM(r.qty) > o.qty + 0.0005 LIMIT 5`,
      );
      checks.push({ code: "invoice:returns", name: "İade miktarı ≤ faturadaki miktar", ok: over.length === 0, count: over.length, sample: over.map(row => `${row.number}: ${row.qty} satıldı / ${row.returned} iade`) });
    }
    lap("links");
    // Tarih: her para hareketinin tarihi dolu ve geçerli takvim günü; ileri tarihli hareket yok (eski sürümden kalanlar
    // taban sayılır, yenisi eklenemez); taksit vadesi kartın Kayıt Tarihi'nden önce değil.
    const today = period()?.today?.() || now.today();
    for (const table of DATED) {
      if (!hasColumn(table, "date")) continue;
      if (DATED_WHEN_USED.has(table) && !store.get(DATED_WHEN_USED.get(table))) continue;
      const bad = store.all(`SELECT id, date FROM ${table} WHERE date IS NULL OR trim(date) = '' OR date NOT GLOB '[0-9][0-9][0-9][0-9]-[01][0-9]-[0-3][0-9]' OR date(date) IS NULL OR date(date) <> date LIMIT 5`);
      checks.push({ code: `dates:format:${table}`, name: `Tarihsiz ya da geçersiz tarihli hareket (${labelOf(table)})`, ok: bad.length === 0, count: bad.length, sample: bad.map(row => `${row.id}=${row.date}`) });
      // v2.0.26 (A13): açılışta bulunan ileri tarihli satırlar (eski sürümden kalan) kimlikleriyle tabandır; kapının imzası yalnız
      // tabanda olmayan (yeni) ileri tarihli satırları sayar (gateCount). Önceden SAYI imzadaydı: gün geçip eski satır geçmişe
      // düştükçe sayı küçülüyor, imza tabanda olmuyor ve yeniden başlatmaya kadar bütün para işlemleri 409 alıyordu.
      // Gözden geçirme G4: eski satır denetim sonucundan gizlenmez (ok false, count hepsi, legacy eskiler): Mutabakat Testi, Defter
      // Mutabakatı ve Mutabakat Günlüğü'nde görünür; yalnız yeni işlemleri engellemez.
      const known = legacyFuture.get(table);
      const rows = store.all(`SELECT id FROM ${table} WHERE date > ?`, today);
      const fresh = known ? rows.filter(row => !known.has(row.id)).length : rows.length;
      // 2. gözden geçirme İ8: yalnız eski satır kaldıysa düzey uyarı (severity) ve ne yapılacağı (hint); ok yine false (G4: gizlenmez).
      const legacyOnly = rows.length > 0 && fresh === 0;
      checks.push({ code: `dates:future:${table}`, name: `İleri tarihli hareket (${labelOf(table)})`, ok: rows.length === 0, count: rows.length, gateCount: fresh, ...(rows.length > fresh ? { legacy: rows.length - fresh } : {}), ...(legacyOnly ? { severity: "warning", hint: futureHint(table, rows, today) } : {}) });
    }
    lap("dates");
    {
      const wrong = [];
      let legacy = 0;
      // Tek kaynağın grupları zaten hesaplandı (Ana Defter'in beklenenleri): tanınmayan yol yoksa satırlar ayrıca okunmaz.
      const unknown = groups ? groups.some(group => group.way === "unknown") : true;
      for (const item of unknown ? bank().unknownWays() : []) {
        if (legacyMethod.has(item.key)) legacy += 1;
        else wrong.push(item.sample);
      }
      // Gözden geçirme G4: eski sürümden kalan satırlar sonuçta görünür (legacy); kapı yalnız yenilere bakar (gateCount).
      const count = wrong.length + legacy;
      checks.push({ code: "money:method", name: "Tanınmayan ödeme yolu (nakit, havale/EFT, POS/kredi kartı dışında)", ok: count === 0, count, gateCount: wrong.length, ...(legacy ? { legacy } : {}), ...(legacy && !wrong.length ? { severity: "warning" } : {}), sample: wrong.slice(0, 5) });
      lap("bank");
    }
    if (hasColumn("plan_items", "due_date") && hasColumn("plans", "registered_on")) {
      const early = store.all("SELECT i.id, i.due_date AS due, p.registered_on AS start, p.name FROM plan_items i JOIN plans p ON p.id = i.plan_id AND p.deleted_at IS NULL WHERE p.registered_on <> '' AND i.due_date < p.registered_on LIMIT 5");
      const count = early.length ? store.get("SELECT COUNT(*) AS n FROM plan_items i JOIN plans p ON p.id = i.plan_id AND p.deleted_at IS NULL WHERE p.registered_on <> '' AND i.due_date < p.registered_on").n : 0;
      checks.push({ code: "dates:due-before-start", name: "Kayıt Tarihi'nden önceki taksit vadesi", ok: count === 0, count, sample: early.map(row => `${row.name}: vade ${row.due} < kayıt ${row.start}`) });
      lap("dates");
    }
    // 2.5.0 Ç5-K (S20 = A; lib/cash-opening.mjs): Kasa açılışından önce tarihli nakit hareketi — geri yüklenen yedek, eski sürüm verisi ya da Silinenler'den aynen
    // gelen satır (yeni hareket COMMIT'te 409 cash-before-opening). Düzey UYARI, YALNIZ tam taramada (açılış, Mutabakat Testi, arka plan taraması, Defter Mutabakatı;
    // COMMIT kapısında yok — geri yükleme ve tarihi değişmeyen düzeltme engellenmez). Açılış ya da böyle satır yoksa denetim listede yok (liste 2.4.9 ile aynı).
    // 2.5.0 Ç5-K tur 2 (dar kontrol ORTA-1; BAŞ MİMAR 10.11 — S20 = A "Mutabakat Testi uyarı verir"): bu denetim SAPMA DEĞİL UYARIDIR — notice: true. Sonuçta
    // görünür (ok false, failures içinde; gizlenmez), ama sapma sayılmaz: Yönetim › Sistem'de sarı + hint ("N denetim tamam" bozulmaz), Defter Mutabakatı'nda durum
    // "Uyarı" (Sonuç bu satır yüzünden "Fark Var" olmaz), kapının tabanına / alanına girmez (integrity-scope familyOf → null), tarama "yeni sapma" kaydı ve zili
    // üretmez (settleScan), açılış "sapma var" günlüğü yazmaz (start). Birleşik tur 6 (DK-D2T3 ORTA-1): sayının Silinenler geri yüklemeleriyle açıklanamayan ARTIŞI
    // (kapının görmediği yazım — yeni satırı S12 reddettiği için elle / dış araçla) taramada günlük + zil olur (noticeGrowth); uyarı yine uyarıdır.
    if (!touched && has("cash_entries")) {
      const early = cashBeforeOpening(store, money());
      if (early?.rows.length) {
        // Birleşik tur 7 (DK-B6 ORTA-1): uyarının KİMLİK kümesi (noticeGrowth) — sonuca sayılmayan alan olarak (JSON'a / API'ye girmez).
        noticeKeys.set("cash:before-opening", new Map(early.rows.map(item => [item.key, item.sample])));
        const opening = early.opening.split("-").reverse().join(".");
        checks.push({ code: "cash:before-opening", name: "Kasa Açılışından Önce Tarihli Hareket", ok: false, count: early.rows.length, severity: "warning", notice: true, opening: early.opening, hint: `Bu nakit hareketleri Kasa açılışından (${opening}) önce tarihli (geri yüklenen yedek, eski sürüm verisi ya da Silinenler'den geri gelen kayıt). Tarihi değişmeden düzeltilebilir; açılıştan önceye yeni hareket girilemez. Hareketler açılışın içinde değilse yönetici Kasa → Açılış Bakiyesi'nin tarihini öne alır; uyarı kalkar.`, sample: early.rows.slice(0, 5).map(item => item.sample), items: early.rows.slice(0, 100).map(({ source, id, date }) => ({ source, id, date })) });
      }
      lap("cash-opening");
    }
    // 2.5.5: devrin borç sırası geçmişi bozuk olan cari (lib/devir/history.mjs) — listelerde geçmişsiz dosyanın yolundan okunur; sessiz kalmasın diye burada adıyla yazılır.
    if (!touched) {
      const names = unreadableHistories(store);
      if (names.length) checks.push({ code: "devir:history", name: "Devir Geçmişi Okunamayan Cari", ok: false, count: names.length, severity: "warning", sample: names.slice(0, 5), hint: "Bu carilerin geçen yıldan gelen ödeme sırası okunamadı; Gecikmiş ve Açık Faturalar listelerde farklı görünebilir, bakiye doğrudur. Yönetim › Yıl Sonu Devri'nden Devri Yenile'yi çalıştırın; sürerse destek ekibine yazın." });
    }
    // v2.1.0 (§3.11): banka çekirdeğinin denetimleri. Olay bazlılar (bank:event, money:report) COMMIT'te yalnız dokunulan olaylara
    // (scoped: kapı tabanı değil, "eski olmayan her sapma engeller" kuralı); tam taramada (açılış, Mutabakat Testi, 15 dakikalık tarama)
    // bütün veriye uygulanır. money:event yalnız tam taramada (COMMIT'teki karşılığı store'daki K6 denetimi).
    if (bank().ready()) {
      const scoped = Boolean(touched);
      const scope = scoped ? { events: touched } : {};
      const broken = scoped && !touched.size ? [] : bank().brokenEvents(scope);
      const label = ref => store.get("SELECT code || ' · ' || name AS label FROM bank_accounts WHERE id = ?", ref)?.label || store.get("SELECT code || ' · ' || name AS label FROM pos_terminals WHERE id = ?", ref)?.label || ref;
      const eventItems = byEntity("bank:event", "İşlem Başlığı (kopya = satır)", broken, { legacy: legacyEvents, label });
      bankItems.push(...(eventItems.length ? eventItems.map(item => (scoped ? { ...item, scoped: true } : item)) : [{ code: "bank:event", name: "İşlem Başlığı (kopya = satır)", ok: true, count: 0 }]));
      // Aşama 3 (§3.11): açılış kuralı (hesap bazında) ve Banka Fişi dengesi (olay bazında; varlık kodu hesabın). Taban kuralı olağan
      // (imza): eski bir sapma yalnız kendi hesabının kodunu kilitler.
      const openingItems = byEntity("bank:opening", "Açılış Kuralı", bank().openingProblems(), { label });
      bankItems.push(...(openingItems.length ? openingItems : [{ code: "bank:opening", name: "Açılış Kuralı", ok: true, count: 0 }]));
      const voucherItems = byEntity("bank:voucher", "Banka Fişi Dengesi", bank().voucherProblems(), { label });
      bankItems.push(...(voucherItems.length ? voucherItems : [{ code: "bank:voucher", name: "Banka Fişi Dengesi", ok: true, count: 0 }]));
      // Aşama 9 (§3.11): bankalar arası transfer ve Kasa ↔ Banka ikizi (hesap bazında; gönderen hesap / banka bacağının hesabı).
      const transferItems = byEntity("bank:transfer", "Transfer ve Kasa ile Banka İkizi", bank().transferProblems(), { label });
      bankItems.push(...(transferItems.length ? transferItems : [{ code: "bank:transfer", name: "Transfer ve Kasa ile Banka İkizi", ok: true, count: 0 }]));
      // GG2: Devir Kapanışı sırası (şirket bazında sınır; daha erken tarihli ikinci kapanış aynı eski bakiyeyi iki kez kapatır).
      const carry = bank().carryProblems();
      bankItems.push({ code: "bank:carry", name: "Devir Kapanışı Sırası", ok: carry.length === 0, count: carry.length, sample: carry.slice(0, 5).map(item => item.sample) });
      // GG2: hesaba bağlı modül satırının yolu hesabın türüne uyar (havale → 102, kart → 309); bağlı satır nakit/POS olamaz.
      const refItems = byEntity("bank:ref", "Hesap Bağı ve Yol", bank().refProblems(), { label });
      bankItems.push(...(refItems.length ? refItems : [{ code: "bank:ref", name: "Hesap Bağı ve Yol", ok: true, count: 0 }]));
      // 2.2.0 (§3.11 pos:terminal, pos:source, pos:refund, pos:schedule, bank:party): POS denetimleri — tam taramada ve POS'a dokunan işlemde
      // (dokunulan olaylardan birinin POS bağı var: satış/iade, gün fişi, İptal İadesi).
      const posService = pos?.();
      if (posService?.checkItems && (!scoped || (touched.size && store.get("SELECT 1 AS found FROM json_each(?) j JOIN fin_events e ON e.id = j.value WHERE e.pos_id <> '' LIMIT 1", JSON.stringify([...touched]))))) bankItems.push(...posService.checkItems({ events: scoped ? touched : null }));
      // Bankaya Tahsile Ver (plan §3.14): 101.02 = tahsildeki çek, 101.01 = portföydeki çek − tahsildeki; 2.2.0 İz 4.2 (plan §3.11a "101.02 +
      // 121.02 toplamı etkin tahsil kayıtlarıyla"): senette aynı kural 121.02 / 121.01 — her alt hesap AYRI karşılaştırılır (bir senedin kaydı
      // 101'e yazılsa toplam tutar, alt hesap tutmaz); tahsil kayıtları başlıklarıyla tutarlı.
      if (chequeSubs && has("cheque_collections")) {
        const problems = collectionProblems(store);
        const wanted = documentWanted(store).subs;
        const sample = problems.slice(0, 5).map(item => item.sample);
        let atBank = 0;
        let deposited = 0;
        let subsOk = true;
        for (const sub of Object.keys(DOCUMENT_SUB_NAMES)) {
          const got = chequeSubs.get(sub) || 0;
          const want = wanted.get(sub) || 0;
          if (got !== want) {
            subsOk = false;
            sample.unshift(`${sub}: defter ${got / 100} / ${BANK_SUBS.has(sub) ? "tahsildeki" : "portföydeki"} evrak ${want / 100}`);
          }
          if (BANK_SUBS.has(sub)) {
            atBank += got;
            deposited += want;
          }
        }
        const okay = !problems.length && subsOk;
        bankItems.push({ code: "cheque:collections", name: "Tahsildeki Çek ve Senetler (101.02 + 121.02 = bankaya tahsile verilen evrak)", ok: okay, count: problems.length, difference: roundMoney((atBank - deposited) / 100), ledger: roundMoney(atBank / 100), subledger: roundMoney(deposited / 100), sample: sample.slice(0, 5) });
      }
      const report = scoped && !touched.size ? [] : bank().reportMismatches(scope);
      bankItems.push({ code: "money:report", name: "Rapor = Özet (satır toplamı = özet, yol ve hesap bazında)", ok: report.length === 0, count: report.length, ...(scoped ? { scoped: true, gateCount: report.length } : {}), sample: report.slice(0, 5).map(item => `${item.key}: satırlar ${item.rows / 100} / özet ${item.summary / 100}`) });
      if (!scoped) {
        // Yargıç Y1 (2.1.0): Devir Kapanışı ve eski bakiye aktarımı fişleri havuzlarıyla tutarlı (yazımdaki karşılığı bank.post'ta 409
        // bank-reclass-active; burada store dışı yazım ve eski veri).
        const pool = bank().poolProblems();
        bankItems.push({ code: "bank:pool", name: "Devir Kapanışı ve Eski Bakiye Aktarımı (fiş = eski hareketler)", ok: pool.length === 0, count: pool.length, sample: pool.slice(0, 5).map(item => item.sample) });
        const eventless = bank().eventless();
        const fresh = eventless.filter(item => !legacyEventless.has(item.key));
        const old = eventless.length - fresh.length;
        bankItems.push({ code: "money:event", name: "İşlem Başlığı Olmayan Para Satırı (v20'den sonra)", ok: eventless.length === 0, count: eventless.length, gateCount: fresh.length, ...(old ? { legacy: old } : {}), ...(old && !fresh.length ? { severity: "warning", hint: "Eski sürümle girilmiş hareketler (Hesabı Belirsiz Yeni Hareketler). Banka modülünde hesaba atanabilir." } : {}), sample: eventless.slice(0, 5).map(item => item.key) });
      }
      // Görünürlük: banka kullanılmayan kurulumda Mutabakat Testi'nin denetim listesi ve sayısı 2.0.26 ile aynı kalır; banka denetimleri
      // hesap / POS / Banka Fişi tanımlanınca ya da sapma bulununca görünür.
      const visible = includeHidden || bank().inUse();
      for (const item of bankItems) if (visible || !item.ok) checks.push(item);
      lap("bank");
    }
    const failures = checks.filter(item => !item.ok);
    const total = performance.now() - started;
    lastRun = { scoped: Boolean(touched), ms: total, sections: timings, drift };
    return withNoticeKeys({ ok: failures.length === 0, checks, failures, durationMs: Math.round(total) }, noticeKeys);
  }
  let lastRun = null;
  let lastGate = null;
  // Süzgecin kararları (sayı): temiz | bulgu | tam denetim nedeni (ölçüm ve testler için).
  const gateTally = {};

  // Açılıştaki ileri tarihli satırların kimlikleri (tablo → Set); start() ölçer (A13).
  let legacyFuture = new Map();
  const measureLegacyFuture = () => {
    const today = period()?.today?.() || now.today();
    const out = new Map();
    for (const table of DATED) if (hasColumn(table, "date")) out.set(table, new Set(store.all(`SELECT id FROM ${table} WHERE date > ?`, today).map(row => row.id)));
    return out;
  };
  // Açılıştaki tanınmayan yollu eski satırlar ("tablo:id"); start() ölçer (B7).
  let legacyMethod = new Set();
  const measureLegacyMethod = () => new Set(bank().unknownWays().map(item => item.key));
  // v2.1.0: açılıştaki bozuk işlem başlıkları (eski sürümün yazdığı, onarımın düzeltemediği — kilitli dönem) ve olaysız para satırları.
  // A13 kuralı: kapı yalnız bunların dışındaki (yeni) sapmalara bakar.
  let legacyEvents = new Set();
  let legacyEventless = new Set();
  const measureLegacyBank = () => {
    if (!bank().ready()) return;
    legacyEvents = new Set(bank().brokenEvents().map(item => item.key));
    legacyEventless = new Set(bank().eventless().map(item => item.key));
  };
  // Gözden geçirme B9 (Aşama 2): taban sapması "kuruş" ya da "tarih biçimi" olan tablolarda bozuk eski satırların KİMLİKLERİ (tablo → Set). Bu
  // satırlardan birine dokunmayan yazım o tablonun tabanını değiştiremez: süzgeç kararı verir (önceden tek bir eski kuruşlu Kasa satırı her
  // Kasa yazımını tam kapıya gönderiyordu; 100.000 satırda ~7 sn). Taban değişince (açılış, tam kapı yolundan geçen işlem) yeniden ölçülür.
  let legacyRows = new Map();
  // Evrak bazında sapan çek/senetler (chequeDriftOf; açılışta ve tam kapı yolundan geçen her işlemde yenilenir).
  let legacyCheques = new Set();
  // Süzgecin bir şey bulup tam kapının yine de kabul ettiği alanlar (yalnız tam kapının bildiği, toplamda tutan bir durum): yeniden açılışa
  // kadar bu alanlara dokunan yazımda karar tam kapının (gözden geçirme B6; genel güvenlik ağı).
  let distrust = new Set();
  const measureLegacyRows = signatures => {
    const out = new Map();
    const add = (table, ids) => {
      if (!out.has(table)) out.set(table, new Set());
      for (const row of ids) out.get(table).add(String(row.id));
    };
    for (const code of new Set([...signatures].map(item => item.slice(0, item.indexOf("|"))))) {
      if (code.startsWith("cents:")) {
        const table = code.slice(6);
        for (const [name, column, where] of AMOUNT_COLUMNS) if (name === table && hasColumn(table, column)) add(table, store.all(`SELECT id FROM ${table} WHERE (ABS(${column} * 100 - ROUND(${column} * 100)) > 0.0001 OR ${column} < 0)${where ? ` AND ${where}` : ""}`));
      } else if (code.startsWith("dates:format:")) {
        const table = code.slice(13);
        if (hasColumn(table, "date")) add(table, store.all(`SELECT id FROM ${table} WHERE date IS NULL OR trim(date) = '' OR date NOT GLOB '[0-9][0-9][0-9][0-9]-[01][0-9]-[0-3][0-9]' OR date(date) IS NULL OR date(date) <> date`));
      }
    }
    return out;
  };
  // Dokunulan varlıklar yolu (v2.1.0, §3.11 kararı; lib/integrity-scope.mjs): COMMIT'te önce bu süzgeç; temizse tam kapı çalışmaz.
  let scopedGate = null;
  const gateOf = () =>
    (scopedGate ??= createScopedGate({
      store, ledger, accounts, plans, stock, money, period, now, has, hasColumn,
      amountColumns: AMOUNT_COLUMNS, dated: DATED, datedWhenUsed: DATED_WHEN_USED, partyRows,
      legacy: { future: () => legacyFuture, method: () => legacyMethod, events: () => legacyEvents, rows: () => legacyRows, cheques: () => legacyCheques },
      bankChecks: bank,
    }));
  // Store dışı yazımı görmek için: kayıtlı yazımların sayısı ↔ total_changes(), data_version (start/after/rolledBack'te eşitlenir).
  let counters = null;
  const syncCounters = () => {
    try {
      counters = store.changeCounters ? store.changeCounters() : null;
    } catch {
      counters = null;
    }
  };
  // Taban sapması olan denetimlerin alanları: işlem bu alanlara dokunursa karar tam kapınındır.
  let baselineFamilies = new Set();
  const familiesOf = signatures => new Set([...signatures].map(signature => familyOf(signature.slice(0, signature.indexOf("|")))).filter(Boolean));
  // Sapmanın kimliği: hangi denetim, ne kadar/kaç satır. Aynı sapma sürüyorsa işlem engellenmez; yenisi ya da büyüyeni engellenir.
  // gateCount (G4): eski sürümden kalan satırları taşıyan denetimlerde kapının saydığı (yeni) satırlar; sonuçta count hepsidir.
  const signature = item => `${item.code}|${roundMoney(item.difference || 0)}|${item.gateCount ?? item.count ?? 0}`;
  // Sapma kümesi (taban, açılış günlüğü, taramanın "yeni sapma"sı, zil): uyarı (notice; Ç5-K tur 2) ve 2.5.0 Ç5-A tur 1d'den "Kural Değişikliği Farkı" (ledger:rule-diff)
  // DIŞINDA. Kural farkı UYARIDIR, sapma değil (C3 §8; BAŞ MİMAR KARARI 12.11): kural sürümle değişir; kilitli veride açılışın bekleyen dondurması bitince (taban dondurmadan
  // ÖNCE alınır) ilk tarama onu "kapının görmediği yeni sapma" sayıyordu. Denetim satırı (Mutabakat Testi, Defter Mutabakatı, Kural Değişikliği Farkı raporu) aynen kalır;
  // kilitli dönemin kapı dışı değişikliği kendi denetimleriyle (period-lock, ledger:snapshot) sapma olarak bulunur. docs/erp/C5-ACILIS-TASARIM.md §14.
  const driftsOf = failures => failures.filter(item => !item.notice && item.code !== "ledger:rule-diff");
  let baseline = new Set();
  // Şüpheli Alacak Kayıtları'nda taban sayı değil kayıtların kendisidir: bozuk satırlardan birini silmek sayıyı azaltır, yeni sapma sayılmaz.
  let baselineRecords = new Set();
  const recordKeysOf = failures => new Set(failures.find(item => item.code === "doubtful:records")?.keys || []);
  const shrinks = item => item.code === "doubtful:records" && Boolean(item.keys?.length) && item.keys.every(key => baselineRecords.has(key));
  let pending = null;
  let pendingDecision = null;
  // 2.5.0 Ç2 tur 3: günlük ayrıntısı hiçbir zaman kesilmiş JSON olmaz (lib/log-detail.mjs). Liste sınırı YOK (Infinity): ≤ 20.000 karakterde çıktı JSON.stringify ile bayt bayt
  // aynı (eski kayıtlarla "taban değişti mi" karşılaştırması aynı kalır); aşan ayrıntı (ör. eski sürümden uzun bozuk tarih) kesilmek yerine listeleri kısaltılmış geçerli JSON.
  const detailOf = failures => boundedDetail(failures, { maxList: Infinity, maxChars: 20_000 });
  const write = (action, tables, failures) => {
    // BS-7: yeni şemalı (yalnız görüntülenen) şirkette günlük de yazılmaz (açılış tabanı, Mutabakat Testi).
    if (!canWrite()) return;
    try {
      store.run(
        "INSERT INTO integrity_log (id, at, action, tables, summary, detail_json) VALUES (?, ?, ?, ?, ?, ?)",
        newId(), now().toISOString(), action, [...tables].join(","), failures.map(item => item.name).join("; ").slice(0, 500), detailOf(failures),
      );
    } catch {
      // Günlük yazılamasa da (eski şema) işlem kararı değişmez.
    }
  };

  const lockDigest = lock => lockDigestOf(store, lock);
  let lockState = { lock: "", digest: "" };
  let pendingLock = null;
  let stop = null;
  // Kapıyı kurar (yeniden çağrılırsa öncekini söküp taban durumu yeniden ölçer).
  function start() {
    stop?.();
    legacyFuture = measureLegacyFuture();
    legacyMethod = measureLegacyMethod();
    measureLegacyBank();
    const result = run();
    // 2.5.0 Ç5-K tur 2: uyarı (notice) sapma değildir — taban, açılış günlüğü ve sunucu günlüğü yalnız sapmaları taşır (Ç5-A tur 1d: kural farkı da — driftsOf).
    const drifts = driftsOf(result.failures);
    baseline = new Set(drifts.map(signature));
    baselineRecords = recordKeysOf(drifts);
    baselineFamilies = familiesOf(baseline);
    legacyRows = measureLegacyRows(baseline);
    legacyCheques = new Set(drift);
    distrust = new Set();
    known = new Set(baseline);
    // Birleşik tur 6 (DK-D2T3 ORTA-1): uyarının açılıştaki sayısı (ilk görünüş sessiz; yeniden başlatmada önceki artış yeniden bildirilmez).
    noticeMark = { counts: noticeCounts(result), keys: noticeKeySets(result), restored: cashRestoreMark(store) };
    const lock = period()?.lockedUntil?.() || "";
    lockState = { lock, digest: lockDigest(lock) };
    syncCounters();
    if (drifts.length) {
      log?.warn?.(`Mutabakat: güncelleme öncesinden kalan ${drifts.length} sapma var (${drifts.map(item => item.name).join("; ")}). Yeni işlemler bu sapmayı büyütemez.`);
      const last = has("integrity_log") ? store.get("SELECT detail_json AS detail FROM integrity_log WHERE action = 'baseline' ORDER BY at DESC LIMIT 1") : null;
      if (last?.detail !== detailOf(drifts)) write("baseline", [], drifts);
    }
    const remove = store.addCommitGuard({
      check({ tables, events: touched, scope: capture }) {
        const gateStarted = performance.now();
        const currentLock = period()?.lockedUntil?.() || "";
        // 1) Dokunulan varlıklar süzgeci. Temizse (sapma yok, taban alanına/kilide dokunulmuyor, store dışı yazım yok) tam kapı çalışmaz.
        let decision;
        try {
          const current = store.changeCounters ? store.changeCounters() : null;
          let full = "";
          if (!current || !counters) full = "sayaç yok";
          else if (current.version !== counters.version) full = "başka bağlantı yazdı";
          else if (current.total - counters.total !== current.tracked - counters.tracked) full = "store dışı yazım";
          else if (currentLock !== lockState.lock) full = "kilit değişti";
          if (full) decision = { full, findings: [], sections: {}, ms: 0 };
          else {
            const engine = gateOf();
            decision = engine.evaluate(engine.derive(capture), { lock: currentLock, baselineFamilies: distrust.size ? new Set([...baselineFamilies, ...distrust]) : baselineFamilies });
          }
        } catch (error) {
          if (verify) throw error;
          log?.warn?.(`Mutabakat: dokunulan varlıklar süzgeci çalışmadı (${error.message}); tam denetim.`);
          decision = { full: `süzgeç hatası: ${error.message}`, findings: [], sections: {}, ms: 0 };
        }
        const clean = !decision.full && !decision.findings.length;
        const tally = clean ? "temiz" : decision.full ? decision.full.replace(/ \(.*$/, "").replace(/:.*$/, "") : "bulgu";
        gateTally[tally] = (gateTally[tally] || 0) + 1;
        if (clean && !verify) {
          pending = null;
          pendingLock = null;
          lastGate = { path: "scoped", ms: performance.now() - gateStarted, runMs: 0, lockMs: 0, sections: { scoped: decision.ms, ...Object.fromEntries(Object.entries(decision.sections || {}).map(([key, value]) => [`s.${key}`, value])) }, events: touched?.size || 0, tables: [...tables], rejected: false, scope: decision.scope };
          return;
        }
        // 2) Tam kapı (2.0.26 kuralı): karar bunun.
        const result = run({ events: touched || new Set() });
        const runMs = performance.now() - gateStarted;
        // Olay bazlı (scoped) denetim tabana bakmaz: dokunulan olayda eski olmayan her sapma engeller.
        const fresh = result.failures.filter(item => (item.scoped ? (item.gateCount ?? item.count ?? 0) > 0 : !baseline.has(signature(item)) && !shrinks(item)));
        // Kapanmış dönem: kilit aynıyken kilit altındaki satırlar değişmiş olamaz.
        const lock = period()?.lockedUntil?.() || "";
        const lockStarted = performance.now();
        const digest = lock ? lockDigest(lock) : "";
        const lockMs = performance.now() - lockStarted;
        if (lock && lock === lockState.lock && lockState.digest !== null && digest !== lockState.digest) fresh.push({ code: "period-lock", name: `Kapanmış dönem (${lock} ve öncesi) değişemez`, ok: false, count: 1 });
        // 2.5.0 Ç3: kilit yeni kondu, izi (dondurmanın anlık görüntüsünden) henüz gelmedi — kilitli döneme dokunan yazım reddedilir (karşılaştıracak iz yok); başka nedenle tam
        // kapıya düşen işlemin ölçtüğü iz benimsenir (aşağıda pendingLock).
        if (lock && lock === lockState.lock && lockState.digest === null && String(decision.full || "").startsWith("kilit (")) fresh.push({ code: "period-lock", name: `Kapanmış dönem (${lock} ve öncesi) değişemez (dönem kilidi yeni kondu)`, ok: false, count: 1 });
        pendingLock = { lock, digest };
        lastGate = { path: "full", reason: decision.full || (decision.findings.length ? `bulgu: ${[...new Set(decision.findings.map(item => item.code))].join(", ")}` : "doğrulama"), ms: performance.now() - gateStarted, runMs, lockMs, sections: { ...(lastRun?.sections || {}), lock: lockMs, scoped: decision.ms || 0 }, events: touched?.size || 0, tables: [...tables], rejected: fresh.length > 0, scope: decision.scope };
        // Testler (gateVerify): süzgeç temiz dediyse tam kapı da kabul etmeli (yoksa süzgeç eksik: eşdeğerlik ihlali).
        if (verify && clean && fresh.length) {
          pending = null;
          throw new GateEquivalenceError(fresh, decision);
        }
        if (fresh.length) {
          pending = null;
          throw new IntegrityError(fresh.map(item => ({ ...item, tables: [...tables] })));
        }
        pending = result;
        pendingDecision = decision;
      },
      after() {
        if (pending) {
          legacyCheques = new Set(drift);
          // Süzgeç bulgu verdi, tam kapı kabul etti: o alanlara güven kalmadı (yeniden açılışa kadar).
          for (const finding of pendingDecision?.findings || []) {
            const family = familyOf(finding.code);
            if (family) distrust.add(family);
          }
          baseline = new Set(pending.failures.map(signature));
          baselineRecords = recordKeysOf(pending.failures);
          baselineFamilies = familiesOf(baseline);
          // Yalnız kuruş / tarih biçimi sapması olan tablolar okunur (yoksa sorgu yok).
          legacyRows = measureLegacyRows(baseline);
        }
        if (pendingLock) lockState = pendingLock;
        pending = null;
        pendingDecision = null;
        pendingLock = null;
        syncCounters();
      },
      rolledBack({ tables, error }) {
        pending = null;
        pendingDecision = null;
        syncCounters();
        if (error instanceof IntegrityError) {
          write("rolled-back", tables, error.failures);
          log?.warn?.(`Mutabakat: işlem geri alındı (${error.failures.map(item => item.name).join("; ")}).`);
        }
      },
    });
    stop = remove;
    return { remove, baseline: result };
  }

  // ---------- Tam tarama (v2.1.0, §3.11 "Kapı ölçeği" 1) ----------
  // Açılışta (start), Mutabakat Testi'nde ve 15 dakikada bir arka planda SALT OKUMA olarak koşar. Kapının görmediği değişikliği (eski
  // sürüm, elle düzenleme, üretim kipinde K6'nın yalnız günlüğe yazdığı ham yazım) yakalar. Bulduğu yeni sapma geri alınamaz: integrity_log
  // ("scan") + zil olayı (integrity.alert, yöneticiler) + sunucu günlüğü; aynı sapma bir sonraki taramada yinelenmez. known: açılışta ve
  // önceki taramalarda görülen sapma imzaları (COMMIT tabanından bağımsız; olay bazlı denetimlerin taban olmaması tarama sonucunu değiştirmez).
  let known = new Set();
  let lastScan = null;
  // ---------- Uyarının sayısı (2.5.0 birleşik tur 6; DK-D2T3 ORTA-1 — BAŞ MİMAR 11.11, kullanıcı onaylı) → kimlik kümesi (birleşik tur 7) ----------
  // Uyarı (notice; bugün yalnız "Kasa Açılışından Önce Tarihli Hareket") sapma değildir, ama tarama kapının GÖRMEDİĞİ yazımı yakalamak içindir: açılıştan sonraki bir
  // nakit hareketinin tarihi dışarıdan (elle / dış araçla) açılış öncesine alınınca uyarı 2 → 3 olur, Kasa'da o tutar iki kez sayılır. Kural: tarama uyarının önceki
  // sayısını tutar (açılışta ölçülür — ilk görünüş sessiz; program yeniden açılınca önceki artış yeniden bildirilmez); kapının bu arada kabul ettiği Silinenler geri
  // yüklemelerinin kattığı satırlar (lib/cash-opening.mjs cashRestoreMark) açıklanmış sayılır; açıklanamayan ARTIŞ günlüğe ("scan") ve zile yazılır; azalma sessiz.
  // Sunum (sarı uyarı, Defter Mutabakatı'nda "Tutarlı", ilk yazımın süzgeçli yolu) değişmez: uyarı tabana / kapı alanına girmez.
  // Birleşik tur 7 (DK-B6 ORTA-1; BAŞ MİMAR 12.11 12:52 — docs/devir/D2-ALTYAPI-TASARIM.md §16): SAYI yerine KİMLİK kümesi. Sayıyla iki tarama arasında sil + geri yükle +
  // dış yazım (2 → 1 → 2 → 3) açıklanmış sayılıyordu (geri yükleme hak ekliyor, silme düşürmüyordu) ve sil + dış yazım (sayı aynı) görünmüyordu. Artık alarm = önceki
  // kümede olmayan ve işaretten SONRA açıklanmamış (Silinenler geri yüklemesi; kapının kabul ettiği kimlik değişimi — önceki kimliği önceki kümedeyse ya da kendisi
  // açıklanmışsa) her yeni kimlik; iletide açıklanamayan kimlik sayısı (DÜŞÜK-1).
  let noticeMark = null; // { counts: Map(kod → sayı), keys: Map(kod → Set(kimlik)), restored }
  const noticeCounts = result => new Map((result?.failures || []).filter(item => item.notice).map(item => [item.code, Number(item.count) || 0]));
  const noticeKeySets = result => new Map([...(result?.noticeKeys || [])].map(([code, keys]) => [code, new Set(keys.keys())]));
  const NO_KEYS = new Set();
  const NOTICE_GROWTH = {
    "cash:before-opening": (previous, count, unexplained) =>
      count > previous
        ? `Kasa açılışından önce tarihli hareket uyarısı arttı (${previous} → ${count} hareket; kapının görmediği yazım: ${unexplained} hareket)`
        : `Kasa açılışından önce tarihli hareket uyarısına yeni hareket girdi (${previous} → ${count} hareket; kapının görmediği yazım: ${unexplained} hareket)`,
  };
  // restoredAt: taramanın anlık görüntüsünden önce okunan açıklama sıra numarası. İş parçacığı taraması sürerken bir açıklama kaydı (geri yükleme / kimlik değişimi)
  // kesinleştiyse (sıra değişti) bu tarama uyarıyı karşılaştırmaz (anlık görüntünün onu içerip içermediği bilinmez — yanlış alarm olurdu); işaret değişmez, sonraki tarama
  // karşılaştırır (o kayıt işaretten sonradır → açıklanmış).
  function noticeGrowth(result, restoredAt) {
    const counts = noticeCounts(result);
    const keys = noticeKeySets(result);
    if (!noticeMark) {
      noticeMark = { counts, keys, restored: restoredAt };
      return [];
    }
    if (restoredAt !== cashRestoreMark(store)) return [];
    const explained = cashExplained(store);
    const since = noticeMark.restored;
    const out = [];
    for (const item of result.failures.filter(entry => entry.notice)) {
      const previous = noticeMark.counts.get(item.code) ?? 0;
      const count = Number(item.count) || 0;
      const now = keys.get(item.code);
      let unexplained = count - previous; // kimliksiz uyarı (bugün yok): sayıyla
      let sample = item.sample || [];
      if (now) {
        const prior = noticeMark.keys.get(item.code) || NO_KEYS;
        const own = item.code === "cash:before-opening";
        // İşaretten sonraki açıklama: geri yükleme (from '') ya da yerine geçtiği kimlik önceki kümede / kendisi açıklanmış kimlik değişimi.
        const cleared = (key, depth = 0) => {
          const entry = own ? explained.get(key) : null;
          if (!entry || entry.seq <= since || depth > 16) return false;
          return !entry.from || prior.has(entry.from) || cleared(entry.from, depth + 1);
        };
        const fresh = [...now].filter(key => !prior.has(key) && !cleared(key));
        unexplained = fresh.length;
        const samples = result.noticeKeys.get(item.code);
        sample = fresh.slice(0, 5).map(key => samples.get(key) || key);
      }
      if (unexplained > 0) {
        const name = NOTICE_GROWTH[item.code]?.(previous, count, unexplained) || `${item.name}: uyarıya kapının görmediği yazımla ${unexplained} kayıt girdi (${previous} → ${count})`;
        out.push({ code: item.code, name, ok: false, notice: true, severity: "warning", count, previous, unexplained, sample });
      }
    }
    noticeMark = { counts, keys, restored: restoredAt };
    return out;
  }
  // Tarama sonucunun işlenmesi (iki yol ortak): kilit izi, yeni sapmanın günlüğü ve zili.
  function settleScan(result, lock, digest, via, restoredAt = cashRestoreMark(store)) {
    // Kilit izi (gözden geçirme D8; plan §3.11/4 "sha256 tam taramaya kalır"): süzgeç kilit izini yalnız kilide giren bir dokunuşta, tam kapı
    // yalnız kendi yolunda hesaplar; kapının görmediği (store dışı, eski sürüm, elle) kilitli dönem değişikliği taramada görünür. Taban
    // değişmez: 2.0.26'daki gibi sonraki tam kapı yolu "Kapanmış dönem" 409'u verir (yeniden başlatmaya ya da kilit değişimine kadar).
    // 2.5.0 Ç3: kilidin izi bekliyorsa (yeni kilit) taramanın anlık görüntüsündeki iz benimsenir.
    if (lock && lock === lockState.lock && lockState.digest === null && digest) lockState = { lock, digest };
    if (lock && lock === lockState.lock && lockState.digest && digest !== lockState.digest) {
      const item = { code: "period-lock", name: `Kapanmış dönem (${lock} ve öncesi) kapının görmediği bir yolla değişti`, ok: false, count: 1 };
      result.checks.push(item);
      result.failures.push(item);
      result.ok = false;
    }
    // 2.5.0 Ç5-K tur 2: uyarı (notice; "Kasa Açılışından Önce Tarihli Hareket") yeni sapma sayılmaz. Birleşik tur 6 (DK-D2T3 ORTA-1): uyarının AÇIKLANAMAYAN artışı
    // (noticeGrowth) günlüğe ve zile "uyarı arttı (kapının görmediği yazım)" diye yazılır; azalma ve ilk görünüş sessiz.
    // Ç5-A tur 1d: kural farkı (ledger:rule-diff) da yeni sapma sayılmaz (driftsOf).
    const drifts = driftsOf(result.failures);
    const current = new Set(drifts.map(signature));
    const fresh = drifts.filter(item => !known.has(signature(item)));
    known = current;
    const grown = noticeGrowth(result, restoredAt);
    const findings = [...fresh, ...grown];
    if (findings.length) {
      write("scan", [], findings);
      if (fresh.length) (strict ? log?.error : log?.warn)?.call(log, `Mutabakat taraması: kapının görmediği ${fresh.length} yeni sapma (${fresh.map(item => item.name).join("; ")}).`);
      for (const item of grown) log?.warn?.(`Mutabakat taraması: ${item.name}. Elle ya da dış bir araçla veri düzenlenmiş olabilir; Mutabakat Testi'ndeki uyarının satırlarına bakın.`);
      try {
        // Zil yalnız yöneticilere (sapmanın adı ve tutarı yönetim bilgisidir).
        const admins = has("users") ? store.all("SELECT id FROM users WHERE role = 'admin' AND active = 1").map(row => row.id) : [];
        events?.publish?.("integrity.alert", { at: now().toISOString(), findings: findings.map(item => ({ code: item.code, name: item.name, count: item.count ?? 0, difference: item.difference ?? 0, ...(item.notice ? { notice: true, previous: item.previous, unexplained: item.unexplained } : {}) })) }, { users: admins });
      } catch {
        // zil yayımlanamasa da kayıt yazıldı
      }
    }
    lastScan = { at: now().toISOString(), via, findings: findings.map(item => item.code) };
    return { findings, result };
  }
  /** Tam tarama bu iş parçacığında (Mutabakat Testi düğmesi: kullanıcı sonucu bekler). */
  function scan() {
    const result = run();
    const lock = period()?.lockedUntil?.() || "";
    return settleScan(result, lock, lock ? lockDigest(lock) : "", "inline");
  }

  // ---------- Arka plan taraması (gözden geçirme B7, Aşama 2) ----------
  // 15 dakikalık tarama ana iş parçacığında koşunca sunucu tarama boyunca istek alamıyordu (100.000 satırda ~9 sn, 1.000.000'da ~139 sn;
  // Node bağlantıyı kesiyordu). Şimdi: ayrı iş parçacığında (lib/integrity-scan-worker.mjs), salt okunur ayrı bağlantıyla ve tek okuma
  // işleminde (WAL anlık görüntüsü) aynı run() koşar; sonuç (günlük, zil) burada işlenir. Son taramadan beri veri (total_changes ve
  // data_version), gün ve dönem kilidi değişmediyse tarama atlanır (boşta CPU yok). Aynı anda tek tarama.
  const exportLegacy = () => ({
    future: [...legacyFuture].map(([table, ids]) => [table, [...ids]]),
    method: [...legacyMethod],
    events: [...legacyEvents],
    eventless: [...legacyEventless],
  });
  function importLegacy(value = {}) {
    legacyFuture = new Map((value.future || []).map(([table, ids]) => [table, new Set(ids)]));
    legacyMethod = new Set(value.method || []);
    legacyEvents = new Set(value.events || []);
    legacyEventless = new Set(value.eventless || []);
  }
  let backgroundScan = null;
  let scanFingerprint = "";
  const fingerprintNow = () => {
    let counters = null;
    try {
      counters = store.changeCounters ? store.changeCounters() : null;
    } catch {
      counters = null;
    }
    return counters ? `${counters.version}|${counters.total}|${period()?.today?.() || now.today()}|${period()?.lockedUntil?.() || ""}` : "";
  };
  const scanStats = { runs: 0, skipped: 0, failed: 0 };
  async function scanInBackground() {
    if (!dbPath) return scan();
    if (backgroundScan) return { skipped: "running" };
    const fingerprint = fingerprintNow();
    if (fingerprint && fingerprint === scanFingerprint) {
      scanStats.skipped += 1;
      return { skipped: "unchanged" };
    }
    // Birleşik tur 6: iş parçacığının anlık görüntüsü bundan SONRA alınır — bu ana kadar kesinleşen geri yüklemeler görüntüdedir (noticeGrowth).
    const restoredAt = cashRestoreMark(store);
    backgroundScan = runScanWorker({ dbPath, time: now().toISOString(), legacy: exportLegacy(), partyRows });
    try {
      const outcome = await backgroundScan;
      scanStats.runs += 1;
      scanFingerprint = fingerprint;
      return settleScan(withNoticeKeys(outcome.result, outcome.noticeKeys), outcome.lock, outcome.digest, "worker", restoredAt);
    } catch (error) {
      scanStats.failed += 1;
      log?.warn?.(`Mutabakat taraması arka planda çalışmadı (${error.message}); bir sonraki zamanda yeniden denenecek.`);
      return { failed: error.message };
    } finally {
      backgroundScan = null;
    }
  }

  /**
   * 2.5.0 Ç3 (routes/ledger.mjs PUT period-lock, lib/ledger-snapshots.mjs): kilit değişince kapının kilit izi tam tarama koşmadan güncellenir. digest null = "bekliyor" (ilk ölçen
   * benimser; kilitli döneme dokunan yazım reddedilir). Aynı kilit için daha önce benimsenmiş iz başkaysa (kapının görmediği değişiklik) Mutabakat Günlüğü'ne yazılır.
   */
  function adoptLock({ lock = "", digest = null } = {}) {
    if (digest !== null && lock && lock === lockState.lock && lockState.digest && lockState.digest !== digest) {
      const item = { code: "period-lock", name: `Kapanmış dönem (${lock} ve öncesi) dondurma sırasında kapının görmediği bir yolla değişti`, ok: false, count: 1 };
      write("scan", [], [item]);
      log?.warn?.(`Mutabakat: ${item.name}.`);
    }
    lockState = { lock, digest: lock ? digest : "" };
  }
  return {
    run,
    start,
    scan,
    adoptLock,
    lockPending: lock => lockState.lock === lock && lockState.digest === null,
    scanInBackground,
    importLegacy,
    get scanStats() {
      return { ...scanStats, running: Boolean(backgroundScan) };
    },
    get lastScan() {
      return lastScan;
    },
    /** Son çalışmanın ve son kapının süreleri (ms; bölüm bölüm). Ölçüm aracı (tools/kapi-olcum.mjs) ve testler okur. */
    stats: () => ({ run: lastRun, gate: lastGate, tally: { ...gateTally } }),
    /** Dokunulan varlıklar süzgeci (lib/integrity-scope.mjs; ölçüm aracı ve eşdeğerlik testleri). */
    scopedGate: () => gateOf(),
    recent: (limit = 200) => (has("integrity_log") ? store.all("SELECT id, at, action, tables, summary, detail_json AS detail FROM integrity_log ORDER BY at DESC LIMIT ?", limit) : []),
  };
}
