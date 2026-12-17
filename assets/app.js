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
      s += '<g' + (it.k ? ' class="brow" data-k="' + it.k + '" tabindex="0" role="button" aria-label="' + esc(it.label + ' ' + it.text) + '"' : '') + (it.tip ? ' data-tip="' + esc(it.tip) + '"' : '') + '>';
      if (it.k) s += '<rect x="0" y="' + (y - rowH / 2) + '" width="' + Wd + '" height="' + rowH + '" fill="transparent"/><circle class="sel" cx="7" cy="' + y + '" r="3.2" fill="var(--zhu)"/><text class="you" x="' + (Wd - 2) + '" y="' + (y + 5) + '" text-anchor="end" style="font-size:12px;fill:var(--zhu)"></text>';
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
      return { label: w.n, v: w.by[T].poems, text: fmt(w.by[T].poems) + ' 篇', k: w.k, color: w.k === 'nu' ? 'var(--tong)' : null };
    });
    var share = poetsOf(T).filter(function (p) { return p[2] >= 100; }).sort(function (a, b) { return b[wi('jian')] / b[2] - a[wi('jian')] / a[2]; }).slice(0, 10);
    var cp = D.colloc_poet[T] || {};
    var s = '';
    // 卷首
    s += '<section class="ta hero"><div class="wrap hero-grid">' +
      '<h1 class="hero-title ke">刀光诗影</h1>' +
      '<div class="hero-mid"><p class="hero-sub">在 ' + fmt(TOTAL) + ' 首诗、词、曲里，数十三种兵器</p>' + ART.sword() +
      '<p class="hero-lede">诗人最爱写哪一件兵器？军队最倚重的又是哪一件？这两个问题的答案不一样。往下读之前，先猜两回。</p>' +
      '<div class="hero-go"><a href="#wen">先猜一猜 ↓</a></div></div>' +
      '<p class="hero-verse">' + mark(h[0], h[1], true) + '<small>' + h[2] + '</small></p>' +
      '</div></section>';
    // 开卷两问：先猜，后揭
    s += '<section class="ta wen" id="wen"><div class="wrap">' +
      '<div class="wen-q" id="q1"><div class="wen-n ke">问一</div><div class="wen-b">' +
      '<h2>' + fmt(CK.tang.poems) + ' 首唐诗里，诗人写得最多的是哪一种兵器？</h2><p class="wen-hint">从架上取一件。</p>' +
      '<div class="rack rv" id="rack" role="group" aria-label="十三种兵器">' + W.map(function (w) { return '<button data-k="' + w.k + '">' + ART.svg(w.k) + '<b>' + w.n + '</b></button>'; }).join('') + '</div>' +
      '<div class="wen-a" id="a1" aria-live="polite"></div></div></div>' +
      '<div class="wen-q" id="q2" hidden><div class="wen-n ke">问二</div><div class="wen-b">' +
      '<h2>写到剑的有 ' + fmt(jian.by[T].poems) + ' 篇，第一柄是它。写到弩的有多少篇？</h2><p class="wen-hint">按住第二柄的剑尖，拖到你觉得合适的长度。也可以用键盘的左右键。</p>' +
      '<div class="tuo"><div class="tuo-row"><b>剑</b><div class="tuo-track"><i class="ren" style="width:100%"></i></div><span class="num">' + fmt(jian.by[T].poems) + ' 篇</span></div>' +
      '<div class="tuo-row"><b>弩</b><div class="tuo-track" id="tt"><i class="ren cai" id="tb" style="width:0%"></i><input type="range" id="tr" min="0" max="' + jian.by[T].poems + '" step="1" value="0" aria-label="你猜写到弩的唐诗有多少篇"><span class="tuo-h" id="th" style="left:0%"></span></div><span class="num" id="tn">你猜 0 篇</span></div>' +
      '<div class="tuo-row zhen" id="tzr" hidden><b></b><div class="tuo-track"><i class="ren" id="tz" style="width:0%"></i></div><span class="num">实际 ' + nu.by[T].poems + ' 篇</span></div></div>' +
      '<p class="wen-act"><button class="btn" id="jie" disabled>揭晓</button><a href="#y1">不猜了，直接读</a></p>' +
      '<div class="wen-a" id="a2" aria-live="polite"></div></div></div>' +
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
      '<div><figure class="fig rv" id="tangfig"><h3>唐诗里的十三种兵器（篇数）</h3>' + blades(tangItems, { aria: '唐诗中写到各种兵器的篇数' }) + '<figcaption>剑身越长，写到它的诗越多。青绿色的一柄是弩。<b>点任意一柄</b>，下面换成它在唐诗里的句子；带红点的是现在选中的。</figcaption>' +
      '<div class="pu-lines" id="lines2" style="margin-top:14px"></div><p class="kv" id="cap2" style="margin:8px 0 26px"></p></figure>' +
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
      '<p style="font-size:14px">还想接着逛：<a href="#/pu">十三种兵器的谱页</a>，<a href="#/ren">查一位诗人写了哪些兵器</a>，或者<a href="#/zhan">去斩几句诗</a>。</p></div></div></section>';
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
    // 卷二：点剑身换诗句
    var fig2 = app.querySelector('#tangfig');
    function sel2(k) {
      fig2.querySelectorAll('.brow').forEach(function (g) { g.classList.toggle('on', g.dataset.k === k); });
      versesInto(app.querySelector('#lines2'), k, function (r) { return r[0] === 2; }, 5);
      app.querySelector('#cap2').innerHTML = '唐诗里的“' + WK[k].n + '”。<a href="#/pu/' + k + '">看它的谱页</a>';
    }
    fig2.addEventListener('click', function (e) { var g = e.target.closest('.brow'); if (g) sel2(g.dataset.k); });
    fig2.addEventListener('keydown', function (e) { var g = e.target.closest('.brow'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); sel2(g.dataset.k); } });
    sel2('nu');
    // 问一：取一件
    var rack = app.querySelector('#rack'), q2 = app.querySelector('#q2'), calm = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
    rack.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || rack.classList.contains('done')) return;
      var k = b.dataset.k; rack.classList.add('done');
      rack.querySelectorAll('button').forEach(function (x) { x.disabled = true; x.classList.toggle('yes', x.dataset.k === 'jian'); x.classList.toggle('no', x === b && k !== 'jian'); });
      app.querySelector('#a1').innerHTML = '<p class="wen-big">' + (k === 'jian' ? '对，是剑。' : '是剑。你取的是' + WK[k].n + '，它排第几，到卷二再看。') + '</p>';
      var you = fig2.querySelector('.brow[data-k="' + k + '"] .you'); if (you) you.textContent = '你取的';
      q2.hidden = false; setTimeout(function () { q2.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' }); }, 500);
    });
    // 问二：拖剑身
    var tt = app.querySelector('#tt'), tr = app.querySelector('#tr'), tb = app.querySelector('#tb'), th = app.querySelector('#th'), tn = app.querySelector('#tn'), jie = app.querySelector('#jie'), MAXJ = jian.by[T].poems, REAL = nu.by[T].poems, locked = false;
    function setV(v, quiet) {
      v = Math.max(0, Math.min(MAXJ, Math.round(v))); tr.value = v; var pc = 100 * v / MAXJ;
      tb.style.width = pc + '%'; th.style.left = pc + '%'; tn.textContent = '你猜 ' + fmt(v) + ' 篇';
      if (!quiet) { tt.classList.add('touched'); jie.disabled = false; }
    }
    function fromX(x) { var bx = tt.getBoundingClientRect(); setV((x - bx.left) / bx.width * MAXJ); }
    tt.addEventListener('pointerdown', function (e) { if (locked) return; tt.setPointerCapture(e.pointerId); tt.classList.add('drag'); fromX(e.clientX); e.preventDefault(); tr.focus({ preventScroll: true }); });
    tt.addEventListener('pointermove', function (e) { if (!locked && tt.classList.contains('drag')) fromX(e.clientX); });
    ['pointerup', 'pointercancel'].forEach(function (ev) { tt.addEventListener(ev, function () { tt.classList.remove('drag'); }); });
    tr.addEventListener('input', function () { if (!locked) setV(+tr.value); });
    jie.onclick = function () {
      if (locked) return; locked = true; var v = +tr.value; tr.disabled = true; jie.hidden = true; tt.classList.add('lock');
      jie.parentNode.hidden = true;
      var zr = app.querySelector('#tzr'); zr.hidden = false; setTimeout(function () { app.querySelector('#tz').style.width = (100 * REAL / MAXJ) + '%'; }, 60);
      var msg = v === REAL ? '一篇不差：' + REAL + ' 篇。' : v > REAL * 1.5 ? '你猜 ' + fmt(v) + ' 篇，是实际的 ' + (v / REAL >= 10 ? Math.round(v / REAL) : (v / REAL).toFixed(1)) + ' 倍。实际只有 ' + REAL + ' 篇。' : v < REAL / 1.5 ? '你猜 ' + fmt(v) + ' 篇，实际是 ' + REAL + ' 篇。你比多数人更不看好它。' : '你猜 ' + fmt(v) + ' 篇，很接近。实际是 ' + REAL + ' 篇。';
      app.querySelector('#a2').innerHTML = '<p class="wen-big">' + msg + '</p>' +
        '<div class="dui"><div><small>诗里</small><p>每 <b class="num">' + fmt(Math.round(CK.tang.poems / REAL)) + '</b> 首唐诗<br>有 <b class="num">1</b> 首写到弩</p></div>' +
        '<div><small>军中</small><p>每 <b class="num">7</b> 名战兵<br>有 <b class="num">1</b> 名弩手</p></div></div>' +
        '<p class="wen-cite">军中的数字出自杜佑《通典》卷一百四十八所引李靖兵法：战兵一万四千人，其中弩手二千人（由原文各军人数相加）。这是编制，不是战场上的实数。原文在卷二。</p>' +
        '<p class="wen-act"><a href="#y1">这个落差是怎么来的？从最早的诗读起 ↓</a></p>';
    };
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

  // ---------- 演武：游戏入口 ----------
  function viewYan() {
    document.title = '演武 · 刀光诗影';
    var g = [
      ['zhan', 'jian', '斩句', '诗句从上面落下来。写兵器的，划一刀；兵器字只是地名、器物、隐语的，放过去。六十秒。', '最好玩'],
      ['ling', 'gong', '填兵器', '十句真诗，各挖掉一个兵器字，六件里选一件填回去。看看你会不会也先想到剑。', ''],
      ['ling/fei', 'ji', '飞花令', '选一种兵器，我出一句，你接一句。只认诗库里真有的原句。', '']
    ];
    app.innerHTML = '<div class="wrap" style="padding-top:34px"><header class="zhang-h"><div class="zhang-n"><small>演武</small>武</div><h2>三种玩法，用的都是诗库里的真句子</h2></header>' +
      '<div class="yan">' + g.map(function (x, i) {
        return '<a class="yan-a' + (i ? '' : ' big ta') + ' rv" href="#/' + x[0] + '"><span class="yan-art">' + ART.svg(x[1]) + '</span><b class="ke">' + x[2] + '</b><p>' + x[3] + '</p>' + (x[4] ? '<small>' + x[4] + '</small>' : '') + '<i>进去 →</i></a>';
      }).join('') + '</div></div>';
    reveal(); window.scrollTo(0, 0);
  }

  // ---------- 斩句 ----------
  var ZHAN_K = ['jian', 'dao', 'gong', 'shi', 'ge', 'ji', 'qiang'], GAME_CH = '剑刀弓弩箭矢镞镝戟枪矛槊戈钺铠鍪';
  function loadZhan() {
    return new Promise(function (res, rej) {
      if (window.DGSY_ZHAN) return res(window.DGSY_ZHAN);
      var s = document.createElement('script'); s.src = 'data/zhan.js'; s.onload = function () { res(window.DGSY_ZHAN); }; s.onerror = rej; document.head.appendChild(s);
    });
  }
  function shapeOK(sent) {
    var body = strip(sent), n = 0; if (body.length < 5 || body.length > 14) return false;
    for (var i = 0; i < sent.length; i++) if (GAME_CH.indexOf(sent[i]) >= 0) n++;
    return n === 1 && sent.split(/[，；：、]/).every(function (x) { return strip(x).length <= 7; });
  }
  function viewZhan() {
    document.title = '斩句 · 刀光诗影';
    var best = +(localStorage.getItem('dgsy-zhan-best') || 0);
    app.innerHTML = '<div class="wrap" style="padding-top:34px"><header class="zhang-h"><div class="zhang-n"><small>演武</small>斩</div><h2>斩句：哪一句在写兵器</h2></header>' +
      '<div class="ta zhan" id="zs"><canvas class="zhan-ink" id="zc"></canvas><div class="zhan-hud"><span id="zt">60</span><span id="zsc">0</span><span class="zhan-life" id="zl"></span><button class="zhan-snd" id="zsd" aria-pressed="true">声</button></div><div class="zhan-field" id="zf"></div>' +
      '<div class="zhan-cover" id="zv"><div><p class="zhan-rule"><b class="ke">斩</b>诗句会从上面落下。<br>句里的兵器字<em>当兵器用</em>（打比方也算），就按住鼠标<em>划过</em>它；<br>兵器字只是地名、器物、隐语，<em>放它过去</em>。</p>' +
      '<div class="zhan-demo" aria-hidden="true"><div class="jian-p"><span>拔</span><span class="w">剑</span><span>四</span><span>顾</span></div><i class="demo-cut"></i><div class="jian-p dim"><span class="w">剑</span><span>阁</span><span>峥</span><span>嵘</span></div></div>' +
      '<p class="zhan-meta">六十秒。斩错三次出局。连斩有加成。键盘也能玩：数字键斩对应那一列最低的一句。' + (best ? '<br>你的最好成绩：' + best + ' 分。' : '') + '</p>' +
      '<button class="btn" id="zgo" disabled>取句中……</button></div></div></div>' +
      '<p class="kv" style="margin-top:12px">干扰句全部取自本站方法页里的“排除词表”：程序数兵器时，正是靠这张表把它们拦下的。斩完你会知道，你和程序谁更准。</p></div>';
    window.scrollTo(0, 0);
    var stage = app.querySelector('#zs'), field = app.querySelector('#zf'), cv = app.querySelector('#zc'), g = cv.getContext('2d'), cover = app.querySelector('#zv'), go = app.querySelector('#zgo');
    var calm = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches, POS = [], NEG = [], Z, st = null, raf = 0, snd = true, ac = null;
    Promise.all(ZHAN_K.map(loadHits).concat([loadZhan()])).then(function (all) {
      Z = all[all.length - 1];
      ZHAN_K.forEach(function (k) {
        HITS[k].r.forEach(function (r) { if (r[0] >= 2 && r[4].length === 1 && r[4][0][1] === 1 && shapeOK(r[3])) POS.push({ k: k, r: r }); });
      });
      Object.keys(Z.d).forEach(function (t) { Z.d[t].forEach(function (r) { if (shapeOK(r[3])) NEG.push({ t: t, r: r }); }); });
      go.disabled = false; go.textContent = '开始';
    }).catch(function () { go.textContent = '诗句没有加载出来，请刷新'; });
    go.onclick = start;
    app.querySelector('#zsd').onclick = function () { snd = !snd; this.setAttribute('aria-pressed', snd); this.classList.toggle('off', !snd); };
    function size() { var b = stage.getBoundingClientRect(), d = window.devicePixelRatio || 1; cv.width = b.width * d; cv.height = b.height * d; cv.style.width = b.width + 'px'; cv.style.height = b.height + 'px'; g.setTransform(d, 0, 0, d, 0, 0); return b; }
    // 声音：一段滤过的噪声，像刀划过空气
    function whoosh(hi) {
      if (!snd) return;
      try {
        ac = ac || new (window.AudioContext || window.webkitAudioContext)();
        var n = ac.sampleRate * 0.22, buf = ac.createBuffer(1, n, ac.sampleRate), ch = buf.getChannelData(0);
        for (var i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
        var s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain();
        s.buffer = buf; f.type = 'bandpass'; f.Q.value = 0.9; f.frequency.setValueAtTime(hi ? 2600 : 900, ac.currentTime); f.frequency.exponentialRampToValueAtTime(hi ? 5200 : 300, ac.currentTime + 0.2);
        v.gain.value = hi ? 0.32 : 0.22; s.connect(f); f.connect(v); v.connect(ac.destination); s.start();
      } catch (e) {}
    }
    function start() {
      var b = size(), lanes = Math.max(3, Math.min(6, Math.floor(b.width / 150)));
      st = { t0: performance.now(), last: performance.now(), next: 0, items: [], score: 0, combo: 0, life: 3, lanes: lanes, w: b.width, h: b.height,
        hit: [], miss: [], bad: [], pass: 0, used: {}, trail: [], down: false, over: false };
      field.innerHTML = ''; cover.hidden = true; lifeDraw(); app.querySelector('#zsc').textContent = '0';
      cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
    }
    function lifeDraw() { app.querySelector('#zl').innerHTML = [0, 1, 2].map(function (i) { return '<i class="' + (i < st.life ? '' : 'gone') + '"></i>'; }).join(''); }
    function spawn(now) {
      var el = (now - st.t0) / 1000, neg = Math.random() < 0.36, src = neg ? NEG : POS, it, tries = 0;
      do { it = pick(src); tries++; } while (st.used[it.r[3]] && tries < 20); st.used[it.r[3]] = 1;
      var sent = it.r[3], wpos = [], i;
      if (neg) { var p = sent.indexOf(it.t); for (i = 0; i < it.t.length; i++) wpos.push(p + i); } else wpos.push(it.r[4][0][0]);
      var cols = [], col = '';
      for (i = 0; i < sent.length; i++) {
        var ch = sent[i]; if ('。？！'.indexOf(ch) >= 0) continue;
        if ('，；：、'.indexOf(ch) >= 0) { cols.push(col); col = ''; continue; }
        col += wpos.indexOf(i) >= 0 ? '<span class="w">' + esc(ch) + '</span>' : esc(ch);
      }
      if (col) cols.push(col);
      var d = document.createElement('div'); d.className = 'jian-p'; d.innerHTML = cols.map(function (c) { return '<p>' + c + '</p>'; }).join('');
      field.appendChild(d);
      var lw = st.w / st.lanes, busy = {}, lane;
      st.items.forEach(function (o) { if (o.y < 120) busy[o.lane] = 1; });
      var free = []; for (i = 0; i < st.lanes; i++) if (!busy[i]) free.push(i); lane = free.length ? pick(free) : Math.floor(Math.random() * st.lanes);
      var bw = d.offsetWidth, bh = d.offsetHeight;
      var o = { el: d, neg: neg, it: it, lane: lane, x: lane * lw + (lw - bw) / 2 + (Math.random() - 0.5) * Math.max(0, lw - bw - 16) * 0.6, y: -bh, w: bw, h: bh,
        v: 62 + el * 1.5 + Math.random() * 18, cut: 0 };
      d.style.left = o.x + 'px'; d.style.transform = 'translateY(' + o.y + 'px)';
      st.items.push(o);
    }
    function float(x, y, html, cls) {
      var f = document.createElement('div'); f.className = 'zhan-f ' + (cls || ''); f.innerHTML = html; f.style.left = x + 'px'; f.style.top = y + 'px'; field.appendChild(f);
      setTimeout(function () { f.remove(); }, cls === 'gloss' ? 2600 : 1100);
    }
    function cut(o, ang) {
      o.cut = 1; var el = o.el;
      if (!o.neg) el.querySelector('.w').classList.add('hit');
      if (!calm && el.animate) {
        var y = o.h * (0.35 + Math.random() * 0.3), a = el.cloneNode(true), b = el.cloneNode(true);
        [a, b].forEach(function (c) { c.style.transform = 'translateY(' + o.y + 'px)'; field.appendChild(c); });
        a.style.clipPath = 'polygon(0 0,100% 0,100% ' + (y - 8 * ang) + 'px,0 ' + (y + 8 * ang) + 'px)';
        b.style.clipPath = 'polygon(0 ' + (y + 8 * ang) + 'px,100% ' + (y - 8 * ang) + 'px,100% 100%,0 100%)';
        a.animate([{ transform: 'translateY(' + o.y + 'px)', opacity: 1 }, { transform: 'translate(-26px,' + (o.y - 22) + 'px) rotate(-7deg)', opacity: 0 }], { duration: 700, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });
        b.animate([{ transform: 'translateY(' + o.y + 'px)', opacity: 1 }, { transform: 'translate(22px,' + (o.y + 70) + 'px) rotate(6deg)', opacity: 0 }], { duration: 800, easing: 'cubic-bezier(.4,0,.8,.6)', fill: 'forwards' });
        setTimeout(function () { a.remove(); b.remove(); }, 820);
        el.remove();
      } else { el.style.opacity = 0; setTimeout(function () { el.remove(); }, 300); }
      var cx = o.x + o.w / 2, cy = o.y + o.h / 2;
      if (!o.neg) {
        st.combo++; var add = 10 * Math.min(5, 1 + Math.floor(st.combo / 3)); st.score += add; st.hit.push(o.it);
        float(cx, cy, '+' + add + (st.combo >= 3 ? '<small>连斩 ' + st.combo + '</small>' : ''), 'ok'); whoosh(true);
      } else {
        st.combo = 0; st.life--; st.bad.push(o.it); lifeDraw(); whoosh(false);
        float(Math.min(Math.max(cx, 120), st.w - 120), Math.min(Math.max(cy, 110), st.h - 80), '<b>' + o.it.t + '</b>' + esc(Z.g[o.it.t]), 'gloss');
        stage.classList.remove('shake'); void stage.offsetWidth; stage.classList.add('shake');
        if (st.life <= 0) end();
      }
      app.querySelector('#zsc').textContent = st.score;
    }
    // 划：按住拖动，轨迹扫过一句的宽度一半以上才算
    function pt(e) { var b = stage.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top, t: performance.now() }; }
    stage.addEventListener('pointerdown', function (e) { if (!st || st.over || e.target.closest('button')) return; st.down = true; st.trail = [pt(e)]; st.sweep = {}; stage.setPointerCapture(e.pointerId); e.preventDefault(); });
    stage.addEventListener('pointermove', function (e) {
      if (!st || !st.down) return; var p = pt(e), q = st.trail[st.trail.length - 1]; st.trail.push(p);
      var steps = Math.max(1, Math.ceil(Math.hypot(p.x - q.x, p.y - q.y) / 5));
      st.items.forEach(function (o, idx) {
        if (o.cut) return; var sw = st.sweep[idx] || (st.sweep[idx] = { a: 1e9, b: -1e9 });
        for (var s = 0; s <= steps; s++) { var x = q.x + (p.x - q.x) * s / steps, y = q.y + (p.y - q.y) * s / steps; if (x >= o.x && x <= o.x + o.w && y >= o.y && y <= o.y + o.h) { sw.a = Math.min(sw.a, x); sw.b = Math.max(sw.b, x); } }
        if (sw.b - sw.a >= o.w * 0.55) cut(o, (p.y - q.y) / (Math.abs(p.x - q.x) + 1));
      });
    });
    ['pointerup', 'pointercancel'].forEach(function (ev) { stage.addEventListener(ev, function () { if (st) st.down = false; }); });
    keyH = function (e) {
      if (!st || st.over || e.ctrlKey || e.metaKey || e.altKey) return; var n = parseInt(e.key, 10) - 1; if (!(n >= 0 && n < st.lanes)) return;
      var low = null; st.items.forEach(function (o) { if (!o.cut && o.lane === n && o.y > -o.h * 0.4 && (!low || o.y > low.y)) low = o; });
      if (low) { e.preventDefault(); cut(low, 0.2); }
    };
    document.addEventListener('keydown', keyH);
    function tick(now) {
      if (!document.body.contains(stage)) return;
      var dt = Math.min(0.05, (now - st.last) / 1000), el = (now - st.t0) / 1000; st.last = now;
      var left = Math.max(0, 60 - el); app.querySelector('#zt').textContent = Math.ceil(left);
      if (left <= 0) return end();
      if (now >= st.next) { spawn(now); st.next = now + Math.max(620, 1500 - el * 15) * (0.75 + Math.random() * 0.5); }
      st.items = st.items.filter(function (o) {
        if (o.cut) return false;
        o.y += o.v * dt; o.el.style.transform = 'translateY(' + o.y + 'px)';
        if (o.y > st.h) {
          o.el.remove();
          if (o.neg) { st.pass++; st.score += 2; app.querySelector('#zsc').textContent = st.score; }
          else { st.miss.push(o.it); st.combo = 0; float(o.x + o.w / 2, st.h - 30, '漏', 'lou'); }
          return false;
        }
        return true;
      });
      // 墨痕
      g.clearRect(0, 0, st.w, st.h);
      var tr = st.trail = st.trail.filter(function (p) { return now - p.t < 260; });
      for (var i = 1; i < tr.length; i++) {
        var a = 1 - (now - tr[i].t) / 260; g.strokeStyle = 'rgba(230,228,220,' + (a * 0.9) + ')'; g.lineWidth = 1 + a * 7; g.lineCap = 'round';
        g.beginPath(); g.moveTo(tr[i - 1].x, tr[i - 1].y); g.lineTo(tr[i].x, tr[i].y); g.stroke();
      }
      raf = requestAnimationFrame(tick);
    }
    function line(it, neg, k) {
      var d = neg ? Z : HITS[it.k], r = it.r, au = d.a[r[1]], s = r[3], h;
      if (neg) { var p = s.indexOf(it.t); h = esc(s.slice(0, p)) + '<u>' + esc(it.t) + '</u>' + esc(s.slice(p + it.t.length)); } else h = mark(s, r[4]);
      return '<li><span>' + h + (neg ? '<em>' + esc(it.t) + '：' + esc(Z.g[it.t]) + '</em>' : '') + '</span><small>' + C[r[0]].n + (au ? ' · ' + esc(au) : '') + (r[2] ? '《' + esc(r[2].slice(0, 14)) + '》' : '') + '</small></li>';
    }
    function end() {
      if (st.over) return; st.over = true; cancelAnimationFrame(raf); st.down = false; g.clearRect(0, 0, st.w, st.h);
      st.items.forEach(function (o) { o.el.remove(); });
      var nb = st.score > best; if (nb) { best = st.score; try { localStorage.setItem('dgsy-zhan-best', best); } catch (e) {} }
      var tot = st.hit.length + st.miss.length, exN = W.reduce(function (s, w) { return s + (w.excl_n || 0); }, 0);
      var res = document.createElement('div'); res.className = 'zhan-end';
      res.innerHTML = '<div class="zhan-end-top"><p class="tian-sum"><b class="num">' + st.score + '</b> 分' + (nb ? '<small>新的最好成绩</small>' : '') + '</p>' +
        '<p class="zhan-stat"><span>斩中 <b>' + st.hit.length + '</b></span><span>漏掉 <b>' + st.miss.length + '</b></span><span>误斩 <b>' + st.bad.length + '</b></span><span>放过 <b>' + st.pass + '</b></span></p></div>' +
        '<p class="tian-bias">' + (st.bad.length ? '你误斩的 ' + st.bad.length + ' 句，兵器字都不是兵器。程序没有斩它们，是因为排除词表里写着这些词。' : '一句都没有误斩。') +
        (tot ? ' 真写兵器的 ' + tot + ' 句里，你斩中了 ' + st.hit.length + ' 句。' : '') + '</p>' +
        (st.bad.length ? '<h3>斩错的</h3><ol class="tian-list">' + st.bad.map(function (it) { return line(it, true); }).join('') + '</ol>' : '') +
        (st.miss.length ? '<h3>漏掉的</h3><ol class="tian-list">' + st.miss.slice(0, 6).map(function (it) { return line(it, false); }).join('') + '</ol>' : '') +
        '<p class="tian-note">程序比你有耐心，但不比你聪明。它在六部书里按排除词表拦下了 ' + fmt(exN) + ' 处兵器字，可这张表是人写的，也会错：比如“旗枪”多数时候是茶叶，所以被排除了；可“村栅立旗枪”里，它就是真的旗和枪。另一边，程序斩下的句子还没有经过人工核对。这就是为什么本站的数字要当作估计来读。</p>' +
        '<p class="wen-act"><button class="btn" id="zag">再斩一局</button><a href="#/fa">看排除词表</a><a href="#/yan">换个玩法</a></p>';
      app.querySelector('.zhan').insertAdjacentElement('afterend', res);
      cover.hidden = false; cover.querySelector('.zhan-rule').innerHTML = '<b class="ke">斩</b>' + (st.life <= 0 ? '三次误斩，出局。' : '六十秒到。');
      go.textContent = '再来一局'; res.querySelector('#zag').onclick = function () { res.remove(); start(); };
      res.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
      app.querySelectorAll('.zhan-end').forEach(function (x) { if (x !== res) x.remove(); });
    }
  }

  // ---------- 填兵器：真实诗句挖掉兵器字，让人选 ----------
  var keyH = null, TIAN = ['jian', 'dao', 'gong', 'nu', 'ge', 'ji'], OTHER = '剑刀弓弩戈戟箭矢枪矛槊镞铗';
  function viewTian() {
    document.title = '填兵器 · 刀光诗影';
    app.innerHTML = '<div class="wrap" style="padding-top:34px;max-width:900px"><header class="zhang-h"><div class="zhang-n"><small>试一试</small>填</div><h2>这一句里，诗人写的是哪件兵器</h2></header>' +
      '<p>十句真实的诗，每句挖掉一个兵器字。六件里选一件填回去。句子出自唐诗、宋诗、宋词和元曲，填完会告诉你出处。</p>' +
      '<div class="ta tian-stage" id="tg"><p style="color:#9a9e9e">正在取诗句……</p></div>' +
      '<p class="kv" style="margin-top:16px">想换个玩法：<a href="#/zhan">斩句</a>，或者<a href="#/ling/fei">接飞花令</a>。</p></div>';
    window.scrollTo(0, 0);
    var tg = app.querySelector('#tg'), pools = {}, st;
    Promise.all(TIAN.map(loadHits)).then(function () {
      TIAN.forEach(function (k) {
        var ch = WK[k].n;
        pools[k] = HITS[k].r.filter(function (r) {
          if (r[0] < 2 || r[4].length !== 1 || r[4][0][1] !== 1 || r[3][r[4][0][0]] !== ch) return false;
          var body = strip(r[3]), n = 0; if (body.length < 5 || body.length > 14) return false;
          for (var i = 0; i < r[3].length; i++) if (OTHER.indexOf(r[3][i]) >= 0) n++;
          return n === 1 && r[3].split(/[，；：、]/).every(function (seg) { return strip(seg).length <= 7; });
        });
      });
      start();
    }).catch(function () { tg.innerHTML = '<p>诗句没有加载出来，请刷新再试。</p>'; });
    function start() {
      var order = sample(TIAN, 6).concat(sample(TIAN, 4)), seen = {};
      st = { i: 0, qs: order.map(function (k) { var r; do { r = pick(pools[k]); } while (seen[r[3]]); seen[r[3]] = 1; return { k: k, r: r, a: null }; }) };
      ask();
    }
    function marks() { return '<span class="tian-marks" aria-hidden="true">' + st.qs.map(function (q, i) { return '<i class="' + (q.a == null ? (i === st.i ? 'now' : '') : q.a === q.k ? 'y' : 'n') + '"></i>'; }).join('') + '</span>'; }
    function verse(q, open) {
      var r = q.r, p = r[4][0][0], o = '';
      for (var i = 0; i < r[3].length; i++) {
        o += i === p ? (open ? '<span class="hit">' + r[3][i] + '</span>' : '<span class="kong" aria-label="空一字"></span>') : esc(r[3][i]);
        if ('，；：、'.indexOf(r[3][i]) >= 0 && i < r[3].length - 1) o += '<br>';
      }
      return o;
    }
    function src(q) { var d = HITS[q.k], r = q.r, au = d.a[r[1]]; return C[r[0]].n + (au ? ' · ' + esc(au) : '') + (r[2] ? '《' + esc(r[2].slice(0, 16)) + '》' : ''); }
    function ask() {
      var q = st.qs[st.i];
      tg.innerHTML = '<div class="tian-top"><span>第 ' + (st.i + 1) + ' 句，共 ' + st.qs.length + ' 句</span>' + marks() + '</div>' +
        '<div class="tian-mid"><p class="tian-verse" id="tv">' + verse(q, false) + '</p></div>' +
        '<div class="rack six in" id="tr6" role="group" aria-label="选一件兵器填进去">' + TIAN.map(function (k, i) { return '<button data-k="' + k + '">' + ART.svg(k) + '<b>' + WK[k].n + '</b><kbd>' + (i + 1) + '</kbd></button>'; }).join('') + '</div>' +
        '<div class="tian-fb" id="tf" aria-live="polite"><span style="color:#9a9e9e">点一件，或者按数字键 1 到 6。</span></div>';
      tg.querySelector('#tr6').onclick = function (e) { var b = e.target.closest('button'); if (b) answer(b.dataset.k); };
    }
    function answer(k) {
      var q = st.qs[st.i]; if (q.a != null) return; q.a = k;
      tg.querySelectorAll('#tr6 button').forEach(function (b) { b.disabled = true; b.classList.toggle('yes', b.dataset.k === q.k); b.classList.toggle('no', b.dataset.k === k && k !== q.k); });
      tg.querySelector('#tv').innerHTML = verse(q, true);
      tg.querySelector('.tian-top').innerHTML = '<span>第 ' + (st.i + 1) + ' 句，共 ' + st.qs.length + ' 句</span>' + marks();
      var last = st.i === st.qs.length - 1;
      tg.querySelector('#tf').innerHTML = '<p>' + (k === q.k ? '对。' : '诗人写的是' + WK[q.k].n + '，你填的是' + WK[k].n + '。') + '<small>' + src(q) + '</small></p><button class="btn" id="tnx">' + (last ? '看结果' : '下一句') + '</button>';
      var nx = tg.querySelector('#tnx'); nx.onclick = next; nx.focus({ preventScroll: true });
    }
    function next() { if (st.qs[st.i].a == null) return; st.i++; if (st.i >= st.qs.length) end(); else ask(); }
    function end() {
      var right = st.qs.filter(function (q) { return q.a === q.k; }).length, pj = st.qs.filter(function (q) { return q.a === 'jian'; }).length, tj = st.qs.filter(function (q) { return q.k === 'jian'; }).length;
      var bias = pj > tj ? '你有 ' + pj + ' 次填了剑，可这十句里真正写剑的只有 ' + tj + ' 句。拿不准的时候先想到剑，诗人也是这样。' : pj < tj ? '这十句里有 ' + tj + ' 句写剑，你只填了 ' + pj + ' 次。你对剑没有偏爱。' : '你填了 ' + pj + ' 次剑，这十句里写剑的正好是 ' + tj + ' 句。';
      st.i = -1;
      tg.innerHTML = '<div class="tian-top"><span>十句填完</span>' + marks() + '</div>' +
        '<p class="tian-sum"><b class="num">' + right + '</b> / 10</p><p class="tian-bias">' + bias + '</p>' +
        '<ol class="tian-list">' + st.qs.map(function (q) { return '<li class="' + (q.a === q.k ? 'y' : 'n') + '"><span>' + mark(q.r[3], q.r[4]) + (q.a === q.k ? '' : '<em>你填的是' + WK[q.a].n + '</em>') + '</span><small>' + src(q) + '</small></li>'; }).join('') + '</ol>' +
        '<p class="tian-note">这十句是六种兵器轮着抽的，不代表它们在诗里的真实比例。真实的比例差得很远：唐诗里写到剑的有 ' + fmt(WK.jian.by.tang.poems) + ' 篇，写到弩的只有 ' + WK.nu.by.tang.poems + ' 篇。</p>' +
        '<p class="wen-act"><button class="btn" id="tag">再来十句</button><a href="#/">回长卷，看这个落差</a></p>';
      tg.querySelector('#tag').onclick = start; tg.scrollIntoView({ block: 'nearest' });
    }
    keyH = function (e) {
      if (!st || st.i < 0 || e.ctrlKey || e.metaKey || e.altKey) return;
      var q = st.qs[st.i], n = '123456'.indexOf(e.key);
      if (q.a == null && n >= 0) { e.preventDefault(); answer(TIAN[n]); }
    };
    document.addEventListener('keydown', keyH);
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
      '<p class="score" id="ls"></p><p class="kv"><a href="#/yan">换个玩法</a>。诗库只有《诗经》《楚辞》、唐诗、宋诗、宋词和元曲，汉魏六朝和明清的句子接不上。</p></div>';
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
      '<li><b>排除词表也会误伤。</b>“旗枪”多数时候是茶叶（一芽一叶），所以整词排除；但“村栅立旗枪”里它就是真的旗和枪。“剑池”多是苏州虎丘的地名，也有借剑的传说来写剑气的句子。这类词按多数用法处理，少数句子会被错拦。</li>' +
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
    if (keyH) { document.removeEventListener('keydown', keyH); keyH = null; }
    if ((m = h.match(/^#\/pu(?:\/(\w+))?/))) { key = 'pu'; viewPu(m[1]); }
    else if ((m = h.match(/^#\/ren(?:\/([^/?#]+))?/))) { key = 'ren'; var nm = null; try { nm = m[1] ? decodeURIComponent(m[1]) : null; } catch (e) {} viewRen(nm); }
    else if (h.indexOf('#/ling/fei') === 0) { key = 'yan'; viewLing(); }
    else if (h.indexOf('#/ling') === 0) { key = 'yan'; viewTian(); }
    else if (h.indexOf('#/zhan') === 0) { key = 'yan'; viewZhan(); }
    else if (h.indexOf('#/yan') === 0) { key = 'yan'; viewYan(); }
    else if (h.indexOf('#/fa') === 0) { key = 'fa'; viewFa(); }
    else if (h.charAt(1) === '/' || h === '#' || !app.firstChild) { viewJuan(); if (h.charAt(1) !== '/' && h.length > 1) { var t = document.getElementById(h.slice(1)); if (t) t.scrollIntoView(); } else window.scrollTo(0, 0); }
    document.querySelectorAll('.top nav a').forEach(function (a) { a.classList.toggle('on', a.dataset.nav === key); });
  }
  window.addEventListener('hashchange', route);
  route();
})();
