// KABUL — LİSTELERİN TOPLAMI = GECİKMİŞ (çürütme 1.2; S-KD3-3 = a). Aralık'ta kapanmış belge yeni yılda yeniden açılınca devirli dosyada da her listede görünür; satırların toplamı cari kartındaki Gecikmiş'tir.
// Okunan yerler (20.02.2027): cari kartı · Cari Listesi · Vade Takip ("Gecikmiş" satırlar) · zil / takvim · Alacak Yaşlandırma "Toplam Gecikmiş" · bakiye. Beklenen ELLE; döküm her hücrenin üstünde.
import { boot, saat, dosyaAc, yurut, cariOku, mutabakat, guvenli, bitis, kart, fat, nakit, iade, borc, dagit, supheli, supheliCikar, kr, tl } from "./ortak-kabul.mjs"; import { H as DV } from "./hucreler-devir.mjs";
const K = "2026-12-31", SUBAT = "2027-02-20";
const H = {
  // L1: bağsız 250 karta döner (10.01) → kart 50, fatura 250 (25.01) yeniden açık → 300. Fatura satırını atlayan liste 50.
  L1: { ad: "yeniden açılan fatura", adim: DV.D08.adim, gec: 300, bakiye: 300, kart: "50@10.01", fatura: [["f", 250, 250]] },
  // L2: aynı düzen, faturasız: kart 300, Borç Yaz 220 (vade 25.01), bağsız 220 → kart 80, borç 220 → 300. Borç satırını atlayan liste 80.
  L2: { ad: "yeniden açılan Borç Yaz", adim: [kart("a", "2026-11-01", 300, 1, "2027-02-10"), borc("2026-11-05", 220, "2027-01-25"), nakit("2026-11-10", 220), dagit("2027-01-06", "a", 1, "2027-01-10")], gec: 300, bakiye: 300, kart: "80@10.01", fatura: [] },
  // L3 (D06): kart 01.03'e alınır; fatura 300'ün 150'si açık ve gecikmiş, kartın 100'ü 01.03'te (gecikmemiş). Bakiye 250.
  L3: { ad: "ileri alınan kart, kısmi fatura", adim: DV.D06.adim, gec: 150, bakiye: 250, kart: "0 | 100@01.03", fatura: [["f", 300, 150]] },
  // L4: Borç Yaz 310 + 190; hepsi (500) şüpheliye alınır, 08.01'de çıkarılır → 500 gecikmiş, listelerde de 500.
  L4: { ad: "tamamı şüpheliden çıkan iki borç", adim: [borc("2026-11-05", 310), borc("2026-11-12", 190), supheli("2026-12-01", 500), supheliCikar("2027-01-08")], gec: 500, bakiye: 500, kart: "", fatura: [] },
  // L5: 900 − 300 (03.01, bağlı) − iade 150 = 450, TEK satır.
  L5: { ad: "Ocak tahsilatı + satıştan iade, tek satır", adim: [fat("f", "2026-12-01", 900, "2027-01-15"), nakit("2027-01-03", 300, "f"), iade("2027-01-12", "f", 150)], gec: 450, bakiye: 450, kart: "", fatura: [["f", 900, 450]] },
  // L6 (D01): 1.000 − 350; 20.02'de 250 + 250 = 500 gecikmiş.
  L6: { ad: "taksite yazılmış tahsilat", adim: DV.D01.adim, gec: 500, bakiye: 650, kart: "250@15.01 250@15.02 150@15.03", fatura: [] },
  // L7 (bekçi): sıradan müşteri 500 − 200.
  L7: { ad: "sıradan müşteri", adim: DV.D14.adim, gec: 300, bakiye: 300, kart: "", fatura: [["f", 500, 300]] },
};
// Yaş: Borç Yaz 10.11.2026, vadesiz → 20.02.2027'de 20 + 31 + 31 + 20 = 102 gün (devrin gününden sayan 50). İkinci cari: 10.11'de 300, 01.12'de 100, 20.12'de bağsız 300 → açık olan 01.12'nin 100'ü: 81 gün.
const YAS = { Q1: { ad: "borcun yaşı: tek borç", adim: [borc("2026-11-10", 300)], gun: 102 }, Q2: { ad: "borcun yaşı: eskisi ödenmiş", adim: [borc("2026-11-10", 300), borc("2026-12-01", 100), nakit("2026-12-20", 300)], gun: 81 } };
// Bugün: yeniden açılan belge açılmaz (L1, L2: kart 300 kalır, fatura listede yok); L3, L6 para 31.12'deki yerinde.
const BUGUN_TUTMAZ = ["L1-devirli", "L1-açık-devirli", "L2-devirli", "L3-devirli", "L3-açık-devirli", "L6-devirli"];
const s = saat("2026-10-30"), side = await boot({ now: s.now }), api = side.api, HEPSI = { ...H, ...YAS };
const D = { ikiz: await dosyaAc(api, "İkiz", HEPSI, { kilit: { "2027-01-05": K } }), devirli: await dosyaAc(api, "Devirli", HEPSI, { devir: { "2027-01-05": K } }) };
await yurut({ s, api, H: HEPSI, dosyalar: D }); s.gun(SUBAT);
for (const [dosya, d] of Object.entries(D)) {
  const { p, O } = d; let ort, hata = "";
  try {
    const [liste, vt, dues, yas] = [await p.ok("Cari Listesi", api.get(p.w("accounts?limit=500"))), await p.ok("Vade Takip", api.get(p.w("overview/vade-takip?from=2026-01-01&to=2030-12-31"))), await p.ok("zil", api.get(p.w("dues"))), await p.rapor("alacak-yaslandirma")];
    ort = { liste, vt, dues, yas };
  } catch (e) { hata = String(e.message).slice(0, 300); }
  const kontrol = no => { if (d.durdu) throw new Error(d.durdu); if (O[no].ret.length) throw new Error(O[no].ret.join(" // ")); if (hata) throw new Error(hata); };
  const para = t => kr(String(t ?? "").replace(/\./g, "").replace(",", ".").replace(/[^\d.-]/g, "")), topla = r => tl(r.reduce((t, x) => t + kr(x.amount), 0));
  const yasSatir = no => { const { headers, rows } = ort.yas, r = rows.find(x => x[0] === O[no].ad) || [], al = ad => { const i = headers.indexOf(ad); if (i < 0) throw new Error(`Alacak Yaşlandırma'da '${ad}' sütunu yok`); return r[i]; }; return { gec: tl(para(al("Toplam Gecikmiş"))), gun: String(al("Vade Gecikme (Gün)")), toplam: tl(para(al("Toplam"))) }; };
  for (const [no, h] of Object.entries(H)) {
    await guvenli(`${no}-${dosya}`, h.ad, `cari ${h.gec} · liste ${h.gec} · Vade Takip ${h.gec} · zil ${h.gec} · Yaşlandırma ${h.gec} · bakiye ${h.bakiye} · kart ${h.kart}`, async () => {
      kontrol(no); const c = await cariOku(p, O[no]), satir = ort.liste.accounts.find(x => x.id === O[no].C);
      return `cari ${c.gec} · liste ${tl(kr(satir.overdueDebt ?? satir.overdue))} · Vade Takip ${topla(ort.vt.rows.filter(x => (x.accountName || x.party) === O[no].ad && x.direction === "in" && x.state === "overdue"))} · zil ${topla((ort.dues.items || []).filter(x => (x.accountId === O[no].C || x.person === O[no].ad) && x.state === "overdue"))} · Yaşlandırma ${yasSatir(no).gec} · bakiye ${c.bakiye} · kart ${c.kart}`;
    });
    await guvenli(`${no}-açık-${dosya}`, "Açık Faturalar (numara · Fatura Tutarı · Kalan)", h.fatura.map(([, t, k]) => `doğru · ${t} · ${k}`).join(" ; ") || "satır yok", async () => { kontrol(no); const { satirlar: r } = await p.acikFaturalar(O[no].C); return r.map((x, i) => `${h.fatura[i] && x.no === O[no].fat[h.fatura[i][0]].no ? "doğru" : `no ${x.no}`} · ${x.tutar / 100} · ${x.kalan / 100}`).join(" ; ") || "satır yok"; });
  }
  for (const [no, h] of Object.entries(YAS)) await guvenli(`${no}-${dosya}`, h.ad, `${h.gun} gün`, () => { kontrol(no); return `${yasSatir(no).gun} gün`; });
  await guvenli(`DEĞİŞMEZ-mutabakat-${dosya}`, "Mutabakat Testi", "yeşil", () => mutabakat(p));
}
await side.server.close(); bitis(BUGUN_TUTMAZ);
