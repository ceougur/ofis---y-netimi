import sys,os
K=sys.argv[1]
n=0
def r(f,a,b,count=1):
    global n
    p=os.path.join(K,f); t=open(p,encoding='utf8',newline='').read()
    c=t.count(a)
    if c!=count: print('!!',f,c,a[:90]); return
    open(p,'w',encoding='utf8',newline='').write(t.replace(a,b)); n+=1
INV='client/assets/hof-invoices.js'; RI='server/routes/invoices.mjs'; CH='server/routes/cheques.mjs'
# --- a: yazılar
r(INV,"Serinin son numarasıysa sayaç geri alınır; aradaysa numarada boşluk kalır.","Belgenin numarası kullanılmış sayılır, yeni belgeye verilmez; yalnız entegratöre hiç gitmemiş son e-Belge numarası yeniden kullanılır.")
r(INV,'doc.cancelBlock || "Bütün etkileri geri alınır; numara korunur"','doc.cancelBlock || "Bütün etkileri geri alınır; numara korunur, Ana Defter\'e ters kayıt yazılır"')
r(INV,"çek/senet ve taksit kartı. Numaralar korunur. İadesi olan","çek/senet ve taksit kartı. Numaralar korunur; Ana Defter'de belgelerin kaydı kalır, iptal günüyle ters kayıt yazılır. İadesi olan")
r(CH,"Tutar, cari ve tarih faturadan gelir; değiştirmek için faturayı iptal edin.`","Tutar, cari ve tarih faturadan gelir; değiştirmek için faturayı açıp Düzenle'yi kullanın.`")
r(CH,"tutarı, carisi ve tarihi faturadan gelir. Değiştirmek için faturayı iptal edin.`","tutarı, carisi ve tarihi faturadan gelir. Değiştirmek için faturayı açıp Düzenle'yi kullanın.`")
r('client/assets/hof-core.js',"Ödeme bankadan ya da başka bir kasadan yapıldıysa yolu değiştirin.","Ödeme bankadan ya da kredi kartıyla yapıldıysa ödeme yolunu değiştirin.")
r('server/lib/bank/accounts.mjs',"Önce POS → Bekleyenleri Yeni Hesaba Taşı ile başka bir hesaba taşıyın.","Önce Banka → POS'ta bu POS'un Düzenle'sinden Bağlı Banka Hesabı'nı değiştirin, sonra aynı satırda çıkan Bekleyenleri Yeni Hesaba Taşı'ya basın.")
r('client/assets/hof-stock.js','''const payText = move => (move.pay === "cash" ?''','''const payText = move => (move.pay === "cash" && (move.method || "cash") !== "cash" ? `${HOF.methodLabel(move.method, move.kind === "in" ? "out" : "in")} ile ${move.kind === "in" ? (move.reason === "return" ? "iade edildi" : "ödendi") : move.reason === "preturn" ? "iade alındı" : "tahsil edildi"}` : move.pay === "cash" ?''')
r('server/routes/stock.mjs','''const payText = move => (move.pay === "cash" ?''','''const payText = move => (move.pay === "cash" && (move.method || "cash") !== "cash" ? `${methodLabel(move.method, move.kind === "in" ? "out" : "in")} ile ${move.kind === "in" ? (move.reason === "return" ? "iade edildi" : "ödendi") : move.reason === "preturn" ? "iade alındı" : "tahsil"}` : move.pay === "cash" ?''')
r('client/assets/hof-alerts.js',"`vade ${item.dueText}`","`${/\\(Ödeme Sözü\\)$/.test(item.label || \"\") ? \"söz günü\" : \"vade\"} ${item.dueText}`")
r(CH,"const listed = out.reduce((acc, row) => ({ count: acc.count + 1, amount: roundMoney(acc.amount + row.amount) }), { count: 0, amount: 0 });","const listed = out.reduce((acc, row) => ({ count: acc.count + 1, amount: roundMoney(acc.amount + row.amount), [row.direction]: roundMoney(acc[row.direction] + row.amount) }), { count: 0, amount: 0, in: 0, out: 0 });")
r('client/assets/hof-cheques.js',"evrak · ${esc(money(data.listed.amount))}${data.hasMore","evrak · ${data.listed.in && data.listed.out ? `alınan ${esc(money(data.listed.in))} · verilen ${esc(money(data.listed.out))}` : esc(money(data.listed.amount))}${data.hasMore")
r(CH,"`${data.listed.count} · ${tl(data.listed.amount)}`","`${data.listed.count} · ${data.listed.in && data.listed.out ? `alınan ${tl(data.listed.in)} · verilen ${tl(data.listed.out)}` : tl(data.listed.amount)}`")
r('server/routes/companies.mjs','"Cari Alacak", "Cari Borç", "Gecikmiş Borç", "Stok Değeri"','"Toplam Alacak (Çek / Senet Dahil)", "Toplam Borç (Çek / Senet Dahil)", "Gecikmiş Borç", "Stok Değeri"')
r('server/routes/report-center.mjs','`%${row.rate}`, String(row.count)','`%${row.rate}`, String(row.kind.startsWith("x-") ? -row.count : row.count)')
r(INV,"","",0) if False else None
# --- b: küçük davranış
r('client/assets/hof-core.js','''        form.addEventListener("submit", async event => {
          event.preventDefault();
          error.textContent = "";
          const missing''','''        form.addEventListener("input", () => (error.textContent = ""));
        form.addEventListener("submit", async event => {
          event.preventDefault();
          error.textContent = "";
          const missing''')
