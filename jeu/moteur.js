/* Moteur de match : règles, physique du ballon et intelligence des joueurs.
   Aucune dépendance à l'affichage. Unités : W x H = la pelouse. Nini FC (équipe 0) attaque vers le haut. */
const W = 440, H = 720, CX = W / 2, GW = 58, GH = 36, G = 420;
const cl = (v, a, b) => v < a ? a : v > b ? b : v;
const hyp = Math.hypot;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 0.75;

/* Points de jauge pour le tir spécial (100 pour le remplir) : passe réussie, ballon repris, tir cadré arrêté, arrêt de votre gardien, but.
   La jauge adverse suit les mêmes points, multipliés par rival selon le niveau. */
const JAUGE = { passe: 1.9, ballon: 3.4, cadre: 6, arret: 4.5, but: 8, rival: { facile: .45, normal: .72, expert: .95 } };
const ARRET = [1, 0, 0, 0]; /* tirs spéciaux : chaque gardien en arrête exactement un sur quatre, dans un ordre tiré au sort (sacs, gardés d'un match à l'autre) */
const ZONE_A = .52; /* avancée à partir de laquelle l'adversaire peut lancer son tir spécial : il doit avoir passé le milieu de terrain. Vous : .44 */
/* poids de la note du gardien sur les frappes normales, par point au-dessus ou en dessous de 80 : vitesse vers le ballon, ballons gardés */
const GANT = { v: 8, a: .012 };
const BLOQUE = 1; /* secondes sur place avant qu'un porteur adverse cherche une autre solution */
/* dégagement : distance au sol pour une puissance nulle, puis ce que la puissance ajoute ; aide : rayon dans lequel un partenaire attire la chute du ballon */
const DEGAGE = { joueur: [110, 300], gardien: [190, 280], aide: 95 };
/* durée des gestes de première intention, en secondes, et précision perdue ; v : vitesse de frappe par rapport à un tir posé */
const GESTES = { volee: { t: .36, v: 1, e: 0 }, coup: { t: .46, v: .84, e: 2 }, ciseau: { t: .6, v: .97, e: 3 }, retourne: { t: .7, v: .97, e: 4 } };
/* sorties de votre gardien. ballon : distance à laquelle il va chercher un ballon libre ; bras : portée de ses mains sur ce ballon ; pieds : distance à laquelle il plonge dans les pieds ;
   v : vitesse de cette sortie ; saut : distance à laquelle il peut se jeter dessus, avec une chance reprise de tenter ; chance : réussite de base ; rate : secondes au sol s'il rate ; repos : secondes avant de retenter */
const SORTIE = { ballon: 72, v: 165, bras: 24, saut: 46, reprise: .6, pieds: 21, chance: .56, rate: .45, repos: 1 };
const PATIENCE = 4.5; /* secondes balle au pied sur un côté avant de centrer coûte que coûte */
const REACTION = .8; /* secondes entre la jauge adverse pleine et leur tir spécial, au plus tôt */
const ATTENTE = 6; /* secondes sans frappe de loin après un coup d'envoi adverse */

/* Fin de chaque période, en minutes : deux mi-temps, puis deux prolongations de 15 minutes. */
const FINS = [45, 90, 105, 120];
/* Temps additionnel : à la fin d'une période, l'action en cours va jusqu'au bout (sortie, ballon perdu, arrêt ou but).
   calme : secondes après lesquelles on siffle si le ballon est loin du but visé ; max : durée à ne pas dépasser. */
const ADDITIONNEL = { calme: 14, max: 30 };
/* Tirs au but. lu : chance que le gardien adverse parte du bon côté ; indice : chance que la course d'élan adverse trahisse à coup sûr le côté visé, sinon elle part d'un côté au hasard ;
   rate : chance que l'adversaire manque le cadre ; large : part de la demi-largeur du but que l'on peut viser. */
const TAB = { lu: { facile: .3, normal: .4, expert: .48 }, indice: { facile: .55, normal: .35, expert: .2 }, rate: { facile: .1, normal: .06, expert: .03 }, large: .84, point: 76 };
const JOIE = 3.9; /* durée d'une célébration de but, ralenti du début compris */
/* célébrations : tirées au sort, jamais la même deux fois de suite dans le match. Un joueur ne refait pas l'une de ses quatre dernières ;
   ceux qui ont une célébration connue (propriété cel) la sortent un peu plus souvent que les autres, environ une fois sur trois.
   EN_CHOEUR : ses coéquipiers la font avec lui, alignés à ses côtés. */
const CELEBRATIONS = ["glisse", "ventre", "salto", "avion", "tourne", "croises", "ouverts", "danse", "berceau", "telephone", "chut", "coeur", "archer", "salut", "pompes"], EN_CHOEUR = ["danse", "berceau", "salut", "pompes"];
const PLACES = [[-31, 9], [31, 9], [-29, -17], [29, -17], [0, -30]]; /* coéquipiers autour du buteur, jamais devant lui */
let derniere = null; const FAITES = new Map(); /* dernières célébrations de chaque joueur */
const celebration = (p, l = CELEBRATIONS) => {
  const f = FAITES.get(p.nom) || [], libres = l.filter(x => x !== derniere && !f.includes(x)), c = p.cel && !f.slice(-2).includes(p.cel) && rnd() < .45 ? p.cel : libres[Math.floor(rnd(libres.length))] || l[0];
  FAITES.set(p.nom, [...f, c].slice(-4)); return derniere = c;
};
const FETE = 3; /* secondes de célébration des vainqueurs */

const FORMATIONS = {
  "2-2-2": [["D", -.42, .19], ["D", .42, .19], ["M", -.5, .47], ["M", .5, .47], ["A", -.3, .75], ["A", .3, .75]],
  "2-3-1": [["D", -.42, .19], ["D", .42, .19], ["M", -.68, .5], ["M", 0, .42], ["M", .68, .5], ["A", 0, .76]],
  "3-2-1": [["D", -.62, .22], ["D", 0, .16], ["D", .62, .22], ["M", -.42, .5], ["M", .42, .5], ["A", 0, .76]],
  "2-1-3": [["D", -.42, .19], ["D", .42, .19], ["M", 0, .43], ["A", -.68, .72], ["A", 0, .77], ["A", .68, .72]]
};
/* Niveau : vitesse, délai de décision, erreur, réussite des duels, r réussite de vos tacles, g fréquence des tacles,
   c vitesse de conduite, p temps de pose après une récupération, f envie de tirer, l goût pour les frappes de loin,
   x réglage le plus haut que les adversaires peuvent atteindre en progressant */
const NIVEAUX = {
  facile: { v: .87, d: 1.75, e: 1.75, t: .65, r: .72, g: .45, c: .755, p: .7, f: .85, l: .6, x: 5 },
  normal: { v: .905, d: 1.5, e: 1.5, t: .8, r: .62, g: .7, c: .785, p: .5, f: .9, l: 1, x: 3 },
  expert: { v: .945, d: 1.2, e: 1.3, t: 1, r: .52, g: 1.2, c: .82, p: .35, f: .9, l: 1, x: 5 }
};
/* Championnat : les adversaires s'adaptent d'un match à l'autre. adapte() reçoit leur réglage actuel, l'écart de buts et le nombre de matchs déjà joués à ce niveau.
   Les pas sont réglés par simulation (outils-jeu/saison.cjs) pour gagner environ trois titres sur cinq. Les trois premiers matchs comptent double. */
const ADAPTE = { large: .77, deux: .42, un: .08, nul: -.18, perdu: -.63, lourd: -1, min: -5.5 };
const adapte = (a, ecart, niveau, n) => { const A = ADAPTE, p = ecart >= 3 ? A.large : ecart === 2 ? A.deux : ecart === 1 ? A.un : ecart === 0 ? A.nul : ecart === -1 ? A.perdu : A.lourd; return cl(a + p * (n < 3 ? 2 : 1), A.min, NIVEAUX[niveau].x); };

/* Coupe : difficulté à part, sans lien avec la saison ni les amicaux. Un réglage par niveau, celui de la demi-finale ; le quart est un cran en dessous, la finale un cran au-dessus.
   Il monte après une coupe gagnée et baisse deux fois plus après une coupe perdue : il se stabilise donc là où l'on gagne environ deux coupes sur trois, quel que soit le joueur. */
const COUPE = { facile: { debut: -2, min: -5, max: 3 }, normal: { debut: -1.5, min: -5, max: 3 }, expert: { debut: -2.5, min: -4, max: 4 }, gagne: .5, perdu: -1 };
const reglageCoupe = (r, niveau, tour) => cl((r ?? COUPE[niveau].debut) + tour - 1, -6, 6);
const apresCoupe = (r, niveau, gagnee) => cl((r ?? COUPE[niveau].debut) + (gagnee ? COUPE.gagne : COUPE.perdu), COUPE[niveau].min, COUPE[niveau].max);

class Match {
  constructor({ nini, adv, formation = "2-2-2", formationAdv = "2-2-2", niveau = "normal", mi = 75, auto = false, forme = 0, elan = [1, 1], prolonge = false, sacs = [[], []], on = () => {} }) {
    this.sacs = sacs; /* tirages d'arrêt restants : [votre gardien, le leur] */
    this.auto = auto; this.on = on; this.mi = mi; this.nv = NIVEAUX[niveau]; this.nvNom = niveau; this.aj = forme; this.score = [0, 0]; this.reagit();
    this.P = [];
    [[nini, formation], [adv, formationAdv]].forEach(([l, f], t) => l.forEach((j, i) => {
      const [role, bx, by] = i ? FORMATIONS[f][i - 1] : ["G", 0, .02];
      this.P.push({ ...j, t, i, role, bx, by, x: 0, y: 0, vx: 0, vy: 0, fx: 0, fy: t ? 1 : -1, ph: rnd(6), stun: 0, slide: 0, cool: 0, dive: 0,
        dt: 0, hold: 0, dx: 0, dy: 0, run: rnd(4), s: { but: 0, pd: 0, tir: 0, pas: 0, tac: 0, arr: 0, per: 0 } });
    }));
    this.B = { x: CX, y: H / 2, z: 0, vx: 0, vy: 0, vz: 0, o: null, last: null, prev: null, to: null, shot: false, tried: new Set(), np: null, npt: 0, rot: 0 };
    this.score = [0, 0]; this.tirAdv = 0; this.st = { tirs: [0, 0], cadres: [0, 0], poss: [1, 1] };
    this.buts = []; this.clock = 0; this.half = 1; this.T = 0; this.add = null; this.tab = null; this.prolonge = prolonge; /* prolonge : propose des prolongations en cas d'égalité */
    this.in = { x: 0, y: 0 }; this.charge = 0; this.buf = 0; this.ctrl = this.P[5]; this.swT = 0; this.first = 0; this.prot = 0; this.abri = 0; /* court répit du porteur adverse après une récupération ou un tacle évité */ this.corner = null; this.jauge = 0; this.jaugeA = 0; this.elan = elan; this.rival = JAUGE.rival[niveau]; /* elan : vitesse de la jauge de chaque équipe, plus rapide si l'équipe est moins bien notée */ this.cine = 0;
    this.kickoff(0);
  }
  /* pendant le match, une équipe menée pousse : chaque but d'écart rend les adversaires un peu plus vifs, ou un peu moins s'ils mènent */
reagit() { const n = this.nv, k = this.k = cl(cl((this.score[0] - this.score[1]) * 1.3, -4, 4) + this.aj, -6, 6.5); this.lv = { ...n, v: n.v + .018 * k, r: Math.max(.1, n.r - .05 * k), g: n.g * Math.max(.4, 1 + .15 * k), t: n.t * (1 + .06 * k), e: n.e * (1 - .05 * k), d: n.d * (1 - .06 * k), c: n.c + .012 * k, l: n.l * Math.max(.3, 1 + .15 * k) }; }
  team(t) { return this.P.filter(p => p.t === t); }
  prog(t, y) { return t ? y / H : (H - y) / H; }
  yOf(t, p) { return t ? p * H : H - p * H; }
  goalY(t) { return t ? H : 0; } /* but visé par l'équipe t */

