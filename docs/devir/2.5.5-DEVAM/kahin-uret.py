# 2.5.5 kâhin bakımlarının görev metinleri (kodu GÖRMEYEN ajanlar; docs/devir/2.5.5-DEVAM/DALGA-1.md). Çıktı: kod-kb-1-istem.txt, kod-mb-1-istem.txt
# Kullanım: python3 -I kahin-uret.py   (göndermeden önce okunur — ders 56)
import os
B = os.path.dirname(os.path.abspath(__file__))
exec(open(f"{B}/ortak.py", encoding="utf-8").read())
K = {
    "kb-1": dict(ne="CARİ KÂHİNİ BAKIMI 49", yer="test/bagimsiz/cari", rol="para çekirdeğinin", oteki="Muhasebe kâhinine", eski="YAPIM-ASAMASI.json, BILINEN.json, kos.mjs",
        oku="`KARARLAR.md` (yalnız GÜNCEL KURALLAR DİZİNİ ve girdinin ya da dizinin gösterdiği bölümler), `model.py`, `oz-test.py`, `senaryolar/` (gereken kadar)",
        ek_kaynak="", bolum="`KARARLAR.md`ye yeni bölüm '## 61. 2.5.5 — Cari kâhini bakımı 49'", kosma="`kos.mjs` programı koşar: KOŞULMAZ, DEĞİŞTİRİLMEZ. ",
        son="6. GÜNCEL KURALLAR DİZİNİ bu bakımın maddeleriyle güncellenir (konu — geçerli bölüm — onu değiştiren bölüm); eski cümleler yerinde AYNEN kalır.",
        ana="TAM mutasyon, `npm run test:kahin-cari` ve tohum taraması ANA OTURUMUNDUR", devir="Devir adımı EKLENMEZ: 'devir eşi: 31.12.2026, şu adımdan sonra' cümlesi yazılır.", dk=120),
    "mb-1": dict(ne="MUHASEBE KÂHİNİ BAKIMI 23 / K-D 11", yer="test/bagimsiz/muhasebe", rol="defterin (yevmiye, mizan, KDV, mali tablolar)", oteki="Cari kâhinine", eski="",
        oku="`README.md` (başlıkları `grep -n '^#'` ile, sonra yalnız girdinin gösterdiği konuların bölümleri), `model.py`, `test_model.py`, `mutasyon.py`, `senaryolar_elle.py` (gereken kadar)",
        ek_kaynak=" ve `docs/erp/MUHASEBELESTIRME-KURAL-KITABI-EK-3.md` (kural kitabı; gerekirse kitabın ana metni ve öbür ekleri: `docs/erp/MUHASEBELESTIRME-KURAL-KITABI*.md`)",
        bolum="`README.md`ye yeni bölüm '## Kâhin bakımı 23 / K-D 11 (2.5.5)'", kosma="Program koşulmaz; sürücü (`test/bagimsiz/muhasebe-surucu/`) açılmaz. ",
        son="6. `README.md`yi girdinin 2. bölümüne göre ikiye ayır (GÜNCEL KURALLAR DİZİNİ + BAKIM GEÇMİŞİ): hiçbir cümle silinmez, yalnız yeri değişir; AYRI commit.",
        ana="TAM mutasyon, `npm run test:kahin-defter` / `test:surucu-muhasebe` ve tohum taraması ANA OTURUMUNDUR", devir="Devredilmiş dosya kuralı girdinin 0. bölümündedir; dilinde devir varsa kullan, yoksa 'devir eşi' cümlesini yaz.", dk=150),
}
for ad, k in K.items():
    haric = f" ({k['eski']} HARİÇ)" if k["eski"] else ""
    kapali = f", `{k['yer']}/YAPIM-ASAMASI.json` ve `BILINEN.json`" if k["eski"] else ""
    s = f"""Sen DestekOfis 2.5.5'in {k['ne']} ajanısın (`{k['yer']}/`): {k['rol']}, programın kodunu GÖRMEYEN temiz oda modeli (ders 5, 40). Temiz bağlamla YALNIZ bu bakımın girdisini işlersin (ders 46). Bu, 2.5.5'in TEK bakımıdır (TOPLU KÂHİN BAKIMI). {k['oteki']} dokunmazsın.

## Hazırlık
1. Kendi ağacında (kendi commit'in YOKKEN) `git reset --hard {TABAN}`, `git log --oneline -1` ile doğrula; tutmuyorsa DUR ve bildir. HEMEN ardından ağacı küçült, programın kodu ağacında hiç bulunmasın: `git sparse-checkout set --no-cone '/*' '!/docs/kanit/' '!/server/' '!/client/' '!/bulut/' '!/packaging/' '!/test/e2e/' '!/test/mutabakat/' '!/test/guvenilirlik/' '!/test/fixtures/' '!/test/*.test.mjs'`. Çalışma klasörün `{SP}/{ad}`, geçici klasörün `{SP}/{ad}/tmp`.
2. CLAUDE.md bağlamında yüklü; yeniden okuma. Oku: `{DEVAM}/{ad}-girdi.md` (başındaki OKUMA KURALI bağlayıcı){k['ek_kaynak']}, sonra kendi belgelerin: `{k['yer']}/` altında {k['oku']}.

## Yasaklar (bağımsızlık — ders 5, 40)
- OKUNMAZ: `server/`, `client/`, `bulut/`, `packaging/`, `tools/` (yalnız `tools/kanit.mjs` ÇALIŞTIRILIR), programın `test/*.test.mjs` dosyaları, `test/e2e/`, `test/mutabakat/`, `test/guvenilirlik/`, `test/fixtures/`, öbür kâhinler{kapali}; `docs/*-IS-LISTESI*`, `docs/2.*-DEGISIKLIKLER.md` ve `docs/devir/**` (girdin ve kendi raporun HARİÇ); `docs/erp/BILANCO.md`; `docs/kanit/` altında başka işlerin dosyaları; `{SP}/` altında yalnız `yuk-yer.sh` ve kendi klasörün; git geçmişinin içeriği (yalnız kâhin klasörünün `git log --oneline`'ı).
- {k['kosma']}YAZABİLECEĞİN: `{k['yer']}/**`{haric}, `docs/kanit/<bugün>/{ad}-*`, `{DEVAM}/{ad}-rapor.md`.

## İş (sırayla)
0. KURAL BAŞINA YORUM (koddan ÖNCE, AYRI commit): {k['bolum']}. Girdinin her maddesi için: bugün ne var, ne değişir, hangi senaryolar / anahtarlar etkilenir, kararın hangi sözüne dayanır; okuma tek mi iki mi.
1. MODEL (gerekiyorsa). 2. ELLE SENARYOLAR: beklenenler modeli koşmadan ELLE; hesap yorumda; 'hangi yanlış kod bu testi geçerdi?' yanıtı (ders 59). {k['devir']}
3. ÖZ TEST + en az üç yeni mutant, iki saat diliminde (UTC ve Europe/Istanbul), BEKLENEN nedenle kırmızı (ders 38). 4. ESKİ KÂHİN KIRMIZISI: `git archive {TABAN} {k['yer']} | tar -x -C {SP}/{ad}/eski` — yeni / değişen senaryolar orada beklenen nedenle kırmızı; değişmeyeni 'zaten doğruydu' diye ayrı yaz. → ANA YANIT burada.
5. FARK: tabana göre değişen / yeni / kalkan beklenenler senaryo senaryo; BEKLENMEYEN 0.
{k['son']}

## Ortak kurallar (CLAUDE.md'ye EK)
- KAYDET: bitmiş her adımı ve rapor taslağının her bölümünü hemen commit et (`git add <yol>`) ve gönder: `git push origin HEAD:refs/heads/claude/ajan-{SURUM}-{ad}` (ağ hatasında 2 / 4 / 8 / 16 sn, zorlama yok). Çalışma dalına, master'a, etiketlere gönderme. Commit sonundaki iki satır CLAUDE.md 'Güvenlik ve süreç'teki gibi.
- ANA YANIT ≤ {k['dk']} dk: rapor taslağının başına 'ANA YANIT HAZIR: <commit> (<saat UTC>)' yaz; ana oturum oradan yeniden koşar. 'Bitir ve raporla' gelirse yarım kalanı DENENMEYEN'e yazıp raporla.
- KOŞU: `TMPDIR={SP}/{ad}/tmp KANIT_DIR=<kendi klasörün> bash {SP}/yuk-yer.sh timeout -k 5 <sn> node tools/kanit.mjs kos {ad}-<ad> <komut>` (makinede aynı anda en çok 3 koşu; yer yoksa KENDİSİ bekler; çıkış 75 = koşulmadı → yeniden başlat); uzun koşu arka planda, bitişini ÖN PLANDA bekle: `timeout 580 tail --pid=<pid> -f /dev/null`; arka plan işin sürerken rapor verip bitirme. 30 dakikayı aşacak koşuyu parçalara böl; eksik parça = BELİRSİZ. {k['ana']}.
- BELLEK / DİSK: öldürülen koşu ('Killed', sinyal 9) BELİRSİZ, yeniden koşulur. Disk 5 GB'ın altına düşmez. İşin bitince yalnız kendi klasörünü TAM yoluyla sil. Dosya `mv … /dev/null` ile ATILMAZ (aygıtın yerine geçer, makinedeki bütün koşuları bozar): kendi dosyanı tam yoluyla `rm` ile sil.
- Kural ayrışması KODLANMAZ: raporda 'KULLANICIYA SORULMALI' (seçenekler + öneri + her okumada hangi sayı ne olur). Eski bir kararla çelişki görürsen iki metni yan yana yaz, o maddeyi atla.
- SONRAKİ SÜRÜME BIRAK (kullanıcı, AYNEN: "yapılan işlerde döngüye girmeyelim detaylara boğulup, programı yada kullanıcıyı etkileyemem hususları 2.5.1 sürümüne bırakalım"): yalnız model içi düzen, eksik mutant, seyrek nüans kovalanmaz; raporda tek satır.
- Rapor taslağı `{DEVAM}/{ad}-rapor.md`; SON İLETİN o raporun özetidir (en çok 60 satır), ayrıntı dosyada kalır.

## Rapor
Önce sonuç (3–5 cümle), sonra kanıt; KULLANICIYA SORULMALI; BAŞ MİMAR KARARI GEREKİYOR; DOĞRULANMADI; DENENMEYEN; yedek dalının ucu. DEĞİŞEN ANAHTARLARIN TAM LİSTESİ; SÜRÜCÜ İÇİN (devir eşi olan senaryolar ve adımları; yeni işlem türleri); DERS 59 ve mutant tabloları; okunan dosyalar beyanı (kural kayması varsa AÇIKÇA)."""
    open(f"{B}/kod-{ad}-istem.txt", "w", encoding="utf-8").write(s.strip() + "\n")
    print(ad, len(s))
