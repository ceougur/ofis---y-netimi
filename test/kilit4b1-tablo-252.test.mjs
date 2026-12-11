// 2.5.2 KİLİT TUR 4b-1 — TEK TABLO TESTİ (S-DKK4A-1 = A; KULLANICI 03.12.2026 14:55 UTC, AYNEN: "önerini uygula," — ret iletisi, kilit kartı yazısı ve ekran ipucu TEK yerde, sunucuda,
// kilidin ŞİMDİKİ yerinden hesaplanır (ileri adım yok; 'en erken' yalnız geri yönde); TEK TABLO TESTİ bütün kilit yerlerini (iki fişin önünde / arasında / ardında / fiş gününde) × bir ve iki
// etkin fiş × iki TZ × 2.5.1'in gerçek koduyla üretilmiş veride dener). KURAL DEĞİŞMEZ: S-KLDK-1 = A (KULLANICI 03.12.2026 03:57 UTC) — açmada (hedef boş ya da < şimdiki kilit) hedef
// boş ya da < fişin DÜZELTTİĞİ gün olan etkin fiş varsa RET; değilse KABUL, fiş yerinde kalır, ikinci fiş açılmaz.
// Kâhin (beklenen) KARAR METNİNDEN (aşağıda `beklenenRet`, programın kodundan türetilmedi) + "her adım 200, hiçbir adım kilidi ileri almaz, sonunda fark bir kez" değişmezleri.
// Veri: 2.5.1'in GERÇEK kodu (etiket v2.5.1 — test/fixtures/kilit4b1-veri251.mjs) programın ürettiği v2.4.9 fikstüründe: F1 01.01.2026 (düzelttiği 31.12.2025, 22.300,00 TL), F2 01.11.2025
// (düzelttiği 31.10.2025, 1.100,00 TL); kilit 2.5.1'de istenen yere alınır (2.5.1 geri almayı reddetmiyordu — BM-K4A-2 (2)). Her hücre durumun AYRI kopyasında, güncel kodla.
// Hücre denetimi: (i) kabul / ret; (ii) ret ise yapısal adımlar SIRAYLA API'den yürütülür — her adım 200, her kilit adımı kilidi GERİ alır (ileri / aynı gün yok), metin adımları yapısal
// adımlarla 1:1, son adım (hedef) 200, sonra 1–5 sınıfı "baştan − karma" farkı boş ya da program yeni fişi öneriyor ve yazılınca boş (iki kez sayılmaz); (iii) "en erken X" yalnız X < kilit,
// dönem günü = min(düzelttiği gün, kilit); (iv) kart = Kilidi Kaldır'ın ret iletisi; Kural Farkı ipucunun adımları yürütülür (ilk kilit günü KABUL, sonunda fişin Ters Kaydet'i 200).
// TABAN (t252-k4b1-taban) BEKLENEN NEDENLE KIRMIZI: S6 (iki fiş, kilit 15.10.2025) iletisinde ileri kilit adımı (31.10.2025) ve 'en erken 31.12.2025'; tek fişte kilit 30.11.2025 kartında
// '(31.12.2025 ve öncesi)' ve 'en erken 31.12.2025'; S5 (kilit 31.03.2026) Kural Farkı ipucu sunucudan gelmiyor (istemcinin verdiği 31.10.2025 PUT'ta 409 — ekran senaryosunda).
// Saat sahte ve sabit (ders 13); "bugün"ü okuyan yardımcı ilk (ders 22); lisans servisi yok (ders 30). Sayılar yanıt gövdesinden ve veri tabanından (ders 3).
import "./fixtures/surec-saati-sabah.mjs";
import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";
import { CURRENT, bootVersion } from "./guvenilirlik/surumler.mjs";
import { iletiDenetimi } from "../server/lib/devir/iletiler.mjs";
import { ESKI, ESKI_VAR, kopya, kur251, saatOf } from "./fixtures/kilit4b1-veri251.mjs";

process.env.HUKUK_LICENSE_URL ||= "http://127.0.0.1:9";
const skip = ESKI_VAR ? false : `${ESKI} etiketi yok`;
const URL = "/api/admin/ledger/rule-diff-correction";
const LOCK_URL = "/api/admin/period-lock";
const D1 = "2025-12-31";
const D2 = "2025-10-31";
let seq = 0;
const rid = () => `k4b1-${process.pid}-${String(++seq).padStart(8, "0")}`;
const codeOf = res => res.data?.code ?? res.data?.error?.code;
const bodyOf = res => (res.data?.error && typeof res.data.error === "object" ? res.data.error : res.data) || {};
const metinOf = res => (typeof res.data?.error === "string" ? res.data.error : bodyOf(res).message || bodyOf(res).error || "");
const addDay = (iso, n) => {
  const at = new Date(`${iso}T00:00:00Z`);
  at.setUTCDate(at.getUTCDate() + n);
  return at.toISOString().slice(0, 10);
};
const dd = iso => iso.split("-").reverse().join(".");
const show = value => (value ? dd(value) : "kaldır");
const esc = text => text.replace(/[.()]/g, "\\$&");

