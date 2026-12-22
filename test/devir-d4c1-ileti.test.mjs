// 2.5.2 D4c TUR 1 — DEVİR NEDEN DURDU (kullanıcı 27.11.2026 11:39 UTC, AYNEN: "devir yapılırken bir sebeple duruyorya, nedenini kullanıcıya açıkça türkçe yazsın program, önerilerine ek
// olarak bunuda uygula."): Devri Geri Al'ın her ret / durma / uyarı nedeni dört alanlı (ne oldu — gerçek değerlerle; neden; ne yapmalı — adım adım; nereye), iç kod / İngilizce / alan adı /
// tablo adı / ISO tarih yok. KAYNAK TARAMASI: Geri Al'ın kodunda (routes/devir.mjs, lib/devir/undo.mjs) kullanılan her neden kataloğun bir anahtarı (bilinmeyene düşüp "beklenmeyen" demesin).
// D3T3_KATALOG_DIR verilirse cümleler katalog dosyasına yazılır (ana oturumun okuması için).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { katalogaYaz } from "./fixtures/devir-d3-ileti-katalog.mjs";

const iletiler = await import("../server/lib/devir/iletiler.mjs");
const reader = await import("../server/lib/devir/plan-reader.mjs");
const tables = new RegExp(`\\b(${Object.keys(reader.DEVIR_TABLE_CLASSES).join("|")})\\b`);
const lines = text => text.split(/\r?\n/);
const source = rel => readFileSync(new URL(`../server/${rel}`, import.meta.url), "utf8");
const SAMPLES = {
  "arsiv-yok": { yil: "2026" },
  "son-devir-degil": { yil: "2025", sonYil: "2026" },
  "devir-tutarsiz": { yil: "2026" },
  "yedek-yok": { yil: "2026", ad: "2027-01-05T07-00-00-000Z-devir-oncesi-2026" },
  "yedek-bozuk": { yil: "2026", eksik: 1, degismis: 2, fazla: 0 },
  "yedek-baska": { yil: "2026", neden: "sirket", sirket: "002 · Örnek Ticaret" },
  "onay-eksik": { kod: "002", sozcuk: "GERİ AL" },
  "gerekce-eksik": {},
  parola: {},
  "ikinci-onay": { sayi: 37, onayli: 36, yil: "2026", tablolar: [{ ad: "Kasa Hareketleri", eklenen: 30 }, { ad: "Cariler", degisen: 5 }, { ad: "Faturalar", silinen: 2 }] },
  "geri-al-suruyor": { sirket: "001 · Merkez" },
  "bekleyen-geri-yukleme": { hazirlayan: "Ofis Yöneticisi", an: "2027-01-05T10:15:00.000Z" },
  "yedek-alinamadi": { neden: "diskte yer yok" },
  "disk-dolu": { gerekBayt: 3 * 1024 * 1024 * 1024, bosBayt: 512 * 1024 * 1024 },
  "kayit-degisti": { sayi: 38, onayli: 37 },
  "kilitli-dosya": {},
  kesinti: {},
  beklenmeyen: {},
  "acilista-uygulanamadi": { yil: "2026" },
  "sonuc-okunamadi": { yil: "2026" }, // 2.5.4 (devir 3.4-2)
  "yeniden-baslatma": { sirket: "001 · Merkez", yil: "2026", istendi: true },
  "arsiv-tasinamadi": { yil: "2026" },
  "eksik-dosya": { adet: 3 },
  "tamamlanmasi-acilista": { yil: "2026" },
};
const WARNINGS = ["yeniden-baslatma", "arsiv-tasinamadi", "eksik-dosya", "tamamlanmasi-acilista"];