  kickoff(t) {
    this.state = "kickoff"; this.tm = 1.1; this.koT = t; this.engage = t ? this.T : -99; this.corner = null; this.charge = 0; this.buf = 0;
    Object.assign(this.B, { x: CX, y: H / 2, z: 0, vx: 0, vy: 0, vz: 0, o: null, to: null, shot: false, last: null, prev: null });
    for (const p of this.P) {
      p.x = CX + p.bx * W * .44; p.y = this.yOf(p.t, p.i ? Math.min(.45, p.by * .6 + .03) : .02);
      p.vx = p.vy = p.stun = p.slide = p.dive = p.debout = p.haut = 0; p.peine = p.pose = p.rangs = p.geste = null; p.fx = 0; p.fy = p.t ? 1 : -1;
    }
    const k = this.team(t).filter(p => p.role === "A")[0]; k.x = CX; k.y = H / 2 + (t ? -9 : 9); this.taker = k;
    if (!t) this.ctrl = k;
  }

  /* ---------- Commandes du joueur ---------- */
  /* ---------- Tirs spéciaux : chaque équipe a sa jauge, remplie par les passes, les ballons repris et les tirs cadrés ---------- */
  plus(n) { if (this.auto || this.jauge >= 100) return; this.jauge = Math.min(100, this.jauge + n * this.elan[0]); if (this.jauge >= 100) this.on("pret"); }
  plusA(n) { if (this.auto || this.jaugeA >= 100) return; this.jaugeA = Math.min(100, this.jaugeA + n * this.rival * this.elan[1]); if (this.jaugeA >= 100) { this.armeA = this.T; this.on("pretA"); } }
  /* l'adversaire déclenche le sien dès qu'il le peut, dans la même zone que vous ; REACTION laisse un instant pour lui prendre le ballon */
  peutSpecialA(p, d) { return this.jaugeA >= 100 && this.corner === null && this.prog(1, p.y) > ZONE_A && this.T - this.armeA > REACTION && !(d > 210 && this.T - this.engage < ATTENTE); }
  specialA(p) { this.jaugeA = 0; this.cine = 1.15; this.charge = 0; this.tireur = p; this.on("special", p); }
  peutSpecial() { const o = this.B.o; return this.jauge >= 100 && this.state === "play" && !this.cine && o && o.t === 0 && o.role !== "G" && this.corner === null && o.y < H * .56; }
  special() { if (!this.peutSpecial()) return; this.jauge = 0; this.cine = 1.15; this.charge = 0; this.tireur = this.B.o; this.on("special", this.tireur); }
  tirage(t) { const s = this.sacs[t]; if (!s.length) s.push(...ARRET.map(a => [rnd(), a]).sort((a, b) => a[0] - b[0]).map(a => a[1])); return s.pop() === 1; }
  tirSpecial() {
    const p = this.tireur, B = this.B, gy = this.goalY(p.t), D = Math.abs(gy - B.y), k = this.P.find(q => q.t !== p.t && q.role === "G"), jx = this.in.x, voulu = Math.abs(jx) > .28 ? Math.sign(jx) : 0, c = p.t ? rnd() < .5 ? -1 : 1 : voulu || (k.x > CX ? -1 : 1), tx = CX + c * rnd(34, 46), d = hyp(tx - B.x, D), g = p.special || "fusee";
    p.fx = (tx - B.x) / d; p.fy = (gy - B.y) / d; p.s.tir++; this.st.tirs[p.t]++; if (p.t) this.tirAdv = this.T; this.kick(p, p.fx * 500, p.fy * 500, 0, { shot: true });
    B.sp = { g, x0: B.x, y0: B.y, x1: tx, y1: gy + (p.t ? 10 : -10), D, arret: this.tirage(1 - p.t), t: 0, T: Math.max(.28, d / { fusee: 640, eclair: 470, banane: 430, feuille: 350 }[g]), c: B.x > CX ? 1 : -1 };
  }
  /* côté du ballon quand il sera passé à la part u de sa trajectoire */
  courbe(S, u) { const v = Math.min(1, u * (S.D + 10) / S.D), pi = Math.PI; return S.x0 + (S.x1 - S.x0) * u + (S.g === "eclair" ? 26 * Math.sin(v * pi * 4) * (1 - v * .6) : S.g === "banane" ? Math.min(62, S.D * .26) * S.c * Math.sin(v * pi) : 0); }
  volSpecial(dt) { /* trajectoire écrite d'avance ; la vitesse est déduite, donc le gardien se laisse tromper */
    const B = this.B, S = B.sp, x = B.x, y = B.y; S.t += dt; const u = Math.min(1, S.t / S.T), v = Math.min(1, u * (S.D + 10) / S.D), pi = Math.PI, l = S.g === "eclair" ? 26 * Math.sin(v * pi * 4) * (1 - v * .6) : S.g === "banane" ? Math.min(62, S.D * .26) * S.c * Math.sin(v * pi) : 0;
    B.x = S.x0 + (S.x1 - S.x0) * u + l; B.y = S.y0 + (S.y1 - S.y0) * u; B.z = S.g === "feuille" ? 14 * v + Math.min(78, S.D * .4) * Math.sin(v * pi) ** .8 : 6 + 10 * Math.sin(u * pi); B.vx = (B.x - x) / dt; B.vy = (B.y - y) / dt; B.vz = 0; B.rot += 18 * dt; if (u >= 1) B.sp = null;
    if (S.arret && u > .35) { /* arrêt tiré au sort : le gardien se trouve à coup sûr sur la trajectoire */ const k = this.team(1 - B.last.t)[0], uk = cl((k.y - S.y0) / (S.y1 - S.y0), 0, 1), x = cl(this.courbe(S, uk), CX - GW, CX + GW); k.stun = 0; k.x += (x - k.x) * Math.min(1, dt / Math.max(dt, (uk - u) * S.T - dt)); }
  }
  owns() { return this.B.o && this.B.o.t === 0; }
  shootDown() {
    if (this.cine) return;
    if (this.state === "tab") { if (this.tab.ph === "vise") this.charge = .001; return; }
    if (this.state !== "play") return;
    if (this.owns()) this.charge = .001;
    else if (this.peutReprendre()) this.charge = .001;
    else this.tackle(this.ctrl);
  }
  shootUp() {
    if (!this.charge) return; const pw = cl(this.charge, .12, 1); this.charge = 0;
    if (this.state === "tab") return this.tireTab(pw);
    if (this.state !== "play") return;
    if (this.doitDegager()) this.degagement(this.B.o, pw);
    else if (this.owns()) this.shootHuman(this.B.o, pw);
    else { this.buf = .5; this.bufP = pw; }
  }
  /* le ballon est libre et on peut le reprendre sans contrôle : passe d'un partenaire, ou ballon repoussé près du but adverse */
  peutReprendre() { const B = this.B; return !B.o && !!B.last && (B.last.t === 0 || this.rebond()); }
  rebond() { const B = this.B; return !B.o && B.last && B.last.t === 1 && this.T - (B.rebT || -9) < 1.5 && B.y < 190; }
  /* avec le gardien ou depuis son propre camp, le bouton Tir dégage */
  doitDegager() { const o = this.B.o; return !!o && o.t === 0 && this.corner === null && (o.role === "G" || o.y > H / 2); }
  /* point de chute : direction du pouce (vers l'avant sans rien toucher), distance selon la puissance ; un partenaire tout proche de ce point attire un peu le ballon */
  chute(p, pw) {
    const im = hyp(this.in.x, this.in.y), B = this.B, [a, b] = p.role === "G" ? DEGAGE.gardien : DEGAGE.joueur; let dx = im > .25 ? this.in.x : p.fx * .3, dy = im > .25 ? this.in.y : -1; const n = hyp(dx, dy) || 1, D = a + b * pw; dx /= n; dy /= n;
    /* près de la touche, le ballon longe la ligne au lieu de sortir */ const x = cl(B.x + dx * D, 92, W - 92), y = cl(B.y + (dy < .2 ? -Math.sqrt(Math.max(0, D * D - (x - B.x) ** 2)) : dy * D), 165, H - 40); let m = null, d = DEGAGE.aide;
    for (const q of this.P) if (!q.t && q !== p && q.role !== "G") { const e = hyp(q.x + q.vx * .5 - x, q.y + q.vy * .5 - y); if (e < d) { d = e; m = q; } }
    return m ? [x + (m.x + m.vx * .5 - x) * .7, y + (m.y + m.vy * .5 - y) * .7, m] : [x, y, null];
  }
  degagement(p, pw) {
    const B = this.B, [cx, cy] = this.chute(p, pw), D0 = hyp(cx - B.x, cy - B.y), er = (105 - p.pas) * .0011 * D0, x = cx + gauss() * er, y = cy + gauss() * er, D = hyp(x - B.x, y - B.y) || 1, T = .5 + D / 700, v = D * .15 / (1 - Math.exp(-.15 * T));
    p.fx = (x - B.x) / D; p.fy = (y - B.y) / D; this.kick(p, p.fx * v, p.fy * v, G * T / 2 - B.z / T, { long: true }); this.on("degagement", p);
    const m = this.team(0).filter(q => q !== p && q.role !== "G").sort((q, r) => hyp(q.x - cx, q.y - cy) - hyp(r.x - cx, r.y - cy))[0]; if (!this.auto) { this.ctrl = m; this.swT = .6; }
  }
  passBtn() {
    if (this.cine) return;
    if (this.state !== "play") return;
    if (this.owns()) this.pass(this.B.o, this.target()); else this.changer();
  }
  /* un appui, un tacle : debout si le ballon est à portée de jambe, glissé sinon */
  proche(p, marge = 0) { return this.portee(p) < 31 + marge; }
  tackle(p) {
    if (p.stun > 0 || p.slide > 0 || p.debout > 0 || p.role === "G") return; const B = this.B, o = B.o, im = hyp(this.in.x, this.in.y);
    if (this.proche(p, 5) && B.z < 16) /* marge : le bouton vient peut-être de quitter le jaune */ { p.debout = .24; p.rate = 0; const dx = B.x - p.x, dy = B.y - p.y, n = hyp(dx, dy) || 1; p.sx = p.fx = dx / n; p.sy = p.fy = dy / n; this.on("debout", p); return; }
    const d = hyp(B.x - p.x, B.y - p.y), l = Math.min(.42, d / Math.max(110, 245 - (o ? (o.vx * (B.x - p.x) + o.vy * (B.y - p.y)) / (d || 1) : 0))); let dx = B.x + (o ? o.vx : B.vx) * l - p.x, dy = B.y + (o ? o.vy : B.vy) * l - p.y; if (d > 135 && im > .3) { dx = this.in.x; dy = this.in.y; } /* trop loin du ballon : dans la direction du pouce */
    const n = hyp(dx, dy) || 1; p.slide = .42; p.rate = 0; p.sx = p.fx = dx / n; p.sy = p.fy = dy / n; this.on("tacle", p);
  }
  target() { /* partenaire visé par la passe */
    const p = this.B.o; if (!p) return null;
    let dx = this.in.x, dy = this.in.y; if (hyp(dx, dy) < .25) { dx = p.fx; dy = p.fy; }
    const n = hyp(dx, dy) || 1; dx /= n; dy /= n; let best = null, bs = -1e9; if (p.role === "G") return this.relance(p, dx, dy);
    for (const m of this.P) {
      if (m.t !== p.t || m === p) continue; const ex = m.x - p.x, ey = m.y - p.y, d = hyp(ex, ey) || 1, c = (ex * dx + ey * dy) / d;
      if (m.role === "G" && c < .93) continue;
      const s = c * 170 - d * .2 + Math.min(this.open(m), 60) * .35 + Math.min(this.lane(p, m.x, m.y), 30) * .8 - (d < 40 ? 40 : 0);
      if (s > bs) { bs = s; best = m; }
    }
    return best;
  }
  /* relance du gardien : vers un partenaire vraiment libre, d'abord dans la direction du pouce ; sans rien toucher, le plus sûr */
  relance(p, dx, dy) {
    const im = hyp(this.in.x, this.in.y) > .25; let best = null, bs = -1e9;
    for (const m of this.P) {
      if (m.t !== p.t || m === p) continue; const ex = m.x - p.x, ey = m.y - p.y, d = hyp(ex, ey) || 1, c = (ex * dx + ey * dy) / d;
      const s = (im ? c * 130 : 0) + Math.min(this.open(m), 90) * .9 + (d > 200 ? 18 : Math.min(this.marge(p, m.x + m.vx * .5, m.y + m.vy * .5), 40) * 1.3) - d * .06 - (d < 45 ? 60 : 0);
      if (s > bs) { bs = s; best = m; }
    } return best;
  }
  /* bouton Changer : le joueur le plus proche du ballon ; des appuis rapprochés passent au suivant */
  suivant() {
    const B = this.B, x = B.x + B.vx * .15, y = B.y + B.vy * .15, vus = this.T < (this.vusT || 0) ? this.vus : [], l = this.team(0).filter(p => p.role !== "G" && p !== this.ctrl && !(p.stun > .15)).sort((a, b) => hyp(a.x - x, a.y - y) - hyp(b.x - x, b.y - y));
    return l.find(p => !vus.includes(p)) || l[0];
  }
  changer() { const n = this.suivant(); if (!n) return; this.vus = this.T < (this.vusT || 0) ? [...this.vus, this.ctrl] : [this.ctrl]; if (this.vus.length > 4) this.vus = [this.ctrl]; this.vusT = this.T + .9; this.prend(n); }
  prend(p) { if (p && p !== this.ctrl) { this.ctrl = p; this.flash = .4; } }
  /* changement automatique, seulement quand le ballon quitte un joueur : passe adverse, perte de balle, ballon contré */
  relais() {
    if (this.auto) return; const B = this.B, l = this.team(0).filter(p => p.role !== "G" && !(p.stun > .15)); if (!l.length) return;
    if (B.o) { const d = p => hyp(p.x - B.x, p.y - B.y) + (p.y < B.y - 12 ? 25 : 0), m = l.sort((a, b) => d(a) - d(b))[0]; if (this.ctrl.stun > .15 || this.ctrl.role === "G" || d(this.ctrl) > d(m) + 20) this.prend(m); return; }
    const m = l.map(p => [this.meet(p)[2], p]).sort((a, b) => a[0] - b[0])[0], to = B.to && B.to.t === 1 ? B.to : null; if (!to || m[0] < this.meet(to)[2] + .12) return this.prend(m[1]);
    const T = Math.min(1, this.meet(to)[2]), x = to.x + to.vx * T, y = to.y + to.vy * T, d = p => hyp(p.x - x, p.y - y) + (p.y < y - 12 ? 25 : 0); this.prend(l.sort((a, b) => d(a) - d(b))[0]);
  }

