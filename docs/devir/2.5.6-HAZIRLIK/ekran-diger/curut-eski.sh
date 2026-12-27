B=/root/destek-ortam/yer-ekran-diger-curut; cd $B; export TMPDIR=$B/tmp HUKUK_LICENSE_URL=http://127.0.0.1:9
AGAC=/home/user/ofis---y-netimi SON=1 node veri/adim2.mjs v2.5.4 veri/a20.json > cikti/v254-a20.txt 2>&1; echo cikis $? >> cikti/v254-a20.txt
