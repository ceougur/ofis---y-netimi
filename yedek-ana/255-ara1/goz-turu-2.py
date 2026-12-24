# dk-gider-2 B-1 / B-2 ve dk-devir-2 C-1 / C-2 (24.12.2026): Gider Ödemesi'nin ölçüsü yalnız AÇIK kalemlere bakar (netleşmiş eski çifti yeniden açmaz); kâr payı fiş fiş okunur (karşılığı 519 olan yılındır).
K='/root/destek-ortam/ana-yk/aday9-255/'
def yaz(ad, degisim):
    t=open(K+ad,encoding='utf-8').read()
    for a,b in degisim:
        assert t.count(a)==1,(ad,t.count(a),a[:110]); t=t.replace(a,b)
    open(K+ad,'w',encoding='utf-8').write(t)
yaz('server/lib/obligation-queue.mjs',[
 ('  const moneyLast = item => Boolean(item.line?.debtFirst) && item.kind === "payment";\n',
  '  // Ölçüm satırı (line.measure; yazılmaz — lib/expense-payment.mjs) netleşmeyi geri almaz: birbirini kapatmış iki eski kayıt "açık borç" değildir, açık borcu olmayan caride ölçü 0\'dır.\n'
  '  const moneyLast = item => Boolean(item.line?.debtFirst) && item.kind === "payment";\n'),
 ('    if (mode === "net" && item.left > 0 && freePayment(item) && nettings.length) unnet(item);\n    if (money.length && item.left > 0) meet(item, lists, money);\n',
  '    if (mode === "net" && item.left > 0 && !item.line?.measure && freePayment(item) && nettings.length) unnet(item);\n    if (money.length && item.left > 0) meet(item, lists, money);\n')])
