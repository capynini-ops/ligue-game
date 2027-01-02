/* Millonarios Gordos : clubs, affichage, sons et écrans. Le match est dans moteur.js, les effectifs et le calendrier dans donnees.js,
   les couleurs et stades dans clubs.js, les visages dans visages.js. */
const VERSION = "1.14"; /* affichée sur l'écran titre, à augmenter à chaque page de test */
const $ = i => document.getElementById(i), calme = matchMedia("(prefers-reduced-motion:reduce)").matches;

/* ---------- Les effectifs ---------- */
const SQUADS = Object.fromEntries(Object.entries(EQUIPES).map(([c, l]) => [c, l.map(([n, nom, pos, vit, tir, pas, def, special]) => ({ n, nom: nom.replace(". ", ". "), pos, vit, tir, pas, def, special }))]));
/* valeur d'un joueur à son poste, pour choisir le meilleur onze */
const val = p => p.pos === "G" ? p.def * 2 + p.pas * .2 : p.vit + p.pas + (p.pos === "D" ? p.def * 2 : p.tir * 1.5);
const meilleurs = (club, form) => { const pris = new Set(); return ["G", ...FORMATIONS[form].map(f => f[0])].map(r => { const p = SQUADS[club].filter(p => p.pos === r && !pris.has(p.n)).sort((a, b) => val(b) - val(a))[0]; pris.add(p.n); return p; }); };
/* force de chaque équipe, pour tirer au sort les matchs que l'on ne joue pas ; 0 en moyenne */
const FORCE = (() => { const f = Object.fromEntries(Object.keys(SQUADS).map(c => [c, meilleurs(c, "2-2-2").reduce((a, p) => a + val(p) / (p.pos === "G" ? 2.2 : p.pos === "D" ? 4 : 3.5), 0) / 7])), m = Object.values(f).reduce((a, b) => a + b) / 8; for (const c in f) f[c] -= m; return f; })();
/* effectif, visages et tirs spéciaux de l'équipe dirigée ; remplis par dirige() */
let EFF = [], LOOK = {}, SPECIAL = {};
/* Visages de Nini FC, d'après les portraits du site. sk peau, hc cheveux, ep épaisseur, ht hauteur sur le dessus, bo boucles,
   nu longueur dans la nuque, fa côtés dégradés, me mèches, ba barbe (b pleine, m moustache et bouc, s de trois jours),
   ta bras tatoué (1 gauche, 2 les deux, -1 droit), bandeau, capitaine ;
   pour les autres clubs : bc couleur de la barbe et des sourcils, fr frange, rd raie au milieu, fh front haut, sg sourcils plus épais, cs couleur des côtés, locks tresses par côté, lg leur longueur en plus et pointe leur couleur au bout */
const LOOK_NINI = {
  1: { sk: "#eebd9b", hc: "#1f1713", ep: .7, ht: .6, nu: 2.5, me: "#4a3a30", ba: "s" },
  13: { sk: "#efc09c", hc: "#2c1a12", ep: 1.2, ht: 2.2, bo: 2.1, me: "#54341f" },
  2: { sk: "#d39a6c", hc: "#17110f", ep: .5, ht: 3.4, bo: 1.9, fa: 1, me: "#3a2c26", ba: "m" },
  3: { sk: "#f0bf9b", hc: "#8a5230", ep: .6, ht: 2.2, bo: 1.7, me: "#b97a4a", ba: "m" },
  4: { sk: "#ecb996", hc: "#241812", ep: .5, ht: .9, me: "#46332a", ba: "s" },
  5: { sk: "#efc2a2", hc: "#3d2a1f", ep: .3, ht: 1.7, fa: 1, me: "#5f4433", ba: "m" },
  12: { sk: "#eebb96", hc: "#7a4e2f", ep: 1.9, ht: 1.3, bo: 2.2, nu: 4.8, me: "#b0794a", ba: "s", ta: 1 },
  15: { sk: "#dfa67c", hc: "#120e0d", ep: .5, ht: 2.2, bo: 1, nu: .4, me: "#38302e", ba: "s" },
  10: { sk: "#e2ab83", hc: "#1f1613", ep: .1, ht: .5, fa: 1, ba: "b", ta: 1 },
  7: { sk: "#f3b796", hc: "#6b452c", ep: .2, ht: .8, fa: 1, me: "#8d6040", cap: 1 },
  8: { sk: "#efb893", hc: "#80593a", ep: .5, ht: 1.7, bo: 1.3, me: "#ae8357" },
  6: { sk: "#ecb793", hc: "#1a1310", ep: .8, ht: 2.7, me: "#43342c", mc: 1 },
  17: { sk: "#a96f48", hc: "#1a110d", ep: 3, ht: 1.6, bo: 2.5, me: "#4b2f20", ta: 2 },
  16: { sk: "#f0c0a4", hc: "#33241c", ep: .1, ht: .9, fa: 1, me: "#54402f", ba: "b", ta: -1 },
  14: { sk: "#efbd97", hc: "#241812", ep: .5, ht: 2, fa: 1, me: "#5a4334", mc: 1 },
  9: { sk: "#70452c", hc: "#19110d", ep: 0, ht: 0, fa: 1, dreads: "#d9a45c", ta: -1 },
  11: { sk: "#dca377", hc: "#2f1f16", ep: 1.1, ht: 2.6, bo: 2, fa: 1, me: "#6b4a32", ba: "b", bandeau: 1 },
  18: { sk: "#efbd98", hc: "#77502f", ep: 1, ht: 1.9, nu: 2, me: "#b98a55", ba: "b", mc: 1, ta: 1 },
  20: { sk: "#7d4a2d", hc: "#150f0c", ep: 1.8, ht: 1.3, bo: 1.5, me: "#352620" }
};
/* tir spécial de chacun ; les trajectoires sont dans moteur.js */
const TIRS = { fusee: "Fire Shot", eclair: "Raiju Shot", banane: "Boomerang Shot", feuille: "Drive Shot" }; /* effets dans effets.js */
/* couleurs, dessin du maillot, sigle, famille de couleur ;
   l : logo en pixels (33 x 29 au plus) ; m : détails du maillot (col, short, chaussettes, revers des manches), porté sauf si l'équipe dirigée joue dans la même couleur;
   x : maillot extérieur, un motif et une couleur propres à chaque club (fn : fond du numéro) */
const CLUBS = {
  "Nini FC": { c: ["#0b1f4d", "#2350d8"], s: "NIN", fam: "bleu", l: "ecusson-px.png" },
  "Olympique Barcelone": { c: ["#fbcf1c", "#d8141e"], k: "raies", s: "BAR", fam: "jaune", l: "logos/barcelone.png", m: { col: "#d8141e", sh: "#d8141e", so: "#fbcf1c", re: "#d8141e", num: "#14204a" },
    x: { a: "#5db4ea", b: "#ffffff", k: "bande", col: "#1f4fa8", sh: "#1f4fa8", so: "#5db4ea", re: "#1f4fa8", num: "#10264f", fam: "ciel" } },
  "Valimches CF": { c: ["#ffffff", "#17161c"], k: "uni", s: "VAL", fam: "clair", l: "logos/valimches.png", m: { col: "#f27814", sh: "#17161c", so: "#17161c", re: "#f27814" },
    x: { a: "#1d1b21", b: "#f27814", k: "chevron", col: "#f27814", sh: "#1d1b21", so: "#f27814", re: "#f27814", num: "#ffffff", fam: "noir" } },
  "Savidan FC": { c: ["#ffffff", "#ce141e"], k: "uni", s: "SAV", fam: "clair", l: "logos/savidan.png", m: { col: "#ce141e", sh: "#ce141e", so: "#ffffff", re: "#ce141e" },
    x: { a: "#f59bbb", b: "#d83a63", k: "damier", col: "#7d1230", sh: "#7d1230", so: "#f59bbb", re: "#7d1230", num: "#ffffff", fn: "#7d1230", fam: "rose" } },
  "Nasser Team": { c: ["#c8182a", "#1d3f9c"], k: "uni", s: "NAS", fam: "rouge", l: "logos/nasser.png", m: { col: "#1d3f9c", sh: "#1d3f9c", so: "#1d3f9c", re: "#1d3f9c" },
    x: { a: "#5a2c9c", b: "#b095e6", k: "quartiers", col: "#ffffff", sh: "#3c1c70", so: "#5a2c9c", re: "#ffffff", num: "#ffffff", fam: "violet" } },
  "Kakao FC": { c: ["#e11b28", "#17161c"], k: "uni", s: "KAK", fam: "rouge", l: "logos/kakao.png", m: { col: "#17161c", sh: "#17161c", so: "#17161c", re: "#17161c" },
    x: { a: "#6b3f24", b: "#f2dfb8", k: "cerceaux", col: "#f2dfb8", sh: "#4a2a17", so: "#f2dfb8", re: "#f2dfb8", num: "#ffffff", fam: "cacao" } },
  "Atlético Jaireone": { c: ["#d81f2b", "#ffffff"], k: "raies", s: "JAI", fam: "rouge", l: "logos/jaireone.png", m: { col: "#1b2a63", sh: "#1b2a63", so: "#1b2a63", re: "#1b2a63" },
    x: { a: "#16224f", b: "#e9d8a6", k: "fines", col: "#d81f2b", sh: "#16224f", so: "#d81f2b", re: "#d81f2b", num: "#ffffff", fam: "marine" } },
  "FC Catalonia": { c: ["#a3123f", "#1f45a8"], k: "raies", s: "CAT", fam: "bleu", l: "logos/catalonia.png", m: { col: "#0f1c4a", sh: "#14245e", so: "#14245e", re: "#0f1c4a" },
    x: { a: "#8be0cf", b: "#a3123f", k: "centre", col: "#a3123f", sh: "#14245e", so: "#8be0cf", re: "#a3123f", num: "#ffffff", fn: "#a3123f", fam: "menthe" } }
};
/* les sept adversaires de l'équipe dirigée, et ses 14 matchs : journée, adversaire, à domicile, date */
let ADV = [], CAL = [];
/* maillots de l'équipe dirigée (ceux de Nini FC ici, les autres sont faits par tenues()) et des gardiens */
const KITS = {
  domicile: { a: "#0f2a6b", b: "#2350d8", k: "raies", col: "#fff", sh: "#0b1f4d", so: "#0b1f4d", num: "#fff", fam: "bleu" },
  exterieur: { a: "#ffffff", b: "#1f3f8f", k: "eclats", col: "#0b1f4d", sh: "#ffffff", so: "#ffffff", re: "#0b1f4d", num: "#0b1f4d", fam: "clair" },
  gardien: { a: "#ffd91f", b: "#e8c000", k: "uni", col: "#0b1f4d", sh: "#ffd91f", so: "#ffd91f", num: "#0b1f4d" },
  gardienAdv: { a: "#ff7a1a", b: "#d95f06", k: "uni", col: "#222", sh: "#222", so: "#ff7a1a", num: "#fff" }
};
const KITS_NINI = { domicile: KITS.domicile, exterieur: KITS.exterieur };
function tenues(club) {
  if (club === "Nini FC") return KITS_NINI;
  const { c: [a, b], k, fam, m, x } = CLUBS[club]; return { domicile: { a, b, k, fam, sh: a, so: a, num: a === "#ffffff" ? "#14204a" : "#ffffff", ...m }, exterieur: x };
}

/* ---------- Sauvegarde ---------- */
const CLE = "millonarios-jeu";
const neuve = () => ({ jour: 1, cl: Object.fromEntries(Object.keys(CLUBS).map(n => [n, [0, 0, 0]])), res: {}, but: {} });
/* réglages communs ; eq garde une partie par équipe : saison, onze, dispositif, maillot, adversaire amical et adaptation des adversaires */
let E = { club: null, eq: {}, niv: "normal", mi: 90, ry: .75, mode: "saison", mus: true, bru: true, vu: false };
try { E = { ...E, ...JSON.parse(localStorage.getItem(CLE) || "{}") }; } catch {}
if (!CLUBS[E.club]) E.club = null;
/* tirages d'arrêt des tirs spéciaux, gardés d'un match à l'autre : [votre gardien, ceux d'en face] */
/* difficulté de la coupe, par niveau, commune à toutes les équipes dirigées */
if (!E.cpN || typeof E.cpN !== "object") E.cpN = {};
if (!Array.isArray(E.sacs) || E.sacs.length !== 2 || !E.sacs.every(Array.isArray)) E.sacs = [[], []];
/* E.s, E.xi, etc. désignent toujours la partie de l'équipe dirigée */
for (const k of ["s", "xi", "form", "kit", "am", "adv5", "cp"]) Object.defineProperty(E, k, { get() { return this.eq[this.club][k]; }, set(v) { this.eq[this.club][k] = v; } });
const garde = () => { try { localStorage.setItem(CLE, JSON.stringify(E)); } catch {} };
const J = n => EFF.find(p => p.n === n);
/* prend une équipe en main, en reprenant sa saison si elle est commencée */
/* de face, les joueurs de Nini FC sont dessinés dans visages.js ; LOOK_NINI sert pour le profil, le dos, les tatouages et le brassard */
const avecFace = (l, nom) => { nom = nom.replace("\u00a0", " "); const f = VISAGES[nom + " (Nini FC)"] || VISAGES[nom]; return f ? { ...l, face: f, sk: f.sk, hc: f.hc, me: l.me && f.me, bc: f.cb } : l; };
const LOOKS = {}, visages = c => LOOKS[c] = LOOKS[c] || Object.fromEntries(SQUADS[c].map(p => [p.n, c === "Nini FC" && LOOK_NINI[p.n] ? avecFace(LOOK_NINI[p.n], p.nom) : visage(c, p.nom)]));
function dirige(club) {
  E.club = club; ADV = Object.keys(CLUBS).filter(c => c !== club); CAL = CALENDRIER.map(([date, l], i) => { const m = l.find(m => m.includes(club)); return [i + 1, m[0] === club ? m[1] : m[0], m[0] === club, date]; });
  EFF = SQUADS[club]; LOOK = visages(club); SPECIAL = Object.fromEntries(EFF.map(p => [p.n, p.special]));
  const d = E.eq[club] = { s: neuve(), xi: [], form: "2-2-2", kit: "auto", am: ADV[0], adv5: {}, cp: null, ...E.eq[club] };
  if (d.xi.length !== 7 || !d.xi.every(J)) d.xi = meilleurs(club, d.form).map(p => p.n); /* effectif changé depuis la dernière partie */
  Object.assign(KITS, tenues(club)); if (!KITS[d.kit]) d.kit = "auto"; garde();
}
const stade = c => STADES[c], auStade = c => { const s = STADES[c]; return s.startsWith("Le ") ? "au " + s.slice(3) : (/^[AEIOU]/.test(s) ? "à l'" : "au ") + s; };