describe("D4c tur 1 — Devri Geri Al'ın iletileri (DEVİR NEDEN DURDU)", () => {
  it("kataloğun HER nedeni üretilir: dört alan temiz, tablo adı yok, durduranlarda en az iki adım ve verinin hâlini söyleyen güvence; uyarılar 'uyarir'", () => {
    assert.ok(iletiler.DEVIR_GERI_AL_KODLARI, "Devri Geri Al'ın iletileri yok (eski kod)");
    assert.deepEqual([...iletiler.DEVIR_GERI_AL_KODLARI].sort(), Object.keys(SAMPLES).sort(), "yeni neden eklendiyse burada da üretilmeli");
    assert.deepEqual([...iletiler.DEVIR_GERI_AL_UYARILARI].sort(), [...WARNINGS].sort());
    for (const [kod, ayrinti] of Object.entries(SAMPLES)) {
      for (const sample of [ayrinti, {}]) {
        const ileti = iletiler.devirGeriAlIletisi(kod, sample);
        assert.equal(ileti.kod, `geri-al:${kod}`);
        assert.deepEqual(iletiler.iletiDenetimi(ileti), [], `${kod}: ${ileti.metin}`);
        for (const value of [ileti.baslik, ileti.neOldu, ileti.neden, ileti.metin, ...ileti.neYapmali]) {
          assert.equal(tables.test(value), false, `${kod}: tablo adı — ${value}`);
          assert.doesNotMatch(value, /undefined|null|NaN|\$\{|\d{4}-\d{2}-\d{2}T|\(\)|“”|  /, `${kod}: boş / iç değer — ${value}`);
        }
        assert.ok(ileti.nereye?.ekran, `${kod}: gidilecek yer`);
        if (WARNINGS.includes(kod)) {
          assert.equal(ileti.seviye, "uyarir", kod);
          assert.ok(ileti.neYapmali.length >= 1, kod);
        } else {
          assert.equal(ileti.seviye, "durdurur", kod);
          assert.ok(ileti.neYapmali.length >= 2, `${kod}: adım adım`);
          // 2.5.4: sonucu okunamayan geri almada şirketin hâli bilinmiyor — 'Verileriniz değişmedi' DENMEZ.
          if (kod === "sonuc-okunamadi") assert.doesNotMatch(ileti.metin, /Verileriniz değişmedi/, `${kod}: bilinmeyen hâl için güvence yok`);
          else assert.match(ileti.metin, /Verileriniz değişmedi/, `${kod}: güvence`);
        }
        if (sample === ayrinti) katalogaYaz("devir-d4c1-ileti", "Devri Geri Al — örnek değerler", ileti, "katalog");
      }
    }
    const one = (kod, ayrinti) => iletiler.devirGeriAlIletisi(kod, ayrinti);
    assert.match(one("son-devir-degil", SAMPLES["son-devir-degil"]).metin, /2025 yılının devri geri alınmak istendi; şirketin son devri 2026 yılına ait\. .*Yapılacaklar: \(1\) Önce 2026 yılının devrini geri alın\. \(2\) Sonra gerekiyorsa 2025 yılının devrini geri alın/);
    assert.equal(one("ikinci-onay", SAMPLES["ikinci-onay"]).neOldu, "2026 devrinden sonra şirkette 37 kayıt girildi ya da değişti (Kasa Hareketleri 30, Cariler 5 ve Faturalar 2); onayladığınız sayı 36 idi.");
    assert.match(one("yedek-bozuk", SAMPLES["yedek-bozuk"]).neOldu, /denetimden geçmedi \(1 dosya eksik, 2 dosya değişmiş\)/);
    assert.match(one("yedek-baska", SAMPLES["yedek-baska"]).neOldu, /başka bir şirkete ait \(002 · Örnek Ticaret\)/);
    assert.match(one("yedek-baska", { yil: "2026", neden: "sonra" }).neOldu, /2026 devrinden sonra alınmış/);
    assert.match(one("disk-dolu", SAMPLES["disk-dolu"]).neOldu, /en az 3\.072,00 MB boş yer gerekiyor, 512,00 MB var|en az 3,00 GB boş yer gerekiyor, 512,00 MB var/);
    assert.match(one("bekleyen-geri-yukleme", SAMPLES["bekleyen-geri-yukleme"]).neOldu, /\(hazırlayan Ofis Yöneticisi, 05\.01\.2027 saat \d{2}:15\)/);
    assert.match(one("yeniden-baslatma", { ...SAMPLES["yeniden-baslatma"], istendi: false }).metin, /Programı kapatıp yeniden açın/);
    assert.equal(iletiler.devirGeriAlIletisi("bilinmeyen-kod").kod, "geri-al:beklenmeyen", "bilinmeyen kod → beklenmeyen (Türkçe, güvenceli)");
  });

  it("bakım kapısı: Geri Al'ın bakımı ve 001'in Geri Al bekleyişi kendi cümlesiyle (devrin cümleleri aynen)", () => {
    const undo = iletiler.bakimKapisiIletisi({ label: "002 · Örnek", reason: "devri-geri-al" });
    assert.match(undo.metin, /“002 · Örnek” şirketinde devir geri alınıyor; bu sırada kayıt girilemez\. Devir geri alınırken şirketin dosyası devir öncesi yedekle değiştirilir; araya giren kayıt kaybolurdu\./);
    const wait = iletiler.bakimKapisiIletisi({ label: "001 · Merkez", reason: "devri-geri-al" }, { yenidenBaslatma: true });
    assert.match(wait.metin, /devri geri alma hazırlandı, program yeniden başlatılmayı bekliyor; bu sırada kayıt girilemez\. Devir öncesi dosya program yeniden başlarken devreye girer/);
    const devir = iletiler.bakimKapisiIletisi({ label: "001 · Merkez", reason: "devir" }, { yenidenBaslatma: true });
    assert.match(devir.metin, /yıl sonu devri hazırlandı, program yeniden başlatılmayı bekliyor/);
    for (const ileti of [undo, wait, devir]) assert.deepEqual(iletiler.iletiDenetimi(ileti), []);
  });

  it("KAYNAK TARAMASI: Geri Al'ın kodundaki her neden (devirGeriAlIletisi / undoRefuse / geriAlNeden / kod:) kataloğun anahtarı; katalog kaynağı = DEVIR_GERI_AL_KODLARI", () => {
    assert.ok(iletiler.DEVIR_GERI_AL_KODLARI, "Devri Geri Al'ın iletileri yok (eski kod)");
    const known = new Set(iletiler.DEVIR_GERI_AL_KODLARI);
    const used = new Set();
    for (const rel of ["routes/devir.mjs", "lib/devir/undo.mjs"]) {
      for (const line of lines(source(rel))) {
        for (const match of line.matchAll(/(?:devirGeriAlIletisi|undoRefuse)\((?:\d{3}, )?"([a-z0-9-]+)"/g)) used.add(match[1]);
        for (const match of line.matchAll(/geriAlNeden: "([a-z0-9-]+)"/g)) used.add(match[1]);
      }
    }
    // undo.mjs'in döndürdüğü nedenler ({ kod: "..." }) de katalogda olmalı.
    for (const line of lines(source("lib/devir/undo.mjs"))) for (const match of line.matchAll(/kod: "([a-z0-9-]+)"/g)) used.add(match[1]);
    assert.ok(used.size >= 15, `taranan neden sayısı az: ${[...used]}`);
    for (const kod of used) assert.ok(known.has(kod), `kodda kullanılan ama katalogda olmayan neden: ${kod}`);
    const block = source("lib/devir/iletiler.mjs").split("const DEVIR_GERI_AL_NEDENLERI = Object.freeze({")[1];
    assert.ok(block, "katalog kaynakta bulunamadı");
    const keys = [];
    for (const line of lines(block.split(/\r?\n\}\);/)[0])) {
      const match = /^ {2}"?([a-z][a-z0-9-]*)"?: (?:\(|async)/.exec(line);
      if (match) keys.push(match[1]);
    }
    assert.deepEqual(keys.sort(), [...known].sort(), "kaynaktaki tablo anahtarları = dışa verilen kodlar");
  });
});

describe("D4c tur 1 — Geri Al'ın saf yardımcıları (yalnız son devir; yedek seçimi; onay sözcüğü)", () => {
  it("undoTargetOf: iki yıllık zincirde öncekinin Geri Al'ı 'son-devir-degil'; kayıt ↔ canlı çalışma farkı 'devir-tutarsiz'; yıl verilmezse son", async () => {
    const undo = await import("../server/lib/devir/undo.mjs").catch(() => null);
    assert.ok(undo?.undoTargetOf, "Devri Geri Al yok (eski kod)");
    const archives = [{ year: "2025", runId: "devir-2025-a" }, { year: "2026", runId: "devir-2026-b" }];
    const live = [{ year: "2025", runId: "devir-2025-a" }, { year: "2026", runId: "devir-2026-b" }];
    assert.deepEqual(undo.undoTargetOf({ archives, liveYears: live, year: "2025" }), { kod: "son-devir-degil", ayrinti: { yil: "2025", sonYil: "2026" } });
    assert.equal(undo.undoTargetOf({ archives, liveYears: live }).entry.year, "2026");
    assert.equal(undo.undoTargetOf({ archives, liveYears: live, year: "2026" }).entry.runId, "devir-2026-b");
    assert.equal(undo.undoTargetOf({ archives, liveYears: [{ year: "2026", runId: "devir-2026-x" }] }).kod, "devir-tutarsiz");
    assert.equal(undo.undoTargetOf({ archives, liveYears: [] }).kod, "devir-tutarsiz");
    assert.equal(undo.undoTargetOf({ archives: [], liveYears: live }).kod, "arsiv-yok");
    assert.equal(undo.undoTargetOf({ archives, liveYears: live, year: "2024" }).kod, "arsiv-yok");
  });
  it("pickDevirBackup: kayıttaki ad; yoksa aynı yılın devir-öncesi etiketli + AYNI çalışmalı yedeği; yarım → bozuk; başka devrin → başka", async () => {
    const undo = await import("../server/lib/devir/undo.mjs").catch(() => null);
    assert.ok(undo?.pickDevirBackup, "Devri Geri Al yok (eski kod)");
    const entry = { year: "2026", runId: "r1", backup: "" };
    const ok1 = { name: "a", state: "tamam", label: "devir-oncesi-2026", runId: "r1" };
    const other = { name: "b", state: "tamam", label: "devir-oncesi-2026", runId: "r0" };
    assert.equal(undo.pickDevirBackup({ list: [other, ok1], entry, year: "2026" }).backup.name, "a");
    assert.equal(undo.pickDevirBackup({ list: [other], entry, year: "2026" }).kod, "yedek-yok");
    assert.equal(undo.pickDevirBackup({ list: [other], entry: { ...entry, backup: "b" }, year: "2026" }).kod, "yedek-baska");
    assert.equal(undo.pickDevirBackup({ list: [{ ...ok1, state: "yarim" }], entry: { ...entry, backup: "a" }, year: "2026" }).kod, "yedek-bozuk");
    assert.equal(undo.pickDevirBackup({ list: [{ ...ok1, label: "devri-geri-al-oncesi-2026" }], entry: { ...entry, backup: "a" }, year: "2026" }).kod, "yedek-baska");
    assert.equal(undo.undoWordOk("geri  al"), true);
    assert.equal(undo.undoWordOk("GERİ AL"), true);
    assert.equal(undo.undoWordOk("GERI AL"), false);
    assert.equal(undo.undoWordOk(""), false);
  });
});
