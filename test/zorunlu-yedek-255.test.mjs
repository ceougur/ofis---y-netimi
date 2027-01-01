// 2.5.5 ZEMİN — devirin, Devri Yenile'nin ve Devri Geri Al'ın ZORUNLU yedeği alınamazsa iş durur ve NEDENİ yazılır (KULLANICI 27.11.2026, AYNEN: "devir yapılırken bir sebeple duruyorya, nedenini
// kullanıcıya açıkça türkçe yazsın program"). 2.5.4'te Devir ve Devri Yenile bu durumda "Beklenmeyen Hata" yazıyordu (gerçek dolu diskte üretildi: D BM-255-ZEMIN-3 (2)).
// Neden GERÇEKTEN üretilir: yedeğin çalışma klasörünün yerinde bir DOSYA durur, program oraya yazamaz (her platformda aynı). Dolu disk ve uzun yol cümleleri kataloğun kendisinden okunur.
// DERS 59 — hangi yanlış kod bu testi geçerdi? "Beklenmeyen Hata" yazan: kodda kırmızı. Yedeği almadan süren: devir biter, "durdu" beklentisi kırmızı. Bakım kipini açık bırakan: engel kalkınca aynı iş geçmez.
import assert from "node:assert/strict";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { K, NOW, YEAR, basicScenario, dataDigest, devirYearsOf, must, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { geriAl, liveOf } from "./fixtures/devir-d4c1-ortak.mjs";
import { yenileBaslat } from "./fixtures/d4c2-yenile-ortak.mjs";
import { DEVIR_BACKUP_DIR, DEVIR_BACKUP_WORK } from "../server/lib/devir/devir-backups.mjs";
import { devirGeriAlIletisi, devirUygulamaIletisi, devirYenileIletisi, iletiDenetimi } from "../server/lib/devir/iletiler.mjs";

const NEDEN = "dosyalar yedek klasörüne yazılamadı";

describe("Zorunlu devir yedeği alınamazsa neden yazılır", () => {
  let side;
  let company;
  let live;
  let engel;
  before(async () => {
    side = await boot({ now: NOW });
    company = (await must("şirket", side.api.post("/api/companies", { name: "Yedek İkinci" }))).company;
    await basicScenario(side.api, company.id);
    live = liveOf(side, company.id);
    const kok = path.join(side.server.app.backups.folderOf(side.server.app.companies.get(company.id)), DEVIR_BACKUP_DIR);
    engel = {
      koy: () => {
        mkdirSync(kok, { recursive: true });
        rmSync(path.join(kok, DEVIR_BACKUP_WORK), { recursive: true, force: true });
        writeFileSync(path.join(kok, DEVIR_BACKUP_WORK), "yerinde dosya var");
      },
      kaldir: () => rmSync(path.join(kok, DEVIR_BACKUP_WORK), { force: true }),
    };
  });
  after(() => side?.server.close());

  const denetle = (job, kod, baslik, etiket, son) => {
    assert.equal(job.state, "stopped");
    assert.deepEqual(job.nedenler.map(row => row.kod), [kod]);
    const [ileti] = job.nedenler;
    assert.equal(ileti.baslik, baslik);
    assert.ok(ileti.neOldu.endsWith(`alınması zorunlu “${etiket}” yedeği alınamadı (${NEDEN}).`), ileti.neOldu);
    assert.equal(ileti.neYapmali.length, 2);
    assert.match(ileti.neYapmali[1], son);
    assert.deepEqual(iletiDenetimi(ileti), [], ileti.metin);
    assert.doesNotMatch(ileti.metin, /[Bb]eklenmeyen|EEXIST|ENOTDIR/);
  };

  it("Yıl Sonu Devri: durur, nedeni yazar, veri ve devir yılı aynen; engel kalkınca aynı iş yapılır", async () => {
    const once = dataDigest(live);
    engel.koy();
    const { job } = await takas(side.api, { company: company.id });
    denetle(job, "yedek-alinamadi", "Devir Öncesi Yedek Alınamadı", "Devir Öncesi", /Yıl Sonu Devri'nden devri yeniden başlatın/);
    assert.match(job.nedenler[0].metin, /Verileriniz değişmedi/);
    assert.equal(dataDigest(live), once);
    assert.deepEqual(devirYearsOf(live), []);
    engel.kaldir();
    const bitti = await takas(side.api, { company: company.id });
    assert.equal(bitti.job.state, "done", JSON.stringify(bitti.job.nedenler || []).slice(0, 400));
    assert.equal(devirYearsOf(live).length, 1, `${K} devri kayıtlı`);
  });

  it("Devri Yenile: durur, nedeni yazar, arşiv ve veri aynen; engel kalkınca oturum açılır", async () => {
    const once = dataDigest(live);
    engel.koy();
    // Yenile'nin başlangıcı yanıtın içinde biter: neden, işin kaydında değil yanıtın kendisindedir (ekran onu gösterir).
    const basla = await side.api.post("/api/admin/devir/yenile", { company: company.id, gerekce: "Aralık düzeltmesi", uyari: true });
    assert.equal(basla.status, 500);
    denetle({ state: "stopped", nedenler: [basla.data.ileti] }, "yenile:yedek-alinamadi", "Devri Yenile Öncesi Yedek Alınamadı", "Devri Yenile Öncesi", /Devri Yenile'yi yeniden başlatın/);
    assert.equal(dataDigest(live), once);
    engel.kaldir();
    const oturum = await yenileBaslat(side.api, company.id);
    await must("vazgeç", side.api.post(`/api/admin/devir/yenile/${oturum.id}/vazgec`, {}));
  });

  it("Devri Geri Al: önceki gibi nedenini yazar; engel kalkınca geri alınır", async () => {
    const once = dataDigest(live);
    engel.koy();
    const { job } = await geriAl(side.api, { company: company.id, code: company.code });
    denetle(job, "geri-al:yedek-alinamadi", "Geri Al Öncesi Yedek Alınamadı", "Devri Geri Al Öncesi", /Devri geri almayı yeniden başlatın/);
    assert.equal(dataDigest(live), once);
    engel.kaldir();
    const { job: bitti } = await geriAl(side.api, { company: company.id, code: company.code });
    assert.equal(bitti.state, "done", JSON.stringify(bitti.nedenler || []).slice(0, 400));
    assert.deepEqual(devirYearsOf(live), [], `${YEAR} devri geri alındı`);
  });

  it("adım nedene göre: dolu disk yalnız yer açmayı, uzun yol şirket adını, kullanılan dosya ikisini söyler", () => {
    const adimlar = {
      "diskte yer kalmadı": "Yedeklerin bulunduğu diskte yer açın.",
      "veri tabanının kopyası yedek klasöründe açılamadı (klasörün yolu çok uzun ya da klasöre yazma izni yok)": "Şirketin adı çok uzunsa Yönetim › Şirketler'den kısaltın; programın yedek klasörüne yazabildiğini denetleyin.",
      [NEDEN]: "Yedeklerin bulunduğu diskte yer açın, yedek klasörünün salt okunur olmadığını denetleyin ve dosyaları kullanan başka program (virüs tarayıcısı, eşitleme) varsa kapatın.",
      "": "Yedeklerin bulunduğu diskte yer açın, yedek klasörünün salt okunur olmadığını denetleyin ve dosyaları kullanan başka program (virüs tarayıcısı, eşitleme) varsa kapatın.",
    };
    for (const uret of [devirUygulamaIletisi, devirYenileIletisi, devirGeriAlIletisi]) {
      for (const [neden, adim] of Object.entries(adimlar)) {
        const ileti = uret("yedek-alinamadi", { neden });
        assert.equal(ileti.neYapmali[0], adim, `${ileti.kod} / ${neden}`);
        assert.deepEqual(iletiDenetimi(ileti), [], ileti.metin);
        assert.doesNotMatch(ileti.metin, /\(\)|undefined/);
        assert.equal(ileti.neOldu.includes("("), neden !== "", ileti.neOldu);
      }
    }
  });
});
