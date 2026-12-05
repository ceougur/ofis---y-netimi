// Arşiv yanıtında yazma bayraklarını kapatma yollarının mikro ölçümü (yalnız yön gösterici).
const rows = Array.from({ length: 20000 }, (_, i) => ({ id: `account-entry-${i}`, kind: i % 2 ? "in" : "debt", amount: i * 1.25, date: "2026-05-01", note: `Açıklama "tırnak" ${i}`, invoiceId: "", canEdit: false, locked: true, cashForce: false }));
const body = JSON.stringify({ ok: true, data: { account: { id: "a", name: "Cari", canEdit: true, editable: true, canReport: true }, entries: rows } });
console.log("boy", (body.length / 1e6).toFixed(2), "MB");
const A = /"(can(?!Report"|Refresh")[A-Z][A-Za-z]*|editable)":true/g;
const B = /"(?:can[A-Z][A-Za-z]*|editable)":true/;
const t = (name, fn) => {
  const s = performance.now();
  let r;
  for (let i = 0; i < 20; i++) r = fn();
  console.log(name, ((performance.now() - s) / 20).toFixed(2), "ms");
  return r;
};
const r1 = t("replace-g", () => body.replace(A, '"$1":false'));
t("test", () => B.test(body));
t("parse+stringify", () => JSON.stringify(JSON.parse(body)));
t("includes", () => body.includes('":true'));
const C = /"can(?!Report"|Refresh")[A-Z][A-Za-z]*":true|"editable":true/g;
const r2 = t("replace-alt", () => body.replace(C, m => `${m.slice(0, -4)}false`));
const scan = text => {
  let out = "";
  let last = 0;
  let i = text.indexOf('":true');
  while (i !== -1) {
    const open = text.lastIndexOf('"', i - 1);
    const key = text.slice(open + 1, i);
    if (key === "editable" || (/^can[A-Z][A-Za-z]*$/.test(key) && key !== "canReport" && key !== "canRefresh")) {
      out += `${text.slice(last, i)}":false`;
      last = i + 6;
    }
    i = text.indexOf('":true', i + 6);
  }
  return last ? out + text.slice(last) : text;
};
const r3 = t("indexOf-scan", () => scan(body));
console.log("aynı", r1 === r2, r1 === r3, r1 !== body);
