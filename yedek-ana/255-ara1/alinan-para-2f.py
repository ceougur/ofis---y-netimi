# S-255-37 = A, düzeltme turu 1: form testleri ve ekran senaryosu. Kullanım: python3 -I alinan-para-2f.py <ağaç>
import sys
K = sys.argv[1] + "/"
def degis(ad, ciftler):
    t = open(K + ad, encoding="utf-8").read()
    for eski, yeni in ciftler:
        assert t.count(eski) == 1, (ad, t.count(eski), eski[:160])
        t = t.replace(eski, yeni)
    open(K + ad, "w", encoding="utf-8").write(t)

degis("test/gider-formu-255.test.mjs", [
    ("""/** İstemciyi kurar. cari: kartın yanıtı; acik: tarih → açık borç (sayı ya da { ms, open, received }); yanit: kayıt yanıtına eklenen alanlar; onay: soruya verilen yanıtlar. */
function istemci({ cari = {}, acik = {}, yanit = {},""", """/**
 * İstemciyi kurar. cari: kartın yanıtı; acik: tarih → açık borç (sayı ya da { ms, open, received }); onizle: "tarih|tutar" → Düzelt'te işaretlenecek ödemenin gideri (sayı ya da
 * { ms, expense, received }); yanit: kayıt yanıtına eklenen alanlar; onay: soruya verilen yanıtlar.
 */
function istemci({ cari = {}, acik = {}, onizle = {}, yanit = {},"""),
    ("""        const date = new URL(url, "http://x").searchParams.get("date");
        kayit.istek.push({ url, date });
""", """        const q = new URL(url, "http://x").searchParams;
        const date = q.get("date");
        if (q.get("payment")) {
          const anahtar = `${date}|${q.get("amount")}`;
          kayit.onizleme.push(`${q.get("payment")} ${anahtar}`);
          const deger = onizle[anahtar] ?? new Error("beklenmeyen ön okuma");
          await bekle(deger.ms || 0);
          if (deger instanceof Error) throw deger;
          return { date, expense: deger.expense ?? deger, received: deger.received ?? 0 };
        }
        kayit.istek.push({ url, date });
"""),
    ("const kayit = { istek: [], soru: [], bildirim: [], evrak: [], form: null };", "const kayit = { istek: [], onizleme: [], soru: [], bildirim: [], evrak: [], form: null };"),
    ("""    assert.deepEqual(c.sorulan(), [], "düzeltmede açık borç sorulmaz");
""", """    assert.deepEqual([c.sorulan(), c.kayit.onizleme], [[], []], "düzeltmede açık borç sorulmaz");
"""),
    ("""    f.yaz("amount", "3.000");
    assert.equal(f.gorunur("expense"), false);
  });
  test("YENİ: gider satırı ile""", """    f.yaz("amount", "3.000");
    assert.equal(f.gorunur("expense"), false);
    // İşaretsiz ödeme alınan parayı aşarsa artanı avanstır; cümle ikisini de söyler (bağımsız göz B-6).
    f.yaz("expense", false);
    f.yaz("date", "2026-11-05");
    await bekle(5);
    f.yaz("amount", "70.000");
    assert.equal(f.satir("data-expense-note"), "İşaretlemezseniz ödemenin 50.000,00 TL'si bu cariden aldığınız paradan düşer, kalan 20.000,00 TL verilen avans yazılır.");
  });
  test("YENİ: gider satırı ile"""),
    ("""  test("DÜZELT, işaretsiz kayıt: kutu işaretlenince ödemenin BUGÜNKÜ avansı; tutar ya da tarih değişince genel cümle (hücre 4)", async () => {
    const satir = async (entry, degis = {}) => {
      const f = await istemci({ cari: { entries: [entry] } }).ac("out", "aentry-1");
      assert.equal(f.satir("data-expense-note"), "", "işaretlenmeden satır yok");
      f.yaz("expense", true);
      for (const [ad, deger] of Object.entries(degis)) f.yaz(ad, deger);
      return f.satir("data-expense-note").split(" | ")[0];
    };
    const kayit = odeme({ amount: 5000, avansLeft: 1000 });
    assert.equal(await satir(kayit), "Ödemenin 1.000,00 TL'si gider karşılığı yazılır.");
    assert.equal(await satir(kayit, { amount: "6.000" }), "Açık borcunuzu aşan kısım gider karşılığı yazılır.");
    assert.equal(await satir(kayit, { date: "2026-10-17" }), "Açık borcunuzu aşan kısım gider karşılığı yazılır.");
    assert.equal(await satir(odeme({ amount: 5000 })), "Bu ödeme açık borcu kapatmış; gider karşılığı yazılmaz.");
  });
  test("DÜZELT, işaretsiz kayıt, cariden para alınmış (S-255-37 = A): 'gider yazılmaz' denmez", async () => {
    for (const satir of [{ kind: "in", origin: "account", credit: 50000, debit: 0 }, { kind: "credit", origin: "cheque", credit: 50000, debit: 0 }]) {
      const f = await istemci({ cari: { entries: [odeme({ amount: 20000 })], ledger: [satir] } }).ac("out", "aentry-1");
      assert.equal(f.satir("data-expense-note"), "", "işaretlenmeden satır yok");
      f.yaz("expense", true);
      assert.equal(f.satir("data-expense-note").split(" | ")[0], "Açık borcunuzu aşan kısım gider karşılığı yazılır; bu cariden aldığınız para borcunuz olarak kalır.", satir.origin);
    }
    // Verilen çek ve Alacak Yaz alınmış para değildir.
    const g = await istemci({ cari: { entries: [odeme({ amount: 20000 })], ledger: [{ kind: "debt", origin: "cheque", credit: 0, debit: 700 }, { kind: "credit", origin: "account", credit: 20000, debit: 0 }] } }).ac("out", "aentry-1");
    g.yaz("expense", true);
    assert.equal(g.satir("data-expense-note").split(" | ")[0], "Bu ödeme açık borcu kapatmış; gider karşılığı yazılmaz.");
  });
""", """  test("DÜZELT, işaretsiz kayıt: kutu işaretlenince cümle KAYDEDİNCE YAZILACAK gideri söyler (sunucudan); tutar ve tarih değişince yeniden okunur (hücre 4; S-255-37 = A)", async () => {
    const GENEL = "Açık borcunuzu aşan kısım gider karşılığı yazılır.";
    const c = istemci({
      cari: { entries: [odeme({ amount: 5000, avansLeft: 700 })] },
      onizle: { "2026-10-16|5000": 1000, "2026-10-16|6000": 2000, "2026-10-17|6000": 0, "2026-10-17|20000": { expense: 20000, received: 50000 }, "2026-10-17|7000": new Error("kopuk"), "2026-10-17|8000": { ms: 30, expense: 100 }, "2026-10-17|9000": 300 },
    });
    const f = await c.ac("out", "aentry-1");
    const satir = () => f.satir("data-expense-note").split(" | ")[0];
    assert.deepEqual([satir(), c.kayit.onizleme], ["", []], "işaretlenmeden satır ve istek yok");
    f.yaz("expense", true);
    assert.equal(satir(), GENEL, "yanıt gelene dek tutar söylenmez (karttaki 700 değil)");
    const degis = async (ad, deger) => { f.yaz(ad, deger); await bekle(2); return satir(); };
    await bekle(2);
    assert.equal(satir(), "Ödemenin 1.000,00 TL'si gider karşılığı yazılır.");
    for (const metin of ["6", "6.", "6.000"]) f.tusla("amount", metin);
    assert.deepEqual([satir(), c.kayit.onizleme.length], [GENEL, 1], "tutar yazılırken sorulmaz, eski tutar da söylenmez");
    assert.equal(await degis("amount", "6.000"), "Ödemenin 2.000,00 TL'si gider karşılığı yazılır.");
    assert.equal(await degis("date", "2026-10-17"), "Bu ödeme açık borcu kapatmış; gider karşılığı yazılmaz.");
    assert.equal(await degis("amount", "20.000"), "Ödemenin 20.000,00 TL'si gider karşılığı yazılır; bu cariden aldığınız 50.000,00 TL borcunuz olarak kalır.");
    assert.equal(await degis("amount", "7.000"), GENEL, "okunamadı: tutar söylenmez");
    // Geç gelen eski yanıt yenisini ezmez.
    assert.equal(await degis("amount", "8.000"), GENEL);
    assert.equal(await degis("amount", "9.000"), "Ödemenin 300,00 TL'si gider karşılığı yazılır.");
    await bekle(40);
    assert.equal(satir(), "Ödemenin 300,00 TL'si gider karşılığı yazılır.");
    assert.equal(c.kayit.onizleme[0], "aentry-1 2026-10-16|5000");
    assert.deepEqual(gider((await c.kaydet()).body), { expense: true, expenseCode: "other" });
  });
"""),
    ("//   geç gelen eski yanıtı yazan → 16.10 / 25.10 satırı 3.000 yerine 700", "//   Düzelt'in cümlesini karttan (avansLeft) kuran → hücre 4 (700 yerine 1.000) · geç gelen eski yanıtı yazan → 16.10 / 25.10 satırı 3.000 yerine 700"),
])
degis("test/e2e/senaryo-gider-odemesi-255.mjs", [
    ("""    ok((await o.metin(NOT)).startsWith("Açık borcunuzu aşan kısım gider karşılığı yazılır; bu cariden aldığınız para borcunuz olarak kalır."), `Düzelt satırı: ${await o.metin(NOT)}`);
    ok((await o.kaydet()).startsWith("Hareket düzeltildi; 20.000,00 TL gider karşılığı yazıldı."), "bildirim (sonradan)");
    esit(await o.bakiye(ortak), -50000, "yeniden işaretlendi");
  });
""", """    await page.waitForFunction(sel => document.querySelector(sel)?.innerText.includes("Ödemenin "), NOT);
    ok((await o.metin(NOT)).startsWith("Ödemenin 20.000,00 TL'si gider karşılığı yazılır; bu cariden aldığınız 50.000,00 TL borcunuz olarak kalır."), `Düzelt satırı: ${await o.metin(NOT)}`);
    await shot("09d-alinan-para-duzelt");
    ok((await o.kaydet()).startsWith("Hareket düzeltildi; 20.000,00 TL gider karşılığı yazıldı."), "bildirim (sonradan)");
    esit(await o.bakiye(ortak), -50000, "yeniden işaretlendi");
  });

  await adim("10 Alınan para + alış faturası: 50.000 alındı, 8.000 alış, iki ay 20.000 maaş → ilk ay 12.000, ikinci ay 20.000 gider; fatura ilk ödemede kapanır, form ikinci ay açık borç göstermez", async () => {
    const ortak = await o.cari("Ortak On", "other");
    await o.hareket(ortak, { kind: "in", amount: "50.000", date: "2026-08-01", method: "cash" });
    await o.hareket(ortak, { kind: "credit", amount: "8.000", date: "2026-08-05" });
    const ode = async (tarih, satir, bildirim, resim) => {
      await o.form(ortak);
      await o.doldur("amount", "20.000");
      await o.tarih("date", tarih);
      await page.click(`${UST} .hof-check:has([name="expense"])`);
      await page.selectOption(`${UST} [name="expenseCode"]`, "salary");
      await page.waitForFunction(([sel, metin]) => document.querySelector(sel)?.innerText.includes(metin), [NOT, satir]);
      await shot(resim);
      ok((await o.kaydet()).startsWith(bildirim), bildirim);
    };
    await ode("2026-09-10", "Bu caride açık borcunuz 8.000,00 TL; ödemenin 12.000,00 TL'si gider karşılığı yazılır; bu cariden aldığınız 50.000,00 TL borcunuz olarak kalır.", "Ödeme kaydedildi; 12.000,00 TL gider karşılığı yazıldı.", "10a-ilk-ay");
    await ode("2026-10-10", "Ödemenin tamamı gider karşılığı yazılır; bu cariden aldığınız 50.000,00 TL borcunuz olarak kalır.", "Ödeme kaydedildi; 20.000,00 TL gider karşılığı yazıldı.", "10b-ikinci-ay");
    esit(await o.bakiye(ortak), -50000, "borcumuz yine 50.000");
  });
"""),
])
