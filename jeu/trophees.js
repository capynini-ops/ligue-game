/* Les deux trophées du jeu et la cérémonie de remise.
   trophee("coupe", couleurs du club) : coupe dorée à deux anses, avec ses rubans. trophee("championnat") : trophée argenté, ballon tenu par des griffes et lauriers dorés. */
const TROPHEES = {}, TW = 40, TH = 54;
/* z : taille, pour le redessiner net en plus petit dans les mains des joueurs */
function dessinTrophee(genre, cols = ["#2350d8", "#ffffff"], z = 1) {
  const cle = genre + z + (genre === "coupe" ? cols.join() : ""); if (TROPHEES[cle]) return TROPHEES[cle]; const A = Affiche, G = A.grille(Math.ceil(TW * z), Math.ceil(TH * z)), f = (q, c, si) => A.poly(G, q.map(([a, b]) => [a * z, b * z]), c, si), sym = (q, c, si) => { f(q.map(([a, b]) => [20 + a, b]), c, si); f(q.map(([a, b]) => [20 - a, b]), c, si); }, e = (x, y, a, b, c, si) => A.ell(G, x * z, y * z, a * z, b * z, c, si);
  /* 1 clair, 2 base, 3 ombre, 4 reflet, 5 socle, 6 socle clair, 7 contour, 8 et 9 accents, 10 et 11 ballon */
  if (genre === "coupe") {
    for (const s of [-1, 1]) { const x = a => 20 + a * s; for (const [r, c] of [[0, 3], [1, 2]]) f([[x(10), 11 + r], [x(17), 9 + r], [x(19.4 - r), 13], [x(18 - r), 21], [x(12), 28 - r], [x(7), 29 - r], [x(7), 26 + r], [x(12), 24.6 + r], [x(15.4 + r * .4), 19], [x(16.2 + r * .3), 13.4], [x(14.6), 12 + r * .4], [x(10), 14]], c); }
    f([[8, 7], [32, 7], [31.4, 17], [28.6, 25], [24, 30.5], [16, 30.5], [11.4, 25], [8.6, 17]], 2); f([[25.5, 9], [32, 9], [31.4, 17], [28.6, 25], [24, 30.5], [20.5, 30.5], [25, 23]], 3, 1); f([[11, 10], [14, 10], [14.6, 19], [17, 26], [14.6, 25], [11.6, 18]], 4, 1); f([[14, 10], [16, 10], [16.8, 19], [19, 27], [17, 26], [14.6, 19]], 1, 1);
    f([[7, 5], [33, 5], [33, 9], [7, 9]], 1); f([[24, 5], [33, 5], [33, 9], [24, 9]], 2, 1); f([[8, 8], [32, 8], [32, 9], [8, 9]], 3, 1);
    f([[17.6, 30], [22.4, 30], [21.6, 34], [24, 36], [21.4, 38], [22.6, 42], [17.4, 42], [18.6, 38], [16, 36], [18.4, 34]], 2); f([[20.6, 30], [22.4, 30], [21.6, 34], [24, 36], [21.4, 38], [22.6, 42], [20.6, 42]], 3, 1);
    const et = []; for (let i = 0; i < 10; i++) { const a = -1.571 + i * .628, r = i % 2 ? 2.1 : 5; et.push([20 + Math.cos(a) * r, 18 + Math.sin(a) * r]); } f(et, 8);
    f([[13, 42], [27, 42], [28, 45], [12, 45]], 1); f([[11, 45], [29, 45], [30, 53], [10, 53]], 5); f([[14, 47], [26, 47], [26, 51], [14, 51]], 6); for (const [s, c] of [[-1, 8], [1, 9]]) { const x = a => 20 + a * s; f([[x(15), 25], [x(18), 23], [x(19), 34], [x(18), 41], [x(16), 38.6], [x(13.6), 40], [x(15), 33]], c); }
  } else {
    sym([[0, 17], [5, 17], [4.4, 22], [2.8, 28], [3.6, 34], [7.4, 41], [0, 41]], 2); f([[21.5, 17], [25, 17], [24.4, 22], [22.8, 28], [23.6, 34], [27.4, 41], [22.6, 41], [21, 32]], 3, 1); f([[16, 18], [17.6, 18], [18, 24], [18.2, 29], [17.4, 35], [15.4, 40], [14.4, 40], [16.8, 33], [17.4, 27]], 4, 1);
    for (let i = 0; i < 5; i++) f([[13, 21 + i * 5], [27, 17.6 + i * 5], [27, 18.8 + i * 5], [13, 22.2 + i * 5]], 1, 1);
    sym([[0, 15], [7, 15], [7.4, 18], [0, 18]], 8); sym([[0, 39], [9, 39], [10, 42], [0, 42]], 8); for (const s of [-1, 0, 1]) f([[20 + s * 5.6 - 1, 16], [20 + s * 5.6 + 1, 16], [20 + s * 8.4 + 1, 10], [20 + s * 8.4 - .4, 10]], 8);
    e(20, 8.4, 7.6, 7.6, 10); f([[20, 5.4], [23, 7.6], [21.9, 11], [18.1, 11], [17, 7.6]], 11, 1); for (const a of [-1.571, -.314, .942, 2.199, 3.456]) e(20 + Math.cos(a) * 7.4, 8.4 + Math.sin(a) * 7.4, 2.5, 2.5, 11, 1); e(16.6, 5, 1.5, 1.2, 4, 1);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = 1.25 - i * .36, x = 20 + s * (4 + Math.cos(a) * 11), y = 28 + Math.sin(a) * 13; f([[x, y + 2.6], [x + s * 3.2, y - .4], [x + s * 2.6, y - 4], [x - s * .6, y - 1.4]], i % 2 ? 8 : 9); }
    f([[9, 42], [31, 42], [32, 46], [8, 46]], 1); f([[8, 45], [32, 45], [33, 53], [7, 53]], 5); f([[13, 47], [27, 47], [27, 51], [13, 51]], 6);
  }
  A.contour(G, 7); const h = l => [0, ...l.map(A.rvb)]; return TROPHEES[cle] = A.rendu(G, genre === "coupe" ? h(["#ffe98a", "#ffc933", "#d28a17", "#fffbe0", "#4a2a14", "#ffd76a", "#2a1604", cols[0], cols[1] === cols[0] ? "#ffffff" : cols[1]]) : h(["#eef4ff", "#c3d0e6", "#7c8cad", "#ffffff", "#14203f", "#ffd76a", "#0a1024", "#ffc933", "#ffe98a", "#f6f9ff", "#1d2742"]));
}
/* deux couleurs du club, la première bien visible de nuit */
const porteCouleurs = c => c === "Nini FC" ? ["#2350d8", "#ffffff"] : CLUBS[c].c;
const trophee = (genre = "coupe") => dessinTrophee(genre, CLUBS[E.club || "Nini FC"].c).toDataURL();

