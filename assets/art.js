/* 刀光诗影 · 兵器线描（示意图，仿兵书白描的单线画法，不是文物实测） */
window.DGSY_ART = (function () {
  // 每件画在 200×40 的横幅里，只用线，不填色
  var P = {
    jian: ['M8 20h22', 'M5 20m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0', 'M30 11v18', 'M32 16L178 17.4L195 20L178 22.6L32 24Z', 'M32 20H188'],
    dao: ['M9 20m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0', 'M14 17.5h24v5h-24z', 'M38 12v16', 'M40 15H168Q188 15 195 25H40Z'],
    gong: ['M22 34Q100-16 178 34', 'M22 34q-7-1-10-9', 'M178 34q7-1 10-9', 'M22 34H178', 'M94 9.5v5M106 9.5v5'],
    nu: ['M44 17.5h150v5H44z', 'M62 2Q38 20 62 38', 'M62 2L126 20L62 38', 'M128 22.5v8l-6 3', 'M150 22.5q4 9 14 9', 'M44 20h-8'],
    shi: ['M16 20H176', 'M176 15L196 20L176 25Z', 'M16 20l-9-7h24l9 7', 'M16 20l-9 7h24l9-7'],
    ji: ['M4 20H152', 'M152 16.5L196 20L152 23.5Z', 'M122 20V6Q146 8 152 18', 'M122 6l-6 3', 'M110 17v6'],
    qiang: ['M4 20H158', 'M158 20Q172 11 196 20Q172 29 158 20Z', 'M152 20q-3 8-11 11', 'M149 20q-1 9-8 14', 'M146 20q-6 6-14 7', 'M144 17v6'],
    ge: ['M152 2V38', 'M22 21L122 12H152V28H122Z', 'M152 15h30v11h-30', 'M122 28l8 10h22', 'M134 17v6M142 17v6M166 18.5v4'],
    fu: ['M4 20H148', 'M148 3Q192 20 148 37L138 28V12Z', 'M138 12V28', 'M148 20h10'],
    jia: ['M64 5h72l10 9v22H54V14Z', 'M54 15h92M54 22h92M54 29h92', 'M66 15v7M78 15v7M90 15v7M102 15v7M114 15v7M126 15v7M138 15v7', 'M60 22v7M72 22v7M84 22v7M96 22v7M108 22v7M120 22v7M132 22v7M144 22v7', 'M66 29v7M78 29v7M90 29v7M102 29v7M114 29v7M126 29v7M138 29v7', 'M88 5q12 8 24 0'],
    dun: ['M70 4h60l8 8v16l-38 9l-38-9V12Z', 'M100 20m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0', 'M100 4v10M100 26v11', 'M62 20h32M106 20h32'],
    gou: ['M6 27h24', 'M30 21v12', 'M32 23Q110 31 170 10Q185 5 192 15Q178 12 168 19Q110 41 32 31Z'],
    bi: ['M54 20h26', 'M51 20m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0', 'M80 12v16', 'M82 16L130 17L148 20L130 23L82 24Z']
  };
  function svg(k, cls) {
    var d = P[k] || [];
    return '<svg viewBox="0 0 200 40" role="img" aria-label="线描示意"' + (cls ? ' class="' + cls + '"' : '') + '>' +
      d.map(function (p, i) { return '<path class="draw" style="--len:520;transition-delay:' + (i * 0.12) + 's" d="' + p + '"/>'; }).join('') + '</svg>';
  }
  // 卷首：一柄出鞘的剑
  function sword() {
    return '<svg class="sword" viewBox="0 0 1000 120" role="img" aria-label="一柄出鞘的剑">' +
      '<defs><clipPath id="cp-blade"><path d="M252 48L930 53L985 60L930 67L252 72Z"/></clipPath></defs>' +
      '<g class="hilt"><circle cx="46" cy="60" r="11"/><path d="M57 60h10"/><path d="M67 50h150v20H67z"/>' +
      '<path d="M85 50l12 20M109 50l12 20M133 50l12 20M157 50l12 20M181 50l12 20"/>' +
      '<path d="M217 34q14 26 0 52q22-6 34-14V48q-12-8-34-14z"/></g>' +
      '<path class="blade" d="M252 48L930 53L985 60L930 67L252 72Z"/><path class="blade" d="M252 60H972"/>' +
      '<g clip-path="url(#cp-blade)"><rect class="glint" x="250" y="40" width="46" height="40" transform="skewX(-30)"/></g>' +
      '<g class="sheath"><path d="M254 42H968q22 18 0 36H254Z"/><path d="M300 42v36M330 42v36M900 42v36" fill="none"/></g></svg>';
  }
  return { svg: svg, sword: sword };
})();
