/* Effets des quatre tirs spéciaux. Purement visuel : aucune influence sur la trajectoire ni sur l'issue, décidées dans moteur.js.
   fusee : Fire Shot, flammes ; eclair : Raiju Shot, foudre ; feuille : Drive Shot, cloche et plongée ; banane : Boomerang Shot, lames qui tournent.
   Coordonnées en unités du terrain, dessinées en gros pixels par dessinePx(). Pas de clignotement plein écran : un seul voile, qui s'assombrit puis s'efface. */
const Fx = {
  /* du plus clair au plus foncé */
  C: { fusee: ["#fff8cf", "#ffd23d", "#ff8a1f", "#e2331a", "#8c1710"], eclair: ["#ffffff", "#fff7a0", "#ffe02e", "#5f7dff", "#2a2f9e"], feuille: ["#ffffff", "#dcfbff", "#93e8ff", "#3fb4f2", "#1b5fa8"], banane: ["#ffffff", "#ffdcff", "#ff86e4", "#a44dff", "#4a1b9e"] },
  VIE: { fusee: .42, eclair: .38, feuille: .5, banane: .55 }, h: 0, s: null, parts: [], chocs: [], sec: 0, nuit: 0, ciel: 0,
  vide() { this.s = null; this.parts = []; this.chocs = []; this.sec = this.nuit = 0; },
  part(x, y, z, v, t, g, mont = 30) { const a = rnd(6.28), w = rnd(.3, 1) * v; this.parts.push({ x, y, z, vx: Math.cos(a) * w, vy: Math.sin(a) * w * .6, vz: rnd(.2, 1) * mont, t, t0: t, g, c: Math.floor(rnd(1, 4)) }); },
  /* hauteur affichée du ballon. Le Drive Shot monte plus haut à l'écran que dans le moteur : il dépasse la barre puis plonge, et rejoint la vraie hauteur devant le but */
  haut(B) { const S = B.sp; if (!S || S.g !== "feuille") return B.z; const v = Math.min(1, S.t / S.T * (S.D + 10) / S.D), w = Math.min(1, v / .95); return Math.max(B.z, 14 * v + Math.min(170, S.D * .53) * Math.sin(Math.PI * w ** 1.5)); },
  gros(B) { return B.sp && B.sp.g === "feuille" ? 1 + Math.min(1, this.haut(B) / 150) : 1; },
  /* un tir part */
  depart(g, x, y) { this.s = { g, h0: this.h, x, y, pts: [[x, y, 4, this.h]], fin: 0, but: 0 }; this.chocs.push({ x, y, z: 2, g, h: this.h, r: 34 }); this.sec = calme ? 0 : .22; for (let i = 0; i < (calme ? 6 : 20); i++) this.part(x, y, 3, 95, rnd(.25, .6), g, 60); },
  /* il finit : but, arret, poteau ou dehors */
  impact(r) { const s = this.s, B = M.B; if (!s || s.r) return; s.r = r; s.fin = s.fin || this.h; if (r === "dehors") return; this.chocs.push({ x: B.x, y: B.y, z: B.z, g: s.g, h: this.h, r: r === "but" ? 62 : 46, ciel: s.g === "eclair" }); this.sec = calme ? 0 : .3; for (let i = 0; i < (calme ? 8 : 34); i++) this.part(B.x, B.y, B.z, 130, rnd(.35, .9), s.g, 90); if (r === "but") s.but = this.h; },
  avance(dt) {
    this.h += dt; const s = this.s, B = M.B, vol = s && !s.fin; this.sec = Math.max(0, this.sec - dt); this.ciel += ((vol && s.g === "feuille" && B.vy < 0 ? 32 : 0) - this.ciel) * Math.min(1, dt * 5); this.nuit += ((vol ? .4 : 0) - this.nuit) * Math.min(1, dt * (vol ? 9 : 4)); if (this.nuit < .01) this.nuit = 0;
    if (vol && dt) { if (B.sp) { const z = this.haut(B), d = s.pts[s.pts.length - 1]; if (s.g === "feuille" && !s.cime && s.pts.length > 4 && z < d[2]) { s.cime = this.h; this.chocs.push({ x: B.x, y: B.y, z, g: s.g, h: this.h, r: 26 }); } s.pts.push([B.x, B.y, z, this.h]); if (!calme) { if (s.g === "fusee") for (let i = 0; i < 2; i++) this.part(B.x, B.y, B.z, 26, rnd(.3, .7), s.g, 42); if (s.g === "banane" && rnd() < .6) this.part(B.x, B.y, B.z, 50, rnd(.2, .5), s.g, 10); if (s.g === "feuille" && s.cime) this.part(B.x, B.y, z, 30, rnd(.2, .45), s.g, 20); } } else if (this.h - s.h0 > .12) s.fin = this.h; }
    if (s && s.fin && this.h - s.fin > 1.7) this.s = null;
    for (const q of this.parts) { q.t -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vx *= 1 - 2.2 * dt; q.vy *= 1 - 2.2 * dt; q.vz -= (q.g === "fusee" ? -12 : 90) * dt; if (q.z < 0) q.z = 0; } this.parts = this.parts.filter(q => q.t > 0); this.chocs = this.chocs.filter(c => this.h - c.h < .6);
  },
  secousse() { return this.sec > 0 ? [Math.round(rnd(-1, 1) * this.sec * 12), Math.round(rnd(-1, 1) * this.sec * 12)] : [0, 0]; },
  /* points de la traînée, tous les « pas » gros pixels : [x, y, âge de 0 à 1, distance, direction x, direction y, y au sol] */
  chaine(X, Y, pas) {
    const s = this.s, K = Px.K, vie = this.VIE[s.g], l = []; let d = 0, reste = 0;
    for (let i = s.pts.length - 1; i > 0; i--) { const [x1, y1, z1, h1] = s.pts[i], [x0, y0, z0, h0] = s.pts[i - 1], a = (this.h - h1) / vie; if (a > 1) break; const ax = X(x1), ay = Y(y1 - z1) - 3, bx = X(x0), by = Y(y0 - z0) - 3, n = hyp(bx - ax, by - ay) || .01, ux = (ax - bx) / n, uy = (ay - by) / n; for (let q = reste; q < n; q += pas) { const k = q / n, e = (this.h - (h1 + (h0 - h1) * k)) / vie; if (e <= 1) l.push([ax + (bx - ax) * k, ay + (by - ay) * k, Math.max(0, e), d + q, ux, uy, Y(y1 + (y0 - y1) * k)]); } reste = (reste - n) % pas; if (reste < 0) reste += pas; d += n; }
    return l;
  },
  trait(p, x0, y0, x1, y1, n, c) { const l = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= l; i++) p(Math.round(x0 + (x1 - x0) * i / l) - (n >> 1), Math.round(y0 + (y1 - y0) * i / l) - (n >> 1), n, n, c); },
  /* ligne brisée, refaite dix fois par seconde */
  foudre(p, x0, y0, x1, y1, ecart, C, graine, gros = 3) {
    let g = (Math.floor(this.h * (calme ? 0 : 10)) * 97 + graine * 31 + 7) >>> 0; const al = () => ((g = g * 1103515245 + 12345 >>> 0) >>> 8) % 1000 / 1000 - .5, n = Math.max(2, Math.round(hyp(x1 - x0, y1 - y0) / 7)), L = [[x0, y0]], dx = x1 - x0, dy = y1 - y0, d = hyp(dx, dy) || 1;
    for (let i = 1; i < n; i++) { const o = al() * ecart * 2; L.push([x0 + dx * i / n - dy / d * o, y0 + dy * i / n + dx / d * o]); } L.push([x1, y1]);
    for (const [w, c] of [[gros + 2, C[3]], [gros, C[2]], [1, C[0]]]) if (w > 0) for (let i = 1; i < L.length; i++) this.trait(p, ...L[i - 1], ...L[i], w, c); return L;
  },
  /* lame de boomerang : deux bras courbes */
  lame(p, x, y, r, a, C, n = 3) { for (const s of [-1, 1]) for (let i = 0; i <= r * 1.6; i++) { const k = i / (r * 1.6), b = a + s * (.35 + k * .75), q = r * (.15 + k * .85), w = Math.max(1, Math.round(n * (1.15 - k))); const u = Math.round(x + Math.cos(b) * q - Math.cos(a) * r * .45), v = Math.round(y + Math.sin(b) * q - Math.sin(a) * r * .45); p(u - (w >> 1) - 1, v - (w >> 1) - 1, w + 2, w + 2, C[3]); } for (const s of [-1, 1]) for (let i = 0; i <= r * 1.6; i++) { const k = i / (r * 1.6), b = a + s * (.35 + k * .75), q = r * (.15 + k * .85), w = Math.max(1, Math.round(n * (1.15 - k))); p(Math.round(x + Math.cos(b) * q - Math.cos(a) * r * .45) - (w >> 1), Math.round(y + Math.sin(b) * q - Math.sin(a) * r * .45) - (w >> 1), w, w, k < .5 ? C[0] : C[2]); } },
  anneau(p, x, y, rx, ry, n, c) { const m = Math.max(10, Math.round(rx * 4)); for (let i = 0; i < m; i++) { const a = i / m * 6.283; p(Math.round(x + Math.cos(a) * rx) - (n >> 1), Math.round(y + Math.sin(a) * ry) - (n >> 1), n, n, c); } },

  /* sous les joueurs : voile, marques au sol et traînée */
  dessous(p, X, Y, LW, LH) {
    if (this.nuit) p(0, 0, LW, LH, `rgba(4,8,28,${this.nuit.toFixed(2)})`); const s = this.s; if (!s) return; const C = this.C[s.g], h = this.h, cal = calme;
    if (s.g === "fusee") for (let i = 1; i < s.pts.length; i++) { const [x, y, , t] = s.pts[i], a = (h - t) / 1.5; if (a < 1) { const u = X(x), v = Y(y); p(u - 2, v, 4, 2, `rgba(35,16,8,${(.55 * (1 - a)).toFixed(2)})`); if (a < .6 && (i * 7 + Math.floor(h * 8)) % 3 === 0) p(u + i % 3 - 1, v, 1, 1, a < .3 ? C[1] : C[3]); } } /* herbe brûlée */
    const L = this.chaine(X, Y, s.g === "eclair" ? 8 : 1.4); if (!L.length) return;
    if (s.g === "fusee") for (let c = 4; c >= 0; c--) { const R = [3, 6, 9, 12, 14][c]; for (const [x, y, a] of L) { const n = Math.round(R * (1 - a) ** .75 * (cal ? 1 : rnd(.72, 1.18))); if (n < 1 || a > [.3, .5, .7, .9, 1][c]) continue; p(Math.round(x + (cal ? 0 : rnd(-1, 1) * a * 4)) - (n >> 1), Math.round(y - a * 9) - (n >> 1), n, n, C[c]); } }
    if (s.g === "eclair") { /* une seule ligne brisée, dessinée couche par couche : contour, corps, cœur */
      const q = Math.floor(h * (cal ? 0 : 12)), Z = L.map(([x, y, a, d, ux, uy], i) => { const o = i ? (((i * 7919 + q * 104729) % 1000) / 1000 - .5) * 11 * (i % 2 ? 1 : -1) : 0; return [x - uy * o, y + ux * o, a]; });
      for (const [e, c] of [[4, C[3]], [1, C[2]], [-2, C[0]]]) for (let i = 1; i < Z.length; i++) { const w = Math.round(5 * (1 - Z[i][2]) + .6) + e; if (w > 0 || e > 0) this.trait(p, Z[i - 1][0], Z[i - 1][1], Z[i][0], Z[i][1], Math.max(1, w), c); } for (let i = 2; i < L.length; i += 4) { const [x, y, a, d, ux, uy, sol] = L[i], q = Math.round(d) % 2 ? 1 : -1; if (a < .75) this.foudre(p, x, y, x + q * (9 + i % 3 * 5) + ux * 3, y + 7 + i % 4 * 2, 3, C, i + 40, 1); if (i % 8 === 2 && a < .6) this.foudre(p, x, y, x - q * 4, sol + 2, 3, C, i + 80, 1); } }
    if (s.g === "feuille") for (const [e, c] of [[2, C[4]], [0, C[2]], [-2, C[0]]]) for (const [x, y, a] of L) { const n = Math.round(4 * (1 - a)) + e; if (n > 0 && a < [.95, .8, .5][(2 - e) / 2]) p(Math.round(x) - (n >> 1), Math.round(y) - (n >> 1), n, n, c); } /* un seul ruban, pour qu'on lise la cloche */
    if (s.g === "banane") { for (let c = 3; c >= 1; c--) for (const [x, y, a, , ux, uy] of L) { const n = Math.round([0, 1, 3, 5][c] * (1 - a) + .3); if (n) p(Math.round(x) - (n >> 1), Math.round(y) - (n >> 1), n, n, C[c]); } let der = 0; for (const [x, y, a, d] of L) if (d - der > 30 && a < .9) { der = d; this.lame(p, x, y, 15 * (1 - a * .45), h * 15 - d * .09, a < .45 ? [C[1], C[1], C[2], C[3]] : [C[2], C[2], C[3], C[4]], a < .45 ? 3 : 2); } }
  },
  /* autour du ballon, au moment où il est dessiné ; x, y : centre à l'écran, sol : hauteur du sol */
  ballon(p, x, y, sol, B) {
    const s = this.s; if (!s || !B.sp) return; const C = this.C[s.g], h = this.h;
    if (s.g === "fusee") for (const [c, r] of [[4, 10], [3, 8.5], [2, 6.8], [1, 5]]) { const R = r * (calme ? 1 : rnd(.9, 1.1)); for (let j = -Math.ceil(R); j <= R; j++) { const l = Math.round(Math.sqrt(Math.max(0, R * R - j * j))); if (l) p(x - l, y + j, l * 2, 1, C[c]); } }
    if (s.g === "eclair") { this.anneau(p, x, y, 8, 8, 2, C[3]); this.anneau(p, x, y, 7, 7, 1, C[2]); for (let i = 0; i < 4; i++) { const a = i * 1.57 + Math.floor(h * 10) * 1.1; this.foudre(p, x + Math.cos(a) * 5, y + Math.sin(a) * 5, x + Math.cos(a) * 15, y + Math.sin(a) * 13, 3, C, i + 120, 1); } }
    if (s.g === "feuille") { /* repère au sol, puis l'air qui s'écrase sous le ballon quand il plonge */
      const r = Math.round(4 * this.gros(B)); for (let v = y + r + 4; v < sol - 3; v += 5) p(x, v, 1, 2, C[2]); this.anneau(p, x, sol, 8, 4, 1, C[1]);
      if (s.cime) { const k = Math.min(1, (h - s.cime) / .12); for (let i = -3; i <= 3; i++) { const l = Math.round((30 - Math.abs(i) * 6) * k); p(x + i * 3, y - r - 2 - l + Math.abs(i) * 2, Math.abs(i) < 2 ? 2 : 1, l, i % 2 ? C[2] : C[0]); } for (const [q, n, c] of [[6, 2, C[2]], [4, 2, C[0]]]) for (let i = -12; i <= 12; i++) { const a = 1.571 + i * .1; p(Math.round(x + Math.cos(a) * (r + q)), Math.round(y + Math.sin(a) * (r + q)), n, n, c); } }
    }
    if (s.g === "banane") { this.lame(p, x, y, 23, h * 15, C, 5); this.anneau(p, x, y, 17, 17, 1, C[2]); }
  },
  /* par-dessus tout : particules, ondes de choc, but en feu ou foudroyé */
  dessus(p, X, Y) {
    const K = Px.K, h = this.h, s = this.s;
    if (s && s.but && h - s.but < 1.1) { const t = M.goalBy, C = this.C[s.g], a = (h - s.but) / 1.1, y = Y(t ? H : 0) - (t ? 0 : 2), gl = X(CX - GW), gr = X(CX + GW), ht = Math.round(GH * K); if (s.g === "eclair") { for (let i = 0; i < 5; i++) if (a < .75) { const u = gl + (gr - gl) * ((i * 37 + Math.floor(h * 10) * 13) % 100) / 100; this.foudre(p, u, y - ht, u + (i % 2 ? 14 : -14), y - 2, 4, C, i + 200, 1); } for (const q of [gl, gr]) this.foudre(p, q, y, q, y - ht, 2, C, q, 1); } else for (let i = 0; i < (calme ? 14 : 46); i++) { const u = rnd(gl, gr), v = s.g === "fusee" ? rnd() ** 2 : rnd(), n = Math.max(1, Math.round((s.g === "fusee" ? 6 : 3) * (1 - a) * (1 - v * .6))); if (rnd() > a) p(Math.round(u), Math.round(y - v * ht * 1.15) - n, n, n, C[Math.min(3, Math.floor(v * 3) + (rnd() < .5 ? 1 : 0))]); } }
    for (const q of this.parts) { const n = q.t / q.t0 > .6 ? 2 : 1, C = this.C[q.g]; p(X(q.x), Y(q.y - q.z), n, n, C[q.t / q.t0 > .75 ? 0 : q.c]); }
    for (const c of this.chocs) { const u = (h - c.h) / .5; if (u > 1) continue; const C = this.C[c.g], x = X(c.x), y = Y(c.y - c.z), r = c.r * K * (1 - (1 - u) ** 2); this.anneau(p, x, y, r, r * .55, u < .4 ? 3 : 1, C[u < .3 ? 0 : 2]); if (u > .12) this.anneau(p, x, y, r * .7, r * .38, 1, C[3]); if (u < .22) { const n = Math.round(16 * (1 - u * 3)); p(x - (n >> 1), y - 1, n, 3, C[0]); p(x - 1, y - (n >> 1), 3, n, C[0]); } if (c.ciel && u < .6) this.foudre(p, x + 18, -4, x, y, 9, C, 300, u < .3 ? 5 : 2); if (c.g === "banane" && u < .7) this.lame(p, x, y, 12 + u * 26, h * 14, C, 3); }
  },
  /* pendant l'annonce du tir : l'énergie monte autour du tireur */
  charge(p, X, Y) {
    Affiche.image(); const t = M.tireur; if (!t) return; const C = this.C[t.special] || this.C.fusee, n = performance.now() / 1000, x = X(t.x), y = Y(t.y); this.anneau(p, x, y, 13 + Math.sin(n * 9) * 2, 6, 2, C[2]); this.anneau(p, x, y, 18 + Math.sin(n * 9) * 2, 8, 1, C[3]);
    for (let i = 0; i < 26; i++) { const u = (n * 1.3 + i * .137) % 1, a = i * 2.4 + n * 2, r = 15 * (1 - u * .5), m = u < .5 ? 2 : 1; p(Math.round(x + Math.cos(a) * r), Math.round(y - u * 46), m, t.special === "fusee" || !t.special ? m + 1 : m, C[Math.floor(u * 4)]); }
    if (t.special === "eclair") for (let i = 0; i < 2; i++) this.foudre(p, x + (i ? 15 : -15), y - 40, x + (i ? 9 : -9), y, 4, C, i + Math.floor(n * 10), 1); if (t.special === "banane") this.lame(p, x, y - 20, 24, n * 9, C, 3);
  }
};