  /* ---------- Lecture du jeu ---------- */
  open(m) { let d = 1e9; for (const q of this.P) if (q.t !== m.t) d = Math.min(d, hyp(q.x - m.x, q.y - m.y)); return d; }
  lane(p, x, y, tir) { /* distance de l'adversaire le plus proche de la trajectoire ; pour un tir, le gardien ne compte pas comme un obstacle */
    const ex = x - p.x, ey = y - p.y, L = ex * ex + ey * ey || 1; let d = 1e9;
    for (const q of this.P) if (q.t !== p.t && !(tir && q.role === "G")) {
      const k = ((q.x - p.x) * ex + (q.y - p.y) * ey) / L; if (k < .05 || k > 1.02) continue;
      d = Math.min(d, hyp(p.x + ex * k - q.x, p.y + ey * k - q.y));
    } return d;
  }
  speed(p) { return (74 + p.vit * .42) * (p.t ? this.lv.v : 1); }
  meet(p) { /* point de rencontre avec un ballon libre */
    let { x, y, z, vx, vy, vz } = this.B; const v = this.speed(p), h = .08;
    for (let t = h; t < 2; t += h) {
      const f = z > .5 ? .15 : .9; vx -= vx * f * h; vy -= vy * f * h; x += vx * h; y += vy * h;
      vz -= G * h; z += vz * h; if (z < 0) { z = 0; vz = vz < -50 ? -vz * .5 : 0; }
      if (z < 16 && hyp(x - p.x, y - p.y) - 9 < v * t) return [cl(x, 4, W - 4), cl(y, 4, H - 4), t];
    } return [cl(x, 4, W - 4), cl(y, 4, H - 4), 2.2];
  }

  /* ---------- Frappes ---------- */
  kick(p, vx, vy, vz, o = {}) {
    const B = this.B; if (B.last !== p) B.prev = B.last && B.last.t === p.t ? B.last : null;
    Object.assign(B, { o: null, sh: null, sp: null, vx, vy, vz, last: p, np: p, npt: .32, shot: !!o.shot, to: o.to || null, long: !!o.long }); B.tried.clear(); B.from = o.from || "";
    p.kick = .22; if (p.t && !o.shot) this.relais(); this.corner = null; this.prot = 0; this.on(o.shot ? "frappe" : "passe", p);
  }
  pass(p, m) {
    const B = this.B; if (!m) return this.kick(p, p.fx * 250, p.fy * 250, 60);
    /* un centre du bord vers la surface part en l'air, pour être repris de la tête ou en acrobatie */
    let d = hyp(m.x - p.x, m.y - p.y); const moi = !p.t && !this.auto, centre = moi && p.y < 235 && Math.abs(p.x - CX) > 100 && Math.abs(m.x - CX) < 85 && m.y < 165 && d > 90;
    const lob = this.corner === p.t || (d > 130 && this.lane(p, m.x, m.y) < 15) || (p.role === "G" && (d > 220 || moi && d > 75 && this.marge(p, m.x + m.vx * .5, m.y + m.vy * .5) < 14)) || centre;
    const vif = p.t ? 1.15 : p.role === "G" && moi ? 1.2 : 1; let v = lob ? 215 + d * .12 : (120 + d * .95) * vif, T = lob ? d / v : d / (v * .74);
    const lead = lob ? .7 : .85, tx = cl(m.x + m.vx * T * lead, 8, W - 8), ty = cl(m.y + m.vy * T * lead, 8, H - 8);
    const er = (100 - p.pas) * .0022 * (p.t ? this.lv.e : 1), a = Math.atan2(ty - B.y, tx - B.x) + gauss() * er; d = hyp(tx - B.x, ty - B.y);
    if (lob) { T = d / v; this.kick(p, Math.cos(a) * v, Math.sin(a) * v, G * T / 2, { to: m }); }
    else { v = (120 + d * .95) * vif; this.kick(p, Math.cos(a) * v, Math.sin(a) * v, 0, { to: m }); }
    p.s.pas++; if (p.t === 0 && !this.auto) { this.ctrl = m; this.swT = .6; }
  }
  shoot(p, ax, az, v, sig) {
    const B = this.B, gy = this.goalY(p.t); ax += gauss() * sig;
    const d = hyp(ax - B.x, gy - B.y) || 1, T = d / v; az += gauss() * sig * .35;
    p.fx = (ax - B.x) / d; p.fy = (gy - B.y) / d;
    p.s.tir++; this.st.tirs[p.t]++; if (p.t) this.tirAdv = this.T;
    this.kick(p, (ax - B.x) / T, (gy - B.y) / T, (Math.max(az, 0) - B.z + .5 * G * T * T) / T, { shot: true });
  }
  press(p) { return cl((32 - this.open(p)) / 32, 0, 1); }
  shootHuman(p, pw, g) {
    const B = this.B, d = hyp(CX - B.x, B.y), k = this.P.find(q => q.t && q.role === "G"), jx = this.in.x;
    const ax = CX + (Math.abs(jx) > .28 ? Math.sign(jx) * (26 + 25 * Math.min(1, Math.abs(jx))) : (k.x > CX ? -1 : 1) * 30);
    const over = pw > .93 ? 20 : 0;
    this.shoot(p, ax, 3 + pw * 25 + over, (330 + pw * 170 + p.tir * .6) * (g ? g.v : 1), 4 + (100 - p.tir) * .36 + Math.max(0, d - 80) * .19 + this.press(p) * 17 + (g ? g.e : 0));
  }
  /* geste d'une reprise, selon la hauteur du ballon et l'orientation du joueur : volée au ras du sol ; en l'air, tête face au but, ciseau de côté, retourné dos au but */
  geste(p) {
    const B = this.B, face = p.fy * (p.t ? 1 : -1), r = rnd(), n = B.z < 9 ? "volee" : face < -.35 ? (r < .75 ? "retourne" : "coup") : face < .5 ? (r < .5 ? "ciseau" : "coup") : "coup";
    p.geste = { n, u: 0, s: B.x > p.x ? 1 : -1 }; p.slide = p.debout = 0; p.x += (B.x - p.x) * .5; p.y += (B.y - p.y) * .5; if (n === "ciseau" || n === "retourne") this.gel = .1; this.gesticule(p, 0); return n;
  }
  /* avance le geste ; pose : dessin de jeu.js, avec l'image (dizaines), le côté (1) et le sens du jeu (2) */
  gesticule(p, dt) {
    const g = p.geste, D = GESTES[g.n].t; g.u += dt; if (g.u >= D) { p.geste = p.pose = null; p.haut = 0; return false; }
    const v = g.u / D, air = { volee: 0, coup: 15, ciseau: 15, retourne: 21 }[g.n], i = g.n === "volee" ? (v < .5 ? 0 : 1) : g.n === "coup" ? (v < .45 ? 0 : 1) : v < .34 ? 0 : v < .62 ? 1 : 2;
    p.haut = air * Math.max(0, 1 - Math.max(0, v - .15) / .5); p.pose = `${g.n}${i * 10 + (g.s > 0 ? 1 : 0) + (p.t ? 2 : 0)}`; p.stun = Math.max(p.stun, .05); return true;
  }
  shootAI(p) {
    const B = this.B, gy = this.goalY(p.t), d = hyp(CX - B.x, gy - B.y), k = this.P.find(q => q.t !== p.t && q.role === "G"), e = p.t ? this.lv.e : 1;
    const s = rnd() < .75 ? (k.x > CX ? -1 : 1) : (rnd() < .5 ? -1 : 1);
    this.shoot(p, CX + s * rnd(22, 48), rnd(2, 26), 390 + p.tir * .8 + rnd(40), (6 + (100 - p.tir) * .42 + d * (p.t ? .115 : .085) + this.press(p) * 14) * e);
  }

