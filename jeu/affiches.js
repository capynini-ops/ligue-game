/* Illustrations du bandeau qui annonce un tir spécial : ballon en feu, bête de foudre, rapace de vent, boomerang.
   Dessins originaux, tracés par le code dans une grille de pixels deux fois plus gros que ceux de l'écran. Rien ici ne touche au match.
   Les repères (128, 38) sont ceux du centre du dessin, dans une scène de 195 x 115 recentrée sur les écrans plus larges. */
const Affiche = {
  P: 2, HT: 115, g: null, k: -1, sprites: {},
  ouvre(g) { const c = $("affiche"); if (!c) return; this.c = c; this.g = g; this.k = -1; c.width = Math.max(195, Math.ceil(($("cut").clientWidth || 390) / this.P)); c.height = this.HT; c.style.width = c.width * this.P + "px"; this.x = c.getContext("2d"); this.ox = (c.width - 195) >> 1; this.image(); },
  /* appelée à chaque image pendant l'annonce ; redessine vingt fois par seconde */
  image() {
    if (!this.g || !this.c || !this.c.isConnected) return; const t = calme ? .8 : Math.max(0, 1.15 - (M ? M.cine : 0)), k = Math.floor(t * 20); if (k === this.k) return; this.k = k;
    const x = this.x; x.setTransform(1, 0, 0, 1, 0, 0); this.fond(t); x.setTransform(1, 0, 0, 1, this.ox, 0); this[this.g](t);
  },
  p(a, b, l, h, c) { const x = Affiche.x; x.fillStyle = c; x.fillRect(a, b, l, h); },
  rvb: h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)),

  /* ---- outils de dessin au pixel ---- */
  /* une grille : 0 vide, sinon numéro de couleur */
  grille(w, h) { return { w, h, d: new Uint8Array(w * h) }; },
  poly(G, pts, c, si) { let y0 = 1e9, y1 = -1e9; for (const q of pts) { y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); } for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(G.h - 1, Math.ceil(y1)); y++) { const X = []; for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length], m = y + .5; if (ay <= m !== by <= m) X.push(ax + (m - ay) / (by - ay) * (bx - ax)); } X.sort((a, b) => a - b); for (let i = 0; i + 1 < X.length; i += 2) for (let x = Math.max(0, Math.ceil(X[i] - .5)); x <= Math.min(G.w - 1, Math.floor(X[i + 1] - .5)); x++) { const q = y * G.w + x; if (!si || G.d[q]) G.d[q] = c; } } },
  ell(G, x, y, rx, ry, c, si) { const n = []; for (let i = 0; i < 28; i++) n.push([x + Math.cos(i / 28 * 6.283) * rx, y + Math.sin(i / 28 * 6.283) * ry]); this.poly(G, n, c, si); },
  contour(G, c, ep = 1) { for (let e = 0; e < ep; e++) { const s = G.d.slice(); for (let y = 0; y < G.h; y++) for (let x = 0; x < G.w; x++) { const i = y * G.w + x; if (!s[i] && (x && s[i - 1] || x < G.w - 1 && s[i + 1] || y && s[i - G.w] || y < G.h - 1 && s[i + G.w])) G.d[i] = c; } } },
  /* grille vers image ; couleurs : liste de [r, v, b, opacité] */
  rendu(G, coul) { const c = document.createElement("canvas"); c.width = G.w; c.height = G.h; const x = c.getContext("2d"), im = x.createImageData(G.w, G.h); for (let i = 0; i < G.d.length; i++) { const q = coul[G.d[i]]; if (G.d[i] && q) { im.data[i * 4] = q[0]; im.data[i * 4 + 1] = q[1]; im.data[i * 4 + 2] = q[2]; im.data[i * 4 + 3] = q[3] === undefined ? 255 : q[3]; } } x.putImageData(im, 0, 0); return c; },

  /* ballon en volume, qui tourne : les taches sont les douze sommets d'un icosaèdre */
  S12: (() => { const f = (1 + Math.sqrt(5)) / 2, l = []; for (const a of [-1, 1]) for (const b of [-f, f]) l.push([0, a, b], [a, b, 0], [b, 0, a]); const n = Math.hypot(1, f); return l.map(q => q.map(v => v / n)); })(),
  ballon(cx, cy, r, rot, et = 1, inc = 0, clair = ["#ffffff", "#d5dcea", "#8f9bb5"], noir = ["#232a3d", "#10141f"], bord = "#0a0d16") {
    const ca = Math.cos(rot), sa = Math.sin(rot), ci = Math.cos(inc), si = Math.sin(inc), R = Math.ceil(r * et) + 2; const V = this.S12.map(([a, b, c]) => { const y = b * ca - c * sa, z = b * sa + c * ca; return [a * .92 + z * .39, y, z * .92 - a * .39]; });
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const u = (i * ci + j * si) / (r * et), v = (-i * si + j * ci) / r, q = u * u + v * v; if (q > (1 + 1.4 / r) ** 2) continue; if (q > 1) { this.p(cx + i, cy + j, 1, 1, bord); continue; } const z = Math.sqrt(1 - q); let m = -1, n = -1; for (const s of V) { const d = s[0] * u + s[1] * v + s[2] * z; if (d > m) { n = m; m = d; } else if (d > n) n = d; } const l = -u * .45 - v * .6 + z * .65, c = m > .925 ? noir[l > .25 ? 0 : 1] : m - n < .035 && r > 14 ? clair[2] : clair[l > .35 ? 0 : l > -.1 ? 1 : 2]; this.p(cx + i, cy + j, 1, 1, c); }
  },
  /* ligne brisée */
  ligne(x0, y0, x1, y1, ec, gr, n, C) { let g = (gr * 7919 + 13) >>> 0; const al = () => ((g = g * 1103515245 + 12345 >>> 0) >>> 8) % 1000 / 1000 - .5, L = [[x0, y0]], d = Math.hypot(x1 - x0, y1 - y0) || 1, m = Math.max(2, Math.round(d / 8)); for (let i = 1; i < m; i++) { const o = al() * ec * 2; L.push([x0 + (x1 - x0) * i / m - (y1 - y0) / d * o, y0 + (y1 - y0) * i / m + (x1 - x0) / d * o]); } L.push([x1, y1]); for (const [w, c] of [[n + 2, C[2]], [n, C[1]], [Math.max(1, n - 2), C[0]]]) for (let i = 1; i < L.length; i++) Fx.trait(this.p, ...L[i - 1], ...L[i], w, c); return L; },

  /* ---- fonds, calculés point par point ---- */
  PAL: { fusee: ["#3d0a10", "#8c1710", "#d22c14", "#ff6a16", "#ffa726", "#ffdf4a", "#fff6bd"], eclair: ["#0d0f38", "#171b5c", "#232a80", "#3540ad", "#5a63d8"], feuille: ["#123a78", "#1a5aa6", "#2a82cf", "#57b0ea", "#9adcf8"], banane: ["#2a0d5e", "#45189a", "#6a25c9", "#8f3fe6", "#c26bff"] },
  fond(t) {
    const w = this.c.width, h = this.HT, im = this.x.createImageData(w, h), D = new Uint32Array(im.data.buffer), C = this.PAL[this.g].map(c => { const [r, v, b] = this.rvb(c); return (255 << 24 | b << 16 | v << 8 | r) >>> 0; }), n = C.length - 1, cx = this.ox + 128, cy = 38, g = this.g;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = x - cx, dy = (y - cy) * 1.15, r = Math.sqrt(dx * dx + dy * dy), a = Math.atan2(dy, dx); let v;
      if (g === "fusee") { const u = a + Math.log(r + 8) * 1.9 - t * 9; v = 5.4 - r / 27 + Math.sin(u * 2) * 1.5 + Math.sin(u * 5 + r * .11) * .8 + Math.sin(r * .3 + a * 3 + t * 14) * .45; }
      else if (g === "eclair") v = 3 - r / 34 + Math.sin(x * .05 + Math.sin(y * .13 + t * 2) * 1.6) * .7 + Math.sin(y * .22 + x * .03 - t * 3) * .6;
      else if (g === "feuille") { const q = Math.sin(a * 23 + 1) + Math.sin(a * 41 + Math.floor(r / 26 - t * 9) * 2.1) * .9; v = 3.6 - r / 42 + (r > 20 ? q * .75 : .4); }
      else { const u = a * 2 + Math.log(r + 6) * 3.2 - t * 8; v = 2.9 - r / 46 + (Math.sin(u) > .35 ? 1.3 : 0) + (Math.sin(u) > .85 ? .8 : 0); }
      v += ((x + y) & 1) * .28; /* tramage */
      D[y * w + x] = C[v < 0 ? 0 : v > n ? n : Math.floor(v)];
    } this.x.putImageData(im, 0, 0);
  },

  /* ---- Fire Shot : un ballon énorme, étiré par la vitesse, dans un tourbillon de feu ---- */
  fusee(t) {
    const e = Math.min(1, t / .45), r = 8 + 23 * (1 - (1 - e) ** 3), x = Math.round(150 - 20 * e), y = Math.round(28 + 10 * e), p = this.p, C = this.PAL.fusee;
    for (const [q, c] of [[13, C[2]], [9, C[3]], [5, C[5]], [2, C[6]]]) for (let i = 0; i < 260; i++) { const a = i / 260 * 6.283, dos = Math.max(0, Math.cos(a + .35)), l = r * (1 + .14 * Math.abs(Math.cos(a + .5))) + q * (.45 + .55 * Math.abs(Math.sin(a * 4.5 - t * 15)) ** 1.6) * (1 + dos * 1.1); for (let m = r * .9; m < l; m += 1) p(Math.round(x + Math.cos(a) * m), Math.round(y + Math.sin(a) * m), 1, 1, c); }
    this.ballon(x, y, r, -t * 9, 1.14, -.5, ["#fff8dc", "#f6c98a", "#c0703a"], ["#4a1c12", "#260b09"], "#3a0c0a");
    for (let i = 0; i < 9; i++) { const l = 12 + i * 37 % 26, d = (i * 53 + Math.floor(t * 20) * 17) % 60; p(x + Math.round(r) + 4 + d, y - 30 + i * 8, l, i % 3 ? 1 : 2, i % 2 ? C[6] : C[5]); } /* vitesse */
    for (let i = 0; i < 26; i++) { const u = (t * 1.6 + i * .37) % 1, a = i * 2.4, l = r + 6 + u * 60; p(Math.round(x + Math.cos(a) * l), Math.round(y + Math.sin(a) * l * .8 - u * 12), u < .5 ? 2 : 1, u < .5 ? 2 : 1, C[u < .3 ? 6 : 5]); }
  },

  /* ---- Raiju Shot : la bête de foudre, ramassée avant de bondir ---- */
  bete(gueule) {
    const G = this.grille(195, 115), cx = 126, cy = 40, N = { or: 1, orF: 2, orC: 3, nuit: 4, creme: 5, rouge: 6, blanc: 7, oeil: 8, rose: 9, cont: 10 };
    const f = (pts, c, si) => this.poly(G, pts, c, si), sym = (pts, c, si) => { for (const s of [1, -1]) f(pts.map(([a, b]) => [cx + a * s, cy + b]), c, si); };
    /* queue en éclair, corps, épaules, pattes */
    f([[166, 50], [178, 44], [184, 34], [180, 24], [171, 18], [172, 8], [180, 2], [178, 8], [188, 8], [186, 14], [194, 20], [191, 26], [195, 36], [190, 42], [190, 52], [178, 62]], N.orF); f([[172, 50], [182, 44], [188, 34], [184, 22], [174, 15], [175, 9], [186, 14], [192, 30], [187, 46], [178, 58]], N.or, 1); f([[168, 20], [172, 8], [180, 2], [178, 8], [188, 8], [186, 14], [182, 13], [181, 18], [176, 15]], N.nuit, 1); f([[181, 29], [196, 24], [196, 29], [184, 33]], N.nuit, 1); f([[182, 39], [196, 38], [192, 43], [180, 44]], N.nuit, 1);
    f([[92, 115], [88, 74], [96, 54], [112, 40], [140, 26], [164, 30], [180, 46], [188, 70], [190, 115]], N.orF); f([[104, 56], [126, 30], [150, 27], [170, 37], [180, 54], [160, 46]], N.or, 1);
    for (const [a, b, l] of [[152, 27, 16], [163, 32, 18], [173, 41, 18]]) f([[a, b], [a + 5, b + 2], [a + 1, b + l * .5], [a + 5, b + l * .5], [a - 3, b + l], [a - 1, b + l * .62], [a - 5, b + l * .6]], N.nuit, 1);
    for (const s of [1, -1]) { const q = a => cx + a * s; f([[q(26), 46], [q(46), 52], [q(54), 66], [q(53), 80], [q(30), 80], [q(24), 62]], N.or); f([[q(40), 50], [q(46), 52], [q(54), 66], [q(53), 80], [q(46), 80], [q(47), 66]], N.orF, 1); for (const a of [33, 40, 47]) f([[q(a - 3), 70], [q(a + 3), 70], [q(a + 1), 80], [q(a - 1), 80]], N.orC, 1); }
    /* tête : crinière hérissée, oreilles à pinceaux */
    sym([[0, -24], [10, -24], [15, -27], [26, -44], [29, -24], [35, -20], [33, -11], [43, -6], [36, 0], [44, 9], [35, 11], [38, 21], [28, 20], [26, 29], [17, 26], [12, 33], [0, 33]], N.orF);
    sym([[0, -24], [10, -24], [15, -27], [26, -44], [28, -24], [28, -10], [31, 0], [27, 12], [20, 22], [12, 31], [0, 31]], N.or);
    sym([[18, -26], [25, -38], [25, -21], [20, -19]], N.nuit); sym([[24, -42], [30, -56], [28, -38]], N.nuit); sym([[0, -24], [9, -24], [12, -15], [4, -6], [0, -6]], N.orC);
    /* rayures en éclair */
    sym([[0, -24], [3, -24], [1.5, -16], [3.5, -16], [0, -7]], N.nuit); sym([[7, -24], [11, -25], [9, -18], [12, -18], [6, -10], [8, -15], [5, -15]], N.nuit); sym([[42, -6], [30, -5], [33, -2], [24, 0], [32, 1], [30, -1.5]], N.nuit, 1); sym([[43, 9], [31, 7], [34, 10], [24, 10], [32, 13], [30, 10.5]], N.nuit, 1);
    /* museau et gueule */
    sym([[0, 1], [6, 2], [14, 8], [17, 15], [12, 19], [0, 17]], N.creme); const o = gueule * 9;
    sym([[0, 16], [10, 17], [15, 14], [15, 19 + o], [9, 24 + o], [0, 24 + o]], N.rouge); sym([[0, 20 + o * .6], [6, 20 + o * .6], [6, 24 + o], [0, 24 + o]], N.rose); sym([[7, 16.5], [13, 15.5], [10.5, 25]], N.blanc); sym([[2, 16.5], [5, 16.5], [3.5, 20]], N.blanc); sym([[6.5, 24 + o], [10.5, 23 + o], [8.5, 17 + o]], N.blanc); sym([[0, 23 + o], [9, 23 + o], [14, 18 + o], [11, 28 + o], [0, 30 + o]], N.creme);
    sym([[0, 1], [6, 1], [5, 5], [1.5, 8], [0, 8]], N.nuit); for (const q of [[9, 10], [12, 12], [9, 13]]) sym([[q[0], q[1]], [q[0] + 1.3, q[1]], [q[0] + 1.3, q[1] + 1.3], [q[0], q[1] + 1.3]], N.nuit);
    /* sourcils froncés, yeux de foudre */
    sym([[3, -3], [20, -15], [25, -8], [8, 4]], N.nuit); sym([[7, -1], [20, -10], [20, -4], [11, 2]], N.oeil); this.contour(G, N.cont);
    const c = h => this.rvb(h); return this.rendu(G, [0, c("#ffc531"), c("#d9831c"), c("#ffe98a"), c("#1b1748"), c("#fff4d6"), c("#7a1022"), c("#ffffff"), c("#e9fbff"), c("#ff7f8d"), c("#0c0a2c")]);
  },
  eclair(t) {
    const S = this.sprites, k = Math.floor(t * 20), C = ["#ffffff", "#9db2ff", "#5f4bff"], J = ["#ffffff", "#fff07a", "#ffb61f"], p = this.p; S.b0 = S.b0 || this.bete(0); S.b1 = S.b1 || this.bete(1);
    const e = Math.min(1, t / .3), d = Math.round((1 - e) ** 2 * 60), ouvre = t > .4, tr = ouvre && !calme ? k % 2 : 0, q = Math.floor(k / 2);
    for (let i = 0; i < 4; i++) { const u = [62, 84, 150, 196][i]; this.ligne(u + (q * 13 + i * 29) % 16, -3, u - 14 + (q * 7 + i * 17) % 26, 74, 9, q * 5 + i, i % 2 ? 2 : 3, C); }
    this.x.drawImage(ouvre ? S.b1 : S.b0, d, 3 - (ouvre ? 1 : 0) + tr);
    const ye = 3 + 40 - 4 - (ouvre ? 1 : 0) + tr; for (const s of [-1, 1]) { const x = 126 + d + s * 14; if (ouvre) { for (let i = 0; i < 3; i++) this.ligne(x + s * 3, ye - 1, x + s * (18 + i * 7), ye - 26 + i * 13 + (q * 5 + i * 3) % 7, 4, q * 3 + i + s, 1, C); p(x - 4, ye - 1, 9, 2, "#ffffff"); } }
    for (let i = 0; i < 3; i++) { const a = [72, 90, 178][i] + d; this.ligne(a, 76, a + (q * 11 + i * 23) % 22 - 11, 54 + (q + i) % 3 * 5, 5, q * 9 + i, 1, J); }
  },

  /* ---- Drive Shot : un rapace fait de vent, le ballon dans les serres ---- */
  rapace(bat) {
    const G = this.grille(195, 130), cx = 126, cy = 46, N = { f: 1, m: 2, c: 3, b: 4, s: 5, cont: 6, halo: 7 }, inc = -.16, ci = Math.cos(inc), si = Math.sin(inc), T = ([a, b]) => [cx + a * ci - b * si, cy + a * si + b * ci];
    const sym = (pts, c, si2) => { for (const s of [1, -1]) this.poly(G, pts.map(([a, b]) => T([a * s, b])), c, si2); };
    const plume = (x, y, a, l, w, c, c2) => { const ux = Math.cos(a), uy = Math.sin(a), q = (u, v) => [x + ux * u - uy * v, y + uy * u + ux * v]; sym([q(0, -w * .5), q(l * .7, -w * .6), q(l, 0), q(l * .8, w * .55), q(0, w * .5)], c); sym([q(l * .15, -.5), q(l * .85, -.5), q(l * .85, .6), q(l * .15, .6)], c2, 1); };
    /* queue */
    for (let i = 3; i >= 0; i--) plume(0, 12, 1.57 - i * .2, 27 - i * 2, 6, i % 2 ? N.m : N.f, N.c);
    /* ailes : épaule, coude, poignet, puis les plumes en éventail */
    const E = [7, -6], K = [25, -13 - bat * 9], Q = [44, -9 - bat * 17];
    for (let i = 0; i < 6; i++) { const u = i / 6; plume(E[0] + (K[0] - E[0]) * u, E[1] + (K[1] - E[1]) * u + 3, 1.45 - u * .25, 19 + i, 7, i % 2 ? N.f : N.m, N.c); } for (let i = 0; i < 6; i++) { const u = i / 6; plume(K[0] + (Q[0] - K[0]) * u, K[1] + (Q[1] - K[1]) * u + 2, 1.2 - u * .3, 25 + i, 7, i % 2 ? N.m : N.f, N.c); }
    for (let i = 0; i < 8; i++) { const u = i / 7; plume(Q[0], Q[1], .95 - u * 1.45 - bat * .15, 29 + Math.sin(u * 2.6) * 11, 6.5, i % 2 ? N.f : N.m, N.c); }
    sym([[E[0] - 4, E[1] - 3], [K[0], K[1] - 5], [Q[0] + 3, Q[1] - 4], [Q[0] + 5, Q[1] + 3], [K[0], K[1] + 7], [E[0], E[1] + 11]], N.c); sym([[E[0] - 2, E[1] - 1], [K[0], K[1] - 4], [Q[0] + 2, Q[1] - 3], [Q[0] + 2, Q[1] - 1], [K[0], K[1] - 1], [E[0], E[1] + 3]], N.b, 1);
    /* corps, poitrail écaillé, pattes */
    sym([[0, -17], [7, -12], [11, -3], [10, 8], [5, 18], [0, 20]], N.m); sym([[0, -8], [6, -5], [7, 5], [3, 15], [0, 16]], N.c); for (let j = 0; j < 4; j++) sym([[0, -3 + j * 5], [3, -1 + j * 5], [5.5 - j, -4 + j * 5], [5 - j, -2 + j * 5], [3, .6 + j * 5], [0, -1.4 + j * 5]], N.f, 1);
    sym([[4, 9], [10, 10], [11, 18], [8, 24], [5, 23], [5, 16]], N.m);
    /* tête, bec crochu, regard */
    sym([[0, -31], [6, -30], [11, -25], [13, -28], [12, -19], [14, -18], [10, -14], [7, -8], [0, -7]], N.c); sym([[0, -31], [5, -30], [8, -26], [3, -20], [0, -20]], N.b); sym([[0, -22], [4, -19], [4.5, -14], [2, -10], [1, -5], [0, -4]], N.s); sym([[0, -22], [1.6, -19], [1.6, -13], [0, -11]], N.b); sym([[3, -21], [12, -27], [11, -20], [5, -17]], N.cont); sym([[5, -20.5], [10, -24], [9.5, -20.5], [6.5, -18.6]], N.b);
    this.contour(G, N.cont); this.contour(G, N.halo); const c = (h, a = 255) => [...this.rvb(h), a];
    return [this.rendu(G, [0, c("#2f8fe0", 225), c("#55b8f5", 232), c("#9fe6ff", 240), c("#f4feff"), c("#ffd76a"), c("#0f3f86"), c("#c6f6ff", 150)]), T];
  },
  feuille(t) {
    const S = this.sprites, k = Math.floor(t * 20), p = this.p; S.r = S.r || [0, .5, 1].map(b => this.rapace(b)); const e = Math.min(1, t / .4), n = calme ? 2 : t < .45 ? 2 : [2, 1, 0, 0, 1, 2, 2, 2][Math.floor((t - .45) * 14) % 8], [im, T] = S.r[n], x = Math.round((1 - e) ** 2 * 50), y = -Math.round((1 - e) ** 2 * 60) - 7 + (n === 0 ? -3 : 0);
    for (let i = 0; i < 12; i++) { const u = (i * 47 + k * 23) % 130, a = (i * 31) % 195; p(a, u - 20, i % 3 ? 1 : 2, 14 + i % 4 * 6, i % 2 ? "#dcfbff" : "#9adcf8"); }
    this.x.drawImage(im, x, y); const [bx, by] = T([0, 25]), X = Math.round(bx) + x, Y = Math.round(by) + y; this.ballon(X, Y, 10, t * 12);
    for (const s of [-1, 1]) for (const [a, b] of [[8, -9], [4, -11], [10, -4]]) { Fx.trait(p, X + s * 6, Y - 14, X + s * a, Y + b, 3, "#0f3f86"); Fx.trait(p, X + s * 6, Y - 14, X + s * a, Y + b, 1, "#f4feff"); p(X + s * a - (s < 0 ? 1 : 0), Y + b + 1, 2, 2, "#ffd76a"); }
  },

  /* ---- Boomerang Shot : la lame tourne autour du ballon ---- */
  banane(t) {
    const p = this.p, e = Math.min(1, t / .4), x = 126, y = 38, a = t * 11 + 2.2, r = 20 + 15 * e;
    /* deux bras droits et un coude arrondi, comme un vrai boomerang ; il tourne autour du ballon */
    const lame = (b, C, n) => { const q = g => [x + Math.cos(g) * r, y + Math.sin(g) * r], K = q(b); for (const [w, c] of [[n + 3, C[3]], [n, C[1]], [n - 4, C[0]]]) for (const s of [-1, 1]) { const B = q(b + s * 1.35); for (let i = 0; i <= 50; i++) { const k = i / 50, l = Math.max(1, Math.round(w - 2.5 * k)), u = K[0] + (B[0] - K[0]) * k, v = K[1] + (B[1] - K[1]) * k; for (let m = -(l >> 1); m <= l >> 1; m++) { const h = Math.round(Math.sqrt(Math.max(0, l * l / 4 - m * m))); p(Math.round(u) + m, Math.round(v) - h, 1, h * 2 + 1, c); } } if (w === n && C[2]) for (const k of [.62, .76]) { const u = K[0] + (B[0] - K[0]) * k, v = K[1] + (B[1] - K[1]) * k; this.rayures = (this.rayures || []).concat([[u, v]]); } } for (const [u, v] of this.rayures || []) p(Math.round(u) - 2, Math.round(v) - 2, 4, 4, C[2]); this.rayures = null; };
    lame(a - 1.05, ["#6a25c9", "#6a25c9", null, "#45189a"], 7); lame(a - .55, ["#a44dff", "#8f3fe6", null, "#5a1fb0"], 8); this.ballon(x, y, 8 + 5 * e, -t * 10, 1, 0, ["#ffffff", "#ecd6ff", "#a98ad0"]); lame(a, ["#ffffff", "#ff9dea", "#c02fb0", "#2a0d5e"], 10);
    for (let i = 0; i < 16; i++) { const u = (t * 1.5 + i * .31) % 1, g = i * 2.4 + t * 5, l = r + 4 + u * 40; p(Math.round(x + Math.cos(g) * l), Math.round(y + Math.sin(g) * l * .8), u < .5 ? 2 : 1, u < .5 ? 2 : 1, i % 2 ? "#ffdcff" : "#ff86e4"); }
  }
};