/* ---------- Son ---------- */
/* musiques et bruitages 8 bits : la composition est dans musique.js, ici on les joue */
const Son = {
  c: null, buf: {}, fx: {}, src: null, nom: null, veut: null, REPRISE: { TERRAIN: 6, VAMOS: 2, SOIREE: 16 * 60 / 124 }, VOL: { TERRAIN: .42, VAMOS: .4, SOIREE: .42 },
  prepare() { /* calcul des trois thèmes dès l'ouverture, celui de l'accueil d'abord, hors du fil principal */
    const recu = o => { this.brut = { ...this.brut, [o.nom]: o }; this.monte(o.nom); }, ici = n => setTimeout(() => { const o = Puce.morceau(Puce[n]); recu({ nom: n, L: o.L, R: o.R }); }, 50);
    const L = [...new Set([chant(E.club), "TERRAIN", "SOIREE", "VAMOS"])]; try { const w = new Worker("musique.js"); let n = 0; w.onmessage = e => { recu(e.data); if (++n === L.length) w.terminate(); }; w.onerror = () => { w.terminate(); L.forEach(x => (this.brut || {})[x] || ici(x)); }; L.forEach(x => w.postMessage(x)); } catch { L.forEach(ici); }
  },
  tampon(o) { const b = this.c.createBuffer(2, o.L.length, Puce.SR); b.getChannelData(0).set(o.L); b.getChannelData(1).set(o.R); return b; },
  monte(n) { if (!this.c || !this.brut || !this.brut[n] || this.buf[n]) return; this.buf[n] = this.tampon(this.brut[n]); this.brut[n] = { fait: 1 }; if (this.veut === n) this.lance(); },
  go() { /* à appeler depuis un geste : les navigateurs l'exigent */
    if (!E.mus && !E.bru) return; try {
      if (!this.c) { const c = this.c = new (window.AudioContext || window.webkitAudioContext)(); this.gm = c.createGain(); this.gd = c.createGain(); this.gb = c.createGain(); this.gm.connect(this.gd).connect(c.destination); this.gb.connect(c.destination); this.gm.gain.value = E.mus ? 1 : 0; this.gb.gain.value = E.bru ? .75 : 0; for (const n in this.VOL) this.monte(n); }
      if (this.c.state !== "running") this.c.resume(); if (this.veut && !this.src) this.lance();
    } catch {}
  },
  vers(g, v, t = .08) { if (this.c) { g.gain.cancelScheduledValues(this.c.currentTime); g.gain.setTargetAtTime(v, this.c.currentTime, t); } },
  musique(n, debut) { if (this.nom === n && !debut) return; this.veut = n; this.stop(); if (n) this.lance(); },
  lance() { const n = this.veut; if (!this.c || !n || !this.buf[n] || !E.mus) return; this.stop(); const s = this.src = this.c.createBufferSource(), g = this.gs = this.c.createGain(); s.buffer = this.buf[n]; s.loop = true; s.loopStart = this.REPRISE[n]; s.loopEnd = s.buffer.duration; g.gain.value = this.VOL[n]; s.connect(g).connect(this.gm); s.start(); this.debut = this.c.currentTime; this.nom = n; this.vers(this.gd, 1, .05); },
  stop() { if (this.src) { const s = this.src, t = this.c.currentTime; this.gs.gain.setTargetAtTime(0, t, .06); s.stop(t + .4); this.src = null; } this.nom = null; },
  baisse(b) { if (this.c) this.vers(this.gd, b ? .3 : 1, .12); }, /* menus par-dessus le match */
  vitesse(v) { if (this.src) this.src.playbackRate.setTargetAtTime(v, this.c.currentTime, .1); }, /* seconde période : un peu plus vite et un demi-ton plus haut */
  effet(n, v = 1, a) { if (!this.c || !E.bru || this.c.state !== "running") return; const k = n + (a || ""), b = this.fx[k] = this.fx[k] || this.tampon((Puce.EFFETS[n] || Puce.JINGLES[n])(a)), s = this.c.createBufferSource(), g = this.c.createGain(); s.buffer = b; g.gain.value = v; s.connect(g).connect(this.gb); s.start(); return b.duration; },
  jingle(n) { if (!this.c) return; const d = this.effet(n, .95); if (d && this.src) { const t = this.c.currentTime; this.gd.gain.cancelScheduledValues(t); this.gd.gain.setTargetAtTime(0, t, .03); this.gd.gain.setTargetAtTime(1, t + d, .25); } },
  regle() { this.go(); if (!this.c) return; this.vers(this.gm, E.mus ? 1 : 0); this.vers(this.gb, E.bru ? .75 : 0, .02); if (!E.mus) this.stop(); else if (!this.src) this.lance(); }
};
Son.prepare();
for (const e of ["pointerup", "click", "keydown"]) addEventListener(e, () => { if (!document.hidden) Son.go(); }, true);