  /* ---------- Décision du porteur (ordinateur) ---------- */
  think(p, dt) {
    const gy = this.goalY(p.t), dir = p.t ? 1 : -1, d = hyp(CX - p.x, gy - p.y), lv = p.t ? this.lv : NIVEAUX.normal;
    p.hold += dt; p.dt -= dt;
    if (p.role === "G") { if (p.hold > 1) { const l = this.options(p); this.pass(p, l[0] && l[0][1]); } return [0, 0]; }
    if (this.corner === p.t) { if (p.hold > .9) { const l = this.team(p.t).filter(m => m !== p && m.role !== "G" && Math.abs(m.y - gy) < 170); this.pass(p, l[Math.floor(rnd(l.length))] || this.options(p)[0][1]); } return [0, 0]; }
    if (p.dt <= 0) {
      if (p.t && !this.auto) { if (this.attaque(p, lv, d, dir, gy)) return null; }
      else {
      p.dt = rnd(.16, .32) * lv.d; const pr = this.open(p), side = Math.abs(p.x - CX);
      const q = (this.T < (p.t ? this.calmeT || 0 : 0) && d > 90 ? 0 : d < 95 ? .6 : d < 185 && side < 120 ? (225 - d) / 300 * (this.lane(p, CX, gy, 1) > 9 ? 1 : .2) : d < 330 && side < 155 && this.lane(p, CX, gy, 1) > 8 ? .14 * lv.l : 0) * (p.t ? lv.f : .8);
      if (rnd() < q) { this.shootAI(p); return null; }
      const l = this.options(p);
      if (p.t && l.length && pr < 55 && l[0][2] > 11 && rnd() < .8) { this.pass(p, l[0][1]); return null; }
      if (l.length && (pr < 36 && rnd() < .42 || p.hold > 2.2 && rnd() < .3 || l[0][0] > 1.8 && rnd() < .28)) { this.pass(p, l[0][1]); return null; }
      }
      /* conduite : vers le but, en s'écartant des adversaires devant soi */
      let ex = (CX - p.x) * (d < 260 ? 1 : .35), ey = gy - p.y - (p.t && Math.abs(p.x - CX) > 70 ? dir * 55 : 0); let n = hyp(ex, ey) || 1; ex /= n; ey /= n;
      for (const o of this.P) if (o.t !== p.t && o.role !== "G") {
        const ox = p.x - o.x, oy = p.y - o.y, od = hyp(ox, oy) || 1; if (od < 75 && -oy * dir > -12) { const f = (75 - od) / 55; ex += ox / od * f * 1.3 + (ox > 0 ? .35 : -.35) * f; ey += oy / od * f * .35; }
      }
      if (p.x < 30) ex += .8; if (p.x > W - 30) ex -= .8;
      if (p.t && this.T < (p.sortie || 0)) { ex = Math.sign(CX - p.x) || 1; ey = -dir * .75; }
      n = hyp(ex, ey) || 1; p.dx = ex / n; p.dy = ey / n;
    }
    return [p.dx, p.dy];
  }
  /* faim de but : plus les adversaires restent longtemps sans tirer, plus leur attaque devient tranchante (0 à 1) ; l'attente s'allonge quand ils mènent */
  faim() { return this.auto ? 0 : cl((this.T - this.tirAdv - 16 + 6 * cl(this.score[0] - this.score[1], -3, 1)) / 14, 0, 1); }
  /* marge d'une passe : ce qu'il manque au défenseur le mieux placé pour la couper, en tenant compte de sa course */
  marge(p, x, y) {
    const d = hyp(x - p.x, y - p.y) || 1, ux = (x - p.x) / d, uy = (y - p.y) / d, v = (120 + d * .95) * 1.1; let m = 99;
    for (const q of this.P) if (q.t !== p.t && q.role !== "G") {
      const k = cl((q.x - p.x) * ux + (q.y - p.y) * uy, 0, d), t = k / v; if (k < 6) continue;
      m = Math.min(m, hyp(p.x + ux * k - q.x - q.vx * t * .5, p.y + uy * k - q.y - q.vy * t * .5) - t * 58);
    } return m;
  }
  /* le porteur n'avance plus : depuis BLOQUE secondes, il n'est pas sorti d'un rayon de 26 */
  surPlace(p) { if (!(p.ancT >= this.T - p.hold - .1) || hyp(p.x - p.ancX, p.y - p.ancY) > 26) { p.ancX = p.x; p.ancY = p.y; p.ancT = this.T; } return this.T - p.ancT > BLOQUE; }
  /* pour en sortir : la meilleure passe possible, même en arrière ; sinon il repique vers le centre balle au pied. Trop longtemps sur le côté (force), il centre vers le mieux placé, même marqué */
  degage(p, d, dir, gy, force) {
    let m = null, bs = -1e9; const a = this.prog(1, p.y);
    for (const c of this.P) {
      if (c.t !== 1 || c === p || c.role === "G") continue; const e = hyp(c.x - p.x, c.y - p.y), o = this.open(c), g = this.prog(1, c.y) - a; if (e < 40 || !force && o < 16 || g < -.45) continue;
      const w = this.marge(p, c.x + c.vx * .5, c.y + c.vy * .5); if (!force && w < 3) continue; const n = Math.min(o, 80) / 80 + Math.min(w, 40) / 50 + (hyp(CX - c.x, gy - c.y) < 230 ? .4 : 0) + g - e / 900; if (n > bs) { bs = n; m = c; }
    }
    if (m) { this.pass(p, m); return true; }
    p.ancT = this.T; p.sortie = this.T + rnd(.7, 1.1); return false;
  }
  /* attaque adverse : tir spécial dès qu'il est prêt, sinon tirer dès que c'est possible, sinon jouer vers l'avant vers un joueur libre, sinon provoquer balle au pied */
  attaque(p, lv, d, dir, gy) {
    const faim = this.faim(), side = Math.abs(p.x - CX), lib = this.lane(p, CX, gy, 1) > 9, pr = this.open(p), a = this.prog(1, p.y);
    p.dt = rnd(.1, .2) * lv.d; if (this.peutSpecialA(p, d)) { this.specialA(p); return true; }
    const q = d < 120 ? .7 : d < 210 && side < 135 ? (lib ? (this.score[1] > this.score[0] ? .08 : .16) + .5 * faim : .05 + .25 * faim) : d < 350 && side < 165 ? (lib ? .02 + .22 * faim : .01 + .05 * faim) * lv.l : 0;
    /* juste après leur coup d'envoi, ils construisent : pas de frappe de loin pendant quelques secondes */
    if (this.jaugeA < 100 && rnd() < q && !(d > 210 && this.T - this.engage < ATTENTE)) { this.shootAI(p); return true; }
    const force = p.hold > PATIENCE && d < 320 && side > 100; if ((this.surPlace(p) || force) && this.degage(p, d, dir, gy, force)) return true;
    let m = null, bs = -1e9;
    /* arrivé au bout du terrain sur un côté : centre immédiat vers le partenaire le mieux placé devant le but */
    if (Math.abs(gy - p.y) < 45 && side > 60) {
      const c = this.P.filter(c => c.t === 1 && c !== p && c.role !== "G").sort((a, b) => hyp(CX - a.x, gy - dir * 70 - a.y) - Math.min(this.open(a), 50) - hyp(CX - b.x, gy - dir * 70 - b.y) + Math.min(this.open(b), 50))[0]; this.pass(p, c); return true;
    }
    for (const c of this.P) {
      if (c.t !== 1 || c === p || c.role === "G") continue; const e = hyp(c.x - p.x, c.y - p.y), g = this.prog(1, c.y) - a, o = this.open(c); if (e < 45 || o < 24) continue;
      if (g < -.02 && !(pr < 22 && g > -.1 && rnd() < .3)) continue; /* on ne joue pas en arrière, sauf coincé */
      const tx = c.x + c.vx * .5, ty = c.y + c.vy * .5, w = this.marge(p, tx, ty); if (w < 7) continue;
      const n = g * 3 + Math.min(o, 80) / 110 + Math.min(w, 40) / 80 + (hyp(CX - c.x, gy - c.y) < 230 ? .35 : 0) - e / 700 + rnd(.2); if (n > bs) { bs = n; m = c; }
    }
    if (m && rnd() < (pr < 60 ? .75 : bs > 1.1 ? .4 : p.hold > 1.6 ? .3 : .06)) { this.pass(p, m); return true; }
    return false;
  }
  options(p) {
    const r = [], a = this.prog(p.t, p.y);
    for (const m of this.P) {
      if (m.t !== p.t || m === p || m.role === "G") continue; const d = hyp(m.x - p.x, m.y - p.y); if (d < 35) continue; const v = this.lane(p, m.x, m.y);
      r.push([(this.prog(p.t, m.y) - a) * (p.t ? 1.3 : 1.9) + Math.min(this.open(m), 80) / 90 + Math.min(v, 30) / 32 - d / 520 + rnd(.25) - (p.t && v < 14 ? .8 : 0), m, v]);
    } return r.sort((a, b) => b[0] - a[0]);
  }

  /* ---------- Placement sans ballon ---------- */
  /* défense de Nini FC : chaque attaquant dangereux reçoit un seul marqueur, le plus proche encore libre ; le plus dangereux est servi en premier */
  marques() {
    if (this.mqT === this.T) return this.mq; this.mqT = this.T; const B = this.B, o = B.o || B.to, r = this.mq = new Map(), g = q => hyp(CX - q.x, H - q.y);
    const l = this.team(0).filter(p => p.role !== "G" && p !== this.ctrl && !(p.stun > .2)), c = this.couvre; let libres = l.filter(p => p !== c);
    for (const a of this.team(1).filter(a => a.role !== "G" && a !== o && g(a) < 380).sort((a, b) => g(a) - g(b))) {
      const m = libres.map(p => [hyp(p.x - a.x, p.y - a.y) + (p.role === "A" ? 70 : 0) + (p.marque === a ? -25 : 0), p]).sort((a, b) => a[0] - b[0])[0]; if (!m || m[0] > 190) continue;
      r.set(m[1], a); libres = libres.filter(p => p !== m[1]);
    }
    for (const p of l) p.marque = r.get(p) || null; return r;
  }
  place(p) {
    const B = this.B, t = p.t, vers = !t && !B.o && B.to && B.to.t ? B.to : B, bp = this.prog(t, vers.y), own = B.o ? B.o.t : B.to ? B.to.t : B.last ? B.last.t : t, att = own === t;
    if (this.corner !== null) {
      const gy = this.goalY(this.corner), dir = this.corner ? -1 : 1, sx = B.x > CX ? 1 : -1;
      if (t === this.corner) { if (p.role !== "D") return [CX + (p.i % 3 - 1) * 48 - sx * 8, gy + dir * (48 + (p.i % 2) * 38)]; }
      else if (p.role !== "A") return [CX + (p.i % 3 - 1) * 42 + sx * 6, gy + dir * (26 + (p.i % 2) * 34)];
    }
    let pr = p.by + (bp - .5) * (att ? .72 : .78) + (att ? .07 : -.06), x = CX + p.bx * W * (att ? .46 : .36) + (vers.x - CX) * (att ? .16 : .36);
    if (att && p.role === "A") { pr += Math.sin(this.T * .9 + p.run) * .07 + .03; x += Math.cos(this.T * .7 + p.run * 2) * 26; }
    if (att && p.role === "M") { x += Math.sin(this.T * .6 + p.run) * 22; pr += Math.cos(this.T * .5 + p.run) * .04; }
    pr = cl(pr, p.role === "D" ? .1 : p.role === "M" ? .17 : .33, p.role === "D" ? (att ? .48 : .4) : p.role === "M" ? (att ? .84 : .62) : .92);
    let y = this.yOf(t, pr);
    const mq = !att && !t && !this.auto && this.marques().get(p);
    if (mq) { const T = .25, ax = mq.x + mq.vx * T, ay = mq.y + mq.vy * T, d = hyp(CX - ax, H - ay) || 1, e = Math.min(20, d * .3), k = d < 300 ? .95 : .6; x += (ax + (CX - ax) / d * e - x) * k; y += (ay + (H - ay) / d * e - y) * k; }
    else if (!att && p.role !== "A") { /* marquage */
      let b = null, bd = 85; for (const o of this.P) if (o.t !== t && o !== B.o && o.role !== "G") { const d = hyp(o.x - x, o.y - y); if (d < bd) { bd = d; b = o; } }
      if (b) { const gy = this.goalY(1 - t), d = hyp(CX - b.x, gy - b.y) || 1; x += (b.x + (CX - b.x) / d * 18 - x) * .7; y += (b.y + (gy - b.y) / d * 18 - y) * .7; }
    }
    return [cl(x, 10, W - 10), cl(y, 10, H - 10)];
  }
  keeper(p, dt) {
    const B = this.B, gy = this.goalY(1 - p.t), dir = p.t ? 1 : -1; /* dir : vers le champ pour l'équipe 1 */
    if (B.shot && !B.o && B.vy * (p.t ? -1 : 1) > 60) {
      if (B.sp) { /* tir spécial : l'issue est déjà tirée au sort ; battu, le gardien plonge trop court */
        const S = B.sp, x = S.arret ? S.x1 : CX + (S.x1 - CX) * .3; if (S.t / S.T < .35) return [p.x, p.y, 60];
        if (!p.dive && S.t / S.T > .55) { p.dive = .5; p.sx = Math.sign(S.x1 - p.x) || 1; this.on("plongeon", p); } return [x, p.y, S.arret ? 420 : 130];
      }
      p.re = (p.re || 0) + dt; const T = (p.y - B.y) / B.vy; if (T < 0) return [p.x, p.y, 60];
      const px = B.x + B.vx * T; if (p.re < (p.t ? .2 : .16) - p.def * .001) return [p.x, p.y, 60];
      if (Math.abs(px - p.x) > 12 && T < .45 && !p.dive && Math.abs(px - CX) < GW + 14) { p.dive = .5; p.sx = Math.sign(px - p.x); this.on("plongeon", p); }
      return [cl(px, CX - GW - 6, CX + GW + 6), p.y, (p.t ? 188 : 220) + (p.def - 80) * GANT.v];
    }
    p.re = 0; const d = hyp(B.x - CX, B.y - gy), o = B.o, moi = !p.t && !this.auto;
    /* votre gardien va chercher un ballon qui traîne tout près de lui, même disputé */
    if (moi && !o && !B.shot && d < 110 && B.z < 34 && hyp(B.x - p.x, B.y - p.y) < SORTIE.ballon && !(B.to && !B.to.t && B.to !== p)) { const m = this.meet(p); return [m[0], m[1], SORTIE.v]; }
    if (!o && d < 105 && !(B.to && B.to.t === p.t && B.to !== p)) { const m = this.meet(p); let c = true; for (const q of this.P) if (q !== p && q.role !== "G" && this.meet(q)[2] < m[2] - .15) c = false; if (c) return [m[0], m[1], 0]; }
    if (o && o.t !== p.t && d < 80) { let free = true; for (const q of this.P) if (q.t === p.t && q !== p && Math.abs(q.y - gy) < Math.abs(o.y - gy) && Math.abs(q.x - o.x) < 34) free = false; if (free || d < 34) return [B.x, B.y, 0]; }
    const out = cl(d * .13, 11, 34), k = out / (d || 1); return [cl(CX + (B.x - CX) * k * 1.15, CX - 46, CX + 46), gy + dir * out * Math.max(.45, Math.abs(B.y - gy) / (d || 1)), d < 260 ? 0 : 55];
  }

