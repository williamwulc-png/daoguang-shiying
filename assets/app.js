/* 刀光诗影 · 前端（无依赖，可直接双击 index.html 打开） */
(function () {
  'use strict';
  document.documentElement.classList.add('js');
  var D = window.DGSY, ART = window.DGSY_ART, app = document.getElementById('app'), tip = document.getElementById('tip');
  var C = D.corpora, W = D.weapons, CK = {}, WK = {};
  C.forEach(function (c, i) { c.i = i; CK[c.k] = c; });
  W.forEach(function (w) { WK[w.k] = w; });
  var TOTAL = C.reduce(function (s, c) { return s + c.poems; }, 0);

  // ---------- 小工具 ----------
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function rate(w, ck) { return 1000 * w.by[ck].poems / CK[ck].poems; }
  function r1(x) { return x >= 10 ? x.toFixed(1) : x >= 1 ? x.toFixed(1) : x.toFixed(2); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function sample(a, n) { var b = a.slice(), o = []; while (b.length && o.length < n) o.push(b.splice(Math.floor(Math.random() * b.length), 1)[0]); return o; }
  document.addEventListener('mousemove', function (e) {
    var t = e.target.closest && e.target.closest('[data-tip]');
    if (!t) { tip.hidden = true; return; }
    tip.textContent = t.getAttribute('data-tip'); tip.hidden = false;
    var x = Math.min(e.clientX + 14, window.innerWidth - tip.offsetWidth - 8);
    tip.style.left = x + 'px'; tip.style.top = (e.clientY + 16) + 'px';
  });
  // 入场：进入视口时加 .in
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }) : null;
  function reveal(root) { (root || app).querySelectorAll('.rv').forEach(function (el) { if (io) io.observe(el); else el.classList.add('in'); }); }

  // ---------- 逐句命中表（按兵器懒加载）----------
  var HITS = {}, waiting = {};
  window.DGSY_HITS = function (k, d) { HITS[k] = d; (waiting[k] || []).forEach(function (f) { f(d); }); delete waiting[k]; };
  function loadHits(k) {
    return new Promise(function (res, rej) {
      if (HITS[k]) return res(HITS[k]);
      if (waiting[k]) { waiting[k].push(res); return; }
      waiting[k] = [res];
      var s = document.createElement('script'); s.src = 'data/hits/' + k + '.js';
      s.onerror = function () { delete waiting[k]; rej(new Error('load')); };
      document.head.appendChild(s);
    });
  }
  // 句子 → 带圈点的 HTML；br=true 时在逗号后换列（竖排用）
  function mark(sent, ms, br) {
    var on = {}, o = '';
    ms.forEach(function (m) { for (var i = 0; i < m[1]; i++) on[m[0] + i] = 1; });
    for (var i = 0; i < sent.length; i++) {
      var ch = esc(sent[i]);
      o += on[i] ? '<span class="hit">' + ch + '</span>' : ch;
      if (br && '，；：、'.indexOf(sent[i]) >= 0 && i < sent.length - 1) o += '<br>';
    }
    return o;
  }
  function verseHTML(k, r) {
    var d = HITS[k], au = d.a[r[1]], c = C[r[0]];
    return '<p class="verse">' + mark(r[3], r[4], true) + '<small>' + esc(c.n) + (au ? ' · <a href="#/ren/' + encodeURIComponent(au) + '">' + esc(au) + '</a>' : '') + (r[2] ? '《' + esc(r[2].slice(0, 14)) + '》' : '') + '</small></p>';
  }
  function versesInto(el, k, filter, n) {
    loadHits(k).then(function (d) {
      var rows = d.r.filter(function (r) { return r[3].length <= 34 && (!filter || filter(r, d)); });
      el.innerHTML = rows.length ? sample(rows, n || 9).map(function (r) { return verseHTML(k, r); }).join('') : '<p class="kv">没有符合条件的句子。</p>';
    }).catch(function () { el.innerHTML = '<p class="kv">诗句没有加载出来，请刷新再试。</p>'; });
  }

  // ---------- 图：以剑身的长短表示数量 ----------
  // items: [{label, sub, v, text, tip, href}]
  function blades(items, opt) {
    opt = opt || {}; var LW = opt.lw || 96, Wd = opt.w || 500, rowH = opt.rowH || 34, max = opt.max || Math.max.apply(null, items.map(function (i) { return i.hollow ? 0 : i.v; })) || 1;
    var PW = Wd - LW - 120, s = '<svg viewBox="0 0 ' + Wd + ' ' + (items.length * rowH + 6) + '" role="img" aria-label="' + esc(opt.aria || '数量对比图') + '">';
    items.forEach(function (it, i) {
      var y = i * rowH + rowH / 2 + 3, x0 = LW + 16, len = it.hollow ? (it.v ? 46 : 3) : Math.max(3, it.v / max * PW), col = it.color || 'var(--mo)';
      s += '<g' + (it.tip ? ' data-tip="' + esc(it.tip) + '"' : '') + '>';
      s += '<text x="' + (LW - 4) + '" y="' + (y + (opt.brush === false ? 5 : 8)) + '" text-anchor="end" style="font-family:' + (opt.brush === false ? 'var(--f-song)' : 'var(--f-brush)') + ';font-size:' + (opt.brush === false ? 15 : 24) + 'px">' + esc(it.label) + '</text>';
      s += '<path d="M' + (LW + 4) + ' ' + y + 'h8M' + (LW + 13) + ' ' + (y - 7) + 'v14" stroke="' + col + '" stroke-width="1.6" fill="none"/>';
      var tipL = Math.min(16, len * 0.6);
      s += '<path class="grow" style="transform-box:fill-box;transition-delay:' + (i * 0.05) + 's" ' + (it.hollow ? 'fill="none" stroke="' + col + '" stroke-width="1.1" stroke-dasharray="3 2.5"' : 'fill="' + col + '"') + ' d="M' + x0 + ' ' + (y - 4) + 'L' + (x0 + len - tipL) + ' ' + (y - 3.2) + 'L' + (x0 + len) + ' ' + y + 'L' + (x0 + len - tipL) + ' ' + (y + 3.2) + 'L' + x0 + ' ' + (y + 4) + 'Z"/>';
      s += '<text class="num" x="' + (x0 + len + 8) + '" y="' + (y + 5) + '" style="font-size:13px;fill:var(--mo2)">' + esc(it.text) + '</text>';
      if (it.mark != null) { var mx = x0 + it.mark / max * PW; s += '<path d="M' + mx + ' ' + (y - 9) + 'v18" stroke="var(--zhu)" stroke-width="1.2"/>'; }
      s += '</g>';
    });
    return s + '</svg>';
  }
  // 图：墨点矩阵（十三种兵器 × 六部语料，每千篇里有几篇写到它）
  function dotMatrix() {
    var LW = 104, cw = 112, rh = 46, top = 46, Wd = LW + cw * C.length + 8, H = top + rh * W.length + 6, RM = 21, cap = 95;
    var s = '<svg viewBox="0 0 ' + Wd + ' ' + H + '" role="img" aria-label="各语料中每千篇写到各种兵器的篇数">';
    C.forEach(function (c, j) {
      var x = LW + cw * j + cw / 2;
      s += '<text x="' + x + '" y="18" text-anchor="middle" style="font-size:15px;font-weight:700">' + c.n + '</text>';
      s += '<text class="num" x="' + x + '" y="35" text-anchor="middle" style="font-size:11px;fill:var(--mo3)">' + fmt(c.poems) + ' 篇</text>';
    });
    W.forEach(function (w, i) {
      var y = top + rh * i + rh / 2;
      s += '<path d="M0 ' + (y - rh / 2) + 'H' + Wd + '" stroke="var(--xian)"/>';
      s += '<a href="#/pu/' + w.k + '"><text x="' + (LW - 12) + '" y="' + (y + 9) + '" text-anchor="end" style="font-family:var(--f-brush);font-size:26px">' + w.n + '</text></a>';
      C.forEach(function (c, j) {
        var v = rate(w, c.k), n = w.by[c.k].poems, x = LW + cw * j + cw / 2 - 16, small = c.poems < 1000;
        var r = n ? Math.max(1.6, Math.sqrt(Math.min(v, cap) / cap) * RM) : 0;
        s += '<g data-tip="' + c.n + '·' + w.n + '：' + fmt(n) + ' 篇，每千篇 ' + r1(v) + ' 篇' + (small ? '（这部书篇数很少，比例只能粗看）' : '') + '">';
        s += '<rect x="' + (LW + cw * j) + '" y="' + (y - rh / 2) + '" width="' + cw + '" height="' + rh + '" fill="transparent"/>';
        if (n) s += small ? '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="none" stroke="var(--mo)" stroke-width="1.1" stroke-dasharray="3 2.5"/>'
          : '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="var(--mo)" filter="url(#f-mo)"/>';
        else s += '<path d="M' + (x - 4) + ' ' + y + 'h8" stroke="var(--mo3)"/>';
        s += '<text class="num" x="' + (x + RM + 5) + '" y="' + (y + 4) + '" style="font-size:13px;fill:var(--mo2)">' + (n ? r1(v) : '') + '</text></g>';
      });
    });
    return s + '</svg>';
  }
  function split(a, b, la, lb, title) {
    var pa = 100 * a / (a + b), small = 100 - pa < 14;
    return '<div class="rv" style="margin:0 0 18px"><div style="font-size:14px;margin-bottom:5px">' + title + '</div>' +
      '<div style="display:flex;height:30px;font-size:13px;line-height:30px;color:var(--zhi)" class="num">' +
      '<div class="grow" style="width:' + pa + '%;background:var(--mo);padding-left:10px;white-space:nowrap;overflow:hidden">' + la + ' ' + fmt(a) + '</div>' +
      '<div class="grow" style="width:' + (100 - pa) + '%;background:var(--tong);padding-left:8px;white-space:nowrap;overflow:hidden;transition-delay:.25s">' + (small ? '' : lb + ' ' + fmt(b)) + '</div></div>' +
      '<div style="font-size:13px;color:var(--mo3)" class="num">' + la + ' ' + fmt(a) + '，' + lb + ' ' + fmt(b) + '。' + la.charAt(0) + ' : ' + lb.charAt(0) + ' = ' + (a / b).toFixed(1) + ' : 1</div></div>';
  }
  function poetsOf(ck) { return D.poets.filter(function (p) { return p[1] === ck; }); }
  function wi(k) { return 3 + D.wk.indexOf(k); }
  function ziRow(who, sub, list, key) {
    var mx = Math.max.apply(null, list.map(function (z) { return Math.log(z[2] + 1); }));
    return '<div class="zi-row rv" data-key="' + key + '"><div class="zi-who">' + who + '<small>' + sub + '</small></div><div class="zi-list">' +
      list.map(function (z) { var fs = 22 + 30 * Math.log(z[2] + 1) / mx; return '<button class="zi" style="font-size:' + fs.toFixed(0) + 'px" data-zi="' + z[0] + '" data-tip="与剑同句 ' + z[1] + ' 次，是平常出现率的 ' + z[2] + ' 倍">' + z[0] + '</button>'; }).join('') +
      '</div><p class="zi-eg">' + (key === 'all' ? '点一个字，看它和剑同在的句子。' : '') + '</p></div>';
  }

  // ---------- 长卷 ----------
  var HERO = [
    ['十年磨一剑，霜刃未曾试。', [[4, 1]], '贾岛《剑客》'],
    ['停杯投筯不能食，拔剑四顾心茫然。', [[9, 1]], '李白《行路难》'],
    ['醉里挑灯看剑，梦回吹角连营。', [[5, 1]], '辛弃疾《破阵子》'],
    ['男儿何不带吴钩，收取关山五十州。', [[5, 2]], '李贺《南园》'],
    ['会挽雕弓如满月，西北望，射天狼。', [[3, 1]], '苏轼《江城子》']
  ];
  function zhang(n, small, title) { return '<header class="zhang-h rv"><div class="zhang-n"><small>' + small + '</small>' + n + '</div><h2>' + title + '</h2></header>'; }
  function viewJuan() {
    var T = 'tang', jian = WK.jian, nu = WK.nu, gong = WK.gong, dao = WK.dao, qiang = WK.qiang, shi = WK.shi;
    var h = pick(HERO);
    var tangItems = W.slice().sort(function (a, b) { return b.by[T].poems - a.by[T].poems; }).map(function (w) {
      return { label: w.n, v: w.by[T].poems, text: fmt(w.by[T].poems) + ' 篇', tip: '唐诗里写到' + w.full + '的有 ' + fmt(w.by[T].poems) + ' 篇，每千篇 ' + r1(rate(w, T)) + ' 篇', color: w.k === 'nu' ? 'var(--tong)' : null };
    });
    var share = poetsOf(T).filter(function (p) { return p[2] >= 100; }).sort(function (a, b) { return b[wi('jian')] / b[2] - a[wi('jian')] / a[2]; }).slice(0, 10);
    var cp = D.colloc_poet[T] || {};
    var s = '';
    // 卷首
    s += '<section class="ta hero"><div class="wrap hero-grid">' +
      '<h1 class="hero-title ke">刀光诗影</h1>' +
      '<div class="hero-mid"><p class="hero-sub">在 ' + fmt(TOTAL) + ' 首诗、词、曲里，数十三种兵器</p>' + ART.sword() +
      '<p class="hero-lede">唐诗里，写到剑的有 <b class="num">' + fmt(jian.by[T].poems) + '</b> 篇，写到弩的只有 <b class="num">' + nu.by[T].poems + '</b> 篇。可在同时代的兵书里，弩手和弓手几乎一样多。诗人笔下的兵器，和战阵里的兵器，不是同一批。</p>' +
      '<div class="hero-go"><a href="#y1">从头读起</a><a href="#/pu">翻兵器谱</a><a href="#/ling">来一局飞花令</a></div></div>' +
      '<p class="hero-verse">' + mark(h[0], h[1], true) + '<small>' + h[2] + '</small></p>' +
      '</div></section><div class="wrap">';
    // 一
    s += '<section class="zhang" id="y1">' + zhang('一', '卷之一', '最早的诗里没有剑') +
      '<div class="cols"><div class="prose rv"><p>《诗经》三百零五篇，没有一个“剑”字。写到弓的有 <span class="n">' + gong.by.shijing.poems + '</span> 篇，写到箭矢的有 <span class="n">' + shi.by.shijing.poems + '</span> 篇。那时的弓箭不只用来打仗，也用来田猎、宴射和行礼。</p>' +
      '<p>剑是到《楚辞》才进入诗歌的：六十五篇里有 <span class="n">' + jian.by.chuci.poems + '</span> 篇写到它，佩在身上，是贵族和神灵的饰物。</p>' +
      '<p>下面这张图把十三种兵器在六部诗歌总集里的分量摆在一起。墨点越大，表示每一千篇里写到它的篇数越多。《诗经》《楚辞》篇数太少，用虚线圈表示，只能粗看。</p>' +
      '</div><div class="rv"><div class="pu-lines" id="lines1"></div><p class="kv" style="margin-top:8px">《诗经》《楚辞》里的弓与剑。<button class="ghost" id="more1">换几句</button></p></div></div>' +
      '<figure class="fig wide rv" style="max-width:860px"><h3>每千篇里，有几篇写到它</h3><div class="scrollx">' + dotMatrix() + '</div><figcaption>墨点的面积表示比例，旁边的数字是每千篇的篇数。点兵器的名字可以进入它的谱页。统计以“篇”为单位，一篇里出现多次只算一次。</figcaption></figure></section>';
    // 二
    s += '<section class="zhang">' + zhang('二', '卷之二', '诗中的剑，阵中的弩') +
      '<div class="cols"><div class="prose rv"><p>到了唐代，剑成了诗里最常见的兵器。' + fmt(CK.tang.poems) + ' 首唐诗里，写到剑的有 <span class="n">' + fmt(jian.by[T].poems) + '</span> 篇，是第二名箭矢的 ' + (jian.by[T].poems / shi.by[T].poems).toFixed(1) + ' 倍。写到弩的只有 <span class="n">' + nu.by[T].poems + '</span> 篇，相差 ' + Math.round(jian.by[T].poems / nu.by[T].poems) + ' 倍。</p>' +
      '<p>战阵上不是这样。杜佑《通典》收录的李靖兵法，给一支两万人的军队排了编制：一万四千名战兵里，弩手两千，弓手两千二，其余是骑兵和负责冲阵的跳荡、奇兵。弩手和弓手差不多一样多。</p>' +
      '<blockquote class="yin">战兵内，弩手四百人，弓手四百人，马军千人，跳荡五百人，奇兵五百人。……马步通计，总当万四千，共二百八十队当战，余六千人守辎重。<cite>《通典》卷一百四十八《兵一·立军》引“大唐卫公李靖兵法”。这是中军一军的数字；七军合计弩手 2,000、弓手 2,200，由原文各军人数相加得出。</cite></blockquote>' +
      '<p>《唐六典》记武库令掌管的器械，分弓、弩、箭、刀、枪、甲、彭排（盾）等类。弩有七种，刀有四种，没有“剑”这一类。剑字只出现在小注里，用来解释仪刀和陌刀的来历。</p>' +
      '<blockquote class="yin">弩之制有七：一曰擘张弩，二曰角弓弩，三曰木单弩，四曰大木单弩，五曰竹竿弩，六曰大竹竿弩，七曰伏远弩。<br>刀之制有四：一曰仪刀，二曰鄣刀，三曰横刀，四曰陌刀。<cite>《唐六典》卷十六“武库令”</cite></blockquote>' +
      '<p>要注意两点。兵法里的数字是编制，不是战场上的实数。诗里的篇数是提到的次数，不是诗人见过的次数。这两组数字不能直接相减，但放在一起，方向是清楚的：军队倚重的弩，诗人几乎不写。</p></div>' +
      '<div><figure class="fig rv"><h3>唐诗里的十三种兵器（篇数）</h3>' + blades(tangItems, { aria: '唐诗中写到各种兵器的篇数' }) + '<figcaption>剑身越长，写到它的诗越多。青绿色的一柄是弩。</figcaption></figure>' +
      '<figure class="fig wide"><h3>同一对兵器，两种比例</h3>' + split(gong.by[T].poems, nu.by[T].poems, '弓', '弩', '唐诗里写到它们的篇数') + split(2200, 2000, '弓手', '弩手', '李靖兵法里一万四千战兵的编制') +
      '<figcaption>诗里弓和弩是十比一，编制里几乎是一比一。</figcaption></figure></div></div></section>';
    // 三
    s += '<section class="zhang">' + zhang('三', '卷之三', '谁在写剑，剑旁边是什么字') +
      '<div class="cols"><div class="prose rv"><p>按篇数，李白写剑最多，' + (function () { var p = poetsOf(T).filter(function (p) { return p[0] === '李白'; })[0]; return p ? '存诗 ' + fmt(p[2]) + ' 首里有 <span class="n">' + p[wi('jian')] + '</span> 首' : ''; })() + '。按比例，排在前面的还有骆宾王、李贺，和一位道士：吕岩，也就是吕洞宾。</p>' +
      '<p>他们写的是同一种剑吗？把含“剑”的句子挑出来，看哪些字和它同句出现得特别多。这里比的是倍数：一个字在含剑的句子里的出现率，除以它在全部唐诗句子里的出现率。字越大，倍数越高。</p>' +
      '<p>所有人共有的一个字是“<b>匣</b>”。剑在匣中，是还没用上的剑。李白的剑旁边是斩、拔、击、弹，是拿在手里的；吕岩的剑旁边是吼、电、龙、飞、神，是会自己飞出去的。数据里至少能分出这两种剑，一种属于侠客，一种属于神仙。</p></div>' +
      '<figure class="fig rv"><h3>剑在诗里占比最高的唐代诗人（存诗百首以上）</h3><ol class="rank">' + share.map(function (p) {
        var v = 100 * p[wi('jian')] / p[2];
        return '<li><a href="#/ren/' + encodeURIComponent(p[0]) + '">' + esc(p[0]) + '</a><span class="bar grow" style="width:' + (v / (100 * share[0][wi('jian')] / share[0][2]) * 100) + '%"></span><em>' + p[wi('jian')] + ' / ' + fmt(p[2]) + ' 首 · ' + v.toFixed(1) + '%</em></li>';
      }).join('') + '</ol><figcaption>整部唐诗的平均水平是 ' + (rate(jian, T) / 10).toFixed(1) + '%。</figcaption></figure></div>' +
      '<div class="wide" id="zi">' + ziRow('全部唐诗', fmt(jian.by[T].sents) + ' 句含剑', D.colloc.jian[T].slice(0, 12), 'all') +
      ['李白', '吕岩', '杜甫'].filter(function (a) { return cp[a]; }).map(function (a) { return ziRow(a, cp[a].n + ' 句含剑', cp[a].top.slice(0, 10), a); }).join('') +
      '<p style="font-size:13px;color:var(--mo3);margin:10px 0 0">只统计同句出现 3 次以上的字，并去掉了“之、不、而”这类虚字。单个诗人的句子不多，倍数会偏大，只宜看方向。</p></div></section>';
    // 四
    var seq = ['tang', 'songshi', 'songci', 'yuanqu'];
    s += '<section class="zhang">' + zhang('四', '卷之四', '宋人把剑收了起来') +
      '<div class="cols flip"><figure class="fig rv"><h3>每千篇里写到剑、写到弩的篇数</h3>' +
      blades(seq.map(function (k) { return { label: CK[k].n, v: rate(jian, k), text: '剑 ' + r1(rate(jian, k)), tip: CK[k].n + '：' + fmt(jian.by[k].poems) + ' 篇写到剑' }; }).concat(
        seq.map(function (k) { return { label: CK[k].n, v: rate(nu, k), text: '弩 ' + r1(rate(nu, k)), color: 'var(--tong)', tip: CK[k].n + '：' + fmt(nu.by[k].poems) + ' 篇写到弩' }; })), { brush: false, lw: 70, aria: '剑和弩在唐诗、宋诗、宋词、元曲中的占比' }) +
      '<figcaption>单位是每千篇。上面四行是剑，下面四行是弩。</figcaption></figure>' +
      '<div class="prose rv"><p>现存宋诗有 ' + fmt(CK.songshi.poems) + ' 首，是唐诗的 ' + (CK.songshi.poems / CK.tang.poems).toFixed(1) + ' 倍。写到剑的篇数多了，比例却少了将近一半：唐诗每千篇 <span class="n">' + r1(rate(jian, 'tang')) + '</span> 篇，宋诗 <span class="n">' + r1(rate(jian, 'songshi')) + '</span> 篇，宋词 <span class="n">' + r1(rate(jian, 'songci')) + '</span> 篇。</p>' +
      '<p>几乎所有兵器的比例都在降，只有弩是例外：从唐诗的每千篇 ' + r1(rate(nu, 'tang')) + ' 篇，升到宋诗的 ' + r1(rate(nu, 'songshi')) + ' 篇，翻了一倍，虽然绝对数量仍然很小。</p>' +
      '<p>为什么会这样，数据回答不了。可以想到的方向有几个：宋代诗歌的题材更日常；宋人作诗好用典，剑多在典故里；宋军确实更倚重弓弩。哪一个成立，需要回到文本里去读。这里把它留作一个开放的问题。</p></div></div></section>';
    // 五
    s += '<section class="zhang">' + zhang('五', '卷之五', '到了戏台上，刀枪压过了剑') +
      '<div class="cols"><div class="prose rv"><p>元曲是六部书里唯一一部刀比剑多的：每千篇写到刀的有 <span class="n">' + r1(rate(dao, 'yuanqu')) + '</span> 篇，写到剑的 <span class="n">' + r1(rate(jian, 'yuanqu')) + '</span> 篇。枪、矛、槊也从宋诗的每千篇 ' + r1(rate(qiang, 'songshi')) + ' 篇涨到 <span class="n">' + r1(rate(qiang, 'yuanqu')) + '</span> 篇。</p>' +
      '<p>再看和刀同句的字：枪、钢、刃、晃、劈、斩、割。这是拿在手里砍人的刀，不是挂在墙上的。元曲里有大量杂剧唱词，写的是公案、战阵和绿林，兵器回到了它本来的用处。</p></div>' +
      '<div><figure class="fig rv"><h3>元曲里，和刀同句的字</h3><div class="zi-list" style="padding:6px 0 14px">' + (D.colloc.dao.yuanqu || []).slice(0, 12).map(function (z) { return '<span class="zi" style="font-size:' + (26 + Math.min(26, z[2] / 3)).toFixed(0) + 'px" data-tip="与刀同句 ' + z[1] + ' 次，是平常出现率的 ' + z[2] + ' 倍">' + z[0] + '</span>'; }).join('') + '</div>' +
      blades(['songshi', 'yuanqu'].reduce(function (a, k) { return a.concat([{ label: CK[k].n + '·刀', v: rate(dao, k), text: r1(rate(dao, k)) }, { label: CK[k].n + '·剑', v: rate(jian, k), text: r1(rate(jian, k)), color: 'var(--tie)' }, { label: CK[k].n + '·枪矛槊', v: rate(qiang, k), text: r1(rate(qiang, k)), color: 'var(--tong)' }]); }, []), { brush: false, lw: 110, aria: '宋诗与元曲中刀、剑、枪的占比' }) +
      '<figcaption>单位是每千篇。</figcaption></figure></div></div>' +
      '<div class="pu-lines wide" id="lines5"></div><p class="kv" style="margin-top:8px">元曲里的刀。<button class="ghost" id="more5">换几句</button></p></section></div>';
    // 尾声
    s += '<section class="ta end"><div class="wrap card-box"><canvas id="card" width="600" height="900" aria-label="抽到的诗句"></canvas>' +
      '<div><h2 class="ke">抽一句，带走</h2><p>从三万多句写到兵器的诗里随手抽一句，做成一张拓片。</p>' +
      '<p style="display:flex;gap:12px;flex-wrap:wrap"><button class="btn" id="draw">再抽一句</button><button class="btn line" id="save">保存图片</button></p>' +
      '<p style="font-size:14px">还想接着逛：<a href="#/pu">十三种兵器的谱页</a>，<a href="#/ren">查一位诗人写了哪些兵器</a>，或者<a href="#/ling">来一局飞花令</a>。</p></div></div></section>';
    app.innerHTML = s;
    reveal();
    // 诗句
    function fill1() { var el = app.querySelector('#lines1'); loadHits('gong').then(function () { return loadHits('jian'); }).then(function () {
      var a = HITS.gong.r.filter(function (r) { return r[0] === 0; }), b = HITS.jian.r.filter(function (r) { return r[0] === 1; });
      el.innerHTML = sample(a, 3).map(function (r) { return verseHTML('gong', r); }).join('') + sample(b, 3).map(function (r) { return verseHTML('jian', r); }).join('');
    }); }
    fill1(); app.querySelector('#more1').onclick = fill1;
    function fill5() { versesInto(app.querySelector('#lines5'), 'dao', function (r) { return r[0] === 5; }, 8); }
    fill5(); app.querySelector('#more5').onclick = fill5;
    // 同句字：点字看例句
    app.querySelector('#zi').addEventListener('click', function (e) {
      var b = e.target.closest('.zi[data-zi]'); if (!b) return;
      var row = b.closest('.zi-row'), who = row.dataset.key, z = b.dataset.zi, eg = row.querySelector('.zi-eg');
      row.querySelectorAll('.zi').forEach(function (x) { x.classList.toggle('on', x === b); });
      loadHits('jian').then(function (d) {
        var rows = d.r.filter(function (r) { return r[0] === 2 && r[3].indexOf(z) >= 0 && (who === 'all' || d.a[r[1]] === who); });
        eg.innerHTML = sample(rows, 2).map(function (r) { return mark(r[3], r[4]).split(esc(z)).join('<b>' + esc(z) + '</b>') + ' <small>' + esc(d.a[r[1]]) + '《' + esc(r[2].slice(0, 12)) + '》</small>'; }).join('<br>') || '没有找到例句。';
      });
    });
    card();
  }

  // ---------- 拓片卡 ----------
  function card() {
    var cv = document.getElementById('card'); if (!cv) return;
    var g = cv.getContext('2d'), keys = ['jian', 'dao', 'gong', 'shi', 'ji', 'qiang', 'ge', 'jia'];
    function paint(k, r) {
      var d = HITS[k], Wd = cv.width, H = cv.height, on = {};
      r[4].forEach(function (m) { for (var i = 0; i < m[1]; i++) on[m[0] + i] = 1; });
      g.fillStyle = '#0f1113'; g.fillRect(0, 0, Wd, H);
      var cols = [[]]; for (var i = 0; i < r[3].length; i++) { var ch = r[3][i]; if ('，。；：、？！'.indexOf(ch) >= 0) { if (i < r[3].length - 1) cols.push([]); } else cols[cols.length - 1].push([ch, on[i]]); }
      cols = cols.filter(function (c) { return c.length; });
      var longest = Math.max.apply(null, cols.map(function (c) { return c.length; })), fs = Math.min(92, (H - 300) / longest, (Wd - 150) / cols.length / 1.25);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = fs + 'px "Ma Shan Zheng","Kaiti SC","STKaiti","KaiTi",serif';
      var x0 = Wd / 2 + (cols.length - 1) * fs * 1.25 / 2;
      cols.forEach(function (c, ci) {
        c.forEach(function (it, j) {
          var x = x0 - ci * fs * 1.25, y = 110 + fs / 2 + j * fs * 1.08;
          g.fillStyle = '#e6e4dc'; g.fillText(it[0], x, y);
          if (it[1]) { g.strokeStyle = '#e2584d'; g.lineWidth = 2.5; g.beginPath(); g.arc(x + fs * 0.62, y - fs * 0.34, fs * 0.09, 0, 6.3); g.stroke(); }
        });
      });
      g.fillStyle = '#9a9e9e'; g.font = '22px "Songti SC","SimSun",serif';
      g.fillText((d.a[r[1]] || C[r[0]].n) + (r[2] ? '《' + r[2].slice(0, 12) + '》' : ''), Wd / 2, H - 120);
      g.fillStyle = '#e6e4dc'; g.font = '34px "Ma Shan Zheng","Kaiti SC","KaiTi",serif'; g.fillText('刀光诗影', Wd / 2, H - 66);
      // 石花
      for (var n = 0; n < 2600; n++) { g.fillStyle = 'rgba(15,17,19,' + (0.35 + Math.random() * 0.6) + ')'; var px = Math.random() * Wd, py = Math.random() * H, sz = Math.random() * 2.6; g.fillRect(px, py, sz, sz * (0.6 + Math.random())); }
      g.strokeStyle = '#3a3e41'; g.lineWidth = 1; g.strokeRect(22.5, 22.5, Wd - 45, H - 45);
    }
    function draw() {
      var k = pick(keys);
      loadHits(k).then(function (d) {
        var rows = d.r.filter(function (r) { return r[3].length >= 8 && r[3].length <= 16 && r[0] >= 2; });
        var r = pick(rows);
        (document.fonts && document.fonts.load ? document.fonts.load('40px "Ma Shan Zheng"', r[3] + '刀光诗影') : Promise.resolve()).then(function () { paint(k, r); }, function () { paint(k, r); });
      });
    }
    draw();
    document.getElementById('draw').onclick = draw;
    document.getElementById('save').onclick = function () { var a = document.createElement('a'); a.download = '刀光诗影.png'; a.href = cv.toDataURL('image/png'); a.click(); };
  }

  // ---------- 兵器谱 ----------
  function viewPu(k) {
    var w = WK[k] || W[0]; k = w.k;
    document.title = w.n + ' · 刀光诗影';
    var top = D.poets.filter(function (p) { return p[wi(k)] >= 3; }).sort(function (a, b) { return b[wi(k)] - a[wi(k)]; }).slice(0, 10), mx = top.length ? top[0][wi(k)] : 1;
    var col = D.colloc[k] || {}, ck = col.tang ? 'tang' : col.songshi ? 'songshi' : null;
    app.innerHTML = '<div class="wrap pu"><ul class="pu-list in">' + W.map(function (x) { return '<li><a href="#/pu/' + x.k + '"' + (x.k === k ? ' class="on" aria-current="page"' : '') + '><b>' + x.n + '</b>' + ART.svg(x.k) + '</a></li>'; }).join('') + '</ul>' +
      '<article><header class="pu-head rv"><div class="pu-zi">' + w.n + '</div><div class="pu-art">' + ART.svg(k) + '<small>线描示意，不是文物实测</small></div></header>' +
      '<section class="pu-sec rv"><h3>怎么数的</h3><dl class="kv"><dt>算作它</dt><dd>' + (w.chars ? '单字：' + w.chars.split('').join('、') + (w.terms.length ? '；' : '') : '') + (w.terms.length ? '整词：' + w.terms.join('、') : '') + '</dd>' +
      '<dt>不算</dt><dd>' + (w.excl.length ? w.excl.join('、') + '。共排除 ' + fmt(w.excl_n) + ' 处' + (w.excl_top.length ? '，最多的是' + w.excl_top.slice(0, 3).map(function (e) { return '“' + e[0] + '”' + e[1] + ' 处'; }).join('、') : '') + '。' : '没有排除项。') + '</dd>' +
      '<dt>说明</dt><dd>' + esc(w.note) + '</dd></dl></section>' +
      '<section class="pu-sec rv"><h3>从《诗经》到元曲</h3><figure class="fig">' + blades(C.map(function (c) { return { label: c.n, v: rate(w, c.k), hollow: c.poems < 1000, text: !w.by[c.k].poems ? '没有' : c.poems < 1000 ? fmt(w.by[c.k].poems) + ' 篇（全书只有 ' + fmt(c.poems) + ' 篇，不按比例画）' : r1(rate(w, c.k)) + '（' + fmt(w.by[c.k].poems) + ' 篇）', color: c.poems < 1000 ? 'var(--mo3)' : null }; }), { brush: false, lw: 60, w: 700, aria: w.n + '在各语料中的占比' }) +
      '<figcaption>数字是每千篇里写到它的篇数，括号里是实际篇数。《诗经》《楚辞》全书只有几百篇和几十篇，算比例没有意义，只画虚线、只报篇数。</figcaption></figure></section>' +
      '<section class="pu-sec rv"><h3>诗句</h3><div class="pick" id="cp" style="font-size:14px">' + C.filter(function (c) { return w.by[c.k].sents; }).map(function (c) { return '<button data-c="' + c.i + '" style="font-family:var(--f-song);font-size:14px;padding:4px 12px">' + c.n + '</button>'; }).join('') + '</div>' +
      '<div class="pu-lines" id="pl"></div><p class="kv" style="margin-top:8px">共 ' + fmt(C.reduce(function (s, c) { return s + w.by[c.k].sents; }, 0)) + ' 句。<button class="ghost" id="pm">换几句</button></p></section>' +
      (top.length ? '<section class="pu-sec rv"><h3>写它最多的人</h3><ol class="rank">' + top.map(function (p) { return '<li><a href="#/ren/' + encodeURIComponent(p[0]) + '">' + esc(p[0]) + '</a><span class="bar grow" style="width:' + (100 * p[wi(k)] / mx) + '%"></span><em>' + CK[p[1]].n + ' · ' + p[wi(k)] + ' / ' + fmt(p[2]) + ' 首</em></li>'; }).join('') + '</ol></section>' : '') +
      (ck ? '<section class="pu-sec rv"><h3>' + CK[ck].n + '里，和它同句的字</h3><div class="zi-list">' + col[ck].slice(0, 14).map(function (z) { return '<span class="zi" style="font-size:' + (24 + Math.min(28, z[2] / 3)).toFixed(0) + 'px" data-tip="同句 ' + z[1] + ' 次，是平常出现率的 ' + z[2] + ' 倍">' + z[0] + '</span>'; }).join('') + '</div></section>' : '') +
      '</article></div>';
    reveal();
    var cur = null, pl = app.querySelector('#pl');
    function fill() { versesInto(pl, k, cur == null ? null : function (r) { return r[0] === cur; }, 9); app.querySelectorAll('#cp button').forEach(function (b) { b.classList.toggle('on', +b.dataset.c === cur); }); }
    app.querySelector('#cp').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; cur = cur === +b.dataset.c ? null : +b.dataset.c; fill(); });
    app.querySelector('#pm').onclick = fill; fill();
    window.scrollTo(0, 0);
  }

  // ---------- 诗人 ----------
  function viewRen(name) {
    document.title = '诗人 · 刀光诗影';
    var rows = name ? D.poets.filter(function (p) { return p[0] === name; }) : [];
    var eg = ['李白', '杜甫', '吕岩', '李贺', '辛弃疾', '陆游', '苏轼', '岑参', '高适', '关汉卿'];
    var s = '<div class="wrap" style="padding-top:34px"><header class="zhang-h"><div class="zhang-n"><small>查一位</small>人</div><h2>他写了哪些兵器</h2></header>' +
      '<p class="kv">收录存世作品三十篇以上的作者，共 ' + fmt(D.poets.length) + ' 位。输入名字（简体）。</p>' +
      '<div class="field"><label for="rq" style="font-size:14px">诗人</label><input id="rq" autocomplete="off" value="' + esc(name || '') + '" placeholder="比如 李白"><button class="btn" id="rgo">查</button></div>' +
      '<div class="chips" id="rs">' + eg.map(function (a) { return '<a href="#/ren/' + encodeURIComponent(a) + '">' + a + '</a>'; }).join('') + '</div>';
    if (name && !rows.length) s += '<p class="empty">没有找到“' + esc(name) + '”。可能是存世作品不足三十篇，或者名字写法不同。</p>';
    rows.forEach(function (p, ri) {
      var ck = p[1], items = W.map(function (w) { var v = 1000 * p[wi(w.k)] / p[2]; return { label: w.n, v: v, mark: rate(w, ck), text: p[wi(w.k)] ? p[wi(w.k)] + ' 首 · 每千首 ' + r1(v) : '没有', tip: CK[ck].n + '平均每千篇 ' + r1(rate(w, ck)) + ' 篇' }; });
      var mx = Math.max.apply(null, items.map(function (i) { return Math.max(i.v, i.mark); }));
      var best = W.slice().sort(function (a, b) { return p[wi(b.k)] - p[wi(a.k)]; })[0];
      s += '<section class="pu-sec rv"><div class="cols"><div><h3 style="font-size:22px">' + esc(p[0]) + ' <small style="font-weight:400;color:var(--mo3);font-size:14px">' + CK[ck].n + ' · 存 ' + fmt(p[2]) + ' 首</small></h3>' +
        '<figure class="fig">' + blades(items, { max: mx, aria: p[0] + '的兵器用字' }) + '<figcaption>剑身是他自己的比例，红线是' + CK[ck].n + '的平均水平。超过红线，就是他比同时代的人更爱写它。</figcaption></figure></div>' +
        '<div><div class="pick" data-ri="' + ri + '">' + W.filter(function (w) { return p[wi(w.k)]; }).map(function (w) { return '<button data-k="' + w.k + '"' + (w.k === best.k ? ' class="on"' : '') + '>' + w.n.slice(0, 1) + '</button>'; }).join('') + '</div>' +
        '<div class="pu-lines" data-lines="' + ri + '"></div></div></div></section>';
    });
    app.innerHTML = s + '</div>';
    reveal();
    rows.forEach(function (p, ri) {
      var el = app.querySelector('[data-lines="' + ri + '"]'), pk = app.querySelector('.pick[data-ri="' + ri + '"]'), ci = CK[p[1]].i;
      function fill(k) { versesInto(el, k, function (r, d) { return r[0] === ci && d.a[r[1]] === p[0]; }, 8); pk.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.dataset.k === k); }); }
      var on = pk.querySelector('.on'); if (on) fill(on.dataset.k);
      pk.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) fill(b.dataset.k); });
    });
    var inp = app.querySelector('#rq'), rs = app.querySelector('#rs');
    function go() { var v = inp.value.trim(); if (v) location.hash = '#/ren/' + encodeURIComponent(v); }
    app.querySelector('#rgo').onclick = go;
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    inp.addEventListener('input', function () {
      var q = inp.value.trim(); if (!q) return;
      var seen = {}, m = D.poets.filter(function (p) { if (p[0].indexOf(q) !== 0 || seen[p[0]]) return false; seen[p[0]] = 1; return true; }).slice(0, 14);
      rs.innerHTML = m.map(function (p) { return '<a href="#/ren/' + encodeURIComponent(p[0]) + '">' + esc(p[0]) + '</a>'; }).join('') || '<span class="kv">没有以“' + esc(q) + '”开头的作者。</span>';
    });
    if (!name) window.scrollTo(0, 0);
  }

  // ---------- 飞花令 ----------
  var ling = { k: 'jian', used: {}, n: 0 };
  function strip(s) { return s.replace(/[，。；：、？！,.;:!?\s“”‘’《》]/g, ''); }
  function viewLing() {
    document.title = '飞花令 · 刀光诗影';
    app.innerHTML = '<div class="wrap" style="padding-top:34px;max-width:820px"><header class="zhang-h"><div class="zhang-n"><small>来一局</small>令</div><h2>兵器飞花令</h2></header>' +
      '<p>选一种兵器。我出一句带它的诗，你接一句，也要带它。你的句子得是库里真有的原句（简体），至少四个字；我会告诉你它出自哪里。</p>' +
      '<div class="pick" id="lk">' + W.filter(function (w) { return C.reduce(function (s, c) { return s + w.by[c.k].sents; }, 0) >= 90; }).map(function (w) { return '<button data-k="' + w.k + '">' + w.n.slice(0, 1) + '</button>'; }).join('') + '</div>' +
      '<ol class="ling-log" id="ll"></ol>' +
      '<div class="field"><label for="li" style="font-size:14px">你接</label><input id="li" autocomplete="off" placeholder="输入一句"><button class="btn" id="lgo">接</button><button class="btn line" id="lhint">给点提示</button></div>' +
      '<p class="score" id="ls"></p><p class="kv">诗库只有《诗经》《楚辞》、唐诗、宋诗、宋词和元曲，汉魏六朝和明清的句子接不上。</p></div>';
    var log = app.querySelector('#ll'), inp = app.querySelector('#li'), sc = app.querySelector('#ls'), w, d, pool;
    function say(who, html, cls) { var li = document.createElement('li'); if (cls) li.className = cls; li.innerHTML = '<i>' + who + '</i><div>' + html + '</div>'; log.appendChild(li); li.scrollIntoView({ block: 'nearest' }); }
    function src(r) { return '<small>' + C[r[0]].n + (d.a[r[1]] ? ' · ' + esc(d.a[r[1]]) : '') + (r[2] ? '《' + esc(r[2].slice(0, 16)) + '》' : '') + '</small>'; }
    function mine() {
      var cand = pool.filter(function (r) { return !ling.used[strip(r[3])]; }); if (!cand.length) { say('我', '<p>我没有句子了，你赢了。</p>', 'bad'); return; }
      var r = pick(cand); ling.used[strip(r[3])] = 1; say('我', '<p>' + mark(r[3], r[4]) + '</p>' + src(r));
    }
    function score() { sc.textContent = '你已经接上 ' + ling.n + ' 句。这种兵器库里共有 ' + fmt(d.r.length) + ' 句。'; }
    function start(k) {
      ling = { k: k, used: {}, n: 0 }; w = WK[k]; log.innerHTML = ''; sc.textContent = '';
      app.querySelectorAll('#lk button').forEach(function (b) { b.classList.toggle('on', b.dataset.k === k); });
      loadHits(k).then(function (x) { d = x; pool = d.r.filter(function (r) { return r[3].length <= 18; }); mine(); score(); inp.focus(); });
    }
    function answer() {
      if (!d) return; var v = strip(inp.value); if (!v) return;
      var has = (w.chars && v.split('').some(function (c) { return w.chars.indexOf(c) >= 0; })) || w.terms.some(function (t) { return v.indexOf(t) >= 0; });
      if (v.length < 4) { say('裁判', '<p>太短了，至少要四个字。</p>', 'bad'); return; }
      if (!has) { say('裁判', '<p>这句里没有“' + w.n + '”。</p>', 'bad'); return; }
      var r = null; for (var i = 0; i < d.r.length; i++) if (strip(d.r[i][3]).indexOf(v) >= 0) { r = d.r[i]; break; }
      if (!r) { say('裁判', '<p>“' + esc(inp.value) + '”在库里没有找到。可能有错字，或者它不在这六部书里。</p>', 'bad'); return; }
      if (ling.used[strip(r[3])]) { say('裁判', '<p>这一句已经用过了。</p>', 'bad'); return; }
      ling.used[strip(r[3])] = 1; ling.n++; say('你', '<p>' + mark(r[3], r[4]) + '</p>' + src(r)); inp.value = ''; mine(); score();
    }
    app.querySelector('#lk').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) start(b.dataset.k); });
    app.querySelector('#lgo').onclick = answer;
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') answer(); });
    app.querySelector('#lhint').onclick = function () {
      if (!d) return; var cand = pool.filter(function (r) { return !ling.used[strip(r[3])] && r[3].indexOf('，') > 0; }); if (!cand.length) return;
      var r = pick(cand), half = r[3].split('，')[0]; say('提示', '<p>有一句是这样开头的：' + esc(half) + '，……</p>' + src(r), 'bad');
    };
    start(ling.k); window.scrollTo(0, 0);
  }

  // ---------- 方法 ----------
  function viewFa() {
    document.title = '方法 · 刀光诗影';
    var v = {}; D.variants.forEach(function (x) { v[x[0]] = x[1]; });
    app.innerHTML = '<div class="wrap"><article class="doc">' +
      '<h1>方法</h1><p>这个网站只做一件事：在诗歌总集里数兵器，并把怎么数的交代清楚。所有数字都由程序从公开文本算出，脚本在仓库的 pipeline 目录里，可以重跑。</p>' +
      '<h2>文本从哪里来</h2><table><tr><th>语料</th><th>年代</th><th class="num">篇数</th><th class="num">句数</th><th class="num">写到任一种兵器</th></tr>' +
      C.map(function (c) { return '<tr><td>' + c.n + '</td><td>' + c.era + '（' + c.y + '）</td><td class="num">' + fmt(c.poems) + '</td><td class="num">' + fmt(c.sents) + '</td><td class="num">' + fmt(c.anyw) + ' 篇</td></tr>'; }).join('') + '</table>' +
      '<p>诗词文本全部来自 chinese-poetry 开源诗词库（MIT 许可）。其中“唐诗”“宋诗”是该库整理的《全唐诗》《全宋诗》数据，“宋词”是《全宋词》数据。库里没有汉魏六朝诗和明清诗，所以本站说的“从《诗经》到元曲”中间和后面都有缺口。</p>' +
      '<p>制度文献两处引文出自《通典》卷一百四十八和《唐六典》卷十六，据“殆知阁古代文献”电子本摘录。电子本未经校勘，引用请核对点校本。</p>' +
      '<h2>怎么数</h2><ol><li><b>繁体转简体，异体字归并。</b>原始数据里唐诗、宋诗是繁体。同一个“剑”字有好几种写法：“劍”出现 ' + fmt(v['劍'] || 0) + ' 次，“劒”' + fmt(v['劒'] || 0) + ' 次，“劔”' + fmt(v['劔'] || 0) + ' 次。通用的繁简转换表不认识“劒”。第一次统计时漏了它，唐诗里写到剑的篇数只数出四百多，实际是 ' + fmt(WK.jian.by.tang.poems) + '。类似的还有“鎗”（枪）、“楯”（盾）。</li>' +
      '<li><b>每种兵器一张词表。</b>有的按单字算（剑、弩、戟），有的只认整词（甲、盾、吴钩、匕首），因为单字的歧义太大。</li>' +
      '<li><b>每种兵器一张排除表。</b>地名（剑阁、剑南）、工具（剪刀、刀尺）、借字（矢志、矢口）、别的东西（旗枪是茶叶，欃枪是彗星）都先遮掉再数。</li>' +
      '<li><b>以句为单位记录，以篇为单位统计。</b>一句到句号、问号、叹号或分号为止。占比一律是“每千篇里有几篇写到它”，一篇里出现多次只算一次。</li>' +
      '<li><b>同句的字。</b>对每种兵器，统计和它同句出现的字，再除以这个字在全部句子里的出现率，得到倍数。只保留出现次数够多的字，去掉虚字。</li></ol>' +
      '<h2>十三张词表</h2><div class="scrollx"><table><tr><th>兵器</th><th>算作它</th><th>排除</th><th class="num">排除处数</th></tr>' +
      W.map(function (w) { return '<tr><td><a href="#/pu/' + w.k + '">' + w.n + '</a></td><td>' + (w.chars ? w.chars.split('').join('、') : '') + (w.chars && w.terms.length ? '；' : '') + w.terms.join('、') + '</td><td>' + (w.excl.join('、') || '无') + '</td><td class="num">' + fmt(w.excl_n) + '</td></tr>'; }).join('') + '</table></div>' +
      '<h2>已知的问题</h2><ul>' +
      '<li><b>还没有做完人工抽检。</b>程序是按字匹配的，分不清“牛刀小试”和真的刀。仓库的 pipeline/samples 目录里，每种兵器随机抽了一百句，留给人逐句判断是否确为兵器；判完之后才能给出每种兵器的准确率。在那之前，这里的数字应当看作上限附近的估计。</li>' +
      '<li><b>比喻和典故也算在内。</b>“光阴似箭”“干将莫邪”都会被数到。本站数的是“诗里出现了这件兵器的字眼”，不是“诗人在写一件真的兵器”。</li>' +
      '<li><b>“干戈”单独处理。</b>它多半是战争的代称，不计入“戈”。六部书里共有 ' + fmt(C.reduce(function (s, c) { return s + c.gange; }, 0)) + ' 篇写到“干戈”。</li>' +
      '<li><b>斧、鞭、炮没有收。</b>斧多是樵夫的斧，鞭多是马鞭，炮在诗里多是“炮制”的炮。只收了钺和斧钺、刀斧等几个词。</li>' +
      '<li><b>《诗经》《楚辞》篇数很少。</b>三百零五篇和六十五篇，多一篇少一篇，比例就差很多，图上用虚线和灰色标出。</li>' +
      '<li><b>作者归属以数据库为准。</b>吕岩名下的诗多为后人托名，这里照数据库的署名统计。</li>' +
      '<li><b>诗与兵制的对照只是并置。</b>兵书里的编制不是战场实数，两组数字不能直接相减。</li></ul>' +
      '<h2>画和字</h2><p>兵器图是按通行形制画的单线示意，不是文物实测，也不是古书原图。标题和大字用的是马善政毛笔楷书（SIL 开源字体许可），只截取了本站用到的字。</p>' +
      '<p><a href="#/">回到长卷</a></p></article></div>';
    window.scrollTo(0, 0);
  }

  // ---------- 路由 ----------
  function route() {
    var h = location.hash || '#/', m, key = 'juan';
    document.title = '刀光诗影';
    if ((m = h.match(/^#\/pu(?:\/(\w+))?/))) { key = 'pu'; viewPu(m[1]); }
    else if ((m = h.match(/^#\/ren(?:\/([^/?#]+))?/))) { key = 'ren'; var nm = null; try { nm = m[1] ? decodeURIComponent(m[1]) : null; } catch (e) {} viewRen(nm); }
    else if (h.indexOf('#/ling') === 0) { key = 'ling'; viewLing(); }
    else if (h.indexOf('#/fa') === 0) { key = 'fa'; viewFa(); }
    else if (h.charAt(1) === '/' || h === '#' || !app.firstChild) { viewJuan(); if (h.charAt(1) !== '/' && h.length > 1) { var t = document.getElementById(h.slice(1)); if (t) t.scrollIntoView(); } else window.scrollTo(0, 0); }
    document.querySelectorAll('.top nav a').forEach(function (a) { a.classList.toggle('on', a.dataset.nav === key); });
  }
  window.addEventListener('hashchange', route);
  route();
})();
