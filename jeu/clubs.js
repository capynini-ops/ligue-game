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
   Ceux de Nini FC sont dans LOOK (jeu.js). Les autres sont créés ici : teint, cheveux, coupe et barbe d'après la liste, le détail tiré au sort,
   toujours le même pour un joueur donné. Un nom absent de la liste reçoit un visage entièrement tiré au sort.
   teint 0 à 3 ; cheveux 0 noir, 1 brun foncé, 2 brun, 3 châtain, 4 blond ;
   coupe r rasée, c courte, m mèche, n dégradé haut, b boucles, a volume, l longue, d locks ; barbe - s b m comme dans LOOK */
const TRAITS = Object.fromEntries(`
Vlachodimos 01cs, Dmitrovic 01cb, Cabrera 01cb, Paredes 01c-, Rüdiger 30rb, Le Normand 02ms, Llorente 03mb, Rodri 02c-, Koke 01cs, M. Roca 01ms, Unai López 01cs, Tchouaméni 30nm, Soriano 01c-, Vicente 01cb, Lemar 30as, Mbappé 20r-, Simeone 11c-, R. Fernández 01ms, Óskarsson 04m-,
Agoumé 30ns, Sierra 01c-, Requena 02c-,
Courtois 01ms, Lunin 02c-, Rosier 20nm, Gayà 01cs, A. Martínez 02m-, Fran García 01c-, Diego Rico 01cb, F. López 01m-, Bellingham 20n-, Pépé 30rb, Diomande 30b-, R. Vargas 20b-, Guerra 02m-, Budimir 01mb, Mikautadze 00cb, Alvarez 01c-, Aubameyang 20rs, Danjuma 20bs,
Valles 01cs, Parreño 01cb, Huijsen 03b-, Natan 20rm, Grimaldo 01cb, Ratiu 02c-, Berchiche 01rb, El Hilali 10b-, P. Gueye 30rm, Fofana 30rs, Valverde 02c-, Cardoso 10bs, Canales 03mb, Ruibal 01cb, G. Jesus 20rs, Guedes 10cs, Satriano 01ms, Brugué 01ms,
Remiro 01cs, Livakovic 01cs, G. Martín 01m-, Konaté 30rb, Vivian 01cs, Cancelo 10cb, Cucurella 01ls, Mojica 20r-, Balde 30b-, De Jong 04m-, Lee Kang-In 00m-, Olmo 02cs, Soler 01ms, Kubo 00m-, Yamal 20b-, Oyarzabal 01c-, Vinícius Jr 30r-, Etta Eyong 30r-,
Joan García 01cs, Unai Simón 01cb, Laporte 01mb, Cubarsí 02m-, Pacheco 01cs, Eric García 01c-, Cardona 01ms, Bellerín 11lm, Fornals 01cb, Turrientes 02c-, Moleiro 10c-, Rubén García 01mb, Expósito 02mb, Zaragoza 01c-, Camello 03ms, Gordon 04m-, G. Moreno 01cb, B. Iglesias 01cb,
Fortuño 01c-, Herrera 01cb, Copete 01cb, Quagliata 01cs, J. Iglesias 01cs, Sangaré 30n-, Aramburu 10cs, Güler 01m-, Baena 01cs, Isco 10cb, Antony 20rs, Á. García 01cs, Á. Pérez 01c-, Zabiri 10b-, I. Romero 01m-, Is. Romero 01cs, Cucho 10cs, Boyé 01mb,
Gulácsi 01cb, Luiz Júnior 20rs, Pubill 02m-, Hancko 03ms, C. Romero 01rb, Suazo 10cb, Koundé 30d-, Pedri 01cs, Camavinga 30d-, Sucic 02m-, F. Correia 01cs, Sancet 02ms, Raphinha 10bs, T. Martínez 01cb, Adeyemi 20r-, I. Williams 30rs, Lookman 30bs, Rodrygo 20n-`
  .split(",").map(x => x.trim()).filter(Boolean).map(x => [x.slice(0, -5), x.slice(-4)]));
const COUPES = { r: { ep: .1, ht: .3, fa: 1 }, c: { ep: .4, ht: .9 }, m: { ep: .7, ht: 2, mc: 1 }, n: { ep: .3, ht: 2.2, fa: 1 }, b: { ep: .8, ht: 2, bo: 1.7, fa: 1 }, a: { ep: 1.8, ht: 1.3, bo: 1.6 }, l: { ep: 1.4, ht: 1.2, bo: 2, nu: 4.6 }, d: { ep: 1, ht: 1.4, bo: 1.2, nu: 2.6 } };
const CHEVEUX = [["#17110d", "#392b24"], ["#2a1a10", "#4c3324"], ["#4a2f1c", "#70492e"], ["#6d4a2c", "#96683f"], ["#c79a55", "#e6c283"]];
function visage(club, nom) {
  const r = alea(club + nom); r(); let t = TRAITS[nom.replace("\u00a0", " ")];
  if (!t) { const s = Math.floor(r() ** 1.4 * 4); t = `${s}${s === 3 ? 0 : Math.floor(r() * 5)}${"rcmnbc"[Math.floor(r() * 6)]}${"-bs-m"[Math.floor(r() * 5)]}`; }
  const [s, h, c, ba] = t, k = COUPES[c], g = CHEVEUX[+h], v = +s, w = r() * .3; /* un peu de variété dans le teint et le volume */
  return { ...k, sk: mel(PEAU[v], PEAU[v ? v - 1 : 1], w * (v ? 1 : .6)), hc: g[0], me: c === "r" ? undefined : g[1], ba: ba === "-" ? "" : ba, ht: +(k.ht * (.85 + r() * .35)).toFixed(2), ep: +(k.ep * (.85 + r() * .35)).toFixed(2), ta: r() < .22 ? [-1, 1, 2][Math.floor(r() * 3)] : 0 };
}
