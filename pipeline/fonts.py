#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""取“马善政毛笔楷书”（Ma Shan Zheng，SIL OFL 1.1）的子集：只含本站大字用到的字。
用法：python3 fonts.py ../data/stats.js ../assets/fonts/mashanzheng-subset.woff2"""
import json, re, sys, urllib.parse, urllib.request
stats, out = sys.argv[1], sys.argv[2]
s = open(stats, encoding='utf-8').read(); d = json.loads(s[s.index('=') + 1:s.rindex(';')])
chars = set('刀光诗影一二三四五人令抽句带走，问填斩武演')
for w in d['weapons']: chars.update(w['n'])
for wk in d['colloc'].values():
    for lst in wk.values(): chars.update(z[0] for z in lst)
for ck in d['colloc_poet'].values():
    for v in ck.values(): chars.update(z[0] for z in v['top'])
text = ''.join(sorted(chars))
ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'
css = urllib.request.urlopen(urllib.request.Request('https://fonts.googleapis.com/css2?family=Ma+Shan+Zheng&text=' + urllib.parse.quote(text), headers={'User-Agent': ua})).read().decode()
url = re.search(r'src: url\(([^)]+)\)', css).group(1)
data = urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': ua})).read()
open(out, 'wb').write(data)
print(len(chars), '字', len(data), '字节', data[:4])
