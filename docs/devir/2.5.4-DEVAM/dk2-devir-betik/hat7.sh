B="bash /root/destek-ortam/dk2-devir/betik/kos.sh"
Y=kapali,ayni,yeniYil,geriTarih,cozulen,kismi,mahsup,bagli,iade,vade,dagit,yas

$B oz3-son3eski --kod son3 --gecis eski --devir 2 --tohum 1 --ozel 1 --yalniz $Y
$B oz3-son3yeni --kod son3 --gecis yeni --devir 2 --tohum 1 --ozel 1 --yalniz $Y --yenile 1
