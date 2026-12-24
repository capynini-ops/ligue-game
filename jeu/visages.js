/* Visages dessinés un par un d'après les portraits d'EA FC (regardés, jamais copiés).
   Une ligne par joueur : nom | peau cheveux mèches | texture dégradé sourcils barbe | dessus | dessous | coupe
   - texture des mèches : b boucles, m mèches tombantes, a coiffé en arrière, p pointes, t tresses plaquées, r aucune ;
   - dégradé des tempes : 0 aucun à 4 très foncé ;
   - sourcils : 0 clairs, 1 normaux, 2 larges, 3 larges et foncés ;
   - barbe : une ou plusieurs paires forme + densité (1 à 9), couleur après « / » si elle diffère des cheveux.
     formes : b pleine, l longue, j collier et moustache, t collier sans moustache, m moustache et bouc, M grosse moustache, f fine moustache, c menton ;
   - un 5e réglage, facultatif : longueur des cheveux dans la nuque, visibles sous les oreilles ;
   - dessus et dessous : contour des cheveux colonne par colonne, de l'oreille gauche vers le milieu (8 signes, l'autre côté en miroir) ou d'une oreille à l'autre (16 signes).
     Le chiffre est la hauteur au-dessus du centre du visage (sourcils à 2, sommet du crâne à 6), a, b, c... descendent sous le centre, - laisse la colonne vide.
   - coupe : une lettre de COUPES (clubs.js), pour le profil et le dos. */