/* ---------- Dessin des joueurs ---------- */
const FT = '"Barlow Condensed",sans-serif';
function maillot(c, k, w, h) { /* motif dans le rectangle déjà découpé */
  c.fillStyle = k.a; c.fillRect(-w / 2, 0, w, h); c.fillStyle = k.b;
  if (k.k === "raies") { const e = w / 5; c.fillRect(-w / 2 + e, 0, e, h); c.fillRect(-w / 2 + e * 3, 0, e, h); }
  if (k.k === "fines") { c.globalAlpha = .85; for (let x = -w * .3; x < w / 2; x += w * .3) c.fillRect(x - .3, 0, .6, h); c.globalAlpha = 1; }
  if (k.k === "cerceaux") for (const y of [.2, .6]) c.fillRect(-w / 2, h * y, w, h * .2);
  if (k.k === "damier") { const e = w / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) c.fillRect(-w / 2 + i * e, j * h / 4, e, h / 4); }
  if (k.k === "quartiers") { c.fillRect(0, 0, w / 2, h / 2); c.fillRect(-w / 2, h / 2, w / 2, h / 2); }
  if (k.k === "centre") c.fillRect(-w * .17, 0, w * .34, h);
  if (k.k === "chevron") { c.beginPath(); c.moveTo(-w / 2, h * .16); c.lineTo(0, h * .5); c.lineTo(w / 2, h * .16); c.lineTo(w / 2, h * .42); c.lineTo(0, h * .76); c.lineTo(-w / 2, h * .42); c.fill(); }
  if (k.k === "eclats") for (const [x, y] of [[4.8, 1.4], [2.6, 3], [5.6, 4.4], [3.8, 7], [.6, 8.6], [-2.6, 10], [-5.4, 9], [-4.4, 11.6], [-6, 13], [-1.4, 12.6]]) c.fillRect(x - .5, y, 1.1, 1.1); /* éclats en diagonale, comme sur le maillot du site */
  if (k.k === "bande") { c.beginPath(); c.moveTo(-w / 2, 1); c.lineTo(-w / 2 + w * .35, 0); c.lineTo(w / 2, h - 1); c.lineTo(w / 2 - w * .35, h); c.fill(); }
}
const melange = (a, b, k) => "#" + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");
/* locks attachées sur le dessus, pointes blondes */
function locks(c, p, l, x, y) {
  if (!l.dreads) return;
  c.fillStyle = l.hc; c.beginPath(); c.ellipse(x, y - 5.4, 4.6, 3, 0, 0, 7); c.fill(); c.lineCap = "round"; const bx = x, by = y - 8.6;
  for (let i = 0; i < 11; i++) { const a = Math.PI * (1.06 + .88 * i / 10), g = 6.6 + (i * 7 % 3) * .8 + Math.sin(p.ph * 2 + i) * .5, mx = bx + Math.cos(a) * g * .62, my = by + Math.sin(a) * g * .8, ex = bx + Math.cos(a) * g * 1.15, ey = by + Math.sin(a) * g * .72 + Math.abs(Math.cos(a)) * 3.4; c.strokeStyle = l.hc; c.lineWidth = 1.7; c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(mx, my, (mx + ex) / 2, (my + ey) / 2); c.stroke(); c.strokeStyle = l.dreads; c.lineWidth = 1.5; c.beginPath(); c.moveTo((mx + ex) / 2, (my + ey) / 2); c.lineTo(ex, ey); c.stroke(); }
  c.strokeStyle = "#d8432e"; c.lineWidth = 1.3; c.beginPath(); c.moveTo(bx - 2.2, by + .9); c.lineTo(bx + 2.2, by + .9); c.stroke();
}
function tete(c, p, l, x, y) {
  const r = 6.3, dos = p.fy < -.35, cote = !dos && Math.abs(p.fx) > .55, s = Math.sign(p.fx) || 1, R = r + l.ep, h = l.ht, nu = l.nu || 0;
  const rond = (cx, cy, q) => { c.beginPath(); c.arc(cx, cy, q, 0, 7); c.fill(); };
  if (l.face && !dos && !cote) { c.fillStyle = l.sk; rond(x, y, r); rond(x - r + .1, y + 1, 1.5); rond(x + r - .1, y + 1, 1.5); face(c, l, x, y, p.px); return locks(c, p, l, x, y); }
  /* cheveux longs, derrière le visage */
  if (nu > 1.5 && !dos) { c.fillStyle = melange(l.hc, "#000000", .18); if (l.bo) for (const q of [-1, 1]) for (let i = 0; i < 3; i++) rond(x + q * (r + .2), y - 1 + i * nu * .5, l.bo); else { c.beginPath(); c.roundRect(x - R + .4, y - 2, 2 * R - .8, nu + 4.5, 2.5); c.fill(); } }
  /* tresses pendantes : derrière la tête de face, par-dessus les cheveux de dos */
  const tresses = () => { c.lineCap = "round"; const n = l.locks, q = dos ? Array.from({ length: n > 1 ? 7 : 3 }, (_, i) => [(i - (n > 1 ? 3 : 1)) * (n > 1 ? 2.1 : 4), 0]) : [-1, 1].flatMap(e => Array.from({ length: n > 1 ? 3 : 1 }, (_, i) => [e * (r - .6 + i * 1.1), i])); for (const [a, i] of q) { const b = y + 6.6 + (l.lg || 0) - i * 1.5 + Math.sin(p.ph * 2 + a) * .4; c.lineWidth = 1.6; c.strokeStyle = l.hc; c.beginPath(); c.moveTo(x + a * .8, y - 3); c.lineTo(x + a * 1.05, b); c.stroke(); c.strokeStyle = l.pointe; c.beginPath(); c.moveTo(x + a * 1.04, b - (l.lg ? .5 : 1.6)); c.lineTo(x + a * 1.05, b); c.stroke(); } };
  if (l.locks && !dos) tresses();
  c.fillStyle = l.sk; rond(x, y, r); if (!cote && nu < 3) { rond(x - r + .1, y + 1, 1.5); rond(x + r - .1, y + 1, 1.5); }
  if (dos) c.fillRect(x - 2.6, y + 4, 5.2, 4);
  /* dégradé des côtés */
  c.save(); c.beginPath(); const L = 30;
  if (dos) c.rect(x - L, y - L, 2 * L, L + 3.6); else if (cote) { c.rect(x - L, y - L, 2 * L, L - 1.8); c.rect(s > 0 ? x - L : x + 1.8, y - L, L - 1.8, L + 2.2); } else { c.rect(x - L, y - L, 2 * L, L - 2.4); c.rect(x - L, y - L, L - r + 1.5, L + 1); c.rect(x + r - 1.5, y - L, L, L + 1); }
  c.clip(); if (l.fa) { c.fillStyle = melange(l.cs || l.hc, l.sk, l.cs ? .2 : .38); rond(x, y - .2, r + .15); } c.restore();
  /* masse des cheveux */
  c.save(); c.beginPath(); const bas = l.fa ? -1.6 : 3.4 + nu;
  if (dos) c.rect(x - L, y - L, 2 * L, L + bas); else if (cote) { c.rect(x - L, y - L, 2 * L, L - 2.2); c.rect(s > 0 ? x - L : x + 2, y - L, L - 2, L + (l.fa ? -1.6 : 2 + nu * .8)); } else { c.rect(x - L, y - L, 2 * L, L - 2.6); if (!l.fa) { c.rect(x - L, y - L, L - r + 1, L + .6 + nu * .6); c.rect(x + r - 1, y - L, L, L + .6 + nu * .6); } }
  c.clip(); c.fillStyle = l.hc; c.beginPath(); c.ellipse(x, y - .5 - h / 2, R, R + h / 2, 0, 0, 7); c.fill(); if (dos && nu) { c.beginPath(); c.roundRect(x - R + 1, y, 2 * R - 2, 3.4 + nu, 3); c.fill(); }
  if (l.bo) { const n = Math.round(R * 2.1 / l.bo) + 3; for (let i = 0; i <= n; i++) { const a = Math.PI * (.92 + 1.16 * i / n); rond(x + Math.cos(a) * (R - .3), y - .5 - h / 2 + Math.sin(a) * (R + h / 2 - .3), l.bo * (i % 2 ? 1 : .8)); } if (dos && nu > 3) for (let i = -2; i <= 2; i++) rond(x + i * 2.7, y + 2.6 + nu - Math.abs(i) * .5, l.bo * .8); }
  /* mèches et boucles plus claires */
  if (l.me) { c.strokeStyle = l.me; c.fillStyle = l.me; c.lineWidth = .9; c.lineCap = "round"; if (l.bo) for (const [i, j] of dos ? [[-3, -4], [1.5, -5], [3.6, -1.5], [-1.2, -1], [-4, .6], [1.6, 1.4]] : [[-3, -5.4], [.6, -6.4], [3.4, -4.6]]) { c.beginPath(); c.arc(x + i, y + j - h * .5, l.bo * .55, Math.PI, 5.6); c.stroke(); } else for (const i of [-3, -.4, 2.4]) { c.beginPath(); c.moveTo(x + i - .8, y - 5.4 - h * .8); c.quadraticCurveTo(x + i + 1.2, y - 4.6 - h * .5, x + i + (dos ? .2 : 1.8), y + (dos ? -1 : -3)); c.stroke(); } }
  c.restore();
  if (!dos && l.bo) { c.fillStyle = l.hc; for (const i of cote ? [s * -1, s * 1.6, s * 4] : [-4, -1.4, 1.4, 4]) rond(x + i, y - 3.2, l.bo * .62); }
  if (!dos && l.mc) { const m = l.sg ? 1.8 : 0; if (m) { c.fillStyle = l.sk; c.fillRect(x + p.fx * 2 - 4.4, y - 4, 8.8, 3); } c.fillStyle = l.hc; c.beginPath(); c.moveTo(x - 5.2, y - 2.6 - m); if (m) for (const [i, j] of [[-3.6, 3.9], [-2.2, 3], [-1, 3.8], [.6, 2.9], [1.8, 4], [4.8, 4.4]]) c.lineTo(x + i, y - j); else c.quadraticCurveTo(x - 1, y - .6, x + 4.8, y - 3.4); c.lineTo(x + 3, y - 6); c.lineTo(x - 4.5, y - 5); c.fill(); }
  if (!dos && l.fh) { c.fillStyle = l.sk; c.beginPath(); c.ellipse(x + p.fx * 2, y - 2.6, 4.9, 2.9, 0, 0, 7); c.fill(); } /* front haut */
  if (!dos && l.fr) { c.fillStyle = l.hc; for (const i of cote ? [s * .6, s * 2.8, s * 4.8] : [-3.9, -1.4, 1.2, 3.8]) rond(x + i, y - 3.1, 1.35); }
  if (!dos && l.rd) { c.fillStyle = l.hc; for (const q of cote ? [-s] : [-1, 1]) { c.beginPath(); c.moveTo(x + q * .3, y - 6); c.quadraticCurveTo(x + q * 2.6, y - 3.4, x + q * 5.4, y + .4); c.lineTo(x + q * 7.2, y + .6); c.lineTo(x + q * 6.4, y - 5); c.fill(); } }
  if (l.locks && dos) tresses();
  if (l.bandeau) { c.strokeStyle = "#fff"; c.lineWidth = 1.5; c.beginPath(); if (dos) { c.moveTo(x - r, y - 1.6); c.quadraticCurveTo(x, y - .4, x + r, y - 1.6); } else { c.moveTo(x - r + .2, y - 2.2); c.quadraticCurveTo(x, y - 3.6, x + r - .2, y - 2.2); } c.stroke(); }
  locks(c, p, l, x, y);
  if (dos) return;
  /* visage */
  const fx = x + p.fx * 2.4, poil = melange(l.bc || l.hc, l.sk, l.ba === "s" ? .72 : .18);
  if (l.ba === "b" || l.ba === "s") { c.save(); c.beginPath(); c.arc(x, y, r - .05, 0, 7); c.clip(); c.fillStyle = poil; c.beginPath(); c.moveTo(x - r, y + .8); c.quadraticCurveTo(fx - 3, y + 2.6, fx - 1.8, y + 2.2); c.lineTo(fx + 1.8, y + 2.2); c.quadraticCurveTo(fx + 3, y + 2.6, x + r, y + .8); c.lineTo(x + r, y + 8); c.lineTo(x - r, y + 8); c.fill(); c.restore(); }
  if (l.ba === "f") { c.fillStyle = melange(l.hc, l.sk, .3); c.fillRect(fx - 2, y + 1.9, 4, .9); }
  if (l.ba === "c") { c.fillStyle = melange(l.hc, l.sk, .5); c.fillRect(fx - 1.7, y + 2, 3.4, .7); c.fillStyle = melange(l.hc, l.sk, .25); c.beginPath(); c.ellipse(fx, y + 5.4, 1.5, .9, 0, 0, 7); c.fill(); }
  if (l.ba === "m") { c.fillStyle = poil; c.beginPath(); c.roundRect(fx - 2.1, y + 1.9, 4.2, 1, .5); c.fill(); c.beginPath(); c.ellipse(fx, y + 5, 1.8, 1.5, 0, 0, 7); c.fill(); }
  if (p.px) return; c.fillStyle = "#9c4f40"; c.fillRect(fx - 1.2, y + 3.2, 2.4, .8);
  for (const q of cote ? [s * .6] : [-1, 1]) { c.fillStyle = "#17110e"; c.beginPath(); c.roundRect(fx + q * 2.1 - .75, y - .9, 1.5, 2, .6); c.fill(); c.fillStyle = l.bc || l.hc; c.fillRect(fx + q * 2.1 - 1.1 - (l.sg || 0) / 2, y - 2.1, 2.2 + (l.sg || 0), .6 + (l.sg || 0)); }
}
/* célébrations attribuées aux joueurs connus pour la leur */
const SIGNATURES = { "Mbappé": "croises", "Bellingham": "ouverts", "Vinícius Jr": "danse", "Williams Jr": "danse", "Yamal": "danse", "Aubameyang": "salto", "G. Jesus": "telephone" };
const signe = p => ({ ...p, cel: SIGNATURES[p.nom.replace("\u00a0", " ")] || null });
/* outils communs aux poses dessinées à la main */
function outils(c, p, k, l) {
  const peau = l.sk, gant = k === KITS.gardien || k === KITS.gardienAdv, pied = p.t ? "#1b1b1b" : "#e9f0ff", manche = k.k === "manches" ? k.b : k.a;
  const trait = (col, w, ...q) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = "round"; c.beginPath(); q.forEach((a, i) => i ? c.lineTo(...a) : c.moveTo(...a)); c.stroke(); };
  const torse = (y, h = 15) => { c.save(); c.beginPath(); c.roundRect(-7.2, y, 14.4, h, 4); c.clip(); c.translate(0, y); maillot(c, k, 14.4, 15); c.fillStyle = "rgba(0,0,0,.13)"; c.fillRect(3.6, 0, 4, h); c.restore(); }, short = (y, h = 6.5) => { c.fillStyle = k.sh; c.beginPath(); c.roundRect(-6.4, y, 12.8, h, 2); c.fill(); };
  const main = (x, y) => { c.fillStyle = gant ? "#1c2233" : peau; c.beginPath(); c.arc(x, y, 2, 0, 7); c.fill(); }, bras = (q, a, b, d) => { trait(gant ? manche : peau, 2.9, a, b, d); trait(manche, 4.2, a, [a[0] + (b[0] - a[0]) * .6, a[1] + (b[1] - a[1]) * .6]); main(...d); };
  const jambe = (q, h, g, f) => { trait(peau, 3.4, h, g); trait(k.so, 3.4, g, [f[0], f[1] - 1.8]); trait(pied, 3, f, [f[0] + q * .6, f[1] + .8]); };
  return { peau, gant, pied, manche, trait, torse, short, main, bras, jambe };
}
/* joueur qui célèbre : p.pose donne la célébration, avec le numéro de l'image pour celles qui bougent */
function celebre(c, p, k, l) {
  const { peau, pied, trait, torse, short, bras, jambe } = outils(c, p, k, l), o = p.pose.replace(/-?\d+$/, ""), i = +(p.pose.match(/-?\d+$/) || [0])[0], face = { ...p, fx: 0, fy: 1, ph: 0 }, debout = e => { for (const q of [-1, 1]) jambe(q, [q * 3, -12], [q * (3 + e * .5), -7], [q * (3 + e), -1]); short(-16); };
  c.save(); c.translate(p.x, p.y);
  /* gestes de première intention : i vaut dizaines = image, 1 = ballon à droite, 2 = joueur adverse (il attaque vers le bas) */
  if (["volee", "coup", "ciseau", "retourne"].includes(o)) {
    const f = Math.floor(i / 10), s = i % 10 & 1 ? 1 : -1, bas = i % 10 & 2, vers = { ...p, fx: 0, fy: bas ? 1 : -1, ph: 0 }, dosBut = { ...vers, fy: -vers.fy };
    const tt = (v, x, y) => { tete(c, v, l, x, y); if (v.fy > 0) { c.fillStyle = "#17110e"; for (const q of [-1, 1]) c.fillRect(x + q * 2.3 - .8, y - 1, 1.6, 2.4); } };
    if (o === "volee") { jambe(-s, [-s * 3, -12], [-s * 3.4, -7], [-s * 3.6, -1]); if (f) jambe(s, [s * 3, -12], [s * 7, -8.5], [s * 9.5, -4.5]); else jambe(s, [s * 3, -12], [s * 9.5, -11.5], [s * 15.5, -11]); c.translate(0, -14); c.rotate(-s * (f ? .1 : .26)); c.translate(0, 14); short(-16); torse(-29); bras(-s, [-s * 6.8, -25], [-s * 12, -28], [-s * 16.5, -31]); bras(s, [s * 6.8, -25], [s * 11.5, -21], [s * 15, -19]); tt(vers, 0, -35); }
    if (o === "coup") { const k = f ? 0 : bas ? 3.4 : -3.2; for (const q of [-1, 1]) jambe(q, [q * 3, -12], [q * 4.4, -7.4], f ? [q * 4, -1.4] : [q * 6.4, -4.2]); short(-16); for (const q of [-1, 1]) f ? bras(q, [q * 6.8, -25], [q * 10.6, -19.5], [q * 9.6, -13.5]) : bras(q, [q * 6.8, -25], [q * 12.6, -24.5], [q * 16, -18.5]); torse(-29); tt(vers, f ? 0 : s * 1.6, -35 + k); }
    if (o === "ciseau") { const b = s * (bas ? -1 : 1); c.translate(0, f === 2 ? -10 : -18); c.rotate(-s * [1.12, 1.35, 1.5][f]); c.translate(0, 18); if (f === 0) { jambe(-b, [-b * 3, -12], [-b * 5.4, -7.5], [-b * 3, -3.4]); jambe(b, [b * 3, -12], [b * 9.4, -12.4], [b * 15.6, -12]); } else if (f === 1) { jambe(-b, [-b * 3, -12], [-b * 7, -8.6], [-b * 9.4, -4]); jambe(b, [b * 3, -12], [b * 7.6, -8], [b * 9.6, -2.6]); } else for (const q of [-1, 1]) jambe(q, [q * 3, -12], [q * 4, -7], [q * 4.6, -1.6]); short(-16); torse(-29); for (const q of [-1, 1]) bras(q, [q * 6.8, -25], [q * 12, -27], [q * 15.6, -30]); tt(vers, 0, -35); }
    if (o === "retourne") { c.translate(0, f === 2 ? -10 : -18); c.rotate(-s * [2.45, 2.15, 1.52][f]); c.translate(0, 18); if (f === 0) { jambe(-s, [-s * 3, -12], [-s * 8.6, -9.4], [-s * 7.4, -3.4]); jambe(s, [s * 3, -12], [s * 3.6, -5], [s * 3, 2.6]); } else if (f === 1) { jambe(s, [s * 3, -12], [s * 7.6, -8.4], [s * 9.4, -3]); jambe(-s, [-s * 3, -12], [-s * 4.4, -6], [-s * 4.6, .4]); } else for (const q of [-1, 1]) jambe(q, [q * 3, -12], [q * 5.4, -7.6], [q * 4.4, -2]); short(-16); torse(-29); for (const q of [-1, 1]) bras(q, [q * 6.8, -25], [q * 12.4, -25.5], [q * 17, -27.5]); tt(dosBut, 0, -35); }
  }
  if (o === "glisse") { for (const q of [-1, 1]) { trait(pied, 3, [q * 7, -.8], [q * 8.4, -.4]); } short(-9.5, 6); for (const q of [-1, 1]) trait(peau, 4, [q * 4.4, -4.6], [q * 5, -1.4]); torse(-22.5, 14.5); for (const q of [-1, 1]) bras(q, [q * 6.8, -19], [q * 12, -20], [q * 16, -26.5]); tete(c, face, l, 0, -28.5); }
  if (o === "salto") { c.translate(0, -19); c.rotate(i * Math.PI / 4); c.translate(0, 19); for (const q of [-1, 1]) { trait(peau, 3.6, [q * 3.4, -14], [q * 5.6, -9.5]); trait(k.so, 3.4, [q * 5.6, -9.5], [q * 3.6, -5.5]); trait(pied, 3, [q * 3.6, -4.6], [q * 4, -4]); } short(-17); torse(-29); for (const q of [-1, 1]) bras(q, [q * 6.8, -25], [q * 9, -18], [q * 6, -11.5]); tete(c, face, l, 0, -35); }
  if (o === "avion") { const h = i >= 10 ? 1 : 0, j = i % 10, s = h ? 1 : -1, w = [0, 1, 0, -1][j]; for (const q of [-1, 1]) { const m = w * q; jambe(q, [q * 3, -12], [q * 3.2, -7 - Math.max(0, m) * 1.5], [q * 3.2, -1 - Math.max(0, m) * 4]); } short(-16); for (const q of [-1, 1]) bras(q, [q * 6.6, -25.5], [q * 12, -25.5 + q * s * 2.4], [q * 17.4, -25.5 + q * s * 4.6]); torse(-29); tete(c, face, l, s * .8, -35); }
  if (o === "plante") { debout(3.4); for (const q of [-1, 1]) bras(q, [q * 6.8, -25], [q * 11, -19.5], [q * 13.6, -12.5]); torse(-29); tete(c, face, l, 0, -35.6); }
  if (o === "ouverts") { debout(1.6); for (const q of [-1, 1]) bras(q, [q * 6.6, -25.8], [q * 12, -26.5], [q * 17.6, -29]); torse(-29); tete(c, face, l, 0, -35.4); }
  if (o === "croises") { debout(1.8); torse(-29); const f = melange(peau, "#3a1408", .2); trait(k.k === "manches" ? k.b : k.a, 4.2, [-7, -25], [-8.6, -21]); trait(k.k === "manches" ? k.b : k.a, 4.2, [7, -25], [8.6, -21]); trait(f, 3.2, [-8, -19.8], [5.4, -22.6]); trait(peau, 3.2, [8, -19.8], [-5.4, -22.4]); tete(c, face, l, 0, -35); }
  if (o === "telephone") { debout(.8); torse(-29); bras(-1, [-6.8, -25], [-10.8, -19], [-6.4, -15.4]); tete(c, face, l, 1, -35); bras(1, [6.8, -25], [13, -26.5], [8.8, -33]); trait("#14203f", 2, [8.6, -36.4], [7.4, -30.6]); }
  if (o === "danse") { const s = i ? 1 : -1; jambe(-1, [-3 + s, -12], [-4.4 + s, -7 - (i ? 1.4 : 0)], [-4.6, i ? -3.4 : -1]); jambe(1, [3 + s, -12], [4.4 + s, -7 - (i ? 0 : 1.4)], [4.6, i ? -1 : -3.4]); c.translate(s * 1.5, 0); short(-16); torse(-29); c.translate(-s * .6, 0); bras(s, [s * 6.8, -25], [s * 11.4, -28], [s * 9.4, -35]); bras(-s, [-s * 6.8, -25], [-s * 11, -20.5], [-s * 7, -16.5]); tete(c, face, l, -s * .8, -35); }
  if (o === "chut") { debout(1.2); torse(-29); bras(-1, [-6.8, -25], [-11, -19.6], [-6.6, -15.6]); tete(c, face, l, 0, -35); bras(1, [6.8, -25], [11.6, -23.4], [3.4, -29.8]); trait(melange(peau, "#3a1408", .12), 1.7, [2, -30.6], [.8, -33.6]); }
  if (o === "salut") { debout(.4); torse(-29); bras(-1, [-6.8, -25], [-8.2, -19], [-7.8, -12.6]); tete(c, face, l, 0, -35.4); bras(1, [6.8, -25], [13.4, -28.6], [6.6, -37]); }
  if (o === "coeur") { debout(1.4); torse(-29); tete(c, face, l, 0, -34.6); for (const q of [-1, 1]) bras(q, [q * 6.8, -25.6], [q * 12, -34], [q * 3, -42.4]); const y = i ? -51.5 : -50; c.fillStyle = "#ff3f62"; for (const [a, b, w] of [[-3.4, 0, 2.6], [.8, 0, 2.6], [-4.2, 1.2, 8.4], [-3.4, 3, 6.8], [-1.8, 4.6, 3.6]]) c.fillRect(a, y + b, w, 1.9); }
  if (o === "archer") { jambe(-1, [-3, -12], [-6.4, -7.4], [-8, -1]); jambe(1, [3, -12], [5.4, -6.8], [7.4, -1]); short(-16); torse(-29); const or = "#ffd23d"; trait(or, 1.5, [-15.6, -35.5], [-19.4, -31], [-20.4, -26.4], [-19.4, -21.8], [-15.6, -17.3]); if (i) trait("#ffffff", .9, [-15.6, -35.5], [-15.6, -17.3]); else trait("#ffffff", .9, [-15.6, -35.5], [3.4, -27], [-15.6, -17.3]); bras(-1, [-6.8, -25.4], [-12, -26], [-17.8, -26.4]); tete(c, { ...face, fx: -.45 }, l, -.6, -35.2); if (i) bras(1, [6.8, -25.4], [12.4, -28.6], [17, -32.4]); else { bras(1, [6.8, -25.4], [13, -27.6], [4.6, -27.2]); trait(or, 1.3, [4, -27], [-22, -26.4]); } }
  if (o === "pompes") { c.translate(0, i ? -6.4 : -10.4); c.rotate(1.42); c.translate(0, 18); for (const q of [-1, 1]) jambe(q, [q * 2, -12], [q * 2.2, -6], [q * 2.4, -.4]); short(-16); torse(-29); for (const q of [-.4, 1]) bras(1, [6 * q, -25], [i ? 9 : 10, i ? -20.5 : -25], [i ? 8.6 : 13.4, -25]); tete(c, { ...face, fx: .9, fy: .2 }, l, 1.4, -35); }
  /* remise du trophée : porte (à hauteur de poitrine), souleve (à bout de bras) */
  if (o === "porte") { debout(1); torse(-29); tete(c, face, l, 0, -35); for (const q of [-1, 1]) bras(q, [q * 6.8, -25], [q * 11, -20.5], [q * 6, -18.6]); }
  if (o === "souleve") { debout(1.8); torse(-29); for (const q of [-1, 1]) bras(q, [q * 6.8, -25.8], [q * 9.6, -34], [q * 5.6, -44]); tete(c, face, l, 0, -35); }
  if (o === "berceau") { const s = i ? 1 : -1; debout(1); torse(-29); c.translate(s * 2, 0); for (const q of [-1, 1]) trait(k.k === "manches" ? k.b : k.a, 4.2, [q * 6.6 - s * 1.6, -25], [q * 8.6, -20.5 + q * s]); trait(melange(peau, "#3a1408", .2), 3.3, [-8.4, -19 - s], [6, -17.4 + s]); trait(peau, 3.3, [8.4, -19 + s], [-6, -16.4 - s]); c.translate(-s * 2, 0); tete(c, face, l, s * .8, -34.4); }
  c.restore();
}
/* joueur battu : tete (debout, tête baissée), mains (visage dans les mains), genoux, assis (tête sur les genoux), quatre (à quatre pattes, de profil) */
function triste(c, p, k, l) {
  const { peau, gant, pied, manche, trait, torse, short, main, bras } = outils(c, p, k, l), baisse = { ...p, fx: 0, fy: -1, ph: 0 };
  /* tête penchée en avant : on voit surtout les cheveux, et un peu de visage dessous */
  const penche = (x, y) => { c.fillStyle = peau; c.beginPath(); c.ellipse(x, y + 3.4, 5, 4.4, 0, 0, 7); c.fill(); c.save(); c.beginPath(); c.rect(x - 20, y - 24, 40, 27); c.clip(); tete(c, baisse, { ...l, nu: 0, locks: 0 }, x, y); c.restore(); };
  c.save(); c.translate(p.x, p.y); const o = p.peine;
  if (o === "tete" || o === "mains") {
    for (const q of [-1, 1]) { trait(peau, 3.4, [q * 3, -12], [q * 3, -7]); trait(k.so, 3.4, [q * 3, -7], [q * 3, -2.5]); trait(pied, 3, [q * 3, -1], [q * 3.3, .2]); } short(-16);
    if (o === "tete") { torse(-28.5, 14.5); for (const q of [-1, 1]) bras(q, [q * 6.8, -24.5], [q * 7.6, -18.5], [q * 5.4, -12.5]); penche(0, -31); }
    else { torse(-28.5, 14.5); tete(c, { ...p, fx: 0, fy: 1, ph: 0 }, l, 0, -33.5); const o2 = gant ? "#1c2233" : melange(peau, "#3a1408", .3), doigt = gant ? "#3a4258" : melange(peau, "#3a1408", .12); c.fillStyle = peau; c.fillRect(-4, -32, 8, 4); for (const q of [-1, 1]) { trait(manche, 4.2, [q * 6.8, -24.5], [q * 9.2, -21.5]); trait(gant ? manche : o2, 3, [q * 9, -22.5], [q * 4.2, -30.5]); c.fillStyle = o2; c.beginPath(); c.roundRect(q > 0 ? .5 : -6, -37.4, 5.5, 7.6, 1.6); c.fill(); c.fillStyle = doigt; c.fillRect(q * 2.2 - .5, -37, 1.1, 4.6); c.fillRect(q * 4.5 - .5, -36.6, 1.1, 4.2); } }
  }
  if (o === "genoux") { for (const q of [-1, 1]) trait(pied, 3, [q * 6.4, -.6], [q * 7.6, -.2]); short(-9.5, 6); for (const q of [-1, 1]) { trait(peau, 4, [q * 3.7, -4.6], [q * 3.9, -1.4]); } torse(-22.5, 14.5); for (const q of [-1, 1]) bras(q, [q * 6.8, -18.5], [q * 8.6, -11.5], [q * 4.6, -6]); penche(0, -25); }
  if (o === "assis") { short(-7, 6); torse(-19.5, 14); for (const q of [-1, 1]) { trait(peau, 3.8, [q * 5, -4], [q * 5.2, -9.6]); trait(k.so, 3.6, [q * 5.2, -8], [q * 4.4, -2.4]); trait(pied, 3, [q * 4.4, -.6], [q * 5.2, .2]); } for (const q of [-1, 1]) bras(q, [q * 6.8, -15.5], [q * 7.6, -11.5], [q * 1.6, -9.8]); penche(0, -18.5); }
  if (o === "quatre") {
    c.scale(p.sx < 0 ? -1 : 1, 1); trait(k.so, 3.4, [-8, -1.6], [-14, -1.4]); trait(pied, 3, [-15.4, -1.8], [-16, -.4]); trait(peau, 3.8, [-8, -8], [-7.6, -2]); c.fillStyle = k.sh; c.beginPath(); c.roundRect(-12, -15.4, 9, 9, 3); c.fill();
    c.save(); c.translate(-1, -11.6); c.rotate(.12); c.beginPath(); c.roundRect(-6.6, -4.6, 15, 9.2, 3.6); c.clip(); c.save(); c.translate(.9, -7.5); maillot(c, k, 15, 15); c.restore(); c.fillStyle = "rgba(0,0,0,.14)"; c.fillRect(-7, 1.6, 16, 4); c.restore();
    bras(1, [6, -9.6], [6.4, -5.4], [7, -.8]); c.save(); c.translate(12.6, -9.4); c.rotate(.95); tete(c, { ...p, fx: 1, fy: 0, ph: 0 }, { ...l, locks: 0 }, 0, 0); c.restore();
  }
  c.restore();
}
function joueur(c, p, k, look) {
  if (p.peine) return triste(c, p, k, look); if (p.pose) return celebre(c, p, k, look);
  const sp = hyp(p.vx, p.vy), amp = Math.min(1, sp / 70), s = Math.sin(p.ph) * amp, sol = p.slide > 0 || p.dive > 0, joie = p.joy && sp < 16, leve = p.joy; /* bras levés, à l'arrêt comme en courant */
  c.save(); c.translate(p.x, p.y);
  if (sol) { const a = p.dive > 0 ? p.sx * 1.35 : (p.sx || .01) > 0 ? -1.05 : 1.05; c.translate(p.dive > 0 ? p.sx * 5 : 0, -5); c.rotate(a); c.translate(0, 8); }
  if (joie && !p.px) c.translate(0, -Math.abs(Math.sin(performance.now() / 110 + p.i)) * 7);
  c.translate(0, -Math.abs(Math.cos(p.ph)) * amp * 1.4);
  c.lineCap = "round"; const peau = look.sk;
  for (const q of [-1, 1]) { /* jambes */
    const w = s * q, fx = q * 3 + p.fx * w * 5.5, fy = -1 + p.fy * w * 3.5 - Math.max(0, w) * 1.6;
    c.strokeStyle = peau; c.lineWidth = 3.4; c.beginPath(); c.moveTo(q * 3, -12); c.lineTo(q * 3 + (fx - q * 3) * .5, -7.5); c.stroke();
    c.strokeStyle = k.so; c.beginPath(); c.moveTo(q * 3 + (fx - q * 3) * .5, -7); c.lineTo(fx, fy - 1.5); c.stroke();
    c.strokeStyle = p.t ? "#1b1b1b" : "#e9f0ff"; c.lineWidth = 3; c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx + p.fx * 2.2, fy + p.fy * 1.2); c.stroke();
  }
  c.fillStyle = k.sh; c.beginPath(); c.roundRect(-6.2, -16, 12.4, 6.5, 2); c.fill();
  const bras = () => { for (const q of [-1, 1]) { const w = -s * q, up = leve || p.dive > 0, ex = q * (up ? 9 : 9.4) + p.fx * w * (leve ? 1.4 : 3), ey = up ? -36 + (leve && !joie ? w * 2.2 : 0) : -16 + w * 3.4 * (p.fy || .5); c.strokeStyle = peau; c.lineWidth = 2.9; c.beginPath(); c.moveTo(q * 6.6, -25.5); c.lineTo(ex, ey); c.stroke(); const f = q * (p.fy > 0 ? 1 : -1), pt = i => [q * 6.4 + (ex - q * 6.4) * i, -25.8 + (ey + 25.8) * i], tr = (a, b, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = "butt"; c.beginPath(); c.moveTo(...pt(a)); c.lineTo(...pt(b)); c.stroke(); c.lineCap = "round"; };
      if (look.ta && (look.ta === 2 || look.ta === f)) { tr(.6, .72, 2.9, "rgba(25,30,45,.55)"); tr(.8, .94, 2.9, "rgba(25,30,45,.5)"); }
      const long = k === KITS.gardien || k === KITS.gardienAdv, m = long ? .82 : .44; c.strokeStyle = k.k === "manches" ? k.b : k.a; c.lineWidth = 4.2; c.beginPath(); c.moveTo(...pt(0)); c.lineTo(...pt(m)); c.stroke(); if (long) { c.fillStyle = "#1c2233"; c.beginPath(); c.arc(...pt(1), 2.1, 0, 7); c.fill(); } else if (!p.t || k.re) tr(m + .06, m + .15, 4.2, k.re || k.col); if (look.cap && f === 1) tr(.12, .4, 4.5, "#ffd23d"); } };
  if (p.fy > 0) bras();
  c.save(); c.beginPath(); c.roundRect(-7.2, -29, 14.4, 15, 4); c.clip(); c.translate(0, -29); maillot(c, k, 14.4, 15); c.fillStyle = "rgba(0,0,0,.13)"; c.fillRect(3.6, 0, 4, 15); c.restore();
  if (p.fy <= 0) bras();
  c.fillStyle = k.col; c.fillRect(-3, -29.6, 6, 1.8);
  if (!p.px && p.fy < .35) { c.fillStyle = k.num; c.font = `800 10px ${FT}`; c.textAlign = "center"; if (!["uni", "manches", "eclats", "fines"].includes(k.k) && !(k.k === "raies" && k.fam === "bleu")) { c.strokeStyle = k.a; c.lineWidth = 2.4; c.strokeText(p.n, 0, -17.6); } c.fillText(p.n, 0, -17.6); }
  tete(c, p, look, p.fx * 1.4, -35);
  c.restore();
}

