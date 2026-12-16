/* Artifact.AI Studio v2 — "The Reactor"
   The logo is a living energy core. Five sector nodes are wired to it with branching neural filaments that carry
   energy pulses. A shader paints the plasma field around the core; the pointer / a finger stirs it, bends the
   filaments and wakes the nearest node. Clicking a node channels a burst of energy into it, then travels there.
   Plain JS + WebGL1 (own tiny shader, no library). Falls back to a 2D-only scene without WebGL. */
(function () {
  'use strict';
  var doc = document, stage = doc.getElementById('core-stage');
  if (!stage) return;
  var fieldC = stage.querySelector('.field'), filC = stage.querySelector('.filaments');
  var coreEl = doc.getElementById('core');
  var nodeEls = [].slice.call(stage.querySelectorAll('.node'));
  var copyEl = stage.querySelector('.landing-copy');
  var mqReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduce = mqReduce.matches;
  var weak = (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);
  var narrow = false, coarse = false;
  var N = nodeEls.length;
  var TAU = Math.PI * 2;

  /* ---------------- state shared by everything ---------------- */
  var W = 0, H = 0, cx = 0, cy = 0, coreR = 70, nodeR = 50;
  var E = 0.4, Etarget = 0.4, talk = 0, talkTarget = 0, kick = 0;
  var nodes = nodeEls.map(function (el, i) {
    return { el: el, i: i, x: 0, y: 0, bx: 0, by: 0, e: 0, hot: 0, flash: 0, ph: i * 1.7 + 0.6, sp: 0.35 + (i % 3) * 0.12,
             pulses: [], timer: 0.6 + i * 0.5, depth: 0.7 + (i % 3) * 0.35, hover: false, id: el.getAttribute('data-sector') };
  });
  var ptr = { x: -9999, y: -9999, px: -9999, py: -9999, vx: 0, vy: 0, a: 0, on: false, last: 0, down: false };
  var rips = [{ x: 0, y: 0, age: -1 }, { x: 0, y: 0, age: -1 }, { x: 0, y: 0, age: -1 }];
  var ripI = 0;
  function ripple(x, y) { var r = rips[ripI++ % rips.length]; r.x = x; r.y = y; r.age = 0; }

  /* ---------------- layout ---------------- */
  var ANG = [200, 270, 340, 40, 140];            // desktop: sectors around the core (degrees, y down)
  function layout() {
    W = stage.clientWidth; H = stage.clientHeight;
    narrow = W < 720; coarse = narrow || window.matchMedia('(pointer: coarse)').matches;
    stage.style.removeProperty('--core');
    coreR = coreEl.offsetWidth / 2; nodeR = nodeEls[0].offsetWidth / 2;
    var pmRadial = narrow && W < 720 && matchMedia('(max-width: 759px)').matches;
    if (pmRadial) {
      /* preview-mobile only: same radial hero as the main site (core in the middle, 5 sectors around it, title below) */
      stage.style.minHeight = '';
      H = stage.clientHeight;
      var labB = nodeEls[0].querySelector('.node-label'); 
      var labH = labB ? labB.offsetHeight + 8 : 40;
      var yTop = 8 + nodeR;
      var yBot = copyEl.offsetTop - 14 - nodeR - labH;
      var ry = Math.max(90, (yBot - yTop) / 1.643);
      cx = W / 2; cy = yTop + ry;
      var wantCore = Math.min(W * 0.30, 124);
      coreR = wantCore / 2; stage.style.setProperty('--core', Math.round(wantCore) + 'px');
      var rx = Math.max(60, W / 2 - nodeR - 8);
      nodes.forEach(function (n, i) {
        var a = ANG[i] * Math.PI / 180;
        n.bx = cx + Math.cos(a) * rx; n.by = cy + Math.sin(a) * ry;
      });
    } else if (narrow) {
      var top = copyEl.offsetTop + copyEl.offsetHeight;
      cx = W / 2; cy = top + 26 + coreR;
      var xs = [0.27, 0.73, 0.27, 0.73, 0.5], y0 = cy + coreR + 118, gap = nodeR * 2 + 62;
      nodes.forEach(function (n, i) { n.bx = W * xs[i]; n.by = y0 + i * gap; });
      var minH = y0 + (N - 1) * gap + nodeR + 56 + 120;
      stage.style.minHeight = Math.round(minH) + 'px';
      H = stage.clientHeight;
    } else {
      stage.style.minHeight = '';
      // fit the core + sectors in the space above the title block (no overlaps on short screens)
      var copyTop = copyEl.offsetTop, yTop = 22 + nodeR, yBot = copyTop - 16 - nodeR - 40;
      var ry = Math.max(100, Math.min(H * 0.3, (yBot - yTop) / 1.643));
      cx = W / 2; cy = yTop + ry;
      // short screens: shrink the core so its rings never touch the top sector
      var maxCoreR = (ry - nodeR - 14) / 1.16;
      if (coreR > maxCoreR) { coreR = Math.max(70, maxCoreR); stage.style.setProperty('--core', Math.round(coreR * 2) + 'px'); }
      var rx = Math.min(W * 0.37, 560);
      nodes.forEach(function (n, i) {
        var a = ANG[i] * Math.PI / 180;
        n.bx = cx + Math.cos(a) * rx * (i === 1 ? 0.62 : 1); n.by = cy + Math.sin(a) * ry;
      });
    }
    stage.style.setProperty('--cx', cx + 'px'); stage.style.setProperty('--cy', cy + 'px');
    sizeCanvases();
  }

  /* ---------------- canvases ---------------- */
  var fctx = filC.getContext('2d'), DPR = 1, fscale = 0.55;
  var gl = null, prog = null, U = {};
  function sizeCanvases() {
    DPR = lite ? 1 : Math.min(window.devicePixelRatio || 1, coarse ? 1.25 : 1.6);
    filC.width = Math.round(W * DPR); filC.height = Math.round(H * DPR); fctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (gl) {
      var s = fscale * (coarse ? 0.62 : 1) * (weak ? 0.75 : 1);
      fieldC.width = Math.max(64, Math.round(W * s)); fieldC.height = Math.max(64, Math.round(H * s));
      gl.viewport(0, 0, fieldC.width, fieldC.height);
    }
  }

  var VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  function FS(oct) {
    return '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n#define OCT ' + oct + '\n' +
    'uniform vec2 uRes;uniform float uT;uniform vec2 uCore;uniform float uE;uniform vec2 uPtr;uniform vec2 uPV;uniform float uPA;' +
    'uniform vec3 uRip[3];uniform vec2 uNode[5];uniform float uNE[5];uniform float uG;' +
    'float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}' +
    'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}' +
    'float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<OCT;i++){s+=a*noise(p);p=p*2.03+vec2(7.1,3.7);a*=.5;}return s;}' +
    'void main(){' +
    ' vec2 fr=gl_FragCoord.xy;float sc=uRes.y;vec2 p=fr;' +
    ' vec2 d=p-uPtr;float g=exp(-dot(d,d)/(sc*sc*.025))*uPA;' +
    ' p-=g*(uPV*140.+vec2(-d.y,d.x)*.28);' +
    ' float rg=0.;' +
    ' for(int i=0;i<3;i++){float age=uRip[i].z;if(age>=0.){vec2 rd=p-uRip[i].xy;float rl=length(rd)+.001;float x=(rl-age*sc*.85)/(sc*.045);float ring=exp(-x*x)*exp(-age*1.3);p+=rd/rl*ring*sc*.045;rg+=ring;}}' +
    ' vec2 q=(p-uCore)/sc;float r=length(q);' +
    ' vec2 w=vec2(fbm(q*2.2+vec2(0.,uT*.12)),fbm(q*2.2+vec2(5.2,uT*.1)));' +
    ' float f=fbm(q*3.+w*1.8-vec2(0.,uT*.2));' +
    ' float vein=pow(1.-abs(f*2.-1.),7.);' +
    ' float halo=exp(-r*2.9)*(.2+.5*uE);float cg=exp(-r*r*7.)*(.35+uE*.8);' +
    ' vec3 red=vec3(.78,.05,.07),gold=vec3(1.,.62,.16);' +
    ' vec3 col=vec3(.02,.012,.03);' +
    ' col+=mix(red,gold,vein)*vein*halo*2.1;col+=red*f*f*halo*.45;col+=mix(red,gold,.5)*cg*.55;' +
    ' for(int i=0;i<5;i++){vec2 nd=(p-uNode[i])/sc;float ng=exp(-dot(nd,nd)*70.)*(.12+uNE[i]*1.2);col+=mix(red,gold,uNE[i])*ng*(.55+.9*vein);}' +
    ' col+=gold*exp(-dot(d,d)/(sc*sc*.012))*uPA*.32*(.35+vein);' +
    ' col+=gold*rg*.4;' +
    ' col*=1.-.35*r;col=pow(col*uG,vec3(1.12));col+=(hash(fr+uT)-.5)*.016;' +
    ' gl_FragColor=vec4(col,1.);}';
  }
  function initGL() {
    try { gl = fieldC.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: false }); } catch (e) { gl = null; }
    if (!gl) { killGL(); return; }
    function sh(t, src) { var s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
    try {
      prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS(coarse || weak ? 3 : 4)));
      gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link');
      gl.useProgram(prog);
      var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      ['uG', 'uRes', 'uT', 'uCore', 'uE', 'uPtr', 'uPV', 'uPA', 'uRip', 'uNode', 'uNE'].forEach(function (k) { U[k] = gl.getUniformLocation(prog, k); });
    } catch (err) { killGL(); if (window.console) console.info('Field shader unavailable, using 2D scene only.'); }
  }
  function killGL() { gl = null; fieldC.style.display = 'none'; stage.classList.add('no-gl'); }
  fieldC.addEventListener('webglcontextlost', function (e) { e.preventDefault(); killGL(); });

  var uPos = new Float32Array(10), uNE = new Float32Array(5), uRip = new Float32Array(9);
  function drawField(t) {
    if (!gl) return;
    var bw = fieldC.width, bh = fieldC.height, kx = bw / W, ky = bh / H;
    gl.uniform1f(U.uG, narrow ? 0.72 : 1.0); gl.uniform2f(U.uRes, bw, bh); gl.uniform1f(U.uT, t); gl.uniform2f(U.uCore, cx * kx, bh - cy * ky);
    gl.uniform1f(U.uE, E + kick * 0.8);
    gl.uniform2f(U.uPtr, ptr.x * kx, bh - ptr.y * ky); gl.uniform2f(U.uPV, ptr.vx * 0.04, -ptr.vy * 0.04); gl.uniform1f(U.uPA, ptr.a);
    for (var i = 0; i < 5; i++) {
      var n = nodes[i % N];
      uPos[i * 2] = n.x * kx; uPos[i * 2 + 1] = bh - n.y * ky; uNE[i] = Math.min(1.4, n.e + n.flash);
    }
    for (var j = 0; j < 3; j++) { uRip[j * 3] = rips[j].x * kx; uRip[j * 3 + 1] = bh - rips[j].y * ky; uRip[j * 3 + 2] = rips[j].age; }
    gl.uniform2fv(U.uNode, uPos); gl.uniform1fv(U.uNE, uNE); gl.uniform3fv(U.uRip, uRip);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /* ---------------- filaments (2D) ---------------- */
  var SPR = (function () { var c = doc.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d');
    var g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.22, 'rgba(255,200,110,.95)'); g.addColorStop(.55, 'rgba(255,90,40,.3)'); g.addColorStop(1, 'rgba(255,60,30,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; })();

  function bez(a, b, c, d, t) { var u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; }
  var SEG = 24;
  // build one strand polyline for a node; pointer pushes points away and returns how close it came (0..1)
  function strand(n, s, t, out) {
    var dx = n.x - cx, dy = n.y - cy, len = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / len, uy = dy / len, px = -uy, py = ux;
    var sx = cx + ux * coreR * 0.5, sy = cy + uy * coreR * 0.5, ex = n.x - ux * nodeR * 0.92, ey = n.y - uy * nodeR * 0.92;
    var L = len - coreR * 0.5 - nodeR * 0.92;
    var o = (s - 1);
    var b1 = L * (0.16 * o + 0.1 * Math.sin(t * 0.7 + n.ph + s)), b2 = L * (0.12 * o + 0.1 * Math.cos(t * 0.6 + n.ph * 1.3 + s));
    var c1x = sx + ux * L * 0.33 + px * b1, c1y = sy + uy * L * 0.33 + py * b1, c2x = sx + ux * L * 0.66 + px * b2, c2y = sy + uy * L * 0.66 + py * b2;
    var near = 0, R = coarse ? 95 : 140, R2 = R * R;
    for (var k = 0; k <= SEG; k++) {
      var u = k / SEG, x = bez(sx, c1x, c2x, ex, u), y = bez(sy, c1y, c2y, ey, u);
      if (ptr.a > 0.02) {
        var ddx = x - ptr.x, ddy = y - ptr.y, d2 = ddx * ddx + ddy * ddy;
        if (d2 < R2) { var d = Math.sqrt(d2) + 0.001, f = (1 - d / R); f *= f; x += ddx / d * f * 30 * ptr.a; y += ddy / d * f * 30 * ptr.a; if (f * ptr.a > near) near = f * ptr.a; }
      }
      out[k * 2] = x; out[k * 2 + 1] = y;
    }
    return near;
  }
  var P = []; for (var pi = 0; pi < 3; pi++) P.push(new Float32Array((SEG + 1) * 2));
  function at(arr, u, o) { var f = u * SEG, i = Math.min(SEG - 1, Math.floor(f)), r = f - i; o.x = arr[i * 2] + (arr[i * 2 + 2] - arr[i * 2]) * r; o.y = arr[i * 2 + 1] + (arr[i * 2 + 3] - arr[i * 2 + 1]) * r;
    o.tx = arr[i * 2 + 2] - arr[i * 2]; o.ty = arr[i * 2 + 3] - arr[i * 2 + 1]; }
  var tmp = { x: 0, y: 0, tx: 0, ty: 0 }, tmp2 = { x: 0, y: 0, tx: 0, ty: 0 };

  function spawnPulse(n, big, back) {
    n.pulses.push({ t: back ? 1 : 0, v: (back ? -1 : 1) * ((big ? 0.8 : 0.34) + Math.random() * 0.16), w: big ? 1.5 : 1, s: Math.floor(Math.random() * 3), delay: 0 });
  }
  function drawFilaments(t, dt) {
    fctx.clearRect(0, 0, W, H);
    fctx.globalCompositeOperation = 'lighter'; fctx.lineCap = 'round'; fctx.lineJoin = 'round';
    drawCoreHUD(t);
    for (var i = 0; i < N; i++) {
      var n = nodes[i], heat = Math.min(1.4, n.e + n.flash * 0.8), near = 0;
      var cols = ['rgba(224,38,43,', 'rgba(255,150,60,', 'rgba(255,215,122,'];
      for (var s = 0; s < 3; s++) {
        var arr = P[s]; near = Math.max(near, strand(n, s, t, arr));
        var a = (s === 1 ? 0.62 : 0.3) * (0.75 + heat * 0.9 + near * 1.2 + (narrow ? 0.25 : 0));
        fctx.beginPath(); fctx.moveTo(arr[0], arr[1]);
        for (var k = 1; k <= SEG; k++) fctx.lineTo(arr[k * 2], arr[k * 2 + 1]);
        if (!lite || s === 1) { fctx.strokeStyle = cols[s] + Math.min(1, a * 0.3) + ')'; fctx.lineWidth = s === 1 ? 7 : 4; fctx.stroke(); }       // soft glow pass
        fctx.strokeStyle = cols[s] + Math.min(1, a) + ')'; fctx.lineWidth = (s === 1 ? 1.7 : 0.9) * (narrow ? 1.35 : 1); fctx.stroke();            // sharp core
      }
      // branches + synapses off the main strand
      var main = P[1];
      for (var b = 0; b < (lite ? 2 : 4); b++) {
        var u = 0.2 + b * 0.18 + 0.03 * Math.sin(t * 0.6 + n.ph + b); at(main, u, tmp);
        var tl = Math.sqrt(tmp.tx * tmp.tx + tmp.ty * tmp.ty) || 1, ang = Math.atan2(tmp.ty, tmp.tx) + (b % 2 ? 1 : -1) * (0.85 + 0.25 * Math.sin(t * 0.8 + b + n.ph));
        var bl = (30 + 18 * (b % 3)) * (0.8 + 0.3 * Math.sin(t * 0.9 + b * 2 + n.ph)) * (narrow ? 0.7 : 1);
        var bx = tmp.x, by = tmp.y, mx = bx + Math.cos(ang) * bl * 0.55, my = by + Math.sin(ang) * bl * 0.55 + Math.sin(t + b) * 4;
        var tx2 = bx + Math.cos(ang + 0.35) * bl, ty2 = by + Math.sin(ang + 0.35) * bl;
        fctx.beginPath(); fctx.moveTo(bx, by); fctx.quadraticCurveTo(mx, my, tx2, ty2);
        fctx.strokeStyle = 'rgba(255,170,80,' + Math.min(1, 0.22 + heat * 0.35 + near * 0.5) + ')'; fctx.lineWidth = 0.9; fctx.stroke();
        var pr = 5 + 3 * Math.sin(t * 2 + b * 1.7 + n.ph); fctx.globalAlpha = Math.min(1, 0.45 + heat * 0.4);
        fctx.drawImage(SPR, tx2 - pr, ty2 - pr, pr * 2, pr * 2); fctx.globalAlpha = 1;
      }
      // pulses travelling along the main strand
      for (var p = n.pulses.length - 1; p >= 0; p--) {
        var pu = n.pulses[p]; pu.t += pu.v * dt * (reduce ? 0.55 : 1);
        if (pu.t >= 1 && pu.v > 0) { n.flash = Math.min(1.2, n.flash + 0.55 * pu.w); n.pulses.splice(p, 1); if (Math.random() < 0.3) spawnPulse(n, false, true); continue; }
        if (pu.t <= 0 && pu.v < 0) { kick = Math.min(1, kick + 0.08); n.pulses.splice(p, 1); continue; }
        var pa = P[pu.s];
        var tail = 0.1 * (pu.v > 0 ? -1 : 1);
        at(pa, Math.max(0, Math.min(1, pu.t)), tmp); at(pa, Math.max(0, Math.min(1, pu.t + tail)), tmp2);
        var g = fctx.createLinearGradient(tmp.x, tmp.y, tmp2.x, tmp2.y); g.addColorStop(0, 'rgba(255,240,200,.95)'); g.addColorStop(1, 'rgba(255,90,40,0)');
        fctx.strokeStyle = g; fctx.lineWidth = 2.6 * pu.w * (narrow ? 1.4 : 1); fctx.beginPath(); fctx.moveTo(tmp.x, tmp.y); fctx.lineTo(tmp2.x, tmp2.y); fctx.stroke();
        var hr = 11 * pu.w * (narrow ? 1.35 : 1); fctx.drawImage(SPR, tmp.x - hr, tmp.y - hr, hr * 2, hr * 2);
      }
      // node ring
      var rr = nodeR * 1.2 + n.flash * nodeR * 0.35, ra = 0.2 + heat * 0.5;
      fctx.strokeStyle = 'rgba(255,200,100,' + Math.min(1, ra) + ')'; fctx.lineWidth = 1.2; fctx.setLineDash([5, 7]); fctx.lineDashOffset = -t * 14 * (i % 2 ? 1 : -1);
      fctx.beginPath(); fctx.arc(n.x, n.y, rr, 0, TAU); fctx.stroke(); fctx.setLineDash([]);
      if (n.flash > 0.05) { fctx.strokeStyle = 'rgba(255,230,160,' + Math.min(1, n.flash * 0.7) + ')'; fctx.lineWidth = 2; fctx.beginPath(); fctx.arc(n.x, n.y, nodeR * (1.05 + (1.2 - n.flash) * 0.9), 0, TAU); fctx.stroke(); }
    }
    fctx.globalCompositeOperation = 'source-over';
  }

  function drawCoreHUD(t) {
    var sp = 1 + talk * 2.6 + kick * 2;
    var r1 = coreR * 1.06, r2 = coreR * 1.22, r3 = coreR * 1.4;
    // tick ring
    fctx.save(); fctx.translate(cx, cy); fctx.rotate(t * 0.12 * sp);
    fctx.strokeStyle = 'rgba(255,200,100,' + (0.28 + talk * 0.3) + ')'; fctx.lineWidth = 1;
    fctx.beginPath(); fctx.arc(0, 0, r1, 0, TAU); fctx.stroke();
    fctx.beginPath();
    for (var k = 0; k < 72; k++) { var a = k / 72 * TAU, l = k % 6 === 0 ? 9 : 4; fctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); fctx.lineTo(Math.cos(a) * (r1 + l), Math.sin(a) * (r1 + l)); }
    fctx.stroke(); fctx.restore();
    // three energy arcs, counter-rotating
    fctx.save(); fctx.translate(cx, cy); fctx.rotate(-t * 0.35 * sp);
    for (var j = 0; j < 3; j++) { fctx.strokeStyle = j === 1 ? 'rgba(255,215,122,.7)' : 'rgba(255,70,50,.65)'; fctx.lineWidth = 2.4; fctx.beginPath();
      fctx.arc(0, 0, r2, j * TAU / 3, j * TAU / 3 + 1.05); fctx.stroke(); }
    fctx.restore();
    fctx.save(); fctx.translate(cx, cy); fctx.rotate(t * 0.2 * sp); fctx.setLineDash([2, 9]); fctx.strokeStyle = 'rgba(255,190,90,.4)'; fctx.lineWidth = 1.6;
    fctx.beginPath(); fctx.arc(0, 0, r3, 0, TAU); fctx.stroke(); fctx.setLineDash([]); fctx.restore();
    // voice ring: the core "talks"
    var A = coreR * 0.09 * talk;
    if (A > 0.4 || kick > 0.05) {
      var amp = A + coreR * 0.05 * kick;
      fctx.beginPath();
      for (var q = 0; q <= 120; q++) { var th = q / 120 * TAU, w = Math.sin(th * 7 + t * 9) * 0.5 + Math.sin(th * 13 - t * 14) * 0.3 + Math.sin(th * 3 + t * 5) * 0.4;
        var rr = r1 * 0.96 + amp * w; var x = cx + Math.cos(th) * rr, y = cy + Math.sin(th) * rr; if (q) fctx.lineTo(x, y); else fctx.moveTo(x, y); }
      fctx.closePath(); fctx.strokeStyle = 'rgba(255,225,150,' + Math.min(1, 0.35 + talk * 0.55 + kick * 0.4) + ')'; fctx.lineWidth = 2; fctx.stroke();
    }
  }

  /* ---------------- input ---------------- */
  var rect = stage.getBoundingClientRect();
  function setPtr(e, down) {
    var r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (ptr.px > -999) { ptr.vx = x - ptr.px; ptr.vy = y - ptr.py; }
    ptr.x = ptr.px = x; ptr.y = ptr.py = y; ptr.on = true; ptr.last = performance.now();
  }
  window.addEventListener('pointermove', function (e) { if (visible) setPtr(e); }, { passive: true });
  window.addEventListener('pointerdown', function (e) { if (!visible) return; setPtr(e); ptr.down = true;
    var r = stage.getBoundingClientRect(); if (e.clientY >= r.top && e.clientY <= r.bottom && !e.target.closest('.node,.core,.chat-panel,.chat-fab,.btn')) ripple(e.clientX - r.left, e.clientY - r.top); }, { passive: true });
  window.addEventListener('pointerup', function (e) { ptr.down = false; if (e.pointerType !== 'mouse') ptr.on = false; }, { passive: true });
  window.addEventListener('pointercancel', function () { ptr.down = false; ptr.on = false; }, { passive: true });
  stage.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') ptr.on = false; });

  nodes.forEach(function (n) {
    n.el.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') n.hover = true; });
    n.el.addEventListener('pointerleave', function () { n.hover = false; });
    n.el.addEventListener('focus', function () { n.hover = true; });
    n.el.addEventListener('blur', function () { n.hover = false; });
    n.el.addEventListener('click', function (e) {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var target = doc.getElementById(n.id); if (!target) return;
      e.preventDefault(); channel(n, target);
    });
  });
  var channeling = false;
  function channel(n, target) {   // the core pushes a burst of energy down the filament, then we travel there
    if (channeling) return; channeling = true;
    kick = 1; n.flash = 1; ripple(cx, cy);
    if (!reduce) { for (var k = 0; k < 7; k++) setTimeout(function () { spawnPulse(n, true, false); }, k * 70); }
    n.el.classList.add('is-hot');
    setTimeout(function () {
      target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      if (history.replaceState) history.replaceState(null, '', '#' + n.id);
      setTimeout(function () { channeling = false; n.el.classList.remove('is-hot'); }, 900);
    }, reduce ? 0 : 560);
  }
  coreEl.addEventListener('click', function () { kick = 1; ripple(cx, cy); doc.dispatchEvent(new CustomEvent('core:open')); });
  doc.addEventListener('core:talk', function (e) { talkTarget = e.detail ? 1 : 0; if (e.detail) kick = Math.max(kick, 0.5); });

  /* ---------------- frame loop ----------------
     The 2D filaments + pulses always run (also on old phones and with reduced motion, just calmer).
     The WebGL plasma is a bonus layer: phones draw it every 2nd frame, and if the device can't keep up
     it is switched off and a light CSS glow takes its place, so the links never freeze. */
  var visible = true, raf = 0, last = 0, t0 = performance.now(), ema = 16.7, slowFrames = 0, tier = 0, lite = false, fcount = 0, sim = 0, lastDraw = 0, bootAt = performance.now();
  function frame(now) {
    raf = requestAnimationFrame(frame);
    var minGap = reduce ? 40 : (coarse || weak ? 31 : 0);                  // ~25 fps calm mode, ~30 fps on phones
    if (minGap && lastDraw && now - lastDraw < minGap - 2) return;
    var dtm = last ? Math.min(now - last, 80) : 16.7; last = now; lastDraw = now;
    var dt = dtm / 1000; sim += dt * (reduce ? 0.45 : 1); var t = sim + 3;
    ema += (dtm - ema) * 0.06; fcount++;
    if (now - bootAt > 2500 && ema > Math.max(46, minGap * 1.45) && ++slowFrames > 40) {
      slowFrames = 0;
      if (gl) { killGL(); tier = 1; } else if (!lite) { lite = true; DPR = 1; sizeCanvases(); }
    }
    update(dt, t);
    if (gl && (!(coarse || weak) || fcount % 2 === 0)) drawField(t);
    drawFilaments(t, dt);
  }
  function SEGdrop() { /* old devices: fewer pulses are enough; geometry stays */ }
  function update(dt, t) {
    var cr = stage.getBoundingClientRect();
    // pointer activity eases in/out
    var live = ptr.on && (!coarse || performance.now() - ptr.last < 1800);
    ptr.a += ((live ? 1 : 0) - ptr.a) * Math.min(1, dt * 6);
    ptr.vx *= 0.88; ptr.vy *= 0.88;
    talk += (talkTarget - talk) * Math.min(1, dt * 5); kick = Math.max(0, kick - dt * 1.1);
    var mx = ptr.on ? (ptr.x - cx) / Math.max(W, 1) : 0, my = ptr.on ? (ptr.y - cy) / Math.max(H, 1) : 0;
    var any = 0;
    nodes.forEach(function (n) {
      var fx = Math.sin(t * n.sp + n.ph) * (narrow ? 5 : 9), fy = Math.cos(t * n.sp * 0.8 + n.ph) * (narrow ? 4 : 7);
      n.x = n.bx + fx - mx * 22 * n.depth * (narrow ? 0.5 : 1); n.y = n.by + fy - my * 16 * n.depth * (narrow ? 0.5 : 1);
      var near = 0;
      if (ptr.a > 0.05) { var dx = n.x - ptr.x, dy = n.y - ptr.y, d = Math.sqrt(dx * dx + dy * dy), R = nodeR * 2.6; if (d < R) near = (1 - d / R) * ptr.a; }
      var target = Math.max(n.hover ? 1 : 0, near * 0.9); n.e += (target - n.e) * Math.min(1, dt * 6);
      n.flash = Math.max(0, n.flash - dt * 1.3);
      n.timer -= dt * (1 + n.e * 2.5 + talk);
      if (n.timer <= 0) { n.timer = (reduce ? 2.6 : (narrow ? 1.0 : 1.6)) + Math.random() * (reduce ? 2.4 : 2.0); spawnPulse(n, false, false); }
      n.el.style.transform = 'translate3d(' + (n.x - nodeR).toFixed(1) + 'px,' + (n.y - nodeR).toFixed(1) + 'px,0)';
      any = Math.max(any, n.e);
    });
    Etarget = 0.38 + any * 0.25 + talk * 0.45 + (ptr.a > 0.05 ? 0.06 : 0);
    E += (Etarget - E) * Math.min(1, dt * 4);
    rips.forEach(function (r) { if (r.age >= 0) { r.age += dt; if (r.age > 2.4) r.age = -1; } });
  }
  function render(t, dt) { drawField(t); drawFilaments(t, dt); }

  function frameStatic() { update(0.016, 3.1); nodes.forEach(function (n) { n.timer = 99; }); render(3.1, 0); }
  function start() { if (!raf && visible && !doc.hidden) { last = 0; lastDraw = 0; raf = requestAnimationFrame(frame); } }
  function stop() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }
  if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) start(); else stop(); }, { rootMargin: '60px' }).observe(stage);
  doc.addEventListener('visibilitychange', function () { if (doc.hidden) stop(); else start(); });
  var rzT; window.addEventListener('resize', function () { clearTimeout(rzT); rzT = setTimeout(function () { layout(); }, 120); });
  if (mqReduce.addEventListener) mqReduce.addEventListener('change', function () { reduce = mqReduce.matches; });

  /* ---------------- title: letters arrive one by one ---------------- */
  (function () {
    var h = doc.getElementById('hero-title'); if (!h || reduce) return;
    var i = 0;
    (function walk(node, host) {
      [].slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var frag = doc.createDocumentFragment();
          c.textContent.split('').forEach(function (ch) { if (ch === ' ') { frag.appendChild(doc.createTextNode(' ')); return; } var s = doc.createElement('span'); s.className = 'ch'; s.setAttribute('aria-hidden', 'true'); s.style.setProperty('--i', i++); s.textContent = ch; frag.appendChild(s); });
          c.parentNode.replaceChild(frag, c);
        } else if (c.nodeType === 1) walk(c);
      });
    })(h);
  })();

  /* ---------------- boot ---------------- */
  layout(); initGL(); sizeCanvases(); layout();
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { layout(); });
  window.addEventListener('load', function () { layout(); });
  update(0.016, 3); render(3, 0); start();
})();
