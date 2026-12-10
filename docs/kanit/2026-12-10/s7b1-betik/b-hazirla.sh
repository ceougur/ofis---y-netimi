#!/bin/bash
# S7-B1 sınıf (B) düzeneği: test/s127-tek-kez-250.test.mjs'in KOPYASI (verilen kod ağacında): (1) göreli içe aktarmalar mutlak yola; (2) vi ve v'nin 'mutabakat.failures = []'
# iddiası yerine inceleme kancası (incele.mjs) + veri klasörünün kopyası; iddia SONRA aynen koşar (kırmızı / yeşil görünsün). Öbür alt testler aynen.
# Kullanım: bash b-hazirla.sh <kod ağacı> <ad> → /root/destek-ortam/s7b1/betik/b-<ad>.test.mjs
ROOT=$1; AD=$2
[ -f "$ROOT/test/s127-tek-kez-250.test.mjs" ] || { echo "test yok: $ROOT" >&2; exit 1; }
OUT=/root/destek-ortam/s7b1/betik/b-$AD.test.mjs
python3 -I - "$ROOT" "$OUT" "$AD" <<'EOF' || exit 1
import sys
root, out, ad = sys.argv[1], sys.argv[2], sys.argv[3]
src = open(f"{root}/test/s127-tek-kez-250.test.mjs", encoding="utf-8").read()
src = src.replace('from "./', f'from "{root}/test/').replace('from "../server/', f'from "{root}/server/')
hook = lambda adim: ('    { const { incele, kopyala } = await import("/root/destek-ortam/s7b1/betik/incele.mjs");\n'
       f'      const tz = (process.env.TZ || "yerel").replace("/", "-"); const ad = `{ad}-{adim}-${{tz}}`;\n'
       '      await incele({ app: server.app, api: admin, etiket: ad, disari: `${process.env.S7B1_KANIT}/b-${ad}.json` });\n'
       '      kopyala(server.app, unpacked.dataDir, `/root/destek-ortam/s7b1/veri/b-${ad}/data`); }\n')
for old, adim in [('    assert.deepEqual(now.mutabakat.failures, [], "yeni kuralla donan dönemde kural farkı yok");', "vi"),
                  ('    assert.deepEqual(now.mutabakat.failures, []);', "v")]:
    assert src.count(old) == 1, old
    src = src.replace(old, hook(adim) + old)
open(out, "w", encoding="utf-8").write(src)
print(out)
EOF