/* ---------- Stade ---------- */
let M = null, ctx = $("cv").getContext("2d"), V = {}, info, looks, kits, cam = { x: CX, y: H / 2 }, exc = 0, conf = [], trace = [], joy = null, pauseOn = false, vise = null, viseT = 0;
const MT = 210, MB = 260;
/* place des drapeaux dans les tribunes ; pixel.js les dessine. Tout le stade porte ceux du club qui reçoit, sauf le coin de vos supporters en déplacement */
let drap = [];
function poseDrapeaux(parc) {
  drap = []; const X = V.mx, pose = (x, y) => drap.push({ x, y, nous: info.dom || parc(x, y), k: drap.length % 3, ph: rnd(6), v: rnd(.85, 1.2) });
  /* derrière le but, au premier rang seulement : le nom du club formé par le public reste lisible au-dessus */
  for (let i = 0; i < 6; i++) pose(-40 + i * 97, -63);
  for (let x = -X + 20; x < W + X - 30; x += 96) if (x < -60 || x > W + 14) pose(x, -150);
  for (let y = -10, i = 0; y < H + 30; y += 82, i++) { pose(-98, y + 12); pose(W + 56, y + 40); for (let q = 150; q < X - 30; q += 88) { pose(-q - 10, y + (i % 2) * 34); pose(W + q - 34, y + 30 - (i % 2) * 30); } }
  for (let i = 0; i < 6; i++) pose(-40 + i * 92, H + 122 + (i % 2) * 14); for (let x = -X + 20; x < W + X - 30; x += 110) pose(x, H + 206);
  drap.sort((a, b) => a.y - b.y);
}
function taille() {
  const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, 3), s = Math.max(Math.min(w / 345, h / 560), w / 1500, .7), cv = $("cv");
  cv.width = w * d; cv.height = h * d; const mx = Math.ceil(Math.max(112, (w / s - W) / 2 + 12)); const neuf = V.mx !== mx, zoom = !!(M && M.tab), P0 = Math.max(1, Math.round(1.7 * d)), z = zoom ? Math.round(P0 * 1.7) / P0 : 1; /* tirs au but : vue rapprochée, en pixels plus gros */
  V = { w, h, d, s: s * z, s0: s, zoom, vw: w / s / z, vh: h / s / z, mx }; if (M) Px.taille(neuf);
}
const fin = matchMedia("(hover:hover) and (pointer:fine)").matches;

