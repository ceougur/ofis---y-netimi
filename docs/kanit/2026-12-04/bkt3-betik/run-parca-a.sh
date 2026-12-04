#!/bin/bash
# Parça A: BKT-3 yeni testi + beklentisi değişen iki komşu (yeni + taban) + grup raporu + devir (S-UZ-1) komşuları.
S=/tmp/claude-0/-home-user/de5e1cbf-7e68-5683-b7bb-f27655eaed4f/scratchpad/bkt3
ESKI_DE="test/bkt3-cari-listesi-tahsilat-acilis-252.test.mjs test/bkt2-grup-tahsilat-acilis-252.test.mjs test/mi2-grup-ozeti-251.test.mjs" \
  bash "$S/run-komsu.sh" a test/bkt3-cari-listesi-tahsilat-acilis-252.test.mjs test/bkt2-grup-tahsilat-acilis-252.test.mjs test/mi2-grup-ozeti-251.test.mjs \
  test/mi2d-grup-raporu-252.test.mjs test/devir-d4a1-uzman.test.mjs test/devir-d4a1-modul.test.mjs
