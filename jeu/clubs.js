/* Ce qui habille chaque club : couleurs de l'interface et du stade, nom du stade, musique d'accueil, visages.
   Les écussons, les maillots et les sigles sont dans CLUBS, au début de jeu.js. */
const mel = (a, b, k) => "#" + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");

/* n : nuit (fonds), v : vif (boutons, titres ; le texte blanc doit y rester lisible), c : clair (cadres). Nini FC garde les couleurs d'origine. */
const THEMES = {
  ligue: { n: "#0b3a2b", v: "#0f7a4c", c: "#8fe3b8" },
  "Olympique Barcelone": { n: "#4a0c12", v: "#c4121b", c: "#fbcf1c" },
  "Valimches CF": { n: "#2b2622", v: "#b9540a", c: "#ffc08a" },
  "Savidan FC": { n: "#2b2f3c", v: "#ce141e", c: "#ffffff" },
  "Nasser Team": { n: "#560f1c", v: "#1d3f9c", c: "#ffb3ba" },
  "Kakao FC": { n: "#24212b", v: "#d01823", c: "#ff9b9b" },
  "Atlético Jaireone": { n: "#1b2a63", v: "#c91d29", c: "#ffffff" },
  "FC Catalonia": { n: "#14204f", v: "#a3123f", c: "#ffcf86" }
};
/* noms provisoires, en attendant ceux de la ligue */
const STADES = { "Nini FC": "Google Izy Park", "Olympique Barcelone": "Stade Olympique", "Valimches CF": "Stade Valimches", "Savidan FC": "Stade Savidan", "Nasser Team": "Stade Nasser", "Kakao FC": "Stade Kakao", "Atlético Jaireone": "Stade Jaireone", "FC Catalonia": "Stade Catalonia" };
/* musique d'accueil : « Vamos » est le chant de Nini FC, les autres clubs ont « Soirée » */
const chant = c => c === "Nini FC" ? "VAMOS" : "SOIREE";

/* Chaque bleu d'origine a son équivalent dans le thème : [départ, arrivée, dose], n v c du thème, k noir, w blanc. */
const BLEUS = {
  "#030a20": ["n", "k", .68], "#050f2a": ["n", "k", .56], "#061130": ["n", "k", .52], "#071233": ["n", "k", .48], "#07163a": ["n", "k", .4], "#0a1a42": ["n", "k", .32], "#0a1a45": ["n", "k", .32], "#0b1f4d": ["n", "k", .2], "#0c2055": ["n", "k", .16], "#0d2256": ["n", "k", .12], "#10286a": ["n", "v", .1], "#16307a": ["n", "v", .3], "#1a3a94": ["n", "v", .6],
  "#0e2559": ["n", "k", 0], "#0f2659": ["n", "k", 0], "#173474": ["n", "v", .28], "#23305c": ["n", "c", .12], "#2a407c": ["n", "c", .22], "#33416b": ["n", "c", .25], "#51618f": ["n", "c", .42], "#5b6a93": ["n", "c", .46],
  "#2350d8": ["v", "k", 0], "#2d5cf0": ["v", "w", .1], "#3f74ff": ["v", "c", .35], "#8fb0ff": ["c", "k", 0], "#9dbbff": ["c", "k", 0], "#a9b6d9": ["c", "w", .4], "#b9c6ea": ["c", "w", .5], "#cdd7f3": ["c", "w", .6], "#d3e1ff": ["c", "w", .65], "#dfe7ff": ["c", "w", .75], "#e3ebff": ["c", "w", .8]
};
const Theme = {
  club: "", m: {},
  de(club) { const t = THEMES[club]; if (!t) return {}; const s = { ...t, k: "#000000", w: "#ffffff" }; return Object.fromEntries(Object.entries(BLEUS).map(([h, [a, b, d]]) => [h, mel(s[a], s[b], d)])); },
  met(club) {
    this.club = club || "ligue"; this.m = this.de(this.club); const r = document.documentElement.style;
    for (const h in BLEUS) this.m[h] ? r.setProperty("--b" + h.slice(1), this.m[h]) : r.removeProperty("--b" + h.slice(1));
    const v = this.m["#050f2a"]; v ? r.setProperty("--voile", [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16)).join()) : r.removeProperty("--voile");
  }
};
/* couleur du thème en cours pour un bleu d'origine */
const bleu = h => Theme.m[h] || h;