  /* ---------- Un pas de simulation ---------- */
  step(dt) {
    if (this.cine > 0) { this.cine -= dt; if (this.cine <= 0) { this.cine = 0; if (this.state === "play" && this.B.o === this.tireur) this.tirSpecial(); } return; }
    if (this.gel > 0) { this.gel -= dt; return; } /* très court arrêt sur image au moment d'un geste acrobatique */
    this.T += dt; this.swT -= dt; this.first -= dt; if (this.buf > 0) this.buf -= dt; if (this.prot > 0) this.prot -= dt; if (this.abri > 0) this.abri -= dt;
    if (this.charge) this.charge = Math.min(1, this.charge + dt / .75);
    if (this.state === "half" || this.state === "end") return;
    if (this.state === "goal") { this.tm -= dt; this.moveBall(dt); for (const p of this.P) this.celebrate(p, dt); if (this.tm <= 0) { if (this.clock >= this.limite()) this.endHalf(); else this.kickoff(1 - this.goalBy); } return; }
    if (this.state === "fete") { this.tm -= dt; for (const p of this.P) this.fete(p, dt); if (this.tm <= 0) this.termine(); return; }
    if (this.state === "kickoff") { this.tm -= dt; if (this.tm <= 0) { this.state = "play"; this.give(this.taker); this.prot = .9; this.on("sifflet"); } return; }
    if (this.state === "tab") return this.pasTab(dt);
    this.clock += dt * 45 / this.mi;
    if (this.state === "out") { this.tm -= dt; if (this.tm <= 0) { if (this.clock >= this.limite() && this.corner === null) return this.endHalf(); this.restart(); } }
    const B = this.B;
    if (this.state === "play" && this.clock >= this.limite() && this.additionnel()) return this.endHalf();
    if (B.o) this.st.poss[B.o.t] += dt;

    /* chasseurs : par équipe, qui va au ballon */
    const ch = [[], []];
    if (this.state === "play") for (const t of [0, 1]) {
      if (B.o && B.o.t === t) continue;
      const l = this.team(t).filter(p => p.role !== "G" && p.stun <= 0);
      /* sur une passe entre adversaires, personne chez Nini FC ne court au ballon tout seul : à vous d'aller la couper */
      if (!B.o && !t && !this.auto && B.to && B.to.t) continue;
      if (!B.o) { ch[t] = B.to && B.to.t === t ? [B.to] : [l.map(p => [this.meet(p)[2] + hyp(p.x - B.x, p.y - B.y) * .001, p]).sort((a, b) => a[0] - b[0])[0]?.[1]]; }
      else { const gy = this.goalY(1 - t); ch[t] = l.map(p => [hyp(p.x - B.x, p.y - B.y) + (Math.abs(p.y - gy) > Math.abs(B.y - gy) ? 35 : 0), p]).sort((a, b) => a[0] - b[0]).slice(0, 2).map(e => e[1]); }
    }
    this.couvre = B.o && B.o.t ? ch[0].find(p => p && p !== this.ctrl) || null : null;
    if (this.owns()) this.ctrl = B.o; else if (!this.auto && (this.ctrl.role === "G" || this.ctrl.stun > .5)) this.relais(); if (this.flash > 0) this.flash -= dt;

    for (const p of ch[1]) if (p) this.tacleAdv(p, dt);
    for (const p of this.P) {
      for (const k of ["stun", "cool", "dive", "kick"]) if (p[k] > 0) p[k] -= dt;
      if (p.geste) this.gesticule(p, dt);
      let tx = 0, ty = 0, mv = 1, v = this.speed(p), human = p === this.ctrl && !this.auto && this.state === "play";
      if (p.slide > 0) { p.slide -= dt; const moi = p === this.ctrl && !this.auto, v = moi ? 245 : 205;
        if (moi) { const x = B.x - p.x, y = B.y - p.y, n = hyp(x, y) || 1; if (x * p.sx + y * p.sy > 0) { p.sx += (x / n - p.sx) * .05; p.sy += (y / n - p.sy) * .05; } }
        p.vx = p.sx * v; p.vy = p.sy * v; this.slideHit(p); if (p.slide <= 0 && B.o !== p) p.stun = Math.max(p.stun, moi ? .5 : .42); }
      else if (p.debout > 0) { p.debout -= dt; const x = B.x - p.x, y = B.y - p.y, n = hyp(x, y) || 1; p.sx = p.fx = x / n; p.sy = p.fy = y / n; const v = this.speed(p) * 1.3; p.vx = p.sx * v; p.vy = p.sy * v; this.slideHit(p); if (p.debout <= 0 && B.o !== p) p.stun = Math.max(p.stun, .35); }
      else if (p.stun > 0) { p.vx *= 1 - 7 * dt; p.vy *= 1 - 7 * dt; }
      else {
        const im = hyp(this.in.x, this.in.y); let dir = null;
        if (p === B.o) {
          if (human) { dir = [this.in.x, this.in.y]; p.hold += dt; if (p.role === "G" && p.hold > 6 && !this.charge) { this.pass(p, this.target()); dir = [0, 0]; } if (p.role === "G" || this.corner === 0) { if (im > .2) { p.fx = this.in.x / im; p.fy = this.in.y / im; } dir = [0, 0]; if (this.corner === 0 && p.hold > 5) this.pass(p, this.options(p)[0][1]); } }
          else dir = this.think(p, dt) || [0, 0];
          v *= p.t ? this.lv.c : .91; if (p.t && this.T < (this.calmeT || 0)) v *= .75; if (p.t && this.T < (p.echappe || 0)) v *= 1.2;
        } else if (p.role === "G") { const k = this.keeper(p, dt); [dir, v] = this.go(p, k[0], k[1], k[2] || v); }
        else if (p === this.taker && this.state === "out") { [dir, v] = this.go(p, B.x, B.y, v * 1.7); }
        else if (human && im > .15) {
          dir = [this.in.x, this.in.y];
          if (!B.o && ch[0].includes(p)) { const m = this.meet(p), a = this.go(p, m[0], m[1], v)[0], w = B.to === p ? .8 : B.last && B.last.t ? .6 : .35; dir = [dir[0] * (1 - w) + a[0] * w, dir[1] * (1 - w) + a[1] * w]; }
        } else {
          const c = ch[p.t], k = c.indexOf(p);
          if (k >= 0 && !B.o) { const m = this.meet(p); [dir, v] = this.go(p, m[0], m[1], v, 1); }
          else if (B.o && k === 0 && (p.t || this.auto) && B.o.role !== "G") { /* seuls les adversaires vont presser d'eux-mêmes */
            const gy = this.goalY(1 - p.t), d = hyp(B.x - p.x, B.y - p.y), gd = hyp(CX - B.x, gy - B.y) || 1, a = d > 34 ? 17 : 0;
            [dir, v] = this.go(p, B.x + B.o.vx * .16 + (CX - B.x) / gd * a, B.y + B.o.vy * .16 + (gy - B.y) / gd * a, v, 1);
          } else if (k >= 0 && !human && B.o && B.o.role !== "G") { const gy = this.goalY(1 - p.t), gd = hyp(CX - B.x, gy - B.y) || 1, a = Math.min(42, gd * .45); [dir, v] = this.go(p, B.x + (CX - B.x) / gd * a, B.y + (gy - B.y) / gd * a, v); }
          else { const q = this.place(p); [dir, v] = this.go(p, q[0], q[1], v * (p.marque && !p.t && !this.auto && B.last && B.last.t ? 1.04 : .94)); }
        }
        [tx, ty] = dir; mv = hyp(tx, ty); if (mv > 1) { tx /= mv; ty /= mv; }
        /* les joueurs s'écartent d'un gardien en possession ou d'une remise en jeu */
        if (B.o && B.o.t !== p.t && (B.o.role === "G" || this.prot > 0) && p.role !== "G") { const d = hyp(p.x - B.x, p.y - B.y); if (d < 58) { tx += (p.x - B.x) / (d || 1) * 1.2; ty += (p.y - B.y) / (d || 1) * 1.2; } }
        const ax = tx * v - p.vx, ay = ty * v - p.vy, an = hyp(ax, ay), am = 620 * dt, f = an > am ? am / an : 1; p.vx += ax * f; p.vy += ay * f;
      }
      p.x = cl(p.x + p.vx * dt, 5, W - 5); p.y = cl(p.y + p.vy * dt, 4, H - 4);
      const s = hyp(p.vx, p.vy); p.ph += s * dt * .17;
      if (s > 16 && p.slide <= 0 && !(p.role === "G" && p.dive > 0)) { const r = Math.min(1, dt * 14); p.fx += (p.vx / s - p.fx) * r; p.fy += (p.vy / s - p.fy) * r; }
      else if (s <= 16 && p !== B.o) { const d = hyp(B.x - p.x, B.y - p.y) || 1, r = dt * 6; p.fx += ((B.x - p.x) / d - p.fx) * r; p.fy += ((B.y - p.y) / d - p.fy) * r; }
    }
    /* les joueurs ne se traversent pas */
    for (let i = 0; i < 14; i++) for (let j = i + 1; j < 14; j++) { const a = this.P[i], b = this.P[j], dx = b.x - a.x, dy = b.y - a.y, d = hyp(dx, dy) || .1; if (d < 13) { const k = (13 - d) / 2 / d; a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k; } }
    if (this.state === "play") { this.plonge(dt); this.duel(dt); this.moveBall(dt); this.touch(dt); }
  }
  go(p, x, y, v, hard) { const dx = x - p.x, dy = y - p.y, d = hyp(dx, dy); if (d < 2) return [[0, 0], v]; return [[dx / d, dy / d], hard ? v : Math.min(v, d * 4.5)]; }
  /* temps additionnel : renvoie vrai quand l'action est terminée */
  limite() { return FINS[this.half - 1]; }
  additionnel() {
    const B = this.B, q = B.o || B.last;
    if (!this.add) { if (B.o && B.o.role === "G") return true; this.add = { t: q ? q.t : 0, T: this.T, fin: 0 }; this.on("additionnel"); }
    const a = this.add, d = this.T - a.T; if (a.fin) return this.T >= a.fin;
    if (B.shot || B.sp || this.charge) return false;
    return d > ADDITIONNEL.max || d > ADDITIONNEL.calme && this.prog(a.t, B.y) < .6;
  }
  acheve(s = .5) { if (this.add && !this.add.fin) this.add.fin = this.T + s; }
  minute() { const l = this.limite(), m = Math.floor(this.clock); return m < l ? m : this.add || this.clock > l ? `${l}+${m - l + 1}` : l; }
  give(p) { if (this.add && (p.t !== this.add.t || p.role === "G")) this.acheve(); const B = this.B, perdu = p.t && B.last && B.last.t === 0; if (p.t && B.last && B.last.t === 0) this.calmeT = this.T + this.lv.p; if (B.last && B.last !== p) B.prev = B.last.t === p.t ? B.last : null; if (B.last && B.last !== p) p.t ? this.plusA(B.last.t ? JAUGE.passe : JAUGE.ballon) : this.plus(B.last.t ? JAUGE.ballon : JAUGE.passe); Object.assign(B, { o: p, sh: null, sp: null, last: p, to: null, shot: false, z: 0, vz: 0 }); p.hold = 0; p.dt = rnd(.1, .25) * (p.t ? this.lv.d : 1); this.abri = perdu ? .5 : 0; if (perdu) this.relais(); if (!p.t && !this.auto) { this.ctrl = p; } }

