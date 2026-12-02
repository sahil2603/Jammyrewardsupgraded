/* JammmyRewards — Christmas theme runtime (only does anything when <html> has .xmas)
   - WebGL hero: satin ribbons + bokeh, with real refracting glass under the hero cards,
     the snow-globe dome and three swinging baubles
   - snow globe (jar snowman) — click to shake
   - page snowfall from the hand-made flakes, countdown chip, mistletoe, footer snowman
   - inline style="" colours are re-mapped too (modals, rows built in JS) */
(function(){
'use strict';
var H = document.documentElement;
if(!H.classList.contains('xmas')) return;
var LITE = H.classList.contains('xmas-lite'), RM = H.classList.contains('xmas-rm');
var A = 'xmas/';
function $(s, r){ return (r || document).querySelector(s); }
function el(tag, cls, html){ var e = document.createElement(tag); if(cls) e.className = cls; if(html) e.innerHTML = html; return e; }

/* ---------------- inline-style re-colour ----------------
   xmas-skin.css re-colours every stylesheet rule; inline style="" colours (modals, rows built in JS)
   can only be changed on the element, so this mirrors the same colour mapping for them. */
var Recolor = (function(){
  function clamp(x, a, b){ return x < a ? a : x > b ? b : x; }
  function rgb2hls(r, g, b){ var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, h = 0, s = 0, d = mx - mn;
    if(d){ s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; } return [h, l, s]; }
  function hue2(p, q, t){ if(t < 0) t += 1; if(t > 1) t -= 1; if(t < 1/6) return p + (q - p) * 6 * t; if(t < 1/2) return q; if(t < 2/3) return p + (q - p) * (2/3 - t) * 6; return p; }
  function hls2rgb(h, l, s){ if(!s) return [l, l, l]; var q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; return [hue2(p, q, h + 1/3), hue2(p, q, h), hue2(p, q, h - 1/3)]; }
  /* same mapping as xmas-skin.css: old navy/purple -> pine night, purple/pink -> red, blue/cyan -> green, gold stays */
  var BASE = {acc:{red:.55, green:.44, gold:.58}, fg:{red:.62, green:.55, gold:.64}, clip:{red:.6, green:.52, gold:.62}, line:{red:.56, green:.46, gold:.6}, shadow:{red:.52, green:.44, gold:.58}, bg:{red:.48, green:.36, gold:.52}};
  function remap(r, g, b, a, ctx){
    var hls = rgb2hls(r, g, b), h = hls[0], l = hls[1], s = hls[2], chroma = Math.max(r, g, b) - Math.min(r, g, b);
    if(chroma < .2 || l < .16 || l > .9){
      if(l > .6){ var w = hls2rgb(40/360, l, l < .99 ? Math.min(s, .35) : 0); return [w[0], w[1], w[2], a]; }
      if(ctx === 'shadow') return [r, g, b, a];
      var p = hls2rgb(150/360, .085 + l*.85, .6); return [p[0], p[1], p[2], a];
    }
    var d = h * 360, kind = (d >= 40 && d < 68) ? 'gold' : (d >= 68 && d < 250) ? 'green' : 'red';
    if(kind === 'green' && ctx !== 'bg' && ctx !== 'shadow') return [.965, .945, .91, a];      // green accents -> snow white
    var nh = kind === 'gold' ? 43/360 : kind === 'green' ? (d < 175 ? 146 : 150) / 360 : 356/360;
    var ns = kind === 'gold' ? .85 : kind === 'green' ? .55 : .8;
    var base = BASE[ctx][kind], L = clamp(base + (l - .5) * .4, base - .12, base + .12);
    var o = hls2rgb(nh, L, ns); return [o[0], o[1], o[2], a];
  }
  var TOK = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b|rgba?\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+\s*(?:,\s*[\d.]+%?\s*)?\)|\b(?:white|black)\b/g;
  function parse(t){
    if(t[0] === '#'){ t = t.slice(1); if(t.length < 5) t = t.split('').map(function(c){ return c + c; }).join('');
      return [parseInt(t.slice(0, 2), 16) / 255, parseInt(t.slice(2, 4), 16) / 255, parseInt(t.slice(4, 6), 16) / 255, t.length === 8 ? parseInt(t.slice(6, 8), 16) / 255 : 1]; }
    if(t === 'white') return [1, 1, 1, 1]; if(t === 'black') return [0, 0, 0, 1];
    var n = t.match(/[\d.]+%?/g); var a = n.length > 3 ? (n[3].slice(-1) === '%' ? parseFloat(n[3]) / 100 : parseFloat(n[3])) : 1;
    return [n[0] / 255, n[1] / 255, n[2] / 255, a];
  }
  function fmt(c){ var R = Math.round(clamp(c[0], 0, 1) * 255), G = Math.round(clamp(c[1], 0, 1) * 255), B = Math.round(clamp(c[2], 0, 1) * 255);
    return c[3] >= 1 ? 'rgb(' + R + ',' + G + ',' + B + ')' : 'rgba(' + R + ',' + G + ',' + B + ',' + (Math.round(c[3] * 1000) / 1000) + ')'; }
  var MINE = new Set();   /* colours we produced: never map twice (keeps it idempotent when scripts touch style again) */
  function mapVal(v, ctx, keep){ return v.replace(TOK, function(t){ var k = t.replace(/\s+/g, ''); if(MINE.has(k)) return t; var c = parse(t), o = fmt(remap(c[0], c[1], c[2], c[3], ctx, keep)); MINE.add(o); return o; }); }
  function ctxOf(p, clip){
    if(/^(color|fill|-webkit-text-fill-color|caret-color|text-decoration-color|accent-color)$/.test(p)) return 'fg';
    if(/shadow|^filter$/.test(p)) return 'shadow';
    if(/^(border|outline|stroke|column-rule)/.test(p)) return 'line';
    if(/^background/.test(p)) return clip ? 'clip' : 'bg';
    return null;
  }
  var done = new WeakMap();
  function satBg(st){
    var v = st.getPropertyValue('background-color') + ' ' + st.getPropertyValue('background-image'), m = v.match(TOK) || [];
    for(var i = 0; i < m.length; i++){ var c = parse(m[i]), x = rgb2hls(c[0], c[1], c[2]); if(x[2] > .35 && x[1] > .2 && x[1] < .8 && c[3] > .6) return (x[0] * 360 >= 40 && x[0] * 360 < 68) ? 'gold' : true; }
    return false;
  }
  function one(e){
    var st = e.style, raw = e.getAttribute('style'); if(!raw || done.get(e) === raw) return;
    if(raw.indexOf('#') < 0 && raw.indexOf('rgb') < 0 && !/white|black/.test(raw)){ done.set(e, raw); return; }
    if(e.closest('.xm-globe,.xm-baubs,[data-xm-keep]')){ done.set(e, raw); return; }
    var clip = /text/.test(st.getPropertyValue('background-clip') + st.getPropertyValue('-webkit-background-clip')), keep = satBg(st);
    for(var i = st.length - 1; i >= 0; i--){
      var p = st[i], cx = ctxOf(p, clip); if(!cx) continue;
      var v = st.getPropertyValue(p); if(!v || v.indexOf('var(') >= 0 || v.indexOf('url(') >= 0) continue;
      var nv = mapVal(v, cx, cx === 'fg' && keep); if(nv !== v) st.setProperty(p, nv, st.getPropertyPriority(p));
    }
    done.set(e, e.getAttribute('style'));
  }
  function scan(root){
    if(root.nodeType !== 1) return;
    if(root.hasAttribute('style')) one(root);
    var l = root.querySelectorAll('[style]'); for(var i = 0; i < l.length; i++) one(l[i]);
  }
  return {scan:scan, one:one};
})();
(function(){
  var main = document.body; Recolor.scan(main);
  var q = [], pend = false;
  function flush(){ pend = false; if(!H.classList.contains('xmas')){ q = []; return; } var a = q; q = []; for(var i = 0; i < a.length; i++) a[i].isConnected && Recolor.scan(a[i]); }
  new MutationObserver(function(ms){
    for(var i = 0; i < ms.length; i++){
      var m = ms[i];
      if(m.type === 'attributes') q.push(m.target);
      else for(var j = 0; j < m.addedNodes.length; j++) if(m.addedNodes[j].nodeType === 1) q.push(m.addedNodes[j]);
    }
    if(!pend && q.length){ pend = true; (window.queueMicrotask || setTimeout)(flush); }
  }).observe(main, {subtree:true, childList:true, attributes:true, attributeFilter:['style']});
})();

/* ---------------- countdown chip ---------------- */
(function(){
  var tag = document.getElementById('navLiveTag'); if(!tag) return;
  var chip = el('span', 'xm-cd');
  chip.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.2 3.6H13l2.8 4H14l3.6 4.8H13.4V17h-2.8v-2.6H6.4L10 9.6H8.2l2.8-4H9.8z" fill="#13804a"/><rect x="10.6" y="17" width="2.8" height="3.4" rx=".6" fill="#8a4724"/><circle cx="12" cy="2.6" r="1.4" fill="#e0a91a"/><circle cx="10" cy="11.6" r=".9" fill="#d4202c"/><circle cx="14.2" cy="13.4" r=".9" fill="#d4202c"/></svg><span class="xm-cd-n"></span>';
  tag.parentNode.insertBefore(chip, tag.nextSibling);
  function upd(){
    var n = new Date(), y = n.getFullYear(), m = n.getMonth(), d = n.getDate(), txt;
    if(m === 11 && d < 25){
      var days = Math.ceil((new Date(y, 11, 25) - new Date(y, m, d)) / 864e5);
      txt = days === 1 ? '<b>1</b> day<span class="xm-cd-t"> to Christmas</span>' : '<b>' + days + '</b> days<span class="xm-cd-t"> to Christmas</span>';
    } else if(m === 11 && d <= 26) txt = '<b>Merry Christmas!</b>';
    else txt = '<b>Happy New Year!</b>';
    chip.querySelector('.xm-cd-n').innerHTML = txt;
    chip.title = chip.textContent;
  }
  upd(); setInterval(upd, 6e5);
})();

/* ---------------- mistletoe over the login / profile button ---------------- */
(function(){
  var a = document.getElementById('authArea'); if(!a) return;
  var m = el('span', 'xm-mistle');
  m.setAttribute('aria-hidden', 'true');
  m.innerHTML = '<svg viewBox="0 0 46 40"><path d="M23 0v9" stroke="#c99520" stroke-width="1.4"/>'
    + '<path d="M23 10c-8-1-15 3-19 9 7 1 14-2 19-9z" fill="#1d8a52"/><path d="M23 10c8-1 15 3 19 9-7 1-14-2-19-9z" fill="#13804a"/>'
    + '<path d="M23 10c-5 4-7 11-6 18 5-3 7-10 6-18z" fill="#0b5a33"/><path d="M23 10c5 4 7 11 6 18-5-3-7-10-6-18z" fill="#17784a"/>'
    + '<path d="M8 18c5-2 10-4 15-8M38 18c-5-2-10-4-15-8" stroke="#7fd3a4" stroke-width=".7" fill="none" opacity=".7"/>'
    + '<circle cx="20" cy="14" r="2.6" fill="#fff" stroke="#cfd8d3" stroke-width=".6"/><circle cx="25.5" cy="15" r="2.6" fill="#fff" stroke="#cfd8d3" stroke-width=".6"/><circle cx="22.8" cy="18.6" r="2.4" fill="#fff" stroke="#cfd8d3" stroke-width=".6"/>'
    + '<circle cx="19.3" cy="13.2" r=".7" fill="#fff"/><path d="M18 8.5c-3-3-7-2-6 1 1 2 4 1 6-1zM28 8.5c3-3 7-2 6 1-1 2-4 1-6-1z" fill="#d4202c"/><rect x="20.5" y="7" width="5" height="4" rx="1.4" fill="#a3121c"/></svg>';
  a.appendChild(m);
})();

/* ---------------- footer snowman on the drift ---------------- */
(function(){
  var f = document.querySelector('footer'); if(!f) return;
  var s = el('img', 'xm-fman'); s.src = A + 'snowman.webp'; s.alt = ''; s.loading = 'lazy'; s.decoding = 'async';
  f.appendChild(s);
})();

/* ---------------- sprites ---------------- */
var FLAKES = [];
function loadFlakes(cb){
  var n = 0, srcs = ['flake-0', 'flake-1', 'flake-2', 'flake-3', 'flake-4', 'flake-5', 'puff-0', 'puff-1'];
  srcs.forEach(function(s, i){
    var im = new Image(); im.decoding = 'async';
    im.onload = function(){
      /* bake a soft blue-grey shadow once so white flakes read on a white page */
      var S = 72, c = document.createElement('canvas'); c.width = c.height = S + 16;
      var x = c.getContext('2d'); x.shadowColor = 'rgba(40,80,120,.55)'; x.shadowBlur = 5; x.shadowOffsetY = 1.5;
      var r = Math.min(S / im.width, S / im.height); x.drawImage(im, 8 + (S - im.width * r) / 2, 8 + (S - im.height * r) / 2, im.width * r, im.height * r);
      FLAKES[i] = {c:c, puff:i >= 6};
      if(++n === srcs.length && cb) cb();
    };
    im.onerror = function(){ if(++n === srcs.length && cb) cb(); };
    im.src = A + s + '.webp';
  });
}

/* ---------------- page snowfall ---------------- */
function startSnow(){
  if(RM) return;
  var cv = el('canvas', 'xm-snow'); cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv);
  var cx = cv.getContext('2d'), W = 0, Hh = 0, dpr = 1, parts = [], N = LITE ? 16 : 34, last = 0, run = true, fc = 0, quiet = false, gp = document.getElementById('gmPlay');
  function size(){ dpr = 1; W = innerWidth; Hh = innerHeight; cv.width = W * dpr; cv.height = Hh * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  function mk(top){
    var fl = FLAKES.filter(Boolean); var f = fl[(Math.random() * fl.length) | 0];
    var z = Math.random();
    return {f:f, x:Math.random() * W, y:top ? -30 : Math.random() * Hh, s:(f && f.puff ? 10 : 9) + z * (LITE ? 14 : 18), v:18 + z * 34, w:Math.random() * 6.28, ws:.6 + Math.random(), r:Math.random() * 6.28, rs:(Math.random() - .5) * .9, a:.55 + z * .45};
  }
  size(); addEventListener('resize', size);
  for(var i = 0; i < N; i++) parts.push(mk(false));
  document.addEventListener('visibilitychange', function(){ run = !document.hidden; if(run){ last = 0; requestAnimationFrame(tick); } });
  function tick(t){
    if(!run) return;
    var dt = last ? Math.min(.05, (t - last) / 1000) : .016; last = t;
    cx.clearRect(0, 0, W, Hh);
    /* no snow over a running game */
    if(!(fc++ % 20)) quiet = !!(gp && !gp.hidden && gp.offsetParent);
    if(quiet){ requestAnimationFrame(tick); return; }
    for(var i = 0; i < parts.length; i++){
      var p = parts[i]; if(!p.f) { parts[i] = mk(true); continue; }
      p.y += p.v * dt; p.w += p.ws * dt; p.x += Math.sin(p.w) * 14 * dt; p.r += p.rs * dt;
      if(p.y > Hh + 30){ parts[i] = mk(true); continue; }
      cx.globalAlpha = p.a; cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r);
      var s = p.s * 1.22; cx.drawImage(p.f.c, -s / 2, -s / 2, s, s); cx.restore();
    }
    cx.globalAlpha = 1;
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

/* a glass bauble drawn as vector art, so it stays razor sharp at any size or screen density */
function baubleSVG(c, k, band){
  var hx = function(v){ return ('0' + Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16)).slice(-2); };
  var mix = function(t, w){ return '#' + c.map(function(v){ return hx(v + (t - v) * w); }).join(''); };
  var id = 'xb' + k, lite = mix(1, .45), mid = mix(1, .08), dark = mix(0, .62), deep = mix(0, .82);
  return '<svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true"><defs>'
    + '<radialGradient id="' + id + 'b" cx="36%" cy="30%" r="78%"><stop offset="0" stop-color="' + lite + '"/><stop offset=".38" stop-color="' + mid + '"/><stop offset=".8" stop-color="' + dark + '"/><stop offset="1" stop-color="' + deep + '"/></radialGradient>'
    + '<radialGradient id="' + id + 'r" cx="70%" cy="82%" r="45%"><stop offset="0" stop-color="' + lite + '" stop-opacity=".55"/><stop offset="1" stop-color="' + lite + '" stop-opacity="0"/></radialGradient>'
    + '<filter id="' + id + 'f" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2"/></filter>'
    + '<clipPath id="' + id + 'c"><circle cx="50" cy="50" r="48"/></clipPath>'
    + '<pattern id="' + id + 'g" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".9" fill="#ffe7a3"/><circle cx="3" cy="3" r=".6" fill="#fff6d6"/></pattern></defs>'
    + '<circle cx="50" cy="50" r="48" fill="url(#' + id + 'b)"/>'
    + '<g clip-path="url(#' + id + 'c)">'
    + (band ? '<path d="M-2 44 Q50 60 102 44 L102 56 Q50 72 -2 56Z" fill="#c99520"/><path d="M-2 44 Q50 60 102 44 L102 56 Q50 72 -2 56Z" fill="url(#' + id + 'g)" opacity=".85"/><path d="M-2 44 Q50 60 102 44" stroke="#fff1c2" stroke-width=".8" fill="none" opacity=".8"/>' : '')
    + '<circle cx="50" cy="50" r="48" fill="url(#' + id + 'r)"/>'
    + '<ellipse cx="33" cy="27" rx="17" ry="10" transform="rotate(-32 33 27)" fill="#fff" opacity=".5" filter="url(#' + id + 'f)"/>'
    + '<rect x="62" y="20" width="9" height="13" rx="3" transform="rotate(18 66 26)" fill="#fff" opacity=".28"/>'
    + '<circle cx="29" cy="23" r="3.6" fill="#fff" opacity=".95"/><circle cx="36" cy="18" r="1.4" fill="#fff" opacity=".8"/>'
    + '<circle cx="50" cy="50" r="47" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="1.2"/></g></svg>';
}

/* ---------------- snow globe + baubles (DOM) ---------------- */
var globe = null, dome = null, glassEls = [], ballEls = [];
(function(){
  var stage = $('#hxStage .hx-stage-par'); if(!stage) return;
  H.classList.add('xm-globe-on');
  globe = el('div', 'xm-globe');
  globe.setAttribute('role', 'button'); globe.setAttribute('tabindex', '0'); globe.setAttribute('aria-label', 'Snow globe: tap to shake');
  globe.innerHTML = '<div class="xm-dome"><div class="xm-dome-fb"></div><img class="xm-man" src="' + A + 'snowman.webp" alt="Jammmy the jar snowman" decoding="async" fetchpriority="high"><canvas class="xm-inner"></canvas><div class="xm-shine"></div></div>'
    + '<img class="xm-base" src="' + A + 'globe-base.webp" alt="" decoding="async"><span class="xm-plaque">MERRY JAMMMAS</span>';
  stage.appendChild(globe);
  dome = globe.querySelector('.xm-dome');
  glassEls.push({el:dome, kind:1, tint:[1, 1, 1], str:1});

  var hero = $('#hxHero .hx-hero-bg');
  if(hero){
    var wrap = el('div', 'xm-baubs'); wrap.setAttribute('aria-hidden', 'true');
    var B = LITE
      ? [{l:'5%', len:34, d:42, c:[.83, .13, .17], a:4, sw:5.2, dl:-1}, {l:'88%', len:58, d:38, c:[.86, .88, .9], a:5, sw:6, dl:-3}]
      : [{l:'4%', len:120, d:70, c:[.86, .1, .16], a:4, sw:5.6, dl:-1, band:1}, {l:'11.5%', len:28, d:46, c:[.85, .62, .14], a:6, sw:6.4, dl:-2.6},
         {l:'88.5%', len:22, d:54, c:[.86, .88, .9], a:5, sw:6, dl:-3.4, band:1}, {l:'96%', len:90, d:48, c:[.86, .1, .16], a:6, sw:5, dl:-.4}];
    B.forEach(function(b){
      var d = el('div', 'xm-bb'); d.style.left = b.l; d.style.setProperty('--len', (b.len + 70) + 'px'); d.style.setProperty('--d', b.d + 'px');
      d.style.setProperty('--a', b.a + 'deg'); d.style.setProperty('--sw', b.sw + 's'); d.style.setProperty('--dl', b.dl + 's');
      d.style.setProperty('--bc', 'rgb(' + b.c.map(function(v){ return Math.round(v * 255); }).join(',') + ')');
      d.style.marginLeft = (-b.d / 2) + 'px';
      d.innerHTML = '<i></i><b></b><span class="xm-ball">' + baubleSVG(b.c, wrap.children.length, b.band) + '</span>';
      wrap.appendChild(d);
    });
    hero.appendChild(wrap);
  }
  document.querySelectorAll('#hxHero .hx-fc, #hxHero .hx-code').forEach(function(e){ glassEls.push({el:e, kind:0, tint:[1, 1, 1], str:1}); });
})();

/* ---------------- snow inside the globe ---------------- */
var globeSnow = null;
function startGlobeSnow(){
  if(!dome) return;
  var cv = dome.querySelector('.xm-inner'), cx = cv.getContext('2d'), S = 0, P = [], N = LITE ? 46 : 80, energy = 0, last = 0, vis = true;
  function size(){ var r = dome.getBoundingClientRect(); var d = Math.min(window.devicePixelRatio || 1, 2); S = r.width; cv.width = S * d; cv.height = S * d; cx.setTransform(d, 0, 0, d, 0, 0); }
  function seed(){ P = []; for(var i = 0; i < N; i++) P.push({x:Math.random(), y:.55 + Math.random() * .45, vx:0, vy:0, r:.006 + Math.random() * .011, a:.75 + Math.random() * .25, settled:Math.random() < .7}); }
  function shake(){
    energy = 1;
    P.forEach(function(p){ p.settled = false; p.vx = (Math.random() - .5) * 1.6; p.vy = -(.5 + Math.random() * 1.3); });
    globe.classList.remove('shake'); void globe.offsetWidth; globe.classList.add('shake');
    clearTimeout(shake._t); shake._t = setTimeout(function(){ globe.classList.remove('shake'); }, 750);
  }
  globe.addEventListener('animationend', function(e){ if(e.animationName === 'xmShake') globe.classList.remove('shake'); });
  globe.addEventListener('click', shake);
  globe.addEventListener('keydown', function(e){ if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); shake(); } });
  size(); seed(); addEventListener('resize', size);
  if('IntersectionObserver' in window) new IntersectionObserver(function(es){ vis = es[0].isIntersecting; if(vis){ last = 0; requestAnimationFrame(tick); } }).observe(dome);
  function tick(t){
    if(!vis || document.hidden){ return; }
    var dt = last ? Math.min(.05, (t - last) / 1000) : .016; last = t;
    energy = Math.max(0, energy - dt * .28);
    cx.clearRect(0, 0, S, S);
    for(var i = 0; i < P.length; i++){
      var p = P[i];
      if(!p.settled){
        var swirl = energy * 1.4;
        var dx = p.x - .5, dy = p.y - .5;
        p.vx += (-dy * swirl - p.vx * 1.2) * dt + (Math.random() - .5) * .3 * dt;
        p.vy += (dx * swirl + .09 - p.vy * 1.2) * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        var rr = Math.hypot(p.x - .5, p.y - .5);
        if(rr > .47){ p.x = .5 + (p.x - .5) / rr * .47; p.y = .5 + (p.y - .5) / rr * .47; p.vx *= -.3; p.vy *= -.3; }
        if(p.y > .9 - Math.abs(p.x - .5) * .25 && energy < .25){ p.settled = true; }
      }
      cx.globalAlpha = p.a;
      cx.beginPath(); cx.arc(p.x * S, p.y * S, p.r * S, 0, 6.283);
      cx.fillStyle = '#fff'; cx.fill();
      cx.lineWidth = .6; cx.strokeStyle = 'rgba(90,130,170,.45)'; cx.stroke();
    }
    cx.globalAlpha = 1;
    if(!RM) requestAnimationFrame(tick);
  }
  /* idle: a slow drift so it's never fully still */
  setInterval(function(){ if(!RM && energy < .05){ P.forEach(function(p){ if(Math.random() < .12){ p.settled = false; p.vy = -.05 - Math.random() * .12; p.vx = (Math.random() - .5) * .1; } }); } }, 2600);
  requestAnimationFrame(tick);
  globeSnow = {shake:shake};
  /* one gentle shake once the hero has animated in */
  if(!RM) setTimeout(function(){ if(globe.getBoundingClientRect().top < innerHeight) shake(); }, 1600);
}