/* ---------- Stade de l'accueil aux couleurs du club ---------- */
const Decor = {
  im: Object.fromEntries(["stade-px", "foule-px", "stade-vide", "foule-vide"].map(n => [n, Object.assign(new Image(), { src: n + ".png" })])), logos: {},
  pret() { return Object.values(this.im).every(i => i.complete && i.width); },
  /* remplace des couleurs exactes ; les images du décor n'ont que quelques dizaines de couleurs */
  peint(im, table) {
    const o = document.createElement("canvas"), x = o.getContext("2d", { willReadFrequently: true }); o.width = im.width; o.height = im.height; x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, o.width, o.height), p = d.data, t = new Map(Object.entries(table).map(([a, z]) => [parseInt(a.slice(1), 16), parseInt(z.slice(1), 16)]));
    for (let i = 0; i < p.length; i += 4) { if (!p[i + 3]) continue; const n = t.get(p[i] << 16 | p[i + 1] << 8 | p[i + 2]); if (n !== undefined) { p[i] = n >> 16; p[i + 1] = n >> 8 & 255; p[i + 2] = n & 255; } }
    x.putImageData(d, 0, 0); return [o, x];
  },
  /* maillots des supporters : la couleur du domicile, et la seconde en rayures ou par touches */
  tribune(club) {
    const c = CLUBS[club]; if (!c) return { ...Theme.m, "#2350d8": "#0f7a4c", "#3f74ff": "#ffd23d", "#173474": "#0b5c39", "#0f2659": "#0f7a4c" };
    const [p, q] = c.c, r = c.k === "raies"; return { ...Theme.m, "#2350d8": p, "#173474": r ? q : mel(p, "#000000", .14), "#3f74ff": r ? mel(p, "#ffffff", .3) : q, "#0f2659": p === "#ffffff" ? q : p };
  },
  logo(src, fait) { const i = this.logos[src] = this.logos[src] || Object.assign(new Image(), { src }); if (i.complete && i.width) return i; i.addEventListener("load", fait, { once: true }); },
  /* renvoie [stade, foule], prêts à dessiner */
  compose(club, fait) {
    if (club === "Nini FC") return [this.im["stade-px"], this.im["foule-px"]];
    const c = CLUBS[club], T = Theme.m, [s, x] = this.peint(this.im["stade-vide"], T), [f] = this.peint(this.im["foule-vide"], this.tribune(club)), CXS = 200;
    const maj = t => t.toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    /* enseigne du toit */
    const t = maj(c ? STADES[club] : "La ligue"), l = Px.large(t), a = CXS - (l >> 1); x.fillStyle = bleu("#0a1a45"); x.fillRect(a - 4, 62, l + 9, 13);
    for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1], [0, 2], [1, 1], [-1, 1]]) Px.texte(x, t, a + i, 65 + j, bleu("#2350d8")); Px.texte(x, t, a, 65, "#ffffff");
    /* grand panneau : écusson et nom sur deux lignes */
    if (c) {
      const i = this.logo(c.l, fait); if (i) x.drawImage(i, CXS - 47 + (33 - i.width >> 1), 90 + (29 - i.height >> 1));
      const m = maj(club).split(" "), g = Math.max(...m.map(y => Px.large(y))), d = CXS + 18 - (g >> 1); m.forEach((y, k) => Px.texte(x, y, d + (g - Px.large(y) >> 1), 95 + k * 11, "#ffffff"));
    } else ["MILLONARIOS", "GORDOS"].forEach((y, k) => Px.texte(x, y, CXS - (Px.large(y) >> 1), 95 + k * 11, k ? "#ffd23d" : "#ffffff"));
    /* bannières : l'initiale du club */
    if (c) for (const [u, v] of [[107, 112], [283, 112], [76, 104], [314, 104], [40, 108], [350, 108]]) Px.texte(x, c.s[0], u + (11 - Px.large(c.s[0]) >> 1), v + 5, "#ffffff");
    return [s, f];
  }
};