/* ---------- Déroulement ---------- */
let comT = 0, spec = false, geste = null; /* geste : annonce d'une reprise, affichée au moment de la frappe */ const nomC = t => t ? info.adv : E.club;
const dit = t => { $("com").textContent = t.replace(/ de (?=[AEIOUYÁÉÍÓÚÀÂÊÎÔÛ])/g, " d'"); $("com").style.opacity = 1; comT = 2.4; };
function evt(e, p, x) {
  if (e === "passe") Son.effet("passe", .55); if (e === "pret") { Son.effet("pret", .9); dit("Tir spécial prêt"); }
  if (e === "pretA") { Son.effet("perte", .9); dit("Tir spécial adverse prêt : récupérez le ballon"); }
  if (e === "special") { spec = true; Son.effet("special"); Son.baisse(true); const c = $("cut"), a = !!p.t, T = !a ? {} : info.adv === "Nini FC" ? Object.fromEntries(Object.keys(BLEUS).map(h => [h, h])) : Theme.de(info.adv);
    for (const h of ["#0b1f4d", "#2350d8", "#173474"]) a ? c.style.setProperty("--b" + h.slice(1), T[h]) : c.style.removeProperty("--b" + h.slice(1)); /* couleurs de l'équipe qui tire */
    c.className = `${a ? "adv " : ""}t-${TIRS[p.special] ? p.special : "fusee"}`; c.innerHTML = `<canvas id="affiche" aria-hidden="true"></canvas>${vignette(p.n, kits[p.t], true, a ? info.adv : E.club)}<div><span>${p.nom}</span><b>${TIRS[p.special] || TIRS.fusee}</b></div>`; c.hidden = false; Affiche.ouvre(TIRS[p.special] ? p.special : "fusee"); }
  if (e === "frappe" && spec) { spec = false; $("cut").hidden = true; Son.baisse(false); Son.effet("supertir"); exc = 1; dit(`${TIRS[p.special] || TIRS.fusee} de ${p.nom}`); Fx.depart(TIRS[p.special] ? p.special : "fusee", M.B.x, M.B.y); }
  else if (e === "frappe") { Son.effet("tir"); exc = Math.max(exc, .25); dit(geste || `Frappe de ${p.nom}`); geste = null; }
  if (["but", "arret", "poteau", "dehors"].includes(e)) { Fx.impact(e); garde(); }
  if (e === "reprise") { geste = `${{ volee: "Volée", coup: "Tête", ciseau: "Ciseau", retourne: "Retourné" }[x] || "Reprise"} de ${p.nom}`; if (x === "ciseau" || x === "retourne") exc = Math.max(exc, .6); } if (e === "degagement") dit(`Dégagement de ${p.nom}`); if (e === "sortie") { Son.effet("tacle"); dit(`Sortie de ${p.nom}`); } if (e === "tacle") Son.effet("tacle", .8); if (e === "debout") Son.effet("tacle", .45);
  if (e === "intercept") { Son.effet(p.t ? "perte" : "recup", .9); dit(p.t ? `Passe interceptée par ${p.nom}` : `Interception de ${p.nom}`); }
  if (e === "recup") Son.effet(p.t ? "perte" : "recup", .8); if (e === "recup") dit(p.t ? `${p.nom} vous prend le ballon` : `Ballon récupéré par ${p.nom}`);
  if (e === "arret") { Son.effet("arret"); dit(`Arrêt de ${p.p.nom}`); exc = Math.max(exc, .4); }
  if (e === "poteau") { Son.effet("poteau"); dit("Sur le poteau"); exc = .5; } if (e === "contre") Son.effet("arret", .6); if (e === "contre") dit(`Contré par ${p.nom}`); if (e === "dehors") { Son.effet("rate"); dit("À côté"); }
  if (e === "corner") { Son.effet("sifflet", .6); dit(`Corner pour ${nomC(p.t)}`); } if (e === "touche") { Son.effet("sifflet", .5); dit(`Touche pour ${nomC(p.t)}`); } if (e === "six") dit(`Sortie de but pour ${nomC(p.t)}`);
  if (e === "sifflet") Son.effet("sifflet", .8);
  if (e === "but") {
    const g = $("goal"), n = p.t === 0; g.className = n ? "" : "adv"; g.textContent = ""; const b = document.createElement("b"), s = document.createElement("span"); b.textContent = n ? "But !" : `But de ${info.adv}`; s.textContent = `${p.nom}${p.own ? " (csc)" : ""}, ${p.m === 1 ? "1re" : p.m + "e"} minute${p.pd ? `, passe de ${p.pd}` : ""}`; g.append(b, s); g.hidden = false; hud();
    Son.jingle(n ? "but" : "encaisse"); if (n) { exc = 1; try { navigator.vibrate && navigator.vibrate([60, 40, 120]); } catch {} if (!calme) for (let i = 0; i < 130; i++) conf.push({ x: CX + rnd(-190, 190), y: M.B.y + (rnd(-60, 30)), vx: rnd(-70, 70), vy: rnd(-150, 10), t: rnd(1.6, 3.4), r: rnd(-6, 6), c: ["#fff", bleu("#2350d8"), bleu("#8fb0ff"), "#ffd23d"][i % 4] }); } else exc = .3;
  }
  if (e === "additionnel") dit("Temps additionnel : dernière action");
  if (e === "mi-temps") { Son.effet("sifflet", .9, 2); mitemps(); } if (e === "egalite") { Son.effet("sifflet", .9, 3); egalite(p.apres); }
  if (e === "seance") { taille(); cam = { x: CX, y: 48 }; trace = []; $("match").classList.add("tab"); }
  if (e === "tour") { serie(); Son.effet("sifflet", .5); dit(p.t ? `${p.p.nom} tire : choisissez un côté` : `${p.p.nom} s'avance`); comT = 9; }
  if (e === "vise") { dit("Visez, puis maintenez Tir"); comT = 99; }
  if (e === "resultat") { serie(); Son.effet({ but: p.t ? "perte" : "supertir", arret: "arret", poteau: "poteau", dehors: "rate" }[p.r]); exc = (p.r === "but") !== !!p.t ? 1 : .3; dit({ but: `But de ${p.p.nom}`, arret: `Arrêt de ${p.g.nom}`, poteau: "Sur le poteau", dehors: "À côté" }[p.r]); if (p.r === "dehors" && M.tab.pw > .93) dit("Au-dessus"); }
  if (e === "fin") { Son.musique(null); Son.effet("sifflet", .9, 3); $("com").style.opacity = 0; if (p.t >= 0) fete(p.t); } if (e === "termine") termine();
}
/* les vainqueurs célèbrent quelques secondes avant l'écran de fin */
function fete(t) {
  const g = $("goal"), b = document.createElement("b"); g.className = t ? "adv fete" : "fete"; b.textContent = t ? `Victoire de ${info.adv}`.replace(/ de (?=[AEIOUY])/, " d'") : "Victoire !"; g.replaceChildren(b); g.hidden = false; setTimeout(() => M && Son.effet(t ? "defaite" : "victoire"), 500);
  exc = t ? .4 : 1; if (!t && !calme) for (let i = 0; i < 170; i++) conf.push({ x: M.foyer.x + rnd(-170, 170), y: M.foyer.y - rnd(60, 260), vx: rnd(-50, 50), vy: rnd(-60, 40), t: rnd(1.8, 3.4), r: rnd(-6, 6), c: ["#fff", bleu("#2350d8"), bleu("#8fb0ff"), "#ffd23d"][i % 4] });
}
/* série des tirs au but : carré plein marqué, croix manqué, point à venir */
function serie() {
  const n = Math.max(5, M.tab.l[0].length, M.tab.l[1].length), d = n > 8 ? n - 8 : 0; $("tab").innerHTML = [0, 1].map(t => { const l = M.tab.l[t], m = l.filter(r => r).length; return `<div class="${M.state === "tab" && M.tab.t === t && M.tab.ph !== "apres" ? "on" : ""}" role="img" aria-label="${nomC(t)} : ${m} sur ${l.length} aux tirs au but"><span>${CLUBS[nomC(t)].s}</span>${Array.from({ length: n - d }, (_, i) => `<u class="${l[i + d] === undefined ? "" : l[i + d] ? "o" : "x"}"></u>`).join("")}<b>${m}</b></div>`; }).join("");
}
function hud() { $("hS").textContent = `${M.score[0]} - ${M.score[1]}`; $("hT").textContent = M.tab ? "TAB" : M.minute() + "'"; }
let ryt = .75, loopOn = false, avant = 0, acc = 0;
function boucle(n) {
  if (!M) { loopOn = false; return; } requestAnimationFrame(boucle); let dt = Math.min(.05, (n - avant) / 1000 || 0); avant = n;
  if (!pauseOn) {
    lire(); acc += dt * (M.state === "fete" ? 1 : ryt) * (M.state === "goal" && M.tm > JOIE - .6 && !calme ? .4 : 1); while (acc >= 1 / 60) { M.step(1 / 60); acc -= 1 / 60; }
    if (M.state !== "goal" && M.state !== "fete") $("goal").hidden = true; $("bT").parentNode.style.visibility = M.state === "fete" || M.tab && M.tab.ph !== "vise" ? "hidden" : ""; if (M.state === "goal" && M.tm < JOIE - .65) $("goal").classList.add("haut"); $("bT").parentNode.style.opacity = M.state === "goal" ? 0 : 1; if (!M.cine) $("cut").hidden = true;
    const B = M.B; exc = Math.max(0, exc - dt * (M.state === "goal" || M.state === "fete" ? .12 : .8));
    comT -= dt; if (comT < 0) $("com").style.opacity = 0; if ((viseT -= dt) < 0) { viseT = .09; vise = M.owns() ? M.target() : M.state === "play" && M.B.last && M.B.last.t && M.B.o?.role !== "G" ? M.suivant() : null; hud(); $("jg").innerHTML = Array.from({ length: 10 }, (_, i) => `<u class="${i < Math.floor(M.jauge / 10) ? "o" : ""}"></u>`).join(""); $("jg").className = M.jauge >= 100 ? "plein" : ""; $("ja").firstChild.style.width = Math.floor(M.jaugeA / 5) * 5 + "%"; $("ja").className = M.jaugeA >= 100 ? "plein" : ""; { const ok = M.peutSpecial(), b = $("bS"), n = ok ? TIRS[M.B.o.special] || TIRS.fusee : ""; b.hidden = !ok; if (ok && b.textContent !== n) { b.textContent = n; b.setAttribute("aria-label", `Tir spécial : ${n}`); b.classList.toggle("long", n.length > 8); b.classList.toggle("tres", n.length > 12); } } }
    const at = M.tab || M.owns() || M.peutReprendre(), a = !M.tab && M.doitDegager() ? "Dégager" : at ? "Tir" : "Tacle", b = M.owns() || at ? "Passe" : "Changer"; if ($("bT").textContent !== a) { $("bT").textContent = a; $("bT").classList.toggle("long", a.length > 6); } $("bT").classList.toggle("pret", !at && B.o && B.o.role !== "G" && M.proche(M.ctrl) && !(M.abri > 0)); if ($("bP").textContent !== b) $("bP").textContent = b;
  }
  dessinePx(pauseOn ? 0 : dt);
}
function alea(g) { let s = [...g].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7); return () => (s = s * 1664525 + 1013904223 >>> 0) / 4294967296; }
function equipeAdv(nom, form) { /* leur meilleur onze, avec leurs vraies notes ; le niveau choisi les décale un peu */
  const d = { facile: -5, normal: 0, expert: 5 }[E.niv], l = meilleurs(nom, form), v = x => Math.min(95, x + d); looks[1] = l.map(p => visages(nom)[p.n]);
  return l.map(signe).map(p => ({ ...p, vit: v(p.vit), tir: v(p.tir), pas: v(p.pas), def: v(p.def) }));
}
/* maillots de gardien : le premier de la liste qui ne ressemble à aucun des deux maillots, jaune et orange le plus souvent */
const GANTS = { jaune: { a: "#ffd91f", b: "#e8c000", col: "#0b1f4d", num: "#0b1f4d" }, orange: { a: "#ff7a1a", b: "#d95f06", col: "#222", num: "#fff" }, turquoise: { a: "#35c6cc", b: "#22a3aa", col: "#0b1f4d", num: "#0b1f4d" }, noir: { a: "#26242e", b: "#17161c", col: "#222", num: "#fff" }, gris: { a: "#a3a9b8", b: "#868da0", col: "#222", num: "#17161c" }, fuchsia: { a: "#f0439a", b: "#c92a7b", col: "#222", num: "#fff" } };
const ecart = (a, z) => hyp(...[1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16) - parseInt(z.slice(i, i + 2), 16)));
function gants(tenues) {
  const libre = (l, pris) => l.find(n => n !== pris && tenues.every(k => ecart(GANTS[n].a, k.a) > 95 && ecart(GANTS[n].a, k.b) > 95)) || "fuchsia", moi = libre(["jaune", "turquoise", "gris"]), lui = libre(["orange", "noir", "gris"], moi);
  Object.assign(KITS.gardien, GANTS[moi], { sh: GANTS[moi].a, so: GANTS[moi].a }); Object.assign(KITS.gardienAdv, GANTS[lui], { sh: "#222", so: GANTS[lui].a });
}
/* deux maillots du même groupe se confondent sur la pelouse */
const GROUPES = [["bleu", "violet", "noir", "marine", "cacao"], ["rouge", "rose"], ["clair", "menthe", "ciel"]];
const proches = (a, z) => a === z || GROUPES.some(g => g.includes(a) && g.includes(z));
const kitAuto = nom => proches(KITS.domicile.fam, CLUBS[nom].fam) ? "exterieur" : "domicile", kitDe = nom => KITS[E.kit === "auto" ? kitAuto(nom) : E.kit];
/* l'adversaire garde son maillot de domicile, sauf s'il se confond avec le vôtre */
function choixKits(nom) { const k = kitDe(nom), t = tenues(nom); return [k, Object.values(t).find(a => !proches(a.fam, k.fam)) || t.domicile]; }
function lance(nom, dom, jour, coupe) {
  info = { adv: nom, dom, jour, coupe }; $("match").classList.remove("tab"); $("tab").innerHTML = ""; kits = choixKits(nom); gants(kits); looks = [E.xi.map(n => LOOK[n]), []]; Son.go(); Son.musique("TERRAIN", true);
  const forms = Object.keys(FORMATIONS), fa = forms[Math.floor(alea(nom + "f")() * forms.length)];
  M = new Match({ sacs: E.sacs, nini: E.xi.map(n => ({ ...J(n), special: SPECIAL[n] })).map(signe), adv: equipeAdv(nom, fa), formation: E.form, formationAdv: fa, niveau: E.niv, mi: E.mi * E.ry, elan: [ELAN[E.club], ELAN[nom]], prolonge: !jour, forme: coupe && enCoupe() ? reglageCoupe(E.cpN[E.niv], E.niv, enCoupe()[2]) : Math.min((E.adv5[E.niv] || [-1])[0], NIVEAUX[E.niv].x), on: evt });
  ryt = E.ry; $("hA").textContent = CLUBS[nom].s; $("hN").textContent = CLUBS[E.club].s; $("cv").setAttribute("aria-label", `Terrain vu de haut, ${E.club} attaque vers le haut`); $("c0").style.background = E.club === "Nini FC" && kits[0].k === "raies" ? kits[0].b : kits[0].a; $("c1").style.background = kits[1].a; conf = []; trace = []; Fx.vide(); exc = 0; cam = { x: CX, y: H / 2 }; $("ov").hidden = true; $("goal").hidden = true; $("cut").hidden = true; spec = false; pauseOn = false; hud();
  va("match"); V.mx = 0; taille(); dit(dom ? stade(E.club) : `En déplacement chez ${nom}`); if (!loopOn) { loopOn = true; avant = performance.now(); requestAnimationFrame(boucle); }
  if (!E.vu) aide(true);
}
const ov = h => { const o = $("ov"); o.innerHTML = `<div class="bx">${h}</div>`; o.hidden = false; o.scrollTop = 0; pauseOn = true; Son.baisse(true); const b = o.querySelector("button"); b && b.focus({ preventScroll: true }); };
const reprend = () => { Son.baisse(false); $("ov").hidden = true; pauseOn = false; M.in = { x: 0, y: 0 }; M.charge = 0; };
const clic = (i, f) => $(i).onclick = f;
function aide(deb) {
  ov(`<h2 class="gt pt">Comment jouer</h2><div class="hl">
  <div><b>${fin ? "Flèches" : "Pouce gauche"}</b><span>Déplacer le joueur au cercle jaune. Il change tout seul selon le ballon.</span></div>
  <div><b>Tir</b><span>Maintenir pour la puissance, viser avec la direction, relâcher. Dans le rouge, le ballon passe au-dessus.</span></div>
  <div><b>Passe</b><span>Le ballon part vers le partenaire entouré en pointillés.</span></div>
  <div><b>Tacle</b><span>Un appui, un tacle. Bouton jaune : tacle debout, peu risqué. Bouton bleu : tacle glissé, qui va loin mais laisse votre joueur au sol s'il rate. Par derrière, ça marche moins bien.</span></div>
  <div><b>Changer</b><span>Prend le joueur le plus proche du ballon, entouré en pointillés. Un second appui passe au suivant. Sur une passe adverse, le changement est automatique.</span></div>
  <div><b>Tir spécial</b><span>La jauge sous le score se remplit avec les passes, les ballons repris, les tirs cadrés et les buts. Pleine, un bouton apparaît dans le camp adverse, au nom du tir du joueur : Fire Shot, Raiju Shot, Drive Shot ou Boomerang Shot.</span></div>
  <div><b>Alerte</b><span>La ligne rouge est la jauge adverse. Pleine, reprenez vite le ballon avant qu'il tire. Il doit être dans votre camp pour le lancer. Chaque gardien arrête un tir spécial sur quatre.</span></div>
  <div><b>Dégager</b><span>Dans votre camp ou avec le gardien, Tir devient Dégager. Plus l'appui est long, plus le ballon part loin : le cercle montre où il tombe.</span></div>
  <div><b>Reprise</b><span>Appuyer sur Tir pendant la passe pour frapper sans contrôle. Ballon en l'air : tête, ciseau ou retourné selon votre position. Ça marche aussi sur un ballon repoussé par le gardien.</span></div></div><button class="cta" id="oA" type="button">${deb ? "Coup d'envoi" : "Retour au match"}</button>`); clic("oA", () => { E.vu = true; garde(); reprend(); });
}
function pause() {
  if (!M || pauseOn || M.state === "end" || M.state === "fete") return;
  ov(`<h2 class="gt">Pause</h2><button class="cta" id="oA" type="button">Reprendre</button><button class="alt" id="oB" type="button">Commandes</button><button class="alt" id="oC" type="button"></button><button class="alt" id="oE" type="button"></button><button class="alt" id="oD" type="button">Quitter le match</button><p class="mute">${info.jour ? "Un match de championnat quitté n'est pas enregistré, il reste à jouer." : info.coupe ? "Un match de coupe quitté n'est pas enregistré, il reste à jouer." : ""}</p>`);
  clic("oA", reprend); clic("oB", () => aide(false)); const t = () => { $("oC").textContent = `Musique : ${E.mus ? "activée" : "coupée"}`; $("oE").textContent = `Bruitages : ${E.bru ? "activés" : "coupés"}`; }; t(); clic("oC", () => { E.mus = !E.mus; reglage(); t(); }); clic("oE", () => { E.bru = !E.bru; reglage(); t(); }); clic("oD", () => { M = null; va("accueil"); });
}
const bd = n => `<span class="bd l" style="background-image:url(${CLUBS[n].l})"></span>`;
function bilan() {
  const b = t => M.buts.filter(x => x.t === t).map(x => `<div>${x.nom}${x.own ? " (csc)" : ""} <b>${x.m}'</b></div>`).join(""), po = Math.round(M.st.poss[0] / (M.st.poss[0] + M.st.poss[1]) * 100);
  const l = (n, x, y, u = "") => `<b>${x}${u}</b><span>${n}</span><b>${y}${u}</b><i>${Array.from({ length: 20 }, (_, i) => `<u class="${i < Math.round((x + y ? x / (x + y) : .5) * 20) ? "o" : ""}"></u>`).join("")}</i>`;
  return `<div class="fs"><div>${blason(E.club)}<span>${E.club}</span></div><b${M.score[0] > 9 || M.score[1] > 9 ? ' class="gd"' : ""}>${M.score[0]} - ${M.score[1]}</b><div>${blason(info.adv)}<span>${info.adv}</span></div></div>${M.tab ? `<p class="tabs">${M.tab.l.map(l => l.filter(r => r).length).join(" - ")} aux tirs au but</p>` : ""}${M.buts.length ? `<div class="bt"><div>${b(0)}</div><div>${b(1)}</div></div>` : ""}<div class="sr">${l("Possession", po, 100 - po, "%")}${l("Tirs", ...M.st.tirs)}${l("Tirs cadrés", ...M.st.cadres)}</div>`;
}
const reprise = () => { reprend(); M.second(); Son.vitesse(M.half > 2 ? 1.1225 : 1.0595); };
function mitemps() { const p = M.half > 2; ov(`<h2 class="gt${p ? " pt" : ""}">${p ? "Mi-temps des prolongations" : "Mi-temps"}</h2>${bilan()}<button class="cta" id="oA" type="button">Seconde période</button>`); clic("oA", reprise); }
/* égalité : en amical on choisit, en coupe on passe par les prolongations ; après elles, toujours les tirs au but */
function egalite(apres) {
  if (apres) { ov(`<h2 class="gt pt">Toujours à égalité</h2>${bilan()}<button class="cta" id="oA" type="button">Tirs au but</button>`); return clic("oA", avantTab); }
  ov(`<h2 class="gt">Égalité</h2>${bilan()}<button class="cta" id="oA" type="button">Jouer les prolongations</button>${info.coupe ? "" : `<button class="alt" id="oB" type="button">Tirs au but</button><button class="alt" id="oC" type="button">Fin du match</button>`}<p class="mute">Prolongations : deux périodes de 15 minutes${info.coupe ? ", puis tirs au but si rien n'est joué" : ""}.</p>`);
  clic("oA", reprise); if (!info.coupe) { clic("oB", avantTab); clic("oC", () => { Son.musique(null); M.termine(); }); }
}
function avantTab() {
  ov(`<h2 class="gt pt">Tirs au but</h2><div class="hl">
  <div><b>Tirer</b><span>Visez avec ${fin ? "les flèches" : "le pouce gauche"}, maintenez Tir${fin ? " (Espace)" : ""} et relâchez. Fort et près du poteau, c'est difficile à arrêter. Dans le rouge, le ballon passe au-dessus.</span></div>
  <div><b>Garder</b><span>Pendant la course du tireur, poussez à gauche ou à droite pour plonger. Sans bouger, votre gardien reste au centre.</span></div>
  <div><b>Règle</b><span>Cinq tirs chacun, puis mort subite.</span></div></div><button class="cta" id="oA" type="button">Commencer</button>`); clic("oA", () => { reprend(); M.seance(); });
}
const poisson = l => { let k = 0, p = Math.exp(-l), s = 1; for (;;) { s *= Math.random(); if (s < p || k > 7) return k; k++; } };
function compte(a, b, x, y) { const c = E.s.cl; for (const [n, p, q] of [[a, x, y], [b, y, x]]) { c[n][0]++; c[n][1] += p > q ? 3 : p === q ? 1 : 0; c[n][2] += p - q; } }
const rangs = () => Object.entries(E.s.cl).sort((a, b) => b[1][1] - a[1][1] || b[1][2] - a[1][2] || (E.s.jour > 1 && a[0] === E.club ? -1 : E.s.jour > 1 && b[0] === E.club ? 1 : a[0].localeCompare(b[0])));
const ord = n => n === 1 ? "1er" : n + "e";
function termine() {
  if (!M) return; const N = M.notes(0).sort((a, b) => b.note - a.note), h = N[0], [x, y] = M.score, jour = info.jour, g = M.tab ? M.gagne : x > y ? 0 : x < y ? 1 : -1; let autres = "", tete = ""; if (jour) { const [a, n] = E.adv5[E.niv] || [-1, 0]; E.adv5[E.niv] = [adapte(a, x - y, E.niv, n), n + 1]; garde(); } /* en championnat, les adversaires s'ajustent pour le match suivant ; les amicaux utilisent ce réglage sans le modifier, la coupe a le sien, voir finCoupe() */
  if (jour) {
    for (const b of M.buts) if (!b.t && !b.own) E.s.but[b.nom] = (E.s.but[b.nom] || 0) + 1;
    compte(E.club, info.adv, x, y); E.s.res[jour] = info.dom ? `${x} - ${y}` : `${y} - ${x}`; const l = [];
    for (const [a, b] of CALENDRIER[jour - 1][1]) { if (a === E.club || b === E.club) continue; const e = cl((FORCE[a] - FORCE[b]) * .14, -.8, .8), p = poisson(1.7 + e), q = poisson(1.4 - e); compte(a, b, p, q); l.push([a, b, p, q]); }
    E.s.jour = jour + 1; garde(); autres = `<h3>Les autres matchs de la J${jour}</h3><div>${l.map(m => `<div class="am"><span>${m[0]}</span>${blason(m[0])}<b>${m[2]} - ${m[3]}</b>${blason(m[1])}<span>${m[1]}</span></div>`).join("")}</div>`;
  }
  const champion = jour === 14 && rangs()[0][0] === E.club, sacre = info.coupe && g === 0 && enCoupe() && enCoupe()[2] === 2;
  if (champion) tete = `<h2 class="gt pt v">Champion</h2><img class="troph" src="${trophee("championnat")}" alt="Trophée de champion">`;
  if (info.coupe) [tete, autres] = finCoupe(x, y, g);
  const faits = p => [p.but && `${p.but} but${p.but > 1 ? "s" : ""}`, p.pd && `${p.pd} passe${p.pd > 1 ? "s" : ""} déc.`, p.role === "G" && p.arr && `${p.arr} arrêt${p.arr > 1 ? "s" : ""}`].filter(Boolean).join(", "), nt = p => String(p.note).replace(".", ","), tenue = p => p.role === "G" ? KITS.gardien : kits[0];
  ov(`${tete || `<h2 class="gt ${["v", "d"][g] || ""}">${["Victoire", "Défaite"][g] || "Match nul"}</h2>`}${M.half > 2 ? `<p class="mute">Après prolongations</p>` : ""}${bilan()}<button class="cta" id="oA" type="button">${jour || info.coupe ? "Continuer" : "Retour à l'accueil"}</button><button class="alt" id="oB" type="button">Refaire un match amical</button>
  <div class="hdm">${vignette(h.n, tenue(h))}<div><span>Homme du match</span><b>${h.nom}</b><span>${faits(h) || "Match solide"}</span></div><strong>${nt(h)}</strong></div>
  <h3>Notes</h3><div class="nt">${N.map(p => `<div>${vignette(p.n, tenue(p), true)}<span>${p.nom}<small>${faits(p)}</small></span><b>${nt(p)}</b></div>`).join("")}</div>${autres}`);
  if (info.seance) { $("oB").textContent = "Refaire une séance"; clic("oB", seule); } else if (jour || info.coupe) $("oB").remove(); else clic("oB", () => lance(info.adv, info.dom, 0));
  clic("oA", () => { M = null; va("accueil"); });
  if (champion || sacre) return Ceremonie.ouvre(champion ? "championnat" : "coupe", () => { $("ov").hidden = false; $("ov").scrollTop = 0; });
  if (g < 0) Son.effet("encaisse"); /* sinon, le son a été joué pendant la célébration */
}

