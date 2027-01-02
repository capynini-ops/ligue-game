/* Chances d'être champion, sur des saisons entières : adaptation des adversaires et résultats des autres clubs comme dans jeu.js.
   Usage : node outils-jeu/saison.cjs [niveau] [carrières de quatre saisons] [délai du pouce] [imprécision]
   Joueur artificiel : voir simuler.cjs et coupe.cjs. Pour essayer d'autres pas d'adaptation : ADAPTE='{"large":0.5}' devant la commande. */
const [niveau = "normal", nb = "10", r = ".3", k = ".3"] = process.argv.slice(2);
const { Match, W, H, adapte, ADAPTE } = require("../jeu/moteur.js"), { EQUIPES, ELAN, CALENDRIER } = require("../jeu/donnees.js");
if (process.env.ADAPTE) Object.assign(ADAPTE, JSON.parse(process.env.ADAPTE));
const CX = W / 2, RYTHME = .75, DUREE = 90, hyp = Math.hypot, rnd = Math.random, R = +r, K = +k, style = "pose", gauss = () => (rnd() + rnd() + rnd() - 1.5) / .75, cl = (v, a, b) => Math.max(a, Math.min(b, v));
const val = p => p.pos === "G" ? p.def * 2 + p.pas * .2 : p.vit + p.pas + (p.pos === "D" ? p.def * 2 : p.tir * 1.5);
const EFF = Object.fromEntries(Object.entries(EQUIPES).map(([c, l]) => [c, l.map(([n, nom, pos, vit, tir, pas, def, special]) => ({ n, nom, pos, vit, tir, pas, def, special }))])), C = Object.keys(EFF);
const onze = (l, f = val) => { const s = [...l].sort((a, b) => f(b) - f(a)), t = (p, k) => s.filter(x => x.pos === p).slice(0, k); return [...t("G", 1), ...t("D", 2), ...t("M", 2), ...t("A", 2)]; };
const FORCE = (() => { const f = Object.fromEntries(C.map(c => [c, onze(EFF[c]).reduce((a, p) => a + val(p) / (p.pos === "G" ? 2.2 : p.pos === "D" ? 4 : 3.5), 0) / 7])), m = C.reduce((a, c) => a + f[c], 0) / 8; for (const c in f) f[c] -= m; return f; })();
const poisson = l => { let k = 0, p = Math.exp(-l), s = 1; for (;;) { s *= rnd(); if (s < p || k > 7) return k; k++; } };
function match(reglage, nini, eux, nous) {
  const b = { facile: -5, normal: 0, expert: 5 }[niveau], adv = onze(EFF[eux]).map(p => ({ ...p, vit: Math.min(95, p.vit + b), tir: Math.min(95, p.tir + b), pas: Math.min(95, p.pas + b), def: Math.min(95, p.def + b) }));
  const m = new Match({ nini, adv, niveau, elan: [ELAN[nous], ELAN[eux]], forme: reglage, mi: DUREE * RYTHME });
  let rf = 0, w = 0, ch = 0, px = 0, py = 0, kx = 0, ky = 0; const dt = 1 / 60;
  for (let i = 0; m.state !== "end" && i < 90000; i++) {
    rf -= dt / RYTHME; w -= dt / RYTHME; const o = m.B.o, c = m.ctrl;
    if (m.peutSpecial() && o.y < 330) m.special();
    if (m.owns()) {
      if (rf <= 0) {
        rf = R; let pres = null, pd = 60;
        for (const q of m.P) if (q.t && q.role !== "G" && q.y < o.y + 8) { const d = hyp(q.x - o.x, q.y - o.y); if (d < pd) { pd = d; pres = q; } }
        let x = (CX - o.x) * .5, y = -o.y - 20, n = hyp(x, y); x /= n; y /= n; if (pres) x += pres.x > o.x ? -.9 : .9; n = hyp(x, y); px = x / n; py = y / n;
        if (!ch && w <= 0) {
          if (hyp(o.x - CX, o.y) < 180) { m.shootDown(); ch = .3; w = .6; px = rnd() > .5 ? 1 : -1; py = -.5; }
          else if ((pd < 34 || o.role === "G") && rnd() < .8) { m.in = { x: px, y: py }; m.passBtn(); w = .5; }
        }
      }
      if (ch) { ch -= dt / RYTHME; if (ch <= 0) { ch = 0; m.shootUp(); } }
      m.in = { x: px, y: py };
    } else {
      ch = 0;
      if (rf <= 0) {
        rf = R; const q = o || m.B, gx = CX - q.x, gy = H - q.y, n = hyp(gx, gy) || 1, d = hyp(q.x - c.x, q.y - c.y); let x = q.x + q.vx * .2, y = q.y + q.vy * .2;
        if (style === "pose") { const e = d > 40 ? 22 : 4; x += gx / n * e; y += gy / n * e; }
        if (style === "coupe" && o && o.t && d > 45) { const z = m.P.filter(u => u.t && u !== o && u.role !== "G").sort((a, b) => hyp(a.x - c.x, a.y - c.y) - hyp(b.x - c.x, b.y - c.y))[0]; x = (o.x + z.x * 2) / 3; y = (o.y + z.y * 2) / 3; }
        const a = Math.atan2(y - c.y, x - c.x) + gauss() * K; kx = Math.cos(a); ky = Math.sin(a);
        if (d > 110 && rnd() < .5) m.changer();
        else if (o && o.t && o.role !== "G" && !(c.slide > 0 || c.debout > 0 || c.stun > 0)) { const z = m.portee(c); if (z < 31 || style === "colle" && z < 95 && rnd() < .5 || style === "coupe" && z < 60 && rnd() < .3) m.shootDown(); }
      }
      m.in = { x: kx, y: ky };
    }
    m.step(dt); if (m.state === "half") { m.second(); }
  }
  return m.score;
}
const S = [0, 1, 2, 3].map(() => ({ n: 0, champ: 0, pts: 0, v: 0, nul: 0, d: 0, rang: 0, aj: 0 })); let premier = [], dernier = [];
for (let c = 0; c < +nb; c++) { const nous = C[c % 8]; let a = -1, n = 0; for (let s = 0; s < 4; s++) { const T = Object.fromEntries(C.map(c => [c, [0, 0]])), z = S[s]; z.n++;
  const compte = (a, b, x, y) => { T[a][0] += x > y ? 3 : x === y ? 1 : 0; T[b][0] += y > x ? 3 : x === y ? 1 : 0; T[a][1] += x - y; T[b][1] += y - x; };
  CALENDRIER.forEach(([, l], j) => { for (const [p, q] of l) if (p === nous || q === nous) {
      const xi = onze(EFF[nous]).map(e => ({ ...e })), eux = p === nous ? q : p; z.aj += a; const [x, y] = match(a, xi, eux, nous); compte(nous, eux, x, y);
      z[x > y ? "v" : x < y ? "d" : "nul"]++; (j < 7 ? premier : dernier).push(x > y); a = adapte(a, x - y, niveau, n++);
    } else { const e = cl((FORCE[p] - FORCE[q]) * .14, -.8, .8); compte(p, q, poisson(1.7 + e), poisson(1.4 - e)); } });
  const cl_ = Object.entries(T).sort((a, b) => b[1][0] - a[1][0] || b[1][1] - a[1][1]), rang = cl_.findIndex(e => e[0] === nous) + 1; z.champ += rang === 1; z.rang += rang; z.pts += T[nous][0]; } }
const pc = (a, b) => Math.round(100 * a / b) + " %", J = CALENDRIER.length, un = S[0], su = S.slice(1).reduce((a, b) => Object.fromEntries(Object.keys(a).map(k => [k, a[k] + b[k]])));
const dit = (t, z) => `${t} : champion ${pc(z.champ, z.n)}, rang moyen ${(z.rang / z.n).toFixed(1)}, ${(z.pts / z.n).toFixed(0)} points sur ${3 * J}, V/N/D ${pc(z.v, z.n * J)} ${pc(z.nul, z.n * J)} ${pc(z.d, z.n * J)}, réglage moyen ${(z.aj / z.n / J).toFixed(1)}`;
console.log(`${niveau}, joueur ${r}/${k}\n  ${dit("1re saison", un)}\n  ${dit("suivantes ", su)}\n  victoires : 1re moitié ${pc(premier.filter(Boolean).length, premier.length)}, 2e moitié ${pc(dernier.filter(Boolean).length, dernier.length)}`);
