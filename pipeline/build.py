#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
刀光诗影 · 数据管线

输入：chinese-poetry 开源诗词库（MIT，https://github.com/chinese-poetry/chinese-poetry）的本地克隆
输出：data/stats.js（各语料的兵器统计、诗人表、同句高频字）、data/hits/<兵器>.js（逐句命中表）、
      pipeline/samples/<兵器>.csv（供人工抽检的随机样本）

做法：
  1. 繁体转简体（OpenCC 的字表）＋ 自建异体字表（劒、劔、剱→剑；鎗→枪；楯→盾……）
  2. 每类兵器一张“用字/用词表”和一张“排除词表”（地名、工具义、借字等）
  3. 以“句”（到句号、问号、叹号、分号为止）为单位记录命中；以“篇”为单位统计占比
用法：python3 build.py --src /path/to/chinese-poetry --out ../data
"""
import argparse, collections, csv, glob, json, math, os, random, re, sys
import opencc

# ---------------------------------------------------------------- 兵器词表
# chars：单字命中；terms：整词命中（只有这些词才算）；excl：命中前先遮掉的词（不算这类兵器）
WEAPONS = [
    dict(k='jian', n='剑', full='剑', chars='剑', terms=[],
         excl=['剑南', '剑阁', '剑门', '剑外', '剑州', '剑浦', '剑关', '剑岭', '剑溪', '剑池', '剑川', '剑山'],
         note='排除剑南、剑阁、剑门、剑外等地名。'),
    dict(k='dao', n='刀', full='刀', chars='刀', terms=[],
         excl=['剪刀', '刀剪', '刀圭', '刀尺', '刀笔', '刀州', '刀头', '刀环', '并刀', '刀耕', '刀俎', '刀砧', '刀机', '鸾刀', '刀匕', '错刀',
               '三刀', '刀镊', '刀鱼', '刀豆', '泉刀', '钱刀', '刀布', '刀裁', '裁刀', '刀锥', '锥刀', '刀几', '庖刀', '牛刀', '铅刀', '刀砺',
               '金刀', '刀泉', '刀钱', '刀币', '操刀', '刀梦', '梦刀', '刀斗', '剃刀', '戒刀', '奏刀', '银刀', '交刀', '善刀', '厨刀', '鲙刀'],
         note='排除剪刀、刀圭（药）、刀尺（裁衣）、刀笔、钱刀（钱币）、刀头与刀环（“还”的隐语）、牛刀与庖刀（厨事）等。'),
    dict(k='gong', n='弓', full='弓', chars='弓', terms=[],
         excl=['弓鞋', '弓弯', '弓腰', '弓眉', '弓样', '弓靴', '弓履', '弓足', '弓月', '弓蛇', '一弓', '数弓', '半弓'],
         note='排除弓鞋、弓弯（舞姿）、弓眉等形容用法。'),
    dict(k='nu', n='弩', full='弩', chars='弩', terms=[], excl=[], note='没有排除项。'),
    dict(k='shi', n='箭矢', full='箭、矢、镞、镝', chars='箭矢镞镝', terms=[],
         excl=['矢口', '矢言', '矢志', '矢心', '矢誓', '矢死', '矢诗', '矢音', '矢歌', '矢谟', '矢辞', '矢德', '矢报', '矢陈', '遗矢', '矢溺',
               '漏箭', '更箭', '银箭', '刻箭', '晓箭', '宫箭', '莲箭', '箭漏', '箭刻', '箭竹', '箭笋', '箭筠', '箭茁', '金箭', '玉箭', '传箭', '蓬矢'],
         note='排除“矢”作“发誓、陈述”讲的用法，以及漏箭、更箭等计时的“箭”，箭竹、箭笋。'),
    dict(k='ji', n='戟', full='戟', chars='戟', terms=[], excl=['戟手', '戟指'], note='门戟、棨戟是仪仗，仍算作戟。'),
    dict(k='qiang', n='枪矛槊', full='枪、矛、槊', chars='枪矛槊', terms=[],
         excl=['欃枪', '搀枪', '枪榆', '旗枪', '枪旗'],
         note='排除欃枪（彗星）、旗枪（茶叶）、枪榆（《庄子》语）。'),
    dict(k='ge', n='戈', full='戈', chars='戈', terms=[], excl=['干戈', '戈壁'],
         note='“干戈”多是战争的代称，另行统计，不计入戈。'),
    dict(k='fu', n='斧钺', full='钺、斧钺、刀斧等', chars='钺', terms=['斧钺', '刀斧', '斧锧', '斧质', '持斧', '斧刃'], excl=[],
         note='“斧”在诗里多是伐木的工具，所以只收“钺”和斧钺、刀斧、斧锧、持斧这几个词。'),
    dict(k='jia', n='甲铠', full='铠、甲胄等', chars='铠鍪', terms=['铁甲', '金甲', '甲胄', '介胄', '甲兵', '甲士', '甲马', '兵甲', '解甲', '衣甲', '带甲', '被甲', '披甲', '擐甲',
                                                           '卷甲', '弃甲', '玄甲', '犀甲', '锁甲', '铁衣', '战甲', '甲光', '甲卒', '甲骑', '组甲', '衷甲', '甲盾', '甲楯', '坚甲', '甲仗'], excl=[],
         note='“甲”还有甲子、甲第、鳞甲等很多意思，所以只收铠、鍪和铁甲、金甲、甲胄、甲兵、解甲、铁衣等三十个词。'),
    dict(k='dun', n='盾', full='盾（楯）', chars='', terms=['磨盾', '甲盾', '兵盾', '盾鼻', '戈盾', '干盾', '陛盾', '持盾', '拥盾', '金盾', '铁盾', '刀盾', '弓盾', '矛盾'], excl=[],
         note='“楯”并入“盾”。“盾”还常是人名（赵盾）和栏杆（栏楯），所以只收磨盾、甲盾、盾鼻、持盾等十几个词。'),
    dict(k='gou', n='吴钩', full='吴钩', chars='', terms=['吴钩'], excl=[], note='只收“吴钩”一词。'),
    dict(k='bi', n='匕首', full='匕首', chars='', terms=['匕首'], excl=[], note='只收“匕首”一词（“匕”单用多指食器）。'),
]
# OpenCC 字表没有覆盖的异体字
VARIANT = {'劒': '剑', '劔': '剑', '剱': '剑', '劎': '剑', '鎗': '枪', '鑓': '枪', '楯': '盾', '矟': '槊', '鉾': '矛', '鏃': '镞', '鏑': '镝', '鎧': '铠', '㦸': '戟'}

CORPORA = [
    dict(k='shijing', n='诗经', era='西周至春秋', y='前 11 – 前 6 世纪'),
    dict(k='chuci', n='楚辞', era='战国至汉', y='前 4 – 前 1 世纪'),
    dict(k='tang', n='唐诗', era='唐', y='618 – 907'),
    dict(k='songshi', n='宋诗', era='宋', y='960 – 1279'),
    dict(k='songci', n='宋词', era='宋', y='960 – 1279'),
    dict(k='yuanqu', n='元曲', era='元', y='1271 – 1368'),
]
STOP = set('之不而以其有无为于是也与者人一上下中何此在来去时所自如得已相可亦未乃且若即将更又还但或因则及皆惟唯只就向从方于於兮矣哉乎焉耳曰云谁我吾尔君子')


# 斩句游戏的干扰句：含下列词、但整句没有任何兵器命中的句子。释义只收把握大的。
# 剑池、旗枪虽在排除表里，但抽查发现有实指兵器的句子（如“村栅立旗枪”），不拿来当干扰句。
DECOY = {
    '剑阁': '地名，蜀道上的关隘', '剑门': '地名，即剑门关', '剑南': '地名，唐代的剑南道', '剑外': '地名，指剑阁以南的蜀地',
    '刀州': '益州的别称，地名', '梦刀': '王濬梦见三刀又益一刀，后任益州刺史的典故',
    '刀圭': '量取药末的小匙，借指药', '剪刀': '剪刀，女红用具', '并刀': '并州出产的剪刀', '刀尺': '剪刀和尺子，指裁制衣服',
    '刀环': '刀柄上的环，“环”谐“还”，是盼归的隐语', '牛刀': '“割鸡焉用牛刀”，比喻大材小用', '刀笔': '书写文书的工具，借指文吏',
    '刀耕': '刀耕火种，指农事', '刀俎': '切肉的刀和砧板', '钱刀': '钱币',
    '矢志': '“矢”是发誓', '矢心': '“矢”是发誓', '矢口': '“矢口”是开口、随口说',
    '漏箭': '漏壶里标示时刻的箭，是计时器', '更箭': '漏壶里报更的箭，是计时器', '晓箭': '漏壶里报晓的箭，是计时器',
    '箭竹': '一种竹子', '箭笋': '箭竹的笋',
    '弓鞋': '旧时女子穿的弓形小鞋', '弓弯': '舞蹈里向后弯腰的姿势',
    '欃枪': '彗星的名字，古人视为兵灾之兆', '搀枪': '即欃枪，彗星',
    '戟手': '伸手指人，形容发怒', '戟指': '伸手指人，形容发怒',
}
GAME_ALL = re.compile('[剑刀弓弩箭矢镞镝戟枪矛槊戈钺铠鍪]')


def load(src):
    def rd(p):
        try: return json.load(open(p, encoding='utf-8'))
        except Exception: return []
    out = {c['k']: [] for c in CORPORA}
    for p in rd(os.path.join(src, '诗经/shijing.json')):
        out['shijing'].append(('', p.get('chapter', '') + '·' + p.get('section', '') + '·' + p.get('title', ''), p.get('content') or []))
    for p in rd(os.path.join(src, '楚辞/chuci.json')):
        out['chuci'].append((p.get('author', ''), p.get('section', '') + ('·' + p['title'] if p.get('title') and p.get('title') != p.get('section') else ''), p.get('content') or []))
    def num(f): return int(re.findall(r'(\d+)\.json$', f)[0])
    for key, pat in (('tang', '全唐诗/poet.tang.*.json'), ('songshi', '全唐诗/poet.song.*.json')):
        for f in sorted(glob.glob(os.path.join(src, pat)), key=num):
            for p in rd(f): out[key].append((p.get('author', ''), p.get('title', ''), p.get('paragraphs') or []))
    for f in sorted(glob.glob(os.path.join(src, '宋词/ci.song.*.json'))):
        if re.search(r'ci\.song\.\d+\.json$', f):
            for p in rd(f): out['songci'].append((p.get('author', ''), p.get('rhythmic', ''), p.get('paragraphs') or []))
    for p in rd(os.path.join(src, '元曲/yuanqu.json')):
        out['yuanqu'].append((p.get('author', ''), p.get('title', ''), p.get('paragraphs') or []))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--src', required=True); ap.add_argument('--out', required=True)
    a = ap.parse_args()
    random.seed(20261217)
    raw = load(a.src)
    # ---- 字级繁简表：把语料里出现过的每个字各转一次
    chars = set()
    for L in raw.values():
        for au, ti, ps in L:
            chars.update(au); chars.update(ti)
            for s in ps: chars.update(s)
    cc = opencc.OpenCC('t2s')
    table = {}
    for ch in chars:
        t = VARIANT.get(ch) or cc.convert(ch)
        if t != ch and len(t) == 1: table[ord(ch)] = t
    variants_seen = collections.Counter()
    for L in raw.values():
        for au, ti, ps in L:
            for s in ps:
                for ch in s:
                    if ch in VARIANT or (ord(ch) in table and table[ord(ch)] in '剑枪盾槊矛镞镝铠戟钺'): variants_seen[ch] += 1
    norm = lambda s: s.translate(table)

    # ---- 匹配器
    for w in WEAPONS:
        w['re_excl'] = re.compile('|'.join(map(re.escape, sorted(w['excl'], key=len, reverse=True)))) if w['excl'] else None
        alts = sorted(w['terms'], key=len, reverse=True) + list(w['chars'])
        w['re'] = re.compile('|'.join(map(re.escape, alts)))
    SENT = re.compile(r'[^。！？；!?;]+[。！？；!?;]?')

    stats = {w['k']: {c['k']: dict(poems=0, sents=0) for c in CORPORA} for w in WEAPONS}
    gange = {c['k']: 0 for c in CORPORA}
    excl_hits = {w['k']: collections.Counter() for w in WEAPONS}
    hits = {w['k']: [] for w in WEAPONS}                 # [corp idx, author, title, sentence, [[start,len],…]]
    poets = collections.defaultdict(lambda: dict(total=0, w=collections.Counter()))
    totals = {}
    charfreq = {c['k']: collections.Counter() for c in CORPORA}     # 以句为单位的字频（每句每字计一次），作同句高频字的基线
    nsent = collections.Counter()
    colloc = {w['k']: {c['k']: collections.Counter() for c in CORPORA} for w in WEAPONS}
    colloc_poet = collections.defaultdict(collections.Counter)      # (兵器, 语料, 诗人) → 字频
    wsent_poet = collections.Counter()
    anyw = {c['k']: 0 for c in CORPORA}
    def weapon_in(x):
        for w in WEAPONS:
            m = w['re_excl'].sub(lambda mm: '\u3000' * len(mm.group(0)), x) if w['re_excl'] else x
            if w['re'].search(m): return True
        return False
    re_decoy = re.compile('|'.join(map(re.escape, sorted(DECOY, key=len, reverse=True))))
    decoys = collections.defaultdict(list)
    for ci, c in enumerate(CORPORA):
        L = raw[c['k']]; totals[c['k']] = len(L)
        for au, ti, ps in L:
            au = norm(au).strip(); ti = norm(ti).strip()
            text = norm(''.join(ps))
            sents = [m.group(0).strip() for m in SENT.finditer(text) if m.group(0).strip()]
            pk = (c['k'], au)
            if au: poets[pk]['total'] += 1
            if '干戈' in text: gange[c['k']] += 1
            for s in sents:
                nsent[c['k']] += 1
                dm = re_decoy.findall(s)
                if len(dm) == 1 and ci >= 2 and len(GAME_ALL.findall(s)) == 1:
                    body = re.sub(r'[，。；：、？！]', '', s); segs = [x for x in re.split(r'[，；：、]', re.sub(r'[。？！]', '', s)) if x]
                    if 5 <= len(body) <= 14 and all(len(x) <= 7 for x in segs) and not weapon_in(s):
                        decoys[dm[0]].append([ci, au, ti[:40], s])
                for ch in set(s):
                    if '\u4e00' <= ch <= '\u9fff': charfreq[c['k']][ch] += 1
            hit_any = False
            for w in WEAPONS:
                found = False
                for s in sents:
                    masked = s
                    if w['re_excl']:
                        def rep(m, k=w['k']): excl_hits[k][m.group(0)] += 1; return '\u3000' * len(m.group(0))
                        masked = w['re_excl'].sub(rep, s)
                    ms = [(m.start(), len(m.group(0))) for m in w['re'].finditer(masked)]
                    if not ms: continue
                    found = True
                    stats[w['k']][c['k']]['sents'] += 1
                    hits[w['k']].append([ci, au, ti, s, ms])
                    own = set(''.join(s[st:st + ln] for st, ln in ms))
                    for ch in set(s):
                        if '\u4e00' <= ch <= '\u9fff' and ch not in own:
                            colloc[w['k']][c['k']][ch] += 1
                            if au: colloc_poet[(w['k'], c['k'], au)][ch] += 1
                    if au: wsent_poet[(w['k'], c['k'], au)] += 1
                if found:
                    hit_any = True
                    stats[w['k']][c['k']]['poems'] += 1
                    if au: poets[pk]['w'][w['k']] += 1
            if hit_any: anyw[c['k']] += 1
        print(c['n'], len(L), {w['n']: stats[w['k']][c['k']]['poems'] for w in WEAPONS}, '干戈', gange[c['k']], file=sys.stderr)

    # ---- 同句高频字：与基线比的“提升度”（该字在含兵器句中的占比 ÷ 在全部句子中的占比），要求至少出现 8 次
    def top_colloc(cnt, n_w, base, n_all, k=14, minc=8):
        res = []
        for ch, v in cnt.items():
            if v < minc or ch in STOP: continue
            lift = (v / n_w) / (base[ch] / n_all)
            res.append((lift * math.log(v + 1), ch, v, round(lift, 1)))
        res.sort(reverse=True)
        return [[ch, v, lf] for _, ch, v, lf in res[:k]]
    col_out = {}
    for w in WEAPONS:
        col_out[w['k']] = {}
        for c in CORPORA:
            n_w = stats[w['k']][c['k']]['sents']
            if n_w >= 60: col_out[w['k']][c['k']] = top_colloc(colloc[w['k']][c['k']], n_w, charfreq[c['k']], nsent[c['k']])
    col_poet = {}
    for (wk, ck, au), cnt in colloc_poet.items():
        n_w = wsent_poet[(wk, ck, au)]
        if wk == 'jian' and n_w >= 25:
            col_poet.setdefault(ck, {})[au] = dict(n=n_w, top=top_colloc(cnt, n_w, charfreq[ck], nsent[ck], k=12, minc=3))

    # ---- 诗人表：存世 30 篇以上的作者
    wk = [w['k'] for w in WEAPONS]
    prow = []
    for (ck, au), d in poets.items():
        if d['total'] >= 30:
            prow.append([au, ck, d['total']] + [d['w'].get(k, 0) for k in wk])
    prow.sort(key=lambda r: -r[2])

    os.makedirs(os.path.join(a.out, 'hits'), exist_ok=True)
    meta = dict(
        corpora=[dict(c, poems=totals[c['k']], sents=nsent[c['k']], anyw=anyw[c['k']], gange=gange[c['k']]) for c in CORPORA],
        weapons=[dict(k=w['k'], n=w['n'], full=w['full'], chars=w['chars'], terms=w['terms'], excl=w['excl'], note=w['note'],
                      excl_n=sum(excl_hits[w['k']].values()), excl_top=excl_hits[w['k']].most_common(8),
                      by={c['k']: stats[w['k']][c['k']] for c in CORPORA}) for w in WEAPONS],
        colloc=col_out, colloc_poet=col_poet,
        variants=sorted(variants_seen.items(), key=lambda kv: -kv[1]),
        poets=prow, wk=wk,
    )
    with open(os.path.join(a.out, 'stats.js'), 'w', encoding='utf-8') as f:
        f.write('window.DGSY=' + json.dumps(meta, ensure_ascii=False, separators=(',', ':')) + ';\n')
    for w in WEAPONS:
        H = hits[w['k']]
        authors = sorted({h[1] for h in H}); ai = {x: i for i, x in enumerate(authors)}
        rows = [[h[0], ai[h[1]], h[2][:40], h[3], h[4]] for h in H]
        with open(os.path.join(a.out, 'hits', w['k'] + '.js'), 'w', encoding='utf-8') as f:
            f.write('window.DGSY_HITS(' + json.dumps(w['k']) + ',' + json.dumps(dict(a=authors, r=rows), ensure_ascii=False, separators=(',', ':')) + ');\n')
        sd = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'samples'); os.makedirs(sd, exist_ok=True)
        with open(os.path.join(sd, w['k'] + '.csv'), 'w', encoding='utf-8-sig', newline='') as f:
            cw = csv.writer(f); cw.writerow(['语料', '作者', '题目', '句子', '是否确为兵器（是/否/存疑）', '备注'])
            for h in random.sample(H, min(100, len(H))): cw.writerow([CORPORA[h[0]]['n'], h[1], h[2], h[3], '', ''])
        print(w['n'], '命中句', len(H), '排除', sum(excl_hits[w['k']].values()), excl_hits[w['k']].most_common(5), file=sys.stderr)
    rnd = random.Random(7)
    dz = {t: rnd.sample(L, min(40, len(L))) for t, L in decoys.items()}
    authors = sorted({r[1] for L in dz.values() for r in L}); ai = {x: i for i, x in enumerate(authors)}
    with open(os.path.join(a.out, 'zhan.js'), 'w', encoding='utf-8') as f:
        f.write('window.DGSY_ZHAN=' + json.dumps(dict(g=DECOY, a=authors, d={t: [[r[0], ai[r[1]], r[2], r[3]] for r in L] for t, L in dz.items()},
                                                      n={t: len(L) for t, L in decoys.items()}), ensure_ascii=False, separators=(',', ':')) + ';\n')
    print('干扰句', {t: len(L) for t, L in sorted(decoys.items(), key=lambda kv: -len(kv[1]))}, file=sys.stderr)
    print('异体/繁体写法', meta['variants'][:12], file=sys.stderr)
    print('诗人', len(prow), file=sys.stderr)


if __name__ == '__main__':
    main()