// KÂHİN (karar metninden): açma = hedef boş ya da hedef < şimdiki kilit; ret = açmada hedef boş ya da hedef < bir etkin fişin düzelttiği günü.
const acma = (T, L) => !T || T < L;
const beklenenRet = (T, L, gunler) => acma(T, L) && gunler.some(day => !T || T < day);

const class15 = entries => {
  const out = new Map();
  for (const entry of entries) for (const line of entry.lines) if (/^[1-5]/.test(line.account)) out.set(line.account, (out.get(line.account) || 0) + line.debit - line.credit);
  return out;
};
/** 1–5 sınıfı: baştan (güncel kural, fişsiz) − karma (donmuş + canlı + fişler). */
function gap(app) {
  const karma = class15(app.ledger.book({}));
  const fresh = class15(app.ledger.build().filter(entry => !String(entry.id).startsWith("voucher")));
  const out = {};
  for (const key of new Set([...karma.keys(), ...fresh.keys()])) {
    const value = (fresh.get(key) || 0) - (karma.get(key) || 0);
    if (value) out[key] = value;
  }
  return out;
}

/** Durumun kopyasını güncel kodla açar. */
async function ac(durum) {
  const copy = kopya(durum);
  const server = await bootVersion(CURRENT, { dataDir: copy.dataDir, backupDir: copy.backupDir, maxCompanies: 10, now: saatOf(durum.today), integrityScan: false });
  const app = server.app;
  await app.ledger.snapshots.runPending();
  const api = await server.login();
  const t = {
    app, api,
    lockOf: () => app.store.get("SELECT value FROM settings WHERE key = 'ledger.lockedUntil'")?.value || "",
    fisCount: () => app.store.get("SELECT COUNT(*) AS n FROM ledger_vouchers WHERE type = 'rule-diff-correction'").n,
    lockEvents: () => app.store.get("SELECT COUNT(*) AS n FROM audit_events WHERE type LIKE 'ledger.period.%'").n,
    active: () => app.store.all("SELECT v.id, v.date FROM ledger_vouchers v WHERE v.type = 'rule-diff-correction' AND NOT EXISTS (SELECT 1 FROM ledger_vouchers r WHERE r.reversal_of = v.id) ORDER BY v.date"),
    async lock(value) {
      const res = await api.put(LOCK_URL, { lockedUntil: value, force: true });
      await app.ledger.snapshots.runPending();
      return res;
    },
    close: async () => {
      await server.close().catch(() => {});
      copy.cleanup();
    },
  };
  return t;
}

/** Defter: fark bir kez — boşsa program yeni fiş önermez; doluysa önerir ve fiş yazılınca boşalır (iki kez sayılmaz). */
async function defterBirKez(t, what) {
  const before = gap(t.app);
  const view = (await t.api.get(URL)).data;
  if (!Object.keys(before).length) {
    assert.equal(view.disabled, true, `${what}: fark yokken fiş önerilmez (${view.code} ${view.totalMinor})`);
    return "fark yok";
  }
  assert.equal(view.disabled, false, `${what}: fark ${JSON.stringify(before)} — program yeni fişi önermeli (${view.code} ${view.reason})`);
  const res = await t.api.post(URL, { requestId: rid(), digest: view.digest, confirm: true });
  assert.equal(res.status, 200, `${what}: önerilen fiş ${JSON.stringify(res.data).slice(0, 300)}`);
  assert.deepEqual(gap(t.app), {}, `${what}: önerilen fiş yazılınca fark kapanır (iki kez sayılmaz)`);
  return `fark ${JSON.stringify(before)} → yeni fiş ${res.data.voucher.noText} ${res.data.voucher.date} ${view.totalMinor / 100} TL → fark yok`;
}

