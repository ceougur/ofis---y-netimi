// 2.5.2 D4a TUR 9 — İş 2 (BULGU-1, ORTA — BM-D4A2345-EKRAN; DEVİR NEDEN DURDU — kullanıcı 27.11): devirli dosyada devirli carinin TÜRÜNÜ değiştirme, carinin SİLİNMESİ, silinmiş carinin GERİ
// GETİRİLMESİ ve taksit kartının başka cariye AKTARIMI devirden habersiz kilit iletisini ("… (kapatılmış dönem) hareketi var … Gerekirse yönetici dönem kilidini açmalı.") VERMEZ — yönetici
// kilidi devir tabanının altına indiremez ('Kilit Devredilmiş Yılın Altına İnemez'), kullanıcı çıkmaza düşüyordu. Devirli dosyada DEVİR denetimi kilit denetiminden ÖNCE koşar; devirsiz
// dosyada (aynı veri, Dönem Kilidi K) iletiler AYNEN. TEK TABLO: yol × devirli / devirsiz (iki TZ — dosya iki saat diliminde koşulur). Cümleler yanıt gövdesinden AYNEN karşılaştırılır.
// Tabanda (D4a TUR 8 ucu): tür değiştirme devirli dosyada eski kilit iletisini veriyordu — BEKLENEN NEDENLE kırmızı.
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { boot, must } from "./banka-210-ortak.mjs";
import { NOW, K } from "./fixtures/devir-d4b1-ortak.mjs";
import { devirliKur } from "./fixtures/devir-d4a-yeni-yil.mjs";
import { ACC, kg17Senaryo } from "./fixtures/devir-d4a9-ortak.mjs";

const KILIT = /Gerekirse yönetici dönem kilidini açmalı/;

async function hazirla(side) {
  const ids = await kg17Senaryo(side);
  const api = side.api;
  side.server.clock.set("2026-12-20T10:00:00+03:00");
  // Taksit kartı (A; Kayıt Tarihi K öncesi, K öncesi tahsilatlı) — yeni yılda devirle gelir.
  const plan = await must("kart", api.post("/api/workspace/plans", { accountId: ids.a, name: "Çok Satırlı Müşteri", total: "1.200", mode: "auto", count: 3, firstDue: "2026-12-01", registeredOn: "2026-11-01" }));
  await must("kart tahsilatı", api.post(`/api/workspace/plans/${plan.id}/entries`, { kind: "in", amount: "400", date: "2026-12-10", method: "cash" }));
  ids.plan = plan.id;
  // Hareketsiz, silinmiş cari (Silinenler'den geri getirme yolu).
  ids.silinen = (await must("silinecek", api.post(ACC, { name: "Silinmiş Cari", type: "customer", registeredOn: "2026-03-01" }))).id;
  await must("cari sil", api.del(`${ACC}/${ids.silinen}`));
  side.server.clock.set(NOW.time);
  return ids;
}
/** Dört yolun yanıtı: { durum, kod, metin, baslik }. Her yol veri DEĞİŞTİRMEZ (ret) ya da değiştirirse sonradan geri alınmaz — tablo okunur. */
async function yollar(side, ids) {
  const api = side.api;
  const read = response => ({ durum: response.status, kod: response.data?.code || "", metin: response.data?.error || "", baslik: response.data?.ileti?.baslik || "" });
  const account = await must("A", api.get(`${ACC}/${ids.a}`));
  const out = {};
  out.tur = read(await api.put(`${ACC}/${ids.a}`, { name: account.name, type: "supplier" }));
  out.sil = read(await api.del(`${ACC}/${ids.a}`));
  out.kart = read(await api.put(`/api/workspace/plans/${ids.plan}`, { accountId: ids.b }));
  out.geriGetir = read(await api.post("/api/admin/trash/restore", { id: `account:${ids.silinen}` }));
  return out;
}