/* ---------- Visages ----------
   Ceux de Nini FC sont dans LOOK_NINI (jeu.js). Les autres sont décrits ici en quatre signes, d'après les portraits d'EA FC regardés le 24 décembre 2026 :
   - teint, de 0 (très clair) à 7 (très foncé) ;
   - cheveux : 0 noir, 1 brun foncé, 2 brun, 3 châtain, 4 blond, 5 platine, 6 gris clair, 7 brun à mèches blondes, 8 blond foncé ;
   - coupe : voir COUPES ;
   - barbe : - aucune, s de trois jours, b pleine, m moustache et bouc, f fine moustache, c petit bouc léger ; en majuscule, elle reste brune sous des cheveux décolorés.
   Sans portrait chez EA, donc d'après une photo envoyée par Axel : Diomande, G. Martín, Canales, Zabiri, Sangaré, Á. Pérez.
   Un nom absent de la liste reçoit un visage tiré au sort, toujours le même. */
const TRAITS = Object.fromEntries(`
Vlachodimos 12c-, Agoumé 70b-, R. Vargas 22Bm, J. Iglesias 02cs, Is. Romero 10fb, Suazo 20rs,
Dmitrovic 02xb, Cabrera 12wb, R. Fernández 11gs, El Hilali 10Bm, Expósito 11nb, Fortuño 03c-,
Paredes 01nb, Berchiche 10gs, Vivian 01ns, Unai Simón 03cb, Laporte 12cb, Sancet 10bm,
I. Williams 60nb, Rüdiger 50rb, Tchouaméni 60bs, Mbappé 31r-, Courtois 00gs, Lunin 03c-,
Bellingham 30b-, Huijsen 03f-, Valverde 01gs, Konaté 60rs, Cucurella 01lb,
Vinícius Jr 60b-, Güler 01f-, Camavinga 60ts, Rodrygo 30g-, Le Normand 02m-, Llorente 17w-,
Lemar 40bb, Simeone 03g-, Alvarez 02g-, Grimaldo 15cM, Cardoso 00fs, Lee Kang-In 01p-,
Baena 01nb, Pubill 10f-, Hancko 10rb, C. Romero 10cb, Lookman 50ds, Rodri 10cs,
F. López 03c-, Cancelo 10cs, Balde 50b-, De Jong 04m-, Olmo 08c-,
Yamal 30B-, Joan García 01fb, Cubarsí 11f-, Eric García 02cb, Gordon 04m-, Koundé 30dm,
Pedri 02m-, Raphinha 20bm, Adeyemi 40As, M. Roca 02f-, Fran García 02f-, Valles 10gb,
Natan 30rm, Ruibal 16cS, Bellerín 02pm, Fornals 12cb, Isco 10kb, Antony 20rm,
Cucho 30c-, Unai López 02cb, Ratiu 01fm, Camello 01w-, Á. García 11gm, Soriano 17Bm,
Aubameyang 30rs, Parreño 12nb, Quagliata 11km, Vicente 12c-,
Óskarsson 05c-, Guedes 10wb, Remiro 02cb, Soler 10gb, Kubo 17f-, Oyarzabal 01f-,
Pacheco 02m-, Turrientes 02c-, Aramburu 12p-, Sucic 03m-, Rosier 30qb, Diego Rico 00gs,
Budimir 12m-, Rubén García 01wb, Herrera 01gs, Gayà 01gb, Guerra 02ws, Danjuma 30rb,
Copete 11gs, Pépé 60rs, Mikautadze 10rb, P. Gueye 60n-, Cardona 11c-, Moleiro 00f-,
G. Moreno 12gs, Gulácsi 02rb, Luiz Júnior 30rm, Satriano 10c-, Mojica 30Am, Brugué 10n-,
Etta Eyong 70b-, I. Romero 02nm, B. Iglesias 10gb, Boyé 07B-,
T. Martínez 02gs, A. Martínez 02m-, Fofana 60rb, G. Jesus 30bm, Livakovic 01c-, Zaragoza 26fM, F. Correia 40B-,
Diomande 60vf, G. Martín 11j-, Canales 12ob, Zabiri 25eM, Sangaré 50hc, Á. Pérez 10i-`
  .split(",").map(x => x.trim()).filter(Boolean).map(x => [x.slice(0, -5), x.slice(-4)]));
const TEINTS = ["#f1c7a3", "#e4b08a", "#d2996c", "#b98357", "#9c6641", "#855435", "#6b4029", "#54321f"];
/* x chauve, r rasée, c courte, n haute et dégradée, g coiffée en arrière, m mèche sur le front, j frange épaisse sur le côté, tempes courtes et gros sourcils, f frange courte, p mi-longue avec raie, w ondulée, o en bataille au front dégagé,
   b petites boucles, i boucles épaisses, côtés courts et gros sourcils, e boucles décolorées à racines et côtés bruns, B grosses boucles, h afro courte et haute au front dégagé, A grande afro, l longue et bouclée, k longue et lisse, d longues tresses, t tresses attachées, v tresses tirées en arrière à pointes claires, q tresses plaquées */