/* ---------------- WebGL hero: scene + real glass ---------------- */
function startGL(){
  var host = $('#hxHero .hx-hero-bg'); if(!host) return false;
  var cv = el('canvas', 'xm-gl'); cv.setAttribute('aria-hidden', 'true');
  host.insertBefore(cv, host.firstChild);
  var gl = null;
  try{ gl = cv.getContext('webgl', {antialias:false, alpha:false, premultipliedAlpha:false, powerPreference:'low-power'}); }catch(e){}
  if(!gl){ cv.remove(); return false; }
  var MAXG = 8;
  var VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var FS = [
    'precision highp float;',
    'uniform vec2 R;uniform float T;uniform float S;uniform float YB;uniform vec4 BK[10];uniform vec3 BC[10];',
    'uniform vec4 G[' + MAXG + '];uniform vec4 K[' + MAXG + '];uniform vec3 C[' + MAXG + '];uniform int N;',
    'float h1(float n){return fract(sin(n*127.1)*43758.5453);}',
    /* satin ribbon: returns colour premultiplied in rgb, coverage in a */
    'vec4 ribbon(vec2 q,float yc,float amp,float fr,float sp,float ph,float w,vec3 base){',
    '  float y=yc+amp*sin(q.x*fr+T*sp+ph)+amp*.35*sin(q.x*fr*2.3-T*sp*.7+ph*1.7);',
    '  float dy=amp*fr*cos(q.x*fr+T*sp+ph);',
    '  float tw=.55+.45*cos(q.x*fr*.5+T*sp*.4+ph);', /* twist: ribbon gets narrower where it turns */
    '  float ww=w*(.35+.65*abs(tw));',
    '  float d=(q.y-y)/ww;',
    '  float m=smoothstep(1.,.86,abs(d));',
    '  float sh=.62+.38*tw*(1.-d*d)+.18*dy;',
    '  vec3 c=base*sh;',
    '  c+=vec3(1.)*pow(max(0.,1.-abs(d+.25*tw)),18.)*.55*abs(tw);', /* satin sheen */
    '  c=mix(c,base*.45,smoothstep(.55,1.,abs(d))*.6);',
    '  return vec4(c,m);}',
    'vec3 scene(vec2 q){', /* q: px, y down */
    '  vec2 u=q/R;',
    '  vec3 col=mix(vec3(.06,.25,.155),vec3(.04,.18,.11),u.y);',
    '  col+=vec3(.28,.04,.06)*smoothstep(.8,0.,distance(u*vec2(R.x/R.y,1.),vec2(.88*R.x/R.y,.05)))*.45;',
    '  col+=vec3(.06,.08,.07)*smoothstep(.9,0.,distance(u*vec2(R.x/R.y,1.),vec2(.08*R.x/R.y,1.)))*.5;',
    /* bokeh (positions computed on the CPU) */
    '  for(int i=0;i<10;i++){',
    '    vec4 b=BK[i];float d=length((u-b.xy)*vec2(R.x/R.y,1.));',
    '    col+=BC[i]*smoothstep(b.z,b.z*.4,d)*b.w*.9;}',
    /* ribbons */
    '  float band=YB*R.y;',
    '  vec4 r1=ribbon(q,band,R.y*.035,4.6/R.x,.35,0.,R.y*.032,vec3(.86,.12,.17));',
    '  vec4 r2=ribbon(q,band+R.y*.05,R.y*.03,3.3/R.x,-.28,2.1,R.y*.018,vec3(.93,.91,.88));',
    '  vec4 r3=ribbon(q,band-R.y*.04,R.y*.045,2.6/R.x,.22,4.,R.y*.011,vec3(.9,.68,.18));',
    '  float fade=smoothstep(.0,.16,u.x)*smoothstep(1.,.84,u.x);',
    '  col=mix(col,r3.rgb,r3.a*.9*fade);col=mix(col,r2.rgb,r2.a*fade);col=mix(col,r1.rgb,r1.a*fade);',
    '  return col;}',
    'float sdBox(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}',
    'void main(){',
    '  vec2 q=vec2(gl_FragCoord.x,R.y*S-gl_FragCoord.y)/S;', /* css px, y down */
    '  vec3 col=vec3(0.);bool hit=false;float shade=1.;',
    '  for(int i=0;i<' + MAXG + ';i++){ if(i>=N) break;',
    '    vec4 g=G[i];vec4 k=K[i];vec2 c=g.xy+g.zw*.5;',
    '    if(k.y<.5){', /* rounded panel */
    '      vec2 p=q-c;float d=sdBox(p,g.zw*.5,k.x);',
    '      if(d<0.){',
    '        float e=.5;vec2 n=normalize(vec2(sdBox(p+vec2(e,0.),g.zw*.5,k.x)-sdBox(p-vec2(e,0.),g.zw*.5,k.x),sdBox(p+vec2(0.,e),g.zw*.5,k.x)-sdBox(p-vec2(0.,e),g.zw*.5,k.x))+1e-5);',
    '        float bev=14.;float t=clamp(-d/bev,0.,1.);float b=1.-t;',
    '        vec2 off=-n*b*b*bev*1.6 - p*.05;',
    '        vec2 o2=q+off;vec3 s=scene(o2)*.5+scene(o2+vec2(5.,3.)-off*.12)*.25+scene(o2+vec2(-4.,-5.)+off*.12)*.25;',
    '        s=mix(s,vec3(.55,.68,.62),.16)+vec3(.035);',
    '        float rim=pow(b,5.);float L=dot(n,normalize(vec2(-.6,-.8)));',
    '        s+=vec3(1.)*rim*(.25+.55*max(L,0.));s-=vec3(.02)*rim*max(-L,0.);',
    '        col=s;hit=true;break;',
    '      } else { shade*=1.-.35*exp(-max(d-2.,0.)/14.)*smoothstep(-20.,30.,q.y-c.y); }',
    '    } else {', /* sphere: dome (1) or bauble (2) */
    '      float Rr=g.z*.5;vec2 p=(q-c)/Rr;float r2=dot(p,p);',
    '      if(r2<1.){',
    '        float z=sqrt(1.-r2);',
    '        vec2 sp=c-p*Rr*(.35+.4*z);', /* inverted lens, like a real ball */
    '        vec3 s=vec3(scene(sp+vec2(2.,0.)).r,scene(sp).g,scene(sp-vec2(2.,0.)).b);',
    '        float fr=pow(1.-z,2.5);',
    '        if(k.y>1.5){ s=mix(s*C[i],C[i]*.9,.55); s=mix(s,C[i]*.35,fr*.8); }',
    '        else { s=mix(s,vec3(.93,.96,1.),.18); s=mix(s,vec3(.72,.82,.92),fr*.7); }',
    '        float sp1=pow(max(0.,1.-length(p-vec2(-.38,-.42))/.28),2.);',
    '        float sp2=pow(max(0.,1.-length(p-vec2(.42,.36))/.18),3.)*.5;',
    '        s+=vec3(1.)*(sp1*.9+sp2);',
    '        s+=vec3(1.)*smoothstep(.86,.98,sqrt(r2))*.25;',
    '        float aa=smoothstep(1.,.97,sqrt(r2));',
    '        col=aa>.99?s:mix(scene(q),s,aa);hit=true;break;',
    '      } else { float dd=sqrt(r2)-1.; shade*=1.-.12*exp(-dd*6.)*smoothstep(-.4,1.,p.y); }',
    '    }',
    '  }',
    '  if(!hit) col=scene(q)*shade;',
    '  gl_FragColor=vec4(col,1.);',
    '}'
  ].join('\n');
  function sh(t, s){ var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if(!gl.getShaderParameter(o, gl.COMPILE_STATUS)){ console.warn('xmas gl', gl.getShaderInfoLog(o)); return null; } return o; }
  var vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
  if(!vs || !fs){ cv.remove(); return false; }
  var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
  if(!gl.getProgramParameter(pr, gl.LINK_STATUS)){ cv.remove(); return false; }
  gl.useProgram(pr);
  var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var lp = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
  var uBK = gl.getUniformLocation(pr, 'BK'), uBC = gl.getUniformLocation(pr, 'BC'), bk = new Float32Array(40), bc = new Float32Array(30);
  function hh(n){ var x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }
  for(var bi = 0; bi < 10; bi++){ var kk = hh(bi + 5), col3 = kk < .4 ? [.07, .55, .3] : kk < .75 ? [.93, .72, .2] : [.86, .15, .2]; bc[bi * 3] = col3[0]; bc[bi * 3 + 1] = col3[1]; bc[bi * 3 + 2] = col3[2]; }
  var uYB = gl.getUniformLocation(pr, 'YB'), uR = gl.getUniformLocation(pr, 'R'), uT = gl.getUniformLocation(pr, 'T'), uS = gl.getUniformLocation(pr, 'S'),
      uG = gl.getUniformLocation(pr, 'G'), uK = gl.getUniformLocation(pr, 'K'), uC = gl.getUniformLocation(pr, 'C'), uN = gl.getUniformLocation(pr, 'N');
  var scale = LITE ? .55 : .8, Wc = 0, Hc = 0, MAXPX = LITE ? 2.6e5 : 7e5;
  var gA = new Float32Array(MAXG * 4), kA = new Float32Array(MAXG * 4), cA = new Float32Array(MAXG * 3);
  function size(){
    var r = cv.getBoundingClientRect(), sc = Math.min(scale, Math.sqrt(MAXPX / Math.max(1, r.width * r.height)));
    Wc = Math.max(1, Math.round(r.width * sc)); Hc = Math.max(1, Math.round(r.height * sc));
    if(cv.width !== Wc || cv.height !== Hc){ cv.width = Wc; cv.height = Hc; gl.viewport(0, 0, Wc, Hc); }
  }
  var vis = true, t0 = performance.now(), frames = 0, slow = 0, lastT = 0;
  if('IntersectionObserver' in window) new IntersectionObserver(function(es){ vis = es[0].isIntersecting; if(vis) requestAnimationFrame(draw); }).observe(cv);
  document.addEventListener('visibilitychange', function(){ if(!document.hidden) requestAnimationFrame(draw); });
  var odd = false;
  function draw(now){
    if(!vis || document.hidden) return;
    odd = !odd; if(odd && !RM && now - lastT < 25){ requestAnimationFrame(draw); return; }   /* ~30 fps is plenty for slow ribbons */
    var home = document.getElementById('home'); if(home && !home.classList.contains('show')){ setTimeout(function(){ requestAnimationFrame(draw); }, 400); return; }
    /* drop resolution if the device can't keep up */
    if(lastT){ var dt = now - lastT; if(dt > 52) slow++; else slow = Math.max(0, slow - .5); if(slow > 20 && scale > .35){ scale = Math.max(.35, scale * .8); MAXPX *= .7; slow = 0; } }
    lastT = now;
    size();
    var cr = cv.getBoundingClientRect(), n = 0;
    for(var i = 0; i < glassEls.length && n < MAXG; i++){
      var g = glassEls[i], r = g.el.getBoundingClientRect();
      if(!r.width || !r.height) continue;
      var w = r.width, h = r.height, x = r.left - cr.left, y = r.top - cr.top;
      if(g.kind) { var d = Math.min(w, h); x += (w - d) / 2; y += (h - d) / 2; w = h = d; }
      gA[n * 4] = x; gA[n * 4 + 1] = y; gA[n * 4 + 2] = w; gA[n * 4 + 3] = h;
      var rad = g.kind ? w / 2 : parseFloat(getComputedStyle(g.el).borderTopLeftRadius) || 14;
      kA[n * 4] = Math.min(rad, Math.min(w, h) / 2); kA[n * 4 + 1] = g.kind; kA[n * 4 + 2] = 0; kA[n * 4 + 3] = 0;
      cA[n * 3] = g.tint[0]; cA[n * 3 + 1] = g.tint[1]; cA[n * 3 + 2] = g.tint[2];
      n++;
    }
    /* ribbons run behind the globe + glass cards */
    var st = document.getElementById('hxStage'), yb = .55;
    if(st){ var sr = st.getBoundingClientRect(); yb = (sr.top + sr.height * .55 - cr.top) / cr.height; }
    gl.uniform1f(uYB, yb);
    var tt = RM ? 3 : (now - t0) / 1000;
    for(var bi = 0; bi < 10; bi++){
      var y0 = hh(bi + 7.3) - tt * (.006 + .01 * hh(bi + 3)); y0 -= Math.floor(y0);
      bk[bi * 4] = hh(bi + 1) + .02 * Math.sin(tt * .3 + bi); bk[bi * 4 + 1] = y0;
      bk[bi * 4 + 2] = (.006 + .022 * hh(bi + 11)) * Math.max(cr.width, cr.height) / cr.height;
      bk[bi * 4 + 3] = (.16 + .16 * hh(bi + 9)) * (.6 + .4 * Math.sin(tt * .8 + bi * 1.7));
    }
    gl.uniform4fv(uBK, bk); gl.uniform3fv(uBC, bc);
    gl.uniform2f(uR, cr.width, cr.height); gl.uniform1f(uS, Wc / cr.width); gl.uniform1f(uT, RM ? 3 : (now - t0) / 1000);
    gl.uniform4fv(uG, gA); gl.uniform4fv(uK, kA); gl.uniform3fv(uC, cA); gl.uniform1i(uN, n);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if(!RM) requestAnimationFrame(draw);
  }
  cv.addEventListener('webglcontextlost', function(e){ e.preventDefault(); vis = false; H.classList.remove('xm-gl-on'); H.classList.add('xm-nogl'); cv.remove(); });
  H.classList.add('xm-gl-on');
  requestAnimationFrame(draw);
  if(RM){ addEventListener('resize', function(){ requestAnimationFrame(draw); }); setTimeout(function(){ requestAnimationFrame(draw); }, 1500); }
  return true;
}

