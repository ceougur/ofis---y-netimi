// 2.5.7 ZEMİN (G20) — sahte EDM düzeneği, test süreci donunca bağlantıyı kendiliğinden koparmaz.
// Olay (2.5.5 tam testi, yük sıçraması): edm-tek-ucus-giris-244 T7 ve T9 "fetch failed". Neden: Node sunucusu boştaki bağlantıyı 5 sn'de kapatır; süreç, istek yeniden kullanılan
// bağlantıya yazıldıktan sonra bundan uzun donarsa sunucu önce süresi dolan bağlantıyı kapatır, istek ECONNRESET alır. Program doğru: gönderim yinelenmez, belge "Sonucu Belirsiz" kalır.
// Ders 20: donma zorla kurulur (Atomics.wait, istek yazılırken); ön koşul (bağlantı yeniden kullanıldı, donma oldu) sınanır.
import assert from "node:assert/strict";
import { subscribe, unsubscribe } from "node:diagnostics_channel";
import { test } from "node:test";
import { startMockEdm } from "./einvoice-mock.mjs";

const DONMA_MS = 7000; // Node'un 5 sn'lik sınırından (ve 1 sn payından) uzun
const KANAL = "undici:client:sendHeaders";

test("istek uçtayken süreç 7 sn donar: sahte EDM bağlantıyı koparmaz, istek yanıt alır", { timeout: 60_000 }, async t => {
  const edm = await startMockEdm();
  t.after(() => edm.close());
  const kapilar = [];
  const oku = async () => (await fetch(`${edm.url}?singleWsdl`)).text();
  let donma = 0;
  const dondur = ({ socket }) => {
    kapilar.push(socket.localPort);
    if (kapilar.length !== 2) return;
    const basla = performance.now();
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, DONMA_MS);
    donma = performance.now() - basla;
  };
  subscribe(KANAL, dondur);
  t.after(() => unsubscribe(KANAL, dondur));
  assert.match(await oku(), /definitions/);
  // Bağlantı boşa düşsün ki ikinci istek onu yeniden kullansın.
  await new Promise(resolve => setTimeout(resolve, 100));
  const yanit = await oku().catch(error => `${error.message}: ${error.cause?.code}`);
  assert.equal(kapilar[0], kapilar[1], "ön koşul: ikinci istek aynı bağlantıda");
  assert.ok(donma >= DONMA_MS - 100, `ön koşul: süreç dondu (${Math.round(donma)} ms)`);
  assert.match(yanit, /definitions/);
  assert.equal(edm.state.wsdlHits, 2);
});
