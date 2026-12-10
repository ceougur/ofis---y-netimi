#!/bin/bash
# G1 fikstürlerinin bir kez yeniden üretimi (uretim.json komutları AYNEN; v2.4.9 → v2.5.1 GERÇEK kodu, TZ=UTC).
cd /root/destek-ortam/g1/uretim || exit 1
export TZ=UTC TMPDIR=/root/destek-ortam/g1/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9
V249=/root/destek-ortam/g1/v249; V251=/root/destek-ortam/g1/v251
rm -f v249-g1.sqlite v249-g1-251.sqlite v249-kilitsiz.sqlite v249-kilitsiz-251.sqlite
ROOT=$V249 YUKLEME=2026-11-20 OUT=v249-g1.sqlite node g1-uret.mjs || exit 1
ROOT=$V249 SRC=v249-g1.sqlite KILIT=2026-11-30 ANI=2026-12-03 OUT=v249-g1.sqlite node g1-kilit.mjs || exit 1
ROOT=$V251 SRC=v249-g1.sqlite OUT=v249-g1-251.sqlite node p3-zincir.mjs || exit 1
ROOT=$V249 YUKLEME=2026-11-20 OUT=v249-kilitsiz.sqlite node g1-uret.mjs || exit 1
ROOT=$V251 SRC=v249-kilitsiz.sqlite OUT=v249-kilitsiz-251.sqlite node p3-zincir.mjs || exit 1
echo ÜRETİM TAMAM
