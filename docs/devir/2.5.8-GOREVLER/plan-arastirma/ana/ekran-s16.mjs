// S16 ekrandan: eski müşteriye bugün "Yeni Borç" kartı. S31: Toplu Taksitlendir "Plaka" önerisi.
import { BUGUN, MODAL, W, ortam } from "/home/user/ofis---y-netimi/test/e2e/gider-255-ortak.mjs";
const o = await ortam("ana-s16-258"); const { api, must } = o;
const C = (await must("cari", api.post(`${W}/accounts`, { name: "Ahmet Eski", type: "customer", phone: "0500 111 22 33", registeredOn: "2026-01-10" }))).id;
await o.giris(); const page = o.page || await o.giris();
await o.kart(C); await page.waitForTimeout(500);
const dugme = await page.$(`${MODAL} [data-act="newPlan"], ${MODAL} [data-account-act="newPlan"]`);
console.log("düğme", dugme ? (await dugme.innerText()) : "yok"); await dugme.click(); await page.waitForTimeout(900);
const oku = () => page.$$eval(`.hof-plan-form input, .hof-plan-form select`, xs => xs.map(x => `${x.name}=${x.tagName === "SELECT" ? x.selectedOptions[0]?.text : x.value}`).filter(x => !x.startsWith("=")));
console.log("bugün", BUGUN, "| form:", (await oku()).join(" · ")); await page.screenshot({ path: "s16-form.png" });
await page.fill('.hof-plan-form input[name="total"]', "6000"); await page.fill('.hof-plan-form input[name="count"]', "3"); await page.fill('.hof-plan-form input[name="firstDue"]', "2026-12-05"); await page.click('.hof-plan-form button[type="submit"]'); await page.waitForTimeout(1500);
const c = await must("cari", api.get(`${W}/accounts/${C}`)); console.log("ekstre:", JSON.stringify((c.ledger || []).map(x => [x.date, x.note, x.debit]))); await page.screenshot({ path: "s16-kart.png" });
const gt = await must("gelir", api.get(`${W}/report-center/gelir-tablosu?preset=custom&from=2026-01-01&to=2026-01-31`)).catch(e => String(e.message).slice(0, 200)); console.log("Ocak gelir tablosu", JSON.stringify(gt.rows || gt).slice(0, 400));
process.exit(0);
