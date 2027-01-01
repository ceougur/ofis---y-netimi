// Yazıdaki telefonu WhatsApp numarasına çeviren ÜÇ okuyucu, kaynaktan (ekran açılmadan): kart düğmesi (hof-workspace.js extractPhones), seçilen resimler
// penceresi (aynı işlev, strict; elle yazılan kutu hof-doc-share.js numaraOku) ve sunucu (lib/whatsapp/alici.mjs waNumber).
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { waNumber } from "../../server/lib/whatsapp/alici.mjs";

const kaynak = yol => readFileSync(new URL(`../../${yol}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
function parca(yol, bas, son, disari, HOF = {}) {
  const metin = kaynak(yol);
  const a = metin.indexOf(bas);
  const b = metin.indexOf(son, a);
  if (a < 0 || b < 0) throw new Error(`${yol}: "${bas}" … "${son}" bulunamadı`);
  return vm.runInNewContext(`"use strict";(() => { ${metin.slice(a, b)}\nreturn { ${disari.join(", ")} }; })()`, { HOF });
}
const ws = parca("client/assets/hof-workspace.js", "  const turkishPhone = ", "  const openWhatsApp = ", ["extractPhones", "phoneAfterPlus", "plainDashes"]);
const { extractPhones } = ws;
export const { numaraOku, numaraYazisi } = parca("client/assets/hof-doc-share.js", "/* MI2-NUMARA-BASLA */", "/* MI2-NUMARA-BITIS */", ["numaraOku", "numaraYazisi"], { workspace: ws });
/** Karttaki yazıdan numaralar (sırayla). */
export const kartNumaralari = yazi => [...extractPhones(yazi)];
/** Seçilen resimler penceresinin 'Karttaki Numaralar' düğmeleri. */
export const pencereNumaralari = yazi => [...extractPhones(yazi, { strict: true })];
/** Pencerenin 'Kime?' kutusu: numara ya da "". */
export const kutuNumarasi = yazi => numaraOku(yazi).no || "";
/** Sunucu (cari telefonu, toplu gönderim): numara ya da "". */
export const sunucuNumarasi = yazi => (sonuc => (sonuc.valid ? sonuc.wa : ""))(waNumber(yazi));