yaz('server/lib/expense-payment.mjs',[
 ('// Ölçüm satırı (yazılmaz): günün bütün kayıtlarından sonra, tutarı sınırsız bir Gider Ödemesi.\n','// Ölçüm satırı (yazılmaz; measure — lib/obligation-queue.mjs): günün bütün kayıtlarından sonra, tutarı sınırsız bir Gider Ödemesi.\n'),
 ('debit: 1e12, credit: 0, debtFirst: true });','debit: 1e12, credit: 0, debtFirst: true, measure: true });'),
 ('''   * Carinin verilen günün SONUNDAKİ açık borcumuz (kuruş): yalnız o güne kadarki satırlar ve mahsuplar; exceptId ödemesi ve onun karşılığı hariç. Ölçü borç sırasının kendisidir: o gün,
   * bütün kayıtlardan sonra yazılan sınırsız bir Gider Ödemesi neyi kapatırdı. Böylece baştan işaretlenen ödeme, işaretsiz girilip hemen işaretlenenle aynı gideri yazar.
''','''   * Carinin verilen günün SONUNDAKİ açık borcumuz (kuruş): yalnız o güne kadarki satırlar ve mahsuplar; exceptId ödemesi ve onun karşılığı hariç. Ölçü borç sırasının kendisidir: o gün,
   * bütün kayıtlardan sonra yazılan sınırsız bir Gider Ödemesi hangi AÇIK kalemleri kapatırdı. Carinin bize olan borcuyla kapanmış borcumuz açık değildir (satış 5.000 + alış 8.000 → 3.000).
'''),
 ('''   * İşaretsiz ödeme bugün işaretlenirse (kuruş): expense = gider yazılacak kısım, received = o zaman borcumuz olarak kalacak alınmış para (ödeme onun hiçbirini kapatmamışsa 0). Ödeme borç
   * sırasına işaretli hâliyle konur: açık borçlara giden kısmı ve kendisinden SONRA alınmış parayla dönmüş kısmı gider değildir (S-PG-3, S-PG-6), kalanı giderdir (S-255-37 = A).
   */
''','''   * İşaretsiz ödeme bugün işaretlenirse (kuruş): expense = gider yazılacak kısım, received = kaydedince borcumuz olarak kalacak alınmış para (ödeme onun hiçbirini kapatmamışsa 0). Ödeme borç
   * sırasına baştan işaretlenmiş gibi konur: açık borçlara giden kısmı ve kendisinden SONRA alınmış parayla dönmüş kısmı gider değildir (S-PG-3, S-PG-6), kalanı giderdir (S-255-37 = A).
   */
'''),
 ('''    const lines = linesOf(accountId).map(line => (line.id === paymentId ? { ...line, date, debit: payMinor / 100, debtFirst: true } : line));
    const result = buildObligations(input().accountInput(accountId, today(), lines));
    const stays = spent(result, paymentId, closure => isMoney(closure) && closure.born <= date);
    const received = stays ? stays + sumOf(result, item => item.side === "payable" && item.kind === "payment") : 0;
    return { expense: Math.max(0, payMinor - spent(result, paymentId, () => true)) + stays, received };
''','''    const all = linesOf(accountId);
    const queueWith = own => buildObligations(input().accountInput(accountId, today(), all.flatMap(line => (line.id === paymentId ? own(line) : [line]))));
    const result = queueWith(line => [{ ...line, date, debit: payMinor / 100, debtFirst: true, measure: true }]);
    const stays = spent(result, paymentId, closure => isMoney(closure) && closure.born <= date);
    const expense = Math.max(0, payMinor - spent(result, paymentId, () => true)) + stays;
    // Cümlenin söylediği, kaydedince ekranda görünecek tutardır: ödeme yalnız borca giden kısmıyla sırada.
    const saved = stays ? queueWith(line => (expense < payMinor ? [{ ...line, date, debit: (payMinor - expense) / 100, debtFirst: true }] : [])) : null;
    return { expense, received: saved ? sumOf(saved, item => item.side === "payable" && item.kind === "payment") : 0 };
''')])
yaz('server/lib/financial-statements.mjs',[
 (''' * Kullanıcının Açılış Eşleştirme'si (ya da Mahsup Fişi) 590'ı borçlandırır (591'i alacaklandırır) ise geçmiş yılın payını kullanmıştır (ör. mali müşavirin 590 → 570 virmanı, kâr dağıtımı): yılın kendi sonucu 590'a ancak
 * kapanışta yazılır. Pay en eski yıldan o kadar azalır — aynı kâr ikinci kez aktarılmaz.
''',''' * Kullanıcının Açılış Eşleştirme'si (ya da Mahsup Fişi) 590'ı borçlandırır (591'i alacaklandırır) ise geçmiş yılın payını kullanmıştır (ör. mali müşavirin 590 → 570 virmanı, kâr dağıtımı): yılın kendi sonucu 590'a ancak
 * kapanışta yazılır. Pay en eski yıldan o kadar azalır — aynı kâr ikinci kez aktarılmaz. Fişler TEK TEK okunur: aynı fişte karşılığı açılış farkı (519) olan tutar, borç da olsa alacak da olsa yılın kârıdır (S-DKDV-1 = B).
'''),
 ('''  const manual = store.all(
    `SELECT l.account, COALESCE(l.sub, '') AS sub, CAST(substr(COALESCE(o.date, v.date), 1, 4) AS INTEGER) AS year, SUM(l.debit_minor - l.credit_minor) AS minor
     FROM ledger_vouchers v JOIN ledger_voucher_lines l ON l.voucher_id = v.id LEFT JOIN ledger_vouchers o ON o.id = v.reversal_of
     WHERE v.date <= ? AND l.account IN ('590', '591') AND COALESCE(o.type, v.type) IN ('opening-match', 'manual') GROUP BY 1, 2, 3 ORDER BY 3, 1, 2`,
    date,
  );
  for (const { account, sub, year, minor } of manual) {
''','''  // Fişin (ters kaydıyla birlikte) 519, 590 ve 591 neti.
  const nets = store.all(
    `SELECT COALESCE(o.id, v.id) AS voucher, CAST(substr(COALESCE(o.date, v.date), 1, 4) AS INTEGER) AS year, l.account, CASE l.account WHEN '519' THEN '' ELSE COALESCE(l.sub, '') END AS sub, SUM(l.debit_minor - l.credit_minor) AS minor
     FROM ledger_vouchers v JOIN ledger_voucher_lines l ON l.voucher_id = v.id LEFT JOIN ledger_vouchers o ON o.id = v.reversal_of
     WHERE v.date <= ? AND l.account IN ('519', '590', '591') AND COALESCE(o.type, v.type) IN ('opening-match', 'manual') GROUP BY 1, 2, 3, 4 ORDER BY 2, 1, 3, 4`,
    date,
  );
  const openingLeft = new Map(nets.filter(row => String(row.account) === "519").map(row => [row.voucher, -Number(row.minor)])); // 519'un karşıladığı 590 / 591 tutarı (borç artı)
  const moved = new Map();
  for (const { voucher, account, sub, year, minor } of nets) {
    if (String(account) === "519") continue;
    const against = openingLeft.get(voucher) || 0;
    const own = Number(minor) > 0 ? Math.max(0, Math.min(Number(minor), against)) : Math.min(0, Math.max(Number(minor), against));
    openingLeft.set(voucher, against - own);
    const key = JSON.stringify([year, account, sub]);
    moved.set(key, { account, sub, year, minor: (moved.get(key)?.minor || 0) + Number(minor) - own });
  }
  for (const { account, sub, year, minor } of [...moved.values()].sort((a, b) => a.year - b.year || String(a.account).localeCompare(String(b.account)) || a.sub.localeCompare(b.sub))) {
''')])
print('tamam')
