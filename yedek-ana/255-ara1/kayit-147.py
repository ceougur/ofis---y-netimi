import os
T=os.environ['T']
p='/home/user/ofis---y-netimi/docs/devir/2.5.5-IS-LISTESI.md'; s=open(p,encoding='utf-8').read().rstrip('\n')
s+=f"""
- BM-255-ONERI-SUZGECI ({T} UTC 24.12.2026; KULLANICI, AYNEN: "BİR ÖNERİ YADA YENİLİK YAPARKEN PROGRAMIN GENEL İŞLEŞİYİNİ BİLMEK GEREKİYOR AMA, BEN YAKALAYAMAM Kİ HER SEFERİNDE BÖYLE"): CLAUDE.md şikâyet 5 = ÖNERİ SÜZGECİ. OLAY: 'fatura seçilince Tutar kendiliğinden dolsun' önerisi, fazla tahsilatın avansa gittiği düşünülmeden kullanıcıya yazıldı ve kodu yazıldı; kullanıcı yakaladı. UYGULAMA: (1) günlük iş listesine (prensip §10) her para girişinde eksik, tam ve FAZLA tutar eklenir (birleşik kodla gider); (2) 2.5.5'in kullanıcının gördüğü HER yeni davranışı son adaydan önce bu süzgeçten geçirilir, sonucu tablo olarak yazılır (`docs/devir/2.5.5-DEVAM/isleyis-suzgeci.md`).
"""
open(p,'w',encoding='utf-8').write(s+'\n' if not s.endswith('\n') else s); print('yazıldı',T)