/* ---------- Commandes ---------- */
const T = {}; let jid = null;
function lire() {
  const x = (T.d || 0) - (T.g || 0), y = (T.b || 0) - (T.h || 0); if (x || y) { const n = hyp(x, y); M.in = { x: x / n, y: y / n }; }
  else if (joy) { const n = hyp(joy.dx, joy.dy); M.in = n < 7 ? { x: 0, y: 0 } : { x: joy.dx / n * Math.min(1, n / 34), y: joy.dy / n * Math.min(1, n / 34) }; } else M.in = { x: 0, y: 0 };
}
const cv = $("cv");
cv.addEventListener("pointerdown", e => { if (jid !== null || e.clientX > V.w * .62) return; jid = e.pointerId; try { cv.setPointerCapture(jid); } catch {} joy = { x: cl(e.clientX, 56, V.w), y: cl(e.clientY, 60, V.h - 56), dx: 0, dy: 0 }; bouge(e); e.preventDefault(); });
const bouge = e => { if (e.pointerId !== jid || !joy) return; let dx = e.clientX - joy.x, dy = e.clientY - joy.y; const n = hyp(dx, dy); if (n > 46) { dx *= 46 / n; dy *= 46 / n; } joy.dx = dx; joy.dy = dy; };
cv.addEventListener("pointermove", bouge); for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) cv.addEventListener(n, e => { if (e.pointerId === jid) { jid = null; joy = null; } });
function bouton(b, bas, haut) { b.addEventListener("pointerdown", e => { e.preventDefault(); if (!M || pauseOn) return; try { b.setPointerCapture(e.pointerId); } catch {} b.classList.add("on"); lire(); bas(); }); const f = () => { if (!b.classList.contains("on")) return; b.classList.remove("on"); if (M && !pauseOn) { lire(); haut(); } }; b.addEventListener("pointerup", f); b.addEventListener("pointercancel", f); b.addEventListener("contextmenu", e => e.preventDefault()); }
bouton($("bT"), () => M.shootDown(), () => M.shootUp()); bouton($("bP"), () => M.passBtn(), () => {}); bouton($("bS"), () => M.special(), () => {});
const TOU = { ArrowUp: "h", ArrowDown: "b", ArrowLeft: "g", ArrowRight: "d", KeyW: "h", KeyS: "b", KeyA: "g", KeyD: "d" }; /* codes physiques : ZQSD sur un clavier français */
addEventListener("keydown", e => {
  if (!M || $("match").hidden) return; if (e.key === "Escape" || e.key === "p") { if (pauseOn) { const b = $("oA"); b && M.state !== "end" && M.state !== "half" && b.click(); } else pause(); return; } if (pauseOn) return;
  if (TOU[e.code]) { T[TOU[e.code]] = 1; e.preventDefault(); } if (e.code === "Space") { e.preventDefault(); if (!e.repeat) { lire(); M.shootDown(); } } if (e.code === "KeyX" && !e.repeat) { lire(); M.passBtn(); } if (e.code === "KeyC" && !e.repeat) { lire(); M.special(); }
});
addEventListener("keyup", e => { if (TOU[e.code]) T[TOU[e.code]] = 0; if (e.code === "Space" && M && !pauseOn) { e.preventDefault(); lire(); M.shootUp(); } });
$("pause").onclick = pause; document.addEventListener("visibilitychange", () => { if (document.hidden) { if (M && !pauseOn) pause(); Son.c && Son.c.suspend(); } else Son.go(); });
addEventListener("resize", () => { if (M) taille(); });

/* ---------- Stade de l'accueil ---------- */
/* décor fixe, foule en calques (neuf groupes, puis quatre supporters au premier plan) et lumières redessinées huit fois par seconde */
let Intro = null; /* créée plus bas ; les images du stade peuvent être prêtes avant elle */
const Scene = {
  fond: null, foule: null, t: 0, id: 0, saut: [], feu: [], vue: true,
  LAMPES: [[122, 48], [154, 41], [200, 37], [246, 41], [278, 48]],
  feuilles: Array.from({ length: 9 }, (_, i) => ({ x: i % 2 ? rnd(50, 135) : rnd(270, 350), y: rnd(0, 150), v: rnd(.35, .8), p: rnd(6) })),
  etoiles: Array.from({ length: 16 }, () => [Math.floor(rnd(105, 295)), Math.floor(rnd(2, 30)), rnd(6)]),
  /* recompose le stade et les tribunes aux couleurs du club */
  habille(club) { if (!Decor.pret()) return; [this.fond, this.foule] = Decor.compose(club, () => Theme.club === (club || "ligue") && this.habille(club)); this.dessine(); if (Intro && Intro.etat < 2 && (calme || !Intro.touche)) Intro.stade(calme ? 9 : -1); },
  dessine() {
    const c = $("scn").getContext("2d"), t = this.t; if (!this.fond) return; c.clearRect(0, 0, 400, 212); c.drawImage(this.fond, 0, 0); const pt = (x, y, k, w = 1, h = 1) => { c.fillStyle = k; c.fillRect(Math.round(x), Math.round(y), w, h); };
    if (!calme) {
      for (const [x, y, p] of this.etoiles) if (Math.sin(t * 1.7 + p) > .55) pt(x, y, bleu("#d3e1ff"));
      /* projecteurs : le halo respire, une rangée d'ampoules scintille, un rayon passe de temps en temps */
      this.LAMPES.forEach(([x, y], i) => {
        const f = Math.sin(t * 2.1 + i * 1.9), k = Math.floor(t * 8 + i * 5), h = Math.floor(k / 4);
        if (f > .1) for (let a = -13; a <= 13; a++) for (let b = -10; b <= 8; b++) { const q = Math.hypot(a / 13, b / 10); if (q < 1 && q > .55 && (a + b + h) % 2 === 0 && !(Math.abs(a) < 7 && b > -4 && b < 4)) pt(x + a, y + b, f > .7 ? bleu("#8fb0ff") : bleu("#3f74ff")); }
        for (let n = 0; n < 6; n++) if ((n * 3 + k) % 7 === 0) pt(x - 5 + n * 2, y - 2, bleu("#8fb0ff"), 1, 4);
        if (k % 23 < 2) { pt(x - 11, y, "#ffffff", 23, 1); pt(x, y - 9, "#ffffff", 1, 17); pt(x - 1, y - 1, "#ffffff", 3, 3); }
      });
      /* néon du toit : un éclat le parcourt */
      const n = (t * 46) % 260 - 130; if (Math.abs(n) < 94) for (let i = 0; i < 9; i++) { const x = n - i, u = x / 95; if (Math.abs(x) < 95) pt(200 + x, 78 + 15 * u * u + 1, i < 4 ? "#ffffff" : bleu("#8fb0ff"), 1, 1); }
      /* écrans de la coursive et vitres */
      if (Math.floor(t * 2) % 3 === 0) { pt(157, 126, bleu("#3f74ff"), 12, 5); pt(161, 127, "#ffffff", 4, 1); } if (Math.floor(t * 1.5) % 4 === 1) { pt(231, 126, "#ffd23d", 12, 5); pt(234, 128, bleu("#0b1f4d"), 6, 1); }
    }
    for (let i = 0; i < 13; i++) {
      let y = 0; if (!calme) { const p = i * 2.4, v = i < 9 ? 5.2 + i % 3 : 3.4 + i % 2; y = Math.sin(t * v + p) > .15 ? -1 : 0; if (this.saut[i] > t) y = -Math.round(Math.abs(Math.sin((this.saut[i] - t) * 9)) * 4); }
      c.drawImage(this.foule, 0, i * 72, 400, 72, 0, 140 + y, 400, 72);
    }
    if (calme) return;
    this.feu = this.feu.filter(f => f[2] > t); for (const [x, y] of this.feu) { pt(x - 1, y, "#ffffff", 3, 1); pt(x, y - 1, "#ffffff", 1, 3); } /* flashs de téléphones */
    for (const f of this.feuilles) { f.y += f.v; if (f.y > 190) { f.y = -4; f.p = rnd(6); } pt(f.x + Math.sin(t * 1.6 + f.p) * 5, f.y, f.p > 3 ? "#ffd23d" : "#e0a648", Math.sin(t * 4 + f.p) > 0 ? 2 : 1, 1); }
  },
  tic() {
    if (E.fixe || document.hidden || !Intro || Intro.etat === 2 && ($("accueil").hidden || !this.vue)) return; this.t += .125;
    if (Math.random() < .07) this.saut[Math.floor(rnd(13))] = this.t + .7; if (Math.random() < .12) this.feu.push([Math.floor(rnd(108, 292)), Math.floor(rnd(150, 172)), this.t + .2]); this.dessine();
  }
};
for (const i of Object.values(Decor.im)) i.addEventListener("load", () => Scene.habille(E.club));
if (!calme) setInterval(() => Scene.tic(), 125);
const boutonAnim = () => { $("anim").className = E.fixe ? "off" : ""; $("anim").setAttribute("aria-label", E.fixe ? "Relancer l'animation du stade" : "Mettre en pause l'animation du stade"); };
$("anim").hidden = calme; $("anim").onclick = () => { E.fixe = !E.fixe; garde(); boutonAnim(); }; boutonAnim();
if (window.IntersectionObserver) { const vis = new IntersectionObserver(e => { Scene.vue = e[e.length - 1].isIntersecting; }); vis.observe($("sc")); }

