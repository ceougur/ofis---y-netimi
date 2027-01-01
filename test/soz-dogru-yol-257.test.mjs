// 2.5.7 P5 — Yanlış yönlendiren cümleler. Beklenen cümleler ELLE yazılır; yazılan yol programda yürütülür ve gerçekten çalışır.
//   A6   Şüpheliden çıkarılmış alacakta çıkarma gününden önceye tahsilat: ret aynen, ileti ne olduğunu ve iki yolu yazar ("yöneticinize bildirin" değil); tahsilat dışındaki kayıtta "tahsilatı" demez.
//   A37  "Devir Denetimi Tutmadı": Sadece Bakiyeyi Aktar seçiliyken Borç ve Alacakları Aktar önerilir.
//   B11  Dosya No'su ve adı boş kayıt silinirken "—" yazmaz · B12 Teşekkür şablonu borcu ve ödemesi olmayana teşekkür yazmaz · D10 düğme yokken "Mahsup Et" denmez.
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
    assert.equal(ret.data.error, "Bu kayıt, 20.10.2026 tarihinde şüpheliden çıkarılan 500,00 TL tutarını değiştirir (bu kayıtla 0,00 TL kalırdı). Ne yapmalı: yeni bir kayıt giriyorsanız 20.10.2026 ya da sonraki bir tarihle girin. Kayıt gerçekten daha önceyse ya da var olan bir kaydı düzeltiyor veya siliyorsanız: önce cari kartı → Şüpheli Alacak'ta o şüpheli kaydını silin, sonra bu işlemi yeniden yapın; gerekiyorsa alacağı yeniden şüpheliye alın. Hiçbir değişiklik yazılmadı.");
    for (const [ad, res] of [["Alacak Yaz", await satir(C, "credit", 700, "2026-10-10")], ["çek", await api.post(`${W}/cheques`, { direction: "in", kind: "cheque", accountId: C, amount: "700", dueDate: "2026-11-20", receivedOn: "2026-10-10", issueDate: "2026-10-10", number: "9" })]]) assert.deepEqual([ad, res.status, res.data.error], [ad, 409, ret.data.error]);
    await must("birinci yol: çıkarma günü", satir(C, "in", 700, "2026-10-20"));
    const { C: D, did: ikinci } = await kur("Deniz Su");
    await must("ikinci yol: şüpheli kaydı silinir", api.del(`${W}/accounts/${D}/doubtful/${ikinci}`));
    await must("tahsilat", satir(D, "in", 700, "2026-10-10"));
    await integrityOk(api, "A6");
    assert.ok(did);
  });

  it("B11: Dosya No'su ve adı boş kaydın silme sorusu '—' ya da iç kod yazmaz", () => {
    const HOF = { recordName: row => row?.ad || "", plans: { recordLabel: row => [row.sehir, row.tel].filter(Boolean).join(" · ") } };
    const ad = islev("hof-table.js", "deleteName", { HOF });
    assert.deepEqual(
      [ad({ ad: "Kayıt Adı" }, "2026/12", "2026/12"), ad({}, "2026/12", "2026/12"), ad({ sehir: "İzmir", tel: "0500 111 22 33" }, "—", "satir:ab12"), ad({}, "—", "satir:ab12"), ad({}, "", "serbest:9"), ad(null, "—", "2026/40")],
      ["Kayıt Adı", "2026/12", "İzmir · 0500 111 22 33", "", "", "2026/40"],
    );
    assert.match(kaynak("hof-table.js"), /\$\{name \? `"\$\{name\}" kaydı` : "Seçtiğiniz boş kayıt"\} tüm bilgisayarlarda/);
  });

  it("B12: Teşekkür şablonu borcu ve ödemesi olmayana 'ödemeniz için teşekkür' yazmaz; ödeme yapana (borcu bitse de) yazar", () => {
    const metin = kaynak("hof-whatsapp.js");
    const HOF = { formatMoney: value => `₺${value}`, formatDate: iso => iso };
    const { TEMPLATES, render } = vm.runInNewContext(`(() => { ${metin.slice(metin.indexOf("  const money = "), metin.indexOf("  const waUrl = "))}\nreturn { TEMPLATES, render }; })()`, { HOF });
    const yaz = kisi => render(TEMPLATES.find(item => item.id === "thanks").text, { name: "Nil Er", ...kisi }, "Çınar Ofis");
    assert.equal(yaz({ balance: 0 }), "Sayın Nil Er, güncel bakiyeniz ₺0. Çınar Ofis");
    assert.equal(yaz({ balance: 0, lastPayment: { date: "2026-10-01", amount: 5 } }), "Sayın Nil Er, ödemeniz için teşekkür ederiz. Güncel bakiyeniz ₺0. Çınar Ofis");
    assert.equal(yaz({ balance: 900 }), "Sayın Nil Er, ödemeniz için teşekkür ederiz. Güncel borcunuz ₺900. Çınar Ofis");
  });

  it("D10: faturada Mahsup Et düğmesi yoksa cümle 'Mahsup Et' demez", () => {
    const esc = String;
    const kart = islev("hof-invoices.js", "closersHtml", { HOF: { formatDate: String }, esc, money: value => `₺${value}`, isReturn: () => false, sideOf: () => "sale" });
    const doc = { status: "issued", kind: "sale", canManage: true, open: 100, closers: [] };
    const oku = ek => { const html = kart({ ...doc, ...ek }); return [html.includes("karşılıklı kapama için Mahsup Et"), html.includes('data-act="offset"')]; };
    assert.deepEqual([oku({}), oku({ open: 0, inPlan: 100 }), oku({ planId: "p" }), oku({ canManage: false })], [[true, true], [false, false], [false, false], [false, false]]);
    assert.ok(kart({ ...doc, open: 0, inPlan: 100 }).includes("Henüz kapatan yok. Bu fatura taksit kartının içinde; kartın taksitlerinden kapanır."));
  });

  it("A37: 'Devir Denetimi Tutmadı', Sadece Bakiyeyi Aktar seçiliyken öbür seçeneği önerir; öbür seçenekte ileti bugünkü gibi", () => {
    const oneri = "Seçenekler adımında Cari Bakiye Tipi'ni “Borç ve Alacakları Aktar” yapıp devri yeniden deneyin (açık faturalar, taksitler ve borçlar iki seçimde de yeni yıla geçer)";
    const yollar = (secenek, canliKirmizi) => devirUygulamaIletisi("degismez", { adlar: [], farklar: [], canliKirmizi, secenek }).neYapmali;
    for (const [ad, kirmizi] of [["Mutabakat yeşil", []], ["Mutabakat kırmızı", ["Çift yönlü kayıt"]], ["ölçülemedi", null]]) {
      assert.deepEqual([ad, yollar("sadece-bakiye", kirmizi).filter(item => item.includes(oneri)).length, yollar("borc-alacak", kirmizi).filter(item => item.includes("Cari Bakiye Tipi")).length], [ad, 1, 0]);
    }
    assert.ok(yollar("borc-alacak", []).some(item => /aynı yerde durur/.test(item)));
    assert.ok(!yollar("sadece-bakiye", []).some(item => /aynı yerde durur/.test(item)), "denenmemiş yol varken 'aynı yerde durur' denmez");
    assert.match(readFileSync(new URL("../server/routes/devir.mjs", import.meta.url), "utf8"), /canliKirmizi: live \? live\.kirmizi : null, secenek: entry\.option[ ,]/, "devir işi seçimini iletiye verir");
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
    assert.deepEqual([plan.totals.remaining, borc], [0, 0], "taksitlere bölünmemiş 500 de kapanır: kart borcu olmayan caride Kalan göstermez (A32, S129 = A)");
    const mesaj = islev("hof-plans.js", "closeMessage", { money: value => `₺${value.toFixed(2)}` });
    // Bu örnekte kart artık 500 göstermez; cümle, ekrandaki Kalan borçtan ayrı kalırsa (ör. pencere açıkken borç kapanırsa) yine doğru olmalı.
    const acik = " Gerekirse kart “Yeniden Aç” ile açılır.";
    assert.equal(mesaj(plan, 500, borc), `“Ece Kaya” kartı kapatılsın mı? Kartta Kalan ₺500.00 görünüyor ama carinin borcu yok: ödeme planı biter, borç kalmaz. Alacak Yaz girmeyin.${acik}`);
    assert.equal(mesaj(plan, 1000, 300), `Kalan ₺1000.00 açıkken “Ece Kaya” kartı kapatılsın mı? Ödeme planı biter; carinin borcu ₺300.00 olarak kalır, yarından itibaren gecikmiş sayılır. Vazgeçmek için cari kartında Alacak Yaz kullanın.${acik}`);
    const eski = `Kalan ₺500.00 açıkken “Ece Kaya” kartı kapatılsın mı? Ödeme planı biter; kalan borç carinin borcunda kalır, yarından itibaren gecikmiş sayılır. Vazgeçmek için cari kartında Alacak Yaz kullanın.${acik}`;
    assert.deepEqual([mesaj(plan, 500, 500), mesaj(plan, 500, 900), mesaj(plan, 500, null)], [eski, eski, eski], "borç Kalan'ı karşılıyorsa ya da okunamadıysa bugünkü cümle");
    assert.equal(mesaj({ name: "Carisiz" }, 50, null), `Kalan ₺50.00 açıkken “Carisiz” kartı kapatılsın mı? Ödeme planı biter; kalan tutar kartta açık kalır.${acik}`);
  });
});