  /* distance de jeu : le ballon dessiné sur le côté reste prenable devant les pieds du porteur */
  portee(p) { const B = this.B, o = B.o, d = hyp(p.x - B.x, p.y - B.y); return o && o.role !== "G" ? Math.min(d, hyp(p.x - o.x - o.fx * 8.5, p.y - o.y - o.fy * 8.5)) : d; }
  /* les défenseurs adverses taclent aussi, en ligne droite : un changement de direction les évite */
  tacleAdv(p, dt) {
    const B = this.B, o = B.o; if (!o || o.t === p.t || o.role === "G" || this.prot > 0 || p.slide > 0 || p.stun > 0 || p.cool > 0 || p.role === "G") return;
    const d = hyp(o.x - p.x, o.y - p.y); if (d < 17 || d > 46 || rnd() > this.lv.g * dt) return;
    const x = o.x + o.fx * 6 + o.vx * d / 230 - p.x, y = o.y + o.fy * 6 + o.vy * d / 230 - p.y, n = hyp(x, y) || 1;
    p.slide = .34; p.rate = 0; p.sx = p.fx = x / n; p.sy = p.fy = y / n; p.cool = 1.6; this.on("tacle", p);
  }
  slideHit(p) {
    const B = this.B, moi = p === this.ctrl && !this.auto; if (this.state !== "play" || this.prot > 0 || this.abri > 0 || (moi && B.o ? Math.min(this.portee(p), hyp(p.x - B.o.x, p.y - B.o.y) + 3) : this.portee(p)) > (moi ? 16 : 14) || B.z > 12 || B.o === p || p.hit === this.T) return;
    if (p.rate) return; if (B.o) { if (B.o.t === p.t || B.o.role === "G") return; const dos = (p.x - B.o.x) * B.o.fx + (p.y - B.o.y) * B.o.fy < -5; /* par derrière, c'est plus difficile */ if (moi && rnd() > (this.lv.r + .25 + (p.def - 60) * .004) * (dos ? .55 : 1) * (1 - .6 * this.faim())) { /* tacle raté : le porteur s'échappe un instant */ p.rate = 1; B.o.dt = 0; B.o.echappe = this.T + .7; this.abri = .5; return; } B.o.stun = .6; B.o.s.per++; p.s.tac++; this.on("recup", p); }
    this.give(p); p.slide = Math.min(p.slide, .08); p.debout = 0; if (!p.t && !this.auto) this.prot = .25;
  }
  /* votre gardien plonge dans les pieds d'un attaquant collé à lui ; s'il rate, il reste au sol un instant */
  plonge(dt) {
    const B = this.B, o = B.o, p = this.P[0];
    /* ballon libre tout près : il peut se jeter dessus, même juste après l'avoir repoussé */
    if (!this.auto && !o && !B.shot && !B.sp && !(B.to && !B.to.t) && B.z < 34 && p.stun <= 0 && hyp(B.x - CX, B.y - H) < 120 && hyp(p.x - B.x, p.y - B.y) < SORTIE.saut) {
      if (!p.jet && this.T > (p.saut || 0) && !(B.np === p && B.npt > 0)) { p.jet = rnd() < SORTIE.reprise ? .32 : 0; p.saut = this.T + .7; if (p.jet) { p.dive = .5; p.sx = Math.sign(B.x - p.x) || 1; B.tried.delete(p); this.on("plongeon", p); } }
      if (p.jet > 0) { const k = Math.min(1, dt * 10); p.x += (B.x - p.x) * k; p.y += (B.y - p.y) * k; }
    }
    if (p.jet) p.jet = Math.max(0, p.jet - dt);
    if (this.auto || !o || !o.t || this.cine > 0 || p.cool > 0 || p.stun > 0 || Math.abs(p.y - H) > 95) return; const d = hyp(p.x - B.x, p.y - B.y); if (d > SORTIE.pieds) return;
    p.dive = .5; p.sx = Math.sign(B.x - p.x) || 1; p.cool = SORTIE.repos; if (this.prot > 0) this.prot = 0;
    if (rnd() < SORTIE.chance + (p.def - 80) * .006) { o.stun = .45; o.cool = .7; o.s.per++; p.s.tac++; this.give(p); this.on("sortie", p); } else { p.stun = SORTIE.rate; this.on("plongeon", p); }
  }
  duel() {
    const B = this.B, o = B.o; if (!o || o.role === "G" || this.prot > 0 || this.abri > 0) return;
    for (const p of this.P) {
      if (p.t === o.t || p.cool > 0 || p.stun > 0 || p.slide > 0 || p.debout > 0 || p.role === "G" && !p.t && !this.auto) continue; const d = this.portee(p); if (d > (p.role === "G" ? 15 : 12.5)) continue;
      const behind = (p.x - o.x) * o.fx + (p.y - o.y) * o.fy < 0; let k = .36 + (p.def - (o.vit + o.pas) / 2) * .006;
      if (p.role === "G") k = .62; if (behind) k *= .6; const moi = p === this.ctrl && !this.auto; k = moi ? k * .5 * (1 - .6 * this.faim()) : k * (p.t ? this.lv.t : .35);
      if (rnd() < k) { o.stun = .4; o.cool = .6; o.s.per++; p.s.tac++; this.give(p); this.on("recup", p); return; }
      p.cool = moi ? .45 : .75; if (!behind && !moi) p.stun = .18;
    }
  }
  touch() {
    const B = this.B; if (B.o) return; if (B.npt > 0) B.npt -= 1 / 60;
    const sp = hyp(B.vx, B.vy); if (sp < 60 && !B.shot && !B.sp) B.tried.clear(); /* un ballon presque arrêté est à tout le monde, même à qui vient de rater son interception */
    const near = this.P.map(p => [hyp(p.x - B.x, p.y - B.y), p]).filter(e => e[0] < 26).sort((a, b) => a[0] - b[0]);
    for (const [d, p] of near) {
      if (p === B.np && B.npt > 0 || p.stun > 0) continue;
      if (p.role === "G" && Math.abs(p.y - this.goalY(1 - p.t)) < 95) {
        const moi = !p.t && !this.auto, r = B.shot ? (p.dive > 0 ? 25 : 16) : moi ? SORTIE.bras : 15; if ((B.sp && B.sp.arret ? d > 26 : d > r || B.z > 37) || B.tried.has(p)) continue;
        if (B.last.t === p.t && !B.shot && B.to !== p && sp > 90 && !(p.jet > 0)) continue;
        B.tried.add(p);
        if (B.shot) {
          if (B.sp ? !B.sp.arret : rnd() > (p.t ? cl(.92 + .025 * this.k, .79, .96) : cl(.96 - .03 * this.k, .77, .975)) + .056 + (p.def - 80) * GANT.a - Math.max(0, sp - 440) * .0008 - (d > 18 ? .15 : 0)) { if (B.sp) p.stun = .8; continue; } B.sp = null;
          this.st.cadres[B.last.t]++; p.s.arr++; if (B.last.t) { this.plus(JAUGE.arret); this.plusA(JAUGE.cadre); } else { this.plus(JAUGE.cadre); this.plusA(JAUGE.arret); } const sh = B.last; this.on("arret", { p, sh }); this.acheve(.7);
          if (sp > 400 && rnd() < .62) {
            const wide = Math.abs(B.x - CX) > 36 && rnd() < .65, s = Math.sign(wide ? B.x - CX : B.x - p.x) || 1, away = p.t ? 1 : -1;
            Object.assign(B, { vx: s * (wide ? 290 : rnd(90, 190)), vy: away * (wide ? -120 : rnd(40, 130)), vz: rnd(20, 90), shot: false, last: p, prev: null, to: null, np: p, npt: p.t || this.auto ? .5 : .2, rebT: this.T }); if (!p.t && !this.auto) B.tried.delete(p); /* votre gardien peut se jeter aussitôt sur le ballon qu'il a repoussé */ this.relais(); return; }
        }
        if (moi && d > 12 && !B.shot && !p.dive) { p.dive = .4; p.sx = Math.sign(B.x - p.x) || 1; } this.give(p); return;
      }
      if (B.long && B.vz > 0 && p.t !== B.last.t && !B.tried.has(p) && rnd() < .85) B.tried.add(p); /* un dégagement passe au-dessus d'un adversaire tout proche, sauf contre de temps en temps */
      if (B.tried.has(p)) continue; if (B.sp) { if (p.t !== B.last.t && d < 11 && B.z < 30) { B.tried.add(p); p.stun = .7; } continue; } /* rien n'arrête un tir spécial, sauf le gardien */
      const dg = Math.abs(p.y - this.goalY(p.t));
      /* reprise de volée ou de la tête */
      const arme = p === this.ctrl && !this.auto && !p.t && (this.buf > 0 || this.charge > 0);
      if (d < (arme && B.z > 9 ? 21 : 16) && B.z < (arme ? 40 : 34) && dg < 190 && (p.t === B.last.t && p !== B.last || !p.t && this.rebond())) {
        if (p === this.ctrl && !this.auto && !p.t && (this.buf > 0 || this.charge > 0)) { const pw = this.buf > 0 ? this.bufP : cl(this.charge, .2, .8); this.buf = 0; this.charge = 0; const n = this.geste(p); this.on("reprise", p, n); this.shootHuman(p, pw, GESTES[n]); return; }
        if ((p.t || this.auto) && B.z > 9 && dg < 120 && rnd() < .6) { this.on("reprise", p, this.geste(p)); this.shootAI(p); return; }
      }
      if (d > (B.to === p ? 13 : p === this.ctrl && !this.auto ? 13 : 10.5) || B.z > 17) continue;
      if (B.shot || sp > 335 && B.to !== p && !B.long) {
        B.tried.add(p); if (p.t === B.last.t && B.shot || rnd() < .5) continue;
        const s = rnd(-1, 1); B.vx = B.vx * .25 + s * 90; B.vy *= rnd() < .4 ? .45 : -.22; B.vz = rnd(30, 110); B.sh = B.shot ? B.last : null; B.shot = false; B.last = p; B.to = null; B.rebT = this.T; this.on("contre", p); this.relais(); return;
      }
      if (p.t !== B.last.t && sp > (p.t ? 190 : 110) && rnd() < (p.t ? .45 : p === this.ctrl ? (hyp(this.in.x, this.in.y) > .3 ? .25 : .6) + .35 * this.faim() : .75)) { B.tried.add(p); continue; }
      if (p.t !== B.last.t) { p.s.tac++; if (B.to) this.on("intercept", p); }
      this.give(p); return;
    }
  }
  moveBall(dt) {
    const B = this.B, o = B.o;
    if (o) {
      const r = 8.5 + Math.abs(Math.sin(o.ph)) * Math.min(3.5, hyp(o.vx, o.vy) * .03), k = Math.min(1, dt * 22), ox = B.x, oy = B.y;
      const dos = Math.max(0, -o.fy); /* de dos, le ballon passe sur le côté pour rester visible */
      if (Math.abs(o.fx) > .3) o.cote = Math.sign(o.fx);
      B.x += (o.x + o.fx * r + (o.cote || 1) * dos * 6 - B.x) * k + o.vx * dt * .5; B.y += (o.y + (o.fy > 0 ? o.fy * r : 1 - (r - 8.5) * dos) - B.y) * k + o.vy * dt * .5; B.x = cl(B.x, 2, W - 2);
      B.vx = (B.x - ox) / dt; B.vy = (B.y - oy) / dt; B.rot += hyp(B.x - ox, B.y - oy) * .25; B.z = o.role === "G" ? 14 : 0;
      if (Math.abs(B.x - CX) < GW - 4 && o.role !== "G") { if (o.y < 5 && !o.t || B.y > H && o.t) return this.goal(o.t); }
      B.y = cl(B.y, 1, H - 1); return;
    }
    const py = B.y, pz = B.z, px = B.x, f = B.z > .5 ? .15 : .9;
    if (B.sp) this.volSpecial(dt); else {
    B.vx -= B.vx * f * dt; B.vy -= B.vy * f * dt; B.x += B.vx * dt; B.y += B.vy * dt; B.rot += hyp(B.vx, B.vy) * dt * .25;
    B.vz -= G * dt; B.z += B.vz * dt; if (B.z <= 0) { B.z = 0; if (B.vz < -45) { B.vz *= -.52; const a = B.long ? .5 : .86; /* un long dégagement s'amortit en retombant */ B.vx *= a; B.vy *= a; B.long = false; this.on("rebond"); } else B.vz = 0; }
    }
    if (this.state === "goal") { const s = this.goalBy ? 1 : -1, e = this.goalBy ? H : 0; if ((B.y - e) * s > 20) { B.y = e + 20 * s; B.vy *= -.08; B.vx *= .3; } if (Math.abs(B.x - CX) > GW - 4) { B.x = cl(B.x, CX - GW + 4, CX + GW - 4); B.vx *= -.2; } if (B.z > GH - 5) { B.z = GH - 5; B.vz = -20; } return; }
    if (this.state !== "play") return;
    for (const t of [0, 1]) {
      const e = this.goalY(t); if (!((py - e) * (B.y - e) <= 0 && py !== e && (t ? B.y >= e : B.y <= e))) continue;
      const k = (e - py) / ((B.y - py) || 1), x = px + (B.x - px) * k, z = pz + (B.z - pz) * k, a = Math.abs(x - CX);
      if (z < GH + 3 && Math.abs(a - GW) < 3.4 || a < GW && Math.abs(z - GH) < 3) {
        this.on("poteau"); B.y = e + (t ? -2 : 2); B.vy *= -.5; B.vx = B.vx * .6 + (a > GW - 4 ? Math.sign(x - CX) * -20 : 0); if (a < GW - 4) B.vz = -40; B.sp = null; B.shot = false; B.tried.clear(); return;
      }
      if (a < GW && z < GH) { return this.goal(t); }
      if (B.shot) this.on("dehors", B.last);
      const def = 1 - t; if (B.last.t === t) return this.out("six", def, CX + (x > CX ? 30 : -30), e + (t ? -28 : 28));
      return this.out("corner", t, x > CX ? W - 5 : 5, e + (t ? -5 : 5));
    }
    if (B.x < 0 || B.x > W) this.out("touche", 1 - B.last.t, B.x < 0 ? 5 : W - 5, cl(B.y, 12, H - 12));
  }
  out(type, t, x, y) {
    this.state = "out"; this.tm = type === "corner" ? 1.7 : 1; this.outType = type; this.B.shot = false; this.B.sp = null; this.B.to = null; this.charge = 0; this.buf = 0;
    Object.assign(this.B, { x, y, z: 0, vx: 0, vy: 0, vz: 0, last: this.team(t)[1], prev: null });
    this.taker = type === "six" ? this.team(t)[0] : this.team(t).filter(p => p.role !== "G" && (type !== "corner" || p.role !== "A" || true)).sort((a, b) => hyp(a.x - x, a.y - y) - hyp(b.x - x, b.y - y))[0];
    if (this.clock >= this.limite()) { this.corner = null; this.tm = .7; return; } /* temps écoulé : le ballon est sorti, l'action est finie */
    this.corner = type === "corner" ? t : null; this.on(type, { t });
  }
  restart() {
    const p = this.taker, B = this.B, cx = CX - B.x, cy = H / 2 - B.y, n = hyp(cx, cy) || 1;
    p.x = B.x - cx / n * 4; p.y = B.y - cy / n * 4; p.x = cl(p.x, 5, W - 5); p.y = cl(p.y, 5, H - 5); p.vx = p.vy = p.stun = p.slide = 0; p.fx = cx / n; p.fy = cy / n;
    if (this.outType === "corner") { p.fx = Math.sign(cx); p.fy = 0; }
    this.state = "play"; const c = this.corner; this.give(p); this.corner = c; this.prot = this.outType === "corner" ? 6 : 1.1;
  }
  goal(t) {
    const B = this.B, viaTir = B.shot || B.sh, last = B.o ? B.o : B.last && B.last.t !== t && B.sh && B.sh.t === t ? B.sh : B.last; let own = last && last.t !== t, sc = own ? last : B.o || last, as = !own && B.prev && B.prev !== sc && B.prev.t === t ? B.prev : null;
    this.score[t]++; if (!t) this.plus(JAUGE.but); this.reagit(); B.sp = null; this.state = "goal"; this.goalBy = t; this.tm = JOIE; this.corner = null; this.charge = 0; B.o = null; B.vy = B.vy || (t ? 80 : -80); B.shot = false;
    if (!own) { sc.s.but++; if (as) as.s.pd++; if (!viaTir) this.st.tirs[t]++; } this.st.cadres[t]++;
    this.scorer = own ? null : sc; this.celeb = own ? null : { n: celebration(sc), u: -1 }; for (const p of this.P) { p.pose = null; p.haut = 0; } const b = { t, nom: sc.nom, n: sc.n, own, pd: as && as.nom, m: this.clock >= this.limite() ? this.minute() : Math.floor(this.clock) + 1 }; this.buts.push(b); this.on("but", b);
  }
  celebrate(p, dt) {
    const s = this.scorer, c = this.celeb, pour = p.t === this.goalBy; let tx = 0, ty = 0; if (p.geste && this.gesticule(p, dt)) return; /* le geste se termine avant la fête */ p.slide = p.dive = p.stun = p.debout = p.haut = 0; p.pose = null;
    if (pour) p.joy = 1; /* ils courent bras levés, le buteur vers le côté, les autres vers lui ; leur gardien saute sur place */
    if (this.tm <= dt) { p.joy = 0; return; }
    if (pour && s && p.role !== "G") {
      const choeur = EN_CHOEUR.includes(c.n), loin = s.t ? -1 : 1;
      if (p === s) {
        if (c.u < 0) { c.sens = c.sens || (s.x > CX ? 1 : -1); const x = CX + c.sens * (choeur ? 70 : c.n === "glisse" || c.n === "ventre" ? 60 : 120), y = this.goalY(s.t) + loin * 125, d = hyp(x - p.x, y - p.y); if (d < 9 || this.tm < 2.35) { c.u = 0; p.sens = Math.abs(p.x - CX) > 110 ? -Math.sign(p.x - CX) : c.sens; } else { tx = (x - p.x) / d * 145; ty = (y - p.y) / d * 145; } }
        if (c.u >= 0) { c.u += dt; return this.joue(p, c.n, c.u, dt); }
      } else {
        const r = s.rangs = s.rangs || this.team(s.t).filter(q => q !== s && q.role !== "G"), i = r.indexOf(p), k = Math.ceil((i + 1) / 2) * (i % 2 ? 1 : -1), x = choeur ? cl(s.x, 70, W - 70) + k * 21 : s.x + PLACES[i % 5][0], y = choeur ? s.y : s.y + PLACES[i % 5][1], d = hyp(x - p.x, y - p.y);
        if (choeur && c.u > .3 && d < 9) return this.joue(p, c.n, c.u, dt); if (d > 6) { const v = Math.min(165, 50 + d * 3); tx = (x - p.x) / d * v; ty = (y - p.y) / d * v; }
      }
    }
    this.avance(p, tx, ty, dt);
  }
  avance(p, tx, ty, dt, vif = 6) {
    p.vx += (tx - p.vx) * Math.min(1, dt * vif); p.vy += (ty - p.vy) * Math.min(1, dt * vif); p.x = cl(p.x + p.vx * dt, 8, W - 8); p.y = cl(p.y + p.vy * dt, 4, H - 4); const s = hyp(p.vx, p.vy); p.ph += s * dt * .17;
    if (s > 16) { p.fx = p.vx / s; p.fy = p.vy / s; } else if (p.joy) { p.fx = 0; p.fy = 1; }
  }
  /* une célébration, u secondes après son début. pose : dessin de jeu.js ; haut : hauteur au-dessus du sol */
  joue(p, n, u, dt) {
    const b = p.sens || 1, loin = p.t ? -1 : 1; let vx = 0, vy = 0; p.haut = 0; p.dive = 0; p.pose = n; p.joy = 1;
    if (n === "glisse") { const f = Math.max(0, 1 - u / 1.05); vx = b * 150 * f; vy = loin * 75 * f; }
    if (n === "ventre") { const f = Math.max(0, 1 - u / .95); vx = b * 165 * f; vy = loin * 55 * f; p.pose = null; if (u < 1.35) { p.dive = 1; p.sx = b; } }
    if (n === "salto") { const d = .62, i = Math.floor(u / d); if (i < 2) { const v = u % d / d; p.haut = 104 * v * (1 - v); vx = b * 62; vy = loin * 30; p.pose = `salto${Math.floor(v * 8) * b}`; } else p.pose = null; }
    if (n === "avion") { const a = u * 3.1; vx = b * 120 * Math.cos(a); vy = loin * 80 * Math.sin(a * .5 + .4); p.pose = `avion${Math.sin(a) * b > 0 ? 1 : 0}${Math.floor(u * 9) % 4}`; }
    if (n === "tourne") { if (u < .2) { p.pose = null; p.joy = 0; } else if (u < .8) { const v = (u - .2) / .6, a = v * 6.283 + 1.57; p.haut = 112 * v * (1 - v); p.pose = null; p.joy = 0; this.avance(p, 0, 0, dt, 30); p.fx = Math.cos(a); p.fy = Math.sin(a); return; } else p.pose = "plante"; }
    if (n === "danse") p.pose = `danse${Math.floor(u / .21) % 2}`; if (n === "berceau") p.pose = `berceau${Math.floor(u / .3) % 2}`;
    if (n === "coeur") p.pose = `coeur${Math.floor(u / .28) % 2}`; if (n === "archer") p.pose = `archer${u % 1.15 > .7 ? 1 : 0}`; if (n === "pompes") p.pose = u < .18 ? null : `pompes${Math.floor(u / .24) % 2}`;
    this.avance(p, vx, vy, dt, n === "glisse" || n === "ventre" ? 30 : 12); if (p.pose) { p.fx = 0; p.fy = 1; }
  }
  endHalf() {
    const nul = this.score[0] === this.score[1]; this.charge = 0; this.clock = this.limite(); this.add = null; this.cine = 0;
    if (this.half % 2) { this.state = "half"; this.on("mi-temps"); return; }
    if (nul && this.prolonge) { this.state = "half"; this.on("egalite", { apres: this.half === 4 }); return; } /* apres : déjà passé par les prolongations */
    this.siffle();
  }
  /* période suivante : seconde mi-temps ou prolongations */
  second() { this.half++; this.clock = FINS[this.half - 2]; this.add = null; this.kickoff(this.half % 2 ? 0 : 1); }
  /* coup de sifflet final : les vainqueurs se rejoignent autour du meilleur d'entre eux, puis le match se termine */
  siffle() {
    const B = this.B, [a, b] = this.tab ? this.tab.l.map(l => l.filter(r => r).length) : this.score; this.gagne = a > b ? 0 : b > a ? 1 : -1; this.cine = 0; Object.assign(B, { o: null, to: null, shot: false, sp: null, vx: 0, vy: 0, z: 0 });
    for (const p of this.P) { p.joy = 0; p.peine = p.pose = p.geste = null; p.haut = 0; p.slide = p.dive = p.stun = p.debout = 0; }
    if (this.gagne >= 0) {
      const l = this.team(this.gagne).filter(p => p.role !== "G"), n = this.notes(this.gagne), g = p => n.find(x => x.n === p.n).note; l.sort((p, q) => hyp(p.x - B.x, p.y - B.y) - hyp(q.x - B.x, q.y - B.y));
      const gd = this.tab && this.tab.r === "arret" && this.tab.g.t === this.gagne ? this.tab.g : null, h = this.heros = gd || l.slice(0, this.tab ? 1 : 3).sort((p, q) => g(q) - g(p))[0]; /* aux tirs au but : le gardien décisif ou le dernier tireur */ this.foyer = { x: cl(h.x, 70, W - 70), y: cl(h.y, 130, H - 130) }; l.filter(p => p !== h).forEach((p, i) => p.rang = i);
    }
    if (this.gagne >= 0) { /* les battus : chacun sa peine, après un instant d'abattement */
      const l = this.team(1 - this.gagne).sort(() => rnd() - .5), poses = ["quatre", "genoux", "mains", "assis", "tete", "genoux", "mains"].sort(() => rnd() - .5);
      l.forEach((p, i) => { const serre = l.some(q => q !== p && hyp(q.x - p.x, q.y - p.y) < 30); p.chagrin = poses[i] === "quatre" && serre ? "genoux" : poses[i]; p.attente = rnd(.15, .9); p.sx = rnd() < .5 ? -1 : 1; });
    }
    this.state = "fete"; this.tm = this.gagne < 0 ? 1.1 : FETE; this.on("fin", { t: this.gagne });
  }
  fete(p, dt) {
    let tx = 0, ty = 0, v = 0; const f = this.foyer;
    if (p.t === this.gagne) {
      p.joy = 1; if (p.role !== "G" || p === this.heros) { const a = p.rang * (this.heros.role === "G" ? 1.0472 : 1.2566) - 1.57, x = p === this.heros ? f.x : f.x + Math.cos(a) * 34, y = p === this.heros ? f.y : f.y + Math.sin(a) * 27 + 3, d = hyp(x - p.x, y - p.y); if (d > 5) { v = Math.min(210, 60 + d * 2.2); tx = (x - p.x) / d * v; ty = (y - p.y) / d * v; } }
    } else if (f) { const d = hyp(p.x - f.x, p.y - f.y) || 1; p.attente -= dt; if (!p.peine && d < 72) { tx = (p.x - f.x) / d * 95; ty = (p.y - f.y) / d * 95; } else if (p.attente <= 0) p.peine = p.chagrin; } /* les battus laissent la place, puis s'effondrent */
    p.vx += (tx - p.vx) * Math.min(1, dt * 9); p.vy += (ty - p.vy) * Math.min(1, dt * 9); p.x = cl(p.x + p.vx * dt, 6, W - 6); p.y = cl(p.y + p.vy * dt, 2, H - 2);
    const s = hyp(p.vx, p.vy); p.ph += s * dt * .17; if (s > 16) { p.fx = p.vx / s; p.fy = p.vy / s; } else { p.fx = 0; p.fy = 1; }
  }
  termine() { this.state = "end"; this.on("termine"); }

