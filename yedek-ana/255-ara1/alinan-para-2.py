# S-255-37 = A, düzeltme turu 1 (bağımsız göz dk-alinan B-1, B-2, B-3): işaretli ödeme önce açık borcu kapatır, alınan parayı en son; ölçüm borç sırasının kendisinden. Kullanım: python3 -I alinan-para-2.py <ağaç>
import sys
K = sys.argv[1] + "/"
def degis(ad, ciftler):
    t = open(K + ad, encoding="utf-8").read()
    for eski, yeni in ciftler:
        assert t.count(eski) == 1, (ad, t.count(eski), eski[:160])
        t = t.replace(eski, yeni)
    open(K + ad, "w", encoding="utf-8").write(t)

degis("server/lib/account-lines.mjs", [
    ("e.devir_role AS devirRole, e.gl_reason AS glReason, ${STOCK_REASON_SQL} AS stockReason FROM account_entries e${scope",
     "e.devir_role AS devirRole, e.gl_reason AS glReason, e.expense_open_minor AS expenseOpen, ${STOCK_REASON_SQL} AS stockReason FROM account_entries e${scope"),
])
degis("server/lib/accounts.mjs", [
    ("      ...(origin === \"account\" && meta.cash && entry.refundOf ? { refundOf: entry.refundOf } : {}),\n",
     "      ...(origin === \"account\" && meta.cash && entry.refundOf ? { refundOf: entry.refundOf } : {}),\n"
     "      // 2.5.5 (S-PG-3, S-255-37 = A): Gider Ödemesi borç sırasında önce açık borçları kapatır, cariden alınmış parayı en son (lib/obligation-queue.mjs).\n"
     "      ...(origin === \"account\" && entry.kind === \"out\" && Number(entry.expenseOpen ?? -1) >= 0 ? { debtFirst: true } : {}),\n"),
])
degis("server/lib/obligation-queue.mjs", [
    ("""  const arrive = item => {
    const lists = againstOf(item);
    const against = lists.length === 1 ? lists[0] : [...lists[0], ...lists[1].filter(other => freeMoney(other))];
    if (against.length) {
      if (mode === "net" && item.due && item.sign < 0) against.sort(""", """  // 2.5.5 (S-PG-3 "önce açık borç kapanır", S-255-37 = A "alınan para borç olarak kalır"): Gider Ödemesi'nin satırı (debtFirst) cariden alınmış parayı, açık borçlar (netleşmesi geri alınanlar dahil)
  // bittikten sonra kapatır. İşaretsiz ödemenin sırası değişmez: en eski kalem, alınan para dahil.
  const moneyLast = item => Boolean(item.line?.debtFirst) && item.kind === "payment";
  const arrive = item => {
    const lists = againstOf(item);
    const all = lists.length === 1 ? lists[0] : [...lists[0], ...lists[1].filter(other => freeMoney(other))];
    const money = moneyLast(item) ? all.filter(other => other.kind === "payment") : [];
    meet(item, lists, money.length ? all.filter(other => other.kind !== "payment") : all);
    if (mode === "net" && item.left > 0 && freePayment(item) && nettings.length) unnet(item);
    if (money.length && item.left > 0) meet(item, lists, money);
    if (item.left > 0) listFor(item, true).push(item);
  };
  function meet(item, lists, against) {
    if (against.length) {
      if (mode === "net" && item.due && item.sign < 0) against.sort("""),
    ("""      for (const list of lists) for (let i = list.length - 1; i >= 0; i -= 1) if (!(list[i].left > 0)) list.splice(i, 1);
    }
    if (mode === "net" && item.left > 0 && freePayment(item) && nettings.length) unnet(item);
    if (item.left > 0) listFor(item, true).push(item);
  };
""", """      for (const list of lists) for (let i = list.length - 1; i >= 0; i -= 1) if (!(list[i].left > 0)) list.splice(i, 1);
    }
  }
"""),
    ("""  Object.defineProperty(result, "closuresOf", { value: closuresOf, enumerable: false, configurable: true });
  if (input.devirLoose)""", """  Object.defineProperty(result, "closuresOf", { value: closuresOf, enumerable: false, configurable: true });
  // 2.5.5: bir ödeme satırının NET geçişte kapattığı kalemler (lib/expense-payment.mjs): [{ kind, born, minor }]; kind "payment" = cariden alınmış para.
  const spentOn = lineId => (net.itemByKey.get(`line:${lineId}`)?.closures || []).map(({ payer, amount }) => ({ kind: payer?.kind || "", born: payer?.born || "", minor: amount }));
  Object.defineProperty(result, "spentOn", { value: spentOn, enumerable: false, configurable: true });
  if (input.devirLoose)"""),
])
degis("server/lib/devir/history.mjs", [
    ("(plan ? line.planId : line.sourceId) || 0, plan ? (line.opening ? 1 : 0) : line.stockReason || 0,",
     "(plan ? line.planId : line.sourceId) || 0, plan ? (line.opening ? 1 : 0) : line.stockReason || (line.debtFirst ? 1 : 0),"),
    ("...(origin === \"stock\" ? { stockReason: extra || \"\" } : {}), ...(target ? { refundOf: target } : {}) };",
     "...(origin === \"stock\" ? { stockReason: extra || \"\" } : extra === 1 ? { debtFirst: true } : {}), ...(target ? { refundOf: target } : {}) };"),
])
degis("server/lib/expense-payment.mjs", [
    ("""  /**
   * Carinin verilen günün SONUNDAKİ açık borcumuz (kuruş): yalnız o güne kadarki satırlar ve mahsuplar; exceptId ödemesi ve onun karşılığı hariç.
   * open: alış faturası, Alacak Yaz, açılış, iade borcu (S-PG-3: ödeme önce bunları kapatır). received: cariden alınmış, geri verilmemiş para (S-255-37 = A: açık borç sayılmaz; işaretli
   * ödeme onu kapatmaz, işaretsiz ödeme kapatır).
   */
  function payableAt(accountId, date, exceptId = "") {
    const lines = linesOf(accountId).filter(line => line.date <= date && line.id !== exceptId && !(line.origin === "expense" && exceptId && line.sourceId === exceptId));
    const settle = input().accountSettleInput(accountId, lines, date);
    settle.offsets = (settle.offsets || []).filter(offset => offset.date <= date);
    const result = buildObligations(input().withExtras(settle, input().obligationExtras(accountId), accountId));
    return { open: sumOf(result, item => item.side === "payable" && item.kind !== "payment"), received: sumOf(result, item => item.side === "payable" && item.kind === "payment") };
  }
""", """  const spent = (result, lineId, wanted) => result.spentOn(lineId).filter(wanted).reduce((sum, closure) => sum + closure.minor, 0);
  const isMoney = closure => closure.kind === "payment";

  /**
   * Carinin verilen günün SONUNDAKİ açık borcumuz (kuruş): yalnız o güne kadarki satırlar ve mahsuplar; exceptId ödemesi ve onun karşılığı hariç. Ölçü borç sırasının kendisidir: o gün,
   * bütün kayıtlardan sonra yazılan sınırsız bir Gider Ödemesi neyi kapatırdı. Böylece baştan işaretlenen ödeme, işaretsiz girilip hemen işaretlenenle aynı gideri yazar.
   * open: alış faturası, Alacak Yaz, açılış, iade borcu (S-PG-3: ödeme önce bunları kapatır). received: cariden alınmış, geri verilmemiş para (S-255-37 = A: açık borç sayılmaz; işaretli
   * ödeme onu kapatmaz, işaretsiz ödeme kapatır).
   */
  function payableAt(accountId, date, exceptId = "") {
    const lines = linesOf(accountId).filter(line => line.date <= date && line.id !== exceptId && !(line.origin === "expense" && exceptId && line.sourceId === exceptId));
    const settle = input().accountSettleInput(accountId, [...lines, { ...PROBE, date }], date);
    settle.offsets = (settle.offsets || []).filter(offset => offset.date <= date);
    const result = buildObligations(input().withExtras(settle, input().obligationExtras(accountId), accountId));
    return { open: spent(result, PROBE.id, closure => !isMoney(closure)), received: spent(result, PROBE.id, isMoney) };
  }
"""),
    ("""  /**
   * Sonradan işaretlenen ödemede gider yazılacak kısım (kuruş): bugün açık kalanı (S-PG-6) + ödeme gününde cariden alınmış parayı kapatan kısmı (S-255-37 = A). Baştan işaretli girilmiş
   * ödemenin karşılığını aşmaz: o günün açık borcu yine önce kapanır.
   */
  function markableOf(accountId, paymentId, date, payMinor) {
    const left = Math.min(payMinor, openAdvanceOf(accountId, paymentId));
    const before = payableAt(accountId, date, paymentId);
    const received = Math.max(0, before.received - payableAt(accountId, date).received);
    return received ? Math.min(left + received, Math.max(left, payMinor - before.open)) : left;
  }
""", """  /**
   * İşaretsiz ödeme bugün işaretlenirse (kuruş): expense = gider yazılacak kısım, stays = onun cariden alınmış parayı kapatmış olan kısmı (para borcumuz olarak kalır). Ödeme borç sırasına işaretli
   * hâliyle konur: açık borçlara giden kısmı ve kendisinden SONRA alınmış parayla dönmüş kısmı gider değildir (S-PG-3, S-PG-6), kalanı giderdir (S-255-37 = A).
   */
  function markableOf(accountId, paymentId, date, payMinor) {
    const lines = linesOf(accountId).map(line => (line.id === paymentId ? { ...line, date, debit: payMinor / 100, debtFirst: true } : line));
    const result = buildObligations(input().accountInput(accountId, today(), lines));
    const stays = spent(result, paymentId, closure => isMoney(closure) && closure.born <= date);
    return { expense: Math.max(0, payMinor - spent(result, paymentId, () => true)) + stays, stays };
  }
"""),
    ("""const cents = value => Math.round((Number(value) || 0) * 100);
const ADVANCE_TYPES""", """const cents = value => Math.round((Number(value) || 0) * 100);
// Ölçüm satırı (yazılmaz): günün bütün kayıtlarından sonra, tutarı sınırsız bir Gider Ödemesi.
const PROBE = Object.freeze({ id: "expense-probe", origin: "account", kind: "out", at: "9999-12-31T23:59:59.999Z", label: "", note: "", method: "cash", sourceId: "", debit: 1e12, credit: 0, debtFirst: true });
const ADVANCE_TYPES"""),
])
degis("server/routes/accounts.mjs", [
    ("payMinor - expenses.markableOf(party.id, previous.id, input.date, payMinor);", "payMinor - expenses.markableOf(party.id, previous.id, input.date, payMinor).expense;"),
    ("""        // A yeni caride yeniden. Kutu sonradan işaretlendiyse K = ödemenin bugün açık kalanı + cariden alınmış parayı kapatan kısmı (S-255-37 = A).
""", """        // A yeni caride yeniden. Kutu sonradan işaretlendiyse K = ödemenin bugün açık kalanı + daha önce alınmış parayı kapatan kısmı (S-255-37 = A; expenses.markableOf).
"""),
])
