# Ana oturum, 22.12.2026: değişiklik belgesinin son düzeltmeleri (program değişmez). Birleşimden SONRA çalışma dalında koşulur: python3 -I belge-yamasi.py <depo kökü>
import sys
p=sys.argv[1]+'/docs/2.5.3-DEGISIKLIKLER.md'
s=open(p,encoding='utf-8').read()
def degis(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a[:90]); s=s.replace(a,b)
# (1) iki alıntı ekrandaki cümleyle birebir (server/routes/invoices.mjs LEGACY_REASON_TEXT; server/lib/devir/iletiler.mjs 'iki-yerde')
degis('olmayan faturanın kilitli iadesi için cümle "asıl fatura bu dosyada yok" der (para etkisi yok).','olmayan faturanın kilitli iadesi için cümle "iadenin bağlı olduğu satış faturası bu dosyada yok" der (para etkisi yok).')
degis('taksitli satış faturasına iade girilirse Bitir "1 kart hem oturumda hem yeni yılda\n  değiştirilmiş" diye durur;','taksitli satış faturasına iade girilirse Bitir "Aynı Kayıt İki Yerde Değişti"\n  başlığıyla durur;')
# (2) S4 (D BM-253-DKKS413-YK, S-DKKS413-1 = A): ölçülmüş örnek ve ölçülmüş geçici yol
a='- Dönem Kilidi yokken yazılan iade taksit kartını iade kadar küçültür (2.5.2\'deki gibi)'
degis(a,'''- Önceki yılın taksitli satışına devir yapılmadan önce yeni yıl tarihiyle kısmi iade girilmişse (2.5.2'den beri; düzeltmesi sonraki sürümde): müşterinin ödemesi taksit kartı
  seçilmeden alınmış ve daha eski başka borcu varsa, devirden sonra ödenmiş taksit kartta açık, Gecikmiş o kadar düşük görünebilir (örnek: Kalan 300 / Gecikmiş 700; doğrusu
  0 / 1.000; cari bakiyesi doğru). Devirden önce o tahsilatı silip taksit kartından yeniden girin; devrettiyseniz önce Devri Geri Al.
'''+a)
open(p,'w',encoding='utf-8').write(s); print('belge yaması uygulandı')
