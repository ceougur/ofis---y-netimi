// Kasa (v2.0.1): ofisin tahsilat ve ödeme hareketleri ile güncel kasa durumu.
// Detay kartından girilen tahsilatlar (payments) kasaya kendiliğinden tahsilat olarak düşer; kasaya ayrıca kayda
// bağlı olmayan tahsilat (ör. danışmanlık ücreti) ve ödeme (kira, fatura, masraf) elle girilir (cash_entries).
// Hareketler eskiden yeniye sıralanır; her satırda o ana kadarki kasa bakiyesi yazar.
// v2.0.17 (müşteri): Kasa penceresi YALNIZ NAKİT akışını gösterir; elle girişte yol seçilmez (nakit). Havale/EFT, POS ve
// kredi kartı hareketleri cari, fatura, taksit, stok ve çek ekranlarından gelir ve Raporlar → Banka ve POS Hareketleri'nde
// görünür. Kasa ile banka arasındaki para geçişi "transfer"dir: tek işlemde iki bağlı hareket (nakit tarafı + banka tarafı).
import { assertNotDevirRow, devirRunOf } from "../lib/devir/kurallar.mjs";
import { cashPdf, cashPdfName, rangeLabel } from "../lib/cash-report.mjs";
import { createReportHeader } from "../lib/report-header.mjs";
import { HttpError, limited, ok, readJson, sendBuffer, text } from "../lib/http.mjs";
import { parseAmount, roundMoney } from "../lib/money.mjs";
import { canUser, seesPlans } from "../lib/permissions.mjs";
import { METHODS, NEGATIVE_GUARDED, NEGATIVE_KEY, NEGATIVE_POLICIES, methodOf, readNegativePolicy, methodInput } from "../lib/pay-method.mjs";
import { systemClock } from "../lib/clock.mjs";
import { createMoneyLines, waysFor } from "../lib/bank/money-lines.mjs";
import { negativeConfirmed } from "../lib/bank/module-ref.mjs";
import { CASH_OPENING_TEXT, cashOpeningAmount, cashOpeningDate, cashOpenings, firstCashMovement, installCashOpeningGuard, isCashOpeningId } from "../lib/cash-opening.mjs";
import { assertRowVersion, rowVersion } from "../lib/row-version.mjs";

// Banka Fişi'nin para hareketi olmayan türleri (açılış, Devir Kapanışı, eski bakiye aktarımı): raporda "Açılış ve Devir Düzeltmeleri".
const ADJUST_TYPES = new Set(["opening", "carry_close", "legacy_reclass"]);

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const validDate = value => DATE.test(value) && !Number.isNaN(new Date(value).getTime());

