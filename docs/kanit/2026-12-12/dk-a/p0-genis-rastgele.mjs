// DAR KONTROL A (2.5.3) — P0 eşdeğerlik: GENİŞ işlem kümesiyle tohumlu rastgele dizi, AYNI tohum hem birleşik ağaçta (guncel) hem t253-taban'ın (v2.5.2 kodu) GERÇEK koduyla.
// Her kilit değişiminden ve her açılıştan sonra kartların ham durumu (sıra numarasıyla eşlenmiş) kaydedilir; iki sürüm adım adım karşılaştırılır. Ayrıca guncel'de her kilit / açılıştan sonra
// "baştan kurma" (relockOwnCards { full: true }) veri tabanını değiştiriyor mu (artımlı eksik mi) — kopyada değil, aynı dosyada ölçülür ve fark kaydedilir (atmaz).
// Testteki kümeye EK işlemler: paralı iade (nakit geri ödeme), iade Düzenle (gün / miktar), karttan Ödeme (out), asıl taksitli faturanın iptali, kapalıyken kilit değişimi (eski sürüm gibi:
// ayar + iz), kilit = iade günü / fatura günü, aynı caride çok aday.
// Kullanım: TZ=… P0_TOHUM=… P0_ISLEM=… node p0-genis-rastgele.mjs <depo-kökü>
import { mkdtempSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { tmpdir } from "node:os";
import { DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";

const REPO = process.argv[2];
const { CURRENT, bootVersion } = await import(pathToFileURL(path.join(REPO, "test/guvenilirlik/surumler.mjs")).href);
process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const NOW = { time: "2027-03-15T10:00:00+03:00", fixed: true };
const SEED = Number(process.env.P0_TOHUM || 7);
const ISLEM = Number(process.env.P0_ISLEM || 120);
const TABAN = process.env.P0_TABAN || "t253-taban";
const kurus = value => Math.round((Number(value) || 0) * 100);
const pay = { cash: [], cheques: [], endorse: [], rest: "open" };
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const gunEkle = (day, n) => {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

async function kos(version) {
  const root = mkdtempSync(path.join(process.env.TMPDIR || tmpdir(), "dka-p0-"));
  const dirs = { dataDir: path.join(root, "data"), backupDir: path.join(root, "backups") };
  const r = rng(SEED);
  const pick = list => list[Math.floor(r() * list.length)];
  const st = { cari: [], f: [], ret: [], pay: [], kilit: "", gun: "2026-10-01" };
  const log = { durumlar: {}, hatalar: {}, kayit: [], bastan: [], acilis: [], sayac: { cagri: 0, kurulan: 0, aday: 0, dokunulan: 0 } };
  const ilerle = () => {
    st.gun = gunEkle(st.gun, Math.floor(r() * 3));
    if (st.gun > "2027-03-14") st.gun = "2027-03-14";
    return st.gun;
  };
  const sonuc = (label, res) => {
    const key = `${label}:${res.status}`;
    log.durumlar[key] = (log.durumlar[key] || 0) + 1;
    if (!(res.status >= 200 && res.status < 300) && !log.hatalar[key]) log.hatalar[key] = JSON.stringify(res.data).slice(0, 300);
    return res.status >= 200 && res.status < 300 ? res.data : null;
  };
  // Ham durum, sıra numarasıyla (kimlikler sürümler arasında farklı).
  const ham = store => {
    const planIx = new Map(st.f.map((f, i) => [f.planId, i]));
    const out = {};
    st.f.forEach((f, i) => {
      const plan = store.get("SELECT total, status, deleted_at AS d FROM plans WHERE id = ?", f.planId) || {};
      const items = store.all("SELECT due_date AS d, amount, seq FROM plan_items WHERE plan_id = ? ORDER BY due_date, seq", f.planId).map(row => `${row.d}:${kurus(row.amount)}`).join(" ");
      const entries = store.all("SELECT kind, amount, date FROM plan_entries WHERE plan_id = ? ORDER BY rowid", f.planId).map(row => `${row.kind}${kurus(row.amount)}@${row.date}`).join(" ");
      const inv = store.get("SELECT status FROM invoices WHERE id = ?", f.id) || {};
      out[`F${i}`] = `${inv.status}|${kurus(plan.total)}|${plan.status}|${plan.d ? "sil" : ""}|${items}|${entries}`;
    });
    st.ret.forEach((ret, i) => {
      const row = store.get("SELECT status, payment_json AS j FROM invoices WHERE id = ?", ret.id) || {};
      const p = JSON.parse(row.j || "{}");
      const cuts = p.ownCutItems ? Object.entries(p.ownCutItems).map(([planId, list]) => `F${planIx.get(planId)}=${list.map(item => `${item.dueDate || item.due || ""}:${kurus(item.take)}`).join(",")}`).join(";") : "";
      out[`R${i}`] = `${row.status}|${p.lockAwareReturn}|${cuts}`;
    });
    return out;
  };
  const bastanKontrol = (app, label) => {
    if (version !== CURRENT) return;
    const once = JSON.stringify(ham(app.store));
    const tam = JSON.stringify({
      items: app.store.all("SELECT plan_id, due_date, amount, seq FROM plan_items ORDER BY id"),
      plans: app.store.all("SELECT id, total FROM plans ORDER BY id"),
      inv: app.store.all("SELECT id, payment_json FROM invoices ORDER BY id"),
    });
    app.context.invoices.relockOwnCards(null, { full: true, note: "dk-a baştan", logText: "dk-a baştan" });
    const sonra = JSON.stringify(ham(app.store));
    const tam2 = JSON.stringify({
      items: app.store.all("SELECT plan_id, due_date, amount, seq FROM plan_items ORDER BY id"),
      plans: app.store.all("SELECT id, total FROM plans ORDER BY id"),
      inv: app.store.all("SELECT id, payment_json FROM invoices ORDER BY id"),
    });
    if (once !== sonra || tam !== tam2) {
      const a = JSON.parse(once);
      const b = JSON.parse(sonra);
      const fark = Object.keys(b).filter(key => a[key] !== b[key]).map(key => ({ key, artimli: a[key], bastan: b[key] }));
      log.bastan.push({ label, fark, tamFark: tam !== tam2 });
    }
  };
  const kaydet = (label, app) => log.kayit.push({ label, ham: ham(app.store) });
  const kilitGunleri = app => ["", "2026-10-31", "2026-11-30", "2026-12-31", "2027-01-31", "2027-02-15", st.kilit,
    ...st.f.map(item => app.store.get("SELECT issue_date AS d FROM invoices WHERE id = ?", item.id)?.d || ""),
    ...st.ret.map(item => app.store.get("SELECT issue_date AS d FROM invoices WHERE id = ?", item.id)?.d || ""),
    ...st.ret.map(item => gunEkle(app.store.get("SELECT issue_date AS d FROM invoices WHERE id = ?", item.id)?.d || "2026-10-01", -1))]
    .filter(day => day === "" || day < st.gun);
  const adim = async (api, app, n) => {
    const x = r();
    if (x < 0.13 || st.f.length < 3) {
      const gun = ilerle();
      const cari = pick(st.cari);
      const data = sonuc("taksitli", await api.post("/api/workspace/invoices", { kind: "sale", accountId: cari, issueDate: gun, lines: [{ name: "Rastgele Hizmet", qty: 4, unitPrice: 300, discountRate: 0, vatRate: 0 }], payment: { ...pay, rest: "installments", installments: { count: 3, firstDue: gunEkle(gun, 15 + Math.floor(r() * 50)) } }, force: true, cashForce: true }));
      if (data?.planId || data?.plan?.id) st.f.push({ id: data.id, planId: data.planId || data.plan.id, line: data.lines?.[0]?.id || (await api.get(`/api/workspace/invoices/${data.id}`)).data.lines[0].id, cari, kalan: 4, aktif: true });
    } else if (x < 0.17) {
      sonuc("açık hesap", await api.post("/api/workspace/invoices", { kind: "sale", accountId: pick(st.cari), issueDate: ilerle(), lines: [{ name: "Açık Hizmet", qty: 1, unitPrice: 250 + Math.floor(r() * 5) * 50, discountRate: 0, vatRate: 0 }], payment: pay, force: true, cashForce: true }));
    } else if (x < 0.33) {
      const f = pick(st.f.filter(item => item.kalan > 0 && item.aktif));
      if (!f) return;
      const qty = f.kalan > 1 && r() < 0.3 ? 2 : 1;
      const paralı = r() < 0.4;
      const body = { kind: "sale_return", accountId: f.cari, originalId: f.id, issueDate: ilerle(), lines: [{ originLineId: f.line, qty }], payment: paralı ? { cash: [{ amount: pick([100, 200, 300]), method: "cash" }], cheques: [], endorse: [], rest: "open" } : {}, force: true, cashForce: true };
      const data = sonuc(paralı ? "paralı iade" : "iade", await api.post("/api/workspace/invoices", body));
      if (data?.id) {
        f.kalan -= qty;
        st.ret.push({ id: data.id, f, qty, aktif: true, body });
      }
    } else if (x < 0.38) {
      const ret = pick(st.ret.filter(item => item.aktif));
      if (!ret) return;
      if (sonuc("iade iptal", await api.post(`/api/workspace/invoices/${ret.id}/cancel`, { reason: "dk-a" }))) {
        ret.aktif = false;
        ret.f.kalan += ret.qty;
      }
    } else if (x < 0.42) {
      // iade Düzenle: gün ±, miktar 1 ↔ 2
      const ret = pick(st.ret.filter(item => item.aktif));
      if (!ret) return;
      const qty = ret.qty === 2 ? 1 : ret.f.kalan >= 1 ? 2 : 1;
      const body = { ...ret.body, issueDate: r() < 0.5 ? ret.body.issueDate : gunEkle(ret.body.issueDate, pick([-3, -1, 1, 2])), lines: [{ originLineId: ret.f.line, qty }] };
      const data = sonuc("iade düzenle", await api.post(`/api/workspace/invoices/${ret.id}/edit`, body));
      if (data) {
        if (data.id && data.id !== ret.id) {
          ret.aktif = false;
          st.ret.push({ id: data.id, f: ret.f, qty, aktif: true, body });
        } else {
          ret.body = body;
        }
        ret.f.kalan += ret.qty - qty;
        ret.qty = qty;
      }
    } else if (x < 0.53) {
      const f = pick(st.f.filter(item => item.aktif));
      if (!f) return;
      const data = sonuc("kart tahsilatı", await api.post(`/api/workspace/plans/${f.planId}/entries`, { kind: "in", amount: String(pick([100, 200, 300])), method: "cash", date: ilerle(), cashForce: true }));
      if (data?.entryId) st.pay.push({ planId: f.planId, id: data.entryId, aktif: true });
    } else if (x < 0.56) {
      const f = pick(st.f.filter(item => item.aktif));
      if (!f) return;
      const data = sonuc("kart ödeme", await api.post(`/api/workspace/plans/${f.planId}/entries`, { kind: "out", amount: String(pick([50, 100])), method: "cash", date: ilerle(), cashForce: true }));
      if (data?.entryId) st.pay.push({ planId: f.planId, id: data.entryId, aktif: true });
    } else if (x < 0.6) {
      const p = pick(st.pay.filter(item => item.aktif));
      if (!p) return;
      if (sonuc("tahsilat sil", await api.del(`/api/workspace/plans/${p.planId}/entries/${p.id}?cashForce=1`))) p.aktif = false;
    } else if (x < 0.64) {
      // P0_ODEME=1: bağsız ÖDEME (müşteriye çıkış — iadenin örtük geri ödemesi olabilir) de karışır.
      const out = process.env.P0_ODEME === "1" && r() < 0.5;
      sonuc(out ? "bağsız ödeme" : "bağsız tahsilat", await api.post(`/api/workspace/accounts/${pick(st.cari)}/entries`, { kind: out ? "out" : "in", amount: String(pick([150, 400])), date: ilerle(), method: "cash", cashForce: true, similarOk: true, note: "bağsız" }));
    } else if (x < 0.66) {
      const f = pick(st.f.filter(item => item.aktif));
      if (!f) return;
      if (sonuc("fatura iptal", await api.post(`/api/workspace/invoices/${f.id}/cancel`, { reason: "dk-a" }))) f.aktif = false;
    } else if (x < 0.9) {
      const gun = pick(kilitGunleri(app));
      const res = await api.put("/api/admin/period-lock", { lockedUntil: gun, force: true });
      if (sonuc("kilit", res)) {
        st.kilit = gun;
        kaydet(`adım ${n} kilit ${gun || "kaldır"}`, app);
        bastanKontrol(app, `adım ${n} kilit ${gun || "kaldır"}`);
      }
    } else if (x < 0.95) {
      return "ac";
    } else {
      return "kapalikilit";
    }
  };
  try {
    let kalan = ISLEM;
    let ilk = true;
    let bekleyen = null;
    let dbPath = "";
    while (kalan > 0) {
      if (bekleyen) {
        // Program KAPALIYKEN kilit değişimi (eski sürüm / dışarıdan): ayar + denetim izi.
        const db = new DatabaseSync(dbPath);
        try {
          const prev = db.prepare("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'").get()?.value || "";
          if (bekleyen.gun) {
            db.prepare("INSERT INTO settings (key, value, updated_at) VALUES ('ledger.lockedUntil', ?, '2027-03-15T07:00:00.000Z') ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(bekleyen.gun);
          } else db.prepare("DELETE FROM settings WHERE key = 'ledger.lockedUntil'").run();
          db.prepare("INSERT INTO audit_events (id, type, entity_id, actor_id, actor_name, payload_json, created_at) VALUES (?, ?, 'period', 'system', 'Eski Sürüm', ?, '2027-03-15T07:30:00.000Z')")
            .run(`event-dka-${kalan}`, bekleyen.gun ? "ledger.period.locked" : "ledger.period.unlocked", JSON.stringify({ previous: prev, lockedUntil: bekleyen.gun }));
          st.kilit = bekleyen.gun;
        } finally {
          db.close();
        }
        bekleyen = null;
      }
      const a = await bootVersion(version, { ...dirs, now: NOW, integrityScan: false });
      try {
        const api = await a.login();
        const app = a.app;
        dbPath = app.config.dbPath;
        // Sayaç (yalnız bilgi): kilit değişiminde artımlı yolun kurduğu / aday sayısı.
        const asil = app.context.invoices.relockOwnCards;
        app.context.invoices.relockOwnCards = (...args) => {
          const res = asil(...args);
          if (args[1]?.full !== true) {
            log.sayac.cagri += 1;
            log.sayac.kurulan += Number(res?.rebuilt) || 0;
            log.sayac.aday = Math.max(log.sayac.aday, Number(res?.candidates) || 0);
            log.sayac.dokunulan += (res?.touched || []).length;
          }
          return res;
        };
        if (!ilk) {
          log.acilis.push(app.context.ownCardRelock ? { rebuilt: app.context.ownCardRelock.rebuilt, mode: app.context.ownCardRelock.mode, touched: (app.context.ownCardRelock.touched || []).length } : null);
          kaydet(`açılış ${log.acilis.length}`, app);
          bastanKontrol(app, `açılış ${log.acilis.length}`);
        }
        if (ilk) {
          for (const ad of ["R1", "R2", "R3"].slice(0, Number(process.env.P0_CARI || 3))) st.cari.push((await api.post("/api/workspace/accounts", { name: `DKA Rastgele ${ad}`, type: "customer", registeredOn: "2026-09-01" })).data.id);
          await api.post("/api/workspace/invoices", { kind: "sale", accountId: st.cari[0], issueDate: "2026-09-15", lines: [{ name: "Eski Hizmet", qty: 1, unitPrice: 1000, discountRate: 0, vatRate: 0 }], payment: pay, force: true, cashForce: true });
          ilk = false;
        }
        while (kalan > 0) {
          kalan -= 1;
          const ne = await adim(api, app, ISLEM - kalan);
          if (ne === "ac") break;
          if (ne === "kapalikilit") {
            bekleyen = { gun: pick(kilitGunleri(app)) };
            log.kayit.push({ label: `adım ${ISLEM - kalan} kapalıyken kilit ${bekleyen.gun || "kaldır"}` });
            break;
          }
        }
        if (kalan <= 0) kaydet("son", app);
      } finally {
        await a.close();
      }
    }
    return log;
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

const yeni = await kos(CURRENT);
const taban = await kos(TABAN);
const farklar = [];
const n = Math.max(yeni.kayit.length, taban.kayit.length);
for (let i = 0; i < n; i += 1) {
  const a = yeni.kayit[i];
  const b = taban.kayit[i];
  if (!a || !b || a.label !== b.label) {
    farklar.push({ i, etiket: [a?.label, b?.label] });
    continue;
  }
  if (!a.ham) continue;
  const keys = [...new Set([...Object.keys(a.ham), ...Object.keys(b.ham)])].filter(key => a.ham[key] !== b.ham[key]);
  if (keys.length) farklar.push({ i, label: a.label, fark: keys.map(key => ({ key, yeni: a.ham[key], taban: b.ham[key] })) });
}
const istekAyni = JSON.stringify(yeni.durumlar) === JSON.stringify(Object.fromEntries(Object.keys(yeni.durumlar).map(k => [k, taban.durumlar[k]]))) && Object.keys(yeni.durumlar).length === Object.keys(taban.durumlar).length;
console.log(JSON.stringify({ tohum: SEED, islem: ISLEM, tz: process.env.TZ || "", istekler: { yeni: yeni.durumlar, taban: taban.durumlar, ayni: istekAyni, hatalarYeni: yeni.hatalar }, kayitSayisi: [yeni.kayit.length, taban.kayit.length], acilisYeni: yeni.acilis, bastanFark: yeni.bastan, surumFarki: farklar }, null, 1));
console.log(`SAYAC yeni=${JSON.stringify(yeni.sayac)} taban=${JSON.stringify(taban.sayac)}`);
console.log(`OZET tohum=${SEED} tz=${process.env.TZ || ""} kayit=${yeni.kayit.length}/${taban.kayit.length} istekAyni=${istekAyni} surumFarki=${farklar.length} bastanFark=${yeni.bastan.length} acilis=${JSON.stringify(yeni.acilis.map(item => item?.rebuilt))}`);
