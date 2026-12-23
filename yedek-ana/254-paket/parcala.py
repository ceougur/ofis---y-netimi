# Büyük dosyayı ≤ 19 MB'lık parçalara böler (kullanıcının uygulaması 30 MB üstünü indirmiyor); birleştirme betiği + açıklama TEK zip içinde (tek başına .bat inmeyebiliyor).
# Kullanım: python3 -I parcala.py <dosya> <sürüm> <çıktı klasörü> <kurulum | arsiv>
import hashlib, os, sys, zipfile
dosya, surum, cikti, tur = sys.argv[1:5]
assert tur in ('kurulum', 'arsiv'), tur
AD = os.path.basename(dosya)
veri = open(dosya, 'rb').read()
ozet = hashlib.sha256(veri).hexdigest()
os.makedirs(cikti, exist_ok=True)
SINIR = 19_500_000
n = max(2, -(-len(veri) // SINIR)); boy = -(-len(veri) // n)
parca = [veri[i * boy:(i + 1) * boy] for i in range(n)]
assert 2 <= n <= 9 and all(0 < len(p) <= SINIR for p in parca), (n, [len(p) for p in parca])
for i, p in enumerate(parca):
    with open(os.path.join(cikti, f'{AD}.parca{i}'), 'wb') as f: f.write(p)
kur = tur == 'kurulum'
BAT = 'BIRLESTIR.bat' if kur else 'BIRLESTIR-ARSIV.bat'
MD = BAT[:-4] + '.md'
ZIP = 'BIRLESTIR-Kurulum.zip' if kur else 'BIRLESTIR-Arsiv.zip'
NE = 'kurulum dosyası' if kur else 'arşiv zip\'i'
SAYI = {2: 'İki', 3: 'Üç', 4: 'Dört', 5: 'Beş', 6: 'Altı', 7: 'Yedi', 8: 'Sekiz', 9: 'Dokuz'}[n]
SON = 'GitHub\'a bu dosyayı yükleyin.' if kur else 'Bu zip arşiv içindir; GitHub\'a YÜKLENMEZ. İçindeki OKU-BENI.md\'yi okuyun.'
var = '\n'.join(f'if not exist "%AD%.parca{i}" (set "EKSIK=%AD%.parca{i}" & goto eksik)' for i in range(n))
kopya = '+'.join(f'"%AD%.parca{i}"' for i in range(n))
bat = f'''@echo off
chcp 65001 >nul 2>nul
setlocal EnableExtensions
cd /d "%~dp0"
set "AD={AD}"
set "BEKLENEN={ozet}"
echo.
echo  DestekOfis {surum} {NE} birleştiriliyor...
echo.
{var}
copy /b /y {kopya} "%AD%" >nul
if errorlevel 1 goto yazilamadi
set "OZET="
for /f "skip=1 tokens=* delims=" %%H in ('certutil -hashfile "%AD%" SHA256') do if not defined OZET set "OZET=%%H"
if not defined OZET goto okunamadi
set "OZET=%OZET: =%"
if /i "%OZET%"=="%BEKLENEN%" goto tamam
echo  Özet TUTMUYOR: parçalardan biri eksik ya da bozuk inmiş.
echo  {SAYI} parçayı yeniden indirin, aynı klasöre koyun ve bu dosyayı yeniden çalıştırın.
del /q "%AD%"
goto son
:tamam
echo  TAMAM: %AD% hazır ve sağlam.
echo  {SON}
goto son
:eksik
echo  Dosya bulunamadı: %EKSIK%
echo  {SAYI} parçayı ve bu dosyayı AYNI klasöre koyun, sonra yeniden çalıştırın.
goto son
:yazilamadi
echo  %AD% yazılamadı. Klasöre yazma izniniz ve boş disk alanı olduğundan emin olun.
goto son
:okunamadi
echo  Dosya birleştirildi ama özeti okunamadı (certutil çalışmadı).
:son
echo.
pause
'''
md = f'''# DestekOfis {surum} {NE}: parçaları birleştirme

1. {SAYI} parçayı (`{AD}.parca0` … `{AD}.parca{n - 1}`) ve bu zip'ten çıkan `{BAT}` dosyasını AYNI klasöre koyun.
2. `{BAT}` dosyasına çift tıklayın.
3. "TAMAM" yazısını görünce `{AD}` hazırdır. {SON}

"Özet TUTMUYOR" yazarsa parçalardan biri eksik inmiştir: parçaları yeniden indirin.

Beklenen SHA-256: `{ozet}`
'''
with zipfile.ZipFile(os.path.join(cikti, ZIP), 'w', zipfile.ZIP_DEFLATED) as z:
    z.writestr(BAT, bat.replace('\n', '\r\n').encode('utf-8'))
    z.writestr(MD, md.replace('\n', '\r\n').encode('utf-8'))
assert hashlib.sha256(b''.join(open(os.path.join(cikti, f'{AD}.parca{i}'), 'rb').read() for i in range(n))).hexdigest() == ozet
print('sha256', ozet, '·', n, 'parça', [len(p) for p in parca])
