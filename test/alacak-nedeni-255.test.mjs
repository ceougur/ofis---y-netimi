// 2.5.5 go — ALACAK YAZ'IN NEDENİ (S-MMI-2: İndirim / İskonto → 611, Diğer → 770.90) ve DEĞERSİZ ALACAK'LI CARİDE SORU (S-MMI-7). go-sunucu-girdi.md §5 hücre 22–26; go-sozlesme.md §3, §6.
// DERS 59: 1.750 / 400 (tek hesaba yazan 2.150); tür değişince 611 kalır (türe bakan 0); müşteriden müşteriye taşınan 300 kalır, Tedarikçi'ye taşınan 770.90'a döner; soruda SONUÇ alacağı 300
// (kaydın tutarını yazan 500). Eski kodda (t255-zemin) kırmızı: neden tanınmaz (611 = 0), soru yok (200).
import { after, before, describe, it } from "node:test";
import { ACC, TODAY, bootGO, esit, must, red } from "./gider-odemesi-255-ortak.mjs";

const FS = "/api/workspace/financial-statements";

describe("2.5.5 go — Alacak Yaz'ın nedeni", () => {
  let go;
  let m;
  let indirim;
  before(async () => {
    go = await bootGO();
    m = await go.cari("N Müşteri", "customer");
    await go.borc(m, 5000, "2026-10-01");
  });
  after(() => go?.server.close());

  it("22 — 1.750 indirim, 400 diğer: 611 = 1.750, 770.90 = 400; Gelir Tablosu Satış İndirimleri 1.750", async () => {
    const yanit = await go.alacak(m, 1750, "2026-10-10", { reason: "discount" });
    indirim = yanit.entryId;
    await go.alacak(m, 400, "2026-10-11", { reason: "" });
    esit([go.hesap("611"), go.hesap("770.90"), await go.mizan("611")], [1750, 400, 1750]);
    esit((await go.kart(m)).entries.filter(row => row.kind === "credit").map(row => row.glReason), ["discount", ""]);
    const tablo = await must("Gelir Tablosu", go.api.get(`${FS}/income-statement?from=2026-01-01&to=2026-12-31`));
    esit(tablo.items.find(row => row.kod === "B").tutarMinor, 175000);
    await go.mutabakat("H22");
  });

  it("23 — sil + geri al nedeni korur; yön Borç'a dönüp yeniden Alacak olunca neden boşalır", async () => {
    await go.sil(m, indirim);
    esit([go.hesap("611"), go.hesap("770.90")], [0, 400]);
    await go.geriAl(indirim);
    esit([go.hesap("611"), go.hesap("770.90")], [1750, 400]);
    await go.duzelt(m, indirim, { note: "Yıl sonu" });
    esit(go.hesap("611"), 1750);
    await go.duzelt(m, indirim, { kind: "debt" });
    await go.duzelt(m, indirim, { kind: "credit" });
    esit([go.hesap("611"), go.hesap("770.90")], [0, 2150]);
    await go.duzelt(m, indirim, { reason: "discount" });
    esit([go.hesap("611"), go.hesap("770.90")], [1750, 400]);
  });

  it("24 — carinin türü sonradan Tedarikçi olur: 611 = 1.750 kalır", async () => {
    const x = await go.cari("N Tür", "customer");
    const once = go.hesap("611");
    await go.alacak(x, 90, "2026-10-10", { reason: "discount" });
    const kart = await go.kart(x);
    await must("tür", go.api.put(`${ACC}/${x}`, { name: kart.name, type: "supplier", registeredOn: kart.registeredOn }));
    esit(go.hesap("611") - once, 90);
  });

  it("24b / 24c — müşteriden müşteriye taşınan neden KORUNUR; Tedarikçi'ye taşınan boşalır", async () => {
    const [a, b, c] = [await go.cari("N A", "customer"), await go.cari("N B", "customer"), await go.cari("N C", "supplier")];
    const [g611, g90] = [go.hesap("611"), go.hesap("770.90")];
    const { entryId: e } = await go.alacak(a, 300, "2026-10-12", { reason: "discount" });
    await go.duzelt(a, e, { accountId: b });
    esit([go.hesap("611") - g611, go.hesap("770.90") - g90], [300, 0]);
    await go.duzelt(b, e, { accountId: c });
    esit([go.hesap("611") - g611, go.hesap("770.90") - g90], [0, 300]);
    await go.mutabakat("H24");
  });

  it("dolu neden yalnız müşterinin Alacak Yaz kaydında: 400 reason-invalid; boş neden her türde kabul", async () => {
    const s = await go.cari("N Tedarikçi", "supplier");
    const cumle = "Neden yalnız müşterinin Alacak Yaz kaydında seçilir.";
    red(await go.iste(s, { kind: "credit", amount: 10, date: TODAY, reason: "discount" }), 400, "reason-invalid", cumle);
    red(await go.iste(m, { kind: "debt", amount: 10, date: TODAY, reason: "discount" }), 400, "reason-invalid", cumle);
    red(await go.iste(m, { kind: "credit", amount: 10, date: TODAY, reason: "başka" }), 400, "reason-invalid", cumle);
    esit(go.satirlar(s).length, 0);
    await go.alacak(s, 10, TODAY, { reason: "" });
  });

  it("25 / 26 — Değersiz'li cariyi alacaklı yapan yeni Alacak Yaz sorulur (SONUÇ alacağı 300 TL); onayla kaydedilir", async () => {
    const d = await go.cari("N Değersiz", "customer");
    await go.satis(d, 1000, "2026-10-05");
    const kayit = await must("Şüpheliye Al", go.api.post(`${ACC}/${d}/doubtful`, { amount: 1000, date: "2026-10-06", reason: "other", note: "icra" }));
    const id = kayit.id || kayit.record?.id || (await must("liste", go.api.get(`${ACC}/${d}/doubtful`))).records[0].id;
    await must("Değersiz", go.api.post(`${ACC}/${d}/doubtful/${id}/write-off`, { amount: 1000, date: "2026-10-07" }));
    await go.borc(d, 200, "2026-10-20");
    const say = go.satirlar(d).length;
    const govde = { kind: "credit", amount: 500, date: TODAY, requestId: "go-degersiz-00000000025" };
    const res = await go.iste(d, govde);
    red(res, 409, "credit-over-write-off", "Bu caride Değersiz Alacak var; bu kayıt cariyi 300 TL alacaklı yapacak. Alacak gerçekten doğduysa onaylayın; değersiz yazılan alacağa ilişkin bir indirimse kaydetmeyin.");
    esit([res.data.creditBalance, go.satirlar(d).length, await go.bakiye(d)], [300, say, 200]);
    const kurus = await go.iste(d, { kind: "credit", amount: "500,50", date: TODAY });
    esit([kurus.data.creditBalance, /300,50 TL alacaklı/.test(kurus.error)], [300.5, true]);
    const g90 = go.hesap("770.90");
    await go.yaz(d, { ...govde, writeOffOk: true });
    esit([await go.bakiye(d), go.hesap("770.90") - g90], [-300, 500]);
    // Alacaklıya düşürmeyen kayıt ve Değersiz'i olmayan cari sorusuzdur.
    await go.borc(d, 1000, TODAY);
    await go.alacak(d, 700, TODAY);
    esit(await go.bakiye(d), 0);
    const y = await go.cari("N Değersizsiz", "customer");
    await go.alacak(y, 500, TODAY);
    esit(await go.bakiye(y), -500);
    await go.mutabakat("H25");
  });
});