/* ---------------- page change: frost & shatter ----------------
   Frost grows in from the corners, the page swaps underneath, the ice cracks out from the
   snowman and the shards fall away to show the new page. ~1.1 s, plays once per page change. */
(function(){
  if(RM || typeof window.showPage !== 'function') return;
  var armed = false; addEventListener('load', function(){ setTimeout(function(){ armed = true; }, 900); });
  var orig = window.showPage, busy = false, queued = null, tex = null, texKey = '', manImg = new Image(), flk = [];
  manImg.src = A + 'snowman.webp';
  ['flake-0', 'flake-1', 'flake-2', 'flake-3', 'flake-4', 'flake-5'].forEach(function(n){ var im = new Image(); im.src = A + n + '.webp'; flk.push(im); });
  function dims(){ var d = Math.min(window.devicePixelRatio || 1, LITE ? 1.5 : 2); return {w:innerWidth, h:innerHeight, d:d}; }
  function rnd(seed){ return function(){ seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  function buildTex(){
    var D = dims(), key = D.w + 'x' + D.h + '@' + D.d; if(tex && texKey === key) return tex;
    var c = document.createElement('canvas'); c.width = Math.round(D.w * D.d); c.height = Math.round(D.h * D.d);
    var x = c.getContext('2d'); x.scale(D.d, D.d);
    var g = x.createLinearGradient(0, 0, D.w * .3, D.h); g.addColorStop(0, '#f4f9fd'); g.addColorStop(.55, '#e3eef8'); g.addColorStop(1, '#d3e4f2');
    x.fillStyle = g; x.fillRect(0, 0, D.w, D.h);
    var r = rnd(7), n = Math.round(D.w * D.h / (LITE ? 2600 : 1900)), ok = flk.filter(function(i){ return i.complete && i.naturalWidth; });
    for(var i = 0; i < n && ok.length; i++){
      var im = ok[i % ok.length], s = 10 + r() * r() * 70;
      x.save(); x.globalAlpha = .25 + r() * .6; x.translate(r() * D.w, r() * D.h); x.rotate(r() * 6.283);
      x.drawImage(im, -s / 2, -s / 2 * im.naturalHeight / im.naturalWidth, s, s * im.naturalHeight / im.naturalWidth); x.restore();
    }
    var v = x.createRadialGradient(D.w / 2, D.h / 2, Math.min(D.w, D.h) * .2, D.w / 2, D.h / 2, Math.max(D.w, D.h) * .75);
    v.addColorStop(0, 'rgba(255,255,255,.35)'); v.addColorStop(1, 'rgba(160,195,225,.35)'); x.fillStyle = v; x.fillRect(0, 0, D.w, D.h);
    tex = c; texKey = key; return c;
  }
  /* warm the texture when the browser is idle so the first click is instant */
  (window.requestIdleCallback || function(f){ setTimeout(f, 1500); })(function(){ setTimeout(buildTex, 400); });

  function crackGeo(W, Hh, cx, cy){
    var r = rnd(Math.floor(Math.random() * 1e6) + 1), N = 13, diag = Math.hypot(W, Hh), rings = [0, .07, .17, .32, .52, .8, 1.25], rays = [];
    var a0 = r() * 6.283;
    for(var i = 0; i < N; i++){
      var a = a0 + i / N * 6.283 + (r() - .5) * .25, pts = [];
      for(var j = 0; j < rings.length; j++){ var aj = a + (j ? (r() - .5) * .16 : 0), rr = rings[j] * diag * (j ? .9 + r() * .2 : 0); pts.push([cx + Math.cos(aj) * rr, cy + Math.sin(aj) * rr]); }
      rays.push(pts);
    }
    var shards = [];
    for(var i = 0; i < N; i++){
      var A1 = rays[i], B1 = rays[(i + 1) % N];
      for(var j = 0; j < rings.length - 1; j++){
        var poly = j ? [A1[j], A1[j + 1], B1[j + 1], B1[j]] : [A1[0], A1[1], B1[1]];
        shards.push({poly:poly, ring:j});
      }
    }
    return {rays:rays, shards:shards};
  }
  function play(id){
    busy = true;
    var D = dims(), W = D.w, Hh = D.h, cv = document.createElement('canvas');
    cv.className = 'xm-shatter'; cv.width = Math.round(W * D.d); cv.height = Math.round(Hh * D.d);
    cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv);
    var x = cv.getContext('2d'); x.scale(D.d, D.d);
    var T = buildTex(), cx = W / 2, cy = Hh * .5, diag = Math.hypot(W, Hh), geo = crackGeo(W, Hh, cx, cy), t0 = null, swapped = false, parts = null;
    var GROW = 300, CRACK = 170, FALL = 520, manS = Math.min(W, Hh) * .26;
    function drawCracks(k){
      x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
      geo.rays.forEach(function(pts){
        x.beginPath(); x.moveTo(pts[0][0], pts[0][1]);
        var total = pts.length - 1, upto = k * total;
        for(var j = 1; j <= total && j - 1 < upto; j++){ var f = Math.min(1, upto - (j - 1)), p0 = pts[j - 1], p1 = pts[j]; x.lineTo(p0[0] + (p1[0] - p0[0]) * f, p0[1] + (p1[1] - p0[1]) * f); }
        x.strokeStyle = 'rgba(110,150,190,.55)'; x.lineWidth = 3.2; x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = 1.6; x.stroke();
      });
      x.restore();
    }
    function drawMan(scale, alpha){
      if(!manImg.complete || !manImg.naturalWidth) return;
      var w = manS * scale, h = w * manImg.naturalHeight / manImg.naturalWidth;
      x.save(); x.globalAlpha = alpha; x.shadowColor = 'rgba(60,90,130,.35)'; x.shadowBlur = 18; x.shadowOffsetY = 8;
      x.drawImage(manImg, cx - w / 2, cy - h / 2, w, h); x.restore();
    }
    function makeParts(){
      /* bake each shard once (frost + cracks) into its own little canvas */
      parts = geo.shards.map(function(sh){
        var xs = sh.poly.map(function(p){ return p[0]; }), ys = sh.poly.map(function(p){ return p[1]; });
        var bx = Math.max(-2, Math.min.apply(null, xs)), by = Math.max(-2, Math.min.apply(null, ys)), ex = Math.min(W + 2, Math.max.apply(null, xs)), ey = Math.min(Hh + 2, Math.max.apply(null, ys));
        if(ex - bx < 2 || ey - by < 2) return null;
        var c = document.createElement('canvas'); c.width = Math.ceil((ex - bx) * D.d); c.height = Math.ceil((ey - by) * D.d);
        var g = c.getContext('2d'); g.scale(D.d, D.d); g.translate(-bx, -by);
        g.beginPath(); sh.poly.forEach(function(p, i){ i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.closePath(); g.clip();
        g.drawImage(T, 0, 0, W, Hh);
        g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 2.2; g.stroke();
        var mx = (bx + ex) / 2, my = (by + ey) / 2, dx = mx - cx, dy = my - cy, dl = Math.hypot(dx, dy) || 1;
        var sp = 160 + Math.random() * 340 + dl * .35;
        return {c:c, x:bx, y:by, w:ex - bx, h:ey - by, mx:mx, my:my, vx:dx / dl * sp + (Math.random() - .5) * 80, vy:dy / dl * sp * .6 - 140 - Math.random() * 160,
                vr:(Math.random() - .5) * 5, delay:sh.ring * 26 + Math.random() * 50};
      }).filter(Boolean);
    }
    function frame(now){
      if(t0 === null) t0 = now;
      var t = (now - t0) / (window.__xmSlow || 1); x.clearRect(0, 0, W, Hh);
      if(t < GROW){
        var k = t / GROW, e = k * k * (3 - 2 * k), R = e * diag * .95;
        x.save();
        [[0, 0], [W, 0], [0, Hh], [W, Hh]].forEach(function(p){
          var g = x.createRadialGradient(p[0], p[1], R * .55, p[0], p[1], R + 1); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
          x.fillStyle = g; x.fillRect(0, 0, W, Hh);
        });
        x.globalCompositeOperation = 'source-in'; x.drawImage(T, 0, 0, W, Hh); x.restore();
        requestAnimationFrame(frame); return;
      }
      if(!swapped){ swapped = true; try{ orig(id); }catch(err){ console.error(err); } }
      if(t < GROW + CRACK){
        var k2 = (t - GROW) / CRACK;
        x.drawImage(T, 0, 0, W, Hh); drawMan(.7 + .3 * Math.min(1, k2 * 1.6), Math.min(1, k2 * 2)); drawCracks(k2 * k2);
        requestAnimationFrame(frame); return;
      }
      if(!parts) makeParts();
      var tf = t - GROW - CRACK, alive = false;
      for(var i = 0; i < parts.length; i++){
        var p = parts[i], tt = Math.max(0, tf - p.delay) / 1000;
        var px = p.vx * tt, py = p.vy * tt + .5 * 3600 * tt * tt, rot = p.vr * tt, al = 1 - Math.max(0, (tf - p.delay - FALL * .3) / (FALL * .7));
        if(al <= 0 || p.y + py > Hh + 40) continue; alive = true;
        x.save(); x.globalAlpha = al; x.translate(p.mx + px, p.my + py); x.rotate(rot); x.scale(1 - tt * .25, 1 - tt * .25);
        x.drawImage(p.c, p.x - p.mx, p.y - p.my, p.w, p.h); x.restore();
      }
      if(tf < 240){ var km = tf / 240; drawMan(1 + km * .25, 1 - km); }
      if(tf < 120){ x.fillStyle = 'rgba(255,255,255,' + (.5 * (1 - tf / 120)) + ')'; x.fillRect(0, 0, W, Hh); }
      if(alive || tf < 300) requestAnimationFrame(frame); else done();
    }
    function done(){
      cv.remove(); busy = false;
      if(queued !== null){ var q = queued; queued = null; orig(q); }
    }
    requestAnimationFrame(frame);
    setTimeout(function(){ if(busy && cv.isConnected && !window.__xmSlow){ if(!swapped){ swapped = true; orig(id); } done(); } }, 2600);   /* safety net */
  }
  function baseOf(id){ try{ id = window.pageId ? pageId(id) : id; }catch(e){} id = String(id || 'home'); return id.split('/')[0] === 'bonuses' ? 'new' : id.split('/')[0]; }
  window.showPage = function(id){
    var cur = document.querySelector('.page.show');
    if(!armed || !H.classList.contains('xmas') || !cur || document.hidden || baseOf(id) === cur.id) return orig.apply(this, arguments);
    if(busy){ queued = id; return; }
    play(id);
  };
})();

function boot(){
  if(!startGL()) H.classList.add('xm-nogl');
  startGlobeSnow();
  loadFlakes(startSnow);
}
if(document.readyState === 'complete') boot(); else addEventListener('load', boot);
})();
