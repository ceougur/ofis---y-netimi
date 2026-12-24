import os
K='/home/user/ofis---y-netimi/docs/devir/'; T=os.environ['T']
p='2.5.5-IS-LISTESI.md'; t=open(K+p,encoding='utf-8').read().rstrip('\n')
def bir(a,b):
    global t
    assert t.count(a)==1,(t.count(a),a[:80]); t=t.replace(a,b)
bir('Tam `npm test` (`t255-birlesim-5`): dörtte üçü bitti, 6.595 / 6.598; üç kırmızı bilerek değişen davranışın eski beklentisiydi, düzeltildi; son parça sürüyor.',
    'Tam `npm test` (`t255-birlesim-5`, 38926025f, İstanbul saati) BİTTİ 16:05: 9.124 / 9.127; üç kırmızı bilerek değişen davranışın eski beklentisiydi, düzeltildi ve tek başına yeşil.')
bir("tam testin son parçası → `para-2` (H1–H36) ve `para-3` (L1–L26) birlikte · S-255-32'nin yanıtı |",
    "`para-2` (H1–H36) ve `para-3` (L1–L26) YAZILIYOR ("+T+"; bitince üç bağımsız göz kendiliğinden başlar) · S-255-32'nin yanıtı |")
bir('| kb-1, mb-1 | cari ve muhasebe kâhini bakımı (kodu görmez) | iki ajan da BİTTİ (2b390193d, ff0b53021) |',
    '| kb-1, mb-1, kb-2, mb-2 | cari ve muhasebe kâhini bakımı (kodu görmez) | ilk bakım BİTTİ (2b390193d, ff0b53021) · ikinci ve SON bakım ÇALIŞIYOR (16:01) |')
t+=f"""
- BM-255-PARA-2-3 ({T} UTC 24.12.2026): `para-2` ve `para-3` birlikte başladı (taban `t255-birlesim-6`; görev metni ve iş emri 77cb6946b; etiketteki iş emri ESKİ, ajana güncel commit söylendi). DÖNGÜ FRENİ (1)'in şartı: tam test 9.124 / 9.127, üç kırmızının nedeni okundu ve düzeltildi. DÜZEN: her paket biter bitmez kodu yazmamış göz(ler) kendiliğinden başlar (`dk-para2` · `dk-para3-hesap`, `dk-para3-ekran`; metinleri kararları ve elle hesaplanmış hücreleri AYNEN taşır, yazanın raporunu ve tasarımını taşımaz). Ana oturumun kendi kabulü ve birleştirmesi değişmez; gözler birleşimden ÖNCE bakar, bulgular tek turda kapanır.
  ÇELİŞKİ DENETİMİ: DÖNGÜ FRENİ (kullanıcı 21.12.2026), BULGU DÜZELTMELERİ ANA OTURUMDA (S-255-10), prensip belgesi §9 okundu; aykırı yok.
"""
open(K+p,'w',encoding='utf-8').write(t+'\n'); print('yazıldı',T)