const VISAGES = Object.fromEntries(`
Joan García | #dba47e #1b1411 #3a2c25 | r 3 1 b3/#6b4a33 | --467788 | --235556 | r
Unai Simón | #dfa079 #2b2019 #54432f | p 3 2 b5/#6b4a30 | --577788 | --234555 | n
Laporte | #e9b497 #1e1613 #3d2f29 | p 2 1 b6 | -5688989 | -1235454 | c
Cubarsí | #e2ae88 #33241a #54402f | b 3 3 0 | -5789999 | -1134444 | m
Pacheco | #e6b592 #35251b #5c4533 | b 3 1 c2 | --5789998899985-- | --2344445444432-- | m
Eric García | #dca680 #211814 #44342a | a 0 1 b7 | -578899a99988775- | -b13555666655311b | g
Cardona | #dca57c #16100e #3b2f2a | a 0 2 0 | --678999a9998876- | -a-3566666543a1a- | g
Bellerín | #e3b18d #211813 #46352a | b 0 1 b2M8 | 579aaaba | ihfb1343 | l
Fornals | #d59d72 #17110e #3e312a | b 1 2 j8 | -56899a9baaa9976 | -a13445566654331 | b
Turrientes | #edb698 #2a1d16 #4d392b | m 3 0 0 | --578888 | --234555 | r
Moleiro | #e3b28c #14100e #322925 | r 3 3 0 | -5788999 | -1234444 | n
Rubén García | #e6b592 #17110f #3e322c | b 0 1 j5M8c7 | 5789999a | aa135555 | w
Expósito | #e4af8c #2b1e17 #523d2e | a 1 1 b3m6 | -5678899 | -a135556 | g
Zaragoza | #dba47c #1c1512 #3a2e27 | r 3 1 f7c2 | --677788 | --134444 | r
Camello | #dd9a6c #1d1511 #3d2e25 | r 0 1 0 | -5789999 | -aa24554 | c
Gordon | #f0b9a0 #a56f40 #d6a469 | b 0 0 0 3 | 67899a9999a9a986 | ba11345777643aab | w
G. Moreno | #d9a880 #15100e #3a302b | a 0 1 t1 | -67889abc9998876 | -a13555666655311 | g
B. Iglesias | #dfaa86 #2a1f1a #2a1f1a | r 3 1 l8 | --456777 | --135665 | r
Courtois | #dea37f #16110f #3a302b | a 0 1 j5M6c7/#4a3426 | -67889999998876- | -a123445555431a- | g
Lunin | #dc9f78 #5b4330 #82654a | p 2 1 0 | --567889998765-- | --334555 | n
Rosier | #b9825c #17120f #7d5a42 | t 3 1 f7c9 | -5678888 | -3345555 | q
Gayà | #ebbd9e #3d2c20 #64503c | a 2 1 j4M6c8 | --567889999876-- | --335556665533-- | g
A. Martínez | #ecc3a8 #221a17 #463a34 | b 3 1 c2 | --678888 | --345554 | m
Fran García | #e2ab88 #2b1e17 #54402f | m 0 1 0 | 678aabb9bbaaa987 | -a133567776531a- | p
Diego Rico | #e6b18d #1a1614 #403731 | a 1 1 b6 | --567888999886-- | --235666666643-- | n
F. López | #ebb491 #8d5f34 #dba95c | b 1 1 0 | -6789999 | -1234544 | b
Bellingham | #b97f56 #15110f #332a25 | b 3 1 f3 | -5789aaa | -1235666 | b
Pépé | #6d442e #1d1512 #1d1512 | r 1 0 f4c9 | --456777 | --345666 | r
R. Vargas | #dda581 #15110f #362c27 | b 2 1 f3c6/#4a3022 | -689aabb | -0135666 | b
Guerra | #ebbd9f #4a3525 #7d6048 | m 0 0 0 3 | 6789aaaa | -a114333 | w
Budimir | #ecbd9f #191513 #453c37 | m 3 1 0 | --789aba998887-- | --234556665532-- | m
Mikautadze | #dba57f #1d1815 #86786a | b 3 1 M7c9 | --678999998876-- | --123455 | b
Alvarez | #e9b797 #4a3426 #74583f | b 1 1 f6c5t3 | -8899aaaaaaaa99- | -11455666655431- | w
Aubameyang | #a87350 #14100e #30251f | b 0 0 j9b8 | 789aaabb | -a015666 | B
Danjuma | #b98362 #241c18 #3d312a | r 0 1 l8f3 | -6789999 | -0135666 | c
`.split("\n").map(l => l.split("|").map(x => x.trim())).filter(l => l.length > 4).map(([n, a, b, h, d, coupe]) => {
  const [sk, hc, me] = a.split(" "), [tx, fd, so, ba, nq] = b.split(" "), [poils, cb] = ba.split("/"), miroir = s => s.length < 16 ? s + [...s].reverse().join("") : s, haut = v => v === "-" ? null : isNaN(v) ? v.charCodeAt(0) - 96 : -v;
  return [n, { coupe, sk, hc, me, tx, fd: +fd, so: +so, barbe: poils === "0" ? [] : poils.match(/../g), cb: cb || hc, nq: +nq || 0, haut: [...miroir(h)].map(v => v === "-" ? null : isNaN(v) ? -(v.charCodeAt(0) - 87) : -v), bas: [...miroir(d)].map(haut) }];
}));
const BARBES = {
  b: ["x..........x", "xx..xxxx..xx", ".xxxx..xxxx.", "..xxxxxxxx..", "...xxxxxx..."],
  l: ["x..........x", "xx..xxxx..xx", "xxxxx..xxxxx", ".xxxxxxxxxx.", "..xxxxxxxx..", "..xxxxxxxx..", "...xxxxxx..."],
  j: ["x..........x", "x...xxxx...x", ".x.x....x.x.", "..xx.xx.xx..", "...xxxxxx..."],
  t: ["x..........x", "x..........x", ".xx......xx.", "..xx.xx.xx..", "...xxxxxx..."],
  m: ["", "....xxxx....", "...x....x...", ".....xx.....", "....xxxx...."],
  M: ["", "...xxxxxx...", "...x....x..."], f: ["", "....xxxx...."], c: ["", "", "", ".....xx.....", "....xxxx...."]
};
/* le visage de face, case par case ; x, y : centre du visage */
function face(c, l, x, y, px) {
  const f = l.face, q = (i, j, w, h, k) => { c.fillStyle = k; c.fillRect(x + i, y + j, w, h); };
  for (let j = 3; j < 3 + f.nq; j++) for (const i of j > 4 ? [-7, -6, -5, 4, 5, 6] : [-7, -6, 5, 6]) q(i, j, 1, 1, (i * 3 + j * 5 + 90) % 7 ? f.hc : f.me);
  /* barbe */
  for (const [t, d] of f.barbe) (BARBES[t] || []).forEach((r, j) => [...r].forEach((v, i) => v === "x" && q(i - 6, j + 1, 1, 1, mel(f.sk, f.cb, .1 + d * .1))));
  q(-1, 3, 2, 1, "#9c4f40");
  /* tempes dégradées */
  if (f.fd) for (const i of [2, 3, 12, 13]) { const b = f.bas[i], bord = i === 2 || i === 13; if (b === null) continue; for (let j = b; j < (bord ? 0 : b + 1); j++) q(i - 8, j, 1, 1, mel(f.sk, f.hc, Math.max(.15, f.fd * .2 - (j - b) * .08))); }
  /* cheveux et mèches */
  for (let i = 0; i < 16; i++) { const h = f.haut[i], b = f.bas[i]; if (h === null) continue; const crane = -[0, 0, 3, 4, 5, 6, 6, 6][i < 8 ? i : 15 - i], fin = b === null ? h + 2 : i > 1 && i < 14 ? Math.max(b, crane) : b; q(i - 8, h, 1, fin - h, f.hc);
    for (let j = h; j < fin; j++) { const m = f.tx === "b" ? (i * 5 + j * 3 + 90) % 7 === 0 || (i * 3 + j * 7 + 90) % 11 === 0 : f.tx === "m" ? i % 3 === 1 && j > h && j < h + 4 : f.tx === "a" ? (i + j * (i < 8 ? 1 : -1) + 60) % 4 === 0 && j > h && j < -3 : f.tx === "t" ? (i === 7 || i === 8 ? i === 7 : (i < 8 ? i - j : i + j + 1) % 3 === 0) && j > h - 1 : f.tx === "p" ? j === h + (i % 2) && i % 3 !== 0 : false; if (m) q(i - 8, j, 1, 1, f.me); } }
  if (px) return;
  /* sourcils et yeux */
  const s = mel(f.sk, f.hc, [.45, .8, .85, 1][f.so]), w = f.so > 1 ? 3 : 2; q(-4, -2, w, 1, s); q(4 - w, -2, w, 1, s); q(-3, -1, 1, 2, "#17110e"); q(2, -1, 1, 2, "#17110e");
}
