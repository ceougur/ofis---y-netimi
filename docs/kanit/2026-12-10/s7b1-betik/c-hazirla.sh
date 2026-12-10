#!/bin/bash
# S7-B1 sınıf (C) düzeneği: test/t3hiz-esdegerlik-250.test.mjs'in KOPYASI (verilen kod ağacında): (1) göreli içe aktarmalar / HERE mutlak yola; (2) '5 store dışı yazım' aşamasından
# ÖNCE ve SONRA inceleme kancası (incele.mjs, tarama YOK — taramanın durumunu değiştirmemek için Mutabakat'ın run() sonucu ayrıca yazılır). Hakem karşılaştırması AYNEN koşar.
# Kullanım: bash c-hazirla.sh <kod ağacı> <ad> → /root/destek-ortam/s7b1/betik/c-<ad>.test.mjs
ROOT=$1; AD=$2
[ -f "$ROOT/test/t3hiz-esdegerlik-250.test.mjs" ] || { echo "test yok: $ROOT" >&2; exit 1; }
OUT=/root/destek-ortam/s7b1/betik/c-$AD.test.mjs
python3 -I - "$ROOT" "$OUT" "$AD" <<'EOF' || exit 1
import sys
root, out, ad = sys.argv[1], sys.argv[2], sys.argv[3]
src = open(f"{root}/test/t3hiz-esdegerlik-250.test.mjs", encoding="utf-8").read()
src = src.replace('from "./', f'from "{root}/test/').replace('from "../server/', f'from "{root}/server/')
old_here = 'const HERE = path.dirname(fileURLToPath(import.meta.url));'
assert src.count(old_here) == 1
src = src.replace(old_here, f'const HERE = "{root}/test";')
def hook(adim):
    return ('    { const { incele } = await import("/root/destek-ortam/s7b1/betik/incele.mjs");\n'
            f'      const tz = (process.env.TZ || "yerel").replace("/", "-"); const ad = `{ad}-{adim}-${{tz}}`;\n'
            '      const api = { get: url => client.get(url) };\n'
            '      const rapor = await incele({ app: server.app, api, etiket: ad, tarama: false });\n'
            '      const r = server.app.integrity.run();\n'
            '      rapor.run = r.failures.map(item => ({ code: item.code, severity: item.severity, notice: item.notice, count: item.count, gateCount: item.gateCount, difference: item.difference, sample: (item.sample || []).slice(0, 3) }));\n'
            '      rapor.aFree = server.app.store.get("SELECT id, date, amount, kind FROM account_entries WHERE id = ?", ids.aFree);\n'
            '      (await import("node:fs")).writeFileSync(`${process.env.S7B1_KANIT}/c-${ad}.json`, JSON.stringify(rapor, null, 1)); }\n')
old = '    server.app.store.db.prepare("UPDATE account_entries SET amount = 90 WHERE id = ?").run(ids.aFree);\n    const outside = await stage("5 store dışı yazım");\n'
assert src.count(old) == 1
upd, stg = old.split("\n")[0] + "\n", old.split("\n")[1] + "\n"
new = hook("once") + upd + hook("sonra") + stg
src = src.replace(old, new)
open(out, "w", encoding="utf-8").write(src)
print(out)
EOF
