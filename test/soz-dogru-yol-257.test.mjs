// 2.5.7 P5 — Yanlış yönlendiren cümleler. Beklenen cümleler ELLE yazılır; yazılan yol programda yürütülür ve gerçekten çalışır.
//   A6   Şüpheliden çıkarılmış alacakta çıkarma gününden önceye tahsilat: ret aynen, ileti ne olduğunu ve iki yolu yazar ("yöneticinize bildirin" değil).
//   A37  "Devir Denetimi Tutmadı": Sadece Bakiyeyi Aktar seçiliyken Borç ve Alacakları Aktar önerilir.
//   A36  Kartı Kapat penceresi: carinin borcu yoksa "gecikmiş sayılır, Alacak Yaz kullanın" demez; borç Kalan'dan azsa borcu yazar.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before, describe, it } from "node:test";
import vm from "node:vm";
import { devirUygulamaIletisi } from "../server/lib/devir/iletiler.mjs";
import { boot, integrityOk, must } from "./banka-210-ortak.mjs";
import { saat } from "./fixtures/para-254-ortak.mjs";

const W = "/api/workspace";
const kaynak = dosya => readFileSync(new URL(`../client/assets/${dosya}`, import.meta.url), "utf8");
/** İstemci dosyasındaki tek işlevi adıyla alır (aynı girintideki kapanışa kadar). */
const islev = (dosya, ad, ortam = {}) => {
  const bulunan = new RegExp(`\\n( *)function ${ad}\\([\\s\\S]*?\\n\\1}`).exec(kaynak(dosya).replace(/\r\n/g, "\n"));
  assert.ok(bulunan, `${dosya}: ${ad} bulunamadı`);
  return vm.runInNewContext(`(${bulunan[0].trim()})`, ortam);
};