/* ---------- Remise du trophée ---------- */
/* L'équipe est sur l'estrade. Le héros prend le trophée, le soulève, puis chaque coéquipier le soulève à son tour.
   Toute la scène dépend du temps t, en secondes : rejouable et testable image par image. */
const Ceremonie = {
  PRISE: 1.1, LEVEE: 2.5, TOUR: 1.9, id: 0, t: 0,
  /* genre : coupe ou championnat ; suite : fonction appelée quand on continue */
  ouvre(genre, suite) {
    cancelAnimationFrame(this.id);
    const o = $("cer"), club = E.club, n = M.notes(0), g = p => (n.find(x => x.n === p.n) || {}).note || 0, l = M.P.filter(p => !p.t), h = M.heros && !M.heros.t ? M.heros : [...l].sort((a, b) => g(b) - g(a))[0];
    this.l = [h, ...l.filter(p => p !== h)].map(p => ({ src: p, look: looks[0][p.i], kit: p.role === "G" ? KITS.gardien : kits[0] })); this.genre = genre; this.t = 0; this.conf = []; this.feux = []; this.leve = false; this.dernier = 0;
    this.cols = porteCouleurs(club); this.tr = dessinTrophee(genre, CLUBS[club].c, Math.max(.5, Math.min(1, .72 * Px.K))); this.bl = new Image(); this.bl.src = CLUBS[club].l;
    o.innerHTML = `<canvas id="cerC" role="img" aria-label="${club} reçoit ${genre === "coupe" ? "la coupe" : "le trophée de champion"}"></canvas><div id="cerT"><span>${genre === "coupe" ? "Coupe Millonarios Gordos" : "Championnat Millonarios Gordos"}</span><h2 class="gt v">${genre === "coupe" ? "Vainqueur" : "Champion"}</h2><p>${club}</p></div><button class="cta" id="cerB" type="button">Continuer</button>`;
    o.className = ""; o.hidden = false; $("ov").hidden = true; pauseOn = true; this.mesure(); this.decor();
    const ferme = () => { cancelAnimationFrame(this.id); this.id = 0; o.hidden = true; o.innerHTML = ""; Son.baisse(true); suite(); }; $("cerB").onclick = ferme; $("cerC").onclick = () => { if (this.t < this.LEVEE - .1) this.t = this.LEVEE - .1; };
    Son.baisse(false); Son.musique("VAMOS", true); if (calme) this.t = this.LEVEE + .6; let av = performance.now(); const pas = m => { const dt = Math.min(.05, (m - av) / 1000); av = m; this.image(dt); if (!$("cer").hidden) this.id = requestAnimationFrame(pas); }; this.id = requestAnimationFrame(pas); this.image(0);
  },
  mesure() { const c = $("cerC"), b = $("match").getBoundingClientRect(), z = Math.max(2, Math.round(Px.P * 2 * Math.min(1.25, Math.max(1, b.width / 420)))), d = V.d; this.c = c; this.w = c.width = Math.ceil(b.width * d / z); this.h = c.height = Math.ceil(b.height * d / z); this.x = c.getContext("2d"); this.x.imageSmoothingEnabled = false; this.sol = Math.round(this.h * .735); this.cx = this.w >> 1; },
  /* public, projecteurs et estrade, dessinés une fois */
  decor() {
    const { w, h, sol, cx } = this, [a, b] = this.cols, al = (g => () => (g = g * 16807 % 2147483647) / 2147483647)(71), calque = () => { const [c, x] = Px.neuve(w, h); return [c, (q, r, l, m, k) => { x.fillStyle = k; x.fillRect(q, r, l, m); }]; };
    const [f, p] = calque(), haut = Math.round(h * .3); for (let y = 0; y < h; y++) p(0, y, w, 1, mel(mel("#050a1c", a, .3), "#050a1c", Math.max(0, 1 - y / haut) * .8)); for (let i = 0; i < 40; i++) p(Math.floor(al() * w), Math.floor(al() * haut * .8), 1, 1, "#aab6e0");
    this.foule = [0, 1].map(k => { const [c, q] = calque(), L = [a, b, a, mel(a, "#000000", .3), "#e9eefc", b]; for (let y = haut, r = 0; y < sol + 6; y += 5, r++) for (let x = -3 + r % 2 * 3; x < w; x += 6) { if (al() < .04 || (al() < .5) !== !k) continue; const o = .5 - (y - haut) / (sol - haut) * .32, X = x + Math.floor(al() * 2), c1 = mel(L[Math.floor(al() * 6)], "#060b20", o), pe = mel(["#f0c29a", "#c98d5d", "#8a5636", "#5b3721"][Math.floor(al() * 4)], "#060b20", o); q(X, y + 3, 5, 4, c1); q(X + 1, y, 3, 3, pe); q(X + 1, y, 3, 1, mel(["#1b120e", "#3b2414", "#a8792f"][Math.floor(al() * 3)], "#060b20", o)); if (al() < .22) { q(X - 1, y - 2, 1, 4, pe); q(X + 5, y - 2, 1, 4, pe); } else if (al() < .09) q(X - 2, y - 3, 9, 2, c1); } return c; });
    const [e, q] = calque(), or = "#ffc933", m1 = Math.min(cx - 2, 74), m2 = Math.min(cx + 4, 92); /* panneau derrière l'équipe, puis deux marches */
    q(0, sol + 16, w, h - sol - 16, mel(a, "#050a1c", .74)); for (let y = sol + 16; y < h; y += 6) q(0, y, w, 1, mel(a, "#050a1c", .66));
    q(cx - m1, sol - 2, m1 * 2, 11, mel(a, "#000000", .15)); q(cx - m1, sol - 2, m1 * 2, 2, or); q(cx - m1, sol + 7, m1 * 2, 2, mel(a, "#000000", .45)); q(cx - m2, sol + 9, m2 * 2, 13, mel(a, "#000000", .32)); q(cx - m2, sol + 9, m2 * 2, 2, or); for (let x = cx - m2 + 5; x < cx + m2 - 3; x += 8) q(x, sol + 15, 3, 3, "#fff3c0");
    /* photographes de dos, au pied de l'estrade */
    for (let X = -4, i = 0; X < w; X += 13 + Math.floor(al() * 5), i++) { const Y = h - 15 - Math.floor(al() * 7) - Math.round(h * .03), k = ["#070b1a", "#0a1022", "#0d142b"][i % 3]; q(X, Y + 8, 14, h, k); q(X + 1, Y + 7, 12, 1, k); q(X + 3, Y, 8, 7, k); q(X + 4, Y - 1, 6, 1, k); if (i % 2) { q(X + 10, Y - 2, 6, 5, k); q(X + 12, Y - 4, 3, 2, k); } }
    this.fond = f; this.est = e;
  },
  image(dt) {
    const { x, w, h, sol, cx, l } = this; this.t += dt; const t = this.t, p = (a, b, c, d, k) => { x.fillStyle = k; x.fillRect(a, b, c, d); }, leve = t >= this.LEVEE, K = Px.K, hp = Math.round(40 * K);
    if (leve && !this.leve) { this.leve = true; $("cer").className = "leve"; Son.jingle("but"); if (!calme) { for (const s of [-1, 1]) for (let i = 0; i < 70; i++) this.conf.push(this.papier(s < 0 ? 0 : w, sol, -s * rnd(20, 95), rnd(-170, -70))); try { navigator.vibrate && navigator.vibrate([80, 60, 80, 60, 220]); } catch {} } }
    x.drawImage(this.fond, 0, 0);
    /* faisceaux des projecteurs */
    if (!calme || leve) for (let i = 0; i < 4; i++) { const a = [-.55, -.2, .2, .55][i] + (calme ? 0 : Math.sin(t * .9 + i * 1.7) * .22), X = w * [.06, .34, .66, .94][i]; x.fillStyle = i % 2 ? "rgba(255,243,192,.09)" : "rgba(190,214,255,.1)"; x.beginPath(); x.moveTo(X - 2, 0); x.lineTo(X + 2, 0); x.lineTo(X - Math.tan(a) * sol + 17, sol); x.lineTo(X - Math.tan(a) * sol - 17, sol); x.fill(); p(Math.round(X) - 3, 0, 6, 2, "#ffffff"); }
    const sa = calme ? 0 : leve ? 3 : 1; this.foule.forEach((f, i) => x.drawImage(f, 0, -Math.round(Math.abs(Math.sin(t * (leve ? 7 : 3) + i * 1.5)) * sa)));
    if (!calme) for (let i = 0; i < (leve ? 5 : 2); i++) { const g = Math.floor(t * 8) * 31 + i * 97, X = g * 7919 % w, Y = Math.round(h * .32) + g * 104729 % Math.max(1, sol - Math.round(h * .32) - 20); p(X - 1, Y, 3, 1, "#ffffff"); p(X, Y - 1, 1, 3, "#ffffff"); } /* flashs des photographes, tout petits */
    /* feux d'artifice */
    if (leve && !calme && t - this.dernier > .75) { this.dernier = t; this.feux.push({ x: rnd(w * .1, w * .9), y: rnd(h * .04, h * .26), t: 0, c: [this.cols[1], "#ffd23d", "#ffffff", mel(this.cols[0], "#ffffff", .35)][Math.floor(Math.random() * 4)] }); }
    for (const f of this.feux) { f.t += dt; const r = 24 * (1 - (1 - Math.min(1, f.t / .8)) ** 3); for (let i = 0; i < 16; i++) for (const q of [1, .62]) { const a = i * .3927 + q; if (f.t < 1.1 - .3 * q) p(Math.round(f.x + Math.cos(a) * r * q), Math.round(f.y + Math.sin(a) * r * q + f.t * f.t * 9), f.t < .5 ? 2 : 1, f.t < .5 ? 2 : 1, f.c); } } this.feux = this.feux.filter(f => f.t < 1.1);
    /* blason au-dessus de l'équipe */
    if (this.bl.complete && this.bl.naturalWidth) { const H2 = Math.round(hp * .95), L2 = Math.round(H2 * this.bl.naturalWidth / this.bl.naturalHeight); x.globalAlpha = .9; x.drawImage(this.bl, cx - (L2 >> 1), sol - Math.round(hp * 3.15), L2, H2); x.globalAlpha = 1; }
    x.drawImage(this.est, 0, 0);
    /* places : trois derrière, deux de chaque côté devant, le porteur du trophée au centre */
    const ec = Math.min(Math.round(21 * K), Math.floor((w - 10) / 5.2)), T = Math.max(0, t - this.LEVEE), tour = calme ? 0 : Math.floor(T / this.TOUR) % l.length, porteur = leve ? tour : 0, P = l.map((j, i) => { const r = (i - porteur + l.length) % l.length; return r === 0 ? [0, 9] : r <= 4 ? [[-1, 1, -2, 2][r - 1] * ec, 3] : [[-.5, .5][r - 5] * ec * 1.9, -Math.round(7 * K)]; });
    /* quand le trophée change de main, les joueurs échangent leur place en douceur */
    l.forEach((j, i) => { j.px = j.px === undefined ? P[i][0] : j.px + (P[i][0] - j.px) * Math.min(1, dt * 9); j.py = j.py === undefined ? P[i][1] : j.py + (P[i][1] - j.py) * Math.min(1, dt * 9); });
    const u = T % this.TOUR, monte = leve ? Math.min(1, Math.max(0, u - (tour || T > this.TOUR ? .35 : 0)) / .28) : 0, pris = t > this.PRISE;
    for (const i of l.map((_, i) => i).sort((a, b) => l[a].py - l[b].py)) {
      const j = l[i], moi = i === porteur, saut = leve && !calme ? moi ? Math.abs(Math.sin(T * 5.2)) * 3 * monte : Math.abs(Math.sin(T * 6 + i * 1.3)) * 5 : 0, pose = moi && pris ? monte > .4 ? "souleve" : "porte" : leve ? ["", "", "ouverts", "", "danse" + Math.floor(t / .21) % 2, "", ""][(i + Math.floor(T / 1.9)) % 7] || null : null;
      const e = { ...j.src, t: 0, pose, peine: null, geste: null, slide: 0, dive: 0, debout: 0, stun: 0, joy: leve && !pose ? 1 : 0, haut: 0, vx: 0, vy: 0, fx: 0, fy: 1, ph: 0 }; Px.neufs = 0; const s = Px.sprite(e, j.kit, j.look), X = cx + Math.round(j.px), Y = sol + Math.round(j.py), ht = Math.round(saut * K);
      x.fillStyle = "rgba(0,0,0,.35)"; x.beginPath(); x.ellipse(X, Y, 8 * K, 2.6 * K, 0, 0, 7); x.fill(); x.drawImage(s, X - s.ox, Y - s.oy - ht);
      if (moi) { const TR = this.tr, a = Math.min(1, Math.max(0, (t - this.PRISE) / .45)), z = 1, L2 = TR.width * z, H2 = TR.height * z, bas = pris ? Y - ht - Math.round((15 + 28.5 * monte) * K) : sol + 12; const yb = pris && !leve ? Math.round(sol + 12 + (bas - sol - 12) * a) : bas; x.drawImage(TR, X - (L2 >> 1), yb - H2, L2, H2); if (pris && monte > .4) for (const q of [-1, 1]) p(X + Math.round(q * 5.6 * K) - 1, yb - 2, 3, 3, j.kit === KITS.gardien ? "#1c2233" : j.look.sk);
        if (!calme) for (let k = 0; k < 3; k++) { const v = (t * 1.3 + k * .37) % 1, gx = X + [-11, 9, 2][k], gy = yb - H2 + [10, 18, 4][k], r = v < .5 ? Math.round(v * 6) : Math.round((1 - v) * 6); if (r > 0) { p(gx - r, gy, r * 2 + 1, 1, "#ffffff"); p(gx, gy - r, 1, r * 2 + 1, "#ffffff"); } } }
    }
    /* confettis */
    if (leve && !calme && this.conf.length < 190) for (let i = 0; i < 2; i++) this.conf.push(this.papier(rnd(0, w), -4, rnd(-12, 12), rnd(10, 30)));
    for (const c of this.conf) { c.t -= dt; c.vy += 75 * dt; c.vx *= 1 - 1.4 * dt; if (c.vy > 42) c.vy = 42; c.x += (c.vx + Math.sin(c.t * 4) * 9) * dt; c.y += c.vy * dt; const k = Math.sin(c.t * c.r) > 0; p(Math.round(c.x), Math.round(c.y), k ? 2 : 1, k ? 1 : 2, c.c); } this.conf = this.conf.filter(c => c.t > 0 && c.y < h);
  },
  papier(x, y, vx, vy) { return { x, y, vx, vy, t: rnd(3, 7), r: rnd(4, 9), c: ["#ffffff", "#ffd23d", this.cols[0], this.cols[1], mel(this.cols[0], "#ffffff", .4)][Math.floor(Math.random() * 5)] }; }
};
