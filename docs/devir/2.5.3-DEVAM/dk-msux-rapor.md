# DAR KONTROL dk-msux — RAPOR (TASLAK)
SÜREN KOŞU: s7-ekran (arşiv görüntüsü şeridi) + eski kod karşılaştırması
- BULGU 1 (ORTA, yorum (2)+(4)+(5), KARARA AYKIRI): dondurma (> 5 sn) sürerken Yönetim › Yıl Sonu Devri'ndeki Bitir → durma; oturum yeniden açılınca dondurma HİÇ sürmez; kartın adımı "dondurmanın bitmesini bekleyin" uygulanınca aynı durma sonsuza dek; Nereye çalışma yılının kilidine götürür. s4-kimlik-dondurma.txt, s7-ekran.txt, ekran/07–10.
- s1-zengin (iki TZ): dört kilit biçimi → yeni yıl kâhinle 0 fark. s3-kdv: 0 fark. s5: seçenek devirli = devirsiz (eski kodda 18 satır farklı). s6: 001 arka arkaya yenileme tamam.
- SONRAKİ SÜRÜME: oturumda 30.12 POS tahsilatı valörü Ocak'ta ise bankaya aktarılıyor → 'K sonrası' (kilitten bağımsız; s2).