/** Yapısal adımları API'den yürütür: kilit adımı kilidi GERİ alır (kesin küçük), Ters Kaydet fişin kendi tarihiyle, hedef 200. */
async function yuru(t, adimlar, what) {
  const log = [];
  for (const [index, step] of adimlar.entries()) {
    const label = `${what} adım ${index + 1}`;
    if (step.tur === "kilit") {
      const lock = t.lockOf();
      assert.ok(step.gun < lock, `${label}: kilit adımı kilidi geri alır (${dd(step.gun)} < şimdiki ${dd(lock)}) — ileri / aynı gün adım yok`);
      const res = await t.lock(step.gun);
      assert.equal(res.status, 200, `${label}: Kilitle ${dd(step.gun)} → ${res.status} ${metinOf(res).slice(0, 400)}`);
      assert.equal(t.lockOf(), step.gun, `${label}: kilit (veri tabanı)`);
      log.push(`kilit ${dd(step.gun)} 200`);
    } else if (step.tur === "ters") {
      for (const fis of step.fisler) {
        const res = await t.api.post(`/api/admin/ledger/vouchers/${fis.id}/reverse`, { requestId: rid() });
        assert.equal(res.status, 200, `${label}: ${fis.no} Ters Kaydet → ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
        assert.equal(res.data.voucher.date, fis.tarih, `${label}: ters kayıt fişin kendi tarihiyle`);
        log.push(`ters ${fis.no} 200`);
      }
    } else if (step.tur === "hedef") {
      assert.equal(index, adimlar.length - 1, `${label}: hedef son adım`);
      const lock = t.lockOf();
      assert.ok(!step.gun || step.gun < lock, `${label}: hedef geri yönde`);
      const res = await t.lock(step.gun);
      assert.equal(res.status, 200, `${label}: hedef ${show(step.gun)} → ${res.status} ${metinOf(res).slice(0, 400)}`);
      assert.equal(t.lockOf(), step.gun, `${label}: kilit (veri tabanı)`);
      log.push(`hedef ${show(step.gun)} 200`);
    } else assert.fail(`${label}: bilinmeyen adım ${JSON.stringify(step)}`);
  }
  return log.join(", ");
}

/** Metin adımlarındaki kilit günleri SIRAYLA geri yönde mi (taban da okunabilsin diye metinden — yapısal alan yoksa da). */
function metinKilitleriGeri(neYapmali, L, what) {
  let lockAt = L;
  for (const text of neYapmali) {
    for (const match of text.matchAll(/alanına (\d{2})\.(\d{2})\.(\d{4}) yazıp Kilitle'yi seçin \(fişin düzelttiği gün/g)) {
      const day = `${match[3]}-${match[2]}-${match[1]}`;
      assert.ok(day < lockAt, `${what}: iletideki adım kilidi geri yönde almalı — "${dd(day)} yazıp Kilitle" o an kilit ${dd(lockAt)} iken (ileri / aynı gün adım): ${text}`);
      lockAt = day;
    }
  }
}

/** Metin ↔ yapısal adım 1:1. */
function birebir(neYapmali, adimlar, what) {
  assert.ok(Array.isArray(adimlar), `${what}: yapısal adımlar (adimlar) yanıtta yok`);
  assert.equal(neYapmali.length, adimlar.length, `${what}: metin ${neYapmali.length} adım, yapısal ${adimlar.length}`);
  adimlar.forEach((step, index) => {
    const text = neYapmali[index];
    if (step.tur === "kilit") assert.match(text, new RegExp(`alanına ${esc(dd(step.gun))} yazıp Kilitle'yi seçin`), `${what} adım ${index + 1}`);
    else if (step.tur === "ters") for (const fis of step.fisler) assert.match(text, new RegExp(`${esc(fis.no)}.*Ters Kaydet'i seçin`), `${what} adım ${index + 1}`);
    else if (step.gun) assert.match(text, new RegExp(`alanına ${esc(dd(step.gun))} yazıp Kilitle'yi seçin; o dönemde`), `${what} adım ${index + 1}`);
    else assert.match(text, /Kilidi Kaldır'ı seçin/, `${what} adım ${index + 1}`);
  });
}

/**
 * 2.5.2 KİLİT TUR 4b-2 (BM-DKK4B1-1 (1)): Kural Farkı ipucunun METNİNDEKİ adımlar yapısal adımlarla 1:1 — fişin kendi Ters Kaydet'inden önceki her yapısal adım metinde SIRAYLA yazılı.
 * Ders 59 — hangi yanlış kod geçerdi: ipucu metni yalnız İLK adımı yazsaydı (ör. "Önce (1) …" ile kesilseydi) eski denetim (yalnız 'daha geç günü düzelten <fiş>' ve kilit günlerinin
 * geri yönde olması) GEÇERDİ; bu denetimde iki fişte kilit 31.03.2026 / 01.01.2026 hücresinde Fiş 2025-000001'in ipucu 3 adım ister (kilit 31.12.2025, ters Fiş 2026-000001, kilit
 * 31.10.2025) → kırmızı.
 */
function ipucuBirebir(neden, adimlar, what) {
  const once = adimlar.slice(0, -1);
  let parts;
  if (/daha geç günü düzelten/.test(neden)) {
    const numbered = [...neden.matchAll(/\((\d+)\) (.*?)\.(?= \(\d+\) | Sonra bu fiş)/g)];
    assert.deepEqual(numbered.map(match => Number(match[1])), numbered.map((_, index) => index + 1), `${what}: numaralı adımlar 1'den sırayla`);
    assert.match(neden, /Sonra bu fiş için Ters Kaydet'i seçin\.$/, `${what}: ipucu fişin kendi Ters Kaydet'iyle biter`);
    parts = numbered.map(match => match[2]);
  } else {
    const match = neden.match(/ Önce (.*)\.$/);
    parts = match ? [match[1]] : [];
  }
  assert.equal(parts.length, once.length, `${what}: ipucu metni ${parts.length} adım, yapısal ${once.length} (fişin kendi Ters Kaydet'inden önce) — ${neden}`);
  once.forEach((step, index) => {
    const text = parts[index];
    if (step.tur === "kilit") assert.match(text, new RegExp(`alanına ${esc(dd(step.gun))} yazıp Kilitle'yi seçin`), `${what} ipucu adım ${index + 1}`);
    else if (step.tur === "ters") for (const fis of step.fisler) assert.match(text, new RegExp(`${esc(fis.no)}.*Ters Kaydet'i seçin`), `${what} ipucu adım ${index + 1}`);
    else assert.fail(`${what} ipucu adım ${index + 1}: beklenmeyen adım ${JSON.stringify(step)}`);
  });
}

/** (iii) en erken cümlesi ve dönem günü. gunler: etkin fişlerin düzelttiği günleri; engelleyen: ret gövdesinin fişleri. */
function enErkenVeDonem(metin, enErken, L, gunler, engelleyen, what) {
  const latest = gunler.reduce((max, day) => (day > max ? day : max), "");
  if (latest < L) {
    assert.equal(enErken, latest, `${what}: enErken = düzelttiği günlerin en geçi (şimdiki kilitten önce)`);
    assert.match(metin, new RegExp(`en erken ${esc(dd(latest))} gününe geri alınabilir`), `${what}: en erken cümlesi`);
  } else {
    assert.equal(enErken, "", `${what}: düzelttiği günlerin en geçi (${dd(latest)}) şimdiki kilitten (${dd(L)}) önce değil — enErken boş`);
    assert.doesNotMatch(metin, /en erken/, `${what}: 'en erken' cümlesi yalnız geri yönde (kilit ${dd(L)}, düzelttiği günlerin en geçi ${dd(latest)})`);
    assert.match(metin, new RegExp(`yerinde kalırken kilit şimdiki gününden \\(${esc(dd(L))}\\) daha geriye alınamaz`), `${what}: geri alınamaz cümlesi`);
  }
  for (const row of engelleyen) {
    const shown = row.duzelttigiGun < L ? row.duzelttigiGun : L;
    assert.match(metin, new RegExp(`${esc(dd(shown))} ve öncesi`), `${what}: ${row.no} dönemi ${dd(shown)} ve öncesi (min(düzelttiği gün, kilit))`);
    if (row.duzelttigiGun > L) assert.doesNotMatch(metin, new RegExp(`${esc(dd(row.duzelttigiGun))} ve öncesi`), `${what}: kilit fişin düzelttiği günden önce — dönem şimdiki kilitle (${dd(L)}) anlatılır`);
  }
}

const KUMELER = [
  // Kilit yerleri: fişlerin önünde / arasında / ardında, düzelttiği günde (L = D) ve fişin kendi tarihinde (L = D + 1: fiş kilitli döneme girer — Ters Kaydet'in sınırı).
  { ad: "tek fiş", fisSayisi: 1, gunler: [D1], kilitler: [["L < D", "2025-11-30"], ["L = D", D1], ["L = F1 tarihi", "2026-01-01"], ["L > D", "2026-03-31"]] },
  { ad: "iki fiş", fisSayisi: 2, gunler: [D1, D2], kilitler: [["L < D2 (S6)", "2025-10-15"], ["L = D2", D2], ["L = F2 tarihi", "2025-11-01"], ["D2 < L < D1", "2025-11-30"], ["L = D1", D1], ["L = F1 tarihi", "2026-01-01"], ["L > D1 (S5)", "2026-03-31"]] },
];
const hedeflerOf = (L, gunler) => [...new Set([...gunler, ...gunler.map(day => addDay(day, -1)), ...gunler.map(day => addDay(day, 1)), addDay(L, -1), ""])];

const ozet = [];
after(() => {
  console.log(`\nTABLO (TZ=${process.env.TZ || "yerel"}; ${ozet.length} hücre):`);
  for (const row of ozet) console.log(`  ${row}`);
});

describe("KİLİT TUR 4b-1 — tek tablo: kilit yerleri × fiş kümeleri × hedefler (2.5.1'in gerçek koduyla üretilmiş veri)", { skip }, () => {
  for (const kume of KUMELER) {
    for (const [yer, L] of kume.kilitler) {
      describe(`${kume.ad} · ${yer} · kilit ${dd(L)}`, () => {
        let durum = null;
        before(async () => {
          durum = await kur251({ fisSayisi: kume.fisSayisi, kilit: L });
          assert.deepEqual(durum.fisler.map(row => [row.no, row.date, row.totalMinor]), [["Fiş 2026-000001", "2026-01-01", 2_230_000], ["Fiş 2025-000001", "2025-11-01", 110_000]].slice(0, kume.fisSayisi), "2.5.1 fişleri");
        }, { timeout: 120_000 });
        after(() => durum?.cleanup());

        it("kart ve Kural Farkı ipucu: kart = Kilidi Kaldır'ın ret iletisi; en erken / dönem; ipucu sunucudan", { timeout: 120_000 }, async () => {
          const t = await ac(durum);
          try {
            assert.equal(t.lockOf(), L, "kilit (2.5.1'den)");
            assert.deepEqual(gap(t.app), {}, "2.5.1 verisinde defter tutarlı");
            const card = (await t.api.get("/api/workspace/ledger/lock")).data;
            const events = t.lockEvents();
            const clear = await t.lock("");
            assert.equal(clear.status, 409, "Kilidi Kaldır reddedilir (etkin fiş var)");
            assert.equal(t.lockEvents(), events, "ret kilit izi yazmaz");
            assert.equal(card.unlock.allowed, false);
            assert.equal(card.unlock.reason, metinOf(clear), "kart yazısı = Kilidi Kaldır'ın ret iletisi (tek hesap)");
            assert.equal(card.unlock.enErken, bodyOf(clear).enErken, "kartın enErken'i = ret gövdesininki");
            enErkenVeDonem(card.unlock.reason, card.unlock.enErken, L, kume.gunler, bodyOf(clear).fisler || [], "kart");
            const view = (await t.api.get(URL)).data;
            const hints = [];
            for (const voucher of view.vouchers) {
              const D = addDay(voucher.date, -1);
              assert.equal(voucher.duzelttigiGun, D, `${voucher.noText}: düzelttiği gün sunucudan`);
              assert.ok(voucher.tersKayit && typeof voucher.tersKayit.serbest === "boolean", `${voucher.noText}: ters kayıt ipucu sunucudan (tersKayit) — yok: ${JSON.stringify(voucher.tersKayit)}`);
              assert.equal(voucher.tersKayit.serbest, voucher.date > L, `${voucher.noText}: Ters Kaydet yalnız fiş kilitli dönemde değilse serbest`);
              if (!voucher.tersKayit.serbest) {
                assert.match(voucher.tersKayit.neden, new RegExp(`Fiş kilitli dönemde \\(${esc(dd(L))} ve öncesi kilitli\\)`), voucher.noText);
                const later = view.vouchers.filter(other => addDay(other.date, -1) > D);
                for (const other of later) assert.match(voucher.tersKayit.neden, new RegExp(`daha geç günü düzelten .*${esc(other.noText)}`), `${voucher.noText}: önce ${other.noText} ters kaydedilmeli`);
                const last = voucher.tersKayit.adimlar.at(-1);
                assert.deepEqual([last.tur, last.fisler.map(row => row.id)], ["ters", [voucher.id]], `${voucher.noText}: ipucu fişin kendi Ters Kaydet'iyle biter`);
                metinKilitleriGeri([voucher.tersKayit.neden], L, `${voucher.noText} ipucu`);
                ipucuBirebir(voucher.tersKayit.neden, voucher.tersKayit.adimlar, `${voucher.noText}`);
                hints.push(voucher);
              }
            }
            ozet.push(`${kume.ad} · ${yer} · kart: en erken ${card.unlock.enErken ? dd(card.unlock.enErken) : "yok"} · ipucu ${hints.map(v => `${v.noText} → ${v.tersKayit.adimlar.map(s => (s.tur === "kilit" ? `kilit ${dd(s.gun)}` : `ters ${s.fisler.map(f => f.no).join("+")}`)).join(" → ")}`).join(" | ") || "yok (Ters Kaydet serbest)"}`);
          } finally {
            await t.close();
          }
        });

        it("Kural Farkı ipucunun adımları API'den yürür: ilk kilit günü KABUL, her adım 200, sonunda fişin Ters Kaydet'i 200", { timeout: 300_000 }, async () => {
          const probe = await ac(durum);
          let locked;
          try {
            locked = (await probe.api.get(URL)).data.vouchers.filter(voucher => voucher.tersKayit && voucher.tersKayit.serbest === false).map(voucher => voucher.id);
          } finally {
            await probe.close();
          }
          for (const id of locked) {
            const t = await ac(durum);
            try {
              const voucher = (await t.api.get(URL)).data.vouchers.find(row => row.id === id);
              const log = await yuru(t, voucher.tersKayit.adimlar, `${voucher.noText} ipucu`);
              assert.ok(!t.active().some(row => row.id === id), `${voucher.noText}: ters kaydedildi`);
              ozet.push(`${kume.ad} · ${yer} · ipucu ${voucher.noText}: ${log}`);
            } finally {
              await t.close();
            }
          }
        });

        for (const T of hedeflerOf(L, kume.gunler)) {
          const ret = beklenenRet(T, L, kume.gunler);
          it(`hedef ${show(T)} → ${ret ? "RET; adımlar yürür" : "KABUL"}`, { timeout: 300_000 }, async () => {
            const t = await ac(durum);
            try {
              const fisBefore = t.fisCount();
              const events = t.lockEvents();
              const res = await t.lock(T);
              if (!ret) {
                assert.equal(res.status, 200, `(i) KABUL beklenir: ${res.status} ${metinOf(res).slice(0, 500)}`);
                assert.equal(t.lockOf(), T, "kilit (veri tabanı)");
                assert.equal(t.fisCount(), fisBefore, "fiş sayısı aynı (ikinci fiş açılmaz)");
                const defter = await defterBirKez(t, "kabulden sonra");
                ozet.push(`${kume.ad} · ${yer} · hedef ${show(T)}: KABUL · ${defter}`);
                return;
              }
              assert.equal(res.status, 409, `(i) RET beklenir: ${res.status} ${JSON.stringify(res.data).slice(0, 300)}`);
              assert.equal(codeOf(res), "rule-diff-correction-active");
              assert.equal(t.lockOf(), L, "kilit değişmedi (veri tabanı)");
              assert.equal(t.lockEvents(), events, "kilit izi yazılmadı");
              const body = bodyOf(res);
              const metin = metinOf(res);
              const ileti = { ...body.ileti, metin };
              assert.deepEqual(iletiDenetimi(ileti), [], `ileti denetimi ${JSON.stringify(ileti)}`);
              const gunler = t.active().map(row => addDay(row.date, -1));
              const engelleyenBeklenen = t.active().filter(row => !T || T < addDay(row.date, -1)).map(row => row.id).sort();
              assert.deepEqual((body.fisler || []).map(row => row.id).sort(), engelleyenBeklenen, "engelleyen fişler (kâhin: hedef < düzelttiği gün)");
              // (ii) metindeki kilit adımları geri yönde (taban: S6'da ileri adım), sonra yapısal adımlar 1:1 ve yürür.
              metinKilitleriGeri(ileti.neYapmali, L, "ret iletisi");
              enErkenVeDonem(metin, body.enErken, L, gunler, body.fisler, "ret iletisi");
              birebir(ileti.neYapmali, body.adimlar, "ret iletisi");
              const log = await yuru(t, body.adimlar, "ret iletisi");
              const defter = await defterBirKez(t, "adımlardan sonra");
              ozet.push(`${kume.ad} · ${yer} · hedef ${show(T)}: RET (${body.fisler.map(row => row.no).join(" + ")}) · ${log} · ${defter}`);
            } finally {
              await t.close();
            }
          });
        }
      });
    }
  }
});

// 2.5.2 KİLİT TUR 4b-2 — S-SONDA-K1 = A HÜCRELERİ (KULLANICI 04.12.2026 ~10:43 UTC; BM-SONDA-K1, BM-K4B2-0 (2)): 2.5.1'de etkin Kural Farkı Düzeltme Fişi (Fiş 2026-000001, 01.01.2026,
// 22.300,00 TL) varken kilit KALDIRILMIŞ veri (2.5.1'in gerçek koduyla — 2.5.1 buna izin veriyordu). 2.5.2'de kilitsiz, 30.09.2025, 30.12.2025, 31.12.2025 kilitlerinde fişin TAMAMI fazla:
// Kural Farkı Düzeltme yeni fiş ÖNERMEZ, fazla fişi adıyla söyleyip Ters Kaydet'e yönlendirir; Mutabakat Testi aynı yolu söyler; Ters Kaydet'ten sonra fark kapanır, Mutabakat temiz.
// KISMI fazla hücresi (ders 59 — ayırt edici ikinci veri): 2.5.1'de fiş yazılıp kilit 31.10.2025'e GERİ alınmış (fark var, fiş farkı aşıyor): bugünkü fark fişi önerisi SÜRER.
// Hangi yanlış kod bu hücreleri geçerdi (ders 59): (a) taban — 31.12.2025'te 22.300,00 TL'lik ikinci ters fişi öneriyor (lines dolu) → kırmızı; (b) ölçüyü 'fiş var' diye alıp kısmi
// fazlada da öneriyi gizleyen kod → kısmi hücre kırmızı; (c) ekranı değiştirip Mutabakat ipucunu "ön izlemedeki fişi kaydedin"de bırakan kod → 'aynı yol' denetimi kırmızı;
// (d) kilitsizde fazla fişi adıyla söylemeyen kod → kilitsiz hücrenin ad denetimi kırmızı.
const RULE_DIFF = "ledger:rule-diff";
const KILITLER_SONDA = [["kilitsiz", ""], ["kilit 30.09.2025", "2025-09-30"], ["kilit 30.12.2025", "2025-12-30"], ["kilit 31.12.2025", "2025-12-31"]];
const mutabakat = async api => ((await api.get("/api/workspace/ledger/integrity")).data?.checks || []).find(check => check.code === RULE_DIFF) || null;

describe("KİLİT TUR 4b-2 — S-SONDA-K1: fişin TAMAMI fazlayken ikinci fiş önerilmez (2.5.1'de kilidi kaldırılmış veri)", { skip }, () => {
  let durum = null;
  before(async () => {
    durum = await kur251({ fisSayisi: 1, kilit: "" });
    assert.deepEqual(durum.fisler.map(row => [row.no, row.date, row.totalMinor]), [["Fiş 2026-000001", "2026-01-01", 2_230_000]], "2.5.1 fişi");
  }, { timeout: 120_000 });
  after(() => durum?.cleanup());

  for (const [yer, L] of KILITLER_SONDA) {
    it(`${yer}: ekran ile Mutabakat aynı yol (Ters Kaydet), yeni fiş yok; Ters Kaydet'ten sonra temiz`, { timeout: 300_000 }, async () => {
      const t = await ac(durum);
      try {
        assert.equal(t.lockOf(), "", "2.5.1'de kilit kaldırıldı");
        if (L) assert.equal((await t.lock(L)).status, 200, `kilit ${dd(L)}`);
        const fark = gap(t.app);
        const view = (await t.api.get(URL)).data;
        const item = await mutabakat(t.api);
        // Mutabakat: fiş artık fazla, adıyla, ters kaydettirir; ikinci fiş yolunu söylemez.
        assert.equal(item?.correction?.over, true, `Mutabakat: fiş fazla ${JSON.stringify(item)}`);
        assert.match(item.hint, /Fiş 2026-000001/, "Mutabakat fişi adıyla söyler");
        assert.match(item.hint, /ters kaydedin/, "Mutabakat Ters Kaydet'e yönlendirir");
        assert.doesNotMatch(item.hint, /ön izlemedeki fişi kaydedin/, "Mutabakat ikinci fiş yolunu söylemez");
        // Ekran: satır yok (yeni fiş önerilmez), pasif, fazla fiş adıyla, Ters Kaydet'e yönlendirir.
        assert.equal(view.disabled, true, `ekran pasif: ${view.code} ${view.reason}`);
        assert.deepEqual(view.lines, [], `ekran yeni fiş ÖNERMEZ (${view.code}; ${view.totalMinor / 100} TL): ${view.reason}`);
        assert.equal(view.totalMinor, 0);
        assert.match(view.reason, /Kural Farkı Düzeltme Fişi \(Fiş 2026-000001\)/, `ekran fazla fişi adıyla söyler: ${view.reason}`);
        assert.match(view.reason, /ters kaydedin/i, `ekran Ters Kaydet'e yönlendirir: ${view.reason}`);
        assert.ok(["rule-diff-over", "rule-diff-own-year"].includes(view.code), view.code);
        const post = await t.api.post(URL, { requestId: rid(), digest: view.digest, confirm: true });
        assert.equal(post.status, 409, "önerilmeyen fiş yazılmaz");
        assert.equal(t.fisCount(), 1, "ikinci fiş yok");
        const voucher = view.vouchers.find(row => row.noText === "Fiş 2026-000001");
        assert.equal(voucher?.tersKayit?.serbest, true, "fiş kilitli dönemde değil — Ters Kaydet serbest");
        const rev = await t.api.post(`/api/admin/ledger/vouchers/${voucher.id}/reverse`, { requestId: rid() });
        assert.equal(rev.status, 200, `Ters Kaydet ${JSON.stringify(rev.data).slice(0, 300)}`);
        assert.equal(rev.data.voucher.date, "2026-01-01", "ters kayıt fişin kendi tarihiyle");
        assert.deepEqual(gap(t.app), {}, "Ters Kaydet'ten sonra fark kapanır");
        assert.equal(await mutabakat(t.api), null, "Mutabakat temiz");
        const after = (await t.api.get(URL)).data;
        assert.deepEqual([after.lines.length, after.code], [0, L ? "rule-diff-nothing" : "rule-diff-no-lock"], after.reason);
        ozet.push(`S-SONDA-K1 · ${yer} · fark ${JSON.stringify(fark)} · ekran ${view.code} (satır 0) · Mutabakat 'artık fazla' · Ters Kaydet 200 → fark yok, Mutabakat temiz, ekran ${after.code}`);
      } finally {
        await t.close();
      }
    });
  }

  it("KISMI fazla (2.5.1'de kilit 31.10.2025'e geri alınmış): fark var — bugünkü fark fişi önerisi SÜRER", { timeout: 300_000 }, async () => {
    const kismi = await kur251({ fisSayisi: 1, kilit: "2025-10-31" });
    const t = await ac(kismi);
    try {
      assert.equal(t.lockOf(), "2025-10-31");
      const view = (await t.api.get(URL)).data;
      const item = await mutabakat(t.api);
      assert.notEqual(item?.correction?.over, true, `Mutabakat: kısmi — 'artık fazla' DEĞİL: ${JSON.stringify(item)}`);
      assert.notEqual(view.code, "rule-diff-over", `ekran kısmi fazlada öneriyi gizlemez: ${view.reason}`);
      assert.equal(item?.correction?.remainderMinor ?? 0, view.totalMinor, "Mutabakat kalanı = ön izleme toplamı (iki ekran aynı ölçü)");
      ozet.push(`S-SONDA-K1 · kısmi (kilit 31.10.2025) · ekran ${view.code} ${view.lines.length} satır ${view.totalMinor / 100} TL · Mutabakat kalan ${(item?.correction?.remainderMinor ?? 0) / 100} TL`);
    } finally {
      await t.close();
      kismi.cleanup();
    }
  });
});

// 2.5.2 KİLİT TUR 4b-2 (BM-DKK4B1-1 (1)) — AYNI GÜNÜ DÜZELTEN İKİ FİŞ: 2.5.1'de F1'den sonra kilit kaldırılıp 31.12.2025'e yeniden konmuş ve 2.5.1'in önerdiği ikinci fiş yazılmış
// (ikisi de 01.01.2026, ikisi de 31.12.2025'i düzeltir). Kâhin KARAR METNİNDEN: ipucu "önce DAHA GEÇ günü düzelten fişler" der — aynı günü düzelten öteki fiş daha geç DEĞİLDİR (S-DKK4A-1
// = A; kilit adımı yalnız kilit o günden sonraysa). Ders 59 — hangi yanlış kod geçerdi: "daha geç" karşılaştırması ≥ olsaydı ayrı günlü bütün tablo hücreleri (F1 31.12.2025, F2 31.10.2025)
// AYNI sonucu verirdi (iki gün hiç eşit değil) → geçerdi; bu veride ≥ öteki fişi engelleyen sayar (ipucu 3 adım: kilit, ters öteki, ters kendisi) → kırmızı. Kart iletisi iki fişi TEK
// dönemde ("Fişleri … 31.12.2025 ve öncesi") anlatmalı — gün başına ayrı grup yazan kod da kırmızı.
const AYNI_GUN_KILITLER = [["L > D (31.03.2026)", "2026-03-31"], ["L = fiş tarihi (01.01.2026)", "2026-01-01"]];
describe("KİLİT TUR 4b-2 — aynı günü düzelten iki fiş (2.5.1'de kilit kaldırılıp yeniden konmuş; 2.5.1'in önerdiği ikinci fiş yazılmış)", { skip }, () => {
  for (const [yer, L] of AYNI_GUN_KILITLER) {
    describe(`${yer}`, () => {
      let durum = null;
      before(async () => {
        durum = await kur251({ fisSayisi: 1, kilit: L, ayniGun: true });
        assert.equal(durum.fisler.length, 2, "2.5.1 iki fiş yazdı");
        assert.deepEqual(durum.fisler.map(row => row.date), ["2026-01-01", "2026-01-01"], "iki fiş de 01.01.2026 (ikisi de 31.12.2025'i düzeltir)");
      }, { timeout: 180_000 });
      after(() => durum?.cleanup());

      it("ipucu: öteki fiş 'daha geç' sayılmaz — adımlar [kilit 31.12.2025, ters kendisi], metin 1:1; kart iki fişi tek dönemde anlatır", { timeout: 120_000 }, async () => {
        const t = await ac(durum);
        try {
          assert.equal(t.lockOf(), L, "kilit (2.5.1'den)");
          assert.equal(t.active().length, 2, "iki etkin fiş");
          const view = (await t.api.get(URL)).data;
          const locked = view.vouchers.filter(voucher => voucher.tersKayit && voucher.tersKayit.serbest === false);
          assert.equal(locked.length, 2, "iki fiş de kilitli dönemde");
          for (const voucher of locked) {
            assert.equal(voucher.duzelttigiGun, D1, `${voucher.noText}: düzelttiği gün`);
            assert.doesNotMatch(voucher.tersKayit.neden, /daha geç günü düzelten/, `${voucher.noText}: aynı günü düzelten öteki fiş 'daha geç' sayılmaz`);
            assert.deepEqual(voucher.tersKayit.adimlar.map(step => (step.tur === "kilit" ? `kilit ${step.gun}` : `ters ${step.fisler.map(row => row.id).join("+")}`)), [`kilit ${D1}`, `ters ${voucher.id}`], `${voucher.noText}: adımlar`);
            ipucuBirebir(voucher.tersKayit.neden, voucher.tersKayit.adimlar, voucher.noText);
            ozet.push(`aynı gün · ${yer} · ipucu ${voucher.noText} → ${voucher.tersKayit.adimlar.map(s => (s.tur === "kilit" ? `kilit ${dd(s.gun)}` : `ters ${s.fisler.map(f => f.no).join("+")}`)).join(" → ")}`);
          }
          const card = (await t.api.get("/api/workspace/ledger/lock")).data;
          const clear = await t.lock("");
          assert.equal(clear.status, 409, "Kilidi Kaldır reddedilir");
          assert.equal(card.unlock.reason, metinOf(clear), "kart = ret iletisi");
          assert.match(card.unlock.reason, new RegExp(`Fiş 2026-000001 .*ve Fiş 2026-000002 .*numaralı Kural Farkı Düzeltme Fişleri kilitli dönemin \\(${esc(dd(D1))} ve öncesi\\)`), "kart iki fişi tek dönemde anlatır");
          const body = bodyOf(clear);
          assert.deepEqual(body.adimlar.map(step => step.tur), ["kilit", "ters", "hedef"], "ret adımları: kilit 31.12.2025 → iki fiş tek adımda ters → hedef");
          assert.equal(body.adimlar[1].fisler.length, 2, "iki fiş tek Ters Kaydet adımında");
          birebir(body.ileti.neYapmali, body.adimlar, "ret");
        } finally {
          await t.close();
        }
      });

      it("her fişin ipucu API'den yürür (kilit 31.12.2025 KABUL, Ters Kaydet 200); öteki fiş etkin kalır", { timeout: 300_000 }, async () => {
        const probe = await ac(durum);
        let ids;
        try {
          ids = (await probe.api.get(URL)).data.vouchers.map(voucher => voucher.id);
        } finally {
          await probe.close();
        }
        for (const id of ids) {
          const t = await ac(durum);
          try {
            const voucher = (await t.api.get(URL)).data.vouchers.find(row => row.id === id);
            const log = await yuru(t, voucher.tersKayit.adimlar, `${voucher.noText} ipucu`);
            assert.deepEqual(t.active().map(row => row.id), ids.filter(other => other !== id), `${voucher.noText}: yalnız bu fiş ters kaydedildi, öteki etkin`);
            ozet.push(`aynı gün · ${yer} · ipucu ${voucher.noText}: ${log}`);
          } finally {
            await t.close();
          }
        }
      });
    });
  }
});