const COUPES = {
  x: { ep: 0, ht: 0, fa: 1 }, r: { ep: .1, ht: .3, fa: 1 }, c: { ep: .4, ht: .9 }, n: { ep: .3, ht: 2, fa: 1 }, g: { ep: .5, ht: 1.7 }, m: { ep: .7, ht: 1.9, mc: 1 }, j: { ep: .6, ht: 2.2, fa: 1, mc: 1, sg: .4 }, o: { ep: .7, ht: 2, bo: .9, fh: 1 }, i: { ep: .8, ht: 2.2, bo: 1.5, fa: 1, fh: 1, sg: .4 }, h: { ep: .8, ht: 2.8, bo: 1.3, fa: 1, fh: 1 }, e: { ep: .6, ht: 2, bo: 1.3, fa: 1, fh: 1, sg: .3, cs: "#2a1a10" }, f: { ep: .4, ht: 1.4, fa: 1, fr: 1 },
  p: { ep: 1.2, ht: 1.6, nu: 1.2, rd: 1 }, w: { ep: 1, ht: 1.8, bo: 1.6 }, b: { ep: .4, ht: 1.4, bo: 1.2, fa: 1 }, B: { ep: 1.2, ht: 2.8, bo: 2, fa: 1 }, A: { ep: 3.4, ht: 2.6, bo: 2.6 },
  l: { ep: 2.6, ht: 1.4, bo: 2.5, nu: 5 }, k: { ep: .7, ht: 1.1, nu: 2.4 }, d: { ep: .8, ht: 1.4, bo: 1, locks: 4 }, t: { ep: .2, ht: 2.6, bo: 1.3, fa: 1, locks: 1 }, v: { ep: .2, ht: 1, fa: 1, locks: 3, lg: 2, fh: 1 }, q: { ep: .3, ht: .7, fa: 1 }
};
const CHEVEUX = [["#17110d", "#392b24"], ["#2a1a10", "#4c3324"], ["#4a2f1c", "#70492e"], ["#6d4a2c", "#96683f"], ["#c79a55", "#e6c283"], ["#dccb98", "#f3ebcb"], ["#a9a59d", "#d8d5ce"], ["#4a301d", "#bd8f50"], ["#8a683e", "#b8935c"]];
function visage(club, nom) {
  const r = alea(club + nom); r(); let t = TRAITS[nom.replace("\u00a0", " ")];
  if (!t) { const s = Math.floor(r() ** 1.4 * 8); t = `${s}${s > 3 ? 0 : Math.floor(r() * 4)}${"rcngfmwb"[Math.floor(r() * 8)]}${"-bs-m"[Math.floor(r() * 5)]}`; }
  const [s, h, c, ba] = t, k = COUPES[c], g = CHEVEUX[+h], sk = TEINTS[+s], v = () => .95 + r() * .1, sombre = ba !== ba.toLowerCase() ? "#2a1a10" : g[0];
  const tatoue = ["Rubén García", "Antony", "Rosier"].includes(nom.replace("\u00a0", " ")) ? 2 : (r(), r(), r()) < .2 ? [-1, 1, 2][Math.floor(r() * 3)] : 0;
  const f = VISAGES[nom.replace("\u00a0", " ")]; if (f) { const k = COUPES[f.coupe], b = (f.barbe[0] || "") + "", d = +b[1] || 0; return { ...k, face: f, sk: f.sk, hc: f.hc, bc: f.cb, me: f.tx === "r" ? undefined : f.me, ba: !d ? "" : "bljt".includes(b[0]) ? d > 3 ? "b" : "s" : b[0] === "M" ? "f" : b[0], pointe: f.me, ta: tatoue }; }
  return { ...k, sk, hc: c === "x" ? sk : g[0], bc: sombre, me: "xr".includes(c) ? undefined : c === "e" ? "#5a3d26" : "qv".includes(c) ? mel(g[0], sk, .55) : g[1], ba: ba === "-" ? "" : ba.toLowerCase(), pointe: c === "t" ? "#c79a55" : c === "v" ? "#8f7350" : g[0], ht: +(k.ht * v()).toFixed(2), ep: +(k.ep * v()).toFixed(2), ta: tatoue };
}
