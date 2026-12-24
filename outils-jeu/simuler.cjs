/* Simule des matchs entre les vraies équipes avec un joueur artificiel, pour régler la difficulté sans jouer des dizaines de parties.
   Usage : node outils-jeu/simuler.cjs [niveau] [matchs contre chaque adversaire] [réglage de départ] [équipe, ou « toutes »] [profil, 0 à 4]
   Exemple : node outils-jeu/simuler.cjs normal 20 -1 "Kakao FC"
   Chaque équipe affronte les sept autres, meilleur onze contre meilleur onze.
   À lire comme une tendance : un vrai joueur se débrouille autrement. Toujours confirmer avec l'écran de fin de vraies parties. */
const [niveau = "normal", nb = "20", reglage = "-1", qui = "toutes", profil = "4"] = process.argv.slice(2);
const { Match, W, H } = require("../jeu/moteur.js"), { EQUIPES } = require("../jeu/donnees.js");
const CX = W / 2, RYTHME = .75, DUREE = 90, N = +nb, hyp = Math.hypot, rnd = Math.random;
const gauss = () => (rnd() + rnd() + rnd() - 1.5) / .75;

/* r : délai entre deux décisions (secondes réelles) ; k : imprécision du pouce.
   colle : court sur le porteur et tacle de loin ; pose : reste entre le ballon et le but ; coupe : cherche à couper les passes.
   Le profil « pose, lent » est celui qui ressemblait le plus aux vraies parties d'Axel. */
const PROFILS = [["colle, rapide", "colle", .1, .1], ["colle, moyen", "colle", .25, .3], ["coupe, rapide", "coupe", .12, .15], ["pose, rapide", "pose", .1, .1], ["pose, lent", "pose", .3, .3]];

/* même choix du onze que meilleurs() dans jeu.js, en 2-2-2 */
const val = p => p.pos === "G" ? p.def * 2 + p.pas * .2 : p.vit + p.pas + (p.pos === "D" ? p.def * 2 : p.tir * 1.5);
const onze = Object.fromEntries(Object.entries(EQUIPES).map(([c, l]) => { const s = l.map(([n, nom, pos, vit, tir, pas, def, special]) => ({ n, nom, pos, vit, tir, pas, def, special })).sort((a, b) => val(b) - val(a)), t = (p, k) => s.filter(x => x.pos === p).slice(0, k); return [c, [...t("G", 1), ...t("D", 2), ...t("M", 2), ...t("A", 2)]]; }));

function match(style, R, K, S, nous, eux) {
  const vus = [0, 0]; let cote = 0, encours = -1;
  const b = { facile: -5, normal: 0, expert: 5 }[niveau];
  const m = new Match({
    nini: onze[nous].map(p => ({ ...p })), adv: onze[eux].map(p => ({ ...p, vit: Math.min(95, p.vit + b), tir: Math.min(95, p.tir + b), pas: Math.min(95, p.pas + b), def: Math.min(95, p.def + b) })), niveau, forme: +reglage, mi: DUREE * RYTHME,
    on: (e, p) => { if (e === "special") { S.sp[p.t]++; vus[p.t]++; cote = rnd() < .5 ? -1 : 1; } if (e === "but" && encours === p.t) S.spb[p.t]++; if (e === "special") encours = p.t; else if (e === "but" || e === "arret" || e === "dehors" || e === "poteau") encours = -1; if (e === "frappe" && p.t && hyp(CX - p.x, H - p.y) > 185) S.loin++; }
  });
  const kick = m.kick; m.kick = function (p, a, c, d, o) { if (p.t && p.role !== "G" && !(o && o.shot)) { S.passes++; if (o && o.to && o.to.y < p.y - 12) S.arriere++; } kick.call(this, p, a, c, d, o); };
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
    if (m.cine && m.tireur.t) m.in = { x: cote, y: 0 }; /* plongeon au hasard */
    m.step(dt); if (m.state === "half") m.second();
  }
  S.zero += !vus[0]; const [a, c] = m.score; S.r[a > c ? 0 : a < c ? 2 : 1]++;
  for (const t of [0, 1]) { S.buts[t] += m.score[t]; S.tirs[t] += m.st.tirs[t]; S.cadres[t] += m.st.cadres[t]; S.poss[t] += m.st.poss[t]; }
}

const [nom, style, R, K] = PROFILS[+profil], clubs = Object.keys(EQUIPES);
console.log(`Niveau ${niveau}, ${N} matchs contre chacun des sept adversaires, réglage de départ ${reglage}, profil « ${nom} ». Dans chaque paire : nous - eux.`);
for (const c of clubs) {
  if (qui !== "toutes" && c !== qui) continue; const S = { buts: [0, 0], tirs: [0, 0], cadres: [0, 0], poss: [0, 0], r: [0, 0, 0], loin: 0, passes: 0, arriere: 0, sp: [0, 0], spb: [0, 0], zero: 0 }, T = 7 * N, d = [];
  for (const e of clubs) if (e !== c) { const a = S.buts[0] + S.buts[1]; for (let i = 0; i < N; i++) match(style, R, K, S, c, e); d.push(`${e.split(" ").pop()} ${((S.buts[0] + S.buts[1] - a) / N).toFixed(1)}`); }
  const p = l => l.map(x => (x / T).toFixed(1)).join(" - ");
  console.log(c.padEnd(20), "total", ((S.buts[0] + S.buts[1]) / T).toFixed(1), "| buts", p(S.buts), "| tirs", p(S.tirs), "| V/N/D", S.r.map(x => Math.round(100 * x / T) + "%").join(" "), "| tirs spéciaux", p(S.sp), "dont marqués", p(S.spb), "| matchs sans", Math.round(100 * S.zero / T) + "%", "| total par adversaire :", d.join(", "));
}
