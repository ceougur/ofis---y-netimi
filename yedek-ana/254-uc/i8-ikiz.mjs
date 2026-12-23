import { H, kos } from "./ortak-ik.mjs";
const r = await kos({ I8: H.I8 }, false, { gunler: ["2027-01-06", "2027-01-20"] });
for (const g of Object.keys(r.cikti)) { const x = r.cikti[g].I8; console.log(g, "kart:", x.kart, "| liste:", x.liste, "| gecikmis:", x.gecikmis ?? "", "| vadeler:", x["taksit-vadeleri"]); }
process.exit();
