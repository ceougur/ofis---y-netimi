# 2.5.8 eksik taraması: 255 açık satırın her birine yer (ana oturum, 31.12.2026)
import json
S={}
def koy(ad,ids):
    for i in ids.split(): assert i not in S,(i,S[i],ad); S[i]=ad
g=json.load(open('gruplar.json'))
for i,s in g.items(): S[i]=s
koy('K1','T1-12 T1-21 T1-28 T1-30 T1-31 T1-35 T2-28 T3-13 T2-36 T3-11 T3-12 T2-37 T3-14 T2-47 T3-29 T2-52 T3-41 T2-55 T3-47 T2-66 T3-44 T3-40 T3-43 T3-46 T3-61 T3-62 T3-63 T4-23 T4-30')
koy('K2','T1-16 T1-18 T1-20 T3-56 T4-21 T1-22 T1-23 T1-24 T1-25 T1-26 T1-27 T1-29 T1-32 T1-33 T1-34 T1-36 T1-37 T1-38 T1-52 T1-56 T1-59 T1-62 T1-63 T1-66 T2-29 T3-17 T2-38 T3-15 T2-39 T3-16 T2-40 T3-19 T2-41 T3-22 T2-42 T3-23 T2-43 T3-25 T2-44 T3-26 T2-45 T3-27 T2-48 T3-30 T2-49 T3-35 T4-27 T2-50 T3-36 T2-56 T3-48 T2-57 T2-61 T2-62 T2-65 T2-76 T2-77 T2-78 T2-80 T3-38 T3-50 T4-31 T3-51 T3-64 T3-65 T3-66 T4-22 T4-24 T4-25 T4-26 T4-28 T4-29 T4-35')
koy('OPERATOR','T1-39 T1-40 T1-41')
koy('IC','T1-42 T1-43 T1-44 T1-45 T1-46 T1-47 T1-48 T1-49 T1-50 T1-51 T1-53 T1-64 T1-65 T2-68 T2-69 T2-70 T3-20 T2-83 T3-54 T4-16 T3-67 T3-68 T3-69 T3-70 T4-17 T4-18 T4-19 T4-32 T4-33')
koy('UC','T1-15 T1-17 T1-54 T2-26 T2-58 T4-9 T4-10')
koy('S08','T2-46 T3-28 T2-79')
koy('S50','T2-67 T4-15')
koy('S56','T2-72')
r=json.load(open('../tarama/sonuc.json',encoding='utf8')); hepsi=[a['id'] for x in r for a in x['denetim']['acik']]
eksik=[i for i in hepsi if i not in S]; print('açık satır',len(hepsi),'yersiz',eksik)
json.dump(S,open('sinif.json','w'))
from collections import Counter; print(Counter(S[i] for i in hepsi))
