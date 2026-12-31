import sys
K='kopya/'
def rep(f,a,b,n=1):
    p=K+f; s=open(p,encoding='utf8',newline='').read(); assert s.count(a)==n,(f,s.count(a),a[:60]); open(p,'w',encoding='utf8',newline='').write(s.replace(a,b))
w=sys.argv[1]
if w=='28':
    f='client/assets/hof-cheques.js'
    rep(f,'''            planSlot.innerHTML = HOF.fieldHtml({ name: "planId", label: "Taksite Say (isteğe bağlı)", type: "select", value: cheque?.planId || "", options:''','''            bondState.planShown = account.id === bondAccount && active.some(plan => plan.id === cheque?.planId);
            planSlot.innerHTML = HOF.fieldHtml({ name: "planId", label: "Taksite Say (isteğe bağlı)", type: "select", value: cheque?.planId || "", options:''')
    rep(f,'''          planSlot.hidden = true;
          planSlot.innerHTML = "";
''','''          planSlot.hidden = true;
          planSlot.innerHTML = "";
          bondState.planShown = false;
          bondState.planAccount = account?.id || "";
''')
    rep(f,'''        if (!payload.planId) delete payload.planId;
''','''        // 2.5.8: kart seçimi görünürken "Hayır" yapıldıysa (ya da başka cari seçildiyse) bağ kalkar; kart listede yoksa (kapalı, okunamadı) sunucudaki bağ olduğu gibi kalır.
        if (!payload.planId) {
          if (core && cheque?.planId && (bondState.planShown || bondState.planAccount !== bondAccount)) payload.planId = "";
          else delete payload.planId;
        }
''')
if w=='16':
    f='server/routes/plans.mjs'
    rep(f,'''    const registeredOn = dateOf(body.registeredOn, "Kayıt tarihi", ownerDay || today());''','''    // 2.5.8: Yeni Borç kartının tarihi borcun (satışın) günüdür — boşsa bugün; carinin kayıt tarihi yalnız mevcut borcu taksitlendiren kartta.
    const covers = body.coversBalance === true || body.coversBalance === "1" || body.coversBalance === "true";
    const registeredOn = dateOf(body.registeredOn, "Kayıt tarihi", (previous || covers ? ownerDay : "") || today());''')
    rep(f,'''    const registeredOn = fixedOn || (account.registeredOn && account.registeredOn <= today() ? account.registeredOn : today());''','''    const registeredOn = fixedOn || (coversBalance && account.registeredOn && account.registeredOn <= today() ? account.registeredOn : today());''')
if w=='06':
    f='server/routes/invoices.mjs'
    rep(f,'''import { isSummaryRow } from "../lib/devir/history.mjs";''','''import { isSummaryRow, pastCardHeld } from "../lib/devir/history.mjs";''')
    rep('server/lib/devir/history.mjs','''/**
 * Devrin yeni yıl işleminde, açılışlar yazıldıktan SONRA''','''/** Kapanmış yılın kilidinde kartın faturasına yazılmış, arşive ayrılmış iadelerin kartta tutulan payı (net: parası geri verilen kısım düşülür): [{ id, date, amount, items }]; yazım sırasıyla. */
export function pastCardHeld(store, accountId, planId) {
  const history = accountId && hasHistory(store) ? readHistory(store, accountId, { tolerant: true }) : null;
  if (!history) return [];
  return history.invoices.filter(row => row.status === "issued" && Number(row.lockMark) === 1 && heldReturn(history, row.id, planId)).map(row => {
    const lines = history.lines.filter(line => line.origin === "invoice" && line.sourceId === row.id);
    const cuts = typeof row.heldCuts === "string" ? JSON.parse(row.heldCuts) : row.heldCuts;
    return { id: row.id, originalId: row.originalId, date: lines[0]?.date || "", amount: roundMoney(lines.reduce((sum, line) => sum + (line.credit || 0) - (line.debit || 0), 0)), ...(Array.isArray(cuts?.[planId]) ? { items: cuts[planId] } : {}) };
  });
}
/**
 * Devrin yeni yıl işleminde, açılışlar yazıldıktan SONRA''')
    rep(f,'''ref = store.get("SELECT archive_id AS a FROM archive_refs WHERE src_table = 'plans' AND src_id = ? AND field = 'invoice_id' AND archive_id <> ''", planId);''','''ref = store.get("SELECT archive_id AS a, doc_date AS day FROM archive_refs WHERE src_table = 'plans' AND src_id = ? AND field = 'invoice_id' AND archive_id <> ''", planId);''')
    rep(f,'''      const bond = bondLockNow();
      const returns = [];
      for (const ret of rows) {''','''      const bond = bondLockNow();
      // 2.5.8 (ET-06): iade de devredilmiş yıldaysa arşivdedir — payı devrin geçmişinden okunur.
      const accountId = store.get("SELECT account_id AS a FROM plans WHERE id = ?", planId)?.a || "";
      const returns = pastCardHeld(store, accountId, planId).filter(ret => ret.originalId === ref.a && ret.amount > 0.005 && underLock(bond, String(ref.day || ""), ret.date)).map(({ originalId, ...ret }) => ret);
      for (const ret of rows) {''')
