import { readFileSync } from "node:fs";
import { K } from "/root/destek-ortam/s10/arac/kit.mjs";
const url = readFileSync(`/root/destek-ortam/s10/deneme/sunucu-${process.argv[2]}.url`, "utf8").trim();
const k = await new K(url).giris(); const W = "/api/workspace";
await k.cari("Ayşe Deneme", { ek: { dueDays: "12" } }).then(async C => { const a = await k.g_(`${W}/accounts/${C}`); console.log("vade günü", JSON.stringify((a.account || a).dueDays)); });
