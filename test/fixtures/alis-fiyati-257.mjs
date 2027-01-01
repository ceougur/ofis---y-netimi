// 2.5.7 P2 testlerinin ortak yardımcısı: bir şirketin stok, alış, kilit, devir ve Devri Yenile adımları programın kendi API'siyle. Saat her okunuşta 1 ms, her adımda 1 dakika ilerler: belgenin
// kesim anı, fiyat geçmişinin anı ve iz anı gerçekteki gibi ayrıdır (donuk saatte üçü aynı ana düşer, sıra hatası görünmez).
// Kendiliğinden yanıtlanan sorular (ders 34): force, cashForce, stockForce, similarOk — hiçbiri bu testlerin konusu değildir.
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { apiOf, boot, must } from "../banka-210-ortak.mjs";
import { bootVersion } from "../guvenilirlik/surumler.mjs";
import { ADMIN_PASSWORD, createUser, loginAdmin } from "../helpers.mjs";
import { at, takas } from "./devir-d4b2-ortak.mjs";
import { bitir, oturum, yenileBaslat } from "./d4c2-yenile-ortak.mjs";

const W = "/api/workspace";
const ENV = { HUKUK_LICENSE_URL: "http://127.0.0.1:9" };
const sayi = value => String(value).replace(".", ",");

/**
 * sirket: true ise ikinci şirket açılır (devir ve Devri Yenile program kapanmadan uygulanır). surum: eski sürümün gerçek kodu. onceki: aynı klasörün önceki açılışı (şirketi, carisi ve belge
 * numarası sürer).
 */
export async function ofis({ gun = "2026-12-05", sirket = false, surum = "", onceki = null } = {}) {
  const kok = onceki?.kok || mkdtempSync(path.join(tmpdir(), "destekofis-test-"));
  let t = Date.parse(`${gun}T09:00:00+03:00`);
  const secenek = { dataDir: path.join(kok, "data"), backupDir: path.join(kok, "backups"), now: () => new Date((t += 1)), env: ENV };
  const srv = surum ? await bootVersion(surum, secenek) : (await boot(secenek)).server;
  const api = surum ? await srv.login() : apiOf(await loginAdmin(srv));
  const co = sirket ? (await must("şirket", api.post("/api/companies", { name: "İkinci Şirket" }))).company.id : onceki?.co || "";
  const ortak = { api, cari: "", no: 0, ...(onceki && { cari: onceki.ortak.cari, no: onceki.ortak.no }) };
  const o = islemler(ortak, url => (co ? at(url, co) : url), () => (t += 60_000));
  return Object.assign(o, {
    kok, co, api, srv, ortak,
    gun: iso => (t = Date.parse(`${iso}T09:00:00+03:00`)),
    /** Kayıt silip geri yükleyebilen ama Stok Yönetimi yetkisi olmayan kullanıcı. */
    yetkisiz: async () => {
      const istemci = apiOf(await createUser(srv, api.client, { username: "yetkisiz", role: "avukat" }));
      const { id } = (await must("kullanıcılar", api.get("/api/admin/users"))).find(row => row.username === "yetkisiz");
      if (co) await must("şirket erişimi", api.put(`/api/companies/access/${id}`, { companies: [co] }));
      assert.equal((await api.client.patch(`/api/admin/users/${id}`, { grants: { add: [], remove: ["stock.manage"] } })).status, 200);
      return istemci;
    },
    depocu: async () => {
      const eski = async () => {
        await must("depocu", api.post("/api/admin/users", { username: "depocu", name: "depocu", role: "personel", password: "Personel-2026!", mustChangePassword: false }));
        return srv.login("depocu", "Personel-2026!");
      };
      const istemci = surum ? await eski() : apiOf(await createUser(srv, api.client, { username: "depocu", role: "personel" }));
      const kim = (await must("kullanıcılar", api.get("/api/admin/users"))).find(row => row.username === "depocu");
      if (co) await must("şirket erişimi", api.put(`/api/companies/access/${kim.id}`, { companies: [co] }));
      return istemci;
    },
    devret: async () => {
      const { job } = await takas(api, co ? { company: co } : {});
      assert.equal(job.state, "done", `devir: ${JSON.stringify(job.nedenler || job).slice(0, 600)}`);
    },
    /** Devri Yenile: islem(oturumun adımları) → işin sonucu { state, nedenler }. */
    yenile: async islem => {
      const job = await yenileBaslat(api, co);
      await islem(islemler(ortak, url => oturum(url, co, job), () => (t += 60_000)));
      return bitir(api, job);
    },
    /** Şirket Verisini Sıfırla › Tüm Hareketleri Sil (yalnız ikinci şirket). */
    sifirla: async () => {
      t += 60_000;
      await must("sıfırla", api.post(`/api/companies/${co}/reset`, { mode: "movements", confirm: "002", password: ADMIN_PASSWORD }));
      ortak.cari = "";
    },
    kapat: () => srv.close(),
  });
}

