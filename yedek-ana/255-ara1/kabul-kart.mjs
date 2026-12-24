// KABUL — taksit kartının Kalan'ı (S-254-KART-KALAN = B, S-255-9 = A) ve yeni kart sınırı (S-C5C-4 = A, SK-57…59 = A, plan F: 'Yeni Borç' kartının borcu ikinci kez taksitlendirilmez).
// Kalan dört yerden okunur: kart penceresi / Taksitler listesi / cari kartı / Cari Listesi (bütün kartların toplamı). Kapananların adı (plan F): Alacak Yaz ve alış 'İade ile Kapanan'a katılmaz
// (totals.nettedNote, totals.nettedBuy — alan adları iş emri para-3 §3.2). Beklenen ELLE: S2 sırası (vade ↑, belge tarihi ↑, kayıt sırası ↑); döküm hücrenin üstünde.
import { boot, saat, dosyaAc, yurut, mutabakat, guvenli, bitis, dene, kart, fat, taksitliFat, nakit, borc, alacakYaz, iade, karttan, kr, tl, liveOf, read } from "./ortak-kabul.mjs";
const alis = (g, t) => [g, (p, o) => p.fatura(o.C, g, 1, { rest: "open" }, { fiyat: t, kind: "purchase" })];
const borcKarti = (ad, g, t, n, ilk) => [g, async (p, o) => { o.kart[ad] = await p.borcKarti(o.C, g, t, n, ilk); }];
const sonHareketSil = g => [g, async (p, o) => { const e = read(p.dosya, "SELECT id FROM account_entries WHERE account_id = ? AND kind = 'credit'", o.C)[0]; await p.ok("hareket sil", p.api.del(p.w(`accounts/${o.C}/entries/${e.id}`))); }];
const kartSil = (g, ad) => [g, (p, o) => p.ok("kart sil", p.api.del(p.w(`plans/${o.kart[ad]}`)))];
const kartGeri = (g, ad) => [g, async (p, o) => { const t = await p.ok("Silinenler", p.api.get(p.adres("/api/admin/trash"))); const x = (Array.isArray(t) ? t : t.items || []).find(i => i.kind === "plan" && (i.ref === o.kart[ad] || JSON.stringify(i).includes(o.kart[ad]))); if (!x) throw new Error("kart Silinenler'de yok"); await p.ok("geri yükle", p.api.post(p.adres("/api/admin/trash/restore"), { id: x.id })); }];
const toplu = (g, n, ilk) => [g, async (p, o) => { const r = await p.ok("toplu kart", p.api.post(p.w("accounts/bulk-plan"), { ids: [o.C], amountMode: "balance", count: n, firstDue: ilk })); o.yanit.toplu = `açılan ${r.created} toplam ${r.total}`; const { plans } = await p.ok("cari", p.api.get(p.w(`accounts/${o.C}`))); for (const k of plans) if (!Object.values(o.kart).includes(k.id)) o.kart.toplu = k.id; }];
const G = i => `2026-09-${String(i).padStart(2, "0")}`;
// SINIR düzeni: fatura 1.000 (vadesi geçmiş) → Mevcut Borç kartı 700 (350 + 350, 15.01 ve 15.02) → bağsız 650: karta girmemiş 300 (vadesi eski), sonra ilk taksit 350 → kart Kalan 350 → fatura 500.
// Bakiye 1.000 − 650 + 500 = 850; karta girmemiş açık borç 500. Bakiyeden kartın KENDİ kalanını (700) düşen eski kural 150 der; hiçbir kartı düşmeyen 850.
const SINIR = [fat("f", G(1), 1000, ""), borcKarti("a", G(2), 700, 2, "2027-01-15"), nakit(G(3), 650), fat("g", G(4), 500, "")];
const IKINCI = [...SINIR, borcKarti("b", G(5), 500, 1, "2027-03-01")];
// b: kartlar "toplam/tahsil/iade/alacak yaz/alış/kalan [taksit kalanları]" · liste/cari/Cari Listesi Kalan · bakiye
const H = {
  // K1: Alacak Yaz 150 en eski taksiti kapatır: 150,300,300,300 → Kalan 1.050.
  K1: { ad: "kart 1.200 + Alacak Yaz 150", adim: [kart("a", G(1), 1200, 4, "2027-01-15"), alacakYaz(G(2), 150)], b: "1200/0/0/150/0/1050 [150,300,300,300] · 1050 1050 1050 · 1050" },
  // K2 (S118 = B): karttan 1.100 kabul (kartın kendi kalanı 1.200). Alacak Yaz'a 1.200 − 1.100 = 100 yer kalır; Kalan 0; bakiye 1.200 − 150 − 1.100 = −50.
  K2: { ad: "K1 + karttan 1.100", adim: [kart("a", G(1), 1200, 4, "2027-01-15"), alacakYaz(G(2), 150), karttan(G(3), "a", 0, 1100)], b: "1200/1100/0/100/0/0 [0,0,0,0] · 0 0 0 · -50" },
  // K3: alış 130 → 170,300,300,300 → 1.070; adı alış.
  K3: { ad: "kart 1.200 + aynı kişiden 130'luk alış", adim: [kart("a", G(1), 1200, 4, "2027-01-15"), alis(G(2), 130)], b: "1200/0/0/0/130/1070 [170,300,300,300] · 1070 1070 1070 · 1070" },
  // K4: 150 + 350 + 70 = 570 → 0,30,300,300 = 630.
  K4: { ad: "Alacak Yaz 150 + bağsız 350 + alış 70", adim: [kart("a", G(1), 1200, 4, "2027-01-15"), alacakYaz(G(2), 150), nakit(G(3), 350), alis(G(4), 70)], b: "1200/350/0/150/70/630 [0,30,300,300] · 630 630 630 · 630" },
  // K5: bağsız 450 + Alacak Yaz 600 > 800 → Alacak Yaz'ın 350'si karta sığar, Kalan 0, bakiye −250.
  K5: { ad: "Alacak Yaz borcu aşar", adim: [kart("a", G(1), 800, 2, "2027-01-15"), nakit(G(2), 450), alacakYaz(G(3), 600)], b: "800/450/0/350/0/0 [0,0] · 0 0 0 · -250" },
  // K6 (bekçi): Alacak Yaz silinince Kalan eski hâline döner.
  K6: { ad: "Alacak Yaz silinir", adim: [kart("a", G(1), 1200, 4, "2027-01-15"), alacakYaz(G(2), 150), sonHareketSil(G(3))], b: "1200/0/0/0/0/1200 [300,300,300,300] · 1200 1200 1200 · 1200" },
  // K7: tek Mevcut Borç kartı 900, bağsız 400 → 500; Alacak Yaz 200 → 300. Kart tutarı küçülmez.
  K7: { ad: "tek Mevcut Borç kartı + bağsız 400 + Alacak Yaz 200", adim: [fat("f", G(1), 900, ""), borcKarti("a", G(2), 900, 3, "2027-01-15"), nakit(G(3), 400), alacakYaz(G(4), 200)], b: "900/400/0/200/0/300 [0,0,300] · 300 300 300 · 300" },
  // K8 / K9: aynı adlı iki cari; Alacak Yaz yalnız birinde.
  K8: { cariAdi: "Aynı Adlı", ad: "aynı adlı 1: Alacak Yaz 90", adim: [kart("a", G(1), 600, 2, "2027-01-15"), alacakYaz(G(2), 90)], b: "600/0/0/90/0/510 [210,300] · 510 510 510 · 510" },
  K9: { cariAdi: "Aynı Adlı", ad: "aynı adlı 2: hareketsiz", adim: [kart("a", G(1), 600, 2, "2027-01-15")], b: "600/0/0/0/0/600 [300,300] · 600 600 600 · 600" },
  // S1: sınır 500: 850 ve 500,01 RET, 500 KABUL. Kartlar 350 + 500 = bakiye 850.
  S1: { ad: "yeni kart sınırı", adim: [...SINIR, dene("850", borcKarti("x", G(5), 850, 1, "2027-03-01")), dene("500.01", borcKarti("x", G(5), 500.01, 1, "2027-03-01")), dene("500", borcKarti("b", G(5), 500, 1, "2027-03-01"))], b: "700/350/0/0/0/350 [0,350] ; 500/0/0/0/0/500 [500] · 850 850 850 · 850", yanit: { 850: "RET 500,00", "500.01": "RET 500,00", 500: "KABUL" } },
  // S2: Alacak Yaz 120 en eski vadeye (kart a, 15.02): 230 + 500 = 730. Kart tutarları değişmez.
  S2: { ad: "S1 + Alacak Yaz 120", adim: [...IKINCI, alacakYaz(G(6), 120)], b: "700/350/0/120/0/230 [0,230] ; 500/0/0/0/0/500 [500] · 730 730 730 · 730" },
  // S3: 200'lük yeni fatura ve tam iadesi iki kartı da etkilemez (kesmenin doğrusu 0; eski ölçü ikinci kartı 350 keser).
  S3: { ad: "S1 + yeni fatura 200 ve tam iadesi", adim: [...IKINCI, fat("h", G(6), 200, ""), iade(G(7), "h", 200)], b: "700/350/0/0/0/350 [0,350] ; 500/0/0/0/0/500 [500] · 850 850 850 · 850" },
  // S4 (bekçi, SK-59): fatura 700 + tek taksitli fatura 400 → sınır 700; kartlar 400 + 700 = 1.100.
  S4: { ad: "taksitli faturanın taksitleri sınırın dışında", adim: [fat("f", G(1), 700, ""), taksitliFat("t", G(1), 400, 1, "2027-02-01"), dene("1100", borcKarti("x", G(2), 1100, 2, "2027-01-15")), dene("700.01", borcKarti("x", G(2), 700.01, 2, "2027-01-15")), dene("700", borcKarti("b", G(2), 700, 2, "2027-01-15"))], b: "400/0/0/0/0/400 [400] ; 700/0/0/0/0/700 [350,350] · 1100 1100 1100 · 1100", yanit: { 1100: "RET 700,00", "700.01": "RET 700,00", 700: "KABUL" } },
  // S5: 'Yeni Borç' kartı 900 varken taksitlendirilecek borç yok; Borç Yaz 250 gelince yalnız 250.
  S5: { ad: "'Yeni Borç' kartı ikinci kez taksitlendirilmez", adim: [kart("a", G(1), 900, 3, "2027-01-15"), dene("900", borcKarti("x", G(2), 900, 3, "2027-01-15")), borc(G(3), 250), dene("250.01", borcKarti("x", G(4), 250.01, 1, "2027-04-01")), dene("250", borcKarti("b", G(4), 250, 1, "2027-04-01"))], b: "900/0/0/0/0/900 [300,300,300] ; 250/0/0/0/0/250 [250] · 1150 1150 1150 · 1150", yanit: { 900: "RET borcu yok", "250.01": "RET 250,00", 250: "KABUL" } },
  // S6: ikinci kart silinir, geri yüklenir (arada para yok) → S1'in sonu.
  S6: { ad: "ikinci kart silinip geri yüklenir", adim: [...IKINCI, kartSil(G(6), "b"), dene("geri", kartGeri(G(7), "b"))], b: "700/350/0/0/0/350 [0,350] ; 500/0/0/0/0/500 [500] · 850 850 850 · 850", yanit: { geri: "KABUL" } },
  // S7: arada bağsız 400 → fatura g'nin 400'ünü kapatır (vadesi en eski); taksitlendirilebilecek 100 < 500 → RET. Kart a 350 + karta girmemiş 100 = 450.
  S7: { ad: "arada para alınınca geri yükleme reddedilir", adim: [...IKINCI, kartSil(G(6), "b"), nakit(G(7), 400), dene("geri", kartGeri(G(8), "b"))], b: "700/350/0/0/0/350 [0,350] · 350 350 350 · 450", yanit: { geri: "RET 100,00" }, sil: "b" },
  // S8: Toplu kart ('Carinin mevcut borcu') 500 açar.
  S8: { ad: "toplu kart sınırı", adim: [...SINIR, toplu(G(5), 1, "2027-03-01")], b: "700/350/0/0/0/350 [0,350] ; 500/0/0/0/0/500 [500] · 850 850 850 · 850", yanit: { toplu: "açılan 1 toplam 500" } },
};
// Kartın gününe (ya da öncesine) karttan SONRA yazılan Alacak Yaz / alış (ana oturum, 24.12.2026 18:10; kullanıcının örneği 900 / 100 / 800 aynı gün de tutmalı). Kapama sırası kararı (S97 = A) aynen:
// o günün kalemleri önce netleşir, kart 800 borç taşır, son taksitten kırpılır → satırlar 300 + 300 + 200; üstteki Kalan satırların toplamıdır.
const geriye = (g, t, tarih) => [g, (p, o) => p.kayit(o.C, "credit", t, tarih)];
const KART900 = [fat("f", G(1), 900, ""), borcKarti("a", G(3), 900, 3, "2027-01-15")];
Object.assign(H, {
  A1: { ad: "kart 900 + AYNI GÜN Alacak Yaz 100", adim: [...KART900, alacakYaz(G(3), 100)], b: "900/0/0/100/0/800 [300,300,200] · 800 800 800 · 800" },
  A2: { ad: "kart 900 + aynı gün 130'luk alış", adim: [...KART900, alis(G(3), 130)], b: "900/0/0/0/130/770 [300,300,170] · 770 770 770 · 770" },
  A3: { ad: "geriye tarihli Alacak Yaz 120 (kart gününden önce)", adim: [...KART900, geriye(G(5), 120, G(2))], b: "900/0/0/120/0/780 [300,300,180] · 780 780 780 · 780" },
  A4: { ad: "aynı gün Alacak Yaz 100 ve alış 50, sonra bağsız 300", adim: [...KART900, alacakYaz(G(3), 100), alis(G(3), 50), nakit(G(6), 300)], b: "900/300/0/100/50/450 [0,300,150] · 450 450 450 · 450" },
  A5: { ad: "aynı gün Alacak Yaz 100, sonra 80 daha", adim: [...KART900, alacakYaz(G(3), 100), alacakYaz(G(6), 80)], b: "900/0/0/180/0/720 [220,300,200] · 720 720 720 · 720" },
});
// MAHSUP ET (ana oturum, 24.12.2026 18:30): karar (2) — bağ faturayı kapatır, kart o kadar az borç taşır, son taksitten kırpılır (EK-2B 32); üstteki Kalan satırların toplamıdır, adı 'Alış ile Kapanan'.
// Mahsupsuz alış 300: 0,300,300 = 600 (S-255-9 = A); Mahsup Et sonrası 300,300,0 = 600: toplam aynı kalmalı. Yarım mahsup 100: kart 800 taşır (300,300,200), alışın kalan 200'ü en eski taksite → 100,300,200 = 600.
const alisAd = (ad, g, t) => [g, async (p, o) => { (o.a ||= {})[ad] = (await p.fatura(o.C, g, 1, { rest: "open" }, { fiyat: t, kind: "purchase" })).id; }];
const mahsup = (g, f, a, t) => [g, async (p, o) => { (o.m ||= []).push(await p.mahsup(o.fat[f].id, "invoice", o.a[a], t, g)); }];
const M900 = [...KART900, alisAd("x", G(4), 300)];
Object.assign(H, {
  M0: { ad: "kart 900 + alış 300, Mahsup Et'ten önce", adim: M900, b: "900/0/0/0/300/600 [0,300,300] · 600 600 600 · 600" },
  M1: { ad: "kart 900 + alış 300 + Mahsup Et 300", adim: [...M900, mahsup(G(5), "f", "x", 300)], b: "900/0/0/0/300/600 [300,300,0] · 600 600 600 · 600" },
  M2: { ad: "yarım Mahsup Et 100", adim: [...M900, mahsup(G(5), "f", "x", 100)], b: "900/0/0/0/300/600 [100,300,200] · 600 600 600 · 600" },
  // Yeni 400'lük fatura: bakiye 1.000, sınır 1.000 − 600 = 400.
  M3: { ad: "Mahsup Et'ten sonra yeni kart sınırı", adim: [...M900, mahsup(G(5), "f", "x", 300), fat("y", G(6), 400, ""), dene("400.01", borcKarti("z", G(7), 400.01, 1, "2027-05-01")), dene("400", borcKarti("b", G(7), 400, 1, "2027-05-01"))], b: "900/0/0/0/300/600 [300,300,0] ; 400/0/0/0/0/400 [400] · 1000 1000 1000 · 1000", yanit: { "400.01": "RET 400,00", 400: "KABUL" } },
  // Bağsız 250 en eski taksite: 50,300,0 = 350.
  M4: { ad: "Mahsup Et'ten sonra bağsız 250", adim: [...M900, mahsup(G(5), "f", "x", 300), nakit(G(6), 250)], b: "900/250/0/0/300/350 [50,300,0] · 350 350 350 · 350" },
});
// Devirli dosyada aynı sayılar (S-KD3-3 = a): adımlar devirden önce; S1'in ikinci kartı devirden SONRA açılır. Kart penceresindeki toplam / tahsil / kapanan da ikizle aynı beklenir.
const DEV = {
  V1: { ad: "K1 devredilmiş dosyada", adim: H.K1.adim, b: H.K1.b }, V3: { ad: "K3 devredilmiş dosyada", adim: H.K3.adim, b: H.K3.b },
  V4: { ad: "A1 devredilmiş dosyada", adim: H.A1.adim, b: H.A1.b }, V5: { ad: "A4 devredilmiş dosyada", adim: H.A4.adim, b: H.A4.b },
  V6: { ad: "M1 devredilmiş dosyada", adim: H.M1.adim, b: H.M1.b }, V7: { ad: "M4 devredilmiş dosyada", adim: H.M4.adim, b: H.M4.b },
  V2: { ad: "sınır devredilmiş dosyada", adim: [...SINIR, dene("500.01", borcKarti("x", "2027-01-06", 500.01, 1, "2027-03-01")), dene("500", borcKarti("b", "2027-01-06", 500, 1, "2027-03-01"))], b: H.S1.b, yanit: { "500.01": "RET 500,00", 500: "KABUL" } },
};
// Bugün (4dc6c5185), nedeni okunarak: Kalan Alacak Yaz / alış kadar yüksek ve kapanan adları yok (K…); sınır 150,00 (bakiye 850 − kartın kendi kalanı 700) olduğu için ikinci kart açılamaz (S1–S3, S6–S8, V2);
// S5'te 'Yeni Borç' kartının üstüne 900 KABUL; V1, V3'te kapanan 'Tahsil Edilen' görünür.
const BUGUN_TUTMAZ = ["A1", "A2", "A3", "A4", "A5", "V4", "V5", "M0", "M1", "M2", "M3", "M3-yanıt", "M4", "V6", "V7", "K1", "K2", "K3", "K4", "K5", "K7", "K8", "S1", "S1-yanıt", "S2", "S3", "S5", "S5-yanıt", "S6", "S6-yanıt", "S7", "S7-yanıt", "S8", "S8-yanıt", "V1", "V2", "V2-yanıt", "V3"];
const s = saat("2026-08-30"), side = await boot({ now: s.now }), api = side.api;
const D = { tek: await dosyaAc(api, "Kart", H), devirli: await dosyaAc(api, "Kart Devirli", DEV, { devir: { "2027-01-05": "2026-12-31" } }) };
const { at } = await import("./ortak-kabul.mjs"); for (const d of Object.values(D)) { d.p.dosya = liveOf(side, d.co); d.p.adres = u => at(u, d.co); }
async function kartlar(p, o, sil) {
  const cari = await p.ok("cari", api.get(p.w(`accounts/${o.C}`))), liste = (await p.ok("Taksitler", api.get(p.w("plans?status=all&limit=500")))), satir = (await p.ok("Cari Listesi", api.get(p.w("accounts?limit=500")))).accounts.find(x => x.id === o.C), T = [];
  const n = v => tl(kr(v)); let pencere = 0, tablo = 0;
  for (const [ad, id] of Object.entries(o.kart)) { if (ad === sil) continue; const { items, totals: t } = await p.ok("kart", api.get(p.w(`plans/${id}`))); pencere += kr(t.remaining); tablo += kr(((liste.plans || liste.rows || []).find(x => x.id === id) || {}).totals?.remaining); T.push(`${n(t.total)}/${n(t.paid)}/${n(t.returned)}/${n(t.nettedNote)}/${n(t.nettedBuy)}/${n(t.remaining)} [${items.map(i => n(i.remaining)).join(",")}]`); }
  return `${T.join(" ; ")} · ${tl(tablo)} ${n(cari.plans.reduce((x, k) => x + Number(k.totals.remaining), 0))} ${n(satir.planRemaining)} · ${n(cari.totals.balance)}`;
}
const kisa = m => (!m ? "yapılmadı" : m.startsWith("RET") ? `RET ${/borcu yok/.test(m) ? "borcu yok" : (/borcu ([\d.]+,\d\d) TL/.exec(m) || /([\d.]+,\d\d) TL/.exec(m) || ["", m.slice(4, 160)])[1]}` : m);
await yurut({ s, api, H, dosyalar: { tek: D.tek }, to: "2026-09-30" }); s.gun("2026-09-30"); const sonuc = {};
for (const [no, h] of Object.entries(H)) { const o = D.tek.O[no]; await guvenli(no, h.ad, h.b, async () => { if (o.ret.length) throw new Error(o.ret.join(" // ")); return kartlar(D.tek.p, o, h.sil); }); if (h.yanit) await guvenli(`${no}-yanıt`, h.ad, h.yanit, () => Object.fromEntries(Object.keys(h.yanit).map(k => [k, kisa(o.yanit[k])]))); }
await guvenli("DEĞİŞMEZ-mutabakat", "Mutabakat Testi", "yeşil", () => mutabakat(D.tek.p));
// Kasa: K2 1.100 + K4 350 + K5 450 + K7 400 + (S1, S2, S3, S6, S7, S8: 6 × 650) + S7 400 = 6.600.
await guvenli("DEĞİŞMEZ-kasa", "100 Kasa", "7150", async () => String((await D.tek.p.hesap("100")) / 100));
await yurut({ s, api, H: DEV, dosyalar: { devirli: D.devirli } }); s.gun("2027-01-10");
for (const [no, h] of Object.entries(DEV)) { const o = D.devirli.O[no]; await guvenli(no, h.ad, h.b, async () => { if (D.devirli.durdu) throw new Error(D.devirli.durdu); if (o.ret.length) throw new Error(o.ret.join(" // ")); return kartlar(D.devirli.p, o); }); if (h.yanit) await guvenli(`${no}-yanıt`, h.ad, h.yanit, () => Object.fromEntries(Object.keys(h.yanit).map(k => [k, kisa(o.yanit[k])]))); }
await guvenli("DEĞİŞMEZ-mutabakat-devirli", "Mutabakat Testi", "yeşil", () => mutabakat(D.devirli.p));
await side.server.close(); bitis(BUGUN_TUTMAZ);
