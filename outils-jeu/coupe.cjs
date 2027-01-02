/* Chances de se qualifier en match de coupe (prolongations et tirs au but compris), avec le joueur artificiel de simuler.cjs.
   Coupes entières, avec l'ajustement d'une coupe à l'autre : node outils-jeu/coupe.cjs [niveau] [nombre de coupes] suite [délai] [imprécision]
   Usage : node outils-jeu/coupe.cjs [niveau] [matchs par réglage] [réglages séparés par des virgules] [délai du pouce] [imprécision]
   .3 et .3 : le profil qui ressemblait le plus aux parties d'Axel. Plus haut = joueur moins bon. */
const [niveau = "normal", nb = "200", reglages = "-3,-2,-1,0,1,2,3", r = ".3", k = ".3"] = process.argv.slice(2);
const { Match, W, H, reglageCoupe, apresCoupe } = require("../jeu/moteur.js"), { EQUIPES, ELAN } = require("../jeu/donnees.js");
const CX = W / 2, RYTHME = .75, DUREE = 90, hyp = Math.hypot, rnd = Math.random, R = +r, K = +k, style = "pose", gauss = () => (rnd() + rnd() + rnd() - 1.5) / .75;
const val = p => p.pos === "G" ? p.def * 2 + p.pas * .2 : p.vit + p.pas + (p.pos === "D" ? p.def * 2 : p.tir * 1.5);
const onze = Object.fromEntries(Object.entries(EQUIPES).map(([c, l]) => { const s = l.map(([n, nom, pos, vit, tir, pas, def, special]) => ({ n, nom, pos, vit, tir, pas, def, special })).sort((a, b) => val(b) - val(a)), t = (p, k) => s.filter(x => x.pos === p).slice(0, k); return [c, [...t("G", 1), ...t("D", 2), ...t("M", 2), ...t("A", 2)]]; }));


function match(reglage, nous, eux) {
  const b = { facile: -5, normal: 0, expert: 5 }[niveau], adv = onze[eux].map(p => ({ ...p, vit: Math.min(95, p.vit + b), tir: Math.min(95, p.tir + b), pas: Math.min(95, p.pas + b), def: Math.min(95, p.def + b) }));
  const m = new Match({ nini: onze[nous].map(p => ({ ...p })), adv, niveau, elan: [ELAN[nous], ELAN[eux]], forme: reglage, mi: DUREE * RYTHME, prolonge: true });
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
    m.step(dt); if (m.state === "half") { if (m.half === 4) { m.seance(); break; } m.second(); }
  }
  if (m.state !== "tab") return [m.score[0] > m.score[1], m.half > 2, false];
  /* tirs au but : visée moyenne, gardien au hasard une fois sur deux, sinon il lit l'élan */
  let x = 0, pw = 0, lit = rnd() < .5; for (let i = 0; m.state === "tab" && i < 40000; i++) { if (m.tab.ph === "vise") { if (!m.charge) { x = (rnd() < .5 ? -1 : 1) * (.3 + rnd() * .7); pw = .3 + rnd() * .5; m.in = { x, y: -.5 }; m.shootDown(); } else if (m.charge >= pw) m.shootUp(); } else if (m.tab.t) m.in = { x: lit ? -m.tab.elan : rnd() < .5 ? -1 : 1, y: 0 }; m.step(dt); }
  return [m.gagne === 0, true, true];
}
const C = Object.keys(EQUIPES);
if (reglages === "suite") { /* une carrière de coupes ; on la coupe en deux pour voir la mise en route à part */
  let g, V = [], P = [0, 0, 0], T = [0, 0, 0]; const N = +nb; for (let i = 0; i < N; i++) { const a = C[i % 8], adv = C.filter(c => c !== a).sort(() => rnd() - .5); let t = 0; for (; t < 3; t++) { T[t]++; if (!match(reglageCoupe(g, niveau, t), a, adv[t])[0]) break; P[t]++; } V.push(t === 3); g = apresCoupe(g, niveau, t === 3); }
  const pc = l => Math.round(100 * l.filter(Boolean).length / l.length) + " %"; console.log(`${niveau} joueur ${r}/${k} : ${N} coupes, gagnées ${pc(V)} (5 premières ${pc(V.slice(0, 5))}, ensuite ${pc(V.slice(5))}) | tours passés : quart ${Math.round(100 * P[0] / T[0])} %, demi ${Math.round(100 * P[1] / T[1])} %, finale ${Math.round(100 * P[2] / T[2])} % | réglage final ${g}`);
} else for (const g of reglages.split(",")) { let q = 0, p = 0, t = 0; for (let i = 0; i < +nb; i++) { const a = C[i % 8], [w, x, y] = match(+g, a, C.filter(c => c !== a)[Math.floor(rnd() * 7)]); q += w; p += x; t += y; } console.log(`${niveau} réglage ${g.padStart(4)} joueur ${r}/${k} : qualifié ${Math.round(100 * q / nb)} % | prolongations ${Math.round(100 * p / nb)} %, dont tirs au but ${Math.round(100 * t / nb)} %`); }