describe("2.5.7 — yanlış yönlendiren cümleler", () => {
  const s = saat("2026-10-25");
  let side;
  let api;
  before(async () => { side = await boot({ now: s.now }); api = side.api; });
  after(() => side.server.close());
  const cari = async name => (await must("cari", api.post(`${W}/accounts`, { name, type: "customer", registeredOn: "2026-09-01" }))).id;
  const satir = (C, kind, amount, date) => api.post(`${W}/accounts/${C}/entries`, { kind, amount: String(amount), date, ...(kind === "in" ? { method: "cash" } : {}), similarOk: true });

  it("A6: şüpheliden çıkarmadan önceki güne tahsilat reddedilir; ileti iki yolu yazar, ikisi de çalışır", async () => {
    const kur = async ad => {
      const C = await cari(ad);
      await must("borç", satir(C, "debt", 1000, "2026-10-01"));
      const did = (await must("şüpheli", api.post(`${W}/accounts/${C}/doubtful`, { amount: "500", date: "2026-10-06", reason: "other" }))).record.id;
      await must("çıkar", api.post(`${W}/accounts/${C}/doubtful/${did}/release`, { date: "2026-10-20" }));
      return { C, did };
    };
    const { C, did } = await kur("Selin Ak");
    const ret = await satir(C, "in", 700, "2026-10-10");
    assert.deepEqual([ret.status, ret.data.code], [409, "ledger-integrity"]);
    assert.equal(ret.data.error, "Bu kayıt, 20.10.2026 tarihinde şüpheliden çıkarılan 500,00 TL tutarını değiştirir (bu kayıtla 0,00 TL kalırdı). Ne yapmalı: tahsilatı 20.10.2026 ya da sonraki bir tarihle girin. Tahsilat gerçekten daha önceyse cari kartı → Şüpheli Alacak'ta o şüpheli kaydını silin, tahsilatı girin; gerekiyorsa alacağı yeniden şüpheliye alın. Hiçbir değişiklik yazılmadı.");
    await must("birinci yol: çıkarma günü", satir(C, "in", 700, "2026-10-20"));
    const { C: D, did: ikinci } = await kur("Deniz Su");
    await must("ikinci yol: şüpheli kaydı silinir", api.del(`${W}/accounts/${D}/doubtful/${ikinci}`));
    await must("tahsilat", satir(D, "in", 700, "2026-10-10"));
    await integrityOk(api, "A6");
    assert.ok(did);
  });

  it("A37: 'Devir Denetimi Tutmadı', Sadece Bakiyeyi Aktar seçiliyken öbür seçeneği önerir; öbür seçenekte ileti bugünkü gibi", () => {
    const oneri = "Seçenekler adımında Cari Bakiye Tipi'ni “Borç ve Alacakları Aktar” yapıp devri yeniden deneyin (açık faturalar, taksitler ve borçlar iki seçimde de yeni yıla geçer)";
    const yollar = (secenek, canliKirmizi) => devirUygulamaIletisi("degismez", { adlar: [], farklar: [], canliKirmizi, secenek }).neYapmali;
    for (const [ad, kirmizi] of [["Mutabakat yeşil", []], ["Mutabakat kırmızı", ["Çift yönlü kayıt"]], ["ölçülemedi", null]]) {
      assert.deepEqual([ad, yollar("sadece-bakiye", kirmizi).filter(item => item.includes(oneri)).length, yollar("borc-alacak", kirmizi).filter(item => item.includes("Cari Bakiye Tipi")).length], [ad, 1, 0]);
    }
    assert.ok(yollar("borc-alacak", []).some(item => /aynı yerde durur/.test(item)));
    assert.ok(!yollar("sadece-bakiye", []).some(item => /aynı yerde durur/.test(item)), "denenmemiş yol varken 'aynı yerde durur' denmez");
    assert.match(readFileSync(new URL("../server/routes/devir.mjs", import.meta.url), "utf8"), /canliKirmizi: live \? live\.kirmizi : null, secenek: entry\.option \}/, "devir işi seçimini iletiye verir");
  });

  it("A36: borcu kalmamış caride Kartı Kapat olmayan borcu gecikmiş saymaz, Alacak Yaz önermez", async () => {
    const C = await cari("Ece Kaya");
    await must("borç", satir(C, "debt", 1000, "2026-10-01"));
    const { id } = await must("kart", api.post(`${W}/plans`, { accountId: C, name: "Ece Kaya", coversBalance: true, total: "1000", count: 2, firstDue: "2026-11-20", everyMonths: 1 }));
    const oku = () => must("kart", api.get(`${W}/plans/${id}`));
    await must("taksit silinir", api.del(`${W}/plans/${id}/items/${(await oku()).items[1].id}`));
    await must("kart seçmeden tahsilat", satir(C, "in", 1000, "2026-10-20"));
    const plan = await oku();
    const hesap = await must("cari", api.get(`${W}/accounts/${C}`));
    const borc = Number(hesap.totals?.balance ?? hesap.balance);
    assert.deepEqual([plan.totals.remaining, borc], [500, 0], "ön koşul: kart 500 gösterir, borç yok");
    const mesaj = islev("hof-plans.js", "closeMessage", { money: value => `₺${value.toFixed(2)}` });
    const acik = " Gerekirse kart “Yeniden Aç” ile açılır.";
    assert.equal(mesaj(plan, 500, borc), `“Ece Kaya” kartı kapatılsın mı? Kartta Kalan ₺500.00 görünüyor ama carinin borcu yok: ödeme planı biter, borç kalmaz. Alacak Yaz girmeyin.${acik}`);
    assert.equal(mesaj(plan, 1000, 300), `Kalan ₺1000.00 açıkken “Ece Kaya” kartı kapatılsın mı? Ödeme planı biter; carinin borcu ₺300.00 olarak kalır, yarından itibaren gecikmiş sayılır. Vazgeçmek için cari kartında Alacak Yaz kullanın.${acik}`);
    const eski = `Kalan ₺500.00 açıkken “Ece Kaya” kartı kapatılsın mı? Ödeme planı biter; kalan borç carinin borcunda kalır, yarından itibaren gecikmiş sayılır. Vazgeçmek için cari kartında Alacak Yaz kullanın.${acik}`;
    assert.deepEqual([mesaj(plan, 500, 500), mesaj(plan, 500, 900), mesaj(plan, 500, null)], [eski, eski, eski], "borç Kalan'ı karşılıyorsa ya da okunamadıysa bugünkü cümle");
    assert.equal(mesaj({ name: "Carisiz" }, 50, null), `Kalan ₺50.00 açıkken “Carisiz” kartı kapatılsın mı? Ödeme planı biter; kalan tutar kartta açık kalır.${acik}`);
  });
});
