// 2.5.8 S-258-15 (ET-K2) — verilen çekte aynı hesabın aynı no'su tek çektir: hesabın adı sonradan değişse de ikinci kayıt "zaten kayıtlı" der; Silinenler'den geri yüklemede de.
//
// NASIL BOZULUR: hesabın adı değişti (yeni çek / düzeltme / fatura çeki / geri yükleme) · başka hesabın aynı no'su · senet (no hesaba bağlı değil) · hesapsız eski çek (iki boş hesap "aynı" sayılır) ·
//   müşteriden alınan çek · "Yine de" yolu · kendisiyle çakışma
// "Hangi yanlış kod geçerdi?": yalnız adı karşılaştıran ilk hücrede, her hesabı aynı sayan "Akbank" hücresinde, boş hesabı da eşleştiren hesapsız çek hücresinde, türe bakmayan senet hücresinde düşer.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { integrityOk } from "./banka-210-ortak.mjs";
import { BANK, bootBank, must, openAccount } from "./banka-210-hesap-ortak.mjs";

const W = "/api/workspace";
const acilis = { date: "2026-09-15", amount: "50.000", confirmed: true };

describe("2.5.8 ET-K2 — hesabın adı değişen çek", () => {
  let ctx;
  let api;
  let tedarikci;
  let musteri;
  let ziraat;
  let akbank;
  let no = 0;
  const ver = (serialNo, more = {}) => api.post(`${W}/cheques`, { direction: "out", instrument: "cheque", accountId: tedarikci, amount: "100", issueDate: "2026-10-01", dueDate: "2026-12-01", serialNo, bankAccountId: ziraat, ...more });
  const adDegis = name => must("hesap adı", api.put(`${BANK}/accounts/${ziraat}`, { bankName: "Ziraat Bankası", name }));
  const bakiye = async () => (await must("kart", api.get(`${W}/accounts/${tedarikci}`))).totals.balance;
  const adet = () => ctx.store.get("SELECT COUNT(*) AS n FROM cheques WHERE deleted_at IS NULL").n;
  const reddet = async (promise, metin, what) => {
    const once = [adet(), await bakiye()];
    const yanit = await promise;
    assert.equal(yanit.status, 409, `${what}: ${JSON.stringify(yanit.data).slice(0, 300)}`);
    assert.match(yanit.error || JSON.stringify(yanit.data), metin);
    assert.deepEqual([adet(), await bakiye()], once, `${what}: kayıt yok, bakiye aynı`);
  };

  before(async () => {
    ctx = await bootBank();
    ({ api } = ctx);
    tedarikci = (await must("tedarikçi", api.post(`${W}/accounts`, { name: "Çekçi", type: "supplier", registeredOn: "2026-09-01" }))).id;
    musteri = (await must("müşteri", api.post(`${W}/accounts`, { name: "Müşteri", type: "customer", registeredOn: "2026-09-01" }))).id;
    ziraat = (await openAccount(api, { bankName: "Ziraat Bankası", name: "Vadesiz", kind: "demand", useCheque: true, useNote: true, opening: acilis })).id;
    akbank = (await openAccount(api, { bankName: "Akbank", name: "Vadesiz", kind: "demand", useCheque: true, opening: acilis })).id;
  });
  after(async () => {
    try {
      await integrityOk(api, "sonda");
    } finally {
      await ctx.server.close();
    }
  });

  it("aynı no'lu ikinci çek, hesabın adı değişince de reddedilir; başka bankanınki, başka no ve “Yine de” kaydedilir", async () => {
    await must("ilk çek", ver("777"));
    await reddet(ver("777"), /Çek No 777 \(Ziraat Bankası · Vadesiz\) zaten kayıtlı/, "ad aynıyken");
    await adDegis("Ticari Hesap");
    await reddet(ver("777"), /Çek No 777 \(Ziraat Bankası · Ticari Hesap\) zaten kayıtlı/, "ad değişince");
    await must("Akbank'ın 777'si", ver("777", { bankAccountId: akbank }));
    const ikinci = await must("aynı hesabın 778'i", ver("778"));
    await reddet(api.put(`${W}/cheques/${ikinci.id}`, { serialNo: "777" }), /zaten kayıtlı/, "düzeltmede no 777 yapılırsa");
    await must("kendi vadesi değişir", api.put(`${W}/cheques/${ikinci.id}`, { dueDate: "2026-12-05" }));
    await must("Yine de", ver("777", { allowDuplicate: true }));
  });

  it("faturayla verilen çekte de; fatura yazılmaz", async () => {
    await must("çek", ver("880"));
    await adDegis("Vadesiz TL");
    const fatura = serialNo => api.post(`${W}/invoices`, { scenario: "service_purchase", number: `ALS-${(no += 1)}`, accountId: tedarikci, issueDate: "2026-10-02", lines: [{ name: "Hizmet", qty: 1, unitPrice: 200, vatRate: 0, expenseCode: "other" }], payment: { rest: "open", cheques: [{ instrument: "cheque", serialNo, bankAccountId: ziraat, amount: "200", dueDate: "2026-12-10" }] } });
    const once = ctx.store.get("SELECT COUNT(*) AS n FROM invoices").n;
    await reddet(fatura("880"), /Çek No 880 .* zaten kayıtlı/, "fatura çeki");
    assert.equal(ctx.store.get("SELECT COUNT(*) AS n FROM invoices").n, once);
    await must("başka no", fatura("881"));
  });

  it("Silinenler'den geri yükleme: hesap adı değiştikten sonra yeniden girilen çek varken eskisi dönmez; yenisi silinince döner", async () => {
    const eski = await must("çek", ver("900"));
    await must("sil", api.del(`${W}/cheques/${eski.id}`, {}));
    await adDegis("Ana Hesap");
    const yeni = await must("yeniden girildi", ver("900"));
    const silinen = (await must("Silinenler", api.get("/api/admin/trash"))).find(item => item.id.endsWith(eski.id));
    const geri = () => api.post("/api/admin/trash/restore", { id: silinen.id });
    await reddet(geri(), /No 900 bu arada yeniden girilmiş; ikisi aynı anda duramaz/, "geri yükleme");
    await must("yenisini sil", api.del(`${W}/cheques/${yeni.id}`, {}));
    await must("geri yükle", geri());
  });

  it("senette, alınan çekte ve hesapsız eski çekte kural değişmez", async () => {
    const senet = no => ver(no, { instrument: "note", bank: "" });
    await must("senet", senet("S-1"));
    await reddet(senet("S-1"), /Senet No S-1 zaten kayıtlı/, "aynı no'lu senet (bugünkü kural)");
    await must("senedin üstünde banka yazılı", ver("S-1", { instrument: "note", bank: "Akbank Şubesi" }));
    const alinan = bank => api.post(`${W}/cheques`, { direction: "in", instrument: "cheque", accountId: musteri, amount: "100", issueDate: "2026-10-01", dueDate: "2026-12-01", serialNo: "777", bank });
    await must("müşterinin 777'si", alinan("Akbank"));
    await must("öbür bankanın 777'si", alinan("Garanti"));
    // Hesapsız eski çek (2.2.0 öncesi): iki boş hesap aynı hesap değildir.
    ctx.store.run("UPDATE cheques SET bank_account_id = '', bank = 'Yapı Kredi Meram', serial_no = 'E-1' WHERE serial_no = '778'");
    await must("hesapsızın no'su", ver("E-1"));
    ctx.store.run("UPDATE cheques SET bank_account_id = '', bank = 'Halkbank' WHERE serial_no = '881'");
    const halk = ctx.store.get("SELECT id FROM cheques WHERE serial_no = '881'").id;
    ctx.store.run("UPDATE cheques SET serial_no = '881', invoice_id = '' WHERE serial_no = 'E-1' AND bank_account_id = ''");
    await must("iki hesapsız çek, bankası ayrı", api.put(`${W}/cheques/${halk}`, { note: "eski" }));
  });
});
