#!/bin/bash
# S7-B1 sınıf (A) düzeneği: test/banka-210-onarim.test.mjs'in KOPYASI (verilen kod ağacında), yalnız iki değişiklik: (1) göreli içe aktarmalar o ağacın mutlak yoluna;
# (2) 'kapıyı engelleyen sapma kalmamalı' iddiası yerine inceleme kancası (incele.mjs: dört bakiye + satırlar + Mutabakat listesi + integrity_log) ve veri klasörünün kopyası.
# Kullanım: bash a-hazirla.sh <kod ağacı> <ad> → /root/destek-ortam/s7b1/betik/a-<ad>.test.mjs
ROOT=$1; AD=$2
[ -f "$ROOT/test/banka-210-onarim.test.mjs" ] || { echo "test yok: $ROOT" >&2; exit 1; }
OUT=/root/destek-ortam/s7b1/betik/a-$AD.test.mjs
python3 -I - "$ROOT" "$OUT" "$AD" <<'EOF' || exit 1
import sys, re
root, out, ad = sys.argv[1], sys.argv[2], sys.argv[3]
src = open(f"{root}/test/banka-210-onarim.test.mjs", encoding="utf-8").read()
src = src.replace('from "./', f'from "{root}/test/').replace('from "../server/', f'from "{root}/server/').replace('import("../server/', f'import("{root}/server/')
old = '          assert.deepEqual(blocking.map(item => item.code), [], `onarımdan sonra kapıyı engelleyen sapma kalmamalı: ${JSON.stringify(result.failures)}`);'
assert src.count(old) == 1, "iddia satırı bulunamadı"
new = ('          { const { incele, kopyala } = await import("/root/destek-ortam/s7b1/betik/incele.mjs");\n'
       f'            const tz = (process.env.TZ || "yerel").replace("/", "-"); const ad = `{ad}-${{version}}-${{tz}}`;\n'
       '            const rapor = await incele({ app: server.app, api, etiket: ad, disari: `${process.env.S7B1_KANIT}/a-${ad}.json` });\n'
       '            rapor.testinEngelleyenListesi = blocking.map(item => item.code);\n'
       '            (await import("node:fs")).writeFileSync(`${process.env.S7B1_KANIT}/a-${ad}.json`, JSON.stringify(rapor, null, 1));\n'
       '            kopyala(server.app, dataDir, `/root/destek-ortam/s7b1/veri/a-${ad}/data`); }')
src = src.replace(old, new)
open(out, "w", encoding="utf-8").write(src)
print(out)
EOF
