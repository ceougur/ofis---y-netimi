// 2.5.8 ET-55 (S-258-41 = B: "Devir dursun ama nedenini ve çeki nasıl düzelteceğinizi yazsın"): geçen yılın faturasına bağlı yeni yıl çeki / tahsilatı, fatura taksit kartına alındığı için bugün
// şüpheliden düşmez; devirden sonra düşerdi → devir 'Devir Denetimi Tutmadı' ile durur. İleti hangi carinin hangi kaydı olduğunu ve çaresini yazar; çare uygulanınca aynı devir geçer.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { devirUygulamaIletisi } from "../server/lib/devir/iletiler.mjs";
import { previewOf } from "./fixtures/devir-d4b1-ortak.mjs";
import { waitJob } from "./fixtures/devir-d4b2-ortak.mjs";
import { DEVIR_GUNU, SON_GUN, borcKarti, elle, fatura, g, kos, once, supheli } from "./fixtures/ikiz-255-ortak.mjs";

const cekBagli = (gun, tutar, no = "Z1") => once(elle(gun, async (p, o) => {
  o.cekGovde = { direction: "in", instrument: "cheque", accountId: o.C, amount: String(tutar), issueDate: g(gun), dueDate: g("01.03"), serialNo: no, bank: "Ziraat", planId: "", invoiceId: o.f[0].id };
  o.cek = (await p.ok("çek", p.api.post(p.w("cheques"), o.cekGovde))).id;
}));
const cekDuzenle = async (p, o, ek) => {
  const okunan = await p.ok("çek", p.api.get(p.w(`cheques/${o.cek}`)));
  await p.ok("çek düzenle", p.api.put(p.w(`cheques/${o.cek}`), { ...o.cekGovde, ...ek, updatedAt: (okunan.cheque || okunan).updatedAt }));
};
/** Evrakın işlemi (tahsil, ciro, bankaya verme): işlem görmüş evrakta Kapatılacak Fatura kutusu kapalıdır. */
const cekIslem = (gun, govde) => once(elle(gun, async (p, o) => {
  o.islem = { date: g(gun), cashForce: true, ...(await govde(p, o)) };
  await p.ok("çek işlemi", p.api.post(p.w(`cheques/${o.cek}/actions`), o.islem));
}));
const taksitli = [fatura("01.12", 900, "10.12"), borcKarti("02.12", "02.12", 900, 3, "10.01"), supheli("20.12", 300)];
const tahsilatYaz = (gun, tutar, bagli) => once(elle(gun, async (p, o) => {
  const govde = { kind: "in", amount: String(tutar), date: g(gun), method: "cash", similarOk: true, cashForce: true };
  const yanit = await p.ok("tahsilat", p.api.post(p.w(`accounts/${o.C}/entries`), { ...govde, invoiceId: bagli ? o.f[0].id : "" }));
  o.tahsilat = { id: yanit.id || yanit.entry?.id, govde };
}));

