# S-255-37 = A, düzeltme turu 1 (B-4, B-6): formun cümlesi sunucunun ölçüsünden. Kullanım: python3 -I alinan-para-2b.py <ağaç>
import sys
K = sys.argv[1] + "/"
def degis(ad, ciftler):
    t = open(K + ad, encoding="utf-8").read()
    for eski, yeni in ciftler:
        assert t.count(eski) == 1, (ad, t.count(eski), eski[:160])
        t = t.replace(eski, yeni)
    open(K + ad, "w", encoding="utf-8").write(t)

degis("server/lib/expense-payment.mjs", [
    ("""   * İşaretsiz ödeme bugün işaretlenirse (kuruş): expense = gider yazılacak kısım, stays = onun cariden alınmış parayı kapatmış olan kısmı (para borcumuz olarak kalır). Ödeme borç sırasına işaretli
   * hâliyle konur: açık borçlara giden kısmı ve kendisinden SONRA alınmış parayla dönmüş kısmı gider değildir (S-PG-3, S-PG-6), kalanı giderdir (S-255-37 = A).
   */""", """   * İşaretsiz ödeme bugün işaretlenirse (kuruş): expense = gider yazılacak kısım, received = o zaman borcumuz olarak kalacak alınmış para (ödeme onun hiçbirini kapatmamışsa 0). Ödeme borç
   * sırasına işaretli hâliyle konur: açık borçlara giden kısmı ve kendisinden SONRA alınmış parayla dönmüş kısmı gider değildir (S-PG-3, S-PG-6), kalanı giderdir (S-255-37 = A).
   */"""),
    ("""    return { expense: Math.max(0, payMinor - spent(result, paymentId, () => true)) + stays, stays };
""", """    const received = stays ? stays + sumOf(result, item => item.side === "payable" && item.kind === "payment") : 0;
    return { expense: Math.max(0, payMinor - spent(result, paymentId, () => true)) + stays, received };
"""),
])
degis("server/routes/accounts.mjs", [
    ("""    const { open, received } = expenses.payableAt(account.id, date);
    ok(res, { date, open: open / 100, received: received / 100 });
""", """    // Düzelt'te kutusu işaretlenen ödeme (payment, amount): kaydedince yazılacak gider ve borcumuz olarak kalacak alınmış para — yazımla aynı ölçü (markableOf).
    const paymentId = text(url.searchParams.get("payment"));
    if (paymentId) {
      if (!store.get("SELECT 1 AS found FROM account_entries WHERE id = ? AND account_id = ? AND kind = 'out' AND source = ''", paymentId, account.id)) throw new HttpError(404, "Hareket bulunamadı.");
      const amount = parseAmount(url.searchParams.get("amount"));
      if (!(amount > 0)) throw new HttpError(400, "Tutar sıfırdan büyük olmalı.", { field: "amount" });
      const { expense, received } = expenses.markableOf(account.id, paymentId, date, Math.round(amount * 100));
      return ok(res, { date, expense: expense / 100, received: received / 100 });
    }
    const { open, received } = expenses.payableAt(account.id, date);
    ok(res, { date, open: open / 100, received: received / 100 });
"""),
])
degis("client/assets/hof-accounts.js", [
    ("""    // Cariden alınmış, geri verilmemiş para açık borç sayılmaz (S-255-37 = A): işaretli ödeme onu kapatmaz, işaretsiz ödeme kapatır. received: ödeme günündeki tutarı (yalnız yeni ödemede
    // okunur); took: Düzelt'te yalnız varlığı bilinir.
    let received = 0;
    const took = (account.ledger || []).some(line => line.credit > 0 && (line.kind === "in" || line.origin === "cheque"));
""", """    // Cariden alınmış, geri verilmemiş para açık borç sayılmaz (S-255-37 = A): işaretli ödeme onu kapatmaz, işaretsiz ödeme kapatır. received: ödeme günündeki tutarı (yeni ödemede).
    let received = 0;
    // Düzelt'te kutusu yeni işaretlenen ödeme: kaydedince yazılacak gider sunucudan ({ key, expense, received }; key: sorulan tarih ve tutar). Yanıt yoksa cümle tutar söylemez.
    let preview = null;
    const previewKey = data => `${data.date}|${formAmount(data.amount)}`;
"""),
    ("""          if (received > 0 && !(open > 0)) return `İşaretlemezseniz ödeme, bu cariden aldığınız ${tlText(received)} borcunuzdan düşer.`;
""", """          if (received > 0 && !(open > 0)) return amount > received ? `İşaretlemezseniz ödemenin ${tlText(received)}'si bu cariden aldığınız paradan düşer, kalan ${tlText(amount - received)} verilen avans yazılır.` : `İşaretlemezseniz ödeme, bu cariden aldığınız ${tlText(received)} borcunuzdan düşer.`;
"""),
    ("""      if (took) return "Açık borcunuzu aşan kısım gider karşılığı yazılır; bu cariden aldığınız para borcunuz olarak kalır.";
      if (amount !== Number(entry.amount) || data.date !== entry.date) return "Açık borcunuzu aşan kısım gider karşılığı yazılır.";
      return entry.avansLeft > 0 ? `Ödemenin ${tlText(entry.avansLeft)}'si gider karşılığı yazılır.` : "Bu ödeme açık borcu kapatmış; gider karşılığı yazılmaz.";
""", """      if (preview?.key !== previewKey(data) || typeof preview.expense !== "number") return "Açık borcunuzu aşan kısım gider karşılığı yazılır.";
      if (!(preview.expense > 0)) return "Bu ödeme açık borcu kapatmış; gider karşılığı yazılmaz.";
      return `Ödemenin ${tlText(preview.expense)}'si gider karşılığı yazılır${preview.received > 0 ? `; bu cariden aldığınız ${tlText(preview.received)} borcunuz olarak kalır` : ""}.`;
"""),
    ("""          sync();
        };
        const sync = () => {
          const data = read(form);
          const known = asked === data.date ? open : undefined;
""", """          sync();
        };
        // Kutusu Düzelt'te işaretlenen ödeme: kutu, tarih ya da yazılması biten tutar değişince bir kez sorulur.
        const askPreview = async () => {
          const data = read(form);
          const key = previewKey(data);
          if (!entry || marked || !data.expense || !visible(data) || preview?.key === key || !HOF.fullDate(data.date) || !(formAmount(data.amount) > 0)) return;
          const mine = (preview = { key });
          try {
            const result = await HOF.api(`/api/workspace/accounts/${encodeURIComponent(account.id)}/open-payable?date=${encodeURIComponent(data.date)}&payment=${encodeURIComponent(entry.id)}&amount=${formAmount(data.amount)}`);
            Object.assign(mine, { expense: Number(result.expense) || 0, received: Number(result.received) || 0 });
          } catch {
            return; // okunamadı: cümle tutar söylemez, kayıt engellenmez
          }
          if (preview === mine) sync();
        };
        const sync = () => {
          const data = read(form);
          const known = asked === data.date ? open : undefined;
"""),
    ("""        form.addEventListener("change", event => {
          if (event.target?.name === "expenseDefault") defaultTouched = true;
          sync();
        });
""", """        form.addEventListener("change", event => {
          if (event.target?.name === "expenseDefault") defaultTouched = true;
          sync();
          askPreview();
        });
"""),
])
