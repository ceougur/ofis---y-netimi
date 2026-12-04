// 2.5.2 D4a TUR 7 — İş 1 (f) (d4a7-tasarim.md §0 (c); d4c-yenile-tasarim.md §0 / §1 adım 7): Devri Yenile'nin İKİ DOSYALI plan okuyucusu için gereken arayüz (yalnız okuyucu; Yenile D4c TUR 2).
// Devirden sonra ≤K veri arşivde, K sonrası kullanıcı kayıtları yeni yılda; yeni yıldaki bağın hedefi devir kalemi ya da '' + arşiv başvurusu. Okuyucu (plan-reader.mjs linksAfterTwoFiles)
// bunları ≤K belgeye geri çevirir ve devirsiz TEK dosya okuyucusuyla (linksAfter — bugünkü plan bununla kurulur) AYNI satırları verir.
// Kâhin: aynı dosyanın devirden ÖNCEKİ hâli (programın kendi okuyucusu — ders 5); devirli dosyalar programın KENDİ takaslı devriyle (ders 17). Sahte saat (ders 13); iki TZ.
// Senaryodaki bütün evrak K'den sonra alınmış (≤K evrak yok) → devirsiz okuyucunun keptCheques kümesi boş.
// TABANDA BEKLENEN KIRMIZI: arayüz yok (`linksAfterTwoFiles` ve `linksAfter` dışa aktarılmamış).
import assert from "node:assert/strict";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { boot } from "./banka-210-ortak.mjs";
import { K, NOW, readDb } from "./fixtures/devir-d4b1-ortak.mjs";
import { restart, takas } from "./fixtures/devir-d4b2-ortak.mjs";
import { bagSenaryosu } from "./fixtures/devir-d4a7-bag.mjs";

const reader = await import("../server/lib/devir/plan-reader.mjs");
const key = row => `${row.table}|${row.rowId}|${row.field}`;
const norm = rows => rows.map(row => ({ table: row.table, rowId: row.rowId, field: row.field, date: row.date, invoiceId: row.invoiceId, ...(row.entryId !== undefined ? { entryId: row.entryId } : {}) })).sort((a, b) => key(a).localeCompare(key(b)));

describe("D4a TUR 7 — İş 1 (f): Devri Yenile'nin iki dosyalı okuyucusu — K sonrası bağlar arşiv + yeni yıldan okunur, devirsiz tek dosya okuyucusuyla AYNI", () => {
  let kaynak;
  let devirli;
  let dataDir;
  let done;
  let devirsiz = null;
  before(async () => {
    kaynak = await boot({ now: NOW });
    await bagSenaryosu(kaynak);
    const live = kaynak.server.app.config.dbPath;
    dataDir = path.dirname(live);
    if (typeof reader.linksAfter === "function") devirsiz = readDb(live, db => reader.linksAfter(db, K, new Set()));
    done = await takas(kaynak.api);
    if (done.job.state === "done") devirli = await restart(kaynak);
  });
  after(async () => {
    if (devirli) await devirli.server.close().catch(() => {});
    else await kaynak?.server.close().catch(() => {});
  });

  it("arayüz var: linksAfterTwoFiles (iki dosya) ve linksAfter (tek dosya) dışa aktarılmış", () => {
    assert.equal(typeof reader.linksAfterTwoFiles, "function");
    assert.equal(typeof reader.linksAfter, "function");
  });

  it("takaslı devir 'done'; iki dosyalı okuyucu devirsiz okuyucuyla aynı satırları verir (çek, nakit, havale bağı; K'de kapanmış faturaya bağ; mahsubun iki tarafı; iade → asıl)", () => {
    assert.equal(done.job.state, "done", JSON.stringify(done.job.nedenler || done.job.error || {}).slice(0, 800));
    assert.ok(Array.isArray(devirsiz) && devirsiz.length >= 6, `devirsiz bağ sayısı ${devirsiz?.length}`);
    // Mutasyon M17'de eklendi: karşı belgesi ≤K Alacak Yaz satırı olan mahsup ('entry' — invoiceId '' + entryId) da sınanır.
    assert.ok(devirsiz.some(row => row.table === "invoice_offsets" && row.field === "counter_id" && row.entryId), "karşısı ≤K Alacak Yaz satırı olan mahsup bağı var");
    const archiveFile = path.join(dataDir, "arsiv", K.slice(0, 4), "destekofis.sqlite");
    const newYearFile = devirli.server.app.config.dbPath;
    const got = readDb(archiveFile, archive => readDb(newYearFile, newYear => reader.linksAfterTwoFiles({ archive, newYear, K })));
    assert.deepEqual(norm(got), norm(devirsiz));
    // Biçim çeşitliliği gerçekten sınandı: hedef devir kalemi olan bağ VE '' + arşiv başvurusu olan bağ yeni yılda var.
    const values = readDb(newYearFile, db => db.all("SELECT invoice_id AS v FROM account_entries WHERE date > ? AND devir_run = '' UNION ALL SELECT invoice_id FROM cheque_events WHERE date > ? AND devir_run = ''", K, K)).map(row => row.v);
    assert.ok(values.some(v => /^devir-\d{4}-kalem-inv:/.test(v)), "devir kalemine yönelen bağ var");
    assert.ok(readDb(newYearFile, db => db.get("SELECT COUNT(*) AS n FROM archive_refs WHERE archive_id <> ''").n) > 0, "arşiv başvurulu bağ var");
  });
});
