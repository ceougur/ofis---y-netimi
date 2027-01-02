// 2.5.8 Kapora (docs/devir/2.5.8-TEKLIF-PLANI.md kural 9–11; S-258-44, 51, 55 = A): taksitli satışta faturaya DÜŞEN AVANS — fatura tarihine kadar (o gün dahil) alınmış paradan, fatura taksitsiz ve
// vadesi kendi günü olsaydı ona düşecek tutar. Ölçü borç sırasının kendisidir (lib/obligation-queue.mjs), ikinci bir hesap yoktur: faturanın kendi satırları ve kartı girdiden çıkar, yerine bütünü
// bölünmemiş (vadesi fatura günü) sınırsız bir kart konur; o kartı hangi alınmış para kapatıyor? Hiçbir şey yazılmaz. İlk kayıt ve Düzenle aynı işlevi çağırır.
import { createAccountLines } from "./account-lines.mjs";
import { createObligationInput } from "./obligation-input.mjs";
import { buildObligations, isNoteLine } from "./obligation-queue.mjs";
import { addDays } from "./offer-input.mjs";

const PROBE = "advance-probe";
const PLAN = "advance-probe-plan";
const LIMIT = 1e12;
const cents = value => Math.round((Number(value) || 0) * 100);
const isMoneyIn = line => Number(line.credit) > 0 && (line.kind === "in" || line.origin === "cheque" || line.origin === "plan");
const isMoneyOut = line => Number(line.debit) > 0 && (line.kind === "out" || line.origin === "cheque" || line.origin === "plan");

