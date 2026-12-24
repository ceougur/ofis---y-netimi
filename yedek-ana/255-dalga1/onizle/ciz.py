# Bağımsız çizici (kâhin): python lxml = libxslt. Kullanım: python3 -I ciz.py <xml> <xslt> → HTML (stdout)
import sys
from lxml import etree
xml, xslt = (open(p, 'rb').read() for p in sys.argv[1:3])
donustur = etree.XSLT(etree.fromstring(xslt), access_control=etree.XSLTAccessControl.DENY_ALL)
sys.stdout.buffer.write(bytes(donustur(etree.fromstring(xml))))
