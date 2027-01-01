// 2.5.8 Kapora (docs/devir/2.5.8-TEKLIF-PLANI.md kural 9–11; S-258-44, 51, 55 = A): taksitli satışta faturaya DÜŞEN AVANS — fatura tarihine kadar (o gün dahil) alınmış paradan, fatura taksitsiz ve
// vadesi kendi günü olsaydı ona düşecek tutar. Ölçü borç sırasının kendisidir (lib/obligation-queue.mjs), ikinci bir hesap yoktur: faturanın kendi satırları ve kartı girdiden çıkar, yerine bütünü
// bölünmemiş (vadesi fatura günü) sınırsız bir kart konur; o kartı hangi alınmış para kapatıyor? Hiçbir şey yazılmaz. İlk kayıt ve Düzenle aynı işlevi çağırır.
import { createAccountLines } from "./account-lines.mjs";
import { createObligationInput } from "./obligation-input.mjs";
import { buildObligations } from "./obligation-queue.mjs";

const PROBE = "advance-probe";
const PLAN = "advance-probe-plan";
const LIMIT = 1e12;
const cents = value => Math.round((Number(value) || 0) * 100);
const isMoneyIn = line => Number(line.credit) > 0 && (line.kind === "in" || line.origin === "cheque" || line.origin === "plan");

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
   */
  function creditFor({ accountId, kind, date, dueDate = "", day, exceptId = "", at = "", ownCheques = [] }) {
    const own = isOwn({ exceptId, ownCheques, planId: planOf(exceptId) });
    const moment = at || "9999-12-31T23:59:59.999Z";
    const payable = kind === "purchase";
    const probe = { id: PROBE, origin: "invoice", kind: payable ? "credit" : "debt", sourceId: PROBE, label: "", note: "", method: "", invoiceId: "", date, at: moment, debit: payable ? 0 : LIMIT, credit: payable ? LIMIT : 0 };
    const settle = input().accountSettleInput(accountId, [...linesOf(accountId).filter(line => !own(line)), probe], day, { withDue: true });
    settle.invoices = [...settle.invoices.filter(invoice => invoice.id !== exceptId), { id: PROBE, kind, status: "issued", payable: LIMIT, originalId: "", dueDate: dueDate || date, planId: "", issuedAt: moment, planTotal: 0, schedule: [] }];
    return buildObligations(input().withExtras(settle, input().obligationExtras(accountId, null, { history: "all" }), accountId)).invoices.get(PROBE)?.paid || 0;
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