describe("Devri durduran faturaya bağlı çek / tahsilat (ET-55)", { concurrency: false }, () => {
  it("ileti cariyi, kaydı, tutarı, tarihi ve çareyi yazar; şüphelisiz ve bağsız cariler geçmez; çareden sonra devir tamamlanır", async () => {
    const hucreler = {
      CEK: { adim: [fatura("01.12", 900, "10.12"), fatura("15.12", 500, "25.12"), supheli("20.12", 300), once(borcKarti("04.01", "28.12", 1100, 3, "10.01")), cekBagli("04.01", 200), once(elle("04.01", (p, o) => cekDuzenle(p, o, { amount: "250" })))] },
      // Karttan ÖNCE yazılmış çek, sonradan düzeltilse de eski sırasını korur (S-258-77 = A): şüpheliden düşer, devri durdurmaz, iletide geçmez (2.5.7'de düzeltme onu kartın arkasına atıyordu).
      CEKONCE: { adim: [fatura("01.12", 900, "10.12"), fatura("15.12", 500, "25.12"), supheli("20.12", 300), cekBagli("04.01", 200, "Z5"), once(borcKarti("04.01", "28.12", 1100, 3, "10.01")), once(elle("04.01", (p, o) => cekDuzenle(p, o, { amount: "250" })))] },
      TAH: { adim: [fatura("01.12", 900, "10.12"), borcKarti("02.12", "02.12", 900, 3, "10.01"), supheli("20.12", 300), tahsilatYaz("04.01", 200, true)] },
      BAGSIZ: { adim: [fatura("01.12", 900, "10.12"), borcKarti("02.12", "02.12", 900, 3, "10.01"), supheli("20.12", 300), tahsilatYaz("04.01", 200, false)] },
      CEKCIRO: { adim: [...taksitli, cekBagli("04.01", 200, "Z2"), cekIslem("04.01", async p => {
        const satici = await p.cari("Satıcı", "supplier");
        await p.kayit(satici, "credit", 500, g("03.01"));
        return { action: "endorse", accountId: satici };
      })] },
      CEKNAKIT: { adim: [...taksitli, cekBagli("04.01", 200, "Z3"), cekIslem("04.01", () => ({ action: "collect", method: "cash" }))] },
      CEKBANKA: { adim: [...taksitli, cekBagli("04.01", 200, "Z4"), cekIslem("04.01", async p => ({ action: "bank-deposit", bankAccountId: (await p.ok("banka hesabı", p.api.post(p.w("bank/accounts"), { bankName: "Örnek Bank", name: "Ana Hesap", kind: "demand", currency: "TRY", useCheque: true, opening: { date: g("01.12"), amount: "0" } }))).id }))] },
      SUPHESIZ: { adim: [fatura("01.12", 900, "10.12"), borcKarti("02.12", "02.12", 900, 3, "10.01"), tahsilatYaz("04.01", 200, true)] },
    };
    await kos({
      devirli: false, kilit: false, raporlu: false, hucreler, okumalar: [DEVIR_GUNU],
      sonra: async ({ p, O, side, company }) => {
        const devret = async () => {
          const govde = { company, cutoff: SON_GUN, option: "borc-alacak" };
          const onizleme = await previewOf(side.api, govde);
          assert.equal(onizleme.state, "done", JSON.stringify(onizleme.error || {}).slice(0, 400));
          const basla = await side.api.post("/api/admin/devir/uygula", { ...govde, previewId: onizleme.id });
          assert.equal(basla.status, 200, JSON.stringify(basla.data).slice(0, 600));
          return waitJob(side.api, basla.data.id);
        };
        const no = Object.fromEntries(Object.entries(O).map(([ad, o]) => [ad, o.f[0].no]));
        const is = await devret();
        assert.equal(is.state, "stopped");
        assert.equal(is.nedenler.length, 1);
        const [ileti] = is.nedenler;
        assert.equal(ileti.baslik, "Devir Denetimi Tutmadı");
        assert.ok(ileti.neden.includes(`“Cari CEK” carisinin 04.01.2027 tarihli 250,00 TL tutarındaki çeki (Evrak No Z1, Fatura ${no.CEK})`), ileti.neden);
        assert.match(ileti.neden, new RegExp(`“Cari TAH” carisinin 04\\.01\\.2027 tarihli 200,00 TL tutarındaki tahsilatı \\((Makbuz [^,)]+, )?Fatura ${no.TAH}\\)`));
        const metin = JSON.stringify(ileti);
        for (const yok of ["Cari BAGSIZ", "Cari SUPHESIZ", "Cari CEKONCE", "program hatas", "invoice", "account-", "doubtful", "undefined", "null,"]) assert.ok(!metin.replace(/"nereye":\{[^}]*\}/, "").includes(yok), `iletide “${yok}”: ${metin}`);
        assert.match(ileti.neYapmali[0], /Düzenle ile açın .*Kapatılacak Fatura'yı “Otomatik” yapıp kaydedin/);
        // Bağımsız inceleme (31.12.2026): işlem görmüş evrakta kutu kapalı, sunucu 409 verir → çare önce geri almayı, sonra işlemi yeniden girmeyi söyler.
        assert.match(ileti.neYapmali[1], /^Tahsil ya da ciro edilmiş evrakta \(Evrak No Z2, Z3\) .*son işlemi geri alın, Kapatılacak Fatura'yı “Otomatik” yapın, sonra işlemi aynı günle yeniden girin/);
        assert.match(ileti.neYapmali[2], /^Bankaya tahsile verilmiş evrakta \(Evrak No Z4\) .*“Bankadan Geri Al”/);
        assert.match(ileti.neYapmali[3], /devri yeniden deneyin/);
        assert.equal(ileti.nereye.hedef, "accounts");

        // Çare: iki kayıtta da Kapatılacak Fatura = Otomatik → aynı devir geçer.
        await cekDuzenle(p, O.CEK, { amount: "250", invoiceId: "" });
        for (const ad of ["CEKCIRO", "CEKNAKIT", "CEKBANKA"]) {
          const o = O[ad];
          const { updatedAt } = await p.ok("çek", p.api.get(p.w(`cheques/${o.cek}`))).then(okunan => okunan.cheque || okunan);
          assert.equal((await p.api.put(p.w(`cheques/${o.cek}`), { ...o.cekGovde, invoiceId: "", updatedAt })).status, 409, `${ad}: işlem görmüş evrakta kutu kapalı`);
          await p.ok("geri al", ad === "CEKBANKA" ? p.api.post(p.w(`cheques/${o.cek}/actions`), { action: "bank-withdraw", date: g("04.01") }) : p.api.post(p.w(`cheques/${o.cek}/undo`), { cashForce: true }));
          await cekDuzenle(p, o, { invoiceId: "" });
          await p.ok("işlem yeniden", p.api.post(p.w(`cheques/${o.cek}/actions`), o.islem));
        }
        const kart = await p.ok("cari", p.api.get(p.w(`accounts/${O.TAH.C}`)));
        const satir = kart.entries.find(row => row.kind === "in");
        await p.ok("tahsilat düzenle", p.api.put(p.w(`accounts/${O.TAH.C}/entries/${satir.id}`), { ...O.TAH.tahsilat.govde, invoiceId: "", updatedAt: satir.updatedAt }));
        const sonra = await devret();
        assert.equal(sonra.state, "done", JSON.stringify(sonra).slice(0, 900));
        const supheliKalan = async o => (await p.ok("şüpheli", p.api.get(p.w(`accounts/${o.C}/doubtful`)))).records.filter(row => row.status === "open").reduce((sum, row) => sum + row.remainingMinor, 0);
        const okunan = {};
        for (const [ad, o] of Object.entries(O)) okunan[ad] = [Math.round((await p.ok("cari", p.api.get(p.w(`accounts/${o.C}`)))).totals.balance * 100) / 100, (await supheliKalan(o)) / 100];
        assert.deepEqual(okunan, { CEK: [1150, 50], CEKONCE: [1150, 50], TAH: [700, 100], BAGSIZ: [700, 100], CEKCIRO: [700, 100], CEKNAKIT: [700, 100], CEKBANKA: [700, 100], SUPHESIZ: [700, 0] });
      },
    });
  });

  it("canlı dosyanın Mutabakat Testi de kırmızıysa ya da böyle kayıt yoksa ileti değişmez; beşten çok kayıtta ilk beşi ve gerisinin sayısı yazılır", () => {
    const kayit = (cari, tur = "in", ek = {}) => ({ cari, tur, no: "", tutarMinor: 20000, tarih: "2027-01-04", faturaNo: "", ...ek });
    const ileti = girdi => devirUygulamaIletisi("degismez", { adlar: [], farklar: [], canliKirmizi: [], ...girdi });
    assert.match(ileti({}).neden, /program hatası/);
    assert.deepEqual(ileti({ canliKirmizi: ["Kasa"], bagliPara: [kayit("A")] }), ileti({ canliKirmizi: ["Kasa"] }));
    const tek = ileti({ bagliPara: [kayit("A", "note", { no: "7" })] });
    assert.match(tek.neden, /“A” carisinin 04\.01\.2027 tarihli 200,00 TL tutarındaki senedi \(Evrak No 7\) geçen yılın bir faturasına bağlı/);
    assert.match(tek.neYapmali[0], /^Bu kaydı Düzenle/);
    const cok = ileti({ bagliPara: ["A", "B", "C", "D", "E", "F", "G"].map(ad => kayit(ad)) });
    assert.match(cok.neden, /“E” carisinin [^“]* ve 2 kayıt daha geçen yılın/);
    assert.doesNotMatch(cok.neden, /“F”/);
    assert.equal(cok.neYapmali.length, 3, "işlem görmüş evrak yoksa ek adım yok");
    const islem = ileti({ bagliPara: ["1", "2", "3", "4", "5", "6"].map(no => kayit("A", "cheque", { no, engel: "islem" })) }).neYapmali;
    assert.match(islem[1], /^Tahsil ya da ciro edilmiş evrakta \(Evrak No 1, 2, 3, 4, 5 …\) bu kutu açılmaz/);
    assert.match(ileti({ bagliPara: [kayit("A", "note", { engel: "banka" })] }).neYapmali[1], /^Bankaya tahsile verilmiş evrakta bu kutu açılmaz/);
    assert.ok(ileti({ secenek: "sadece-bakiye", bagliPara: [kayit("A")] }).neYapmali.some(adim => adim.includes("Borç ve Alacakları Aktar")));
  });
});
