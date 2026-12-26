// Sayfalardaki betik ve stil adreslerini package.json sürümüne getirir (…/hof-ui.css?v=2.5.6): node tools/asset-version.mjs [--denetle]
// Neden: tarayıcının Geri düğmesi "no-cache" dosyayı sunucuya sormadan önbellekten verir; güncellemeden sonra yeni index.html eski betiklerle
// açılıyordu (karışık sayfa). Adres sürümle değişince eski dosya kullanılamaz. Sunucu "?v"yi yok sayar. Sürüm yükseltilince koşulur;
// eşitliği test/asset-version.test.mjs ve tools/release.mjs denetler.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const PAGES = ["client/index.html", "client/admin.html"];
const ASSET = /((?:href|src)=")(\/assets\/[^"?]+\.(?:css|js))(?:\?[^"]*)?"/g;

/** Sayfadaki her /assets/*.css|js adresine ?v=<sürüm> yazar (varsa yeniler). */
export const stampAssets = (html, version) => html.replace(ASSET, (whole, before, url) => `${before}${url}?v=${version}"`);
/** Sürümü taşımayan ya da başka sürüm taşıyan adresler. */
export const staleAssets = (html, version) => [...html.matchAll(ASSET)].map(match => match[0]).filter(text => !text.endsWith(`?v=${version}"`));

export function assetVersionProblems(dir = root) {
  const { version } = JSON.parse(readFileSync(path.join(dir, "package.json"), "utf8"));
  return PAGES.flatMap(page => {
    const stale = staleAssets(readFileSync(path.join(dir, page), "utf8"), version);
    return stale.length ? [`${page}: ${stale.length} adres ?v=${version} taşımıyor (${stale[0]}); "node tools/asset-version.mjs" koşun`] : [];
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes("--denetle")) {
    const problems = assetVersionProblems();
    problems.forEach(problem => console.error(`✗ ${problem}`));
    process.exit(problems.length ? 1 : 0);
  }
  const { version } = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
  for (const page of PAGES) {
    const file = path.join(root, page);
    const html = readFileSync(file, "utf8");
    const next = stampAssets(html, version);
    if (next !== html) writeFileSync(file, next);
    console.log(`${next === html ? "aynı" : "yazıldı"}: ${page} (?v=${version})`);
  }
}
