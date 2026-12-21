// DAR KONTROL dk-p1g — S-P1F-KARTSIZ düzeltmesinin (t253-p1f-aday → t253-p1f-aday2) davranışı GERÇEK programda.
// Veri v2.5.2'nin GERÇEK koduyla (test/guvenilirlik/surumler.mjs bootVersion — etiket kodu) API'den girilir; aynı klasörün KOPYASI üç kodla açılır:
//   a = t253-p1f-aday2 (0ef61d15d; bu ağaç), t = t253-p1f-aday (56b8dbc6f), c = c030d1351 (göç 68 yok). Her kod iki kez açılır (ikinci açılış tekrar yok mu).
// Ayrıca "sıfırdan": aynı işlemler doğrudan a ve t koduyla girilir (güncellenen dosya = sıfırdan girilen dosya mı).
// Saat AKAN (config.now — ders 13 / 14): SAAT ortam değişkeni (varsayılan 2027-02-15T10:00:00+03:00). Lisans servisi kapalı (HUKUK_LICENSE_URL).
// Kullanım: TMPDIR=/root/destek-ortam/dk-p1g/tmp TZ=... node hucre.mjs <hücre adı | hepsi>
process.env.HUKUK_LICENSE_URL = "http://127.0.0.1:9";
import { cpSync, mkdtempSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";

const ROOTS = {
  a: "/home/user/ofis---y-netimi/.claude/worktrees/agent-ae25b07562bc51710",
  t: "/root/destek-ortam/dk-p1g/t",
  c: "/root/destek-ortam/dk-p1g/c",
};
const mods = {};
for (const [key, root] of Object.entries(ROOTS)) mods[key] = await import(pathToFileURL(path.join(root, "test", "guvenilirlik", "surumler.mjs")).href);
const { ADMIN_PASSWORD } = await import(pathToFileURL(path.join(ROOTS.a, "test", "helpers.mjs")).href);
const NOW = process.env.SAAT || "2027-02-15T10:00:00+03:00";
const kurus = value => Math.round((Number(value) || 0) * 100);
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
const bekle = () => new Promise(resolve => setTimeout(resolve, 15));
const okOf = async (label, promise) => {
  const res = await promise;
  if (!(res.status >= 200 && res.status < 300)) throw new Error(`${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 400)}`);
  return res.data;
};
const lockTo = async (api, day) => {
  await bekle();
  await okOf(`kilit ${day || "kaldır"}`, api.put("/api/admin/period-lock", { lockedUntil: day, force: true }));
  await bekle();
};
const cari = async (api, name) => (await okOf("cari", api.post("/api/workspace/accounts", { name, type: "customer", registeredOn: "2026-09-01" }))).id;
async function fatura(api, ids, key, { kartli = false, tarih = "2026-12-01" } = {}) {
  const payment = kartli ? { ...pay, rest: "installments", installments: { count: 3, firstDue: "2027-02-01" } } : { ...pay };
  const f = await okOf(`fatura ${key}`, api.post("/api/workspace/invoices", { kind: "sale", accountId: ids.C, issueDate: tarih, lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment, force: true, cashForce: true }));
  ids.F[key] = f.id;
  ids.P[key] = f.planId || f.plan?.id || "";
  ids.L[key] = f.lines?.[0]?.id || (await okOf("fatura", api.get(`/api/workspace/invoices/${f.id}`))).lines[0].id;
  return f.id;
}
async function iade(api, ids, key, date, payment = {}) {
  const id = (await okOf(`iade ${key} ${date}`, api.post("/api/workspace/invoices", { kind: "sale_return", accountId: ids.C, originalId: ids.F[key], issueDate: date, lines: [{ originLineId: ids.L[key], qty: 1 }], payment, force: true, cashForce: true }))).id;
  ids.R.push({ id, key, date });
  return id;
}
const iptal = (api, id) => okOf("iade iptal", api.post(`/api/workspace/invoices/${id}/cancel`, { reason: "deneme" }));
const odeme = (store, id) => JSON.parse(store.get("SELECT payment_json AS j FROM invoices WHERE id = ?", id)?.j || "{}");
const onarimlar = store => store.all("SELECT summary FROM integrity_log WHERE action = 'repair' AND tables = 'invoices' ORDER BY rowid").map(row => row.summary);
const yeniIds = () => ({ F: {}, P: {}, L: {}, R: [] });

// Ölçüm: iadelerin ödeme alanı (veri tabanından), açıkları, faturaların açığı, cari bakiyesi / gecikmiş, kartların kalanı, Mutabakat Günlüğü satırları.
async function olc(api, store, ids) {
  const out = {};
  for (const [index, r] of ids.R.entries()) {
    const p = odeme(store, r.id);
    out[`R${index + 1}(${r.key} ${r.date}) ödeme`] = JSON.stringify(p);
    const inv = await okOf("iade", api.get(`/api/workspace/invoices/${r.id}`));
    out[`R${index + 1} durum/açık`] = `${inv.status} ${kurus("ownOpen" in inv ? inv.ownOpen : inv.open)}`;
  }
  for (const [key, id] of Object.entries(ids.F)) {
    const inv = await okOf("fatura", api.get(`/api/workspace/invoices/${id}`));
    out[`F.${key} açık`] = kurus("ownOpen" in inv ? inv.ownOpen : inv.open);
  }
  for (const [key, id] of Object.entries(ids.P)) {
    if (!id) continue;
    const res = await api.get(`/api/workspace/plans/${id}`);
    if (res.status !== 200) {
      out[`P.${key}`] = `HTTP ${res.status}`;
      continue;
    }
    const plan = res.data;
    const items = plan.items || plan.plan?.items || [];
    const totals = plan.totals || plan.plan?.totals || {};
    out[`P.${key} kalan`] = kurus(totals.remaining);
    out[`P.${key} açık taksit`] = items.filter(item => kurus(item.remaining) > 0).map(item => `${item.dueDate}:${kurus(item.remaining)}`).join(" ");
  }
  const acc = (await okOf("cari", api.get(`/api/workspace/accounts/${ids.C}`))).totals;
  out["cari bakiye"] = kurus(acc.balance);
  out["cari gecikmiş"] = kurus(acc.overdueDebt);
  const log = onarimlar(store);
  out["Mutabakat Günlüğü (Açılış Onarımı) sayı"] = log.length;
  log.forEach((text, index) => (out[`MG${index + 1}`] = text));
  out["işlem geçmişi invoice.held.legacy"] = store.get("SELECT COUNT(*) AS n FROM audit_events WHERE type = 'invoice.held.legacy'").n;
  return out;
}

const ac = async (mod, version, dirs, run) => {
  const booted = await mod.bootVersion(version, { ...dirs, now: NOW, integrityScan: false });
  try {
    return await run(await booted.login(), booted.app.store, booted.app);
  } finally {
    await booted.close();
  }
};

// Hücreler: islem(api, store, ids) — v2.5.2'de (ya da sıfırdan girişte güncel kodda) yapılan işlemler.
const HUCRELER = {
  // (a) tek iade, kartsız fatura
  "a1-tek-iade": async (api, store, ids) => {
    ids.C = await cari(api, "Kartsiz Tek");
    await fatura(api, ids, "K");
    await lockTo(api, "2026-12-31");
    await iade(api, ids, "K", "2027-01-10");
  },
  "a2-iki-iade": async (api, store, ids) => {
    ids.C = await cari(api, "Kartsiz Iki");
    await fatura(api, ids, "K");
    await lockTo(api, "2026-12-31");
    await iade(api, ids, "K", "2027-01-10");
    await iade(api, ids, "K", "2027-01-20");
  },
  "a3-iptal-edilmis": async (api, store, ids) => {
    ids.C = await cari(api, "Kartsiz Iptal");
    await fatura(api, ids, "K");
    await lockTo(api, "2026-12-31");
    const r1 = await iade(api, ids, "K", "2027-01-10");
    await iade(api, ids, "K", "2027-01-20");
    await iptal(api, r1);
  },
  "a4-nakit-geri-odeme": async (api, store, ids) => {
    ids.C = await cari(api, "Kartsiz Nakit");
    await fatura(api, ids, "K");
    await lockTo(api, "2026-12-31");
    await iade(api, ids, "K", "2027-01-10", { cash: [{ amount: 300, method: "cash" }], cheques: [], endorse: [], rest: "open" });
  },
  "a5-cek-geri-odeme": async (api, store, ids) => {
    ids.C = await cari(api, "Kartsiz Cek");
    await fatura(api, ids, "K");
    await lockTo(api, "2026-12-31");
    await iade(api, ids, "K", "2027-01-10", { cash: [], cheques: [{ instrument: "cheque", amount: 300, dueDate: "2027-04-10", serialNo: "IADE-1", bank: "Ziraat" }], endorse: [], rest: "open" });
  },
  "a6-kilit-kaldirildi": async (api, store, ids) => {
    ids.C = await cari(api, "Kartsiz Kilit Kalkti");
    await fatura(api, ids, "K");
    await lockTo(api, "2026-12-31");
    await iade(api, ids, "K", "2027-01-10");
    await lockTo(api, "");
  },
  "a7-kartli-ve-kartsiz": async (api, store, ids) => {
    ids.C = await cari(api, "Karma Cari");
    await fatura(api, ids, "T", { kartli: true });
    await fatura(api, ids, "K", { tarih: "2026-12-02" });
    await lockTo(api, "2026-12-31");
    await iade(api, ids, "T", "2027-01-10");
    await iade(api, ids, "K", "2027-01-11");
  },
  // a7'nin kartlı tarafı B yoluna düşsün: karta değen bağsız tahsilat (2.5.3 P1f "bagsiz-para").
  "a8-kartli-bagsiz-ve-kartsiz": async (api, store, ids) => {
    ids.C = await cari(api, "Karma Bagsiz");
    await fatura(api, ids, "T", { kartli: true });
    await fatura(api, ids, "K", { tarih: "2026-12-02" });
    await okOf("bağsız tahsilat", api.post(`/api/workspace/accounts/${ids.C}/entries`, { kind: "in", amount: "1500", date: "2026-12-20", method: "cash", cashForce: true, similarOk: true }));
    await lockTo(api, "2026-12-31");
    await iade(api, ids, "T", "2027-01-10");
    await iade(api, ids, "K", "2027-01-11");
  },
  // Kartsız fatura + kapsayan Mevcut Borç kartı (faturanın KENDİ kartı yok; cariyi kapsayan kart var).
  "v9-mevcut-borc-karti": async (api, store, ids) => {
    ids.C = await cari(api, "Kartsiz Kapsayan");
    await fatura(api, ids, "K");
    const plan = await okOf("Mevcut Borç kartı", api.post("/api/workspace/plans", { name: "Kapsayan", registeredOn: "2026-12-05", total: "900", accountId: ids.C, mode: "auto", count: "3", firstDue: "2027-02-01", coversBalance: true }));
    ids.P.MB = plan.id || plan.plan?.id;
    await lockTo(api, "2026-12-31");
    await iade(api, ids, "K", "2027-01-10");
  },
  // (c) kartlı fatura, kart iadeden ÖNCE Düzenle ile kaldırılmış (rest: open) → faturanın plan_id'si ne oluyor?
  "c1-kart-iadeden-once-kalkti": async (api, store, ids) => {
    ids.C = await cari(api, "Kart Once Kalkti");
    await fatura(api, ids, "T", { kartli: true });
    const before = store.get("SELECT plan_id AS p FROM invoices WHERE id = ?", ids.F.T).p;
    const edit = await api.post(`/api/workspace/invoices/${ids.F.T}/edit`, { kind: "sale", accountId: ids.C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { ...pay }, force: true, cashForce: true });
    ids.not = `Düzenle ${edit.status}; plan_id önce ${before} sonra ${store.get("SELECT plan_id AS p FROM invoices WHERE id = ?", ids.F.T).p}; kart deleted_at ${store.get("SELECT deleted_at AS d FROM plans WHERE id = ?", before)?.d}`;
    ids.L.T = (await okOf("fatura", api.get(`/api/workspace/invoices/${ids.F.T}`))).lines[0].id;
    await lockTo(api, "2026-12-31");
    await iade(api, ids, "T", "2027-01-10");
  },
  // (c) kartlı fatura + kilit altında iade, sonra kilit kaldırılıp kart Düzenle ile kaldırılmaya çalışılır, kilit geri.
  "c2-kart-iadeden-sonra-kalkti": async (api, store, ids) => {
    ids.C = await cari(api, "Kart Sonra Kalkti");
    await fatura(api, ids, "T", { kartli: true });
    await lockTo(api, "2026-12-31");
    await iade(api, ids, "T", "2027-01-10");
    await lockTo(api, "");
    const before = store.get("SELECT plan_id AS p FROM invoices WHERE id = ?", ids.F.T).p;
    const edit = await api.post(`/api/workspace/invoices/${ids.F.T}/edit`, { kind: "sale", accountId: ids.C, issueDate: "2026-12-01", lines: [{ name: "Hizmet", qty: 3, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { ...pay }, force: true, cashForce: true });
    ids.not = `Düzenle ${edit.status} ${edit.status >= 300 ? JSON.stringify(edit.data).slice(0, 200) : ""}; plan_id önce ${before} sonra ${store.get("SELECT plan_id AS p FROM invoices WHERE id = ?", ids.F.T).p}; kart deleted_at ${store.get("SELECT deleted_at AS d FROM plans WHERE id = ?", before)?.d}`;
    await lockTo(api, "2026-12-31");
  },
};

// Benzetimler (programın yazmadığı durum; yalnız ek denetim, kanıt değil): v2.5.2 verisinden sonra SQL ile.
const BENZETIM = {
  // kart kimliği dolu ama kart satırı yok
  "c3-kart-kimligi-dolu-kart-yok": { temel: "a1-tek-iade-kartli", sql: (store, ids) => store.run("UPDATE invoices SET plan_id = 'olmayan-kart' WHERE id = ?", ids.F.T) },
};
HUCRELER["a1-tek-iade-kartli"] = async (api, store, ids) => {
  ids.C = await cari(api, "Kartli Tek");
  await fatura(api, ids, "T", { kartli: true });
  await lockTo(api, "2026-12-31");
  await iade(api, ids, "T", "2027-01-10");
};

const tmpRoot = process.env.TMPDIR || tmpdir();
mkdirSync(tmpRoot, { recursive: true });

// (a) 2.5.2 yedeği 2.5.3'te geri yüklenir: v2.5.2 tek iade + yedek → kod açılır (göç), 2.5.3'te ikinci kartsız iade → 2.5.2 yedeği geri yüklenir (001: hazırlık + yeniden açılış) → göç yeniden.
async function geriYukleme() {
  const name = "a9-geri-yukleme";
  const root = mkdtempSync(path.join(tmpRoot, `dkp1g-${name}-`));
  try {
    const base = { dataDir: path.join(root, "v252", "data"), backupDir: path.join(root, "v252", "backups") };
    const ids = yeniIds();
    const yedek = await ac(mods.a, "v2.5.2", base, async (api, store) => {
      await HUCRELER["a1-tek-iade"](api, store, ids);
      return okOf("yedek", api.post("/api/admin/backups", { scope: "one" }));
    });
    console.log(`\n===== ${name} ===== v2.5.2 yedeği: ${yedek.name}`);
    for (const key of ["t", "a"]) {
      const dirs = { dataDir: path.join(root, key, "data"), backupDir: path.join(root, key, "backups") };
      cpSync(base.dataDir, dirs.dataDir, { recursive: true });
      cpSync(base.backupDir, dirs.backupDir, { recursive: true });
      const own = { ...ids, R: [...ids.R] };
      const ilk = await ac(mods[key], mods[key].CURRENT, dirs, async (api, store) => {
        const out = await olc(api, store, own);
        await iade(api, own, "K", "2027-02-01");
        const after = await olc(api, store, own);
        const res = await api.post("/api/admin/backups/restore", { name: yedek.name, confirm: "001", password: ADMIN_PASSWORD });
        return { out, after, restore: `${res.status} ${JSON.stringify(res.data).slice(0, 200)}` };
      });
      console.log(`[${key}] 1.açılış: ${JSON.stringify(ilk.out)}`);
      console.log(`[${key}] 2.5.3'te ikinci iade sonrası: ${JSON.stringify(ilk.after)}`);
      console.log(`[${key}] geri yükleme isteği: ${ilk.restore}`);
      const sonra = await ac(mods[key], mods[key].CURRENT, dirs, async (api, store) => ({ n: store.get("SELECT COUNT(*) AS n FROM invoices WHERE kind = 'sale_return'").n, olc: await olc(api, store, ids) }));
      console.log(`[${key}] geri yüklemeden sonra açılış: iade sayısı ${sonra.n} ${JSON.stringify(sonra.olc)}`);
      const ucuncu = await ac(mods[key], mods[key].CURRENT, dirs, (api, store) => olc(api, store, ids));
      console.log(`[${key}] bir sonraki açılış: ${JSON.stringify(ucuncu)}`);
    }
  } catch (error) {
    console.log(`\n===== ${name} ===== HATA: ${error.stack || error}`);
    process.exitCode = 1;
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

async function hucre(name) {
  if (name === "a9-geri-yukleme") return geriYukleme();
  const benzetim = BENZETIM[name];
  const islem = HUCRELER[benzetim ? benzetim.temel : name];
  const root = mkdtempSync(path.join(tmpRoot, `dkp1g-${name}-`));
  const rows = {};
  const put = (col, data) => {
    for (const [k, v] of Object.entries(data)) (rows[k] ||= {})[col] = v;
  };
  try {
    const base = { dataDir: path.join(root, "v252", "data"), backupDir: path.join(root, "v252", "backups") };
    const ids = yeniIds();
    const v252 = await ac(mods.a, "v2.5.2", base, async (api, store) => {
      await islem(api, store, ids);
      if (benzetim) benzetim.sql(store, ids);
      return olc(api, store, ids);
    });
    put("v2.5.2", v252);
    for (const key of ["c", "t", "a"]) {
      const dirs = { dataDir: path.join(root, key, "data"), backupDir: path.join(root, key, "backups") };
      cpSync(base.dataDir, dirs.dataDir, { recursive: true });
      mkdirSync(dirs.backupDir, { recursive: true });
      put(`${key} 1.açılış`, await ac(mods[key], mods[key].CURRENT, dirs, (api, store) => olc(api, store, ids)));
      put(`${key} 2.açılış`, await ac(mods[key], mods[key].CURRENT, dirs, (api, store) => olc(api, store, ids)));
    }
    if (!benzetim) {
      for (const key of ["t", "a"]) {
        const dirs = { dataDir: path.join(root, `sifir-${key}`, "data"), backupDir: path.join(root, `sifir-${key}`, "backups") };
        const fresh = yeniIds();
        put(`${key} sıfırdan`, await ac(mods[key], mods[key].CURRENT, dirs, async (api, store) => {
          await islem(api, store, fresh);
          return olc(api, store, fresh);
        }));
      }
    }
    console.log(`\n===== ${name} =====${ids.not ? `\nnot (v2.5.2): ${ids.not}` : ""}`);
    const cols = Object.keys(Object.values(rows)[0] || {});
    for (const [k, byCol] of Object.entries(rows)) {
      const values = cols.map(col => byCol[col]);
      const same = values.every(v => JSON.stringify(v) === JSON.stringify(values[0]));
      if (same) console.log(`${k}: [hepsi aynı] ${String(values[0]).slice(0, 600)}`);
      else {
        console.log(`${k}: [FARKLI]`);
        for (const col of Object.keys(byCol)) console.log(`   ${col}: ${String(byCol[col]).slice(0, 900)}`);
        const missing = cols.filter(col => !(col in byCol));
        if (missing.length) console.log(`   (yok: ${missing.join(", ")})`);
      }
    }
  } catch (error) {
    console.log(`\n===== ${name} ===== HATA: ${error.stack || error}`);
    process.exitCode = 1;
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

const wanted = process.argv[2] || "hepsi";
const names = wanted === "hepsi" ? [...Object.keys(HUCRELER).filter(n => n !== "a1-tek-iade-kartli"), ...Object.keys(BENZETIM), "a9-geri-yukleme"] : wanted.split(",");
console.log(`TZ=${process.env.TZ || ""} SAAT=${NOW} kodlar: a=${ROOTS.a} t=${ROOTS.t} c=${ROOTS.c}`);
for (const name of names) await hucre(name);