r('client/assets/hof-table.js',"previous: current ? current.value : info.value };","...(computed(formula) && !current ? {} : { previous: current ? current.value : info.value }) };")
r('client/assets/hof-bank.js','''if (mode !== "plan" && String(data.valueDate || "").trim()) body.valueDate = data.valueDate;''','''if (mode !== "plan" && String(data.valueDate || "").trim()) body.valueDate = data.valueDate;
          else if (mode === "correct") body.valueDate = data.date; // boşaltılan valör = işlem tarihi''')
r('client/assets/hof-bank.js','''const pick = allowed.find(account => account.id === current) || allowed.find(account => account.kind === "demand") || allowed[0];
        select.innerHTML''','''const loanBank = LOAN_KINDS.has(kind) ? accounts.find(account => account.id === field("loanAccountId")?.value)?.bankName : "";
        const pick = allowed.find(account => account.id === current && !loanBank) || allowed.find(account => loanBank && account.bankName === loanBank) || allowed.find(account => account.id === current) || allowed.find(account => account.kind === "demand") || allowed[0];
        select.innerHTML''')
r('client/assets/hof-accounts.js','''        view.status = "all";
        view.mode = "list";
        if (!modal) open();''','''        Object.assign(view, { status: "all", mode: "list", q: "", type: "", group: "", subgroup: "", balance: "all" });
        if (!modal) open();''')