export function registerCashRoutes(router, context) {
  const { store, auth, audit, events, trash, bank } = context;
  // 2.5.0 Ç5-K (S12 = A; lib/cash-opening.mjs): Kasa açılışından önce tarihli YENİ nakit hareketi — 100'e yazan bütün yollar (bu dosyanın dışındakiler dahil) —
  // ortak COMMIT denetiminden geçer (409 cash-before-opening; bankadaki bank-before-opening'in ikizi). Mutabakat kapısından önce kurulur (reddin nedeni önce).
  installCashOpeningGuard(store);
  // İş saati (v2.1.0): context.now (config.now).
  const clock = context.now || systemClock;
  const now = () => clock().toISOString();
  const changed = user => events?.publish("workspace.changed", { kind: "cash", actorId: user.id, actorName: user.display_name }, { except: user.id });

  // v2.1.0 (K5, plan §3.4): Kasa'nın satırları ve toplamları TEK KAYNAKTAN (lib/bank/money-lines.mjs: 9 kaynağın tek SQL'i). Önceden
  // satırlar modüllerin cashEntries'inden (JS), toplamlar cashSource'larından (SQL) ayrı ayrı okunuyor, tanınmayan yol satırda nakit
  // sayılıp özette sayılmıyordu (B7). Görünen satırlar, alanlar, sıra ve sayılar 2.0.26 ile aynı (test/banka-210-altin.test.mjs).
  const lines = context.money || createMoneyLines(store);
  // after: yalnız bu tarihten SONRAKİ hareketler (nakit akışı ve vade takip için ileri tarihli Kasa kayıtları); bütün yollar.
  // Tarih sırası; aynı gün içinde giriş sırası (yeni eklenen en altta; aynı anda yazılanlar yazım sırasıyla).
  const entries = ({ after = "" } = {}) => lines.rows({ after });
  // Kasa toplamları SQL'de, kuruş tamsayısıyla (kayan nokta birikimi yok). ANLIK DURUM, nakit akışı başlangıcı, eksi bakiye denetimi
  // ve Ana Defter'in beklenenleri buradan okur.
  const summary = (day, monthStart) => lines.summary(day, monthStart);
  // Tarihe kadarki kasa (dahil): nakit akış projeksiyonunun başlangıcı. Kasa ekranıyla aynı hareketlerden.
  const balanceAt = day => (day ? summary(day).balanceToday : summary("9999-12-31").balance);
  // v2.0.13: eksi bakiye denetimi — Logo/Netsis'teki gibi yol başına ayar (Nakit Kasa, Banka, Kredi Kartı):
  // Kontrol Yok / Uyar / Engelle. Uyar: kullanıcı onaylarsa (force = cashForce) yazılır; Engelle: onayla da yazılmaz.
  // Bakiye: hareketin tarihindeki ve bugünden ileri tarihli hareketler dahil son bakiye; hangisi azsa o (ileri tarihli bir
  // ödeme zaten ayrılmışsa bugünkü çıkış onu açığa düşürmesin).
  const PLACE = { cash: "Nakit kasada", bank: "Banka hesabında (Havale / EFT)", card: "POS / Kredi Kartı hesabında" };
  const negativePolicy = () => readNegativePolicy(store.setting(NEGATIVE_KEY, ""));
  function setNegativePolicy(input) {
    const next = { ...negativePolicy() };
    // v2.0.17: yalnız Nakit Kasa ayarlanır; bank/card gönderilse de okunmaz (Banka modülü gelene kadar kapalı).
    for (const method of NEGATIVE_GUARDED) {
      if (input?.[method] === undefined) continue;
      if (!NEGATIVE_POLICIES.includes(input[method])) throw new HttpError(400, "Eksi bakiye denetimi Kontrol Yok, Uyar ya da Engelle olmalı.");
      next[method] = input[method];
    }
    store.setSetting(NEGATIVE_KEY, JSON.stringify(next));
    return next;
  }
  // v2.0.26 (gözden geçirme G7): silmede soru nedenini söyler. subject verilirse ("Bu tahsilat silinince", "Bu cari silinince
  // tahsilat ve ödemeleriyle birlikte") metin "çıkış" değil:
  // "Bu tahsilat silinince Nakit Kasa'dan 1.000,00 TL düşer; Nakit Kasa 200,00 TL iken −800,00 TL olur."
  // 2. gözden geçirme İ5: düzeltmede de (guardChange) özne kurulur ("Bu tahsilat 1.000,00 TL'den 500,00 TL'ye düzeltilince",
  // "Bu tahsilatın yolu Havale / EFT olarak değiştirilince"); yanıtta explained: true — istemci "ödeme bankadan yapıldıysa yolu
  // değiştirin" önerisini eklemez (düzeltmeye uymuyordu).
  const FROM = { cash: "Nakit Kasa'dan", bank: "banka hesabından (Havale / EFT)", card: "POS / Kredi Kartı hesabından" };
  const NAME = { cash: "Nakit Kasa", bank: "Banka hesabı (Havale / EFT)", card: "POS / Kredi Kartı hesabı" };
  const money = value => `${new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)} TL`;
  function guardOut(amount, day, force = false, method = "cash", subject = "") {
    const key = methodOf(method);
    if (!NEGATIVE_GUARDED.includes(key)) return;
    const policy = negativePolicy()[key];
    if (!(amount > 0) || policy === "off" || (policy === "warn" && force)) return;
    // Hareketin günündeki bakiye ile (ileri tarihliler dahil) son bakiyeden azı. Tek sorgu: o yolun gün sonu ve son bakiyesi — 2. gözden geçirme
    // İ10: önceden aynı özet iki kez hesaplanıyordu (10.000 caride ~70 ms/işlem); 11.10.2026 hız düzeltmesi: summary(gün)'ün byMethodAt/byMethod
    // değerleri yalnız o yolun satırlarından (lines.wayBalance; tam özet bütün yolların ~25 toplamını kuruyordu). Sonuç aynı.
    const totals = lines.wayBalance ? lines.wayBalance(key, day || "9999-12-31") : (all => ({ at: all.byMethodAt[key], all: all.byMethod[key] }))(summary(day || "9999-12-31"));
    const balance = Math.min(totals.at, totals.all || 0);
    const after = roundMoney(balance - amount);
    if (after < -0.005) {
      const base = subject
        ? `${subject} ${FROM[key]} ${money(amount)} düşer; ${NAME[key]} ${money(balance)} iken ${money(after)} olur.`
        : `${PLACE[key]} ${money(balance)} var; ${money(amount)} çıkış bakiyeyi ${money(after)} eksiye düşürür.`;
      const extra = subject ? { explained: true } : {};
      if (policy === "block") throw new HttpError(409, `${base} Bu hesapta eksi bakiyeye izin verilmiyor (Yönetim → Sistem → Eksi Bakiye Denetimi).`, { code: "cash-blocked", method: key, balance, after, ...extra });
      throw new HttpError(409, base, { code: "cash-negative", method: key, balance, after, ...extra });
    }
  }
  // Düzeltmede sorunun öznesi (İ5): aynı yolda tutar/yön düzeltmesi ya da yol değişikliği.
  const NOUN = { in: ["Bu tahsilat", "Bu tahsilatın"], out: ["Bu ödeme", "Bu ödemenin"] };
  function changeSubject(before, after, key) {
    const [noun, owner] = NOUN[(before || after)?.kind === "out" ? "out" : "in"];
    const wasHere = before && methodOf(before.method) === key;
    const isHere = after && methodOf(after.method) === key;
    if (wasHere && isHere) {
      if (before.kind !== after.kind) return `${noun} ${after.kind === "out" ? "ödemeye" : "tahsilata"} çevrilince`;
      return `${noun} ${money(Number(before.amount) || 0)}'den ${money(Number(after.amount) || 0)}'ye düzeltilince`;
    }
    if (wasHere) return `${owner} yolu ${METHODS[methodOf(after.method)]} olarak değiştirilince`;
    if (before) return `${owner} yolu ${METHODS[key]} olarak değiştirilince`;
    return "";
  }
  // Düzeltme ve silmede de: before/after { kind: "in"|"out" (Kasa'ya giriş/çıkış yönü), amount, method, date } ya da null
  // (yeni/silinen). Her yol ayrı: nakitten bankaya taşınan bir tahsilat nakit hesabını azaltır, o denetlenir.
  // subject (G7): silmede (after null) sorunun öznesi, ör. "Bu tahsilat silinince"; düzeltmede özne kendiliğinden kurulur (İ5).
  function guardChange(before, after, force = false, subject = "") {
    for (const key of Object.keys(METHODS)) {
      const effect = entry => (entry && methodOf(entry.method) === key ? (entry.kind === "in" ? 1 : -1) * (Number(entry.amount) || 0) : 0);
      const delta = roundMoney(effect(after) - effect(before));
      if (delta < -0.005) guardOut(-delta, after?.date || before?.date || "", force, key, after ? changeSubject(before, after, key) : subject);
    }
  }
  // v2.0.26 (A3, A4): birden çok hareket birlikte düşerken (cari ya da taksit kartı silme) her yolun NET etkisi denetlenir
  // (tek tek değil: ikisi ayrı ayrı geçip toplamı eksiye düşürmesin). Gün: düşen hareketlerin en sonuncusu (o güne kadarki
  // bakiye hepsini içerir; tek hareket silmedeki kuralla aynı).
  function guardRemove(list, force = false, subject = "") {
    const by = new Map();
    for (const entry of list || []) {
      if (!entry || (entry.kind !== "in" && entry.kind !== "out")) continue;
      const key = methodOf(entry.method);
      const current = by.get(key) || { delta: 0, date: "" };
      current.delta = roundMoney(current.delta - (entry.kind === "in" ? 1 : -1) * (Number(entry.amount) || 0));
      if (entry.date > current.date) current.date = entry.date;
      by.set(key, current);
    }
    for (const [key, { delta, date }] of by) if (delta < -0.005) guardOut(-delta, date, force, key, subject);
  }
  // method: "cash" (Kasa penceresi), "bank" | "card" | "noncash" (banka tarafı), "" (hepsi — Ana Defter, eski raporlar).
  function report(user, from, to, method = "") {
    const ways = waysFor(method);
    method = ways ? String(method) : "";
    if ((from && !validDate(from)) || (to && !validDate(to))) throw new HttpError(400, "Geçerli bir tarih aralığı seçin.");
    if (from && to && from > to) throw new HttpError(400, "Başlangıç tarihi bitiş tarihinden sonra olamaz.");
    let balance = 0;
    let opening = 0;
    const period = { in: 0, out: 0 };
    const totals = { in: 0, out: 0 };
    const list = [];
    // Yola göre bakiyeler (bütün satırlar; süzgeçten bağımsız): tek kaynağın özetinden. Tanınmayan yollu eski satır hiçbir yola
    // katılmaz (2.0.26'da satır listesi onu nakit sayıyordu, özet saymıyordu; artık ikisi aynı).
    const totalsByWay = lines.balances();
    // GG2: POS / Kredi Kartı (card) yalnız POS ve Hesabı Atanmamış POS'tur; kurumsal kart borcu (ccard) ve kredi (loan) varlık değildir.
    const byMethod = { cash: roundMoney(totalsByWay.cash / 100), bank: roundMoney(totalsByWay.bank / 100), card: roundMoney(totalsByWay.card / 100) };
    let adjust = 0;
    // 2.2.0 İz 1.3: Kasa açılışı o günün BAŞINDAKİ nakittir — aynı günün öbür hareketlerinden önce gelir (yürüyen bakiye açılışla başlar). Öbür
    // satırların sırası tek kaynağınkiyle aynı (kararlı sıralama; açılış yoksa liste değişmez).
    const rowsInOrder = lines.rows({ ways });
    // Yargıç Y2/Y3: açılış işaretten (cash_entries.is_opening) tanınır, açıklamadan değil.
    const openingIds = new Set(cashOpenings(store).map(row => row.id));
    const isOpeningEntry = entry => entry.source === "manual" && openingIds.has(entry.id);
    const firstOfDay = rowsInOrder.findIndex(isOpeningEntry);
    if (firstOfDay > 0) {
      const opening = rowsInOrder[firstOfDay];
      const at = rowsInOrder.findIndex(entry => entry.date === opening.date);
      if (at < firstOfDay) rowsInOrder.splice(at, 0, ...rowsInOrder.splice(firstOfDay, 1));
    }
    // 2.5.2 D4a tur 1 — DEVİRLİ = DEVİRSİZ: yıl sonu devrinin Kasa açılışı (cash_entries.devir_run dolu; K+1 gün başı) devirsiz dosyada K+1'den önceki hareketlerin toplamıdır →
    // dönem K+1'de (ya da açılış gününde) başlıyorsa "Devir" satırına girer, dönem giriş / çıkışına GİRMEZ. Kullanıcının kendi Kasa açılışı (devir_run boş) bugünkü gibi (03.10.2026).
    const taxes = new Set(hasTaxColumn() ? store.all("SELECT id FROM cash_entries WHERE tax_json <> ''").map(row => row.id) : []);
    const devirOpenings = new Set(store.all("SELECT id FROM cash_entries WHERE devir_run <> ''").map(row => row.id));
    for (const entry of rowsInOrder) {
      const signed = entry.kind === "in" ? entry.amount : -entry.amount;
      balance = roundMoney(balance + signed);
      totals[entry.kind] = roundMoney(totals[entry.kind] + entry.amount);
      if (from && (entry.date < from || (entry.date === from && entry.source === "manual" && devirOpenings.has(entry.id)))) {
        opening = balance;
        continue;
      }
      if (to && entry.date > to) continue;
      // GG2: açılış bakiyesi, Devir Kapanışı ve eski bakiye aktarımı (ve bunların ters kaydı) para hareketi değildir: bakiyeye girer, dönem
      // giriş/çıkışına girmez ("Açılış ve Devir Düzeltmeleri"). Önceden sihirbaz → Geri Al döngüsü raporun giriş/çıkışını şişiriyordu.
      if (entry.source === "bankLine" && ADJUST_TYPES.has(entry.baseType || entry.eventType)) {
        adjust = roundMoney(adjust + signed);
        list.push({ ...entry, balance, editable: false, adjust: true });
        continue;
      }
      period[entry.kind] = roundMoney(period[entry.kind] + entry.amount);
      const own = entry.actorId === user.id;
      // 2.2.0 İz 1.3: Kasa açılışı (Kasa → Açılış Bakiyesi'nin işaretli satırı) — yalnız yönetici düzeltir/siler; satır işaretli (Kasa penceresi).
      if (isOpeningEntry(entry)) {
        list.push({ ...entry, balance, editable: canUser(user, "system.manage"), opening: true });
        continue;
      }
      // Taksit, cari ve stok hareketleri kendi kartlarından düzeltilir (Kasa'da yalnız kart açılır).
      const editable =
        entry.source === "plan" ? canUser(user, "plans.manage") || (own && canUser(user, "plans.collect"))
        : entry.source === "account" ? canUser(user, "accounts.manage") || (own && canUser(user, "accounts.collect"))
        : entry.source === "stock" ? canUser(user, "stock.manage")
        : entry.source === "cheque" || entry.source === "invoice" || entry.source === "bank" || entry.source === "bankLine" ? false
        : canUser(user, "cash.manage") || (entry.source === "payment" && own && canUser(user, "payments.create"));
      list.push({ ...entry, balance, editable, ...(entry.source === "manual" && taxes.has(entry.id) ? { tax: true } : {}) });
    }
    return {
      entries: list,
      opening: from ? opening : 0,
      // adjust yalnız banka fişi düzeltmesi varsa (2.0.26 ile aynı JSON: altın test).
      period: { ...period, net: roundMoney(period.in - period.out), ...(list.some(entry => entry.adjust) ? { adjust } : {}) },
      totals: { ...totals, balance: roundMoney(totals.in - totals.out) },
      byMethod,
      method,
      methods: METHODS,
      canManage: canUser(user, "cash.manage"),
    };
  }

  // Kasa penceresi: yol verilmezse NAKİT (v2.0.17). "all" ile hepsi (raporlar), "noncash" ile banka tarafı.
  const methodParam = url => {
    const value = text(url.searchParams.get("method"));
    return value === "all" ? "" : value || "cash";
  };
  const withoutCards = data => ({ ...data, entries: data.entries.map(entry => (entry.source === "plan" ? { ...entry, planName: "" } : entry)) });
  const reportFor = (user, ...query) => (seesPlans(user) ? report(user, ...query) : withoutCards(report(user, ...query)));
  router.get("/api/workspace/cash", async ({ req, res, url }) => {
    const user = auth.requirePermission(req, "cash.view");
    const data = reportFor(user, text(url.searchParams.get("from")), text(url.searchParams.get("to")), methodParam(url));
    // Eleştirmen E-5: banka bakiyesi (byMethod.bank) yalnız bank.view yetkilisine (istemci bu alanı kullanmıyor; Banka ekranı 403 verirken
    // Kasa yanıtından okunuyordu).
    if (!canUser(user, "bank.view")) {
      const { bank: _hidden, ...rest } = data.byMethod;
      data.byMethod = rest;
    }
    ok(res, data);
  });

  // Kasa dökümü PDF olarak (ör. 01.09.2026 – 25.09.2026 arası hareketler).
  router.get("/api/workspace/cash.pdf", async ({ req, res, url }) => {
    const user = auth.requirePermission(req, "cash.view");
    const from = text(url.searchParams.get("from"));
    const to = text(url.searchParams.get("to"));
    const data = reportFor(user, from, to, methodParam(url));
    const pdf = cashPdf(data, { from, to, ...createReportHeader({ store }).pdf(), userName: user.display_name || user.username || "", now: clock() });
    audit(user, "cash.exported", rangeLabel(from, to), { from, to, count: data.entries.length });
    sendBuffer(res, pdf, { type: "application/pdf", name: cashPdfName(from, to), inline: url.searchParams.get("download") !== "1" });
  });

  const input = body => {
    const kind = text(body.kind);
    if (!["in", "out"].includes(kind)) throw new HttpError(400, "Hareket türü tahsilat ya da ödeme olmalı.");
    const amount = parseAmount(body.amount);
    if (!Number.isFinite(amount) || amount <= 0 || amount > 1e12) throw new HttpError(400, "Geçerli bir tutar girin.");
    // v2.0.13: tarih boş/geçersiz olamaz, ileri tarihli ve kilitli döneme hareket girilemez (lib/period.mjs).
    const date = context.period ? context.period.movementDate(body) : text(body.date) || clock.today();
    if (!validDate(date)) throw new HttpError(400, "Geçerli bir tarih girin.");
    const description = limited(body.description, 300, "Açıklama");
    if (!description) throw new HttpError(400, kind === "in" ? "Tahsilatın kimden/ne için alındığını yazın." : "Ödemenin kime/ne için yapıldığını yazın.");
    // v2.0.17: Kasa'ya yalnız nakit girilir. Yol gönderilmişse nakit olmalı (eski istemci / API).
    if (methodInput(body.method) !== "cash") {
      throw new HttpError(400, "Kasa'ya yalnız nakit tahsilat ve ödeme girilir. Havale/EFT, POS ve kredi kartı hareketleri cari, fatura, taksit, stok ve çek/senet ekranlarından girilir; banka ile para geçişi için Kasa'daki Aktar / Yatır düğmelerini kullanın.", { code: "cash-method", method: methodOf(body.method) });
    }
    return { kind, amount: roundMoney(amount), date, description, method: "cash" };
  };

  // Kalıcı istek kimliği (x-hof-request ya da gövdede requestId; plan §3.10/1).
  const requestIdOf = (req, body) => text(req.headers["x-hof-request"]) || text(body?.requestId);
  // İşlem No (BNK-yıl-sıra): yinelemede "Bu işlem zaten kaydedildi (BNK-…); ikinci kez yazılmadı." için (plan §3.10/1).
  const eventNoOf = id => store.get("SELECT e.no FROM cash_entries c JOIN fin_events e ON e.id = c.event_id WHERE c.id = ?", id)?.no || "";

  // ---------- Kasa açılışı / devir (2.2.0 İz 1.3; lib/cash-opening.mjs) ----------
  // Açılış: Kasa → Açılış Bakiyesi ucunun yazdığı İŞARETLİ nakit giriş (cash_entries.is_opening = 1; Ana Defter B 100 / A 500). Yalnız yönetici;
  // bir kez; tarihi Kasa'nın açılış dışındaki ilk nakit hareketinden sonra olamaz (açılış o günün başındaki nakittir — banka açılışı kuralı);
  // dönem kilidi ve ileri tarih her hareket gibi. Yargıç Y2/Y3: açıklaması "Açılış …" ile başlayan sıradan giriş açılış DEĞİLDİR (2.1.0 gibi 649);
  // sıradan Kasa ekle yolu açılış yazmaz; düzelt/sil yolu işaretli satıra aynı kuralları uygular.
  const dateText = iso => (iso ? String(iso).split("-").reverse().join(".") : "");
  const requireOpeningAdmin = user => {
    if (!canUser(user, "system.manage")) throw new HttpError(403, "Kasa açılış bakiyesini yalnız yönetici girer, düzeltir ya da siler.", { code: "cash-opening-admin" });
  };
  // entry açılış olacak (yeni ya da düzeltme); except: düzeltilen satırın kendisi.
  function assertOpening(user, entry, except = "") {
    requireOpeningAdmin(user);
    const other = cashOpenings(store, { except })[0];
    if (other) throw new HttpError(409, `Kasa açılış bakiyesi zaten girilmiş (${dateText(other.date)} · ${money(cashOpeningAmount(other))}). Kasa → Açılış Bakiyesi'nden düzeltin.`, { code: "cash-opening-exists", id: other.id });
    const first = firstCashMovement(store, lines, { except });
    if (first && entry.date > first) throw new HttpError(409, `Açılış tarihi (${dateText(entry.date)}) Kasa'nın ilk hareketinden (${dateText(first)}) sonra olamaz. Açılış, o günün başındaki nakittir; ilk hareketin günü ya da öncesi seçilir.`, { code: "cash-opening-after-first", firstMovement: first, field: "date" });
  }

  // 2.5.0 BİRLEŞİK TUR 3 (YAN-A; iyimser kilit, lib/row-version.mjs): Kasa → Açılış Bakiyesi formu açıldığı andaki açılışı gönderir — openingId (kimlik; "" = form
  // açılırken açılış yoktu) ve updatedAt (sürüm). Arada başka yönetici açılışı girdiyse, düzelttiyse ya da sildiyse 409 cash-opening-stale: formdaki eski tutar /
  // tarih öbür kişinin kaydını sessizce ezmez (önceden B 5.000 → 4.000 yapınca, yalnız tarihi değiştiren A'nın formu 5.000'i geri yazıyordu; açılış yokken açılan
  // form da B'nin girdiği açılışın üstüne yazıyordu). Gövdede openingId / updatedAt yoksa (eski istemci) denetim yok.
  const OPENING_STALE = { code: "cash-opening-stale", message: "Kasa açılış bakiyesi siz formu açtıktan sonra başka biri tarafından girildi, değiştirildi ya da silindi; kaydınız yapılmadı. Formu kapatıp yeniden açın." };
  function assertOpeningVersion(body, current) {
    if (!body || typeof body !== "object") return;
    if (Object.hasOwn(body, "openingId") && body.openingId !== undefined && text(body.openingId) !== (current?.id || "")) throw new HttpError(409, OPENING_STALE.message, { code: OPENING_STALE.code, id: current?.id || "" });
    if (current) assertRowVersion(body, rowVersion(store, "cash_entries", current.id), OPENING_STALE);
  }

  router.get("/api/workspace/cash/opening", async ({ req, res }) => {
    const user = auth.requirePermission(req, "cash.view");
    const opening = cashOpenings(store)[0] || null;
    const version = opening ? rowVersion(store, "cash_entries", opening.id) : null;
    ok(res, {
      opening: opening ? { id: opening.id, date: opening.date, amount: cashOpeningAmount(opening), description: opening.description, updatedAt: version?.updatedAt || "", createdAt: version?.createdAt || "" } : null,
      firstMovement: firstCashMovement(store, lines, { except: opening?.id || "" }),
      lockedUntil: context.period?.lockedUntil?.() || "",
      canManage: canUser(user, "system.manage"),
    });
  });

  // Gir ya da düzelt (banka hesabının "Açılışı Düzelt"i gibi tek uç): açılış yoksa yazılır, varsa aynı satır düzeltilir (yeni satır açılmaz).
  router.post("/api/workspace/cash/opening", async ({ req, res }) => {
    const user = auth.requirePermission(req, "system.manage");
    const body = await readJson(req);
    const amount = parseAmount(body.amount);
    const existing = cashOpenings(store)[0] || null;
    const current = existing ? cashOpeningAmount(existing) : 0;
    const sameAmount = Boolean(existing) && Math.abs(current - roundMoney(amount)) < 0.005;
    // 2.5.2 D4a tur 2 (BM-DKDV (1); eksik yol): Kasa → Açılış Bakiyesi formu (değişiklik varsa) devrin yazdığı kasa açılışını (is_opening + devir_run) değiştiremez — DEVİR NEDEN DURDU düzeni.
    const refuseCarried = () => assertNotDevirRow({ devirRun: devirRunOf(store, "cash_entries", existing.id) }, { what: "Kasa açılış bakiyesi", date: existing.date, amountMinor: Math.round(current * 100) });
    // 2.5.4 EH-5: eksi kasayla devreden yılın açılışı da devir satırıdır — tutar denetiminden ÖNCE ("sıfırdan büyük girin" o satırda yanıltıcı olurdu).
    if (current < 0 && !sameAmount) refuseCarried();
    if (current >= 0 && (!Number.isFinite(amount) || amount <= 0 || amount > 1e12)) throw new HttpError(400, "Açılış tutarını girin (sıfırdan büyük). Kasa'da devreden nakit yoksa açılış girmeyin.", { field: "amount" });
    const date = context.period ? context.period.movementDate(body) : text(body.date) || clock.today();
    if (!validDate(date)) throw new HttpError(400, "Geçerli bir tarih girin.", { field: "date" });
    const entry = { kind: "in", amount: roundMoney(amount), date, description: existing?.description || CASH_OPENING_TEXT, method: "cash" };
    if (!existing) {
      // Form açılırken açılış vardı, şimdi yok (başka biri sildi): yeni açılış yazılmaz, 409 (BİRLEŞİK TUR 3).
      assertOpeningVersion(body, null);
      const id = auth.newId("cash");
      const result = bank.post({
        user,
        module: "cash",
        op: "create",
        requestId: requestIdOf(req, body),
        scope: "cash.opening.create",
        body,
        // Sürüm denetimi yazım işleminin İÇİNDE de yinelenir (ayrı süreç arada açılış girmiş olabilir); sonra açılış kuralları.
        prepare: () => {
          assertOpeningVersion(body, cashOpenings(store)[0] || null);
          assertOpening(user, entry);
        },
        write: () => {
          store.run("INSERT INTO cash_entries (id, kind, amount, date, description, method, event_id, is_opening, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)", id, entry.kind, entry.amount, entry.date, entry.description, entry.method, bank.eventFor("cash_entries", entry), user.id, now());
          audit(user, "cash.opening.entered", id, entry);
          return { id };
        },
      });
      const savedId = result?.replayed ? result.refId : id;
      if (!result?.replayed) changed(user);
      return ok(res, { id: savedId, created: !result?.replayed, ...(result?.replayed ? { replayed: true } : {}), opening: { ...entry, id: savedId } });
    }
    context.period?.assertOpen(existing.date, "Kasa açılışı");
    if (existing.date === entry.date && sameAmount) return ok(res, { id: existing.id, created: false, unchanged: true, opening: { ...entry, id: existing.id } });
    refuseCarried();
    // BİRLEŞİK TUR 3 (YAN-A): form açıldıktan sonra açılış değiştiyse (ya da form açılışsızken açıldıysa) 409 — Kasa "Uyar" sorusundan ÖNCE (eskimiş formla önce
    // yanıltıcı Kasa sorusu, sonra kilit iletisi çıkmasın). "Değişiklik yok" kısa yolu önce: gövde güncel açılışla aynıysa hiçbir şey yazılmaz (yinelenen istek de
    // buraya düşer).
    assertOpeningVersion(body, existing);
    // Açılışı düşürmek Kasa'yı eksiye düşürecekse sorulur (Uyar) ya da reddedilir (Engelle); "Yine de Kaydet" cashForce.
    guardChange(existing, entry, body.cashForce === true);
    const previous = store.get("SELECT id, kind, amount, date, description, method, transfer_id AS transferId, event_id AS eventId, fin_ref AS finRef FROM cash_entries WHERE id = ?", existing.id);
    bank.post({
      user,
      module: "cash",
      op: "update",
      prev: [previous],
      requestId: requestIdOf(req, body),
      scope: "cash.opening.update",
      body: { ...body, id: existing.id },
      prepare: () => {
        assertOpeningVersion(body, cashOpenings(store)[0] || null);
        assertOpening(user, entry, existing.id);
      },
      write: () => {
        const eventId = bank.eventFor("cash_entries", { ...entry, transfer_id: "", event_id: previous.eventId || "" });
        store.run("UPDATE cash_entries SET amount = ?, date = ?, description = ?, event_id = ?, updated_by = ?, updated_at = ? WHERE id = ?", entry.amount, entry.date, entry.description, eventId, user.id, now(), existing.id);
        audit(user, "cash.opening.corrected", existing.id, { previous: { amount: roundMoney(existing.amount), date: existing.date }, next: { amount: entry.amount, date: entry.date } });
        return { id: existing.id };
      },
    });
    changed(user);
    ok(res, { id: existing.id, created: false, opening: { ...entry, id: existing.id } });
  });

  router.post("/api/workspace/cash", async ({ req, res }) => {
    const user = auth.requirePermission(req, "cash.manage");
    const body = await readJson(req);
    const entry = input(body);
    const id = auth.newId("cash");
    // v2.1.0 (bank.post, plan §3.3): satır, İşlem No'lu işlem başlığı ve işlem geçmişi tek işlemde.
    // Hakem K3 (10.10.2026; plan §7 "Yazan her uç x-hof-request alır", §3.3 adım 1): elle Kasa hareketi de istek kimliğiyle — aynı kimlik + aynı
    // içerik ikinci kez yazılmaz (replayed), farklı içerik 409 request-id-reused. Önceden kimlik bank.post'a verilmiyordu; zaman aşımından sonra
    // yeniden gönderimde Kasa ve 770 iki kez yazılıyor, mizan dengede kaldığı için Mutabakat Testi görmüyordu (v2.0.26'da da).
    const result = bank.post({
      user,
      module: "cash",
      op: "create",
      requestId: requestIdOf(req, body),
      scope: "cash.entry.create",
      body,
      // Hakem K4 (plan §3.3 sırası): eksi bakiye ön denetimi istek kimliği bakışından sonra, işlemin içinde (yineleme 409 almaz).
      prepare: () => {
        if (entry.kind === "out") guardOut(entry.amount, entry.date, body.cashForce === true, entry.method);
      },
      write: () => {
        // Yargıç Y2/Y3: sıradan giriş açılış yazmaz (açıklaması "Açılış …" olsa da; açılış yalnız Kasa → Açılış Bakiyesi ucundan).
        store.run("INSERT INTO cash_entries (id, kind, amount, date, description, method, event_id, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", id, entry.kind, entry.amount, entry.date, entry.description, entry.method, bank.eventFor("cash_entries", entry), user.id, now());
        audit(user, "cash.entry.created", id, entry);
        return { id };
      },
    });
    if (result?.replayed) {
      const no = eventNoOf(result.refId);
      return ok(res, { id: result.refId, ...(no ? { no } : {}), replayed: true });
    }
    changed(user);
    // Yanıt gövdesi 2.0.26 ile aynı ({ id }; test/banka-210-post.test.mjs); İşlem No yalnız yinelemede.
    ok(res, { id });
  });

  const existing = id => {
    const entry = store.get("SELECT id, kind, amount, date, description, method, transfer_id AS transferId, event_id AS eventId, fin_ref AS finRef FROM cash_entries WHERE id = ?", limited(id, 120, "Hareket"));
    if (!entry) throw new HttpError(404, "Kasa hareketi bulunamadı. Başka biri silmiş olabilir.");
    return entry;
  };
  // Transferin öbür yarısı (nakit tarafının bankası, banka tarafının nakdi).
  const twinOf = entry => (entry.transferId ? store.get("SELECT id, kind, amount, date, description, method, transfer_id AS transferId, event_id AS eventId, fin_ref AS finRef FROM cash_entries WHERE transfer_id = ? AND id <> ?", entry.transferId, entry.id) : null);

  // ---------- Kasa ↔ Banka transferi (v2.0.17) ----------
  // direction: "to-cash" (bankadan kasaya nakit çekildi) | "to-bank" (kasadaki nakit bankaya yatırıldı).
  // Nakit tarafı Kasa'da nakit giriş/çıkış olarak görünür; banka tarafı Banka ve POS raporunda karşı hareket. Tek işlem;
  // kasadan bankaya yatırmada nakit eksi bakiye denetimi çalışır.
  const TRANSFER_TEXT = { "to-cash": "Bankadan Kasaya Aktarım", "to-bank": "Kasadan Bankaya Yatırma" };
  // v2.1.0 Aşama 6 (plan §3.7 #10, §8.9): banka tarafı seçilen banka hesabına bağlanır (tek hesapta kendiliğinden, birden çokta seçim
  // zorunlu; hiç hesap yoksa bugünkü gibi hesapsız). Yetki: Kasa Yönetimi + Transfer Yapma (göç bugün Kasa yöneteni olan herkese verdi).
  // Kalıcı istek kimliği (requestIdOf, yukarıda; aynı istek ikinci kez yazılmaz); bankadan kasaya aktarımda hesabın eksi bakiye denetimi (K7).
  const banking = () => context.bankAccounts?.module || null;
  const noGuard = { capture() {}, guard: null, prime() {} };
  const requireTransfer = user => {
    if (!canUser(user, "bank.transfer")) throw new HttpError(403, "Kasa ile banka arası transfer için \"Transfer Yapma\" yetkisi gerekir.", { code: "bank-permission", permission: "bank.transfer" });
  };
  router.post("/api/workspace/cash/transfer", async ({ req, res }) => {
    const user = auth.requirePermission(req, "cash.manage");
    requireTransfer(user);
    const body = await readJson(req);
    const direction = text(body.direction);
    if (!TRANSFER_TEXT[direction]) throw new HttpError(400, "Transfer yönü seçin: Bankadan Kasaya ya da Kasadan Bankaya.", { field: "direction" });
    const amount = parseAmount(body.amount);
    if (!Number.isFinite(amount) || amount <= 0 || amount > 1e12) throw new HttpError(400, "Geçerli bir tutar girin.");
    const date = context.period ? context.period.movementDate(body) : text(body.date) || clock.today();
    if (!validDate(date)) throw new HttpError(400, "Geçerli bir tarih girin.");
    const description = limited(body.description, 300, "Açıklama") || TRANSFER_TEXT[direction];
    const cashKind = direction === "to-cash" ? "in" : "out";
    const finRef = banking()?.pickRef({ method: "bank", value: body.bankAccountId, date }) || "";
    // Bankadan kasaya: banka hesabından çıkış (K7). Kasadan bankaya: hesap artar, denetlenmez.
    const k7 = cashKind === "in" ? banking()?.negative({ refs: [finRef], date, force: negativeConfirmed(body) }) || noGuard : noGuard;
    const transferId = auth.newId("trf");
    const cashId = auth.newId("cash");
    const bankId = auth.newId("cash");
    const stamp = now();
    // İki bacak tek işlem başlığında (cash_transfer; plan §3.7 #10).
    const result = bank.post({
      user,
      module: "cash",
      op: "create",
      requestId: requestIdOf(req, body),
      scope: "cash.transfer.create",
      body,
      similarOk: body.similarOk === true,
      // Hakem K4: kasadan bankaya yatırmada nakit eksi bakiye ön denetimi istek kimliği bakışından sonra (plan §3.3 sırası).
      prepare: () => {
        if (cashKind === "out") guardOut(roundMoney(amount), date, body.cashForce === true, "cash");
      },
      write: () => {
        k7.capture();
        const eventId = bank.eventFor("cash_entries", { kind: cashKind, date, method: "cash", transfer_id: transferId });
        store.run("INSERT INTO cash_entries (id, kind, amount, date, description, method, transfer_id, event_id, created_by, created_at) VALUES (?, ?, ?, ?, ?, 'cash', ?, ?, ?, ?)", cashId, cashKind, roundMoney(amount), date, description, transferId, eventId, user.id, stamp);
        store.run("INSERT INTO cash_entries (id, kind, amount, date, description, method, transfer_id, fin_ref, event_id, created_by, created_at) VALUES (?, ?, ?, ?, ?, 'bank', ?, ?, ?, ?, ?)", bankId, cashKind === "in" ? "out" : "in", roundMoney(amount), date, description, transferId, finRef, eventId, user.id, stamp);
        audit(user, "cash.transfer.created", transferId, { direction, amount: roundMoney(amount), date, description, cashId, bankId, finRef });
        return { id: cashId };
      },
      guard: k7.guard,
    });
    k7.prime(result);
    if (result?.replayed) {
      const kept = store.get("SELECT c.id, c.transfer_id AS transferId, c.amount, c.date, (SELECT b.id FROM cash_entries b WHERE b.transfer_id = c.transfer_id AND b.id <> c.id) AS bankId FROM cash_entries c WHERE c.id = ?", result.refId);
      return ok(res, { id: result.refId, bankId: kept?.bankId || "", transferId: kept?.transferId || "", direction, amount: kept?.amount ?? roundMoney(amount), date: kept?.date || date, replayed: true });
    }
    changed(user);
    ok(res, { id: cashId, bankId, transferId, direction, amount: roundMoney(amount), date });
  });

  // 2.4.3 MM3: Kasa'dan Vergi Ödemesi (B 360 · B 689 / A 100) Kasa'dan düzeltilmez — vergi ve gecikme ayrımı tutarla birlikte değişirdi. Silinir
  // (Silinenler'den geri gelir) ve Vergi Ödemesi'nden doğru tutarla yeniden girilir.
  // 2.5.0 birleşik tur 6 (KULLANICI KARARI 10.11.2026 13:16, S94 = A): Kasa açılışından önce tarihli (yedekten / eski sürümden / Silinenler'den gelen) Vergi Ödemesi
  // aynı tarihle yeniden girilemez (S12: 409 cash-before-opening) — ileti çıkış yolunu söyler: açılış günü / sonrası tarihle yeniden girmek ya da yöneticinin Kasa
  // açılışını öne alması. Açılıştan sonraki Vergi Ödemesi'nin iletisi değişmez.
  const hasTaxColumn = () => Boolean(store.get("SELECT 1 AS found FROM pragma_table_info('cash_entries') WHERE name = 'tax_json'"));
  const assertNotTaxPayment = id => {
    if (!hasTaxColumn()) return;
    const row = store.get("SELECT tax_json AS t, date FROM cash_entries WHERE id = ?", id);
    if (!row?.t) return;
    const opening = cashOpeningDate(store);
    const early = Boolean(opening && row.date && String(row.date) < opening);
    const day = iso => String(iso).split("-").reverse().join(".");
    throw new HttpError(
      409,
      `Bu hareket bir Vergi Ödemesi; Kasa'dan düzeltilmez. Silip Vergi Ödemesi'nden doğru tutarla yeniden girin.${early ? ` Hareket Kasa açılışından (${day(opening)}) önce tarihli: yeniden girerken tarihi Kasa açılış günü ya da sonrası yapın; ödeme gerçekten açılıştan önceyse yönetici Kasa → Açılış Bakiyesi'nin tarihini öne alabilir.` : ""}`,
      { code: "cash-tax-payment", ...(early ? { openingDate: opening, date: String(row.date) } : {}) },
    );
  };
  // 2.5.0 BİRLEŞİK TUR 1 (YB-1): hareket düzeltmesinde iyimser kilit (lib/row-version.mjs; gövdede updatedAt varsa).
  const ENTRY_STALE = { code: "cash-entry-stale", message: "Bu Kasa hareketi siz açtıktan sonra başka biri tarafından değiştirildi; düzeltmeniz kaydedilmedi. Listeyi yenileyip yeniden deneyin." };
  const TWIN_GONE = "Transferin öbür tarafı bulunamadı. Başka biri silmiş olabilir.";
  router.put("/api/workspace/cash/:id", async ({ req, res, params }) => {
    const user = auth.requirePermission(req, "cash.manage");
    // Gövde okunmadan önceki denetimler yalnız erken yanıt içindir (yok / Vergi Ödemesi / kilitli dönem); karar aşağıda işlemin İÇİNDE güncel satırla yinelenir.
    const opened = existing(params.id);
    // 2.5.2 D4a tur 1 — devir satırı koruması (lib/devir/kurallar.mjs; tasarım §4.4 madde 3): devrin yazdığı açılış satırı normal ekrandan değişmez.
    assertNotDevirRow({ devirRun: devirRunOf(store, "cash_entries", opened.id) }, { what: "Bu kasa hareketi", date: opened.date });
    assertNotTaxPayment(opened.id);
    context.period?.assertOpen(opened.date, "Bu kasa hareketi");
    const pairedAtOpen = Boolean(twinOf(opened));
    const body = await readJson(req);
    // 2.5.0 BİRLEŞİK TUR 1 (YB-1, YB-2; routes/accounts.mjs PUT entries ile aynı): Kasa ve banka (K7) denetimleri, açılış kuralları ve Değişiklik Geçmişi'nin
    // "önceki"si yazım işleminin İÇİNDE yeniden okunan güncel hareketten (ve transferde güncel ikiz bacaktan). Önceden isteğin başındaki okuma gövde beklenirken
    // eskiyordu: arada başka kullanıcı aynı hareketi düzeltirse Kasa "Engelle" atlanıyor; hareket silinmişse UPDATE 0 satır, 200 ve Değişiklik Geçmişi'ne sahte
    // "cash.entry.updated" yazılıyordu. Artık silinmişse 404 (BS-3 iletisi; transferin öbür tarafı da) ve hiçbir tablo yazılmaz. Gövdede updatedAt varsa iyimser
    // kilit: hareket form açıldıktan sonra değiştiyse 409.
    const current = []; // bank.post'un "prev"i: prepare güncel satırları koyar (adım 3 ondan sonra okur)
    let step = null;
    const result = bank.post({
      user,
      module: "cash",
      op: "update",
      prev: current,
      requestId: requestIdOf(req, body),
      scope: "cash.entry.update",
      body: { ...body, id: opened.id },
      prepare: () => {
        const previous = existing(opened.id);
        assertRowVersion(body, rowVersion(store, "cash_entries", previous.id), ENTRY_STALE);
        assertNotTaxPayment(previous.id);
        context.period?.assertOpen(previous.date, "Bu kasa hareketi");
        const twin = twinOf(previous);
        if (pairedAtOpen && !twin) throw new HttpError(404, TWIN_GONE);
        // Eski (2.0.16 öncesi) nakit dışı Kasa kaydının yolu değiştirilmez; transferde yön (kind) de sabittir.
        const entry = { ...input({ ...body, method: undefined }), method: previous.method };
        if (previous.transferId && entry.kind !== previous.kind) throw new HttpError(400, "Transferin yönü değiştirilemez; silip yeniden girin.", { code: "transfer-kind" });
        // 2.2.0 İz 1.3: Kasa açılışını düzeltmek yalnız yöneticide (kurallar: assertOpening). Yargıç Y2/Y3: işaret düzeltmeyle değişmez — açıklama ne
        // olursa olsun açılış açılış, sıradan giriş sıradan kalır; açılış çıkışa çevrilmez.
        const openingAfter = !previous.transferId && isCashOpeningId(store, previous.id);
        if (openingAfter) {
          requireOpeningAdmin(user);
          if (entry.kind !== "in") throw new HttpError(400, "Kasa açılışı çıkışa çevrilemez; tutarı ya da tarihi Kasa → Açılış Bakiyesi'nden düzeltin.", { code: "cash-opening-kind" });
        }
        guardChange(previous, entry, body.cashForce === true);
        if (twin) guardChange(twin, { ...twin, amount: entry.amount, date: entry.date }, body.cashForce === true);
        // v2.1.0 Aşama 6: transferin banka bacağının hesabı (Hesap Seçin verilmezse mevcut bağ; bağsız eski transferde tutar ya da tarih değişirse
        // seçim — plan §3.5 kural 4) ve banka yönünde eksi bakiye (K7).
        const bankLeg = previous.transferId ? (previous.method === "bank" ? previous : twin) : null;
        let finRef = bankLeg?.finRef || "";
        let k7 = noGuard;
        if (bankLeg && banking()) {
          const moved = Math.abs(roundMoney(bankLeg.amount) - entry.amount) > 0.004 || bankLeg.date !== entry.date;
          finRef = banking().pickRef({ method: "bank", value: body.bankAccountId, date: entry.date, previous: bankLeg, changed: moved });
          k7 = banking().negative({ refs: [bankLeg.finRef, finRef], date: bankLeg.date < entry.date ? bankLeg.date : entry.date, force: negativeConfirmed(body) });
        }
        if (openingAfter) assertOpening(user, entry, previous.id);
        current.push(previous, ...(twin ? [twin] : []));
        step = { previous, twin, entry, bankLeg, finRef, k7 };
      },
      write: () => {
        const { previous, twin, entry, bankLeg, finRef, k7 } = step;
        k7.capture();
        // Eski (olaysız) satır düzeltilince olay alır; transferin iki bacağı aynı olayda kalır.
        const eventId = bank.eventFor("cash_entries", { ...entry, transfer_id: previous.transferId, event_id: previous.eventId || twin?.eventId || "" });
        store.run("UPDATE cash_entries SET kind = ?, amount = ?, date = ?, description = ?, method = ?, event_id = ?, updated_by = ?, updated_at = ? WHERE id = ?", entry.kind, entry.amount, entry.date, entry.description, entry.method, eventId, user.id, now(), previous.id);
        if (twin) store.run("UPDATE cash_entries SET amount = ?, date = ?, description = ?, event_id = ?, updated_by = ?, updated_at = ? WHERE id = ?", entry.amount, entry.date, entry.description, eventId, user.id, now(), twin.id);
        if (bankLeg && finRef !== bankLeg.finRef) store.run("UPDATE cash_entries SET fin_ref = ? WHERE id = ?", finRef, bankLeg.id);
        audit(user, previous.transferId ? "cash.transfer.updated" : "cash.entry.updated", previous.transferId || previous.id, { previous, ...entry, ...(bankLeg ? { finRef } : {}) });
        return { id: previous.id };
      },
      guard: (outcome, ctx) => step?.k7.guard?.(outcome, ctx),
    });
    step?.k7.prime(result);
    changed(user);
    ok(res, { id: opened.id, ...(result?.replayed ? { replayed: true } : {}) });
  });

  router.delete("/api/workspace/cash/:id", async ({ req, res, params, url }) => {
    const user = auth.requirePermission(req, "cash.manage");
    const previous = existing(params.id);
    // 2.5.2 D4a tur 1 — devir satırı koruması (lib/devir/kurallar.mjs; tasarım §4.4 madde 3): devrin yazdığı açılış satırı normal ekrandan değişmez.
    assertNotDevirRow({ devirRun: devirRunOf(store, "cash_entries", previous.id) }, { what: "Bu kasa hareketi", date: previous.date });
    context.period?.assertOpen(previous.date, "Bu kasa hareketi");
    // 2.2.0 İz 1.3: Kasa açılışını yalnız yönetici siler.
    if (!previous.transferId && isCashOpeningId(store, previous.id)) requireOpeningAdmin(user);
    guardChange(previous, null, url.searchParams.get("cashForce") === "1", "Bu Kasa hareketi silinince");
    const twin = twinOf(previous);
    if (twin) guardChange(twin, null, url.searchParams.get("cashForce") === "1", "Bu transferin öbür tarafı silinince");
    const full = store.get("SELECT id, kind, amount, date, description, method, transfer_id AS transferId, event_id AS eventId, fin_ref AS finRef, is_opening AS isOpening, tax_json AS taxJson, created_by AS createdBy, created_at AS createdAt FROM cash_entries WHERE id = ?", previous.id);
    const twinFull = twin ? store.get("SELECT id, kind, amount, date, description, method, transfer_id AS transferId, event_id AS eventId, fin_ref AS finRef, created_by AS createdBy, created_at AS createdAt FROM cash_entries WHERE id = ?", twin.id) : null;
    // v2.1.0 Aşama 6: kasadan bankaya yatırmanın silinmesi banka hesabını azaltır (K7).
    const bankLeg = [full, twinFull].find(item => item?.method === "bank" && item.finRef);
    const k7 = bankLeg ? banking()?.negative({ refs: [bankLeg.finRef], date: bankLeg.date, force: negativeConfirmed(null, url) }) || noGuard : noGuard;
    // Silme, Silinenler kaydı ve işlem geçmişi tek işlemde (v2.0.26, B5): yarıda kesilirse hiçbiri yazılmaz (önceden hareket
    // silinip Silinenler'e yazılamadan kesinti olursa geri getirilemiyordu). v2.1.0: işlem başlığı "iptal" olur (kopyası kalır);
    // Silinenler'den geri yüklenince aynı olay yeniden etkinleşir.
    bank.post({
      user,
      module: "cash",
      op: "delete",
      prev: [full, twinFull].filter(Boolean),
      guard: k7.guard,
      write: () => {
        k7.capture();
        store.run("DELETE FROM cash_entries WHERE id = ?", previous.id);
        if (twin) store.run("DELETE FROM cash_entries WHERE id = ?", twin.id);
        // Silinenler (v2.0.2): yönetim panelinden geri yüklenebilir. Transferde iki taraf birlikte (payload.twin).
        trash?.add({ kind: "cash", ref: previous.id, title: full.description || (previous.transferId ? "Kasa ↔ Banka Transferi" : "Kasa Hareketi"), payload: { ...full, twin: twinFull }, user });
        audit(user, previous.transferId ? "cash.transfer.deleted" : "cash.entry.deleted", previous.transferId || previous.id, previous);
        return { id: previous.id };
      },
    });
    k7.prime({ id: previous.id });
    changed(user);
    ok(res, { id: previous.id });
  });

  // Eksi bakiye denetimi ayarı (yalnız yönetici: Yönetim → Sistem).
  router.get("/api/admin/negative-policy", async ({ req, res }) => {
    auth.requirePermission(req, "system.manage");
    ok(res, negativePolicy());
  });
  router.put("/api/admin/negative-policy", async ({ req, res }) => {
    const user = auth.requirePermission(req, "system.manage");
    const body = await readJson(req);
    const previous = negativePolicy();
    const next = setNegativePolicy(body);
    audit(user, "cash.negative-policy", "cash", { previous, next });
    ok(res, next);
  });

  // ANLIK DURUM (v2.0.7): Kasa ekranıyla aynı hesap (tek kaynak).
  return { entries, report, balanceAt, summary, guardOut, guardChange, guardRemove, negativePolicy };
}