  /* ---------- Tirs au but ---------- */
  /* Tous les tirs se font dans le but du haut. Phases d'un tir : place, vise (à vous de jouer) ou élan adverse, course, vol, apres. */
  seance() {
    const ordre = [0, 1].map(t => this.team(t).sort((p, q) => (p.role === "G") - (q.role === "G") || q.tir - p.tir));
    this.tab = { l: [[], []], n: 0, premier: rnd() < .5 ? 0 : 1, ordre }; this.add = null; this.corner = null; this.cine = 0; this.charge = 0; this.state = "tab"; this.foyer = { x: CX, y: 66 }; this.on("seance"); this.tour();
  }
  tour() {
    const T = this.tab, B = this.B, t = T.t = (T.n + T.premier) % 2, l = T.ordre[t], p = T.p = l[Math.floor(T.n / 2) % l.length], g = T.g = this.team(1 - t)[0]; this.charge = 0; T.r = null;
    for (const q of this.P) { q.vx = q.vy = q.stun = q.slide = q.dive = q.debout = q.joy = q.haut = 0; q.peine = q.pose = q.geste = null; const arr = q.i > 3; q.x = CX + (q.t ? 1 : -1) * (arr ? 30 + (q.i - 4) * 24 : 18 + q.i * 24); q.y = H / 2 - (arr ? 2 : 19); q.fx = 0; q.fy = -1; }
    Object.assign(g, { x: CX, y: 4, fy: 1 }); Object.assign(B, { x: CX, y: TAB.point, z: 0, vx: 0, vy: 0, vz: 0, o: null, to: null, last: p, shot: false, sp: null });
    if (t) { /* l'adversaire choisit son tir ; il part du côté opposé à celui qu'il vise, en principe */
      const c = rnd() < .12 ? 0 : rnd() < .5 ? -1 : 1, i = rnd() < TAB.indice[this.nvNom] ? c : rnd() < .5 ? -1 : 1, rate = rnd() < TAB.rate[this.nvNom];
      T.tx = CX + (rate && rnd() < .6 ? (c || 1) * (GW + rnd(5, 16)) : c * GW * TAB.large * rnd(.5, 1)); T.pw = rate && Math.abs(T.tx - CX) < GW ? .97 : rnd(.45, .88); T.elan = -i;
    } else { T.elan = -1; T.tx = CX; T.pw = 0; }
    p.x = CX + T.elan * 17; p.y = TAB.point + 38; this.ctrl = t ? g : p; T.ph = "place"; T.tm = .8; this.on("tour", { t, p, g });
  }
  /* côté choisi au pouce par votre gardien */
  coteGardien() { return Math.abs(this.in.x) < .35 ? 0 : Math.sign(this.in.x); }
  pasTab(dt) {
    const T = this.tab, B = this.B, p = T.p, g = T.g; T.tm -= dt;
    for (const q of this.P) if (q.dive > 0 && T.ph === "apres" && T.tm < .6) { q.dive = 0; if (T.r === "but") q.peine = "genoux"; } /* le gardien battu se relève à genoux */
    if (T.ph === "place" && T.tm <= 0) { if (T.t) { T.ph = "course"; T.tm = T.duree = .85; } else { T.ph = "vise"; this.on("vise", p); } }
    else if (T.ph === "course") {
      const u = cl(1 - T.tm / T.duree, 0, 1), x0 = CX + T.elan * 17, y0 = TAB.point + 38, k = T.t ? cl((u - .35) / .65, 0, 1) : u, x = x0 + (CX + T.elan * 3 - x0) * k, y = y0 + (TAB.point + 8 - y0) * k; p.ph += hyp(x - p.x, y - p.y) * .17; p.vx = (x - p.x) / dt; p.vy = (y - p.y) / dt; p.fx = -T.elan * .5; p.fy = -.85; p.x = x; p.y = y;
      if (T.tm <= 0) { p.vx = p.vy = 0; this.frappeTab(); }
    } else if (T.ph === "vol") {
      const u = cl(1 - T.tm / T.duree, 0, 1), e = 1 - (1 - u) * (1 - u); B.x = CX + (T.bx - CX) * u; B.y = TAB.point + (T.by - TAB.point) * u; B.z = T.bz * u + 10 * Math.sin(u * Math.PI) * T.pw; B.rot += dt * 60; g.x = CX + (T.gx - CX) * cl((e - .12) / .88, 0, 1);
      if (u > .22 && T.cote && !g.dive) { g.dive = 2; g.sx = T.cote; this.on("plongeon", g); }
      if (T.tm <= 0) this.finTab();
    } else if (T.ph === "apres") {
      if (T.r === "but") { B.z = Math.max(0, B.z - dt * 70); const u = 1.6 - T.tm; if (u < .35) { this.avance(p, -T.elan * 80, 75, dt, 30); } else { p.sens = -T.elan; const w = [p.t, p.t = 0][0]; this.joue(p, T.cel, u - .35, dt); p.t = w; } /* le tireur s'élance puis fait sa célébration */ } else if (T.r === "poteau") { B.y += dt * 110; B.x += dt * Math.sign(CX - T.bx) * 60; B.z = Math.max(0, B.z - dt * 60); B.rot += dt * 20; } else if (T.r === "dehors") { B.y = Math.max(-60, B.y - dt * 150); B.rot += dt * 20; }
      if (T.tm <= 0) { const v = this.decide(); if (v) return this.siffle(); T.n++; this.tour(); }
    }
  }
  /* tir joué au bouton : direction et puissance au moment où l'on relâche */
  tireTab(pw) { const T = this.tab; if (T.ph !== "vise") return; T.tx = CX + cl(this.in.x, -1, 1) * GW * TAB.large; T.pw = pw; T.elan = -1; T.ph = "course"; T.tm = T.duree = .4; }
  frappeTab() {
    const T = this.tab, p = T.p, g = T.g; if (!T.t) T.tx += gauss() * (3 + Math.max(0, 92 - p.tir) * .14 + (T.pw > .8 ? 4 : 0)); /* plus le tireur est bon, plus il est précis */
    const d = T.tx - CX, a = Math.abs(d), zone = a < GW * .28 ? 0 : Math.sign(d), haut = T.pw > .93, cadre = !haut && a < GW - 4;
    let c; if (T.t) c = this.coteGardien(); else if (rnd() < TAB.lu[this.nvNom] + (g.def - 80) * .006) c = zone; else { const o = [-1, 1, 0].filter(x => x !== zone); c = o.includes(0) && rnd() < .2 ? 0 : o.filter(x => x)[Math.floor(rnd(o.filter(x => x).length))]; }
    const sauve = cadre && c === zone && rnd() < cl(.93 - .44 * Math.min(1, a / (GW * TAB.large)) * (.5 + .6 * T.pw) + (g.def - 80) * .008, .3, .96); /* fort et près du poteau : presque imparable */
    T.r = sauve ? "arret" : cadre ? "but" : haut ? "dehors" : a < GW + 3 ? "poteau" : "dehors"; T.cote = c;
    T.bx = T.r === "poteau" ? CX + Math.sign(d) * GW : T.tx; T.by = sauve ? 8 : cadre ? -13 : T.r === "poteau" ? 1 : -26; T.bz = haut ? GH + 16 : sauve ? Math.min(14, 4 + T.pw * 16) : 4 + T.pw * 22;
    T.gx = sauve ? T.tx - c * 16 : c === zone && c ? CX + c * Math.max(8, a - rnd(32, 38)) : CX + c * rnd(24, 34);
    T.ph = "vol"; T.tm = T.duree = .52 - .16 * T.pw; this.on("frappe", p);
  }
  finTab() { const T = this.tab; T.l[T.t].push(T.r === "but" ? 1 : 0); T.ph = "apres"; T.tm = 1.25; if (T.r === "but") { T.p.joy = 1; T.tm = 1.6; T.cel = celebration(T.p, ["glisse", "avion", "tourne", "croises", "ouverts", "telephone", "ventre", "chut", "coeur", "archer"]); } T.p.fx = 0; T.p.fy = 1; if (T.r !== "but") { T.p.peine = ["mains", "genoux", "tete", "quatre"][Math.floor(rnd(4))]; if (T.r === "arret" && !T.g.dive) T.g.joy = 1; } else if (!T.g.dive) T.g.peine = "tete"; this.on("resultat", { t: T.t, r: T.r, p: T.p, g: T.g }); }
  /* cinq tirs chacun, puis mort subite ; on s'arrête dès que l'écart ne peut plus être rattrapé */
  decide() {
    const [x, y] = this.tab.l, s = l => l.reduce((a, r) => a + r, 0), a = s(x), b = s(y); if (x.length >= 5 && y.length >= 5) return x.length === y.length && a !== b;
    return a > b + Math.max(0, 5 - y.length) || b > a + Math.max(0, 5 - x.length);
  }
  /* Notes sur 10, dans l'esprit MPG */
  notes(t) {
    const enc = this.score[1 - t], dif = this.score[t] - enc;
    return this.team(t).map(p => {
      const s = p.s; let n = 5 + cl(dif, -3, 3) * .25 + s.but * 1.3 + s.pd * .8 + s.tac * .12 + Math.min(s.pas, 20) * .03 - s.per * .06 + (s.tir - s.but) * .04;
      if (p.role === "G") n = 5.2 + s.arr * .45 - enc * .4 + cl(dif, -3, 3) * .2 + (enc ? 0 : 1.2); if (p.role === "D") n += enc ? -enc * .2 : .9;
      return { ...s, nom: p.nom, n: p.n, role: p.role, note: Math.round(cl(n, 2, 10) * 2) / 2 };
    });
  }
}
if (typeof module !== "undefined") module.exports = { Match, W, H, adapte, ADAPTE, COUPE, reglageCoupe, apresCoupe };