/* ---------- Écrans ---------- */
function va(v) { if (v !== "match") Son.musique(chant(E.club)); for (const s of ["equipe", "accueil", "compo", "ligue", "match"]) $(s).hidden = s !== v; scrollTo(0, 0); ({ equipe, accueil, compo, ligue }[v] || (() => {}))(); }
document.addEventListener("click", e => { const b = e.target.closest("[data-go]"); if (b) va(b.dataset.go); });
function seg(id, opts, val, f) { const r = $(id); r.innerHTML = opts.map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${v == val}">${l}</button>`).join(""); r.onclick = e => { const b = e.target.closest("button"); if (!b) return; for (const x of r.children) x.setAttribute("aria-pressed", x === b); f(b.dataset.v); garde(); }; }
/* bouton Son : une feuille avec deux interrupteurs */
const etatSon = () => { $("son").textContent = E.mus && E.bru ? "Son activé" : E.mus ? "Musique seule" : E.bru ? "Bruitages seuls" : "Son coupé"; };
function reglage() { garde(); Son.regle(); etatSon(); }
$("son").onclick = () => {
  const l = $("chL"), d = () => { l.innerHTML = [["mus", "Musique", "Un thème sur l'accueil, un autre en match"], ["bru", "Bruitages", "Ballon, sifflet, tacles et jingles"]].map(([k, n, t]) => `<button type="button" data-k="${k}" aria-pressed="${E[k]}"><b>${n} : ${E[k] ? "oui" : "non"}</b><span>${t}</span></button>`).join(""); };
  $("chT").textContent = "Son"; l.className = ""; d(); l.onclick = e => { const b = e.target.closest("button"); if (!b) return; const k = b.dataset.k; E[k] = !E[k]; reglage(); if (k === "bru" && E.bru) Son.effet("valide"); d(); l.querySelector(`[data-k=${k}]`).focus(); }; $("choix").showModal();
};
document.addEventListener("click", e => { const b = e.target.closest("button"); if (b && $("match").hidden && b.id !== "jouer" && !b.dataset.k) Son.effet("menu", .7); }, true);
/* réglages : même ligne sur l'accueil, même feuille de choix */
const CHOIX = {
  kit: ["Maillot", [["auto", "Auto", "Selon l'adversaire"], ["domicile", "Domicile", ""], ["exterieur", "Extérieur", ""]]],
  niv: ["Niveau de l'adversaire", [["facile", "Facile", "Il court moins vite et tacle rarement."], ["normal", "Normal", "Un match disputé. Les adversaires s'adaptent à vos résultats."], ["expert", "Expert", "Il presse, tacle et repart vite."]]],
  ry: ["Rythme du jeu", [[.6, "Calme", "Plus de temps pour réfléchir."], [.75, "Normal", "Le rythme conseillé."], [1, "Rapide", "Pour les réflexes rapides."]]],
  mi: ["Durée du match", [[60, "2 min", ""], [90, "3 min", ""], [150, "5 min", ""]]]
};
const valeurs = () => { for (const k in CHOIX) $("v" + k).textContent = CHOIX[k][1].find(o => o[0] === E[k])?.[1] || ""; $("vF").textContent = E.form; };
function ouvre(k) {
  const [t, o] = CHOIX[k], l = $("chL"); $("chT").textContent = t; l.className = k === "kit" ? "mai" : "";
  l.innerHTML = o.map(([v, n, d], i) => `<button type="button" data-i="${i}" aria-pressed="${v === E[k]}">${k === "kit" ? vignette(E.xi[6], v === "auto" ? KITS[kitAuto(rival())] : KITS[v]) : ""}<b>${n}</b>${d ? `<span>${d}</span>` : ""}</button>`).join("");
  l.onclick = e => { const b = e.target.closest("button"); if (!b) return; E[k] = o[b.dataset.i][0]; garde(); valeurs(); $("choix").close(); }; $("choix").showModal(); l.querySelector("[aria-pressed=true]")?.focus();
}
$("chX").onclick = () => $("choix").close(); $("choix").addEventListener("click", e => { if (e.target === $("choix")) $("choix").close(); });
document.querySelectorAll("[data-ch]").forEach(b => b.onclick = () => ouvre(b.dataset.ch));
/* ---------- Coupe : huit clubs, quarts, demies, finale ; cp.m contient un tableau de matchs par tour, [receveur, visiteur, buts, buts, tirs au but, tirs au but] ---------- */
const TOURS = [["Quart de finale", "quarts de finale", "Quarts de finale"], ["Demi-finale", "demi-finales", "Demi-finales"], ["Finale", "finale", "Finale"]];
const brasse = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
const paires = l => Array.from({ length: l.length / 2 }, (_, i) => brasse([l[i * 2], l[i * 2 + 1]]));
const gagnant = ([a, b, x, y, p, q]) => x === undefined ? null : x > y || x === y && p > q ? a : b;
function tirage() { E.cp = { m: [paires(brasse(Object.keys(CLUBS)))] }; garde(); }
/* mon match à jouer dans la coupe : [adversaire, à domicile, tour], ou rien si elle est finie pour moi */
const enCoupe = () => { const c = E.cp; if (!c) return null; const t = c.m.length - 1, m = c.m[t].find(m => m[2] === undefined && (m[0] === E.club || m[1] === E.club)); return m ? [m[0] === E.club ? m[1] : m[0], m[0] === E.club, t] : null; };
function tireMatch(m) { const e = cl((FORCE[m[0]] - FORCE[m[1]]) * .14, -.8, .8), x = poisson(1.7 + e), y = poisson(1.4 - e); m.push(x, y); if (x === y) { const s = [[5, 4], [4, 3], [4, 2], [3, 2], [5, 3], [3, 1]][Math.floor(Math.random() * 6)]; m.push(...(Math.random() < .5 + e * .15 ? s : [s[1], s[0]])); } }
/* termine le tour en cours et tire le suivant ; si l'on est éliminé, la coupe va jusqu'au bout */
function avanceCoupe() { const c = E.cp; for (;;) { const l = c.m[c.m.length - 1]; for (const m of l) if (m[2] === undefined) tireMatch(m); if (l.length === 1) break; c.m.push(paires(l.map(gagnant))); if (enCoupe()) break; } garde(); }
const ligneCoupe = m => { const g = gagnant(m), c = n => `<span class="${g && g !== n ? "ko" : ""}">${n}</span>`; return `<div class="am${m[0] === E.club || m[1] === E.club ? " n" : ""}">${c(m[0])}${blason(m[0])}<b>${g ? `${m[2]} - ${m[3]}` : "VS"}${m[4] === undefined ? "" : `<small>${m[4]} - ${m[5]} t.a.b.</small>`}</b>${blason(m[1])}${c(m[1])}</div>`; };
/* enregistre mon match et renvoie [titre, résultats du tour] pour l'écran de fin */
function finCoupe(x, y, g) {
  const c = E.cp, t = c.m.length - 1, m = c.m[t].find(m => m[0] === E.club || m[1] === E.club), s = M.tab ? M.tab.l.map(l => l.filter(r => r).length) : []; m.push(...(info.dom ? [x, y, ...s] : [y, x, ...s.reverse()])); if (g !== 0 || t === 2) E.cpN[E.niv] = apresCoupe(E.cpN[E.niv], E.niv, g === 0); avanceCoupe();
  const autres = c.m[t].filter(n => n !== m), r = autres.length ? `<h3>${t ? "L'autre demi-finale" : "Les autres quarts"}</h3><div>${autres.map(ligneCoupe).join("")}</div>` : "";
  if (g === 0 && t === 2) return [`<h2 class="gt pt v">Vainqueur de la coupe</h2><img class="troph" src="${trophee("coupe")}" alt="Trophée">`, r];
  return [`<h2 class="gt ${g ? "d" : "v"}">${g ? "Éliminé" : "Qualifié"}</h2><p class="mute">${g ? t === 2 ? "Finaliste de la coupe" : `Sorti en ${TOURS[t][0].toLowerCase()}` : t ? "Vous jouerez la finale" : "Vous jouerez les demi-finales"}</p>`, r];
}
const suivant = () => CAL[E.s.jour - 1], rival = () => E.mode === "coupe" ? (enCoupe() || [E.am])[0] : E.mode === "amical" ? E.am : suivant() ? suivant()[1] : E.am;
const blason = n => `<img class="bl" src="${CLUBS[n].l}" alt="">`;
/* nom du club en grand : une ligne s'il est court, sinon un mot par ligne ; la taille dépend de la largeur estimée du mot le plus long */
function titre(el, nom, large = 340) { const m = nom.length < 9 ? [nom] : nom.split(" "), l = Math.max(...m.map(x => [...x].reduce((a, c) => a + (/[il ]/.test(c) ? .22 : /[mM]/.test(c) ? .56 : .41), 0))); el.replaceChildren(...m.map(x => { const i = document.createElement("i"); i.textContent = x; return i; })); el.style.fontSize = Math.min(m.length > 1 ? 94 : 116, Math.floor(large / l)) + "px"; }
function accueil() {
  titre($("titre"), E.club); $("scn").setAttribute("aria-label", `${stade(E.club)} en pixel art, un soir de match, avec des supporters de ${E.club} devant`);
  const am = E.mode === "amical", f = suivant(), l = rangs(), r = l.findIndex(x => x[0] === E.club), eq = (a, b) => `<div>${blason(a)}<em>${a}</em></div><span>VS</span><div>${blason(b)}<em>${b}</em></div>`;
  const co = E.mode === "coupe", mc = co && enCoupe();
  for (const b of $("mode").children) b.setAttribute("aria-pressed", b.dataset.m === E.mode); $("clubs").hidden = !am; $("nxD").hidden = am || co && !E.cp; $("hCl").hidden = am || co && !E.cp; $("hClT").textContent = co ? "Tableau" : "Classement"; $("hClL").hidden = co; $("mini").className = co ? "cpe" : "";
  if (am) { $("nxL").textContent = `Choisissez l'adversaire de ${E.club}`; $("jouer").textContent = `Jouer contre ${E.am}`; $("clubs").innerHTML = ADV.map((n, i) => `<button type="button" data-i="${i}" aria-pressed="${n === E.am}">${bd(n)}${n}</button>`).join(""); }
  else if (co && !E.cp) { $("nxL").innerHTML = "Huit clubs, matchs à élimination directe :<br>quarts, demi-finales et finale,<br>de plus en plus difficiles"; $("jouer").textContent = "Tirage au sort"; }
  else if (mc) { const [n, d, t] = mc; $("nxL").innerHTML = `${TOURS[t][0]} de la coupe<br>${d ? auStade(E.club) : auStade(n)}`; $("nxD").innerHTML = d ? eq(E.club, n) : eq(n, E.club); $("jouer").textContent = "Jouer le match"; }
  else if (co) { const v = gagnant(E.cp.m[2][0]), t = E.cp.m.findIndex(l => l.some(m => (m[0] === E.club || m[1] === E.club) && gagnant(m) !== E.club)); $("nxL").textContent = v === E.club ? "Vous avez remporté la coupe" : t === 2 ? "Vous avez perdu la finale" : `Vous êtes sorti en ${TOURS[t][0].toLowerCase()}`; $("nxD").innerHTML = `<div>${blason(v)}<em>${v}</em></div><span></span><div><img class="troph" src="${trophee("coupe")}" alt=""><em>Vainqueur</em></div>`; $("jouer").textContent = "Nouvelle coupe"; }
  else if (f) { const [j, n, d, q] = f; $("nxL").innerHTML = `Journée ${j} sur 14<br>${q}, ${d ? auStade(E.club) : "à l'extérieur"}`; $("nxD").innerHTML = d ? eq(E.club, n) : eq(n, E.club); $("jouer").textContent = "Jouer le match"; }
  else { $("nxL").textContent = "Saison terminée"; $("nxD").innerHTML = `<div>${blason(E.club)}<em>${E.club}</em></div><span></span><div style="font-size:44px;padding-top:26px">${r ? `${ord(r + 1)} sur 8` : "Champion"}</div>`; $("jouer").textContent = "Nouvelle saison"; }
  const d = Math.max(0, Math.min(r - 1, 5)); /* trois lignes, même en tête ou en queue de classement */
  $("mini").innerHTML = l.slice(d, d + 3).map(([n, [, p]], i) => `<div class="mi ${d + i === r ? "n" : d + i < r ? "h" : "b"}"><b>${ord(d + i + 1)}</b>${bd(n)}<span>${n}</span><b>${p} pt${p > 1 ? "s" : ""}</b></div>`).join("");
  if (co && E.cp) $("mini").innerHTML = E.cp.m.map((l, i) => `<h3>${TOURS[i][2]}</h3>${l.map(ligneCoupe).join("")}`).reverse().join("");
  valeurs(); etatSon();
}
$("mode").onclick = e => { const b = e.target.closest("button"); if (b) { E.mode = b.dataset.m; garde(); accueil(); } };
$("clubs").onclick = e => { const b = e.target.closest("button"); if (!b) return; const i = b.dataset.i; E.am = ADV[i]; garde(); accueil(); $("clubs").children[i].focus({ preventScroll: true }); };
$("jouer").onclick = () => { const f = suivant(); const c = enCoupe(); if (E.mode === "amical") lance(E.am, true, 0); else if (E.mode === "coupe") { if (c) lance(c[0], c[1], 0, true); else { tirage(); accueil(); } } else if (f) lance(f[1], f[2], f[0]); else { E.s = neuve(); garde(); accueil(); } };
/* séance de tirs au but sans match, contre le prochain adversaire ; rien n'est enregistré */
const seule = () => { lance(rival(), true, 0); info.seance = true; avantTab(); };
$("btTab").onclick = seule;
const POS = { G: "gardien", D: "défenseur", M: "milieu", A: "attaquant" };
/* le joueur de face, réduit en vrais pixels : chaque case prend sa couleur dominante */
const VIG = {};
function vignette(n, k, tete, club = E.club) {
  const FI = visages(club), cle = [club, n, k.a, k.b, k.k, !!tete].join(); if (VIG[cle]) return VIG[cle];
  const S = 6, L = 36, H2 = 55, o = document.createElement("canvas"); o.width = L * S; o.height = H2 * S; const x = o.getContext("2d", { willReadFrequently: true }); x.scale(S, S); x.translate(18, 52);
  joueur(x, { x: 0, y: 0, vx: 0, vy: 0, fx: 0, fy: 1, ph: 0, t: 0, i: 1, n, slide: 0, dive: 0 }, k, FI[n]); x.setTransform(1, 0, 0, 1, 0, 0);
  const s = x.getImageData(0, 0, L * S, H2 * S).data, v = document.createElement("canvas"), c = v.getContext("2d"); v.width = tete ? 26 : L; v.height = tete ? 28 : H2; const r = c.createImageData(L, H2);
  for (let i = 0; i < H2; i++) for (let l = 0; l < L; l++) {
    const m = {}; let b = -1, max = 0; for (let e = 0; e < S; e++) for (let d = 0; d < S; d++) { const q = ((i * S + e) * L * S + l * S + d) * 4, t = s[q + 3] < 110 ? "" : [s[q] >> 4, s[q + 1] >> 4, s[q + 2] >> 4].join(); m[t] = m[t] || [0, t ? q : -1]; if (++m[t][0] > max) { max = m[t][0]; b = m[t][1]; } }
    if (b >= 0) r.data.set([s[b], s[b + 1], s[b + 2], 255], (i * L + l) * 4);
  }
  /* yeux et sourcils reposés à la main, symétriques */
  const l = FI[n], pose = (a, b, w, h, col) => { const q = [1, 3, 5].map(i => parseInt(col.slice(i, i + 2), 16)); for (let i = 0; i < h; i++) for (let e = 0; e < w; e++) r.data.set([...q, 255], ((b + i) * L + a + e) * 4); };
  if (!l.face) { pose(14, l.mc ? 16 : 15, 8, l.mc ? 2 : 3, l.sk); for (const a of [15, 20]) pose(a, 16, 1, 2, "#17110e"); if (!l.mc) { pose(14, 15, 2, 1, l.bc || l.hc); pose(20, 15, 2, 1, l.bc || l.hc); } }
  if (k.k === "fines") for (const e of [13, 16, 19, 22]) pose(e, 25, 1, 11, mel(k.a, k.b, .85)); /* fines rayures */
  c.putImageData(r, tete ? -5 : 0, 0); return VIG[cle] = `<img src="${v.toDataURL()}" alt="" width="${v.width * 2}" height="${v.height * 2}">`;
}
/* pelouse de la composition */
(() => {
  const c = document.createElement("canvas"), x = c.getContext("2d"), w = 179, h = 300; c.width = w; c.height = h; const p = (a, b, d, e, k) => { x.fillStyle = k; x.fillRect(a, b, d, e); };
  for (let i = 0; i < 10; i++) p(0, i * 30, w, 30, i % 2 ? "#2a7d3c" : "#318f47"); for (let i = 1; i < 10; i++) for (let a = i % 2; a < w; a += 2) p(a, i * 30 - 1, 1, 1, i % 2 ? "#2a7d3c" : "#318f47");
  for (let i = 0; i < 420; i++) { const a = Math.floor(rnd(w)), b = Math.floor(rnd(h)); p(a, b, 1, 2, i % 3 ? "#267236" : "#3ea556"); }
  const L = "#d8f0dc", cadre = (a, b, d, e) => { p(a, b, d, 1, L); p(a, b + e - 1, d, 1, L); p(a, b, 1, e, L); p(a + d - 1, b, 1, e, L); }; cadre(5, 5, w - 10, h - 10); p(5, 150, w - 10, 1, L);
  cadre(44, 5, 91, 42); cadre(66, 5, 47, 17); cadre(44, h - 47, 91, 42); cadre(66, h - 22, 47, 17); for (let a = 0; a < 6.3; a += .03) p(Math.round(89 + Math.cos(a) * 25), Math.round(150 + Math.sin(a) * 25), 1, 1, L);
  $("ter").style.backgroundImage = `url(${c.toDataURL()})`;
})();
let place = null;
function compo() {
  const f = FORMATIONS[E.form], k = kitDe(rival()); place = null; gants(choixKits(rival())); $("liste").hidden = true; $("cpH").hidden = false; $("cpH").textContent = "Touchez un joueur pour le remplacer.";
  $("ter").innerHTML = E.xi.map((n, i) => { const [x, y] = i ? [50 + f[i - 1][1] * (Math.abs(f[i - 1][1]) > .6 ? 44 : 60), 65 - (f[i - 1][2] - .16) * 85] : [50, 88]; return `<button type="button" data-i="${i}" aria-expanded="false" aria-label="${J(n).nom}, ${POS[J(n).pos]}, remplacer" style="left:${x}%;top:${i ? y : 87}%">${vignette(n, i ? k : KITS.gardien)}<span><b>${n}</b> ${J(n).nom}</span></button>`; }).join("");
  seg("sgF", Object.keys(FORMATIONS).map(x => [x, x]), E.form, v => { dispositif(v); compo(); });
}
function dispositif(v) { /* garde les titulaires quand le poste existe encore, complète avec les meilleurs */
  const reste = E.xi.slice(1).map(J), pris = new Set(), xi = [E.xi[0]];
  for (const [r] of FORMATIONS[v]) { const p = reste.find(p => p.pos === r && !pris.has(p.n)) || EFF.filter(p => p.pos === r && !pris.has(p.n)).sort((a, b) => val(b) - val(a))[0]; pris.add(p.n); xi.push(p.n); } E.xi = xi; E.form = v; garde();
}
$("ter").onclick = e => {
  const b = e.target.closest("button"); if (!b) return; place = +b.dataset.i; for (const x of $("ter").children) x.setAttribute("aria-expanded", x === b); const cur = J(E.xi[place]), g = cur.pos === "G";
  $("cpH").hidden = true; $("liste").hidden = false; $("liste").innerHTML = `<h3>${{ G: "Gardiens", D: "Défenseurs", M: "Milieux", A: "Attaquants" }[cur.pos]}</h3><table><thead><tr><th>Joueur</th>${g ? "<th>Arrêts</th><th>Passe</th>" : "<th>Vit.</th><th>Tir</th><th>Passe</th><th>Déf.</th>"}</tr></thead><tbody>${EFF.filter(p => p.pos === cur.pos).map(p => `<tr class="${p.n === cur.n ? "on" : ""}"><td><button type="button" data-n="${p.n}">${vignette(p.n, g ? KITS.gardien : kitDe(rival()), true)}<span>${p.nom}${p.n !== cur.n && E.xi.includes(p.n) ? " *" : ""}<small>${SPECIAL[p.n] ? TIRS[SPECIAL[p.n]] : ""}</small></span></button></td>${(g ? [p.def, p.pas] : [p.vit, p.tir, p.pas, p.def]).map(v => `<td class="${v >= 80 ? "fort" : ""}">${v}</td>`).join("")}</tr>`).join("")}</tbody></table><p class="mute">* déjà titulaire</p>`;
  $("liste").scrollIntoView({ block: "nearest", behavior: calme ? "auto" : "smooth" });
};
$("liste").onclick = e => { const b = e.target.closest("button"); if (!b) return; const n = +b.dataset.n, a = E.xi[place], o = E.xi.indexOf(n); if (o >= 0) E.xi[o] = a; E.xi[place] = n; garde(); compo(); };
function ligue() {
  const r = rangs(), rg = r.findIndex(x => x[0] === E.club) + 1, bu = Object.entries(E.s.but).sort((a, b) => b[1] - a[1]).slice(0, 5), tete = nom => { const p = EFF.find(p => p.nom === nom); return p ? vignette(p.n, p.pos === "G" ? KITS.gardien : KITS.domicile, true) : ""; };
  $("lgB").innerHTML = `${E.s.jour > 14 ? `<div class="fin">${rg === 1 ? `<img class="troph" src="${trophee("championnat")}" alt="Trophée de champion">` : ""}<h3>${rg === 1 ? `${E.club} est champion` : `${E.club} termine ${ord(rg)}`}</h3><p>${E.s.cl[E.club][1]} points en 14 matchs</p></div>` : ""}
  <table class="cl"><thead><tr><th>#</th><th>Club</th><th>J</th><th>+/-</th><th>Pts</th></tr></thead><tbody>${r.map(([n, [j, p, d]], i) => `<tr class="${n === E.club ? "n" : ""}"><td>${i + 1}</td><td><span>${blason(n)}${n}</span></td><td>${j}</td><td>${d > 0 ? "+" : ""}${d}</td><td>${p}</td></tr>`).join("")}</tbody></table>
  ${bu.length ? `<h3>Buteurs de ${E.club}</h3><div class="bus">${bu.map(([n, b]) => `<div>${tete(n)}<span>${n}</span><b>${b} but${b > 1 ? "s" : ""}</b></div>`).join("")}</div>` : ""}`;
}
/* ---------- Choix de l'équipe ---------- */
let vue = null; /* équipe regardée, pas encore choisie */
function equipe() {
  $("eqR").hidden = !E.club; $("eqL").innerHTML = Object.keys(CLUBS).map(c => `<button type="button" data-c="${c}" aria-label="${c}">${blason(c)}</button>`).join(""); regarde(E.club || vue || "Nini FC");
}
const PTS = ["Attaque", "Milieu", "Défense", "Gardien"];
function regarde(c) {
  vue = c; Theme.met(c); for (const x of $("eqL").children) x.setAttribute("aria-pressed", x.dataset.c === c);
  const S = SQUADS[c], t = tenues(c), star = S.filter(p => p.pos === "A").sort((a, z) => val(z) - val(a))[0], d = E.eq[c];
  const v = lignes(EQUIPES[c]);
  titre($("eqN"), c, 300); $("eqS").textContent = stade(c); $("eqK").innerHTML = Object.entries(t).map(([n, k]) => `<figure>${vignette(star.n, k, false, c)}<figcaption>${{ domicile: "Domicile", exterieur: "Extérieur" }[n]}</figcaption></figure>`).join("");
  $("eqP").innerHTML = PTS.map((n, i) => `<div><span>${n}</span><i>${Array.from({ length: 10 }, (_, q) => `<u class="${q < Math.round((v[i] - 50) / 4) ? "o" : ""}"></u>`).join("")}</i><b>${v[i]}</b></div>`).join("");
  $("eqJ").innerHTML = [["G", "Gardiens"], ["D", "Défenseurs"], ["M", "Milieux"], ["A", "Attaquants"]].map(([p, n]) => `<h3>${n}</h3><table class="ef"><thead><tr><th>Joueur</th>${p === "G" ? "<th colspan=3 class=\"ar\">Arrêts</th><th class=\"pa\">Passe</th>" : "<th>Vit.</th><th>Tir</th><th>Passe</th><th>Déf.</th>"}</tr></thead><tbody>${S.filter(x => x.pos === p).sort((a, z) => val(z) - val(a)).map(x => `<tr><td><span>${vignette(x.n, p === "G" ? KITS.gardien : t.domicile, true, c)}${x.nom}</span></td>${(p === "G" ? [x.def, x.pas] : [x.vit, x.tir, x.pas, x.def]).map((n, i) => `<td${p === "G" && !i ? " colspan=3" : ""} class="${n >= 80 ? "fort" : ""}">${n}</td>`).join("")}</tr>`).join("")}</tbody></table>`).join("");
  $("eqO").textContent = d && d.s.jour > 1 ? d.s.jour > 14 ? `Retrouver ${c}` : `Reprendre à la journée ${d.s.jour}` : `Jouer avec ${c}`; $("eqO").classList.toggle("long", c.length > 12);
}
$("eqL").onclick = e => { const x = e.target.closest("button"); if (x) regarde(x.dataset.c); };
$("eqR").onclick = () => { Theme.met(E.club); va("accueil"); };
$("eqO").onclick = () => { dirige(vue); Theme.met(vue); Scene.habille(vue); va("accueil"); };

$("ver").textContent = `Version ${VERSION}`; Theme.met(E.club); if (E.club) dirige(E.club); va(E.club ? "accueil" : "equipe"); if (!E.club) Theme.met(null); Scene.habille(E.club);
/* ---------- Écran titre ----------
   Les navigateurs demandent un toucher avant de jouer du son. Ce toucher lance le chant : ses cinq coups de tambour allument
   les projecteurs, puis le jeu s'ouvre sur le choix de l'équipe, ou sur l'accueil si une équipe est déjà choisie. */
Intro = {
  COUPS: E.club === "Nini FC" ? [.4, .8, 1.2, 1.4, 1.6] : [.48, .97, 1.21, 1.45, 1.69], /* sur les temps du chant */ ORDRE: [1, 3, 0, 4, 2], el: $("intro"), c: $("ic").getContext("2d", { willReadFrequently: true }), touche: 0, base: 0, ne: performance.now(), der: 0, etat: 0,
  taille() {
    const s = this.s = +getComputedStyle($("accueil")).getPropertyValue("--s") || 2, w = this.w = Math.ceil(innerWidth / s), h = this.h = Math.ceil(innerHeight / s), cv = $("ic"), x0 = this.x0 = Math.round(w / 2 - 200), eq = E.club ? 1 : 0, y0 = this.y0 = Math.round((h - 212) * (eq ? .16 : h > 260 ? .4 : .5)); /* eq : place pour le bouton « Changer d'équipe » */
    cv.width = w; cv.height = h; cv.style.width = w * s + "px"; cv.style.height = h * s + "px"; const t = Math.min((y0 + 156) * s, innerHeight - 262 - eq * 104); this.el.querySelector(".it").style.top = t + "px"; $("iv").style.top = Math.min(t + 222, innerHeight - 58 - eq * 88) + "px";
    this.lum = Scene.LAMPES.map(([a, b]) => { const l = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = y - y0 - b, d = Math.hypot(x - x0 - a, v * .8); l[y * w + x] = d < 9 ? 1 : v > -6 ? .62 * Math.exp(-d / 62) : .3 * Math.exp(-d / 18); } return l; }); this.der = 0;
  },
  /* secondes écoulées depuis le début du chant ; sans musique, depuis le toucher */
  temps(n) {
    const c = Son.c; if (E.mus && c && c.state === "running" && Son.src && Son.nom === chant(E.club) && !this.base) return c.currentTime - Son.debut - (c.outputLatency || 0);
    if (!this.touche) return -1; if (!this.base && (!E.mus || n - this.touche > 1500)) this.base = n; return this.base ? (n - this.base) / 1000 : -1;
  },
  stade(t, n) {
    const { c, w, h, x0, y0 } = this, src = $("scn"), plein = t >= 1.95; c.fillStyle = bleu("#030a20"); c.fillRect(0, 0, w, h); c.fillStyle = bleu("#061130"); c.fillRect(0, y0 + 212, w, h); if (!Scene.fond) return;
    for (let i = 0; i < 40; i++) { c.fillStyle = i % 4 ? "#38508f" : bleu("#d3e1ff"); c.fillRect((i * 67 + 13) % w, (i * 41) % Math.max(1, y0), 1, 1); }
    /* le décor, prolongé en miroir en haut des arbres et sur les côtés */
    const bord = (x, m) => { c.save(); c.translate(x, y0); c.scale(m, 1); c.drawImage(src, 0, 0); c.restore(); }; if (x0 > 0) { bord(x0, -1); bord(x0 + 800, -1); } c.save(); c.translate(x0, y0); c.scale(1, -1); c.drawImage(src, 0, 0, 148, 34, 0, 0, 148, 34); c.drawImage(src, 252, 0, 148, 34, 252, 0, 148, 34); c.restore(); c.drawImage(src, x0, y0);
    if (plein) return; const D = c.getImageData(0, 0, w, h), d = D.data, k = this.ORDRE.map((_, i) => this.ORDRE.indexOf(i)).map(j => t - this.COUPS[j]), f = k.map(u => u < 0 ? 0 : u > .13 ? 1 : [1, .3, 1, .6][Math.floor(u * 30)] ?? 1), g = f.some(u => u);
    for (let y = 0, p = 0; y < h; y++) for (let x = 0; x < w; x++, p++) { let l = .2; if (y > y0 + 61 && y < y0 + 75 && x > x0 + 155 && x < x0 + 245) l = .9; else if (g) for (let i = 0; i < 5; i++) if (f[i]) l += f[i] * this.lum[i][p]; const m = Math.min(1, Math.floor(l * 6 + (Px.BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16) / 6), q = p * 4; d[q] = d[q] * m + 2 * (1 - m); d[q + 1] = d[q + 1] * m + 6 * (1 - m); d[q + 2] = d[q + 2] * m + 20 * (1 - m); }
    c.putImageData(D, 0, 0); c.fillStyle = "#fff"; k.forEach((u, i) => { const j = Math.floor(u * 30); if (j < 0 || j > 4) return; const [a, b] = Scene.LAMPES[i], l = [26, 20, 14, 8, 4][j]; c.fillRect(x0 + a - l, y0 + b, l * 2 + 1, 1); c.fillRect(x0 + a, y0 + b - Math.round(l * .7), 1, Math.round(l * 1.4) + 1); c.fillRect(x0 + a - 3, y0 + b - 3, 7, 7); });
  },
  /* lamelles aux couleurs du club et jaunes, comme un changement d'écran */
  volet(u) { const { c, w, h } = this, p = u < 1 ? u : 2 - u, H = Math.ceil(h / 12); if (u >= 1) c.clearRect(0, 0, w, h); for (let i = 0; i < 12; i++) { const l = Math.round(w * Math.max(0, Math.min(1, p * 1.5 - i / 24))); c.fillStyle = i % 3 ? bleu("#2350d8") : "#ffd23d"; c.fillRect(u < 1 ? 0 : w - l, i * H, l, H); } },
  image(n) {
    if (this.etat === 2) return; requestAnimationFrame(x => this.image(x)); if (n - this.der < 32) return; const t = this.temps(n);
    if (!this.etat) {
      if (t < 0) { if (n - this.der > 125 && (n - this.ne < 5000 || !this.der)) { this.der = n; this.stade(-1); } return; }
      if (!this.el.classList.contains("go")) { this.el.classList.add("go"); Scene.saut = Scene.saut.length ? Scene.saut : []; } if (t >= 1.95 && !this.fete) { this.fete = 1; Scene.saut = Array.from({ length: 13 }, (_, i) => Scene.t + .75 + i % 4 * .03); }
      this.der = n; this.stade(t); if (t >= 2.4) this.sort(n); return;
    }
    this.der = n; const u = (n - this.depart) / 140; if (u >= 1) this.el.classList.add("fin"); if (u >= 2) return this.fin(); if (u < 1) this.stade(9); this.volet(u);
  },
  sort(n) { this.etat = 1; this.depart = n; },
  fin() { this.etat = 2; this.el.hidden = true; for (const s of ["accueil", "equipe"]) $(s).inert = false; if (!$("accueil").hidden) $("jouer").focus({ preventScroll: true }); else { regarde(vue); $("eqL").querySelector("[aria-pressed=true]").focus({ preventScroll: true }); } },
  ouvre() {
    if (!fin) $("iv").textContent = "Touchez pour commencer"; else $("iv").textContent = "Cliquez pour commencer"; for (const s of ["accueil", "equipe"]) $(s).inert = true; this.taille(); addEventListener("resize", () => this.etat < 2 && this.taille());
    this.el.onclick = () => { const n = performance.now(); if (calme) return this.fin(); if (this.touche || this.el.classList.contains("go")) { if (!this.etat) this.sort(n); return; } this.touche = n; };
    addEventListener("keydown", e => { if (this.etat < 2 && document.activeElement !== this.el && document.activeElement !== $("introEq") && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); this.el.click(); } });
    $("introEq").hidden = !E.club; $("introEq").onclick = () => { va("equipe"); this.el.click(); }; /* le jeu s'ouvre alors sur le choix de l'équipe */
    if (calme) { this.stade(9); } else requestAnimationFrame(x => this.image(x));
  }
};
Intro.ouvre();
/* musique dès l'ouverture si le navigateur l'autorise (arrivée depuis le site), sinon au premier toucher */
if (E.mus && !document.hidden) Son.go();