export function createInvoiceAdvance({ store }) {
  let inputs = null;
  let accountLines = null;
  const input = () => (inputs ||= createObligationInput({ store }));
  const linesOf = accountId => input().ledgerLines({ ids: [accountId], plans: (accountLines ||= createAccountLines({ store })).ledgerPlansOf([accountId]) }).get(accountId) || [];

  const isOwn = ({ exceptId = "", ownCheques = [], planId = "" }) => {
    const cheques = new Set(ownCheques);
    return line => Boolean(exceptId) && ((line.origin === "invoice" && line.sourceId === exceptId) || (line.origin === "cheque" && cheques.has(line.sourceId)) || (Boolean(planId) && line.planId === planId));
  };
  const planOf = exceptId => (exceptId ? store.get("SELECT plan_id AS planId FROM invoices WHERE id = ?", exceptId)?.planId || "" : "");
  /**
   * S-258-92: cariden alınmış (alışta cariye verilmiş) paranın bu belgeyi kapatacak kısmı, TL — "Kalanın Tamamını …" bunu yeniden istemez. Ölçü yine borç sırasıdır: belge sınırsız olsaydı var olan
   * kayıtlar ne kadarını kapatırdı? Fatura gününden sonra yazılmış para da sayılır. Karşı yönün borcu avans değildir (satış ile alış yalnız Mahsup Et ile kapanır).
   * S-258-111 = A — owed: müşterinin Alacak Yaz / açılış alacağından (tedarikçide Borç Yaz / açılış borcu) belgeye kalan kısım. Belgeyi kendiliğinden kapatmaz (Mahsup Et ister) ama bakiyeyi kapatır: borç
   * sırasının bakiye görünümünde belgeye, karşı yönün belgesi dışında ulaşandan avans düşülür. toOffset: onun henüz bu belgeye mahsup edilmemiş kısmı.
   * offset: düzenlenen faturaya karşı yönün faturasıyla yapılmış Mahsup Et; kayıttan sonra da yerinde kalır. Alacak Yaz / Borç Yaz satırıyla yapılmış olanı da bu faturanındır: satırın o kısmı sıraya
   * girmez (eski borca sayılmaz), owed'a eklenir. Dönüş: { credit, owed, toOffset, offset }.
   */
  function creditFor({ accountId, accountType = "", kind, total = 0, date, dueDate = "", day, exceptId = "", at = "", ownCheques = [], cash = null, earlier = false }) {
    const own = isOwn({ exceptId, ownCheques, planId: planOf(exceptId) });
    const payable = kind === "purchase";
    const ledger = linesOf(accountId);
    const covered = exceptId && !earlier && ledger.some(line => line.origin === "plan" && (line.coverDebt === exceptId || line.coverBase?.[exceptId]));
    if (covered) {
      const before = creditFor({ accountId, accountType, kind, date, dueDate, day, exceptId, at, ownCheques, earlier: true }).credit;
      return creditWithCard({ accountId, accountType, payable, total, date, dueDate: dueDate || date, day, exceptId, at, before, cash, own, ledger });
    }
    const lines = ledger.filter(line => !own(line) && !(earlier && line.at > at));
    // S-258-124: belgeden önce yazılmış para, o an açık duran borcundur; belgeye ondan artanı kalır (bugün ödenen taksit avans değildir). Aynı günde borç paradan önce sayıldığı için belge, kendisinden önce
    // yazılmış son paranın ertesi günü yazılmış gibi ölçülür. Belgenin gününde ya da sonra parayla geri verilen kısım da böylece avans sayılmaz.
    const isBack = line => line.origin === "account" && line.kind === (payable ? "in" : "out");
    const isEarlier = line => (payable ? isMoneyOut(line) : isMoneyIn(line)) && !(at && line.at > at);
    const last = lines.filter(line => line.date >= date && (isBack(line) || isEarlier(line))).map(line => line.date).sort().at(-1);
    const moment = (!last && at) || "9999-12-31T23:59:59.999Z";
    const probe = { id: PROBE, origin: "invoice", kind: payable ? "credit" : "debt", sourceId: PROBE, label: "", note: "", method: "", invoiceId: "", date: last ? addDays(last, 1) : date, at: moment, debit: payable ? 0 : LIMIT, credit: payable ? LIMIT : 0 };
    const settle = input().accountSettleInput(accountId, [...lines, probe], day, { withDue: true });
    settle.invoices = [...settle.invoices.filter(invoice => invoice.id !== exceptId), { id: PROBE, kind, status: "issued", payable: LIMIT, originalId: "", dueDate: dueDate || date, planId: "", issuedAt: moment, planTotal: 0, schedule: [] }];
    // Düzenlenen faturaya bağlanmış para yine onundur.
    if (exceptId) for (const [lineId, invoiceId] of settle.links) if (invoiceId === exceptId) settle.links.set(lineId, PROBE);
    const sum = (list, of) => list.reduce((total, row) => total + of(row), 0);
    const side = payable ? "debit" : "credit";
    const kept = exceptId ? settle.offsets.filter(row => row.counterType === "entry" && row.invoiceId === exceptId) : [];
    const keptOf = id => sum(kept.filter(row => row.counterId === id), row => cents(row.amount));
    if (kept.length) {
      settle.lines = settle.lines.map(line => (keptOf(line.id) ? { ...line, [side]: (cents(line[side]) - keptOf(line.id)) / 100 } : line));
      settle.offsets = settle.offsets.filter(row => !kept.includes(row));
    }
    const full = input().withExtras(settle, input().obligationExtras(accountId, null, { history: "all" }), accountId);
    const result = buildObligations(full);
    const credit = result.invoices.get(PROBE)?.paid || 0;
    const offset = exceptId ? sum((full.offsets || []).filter(row => row.counterType === "invoice" && [row.invoiceId, row.counterId].includes(exceptId)), row => cents(row.amount)) : 0;
    const mine = sum(kept, row => cents(row.amount));
    if (accountType !== (payable ? "supplier" : "customer")) return { credit, owed: 0, toOffset: 0, offset: (offset + mine) / 100 };
    const notes = full.lines.filter(line => isNoteLine(line, payable ? "debt" : "credit") && !full.discounts?.has(String(line.id)));
    const room = sum(notes, line => cents(line[side]) - sum((full.offsets || []).filter(row => row.counterType === "entry" && row.counterId === line.id), row => cents(row.amount)));
    const reached = sum(result.closuresOf(`inv:${PROBE}`, payable).filter(closure => closure.type !== "alis"), closure => closure.minor);
    const toOffset = Math.max(0, Math.min(room, reached - cents(credit)));
    return { credit, owed: (toOffset + mine) / 100, toOffset: toOffset / 100, offset: offset / 100 };
  }
  /** Cariye geri verilen para (isRefund) ondan önce yazılmış karşılığından düşülür, en yenisinden başlayarak: önce Alacak Yaz, sonra cariden, sonra karttan / çekle alınan. Artanı yerinde kalır. */
  function refunded(lines, { side, isRefund, onDebt, sources, tied }) {
    const other = side === "credit" ? "debit" : "credit";
    const left = new Map(lines.map(line => [line.id, cents(line[side]) - tied(line)]));
    const later = (a, b) => (a.date === b.date ? String(a.at).localeCompare(String(b.at)) : a.date < b.date ? -1 : 1);
    const given = new Map();
    for (const back of lines.filter(isRefund).sort(later)) {
      const asked = cents(back[other]) - onDebt(back);
      let minor = asked;
      for (const source of sources)
        for (const line of lines.filter(row => source(row) && later(row, back) < 0).sort(later).reverse()) {
          const part = Math.min(minor, Math.max(0, left.get(line.id)));
          left.set(line.id, left.get(line.id) - part);
          given.set(line.id, (given.get(line.id) || 0) + part);
          minor -= part;
        }
      given.set(back.id, asked - minor);
    }
    return lines.map(line => (given.get(line.id) ? { ...line, [isRefund(line) ? other : side]: (cents(line[isRefund(line) ? other : side]) - given.get(line.id)) / 100 } : line)).filter(line => !given.get(line.id) || cents(line.debit) || cents(line.credit));
  }
  /**
   * creditFor, kartı ondan sonra açılmış (Mevcut Borç) faturada: fatura kartından ayrılırsa kart başka borca sayılır. Bu yüzden kartıyla yerinde, yeni tutarıyla (total) ölçülür: kaydedilseydi açığı
   * ne kalırdı? Kendi peşini (own) yerindedir, düşülmez. before: faturadan önce yazılmış paradan o gün artan; fazlası eski borcundur (S-258-124). Cariye geri verilen para hiç alınmamış
   * gibi ölçülür (refunded). cash: formda duran peşin; kayıtlıdan azsa boşalan yere öbür para girer. Alacak Yaz'ın payı, aynı satırlar alınmış para olsaydı kapanacak fazlası; taksit indirimininki
   * kartın gösterilen payıdır (noted).
   */
  function creditWithCard({ accountId, accountType, payable, total, date, dueDate, day, exceptId, at, before, cash, own, ledger }) {
    const extras = input().obligationExtras(accountId, null, { history: "all" });
    const isMoney = payable ? isMoneyOut : isMoneyIn;
    const sum = (list, of) => list.reduce((minor, row) => minor + of(row), 0);
    const measure = given => {
      const settle = input().accountSettleInput(accountId, given, day, { withDue: true });
      settle.invoices = settle.invoices.map(invoice => (invoice.id === exceptId ? { ...invoice, payable: total, dueDate } : invoice));
      const full = input().withExtras(settle, extras, accountId);
      const result = buildObligations(full);
      const state = result.invoices.get(exceptId) || {};
      return { full, result, closers: state.closers || [], paid: cents(state.paid), noted: cents(state.noted) };
    };
    const side = payable ? "debit" : "credit";
    const ownCash = sum(ledger.filter(line => own(line) && isMoney(line)), line => cents(line[side]));
    let spare = cash === null ? 0 : Math.max(0, ownCash - cents(cash));
    const resized = ledger.map(line => {
      if (!own(line)) return line;
      if (line.kind === (payable ? "credit" : "debt")) return { ...line, [payable ? "credit" : "debit"]: total };
      const less = isMoney(line) ? Math.min(spare, cents(line[side])) : 0;
      spare -= less;
      return less ? { ...line, [side]: (cents(line[side]) - less) / 100 } : line;
    });
    const isNote = line => isNoteLine(line, payable ? "debt" : "credit") && !full.discounts?.has(String(line.id));
    const { full, result } = measure(resized);
    // Ödemenin ona olan borcumuzu (alış, iade) kapatan kısmı geri verilen para değildir; Alacak Yaz ile karşılaşan kısmı geri verilendir.
    const onDebt = line => {
      const onNotes = sum(resized.filter(isNote).flatMap(note => [false, true].flatMap(reverse => result.closuresOf(`line:${note.id}`, reverse))).filter(closure => closure.lineId === line.id), closure => closure.minor);
      return Math.max(0, sum(result.spentOn(line.id).filter(closure => closure.kind !== "payment"), closure => closure.minor) - onNotes);
    };
    const lines = refunded(resized.filter(line => !own(line) || !isMoney(line) || cents(line[side]) > 0), {
      side,
      isRefund: line => line.origin === "account" && line.kind === (payable ? "in" : "out") && line.date >= date,
      onDebt,
      sources: [isNote, line => !own(line) && isMoney(line) && line.origin === "account", line => !own(line) && isMoney(line)],
      tied: line => sum((full.offsets || []).filter(row => row.counterType === "entry" && row.counterId === line.id), row => cents(row.amount)),
    });
    const { closers, paid } = measure(lines);
    const offsetOf = type => sum((full.offsets || []).filter(row => row.counterType === type && (row.invoiceId === exceptId || (type === "invoice" && row.counterId === exceptId))), row => cents(row.amount));
    const [offset, mine] = [offsetOf("invoice"), offsetOf("entry")];
    const rest = Math.max(0, paid - offset - mine - sum(lines.filter(line => own(line) && isMoney(line)), line => cents(line[side])));
    const byId = new Map(ledger.map(line => [line.id, line]));
    const early = sum(closers.filter(closer => { const line = byId.get(closer.id); return line && !own(line) && isMoney(line) && at && line.at <= at; }), closer => cents(closer.amount));
    const credit = Math.max(0, rest - Math.max(0, early - cents(before))) / 100;
    if (accountType !== (payable ? "supplier" : "customer")) return { credit, owed: 0, toOffset: 0, offset: (offset + mine) / 100 };
    const asMoney = measure(lines.map(line => (isNote(line) ? { ...line, kind: payable ? "out" : "in" } : line)));
    const toOffset = Math.max(0, asMoney.paid - paid);
    return { credit, owed: (toOffset + mine + asMoney.noted) / 100, toOffset: toOffset / 100, offset: offset / 100 };
  }
  /**
   * Dönüş: { reached: faturaya ulaşan para (kuruş; çağıran fatura toplamı − peşin ile sınırlar), received: o güne kadar alınmış para satırları }. exceptId: düzenlenen fatura (kendi satırları, peşini, çeki ve kartı sayılmaz); at: onun defterdeki ilk anı (sırası değişmesin; '' = günün sonu);
   * ownCheques: onun evrakının kimlikleri; openDue: taksitsiz (açık hesap) faturanın vadesi — o fatura borç sırasında taksitli gibi önce kendi günüyle değil vadesiyle durur.
   */
  function advanceFor({ accountId, date, exceptId = "", at = "", ownCheques = [], openDue = "" }) {
    const own = isOwn({ exceptId, ownCheques, planId: planOf(exceptId) });
    const lines = linesOf(accountId).filter(line => !own(line) && !(line.date > date && isMoneyIn(line)));
    const moment = at || "9999-12-31T23:59:59.999Z";
    const base = { label: "", note: "", method: "", invoiceId: "", date, at: moment, debit: 0, credit: 0 };
    const probe = [
      { ...base, id: PROBE, origin: "invoice", kind: "debt", sourceId: PROBE, debit: LIMIT },
      ...(openDue ? [] : [{ ...base, id: `plan:${PLAN}`, origin: "plan", planId: PLAN, kind: "plan", covers: true, coverTotal: LIMIT, coverGross: LIMIT, coverSource: "", coverSale: "" }]),
    ];
    const settle = input().accountSettleInput(accountId, [...lines, ...probe], date, { withDue: true });
    settle.invoices = [...settle.invoices.filter(invoice => invoice.id !== exceptId), { id: PROBE, kind: "sale", status: "issued", payable: LIMIT, originalId: "", dueDate: openDue || date, planId: openDue ? "" : PLAN, issuedAt: moment, planTotal: openDue ? 0 : LIMIT, schedule: [] }];
    // Bu faturaya kurulmuş bağ taksitli faturada yok sayılır (borç sırasının kendi kuralı): para carinin sırasına döner.
    if (exceptId) for (const [lineId, invoiceId] of settle.links) if (invoiceId === exceptId) settle.links.delete(lineId);
    const result = buildObligations(input().withExtras(settle, input().obligationExtras(accountId, null, { history: "all" }), accountId));
    const key = openDue ? `inv:${PROBE}` : `plan:${PLAN}:rest`;
    const [rest] = result.items.filter(item => item.key === key);
    const closed = rest ? cents(rest.amount) - cents(rest.remaining) : 0;
    const paidBy = result.closuresOf(key).filter(closure => closure.kind === "payment" && closure.type === "tahsilat");
    const reached = Math.min(closed, paidBy.reduce((sum, closure) => sum + closure.minor, 0));
    // Formun cümlesi (S-258-56): son günlerde alınan paranın ne kadarı bu faturaya kalıyor.
    const received = lines.filter(line => line.date <= date && isMoneyIn(line)).map(line => ({ date: line.date, minor: cents(line.credit), here: paidBy.reduce((sum, closure) => sum + (closure.lineId === line.id ? closure.minor : 0), 0) }));
    return { reached, received };
  }
  return { advanceFor, creditFor };
}