r('client/assets/hof-boot.js','if (other && press.known.has(other.note)) return send(other.note);','if (other && [...press.known].some(text => plainNote(text) === plainNote(other.note))) return send(other.note);')
r('client/assets/hof-boot.js','  HOF.saveNote = (key, text, seen) => {','  const plainNote = value => String(value ?? "").replace(/\\r\\n/g, "\\n").trim(); // sunucu notu kırparak saklar\n  HOF.saveNote = (key, text, seen, sahip = null) => {')
r('client/assets/hof-boot.js','open: openRecord(), title: HOF.selectedCase?.()?.title || caseKey, seen: base','open: sahip?.open ?? openRecord(), title: sahip?.title ?? (HOF.selectedCase?.()?.title || caseKey), seen: base')
r('client/assets/hof-boot.js','HOF.saveNote(caseKey, `${other}\\n${press.text}`, other);','HOF.saveNote(caseKey, `${other}\\n${press.text}`, other, press);')
r('client/assets/hof-boot.js','title: "Bu Kaydın Notu Değişti"','title: openRecord() === press.open ? "Bu Kaydın Notu Değişti" : "Kaydın Notu Değişti"')
r('client/assets/hof-plans.js','<small>${esc(String(row.__sheet || "").trim())}</small>','<small>${esc([String(row.__sheet || "").trim(), HOF.workspace?.extractPhones?.(Object.entries(row).filter(([name]) => !name.startsWith("__")).map(([, cell]) => cell).join(" · "))?.[0]].filter(Boolean).join(" · "))}</small>')
r('client/assets/hof-cheques.js','''const active = (detail.plans || []).filter(plan => plan.status === "active");''','''const active = (detail.plans || []).filter(plan => plan.status === "active" || (cheque?.planId && plan.id === cheque.planId));''')
r('client/assets/hof-cheques.js','`${plan.name} · kalan ${money(plan.totals.remaining)}','`${plan.name}${plan.status === "active" ? "" : " · Kapatılmış Kart"} · kalan ${money(plan.totals.remaining)}')
# makbuz no
r(CH,"function applyEffects(user, cheque, planned, { first = null } = {}) {","function applyEffects(user, cheque, planned, { first = null, receipt = null } = {}) {")
r(CH,"const receiptNo = plans()?.receiptSeq ? plans().receiptSeq() : null;","const receiptNo = receipt ?? (plans()?.receiptSeq ? plans().receiptSeq() : null);")
r(CH,"        revertEffects(oldEffects, user);\n        const cheque = { ...previous, ...input };","        const receipt = oldEffects.filter(effect => effect.table === \"plan_entries\" && effect.op === \"insert\").map(effect => store.get(\"SELECT receipt_no AS no FROM plan_entries WHERE id = ?\", effect.id)?.no).find(Boolean) ?? null; // verilmiş makbuzun numarası değişmez\n        revertEffects(oldEffects, user);\n        const cheque = { ...previous, ...input };")
r(CH,"note: noteFor(cheque, kind) })) : [];\n        // Faturayla","note: noteFor(cheque, kind) }), { receipt }) : [];\n        // Faturayla")
# ciro yazanı
r(RI,"const firstMove = store.get(\"SELECT created_at AS at, created_by AS by FROM account_entries WHERE source = 'invoice'","const oldEndorsed = new Set(store.all(\"SELECT cheque_id AS id FROM cheque_events WHERE invoice_id = ? AND kind = 'endorse'\", existing.id).map(item => item.id));\n      const firstMove = store.get(\"SELECT created_at AS at, created_by AS by FROM account_entries WHERE source = 'invoice'")
r(RI,"sameReturn, first, firstMove });","sameReturn, first, firstMove, oldEndorsed });")
r(RI,"date: doc.date, invoiceId, note: number, first });\n        touched.cheques.chequeIds.push(endorsed.id);","date: doc.date, invoiceId, note: number, first: oldEndorsed?.has(item.id) ? first : null });\n        touched.cheques.chequeIds.push(endorsed.id);")
# büyük defter
r('server/routes/reports-defter.mjs','adlar.get(satir.party) || "",\n            satir.borcMinor','adlar.get(satir.party || satir.maddeParty) || "",\n            satir.borcMinor')
r('server/routes/reports-defter.mjs','satirlar.map(satir => satir.party).filter(Boolean)','satirlar.map(satir => satir.party || satir.maddeParty).filter(Boolean)')
# mahsup adı
r(RI,"    const ids = (closers || []).filter(item => String(item.id || \"\").startsWith(\"plan-entry:\")","    closers = (closers || []).map(item => {\n      if (item.mode !== \"offset\" || !String(item.id || \"\").startsWith(\"offset:\")) return item;\n      const offset = store.get(\"SELECT invoice_id AS invoiceId, counter_type AS counterType, counter_id AS counterId FROM invoice_offsets WHERE id = ?\", item.id.slice(7));\n      return offset?.counterType === \"invoice\" && offset.counterId === rowId ? { ...item, label: offsetLabel({ ...offset, counterId: offset.invoiceId }) } : item; // karşı belgenin kartında asıl belgenin adı\n    });\n    const ids = (closers || []).filter(item => String(item.id || \"\").startsWith(\"plan-entry:\")")
r(RI,"function numberedClosers(closers) {","function numberedClosers(closers, rowId = \"\") {")
r(RI,"closers: numberedClosers(returnInstallmentClosers(row, shaped.closers)),","closers: numberedClosers(returnInstallmentClosers(row, shaped.closers), row.id),")
# ciro çeki formda
r(INV,"      portfolio: null,\n      busy: false,","      portfolio: modify?.payment?.endorse?.length ? (modify.cheques || []).filter(item => modify.payment.endorse.includes(item.id)) : null,\n      busy: false,")
# KDV mahsubu uyarısı
r(RI,"  function docWarnings(doc) {\n    const out = [];\n","  function docWarnings(doc, edited = null) {\n    const out = [];\n    // Mahsubu yapılmış ayın KDV'si değişiyorsa kaydetmeden önce söylenir (mahsup kendiliğinden değişmez).\n    const vatOf = (month, kind, vat) => (vatOffsetActive(month) && vat > 0.004 ? { month, kind, vat } : null);\n    const after = vatOf(vatMonthOf({ kind: doc.kind, vatPeriod: doc.vatPeriod || \"\", issueDate: doc.date }), doc.kind, c2(doc.money.vat));\n    const before = edited ? vatOf(vatMonthOf(edited), edited.kind, Number(edited.tryVat) || 0) : null;\n    if (JSON.stringify(after) !== JSON.stringify(before)) {\n      const months = [...new Set([before?.month, after?.month].filter(Boolean))].sort();\n      out.push(`${monthNames(months)} KDV mahsubu yapılmış. Kaydederseniz o ayın KDV'si değişir, mahsup eski tutarla kalır; kayıttan sonra Raporlar › KDV Özeti › KDV Mahsup Fişi Oluştur'da mahsubu geri alıp yeniden yapın.`);\n    }\n")
r(RI,"warnings: docWarnings(doc),","warnings: docWarnings(doc, edited ? invoiceRow(edited.id) : null),")
# aynı no'lu çek
r(CH,'''    const twin = store.get(
      "SELECT id FROM cheques WHERE deleted_at IS NULL AND serial_no = ? AND direction = ? AND instrument = ? AND bank = ? COLLATE NOCASE AND id <> ?",
      input.serialNo, input.direction, input.instrument, input.bank, exceptId,
    );''','''    // Verilen çekte banka adı hesaptan gelir; hesabın adı değişmiş olabilir: aynı hesabın aynı no'lu çeki de aynı çektir.
    const twin = store.get(
      "SELECT id FROM cheques WHERE deleted_at IS NULL AND serial_no = ? AND direction = ? AND instrument = ? AND (bank = ? COLLATE NOCASE OR (? <> '' AND instrument = 'cheque' AND bank_account_id = ?)) AND id <> ?",
      input.serialNo, input.direction, input.instrument, input.bank, input.bankAccountId || "", input.bankAccountId || "", exceptId,
    );''')
# kart borcunu aşan ödeme (yalnız ekran sorusu)
r('client/assets/hof-bank.js','''          const result = await withConfirms(send);
          afterWrite();''','''          if (mode === "create" && kind === "card_payment") {
            const target = accounts.find(account => account.id === data.cardAccountId);
            const debt = Math.max(0, -Number(target?.balanceMinor || 0));
            const over = previewMinor(data.amount) - debt;
            if (target && over > 0 && !(await HOF.confirm({ title: "Kart Borcundan Fazla Ödeme", message: `${accountOption(target).label} kartının borcu ${fmt(debt)}. Ödeme kaydedilirse ${fmt(over)} kartta alacak olarak kalır.`, confirmLabel: "Yine de Kaydet", cancelLabel: "Vazgeç" }))) return true;
          }
          const result = await withConfirms(send);
          afterWrite();''')
print('uygulanan',n)