if w=='06b':
    f='server/routes/invoices.mjs'
    rep('server/lib/devir/history.mjs','''/** Kapanmış yılın kilidinde kartın''','''/** Mevcut Borç kartının (keptCovers) kapanmış yılın kilidinde yazılmış, arşive ayrılmış iadeleri: [{ id, originalId, date }]; asıl faturanın günüyle (originDay). */
export function pastCoverKept(store, accountId, planId) {
  const history = accountId && hasHistory(store) ? readHistory(store, accountId, { tolerant: true }) : null;
  const plansOf = value => (Array.isArray(value) ? value : Object.keys(value || {}));
  const dayOf = id => history.lines.find(line => line.origin === "invoice" && line.sourceId === id)?.date || "";
  return (history?.invoices || []).filter(row => row.kind === "sale_return" && row.status === "issued" && Number(row.lockMark) === 1 && row.keptCovers && plansOf(typeof row.keptCovers === "string" ? JSON.parse(row.keptCovers) : row.keptCovers).includes(planId)).map(row => ({ id: row.id, date: dayOf(row.id), originDay: dayOf(row.originalId) }));
}
/** Kapanmış yılın kilidinde kartın''')
    rep(f,'''pastCardHeld }''','''pastCardHeld, pastCoverKept }''')
    rep(f,'''    if (!rows.length) return "";
    const bond = bondLockNow();
    const hit = rows.find(row => lockAwareOf(row.j)''','''    const bond = bondLockNow();
    const past = pastCoverKept(store, plan.accountId, planId).find(row => underLock(bond, row.originDay, row.date)); // 2.5.8 (ET-06): iade devredilmiş yılda
    if (past) return past.id;
    if (!rows.length) return "";
    const hit = rows.find(row => lockAwareOf(row.j)''')
if w=='16':
    rep(f,'''            const ownerDay = !excelDay && id && !result.created ? store.get("SELECT registered_on AS day FROM accounts WHERE id = ?", id)?.day || "" : "";
            const day = scheduledStart(ownerDay || registeredOn, items);''','''            const day = scheduledStart(registeredOn, items); // 2.5.8: Excel'de tarih yoksa borcun günü yükleme günüdür (ilk vade daha eskiyse o)''')
    rep(f,'''(previous || covers ? ownerDay : "") || today());''','''(previous || covers ? ownerDay : "") || debtDay(body.firstDue));''')
    rep(f,'''    const registeredOn = fixedOn || (coversBalance && account.registeredOn && account.registeredOn <= today() ? account.registeredOn : today());''','''    const registeredOn = fixedOn || (!coversBalance ? debtDay(count > 0 ? firstDue : "") : account.registeredOn && account.registeredOn <= today() ? account.registeredOn : today());''')
    rep(f,'''  function lockedStartReason(start) {''','''  // 2.5.8: tarihi yazılmamış Yeni Borç bugüne yazılır; ilk vade geçmişteyse o güne (vade borçtan önce olamaz).
  const debtDay = firstDue => scheduledStart(today(), isIsoDate(text(firstDue)) ? [{ dueDate: text(firstDue) }] : []);
  function lockedStartReason(start) {''')
    c='client/assets/hof-plans.js'
    rep(c,'''    const syncSource = (account, byUser = false) => {
      lastAccount = account;''','''    // 2.5.8: Mevcut Borç kartının tarihi carinin kayıt tarihi (kişi bir kez kaydolur); Yeni Borç kartınınki borcun günü — bugün, ilk vade geçmişteyse o gün. Kullanıcının yazdığı tarihe dokunulmaz.
    const syncDay = () => {
      const form = document.querySelector(".hof-modal-backdrop.is-visible:last-of-type form") || document;
      const day = form.querySelector('input[name="registeredOn"]');
      if (plan || !day) return;
      const covers = form.querySelector('select[name="source"]')?.value === "balance";
      const first = form.querySelector('input[name="firstDue"]')?.value || "";
      if (!day.dataset.touched) day.value = covers ? lastAccount?.registeredOn || preset?.registeredOn || todayIso() : first >= "2000" && first < todayIso() ? first : todayIso();
      const field = day.closest(".hof-field");
      field.querySelector("span").textContent = covers ? "Kayıt Tarihi" : "Borç Tarihi";
      field.querySelector("small").textContent = covers ? "Kişinin kayıt tarihi (cari kartındakiyle aynı)." : "Borç carinin hesabına bu tarihte yazılır.";
    };
    const syncSource = (account, byUser = false) => {
      applySource(account, byUser);
      syncDay();
    };
    const applySource = (account, byUser) => {
      lastAccount = account;''')
    rep(c,'''            // v2.0.12: kişi bir kez kaydolur — kartın Kayıt Tarihi carinin tarihidir (kullanıcı elle değiştirmediyse).
            const day = form.querySelector('input[name="registeredOn"]');
            if (day && !day.dataset.touched) day.value = (account && account.registeredOn) || preset?.registeredOn || todayIso();
''','')
    rep(c,'''        const items = dialog.querySelector('select[name="items"]');
''','''        dialog.querySelector('input[name="firstDue"]')?.addEventListener("change", syncDay);
        const items = dialog.querySelector('select[name="items"]');
''')
    rep(c,'''<div><dt>Kayıt Tarihi</dt>''','''<div><dt>${plan.coversBalance ? "Kayıt Tarihi" : "Borç Tarihi"}</dt>''')
    rep(c,'''` · kayıt ${esc(HOF.formatDate(plan.registeredOn))}`''','''` · ${plan.coversBalance ? "kayıt" : "borç"} ${esc(HOF.formatDate(plan.registeredOn))}`''')
if w=='28':
    rep(f,'''const bondState = { shown: false, account: bondAccount };''','''const bondState = { shown: false, account: bondAccount, planShown: false, planAccount: bondAccount };''')
