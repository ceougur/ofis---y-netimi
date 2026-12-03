# 2.5.2 ana oturum — ekran senaryolarını CI / yayın / npm listelerine ekler (KDV-7'nin 451a5681 deseni): ci.yml adım + Doğrulama Kapısı --beklenen, release.yml, package.json.
# Kullanım: python3 -I ci-ekle.py <kök> <açıklama satırı> <senaryo adı> [<senaryo adı> …]   (sıra korunur; KDV-7 satırlarının ARKASINA eklenir)
import sys, json, re
kok, aciklama, adlar = sys.argv[1], sys.argv[2], sys.argv[3:]
CI, RL, PK = f'{kok}/.github/workflows/ci.yml', f'{kok}/.github/workflows/release.yml', f'{kok}/package.json'
ci = open(CI, encoding='utf-8').read(); rl = open(RL, encoding='utf-8').read(); pk = open(PK, encoding='utf-8').read()
cap_ci = '      - run: node tools/kanit.mjs kos e2e-senaryo-kdv-kayitsiz-atlama-252 npm run test:senaryo-kdv-kayitsiz-atlama-252\n'
cap_rl = '      - run: npm run test:senaryo-kdv-kayitsiz-atlama-252\n'
cap_pk = '    "test:senaryo-kdv-kayitsiz-atlama-252": "node --disable-warning=ExperimentalWarning test/e2e/senaryo-kdv-kayitsiz-atlama-252.mjs",\n'
for metin, cap in ((ci, cap_ci), (rl, cap_rl), (pk, cap_pk)):
    assert metin.count(cap) == 1, ('çapa', cap[:60])
for ad in adlar:
    assert f'test:{ad}"' not in pk and f'e2e-{ad},' not in ci and f'e2e-{ad}\n' not in ci, ('zaten var', ad)
ek_ci = f'      # {aciklama}\n' + ''.join(f'      - run: node tools/kanit.mjs kos e2e-{ad} npm run test:{ad}\n' for ad in adlar)
ci = ci.replace(cap_ci, cap_ci + ek_ci)
b = ',e2e-senaryo-kdv-kayitsiz-atlama-252,'
assert ci.count(b) == 1, ('beklenen', ci.count(b))
ci = ci.replace(b, ',e2e-senaryo-kdv-kayitsiz-atlama-252,' + ''.join(f'e2e-{ad},' for ad in adlar))
rl = rl.replace(cap_rl, cap_rl + ''.join(f'      - run: npm run test:{ad}\n' for ad in adlar))
pk = pk.replace(cap_pk, cap_pk + ''.join(f'    "test:{ad}": "node --disable-warning=ExperimentalWarning test/e2e/{ad}.mjs",\n' for ad in adlar))
json.loads(pk)
open(CI, 'w', encoding='utf-8').write(ci); open(RL, 'w', encoding='utf-8').write(rl); open(PK, 'w', encoding='utf-8').write(pk)
print('eklendi', adlar)
