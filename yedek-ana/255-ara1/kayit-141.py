import os
T=os.environ['T']
R='/home/user/ofis---y-netimi/docs/devir/'
p=R+'2.5.5-IS-LISTESI.md'; s=open(p,encoding='utf-8').read()
e='  S-255-31 davalık (şüpheli) müşteriden, faturasından fazla gelen para.'
assert s.count(e)==1
s=s.replace(e,f'  KULLANICI ({T} UTC, AYNEN: "SORUNU HİÇ ANLAMADIM, ŞIKLARI DA") → soru aynı turun son iletisinde sıfırdan, terimsiz yeniden yazıldı (600 ve 500 TL\'lik iki dava faturası, 800 TL getiren müşteri, artan 200 TL ne olsun). Bundan sonraki sorularda da önce günlük olay, sonra tek soru, sonra kısa şıklar.\n'+e)
open(p,'w',encoding='utf-8').write(s)
p=R+'2.5.5-IS-LISTESI-KAYIT.md'; k=open(p,encoding='utf-8').read().rstrip('\n')
k+=f"""

- {T} UTC 24.12 — KULLANICI (AYNEN: "SORUNU HİÇ ANLAMADIM, ŞIKLARI DA"): S-255-31 yeniden, sade yazıldı. BİTEN GÖZLER: `dk-son-2` (5 ORTA: üçü çıkarılan fiyat özelliğinde; B4 görüşme notunun cümlesi; B5 fiyatsız açılış stoğu) ve `dk-fatura-hesap` (YÜKSEK / ORTA yok, iki DÜŞÜK → SONRAKİ SÜRÜME). DAR YOL 375 / 376: tek kırmızı S-255-19'la değiştirilmiş beklenti (`supheli-degersiz-m2t4-251`), iki dosya 2.5.4'teki hâline döndü.
"""
open(p,'w',encoding='utf-8').write(k); print('yazıldı',T)
