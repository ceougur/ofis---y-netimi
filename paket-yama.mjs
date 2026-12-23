// 2.5.5 E7 + E10: derlenmiş paketin yaması. ANA OTURUM koşar: node paket-yama.mjs <program kökü>
// tools/patch-bundle.mjs KOŞULMAZ: paketi orijinalinden yeniden üretir ve 2.3.0-2.5.4 arasında doğrudan pakete yazılmış düzeltmeleri düşürür.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
const dosya = path.join(process.argv[2], "client/assets/app-b419c601a3.js");
const YAMALAR = [
  {
    id: "depozito-tutar",
    why: "2.5.5 E7: DEPOZİTO sütunu da tutar biçiminde (25000 → 25.000,00). Kopyası client/assets/hof-doc-share.js cT; test/wa-resim-254 karşılaştırır.",
    find: "/(tutar|ödeme|avans|alacak|borç|bakiye|bedel|ücret|fiyat|maaş|maliyet|tl|₺)/",
    replace: "/(tutar|ödeme|avans|alacak|borç|bakiye|bedel|ücret|fiyat|maaş|maliyet|depozito|tl|₺)/",
  },
  {
    id: "not-dokunulmadi-ref",
    why: "2.5.5 E10: not kutusuna programın koyduğu yazı hatırlanır (dokunulmamış kutu not olarak yazılmaz).",
    find: '[B,$]=C.useState("")',
    replace: '[B,$]=C.useState(""),hofB0=C.useRef("")',
  },
  {
    id: "not-dokunulmadi-ilk",
    why: "2.5.5 E10: tablo yüklenince kutuya konan yazı.",
    find: 'h(0),$(Z?no(Z,0).note:"")},[w.displayRows])',
    replace: 'h(0),$(hofB0.current=Z?no(Z,0).note:"")},[w.displayRows])',
  },
  {
    id: "not-dokunulmadi-secim",
    why: "2.5.5 E10: satır seçilince kutuya konan yazı.",
    find: "h(gt),$(no(Z,gt).note)",
    replace: "h(gt),$(hofB0.current=no(Z,gt).note)",
  },
  {
    id: "not-dokunulmadi-kaydet",
    why: "2.5.5 E10: kayıtlı notu olmayan kayıtta kutuya dokunulmadıysa tablodaki açıklama not olarak yazılmaz.",
    find: "gt[Z.id]=B,window.localStorage",
    replace: 'if(gt[Z.id]===void 0&&B===hofB0.current)return ja.info("Not değişmedi",{description:"Kutudaki yazı tablodaki açıklamadır; not eklemek için yazıyı değiştirin."});gt[Z.id]=B,window.localStorage',
  },
];
let metin = readFileSync(dosya, "utf8");
for (const { id, find, replace } of YAMALAR) {
  const adet = metin.split(find).length - 1;
  if (adet !== 1) throw new Error(`${id}: ${adet} eşleşme (1 olmalı); dosya yazılmadı`);
  metin = metin.replace(find, () => replace);
}
writeFileSync(dosya, metin);
console.log(`${YAMALAR.length} yama uygulandı`);
