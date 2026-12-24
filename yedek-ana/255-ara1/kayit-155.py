import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
def bir(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a[:80]); t=t.replace(a,b)
bir('SORULDU (16:02 UTC 24.12.2026, turun son iletisinde, önerisiyle; yazıldı 15:56; FREN SORUSU:',
    f'SORULDU (16:02 UTC 24.12.2026, turun son iletisinde, önerisiyle; YANITLANDI {T} UTC = **A** (D BM-255-SORU-YANIT-9); yazıldı 15:56; FREN SORUSU:')
bir('**S-255-32 SORULDU 16:02** (fren sorusu, yanıt beklenir)','S-255-32 = A (kullanıcı), birleştiriliyor')
bir("bitince üç bağımsız göz kendiliğinden başlar) · S-255-32'nin yanıtı |","bitince üç bağımsız göz kendiliğinden başlar) · S-255-32'nin bağımsız gözü (`dk-o5`) · hepsi birleşince BİR tam test |")
t+=f"""
- BM-255-SORU-YANIT-9 ({T} UTC 24.12.2026; KULLANICI KARARI, AYNEN: "Önerini uygula"): S-255-32 = **A** (FREN SORUSU yanıtlandı): davalık müşteride yanlış Mutabakat uyarısı 2.5.5'te düzeltilir. Aday b681b83bf birleşik koda alınır; ardından yeni bağımsız göz (`dk-o5`) ve bir tam test. TAM TEST, `para-2` ve `para-3`le birlikte bir kez koşar (aynı makinede iki yerini 1,5 saat tutan koşu, yazan iki ajanı bekletir; o koşu bitmeden yeni düzeltme turu açılmaz). 5 dk yetkisiyle uygulanan karar YOK (kullanıcı 15:23–{T} arası uzaktaydı).
  ÇELİŞKİ DENETİMİ: D BM-255-KILIT-KESINTI'nin listesi; aykırı karar yok.
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