describe("D4a TUR 9 — İş 2: BULGU-1 — devirli dosyada cari / kart yollarında DEVİR iletisi (kilit iletisi değil)", () => {
  let devirsiz;
  let devirli;
  let tablo;
  before(async () => {
    devirsiz = await boot({ now: NOW });
    const ids = await hazirla(devirsiz);
    devirli = await devirliKur(devirsiz, { K, now: NOW });
    // Devirsiz karşılık: aynı veri, Dönem Kilidi K (devirli dosyadaki kilitle aynı gün).
    await must("kilit K", devirsiz.api.put("/api/admin/period-lock", { lockedUntil: K }));
    tablo = { devirli: await yollar(devirli, ids), devirsiz: await yollar(devirsiz, ids) };
  });
  after(async () => {
    await devirli?.server.close().catch(() => {});
    await devirsiz?.server.close().catch(() => {});
  });

  it("ölçüm dökümü (BULGU-1 TABLOSU; her zaman geçer)", t => {
    t.diagnostic(`TABLO ${JSON.stringify(tablo)}`);
  });

  it("devirli dosyada tür değiştirme: 'Devirli Carinin Türü Değiştirilemez' (kilit iletisi DEĞİL)", () => {
    const row = tablo.devirli.tur;
    assert.equal(row.durum, 409);
    assert.equal(row.kod, "devir-account-type", JSON.stringify(row));
    assert.equal(row.baslik, "Devirli Carinin Türü Değiştirilemez");
    assert.doesNotMatch(row.metin, KILIT);
  });

  it("devirli dosyada carinin silinmesi, kartın aktarımı, geri getirme: kilidi açmayı öneren ileti YOK", () => {
    for (const yol of ["sil", "kart", "geriGetir"]) assert.doesNotMatch(tablo.devirli[yol].metin, KILIT, `${yol}: ${JSON.stringify(tablo.devirli[yol])}`);
  });

  it("devirsiz dosyada (kilit K) tür değiştirme ve kart aktarımı bugünkü kilit iletisi (DEĞİŞMEZ)", () => {
    assert.equal(tablo.devirsiz.tur.durum, 409);
    assert.match(tablo.devirsiz.tur.metin, /^Bu carinin 31\.12\.2026 ve öncesinde \(kapatılmış dönem\) hareketi var; cari türü değiştirilemez\./);
    assert.equal(tablo.devirsiz.kart.durum, 409);
    // 2.5.3 P3b (B 219 / B 230 — kilit retleri dört alanlı biçimde; eski kısa biçim kalmaz) — BEKLENTİ BİLEREK DEĞİŞTİ; yanıt kodu (409) ve ret kararı aynı.
    // 2.5.3 P345b (dar kontrol dk-p345 ORTA-2): BEKLENTİ BİLEREK DEĞİŞTİ — 1. adım nötr ('Yeni bir kayıt giriyorsanız tarihini … seçin'); kod, ret, öbür adımlar AYNEN.
    // 2.5.8 S-258-8 = A: Yeni Borç kartında tarihin adı Borç Tarihi.
    assert.equal(tablo.devirsiz.kart.metin, "Bu kartın Borç Tarihi 01.11.2026 tarihli; 31.12.2026 ve öncesi kapatılmış (kilitli) dönemdir. Kilitli dönemin kayıtları eklenemez, değiştirilemez, silinemez; o dönemin defteri ve raporları kilitlendiği hâliyle kalmalıdır. Yapılacaklar: (1) Yeni bir kayıt giriyorsanız tarihini 01.01.2027 ya da sonraki bir gün seçin. (2) Kilitli dönemde değişiklik gerekiyorsa yönetici dönem kilidini açmalı: Dönem Kilidi'nde Son Kapalı Gün (Dahil) alanına 31.10.2026 yazıp Kilitle'yi seçmeli; değişiklikten sonra kilidi yeniden 31.12.2026 gününe almalı. Gidilecek yer: Yönetim › Sistem › Dönem Kilidi. Verileriniz değişmedi.");
    // Devirli dosyada kart aktarımı devrin iletisini zaten veriyordu (tabanda da; devir-closed) — bekçi.
    assert.equal(tablo.devirli.kart.kod, "devir-closed");
    assert.equal(tablo.devirli.kart.baslik, "Devredilmiş Yıl Değiştirilemez");
    // Silme: iki dosyada da hareket iletisi (Pasife Al önerir; kilit iletisi değil); geri getirme (hareketsiz cari) iki dosyada 200.
    assert.equal(tablo.devirli.sil.kod, "account-has-movements");
    assert.equal(tablo.devirsiz.sil.kod, "account-has-movements");
    assert.equal(tablo.devirli.geriGetir.durum, 200);
    assert.equal(tablo.devirsiz.geriGetir.durum, 200);
  });
});