function islemler(ortak, adres, tik) {
  const { api } = ortak;
  const w = url => adres(`${W}/${url}`);
  const yaz = (ad, yol, url, body) => {
    tik();
    return must(ad, api[yol](w(url), body));
  };
  const govde = (kalemler, number, issueDate, ek = {}) => ({
    kind: "purchase", accountId: ortak.cari, number, issueDate, pricesIncludeVat: false, force: true, cashForce: true, stockForce: true,
    lines: kalemler.map(([itemId, unitPrice, qty = 1]) => ({ itemId, name: "Halı", unit: "Adet", qty, unitPrice, vatRate: 0 })), payment: { cash: [], cheques: [], endorse: [], rest: "open" }, ...ek,
  });
  return {
    kart: async urun => (await must("kart", api.get(w(`stock/${urun}`)))).unitPrice,
    urun: async (name, unitPrice = 100, ek = {}) => (await yaz("ürün", "post", "stock", { name, unit: "Adet", unitPrice: unitPrice === "" ? "" : sayi(unitPrice), openingQty: "", ...ek })).id,
    /** Faturasız giriş; dönüş: hareketin kimliği. */
    giris: async (urun, unitPrice, date, { qty = 1, kim = api, ...ek } = {}) => {
      tik();
      return (await must("giriş", kim.post(w(`stock/${urun}/moves`), { kind: "in", pay: "none", note: "", qty: String(qty), unitPrice: unitPrice === "" ? "" : sayi(unitPrice), date, similarOk: true, ...ek }))).moveId;
    },
    girisDuzelt: (urun, id, body) => yaz("girişi düzelt", "put", `stock/${urun}/moves/${id}`, body),
    girisSil: async (urun, id) => {
      tik();
      await must("girişi sil", api.del(w(`stock/${urun}/moves/${id}?force=1&cashForce=1`)));
    },
    /** id: hareketin kimliği (yoksa en son silinen); kim: geri yükleyen. */
    geriYukle: async (id = "", kim = api) => {
      tik();
      const [item] = (await must("Silinenler", api.get(adres("/api/admin/trash")))).filter(row => row.kind === "stock-move" && (!id || row.ref === id));
      await must("geri yükle", kim.post(adres("/api/admin/trash/restore"), { id: item.id, force: true }));
    },
    elle: (urun, unitPrice) => yaz("kartı düzelt", "put", `stock/${urun}`, { unitPrice: sayi(unitPrice) }),
    kartYaz: (urun, body) => yaz("kartı düzelt", "put", `stock/${urun}`, body),
    excel: async satirlar => {
      const matrix = [["Ürün", "Birim", "Birim Fiyat"], ...satirlar.map(([ad, fiyat]) => [ad, "Adet", sayi(fiyat)])];
      const on = await yaz("Excel ön izleme", "post", "stock/import/preview", { matrix });
      return yaz("Excel", "post", "stock/import", { matrix, headerAt: on.headerAt, roles: on.roles, mode: "update" });
    },
    /** kalemler: [[ürün, fiyat, miktar]]. */
    alis: async (kalemler, date, ek = {}) => {
      ortak.cari ||= (await yaz("cari", "post", "accounts", { name: "Toptancı", type: "supplier" })).id;
      return (await yaz("alış", "post", "invoices", govde(kalemler, `A${(ortak.no += 1)}`, date, ek))).id;
    },
    duzenle: async (id, kalemler, gun = "") => {
      const d = await must("faturayı oku", api.get(w(`invoices/${id}`)));
      await yaz("düzenle", "post", `invoices/${id}/edit`, govde(kalemler, d.number, gun || d.issueDate, { updatedAt: d.updatedAt }));
    },
    iptal: id => yaz("iptal", "post", `invoices/${id}/cancel`, { reason: "Yanlış giriş", force: true, cashForce: true, stockForce: true }),
    topluIptal: ids => yaz("toplu iptal", "post", "invoices/bulk-cancel", { ids, reason: "Yanlış giriş", force: true, cashForce: true, stockForce: true }),
    sil: async id => {
      tik();
      await must("faturayı sil", api.del(w(`invoices/${id}?force=1&cashForce=1&stockForce=1`)));
    },
    kilit: gun => {
      tik();
      return must("Dönem Kilidi", api.put(adres("/api/admin/period-lock"), { lockedUntil: gun, force: true }));
    },
    /** Ürün kartı ve hareketleri. */
    oku: urun => must("ürün", api.get(w(`stock/${urun}`))),
  };
}
