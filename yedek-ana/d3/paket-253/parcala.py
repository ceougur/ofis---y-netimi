# Kurulum dosyasını iki parçaya böler (kullanıcının uygulaması 30 MB üstünü indirmiyor); birleştirme betiği + açıklama TEK zip içinde.
# Kullanım: python3 -I parcala.py <DestekOfis-Kurulum.exe> <sürüm> <çıktı klasörü>
import hashlib, os, sys, zipfile
exe, surum, cikti = sys.argv[1:4]
veri = open(exe, 'rb').read()
ozet = hashlib.sha256(veri).hexdigest()
os.makedirs(cikti, exist_ok=True)
yari = (len(veri) + 1) // 2
assert yari <= 19 * 1024 * 1024 + 512 * 1024, yari
parca = [veri[:yari], veri[yari:]]
for i, p in enumerate(parca):
    open(os.path.join(cikti, f'DestekOfis-Kurulum.exe.parca{i}'), 'wb').write(p)
bat = f'''@echo off
chcp 65001 >nul 2>nul
setlocal EnableExtensions
cd /d "%~dp0"
set "AD=DestekOfis-Kurulum.exe"
set "BEKLENEN={ozet}"
echo.
echo  DestekOfis {surum} kurulum dosyası birleştiriliyor...
echo.
if not exist "%AD%.parca0" (set "EKSIK=%AD%.parca0" & goto eksik)
if not exist "%AD%.parca1" (set "EKSIK=%AD%.parca1" & goto eksik)
copy /b /y "%AD%.parca0"+"%AD%.parca1" "%AD%" >nul
if errorlevel 1 goto yazilamadi
set "OZET="
for /f "skip=1 tokens=* delims=" %%H in ('certutil -hashfile "%AD%" SHA256') do if not defined OZET set "OZET=%%H"
if not defined OZET goto okunamadi
set "OZET=%OZET: =%"
if /i "%OZET%"=="%BEKLENEN%" goto tamam
echo  Özet TUTMUYOR: parçalardan biri eksik ya da bozuk inmiş.
echo  İki parçayı yeniden indirin, aynı klasöre koyun ve bu dosyayı yeniden çalıştırın.
del /q "%AD%"
goto son
:tamam
echo  TAMAM: %AD% hazır ve sağlam. GitHub'a bu dosyayı yükleyin.
goto son
:eksik
echo  Dosya bulunamadı: %EKSIK%
echo  İki parçayı ve bu dosyayı AYNI klasöre koyun, sonra yeniden çalıştırın.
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
md = f'''# DestekOfis {surum} kurulum dosyasını birleştirme

1. Şu üç şeyi AYNI klasöre koyun: `DestekOfis-Kurulum.exe.parca0`, `DestekOfis-Kurulum.exe.parca1` ve bu zip'ten çıkan `BIRLESTIR.bat`.
2. `BIRLESTIR.bat` dosyasına çift tıklayın.
3. "TAMAM" yazısını görünce `DestekOfis-Kurulum.exe` hazırdır; GitHub'a onu yükleyin (parçaları değil).

"Özet TUTMUYOR" yazarsa parçalardan biri eksik inmiştir: iki parçayı yeniden indirin.

Beklenen SHA-256: `{ozet}`
'''
with zipfile.ZipFile(os.path.join(cikti, 'BIRLESTIR-Kurulum.zip'), 'w', zipfile.ZIP_DEFLATED) as z:
    z.writestr('BIRLESTIR.bat', bat.replace('\n', '\r\n').encode('utf-8'))
    z.writestr('BIRLESTIR.md', md.replace('\n', '\r\n').encode('utf-8'))
assert hashlib.sha256(b''.join(open(os.path.join(cikti, f'DestekOfis-Kurulum.exe.parca{i}'), 'rb').read() for i in (0, 1))).hexdigest() == ozet
print('sha256', ozet, '· parçalar', [len(p) for p in parca])
