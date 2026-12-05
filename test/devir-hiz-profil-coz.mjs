// 2.5.2 A 20 (H1) — ana iş parçacığı CPU profilinin çözümleyicisi (kalıcı test DEĞİL; npm test'e girmez). test/devir-hiz-olcum.mjs'in PROFIL çıktısını okur:
// ardışık BOŞTA OLMAYAN örnekleri (idle dışı) bir 'meşgul dilim' sayar; eşiği aşan her dilim için başlangıç (profil başından ms), süre, en çok örnek alan
// depo işlevleri (yığında ilk server/ ya da test/ çerçevesi) ve kendi süresi en büyük çerçeveler yazılır.
// Kullanım: node test/devir-hiz-profil-coz.mjs <dosya.cpuprofile> [eşik ms = 30]
import { readFileSync } from "node:fs";

const [file, esik = "30"] = process.argv.slice(2);
const profile = JSON.parse(readFileSync(file, "utf8"));
const limit = Number(esik);
const nodes = new Map(profile.nodes.map(node => [node.id, node]));
const parent = new Map();
for (const node of profile.nodes) for (const child of node.children || []) parent.set(child, node.id);
const label = node => {
  const frame = node.callFrame;
  const url = (frame.url || "").replace(/^file:\/\/.*?\/(server|test|client)\//, "$1/");
  return `${frame.functionName || "(anonim)"} ${url}${url ? `:${frame.lineNumber + 1}` : ""}`;
};
const repoFrame = id => {
  const chain = [];
  for (let cur = id; cur !== undefined; cur = parent.get(cur)) chain.push(nodes.get(cur));
  // yığının tepesinden (yaprak) köke doğru ilk depo çerçevesi + kökten doğru ilk depo çerçevesi
  const repo = chain.filter(node => /\/(server|test)\//.test(node.callFrame.url || ""));
  return { yaprak: repo[0] ? label(repo[0]) : "(depo dışı)", kok: repo.at(-1) ? label(repo.at(-1)) : "(depo dışı)" };
};
const idle = id => ["(idle)"].includes(nodes.get(id).callFrame.functionName);
let at = profile.startTime;
const runs = [];
let cur = null;
for (let i = 0; i < profile.samples.length; i++) {
  at += profile.timeDeltas[i] || 0;
  const id = profile.samples[i];
  if (idle(id)) {
    if (cur) runs.push(cur);
    cur = null;
    continue;
  }
  if (!cur) cur = { start: at, end: at, samples: [] };
  cur.end = at;
  cur.samples.push(id);
}
if (cur) runs.push(cur);
const out = [];
for (const run of runs) {
  const ms = (run.end - run.start) / 1000;
  if (ms < limit) continue;
  const self = new Map();
  const yaprak = new Map();
  const kok = new Map();
  for (const id of run.samples) {
    const name = label(nodes.get(id));
    self.set(name, (self.get(name) || 0) + 1);
    const repo = repoFrame(id);
    yaprak.set(repo.yaprak, (yaprak.get(repo.yaprak) || 0) + 1);
    kok.set(repo.kok, (kok.get(repo.kok) || 0) + 1);
  }
  const top = map => [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([name, n]) => `${n} ${name}`);
  out.push({ basMs: Math.round((run.start - profile.startTime) / 1000), sureMs: Math.round(ms), ornek: run.samples.length, kendi: top(self), depoYaprak: top(yaprak), depoKok: top(kok) });
}
console.log(JSON.stringify({ dosya: file, esikMs: limit, profilMs: Math.round((profile.endTime - profile.startTime) / 1000), dilimler: out }, null, 1));
