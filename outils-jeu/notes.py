"""Calcule les notes du jeu (joueurs.csv) à partir du relevé MPG et EA FC 27 (releve-mpg-ea.csv).
Usage : python3 outils-jeu/notes.py

Règle, la même pour les 8 équipes :
  note du jeu = note EA FC 27 + ajustement MPG
  ajustement  = 6 x (note moyenne MPG du joueur - moyenne de son poste en Liga), limité à +/- 6,
                puis réduit en proportion si le joueur a débuté moins de la moitié des matchs.
Plafonds, pour qu'aucun joueur ne soit imbattable :
  joueurs de champ : au-delà de 84, chaque point compte pour moitié (maximum 91) ;
  gardiens : arrêts entre 72 et 86, chaque point compte pour moitié au-delà de 80.
Effectifs : 18 joueurs au plus par équipe, les meilleurs d'après la note du jeu, les buts et le temps de jeu réels,
  avec assez de monde à chaque poste.
Gardiens : EA ne donne pas les mêmes critères. Réflexes -> défense, jeu au pied -> passe ;
vitesse (62) et tir (30) sont identiques pour tous, comme dans Nini FC, le jeu."""
import csv, json, os
ICI = os.path.dirname(os.path.abspath(__file__))
# moyennes MPG par poste, joueurs de Liga ayant débuté au moins 25 % des matchs, relevé du 24 décembre 2026
MOY = {"G": 5.378, "D": 5.012, "M": 5.277, "A": 5.190}
# absents d'EA FC 27 : moyenne des cinq défenseurs d'Elche présents dans le jeu
ESTIMES = {"Roy Revivo": (67, 46, 60, 73)}
# Nini FC garde ses numéros et ses tirs spéciaux
NINI = {"Stole Dimitrievski": (1, ""), "Roy Revivo": (2, "eclair"), "Adrià Pedrosa": (3, "banane"), "César Tárrega": (4, "fusee"), "Kike Salas": (5, "fusee"), "Carlos Romero": (12, "feuille"), "Marc Bartra": (15, "fusee"),
        "Alex Berenguer": (10, "feuille"), "Jorge de Frutos": (7, "banane"), "Germán Valera": (8, "banane"), "Pepelu": (6, "feuille"), "Tajon Buchanan": (17, "eclair"), "Moi Gómez": (16, "feuille"), "Dani Requena": (14, "banane"),
        "Nico Williams": (9, "eclair"), "Abde Ezzalzouli": (11, "banane"), "Adrián Niño": (18, "fusee"), "Jonathan David": (20, "fusee")}
COURTS = {"Jorge de Frutos": "De Frutos", "Nico Williams": "Williams Jr", "Abde Ezzalzouli": "Abde", "Carlos Romero": "C. Romero", "Cristian Romero": "C. Romero", "Iván Romero": "I. Romero", "Isaac Romero": "Is. Romero", "Robin Le Normand": "Le Normand",
          "Unai López": "Unai López", "Andrés Castrín": "Castrín", "Fran García": "Fran García", "Diego Rico": "Diego Rico", "Fermín López": "F. López", "Rubén Vargas": "R. Vargas", "Obed Vargas": "O. Vargas", "Pape Gueye": "P. Gueye",
          "Omar El Hilali": "El Hilali", "Pablo García": "P. García", "Arnau Ortiz": "A. Ortiz", "Gabriel Jesus": "G. Jesus", "Fer Niño": "Fer Niño", "Mariano Díaz": "Mariano", "Gerard Martín": "G. Martín", "Antonio Blanco": "Blanco", "Frenkie de Jong": "De Jong",
          "Lee Kang-In": "Lee Kang-In", "Lamine Yamal": "Yamal", "Vinícius Júnior": "Vinícius Jr", "Karl Etta Eyong": "Etta Eyong", "Joan García": "Joan García", "Eric García": "Eric García", "Rubén García": "Rubén García", "Álvaro García": "Á. García",
          "Gerard Moreno": "G. Moreno", "Unai Simón": "Unai Simón", "Bernardo Silva": "Bernardo", "Juan Iglesias": "J. Iglesias", "Borja Iglesias": "B. Iglesias", "Ángel Pérez": "Á. Pérez", "Cucho Hernández": "Cucho", "Luiz Júnior": "Luiz Júnior",
          "Logan Costa": "Logan Costa", "Guido Rodríguez": "G. Rodríguez", "Félix Correia": "F. Correia", "Toni Martínez": "T. Martínez", "Arnau Martínez": "A. Martínez", "Iñaki Williams": "I. Williams", "Marc Roca": "M. Roca", "Roberto Fernández": "R. Fernández", "Dani Olmo": "Olmo"}
# tirs spéciaux choisis à la main (1.10) : les quatre tirs parmi les titulaires de chaque équipe, et au moins deux bons joueurs par tir
CHOIX = {"Nasser Team": {"Llorente": "eclair", "Rüdiger": "fusee", "Simeone": "fusee", "Soriano": "eclair"},
         "Valimches CF": {"Bellingham": "feuille", "Alvarez": "fusee", "Diomande": "eclair", "Mikautadze": "fusee", "R. Vargas": "feuille"},
         "Atlético Jaireone": {"Valverde": "fusee", "Guedes": "eclair", "Grimaldo": "banane"},
         "FC Catalonia": {"Vinícius Jr": "eclair", "Olmo": "fusee", "Cucurella": "eclair", "Lee Kang-In": "banane", "Mojica": "banane"},
         "Olympique Barcelone": {"Gordon": "eclair", "Rubén García": "banane"},
         "Savidan FC": {"Cucho": "fusee"},
         "Kakao FC": {"Raphinha": "fusee", "Sancet": "fusee", "I. Williams": "eclair", "Sucic": "feuille"}}
NUMEROS = {"G": [1, 13, 25, 26], "D": [4, 5, 2, 3, 12, 15, 22, 23, 24], "M": [10, 8, 6, 7, 14, 16, 17, 18, 21, 27, 28], "A": [9, 11, 19, 20, 29, 30, 31, 32, 33, 34]}
borne = lambda v, a, b: max(a, min(b, v))
doux = lambda v, seuil, haut: min(haut, round(seuil + (v - seuil) / 2)) if v > seuil else v
MINI, TAILLE = {"G": 2, "D": 5, "M": 5, "A": 4}, 18

def tir_special(vit, tir, pas):
    """Le point fort du joueur, comparé au niveau courant de la ligue."""
    return max((("eclair", (vit - 77) / 10), ("fusee", (tir - 69) / 11), ("feuille", (pas - 72) / 8), ("banane", ((vit - 77) / 10 + (tir - 69) / 11 + (pas - 72) / 8) / 3 + .45)), key=lambda x: x[1])[0]

L = list(csv.DictReader(open(os.path.join(ICI, "releve-mpg-ea.csv"), encoding="utf8"))); pris = {}
for j in L:
    p = j["poste"] = j["poste_mpg"][0]; titu = int(j["titularisations_pct"])
    brut = 6 * (float(j["note_mpg"]) - MOY[p]) if j["note_mpg"] else 0
    aj = j["aj"] = round(borne(brut, -6, 6) * min(1, titu / 50))
    est = j["nom"] in ESTIMES; j["source"] = "estimé" if est else "EA FC 27"
    a, b, c, d = ESTIMES[j["nom"]] if est else [int(j[f"ea_{i}"]) for i in (1, 2, 3, 4)]
    n = [62, 30, c + aj, d + aj] if p == "G" else [a + aj, b + aj, c + aj, d + aj]
    j["n"] = [62, 30, n[2], max(72, doux(n[3], 80, 86))] if p == "G" else [max(20, doux(v, 84, 91)) for v in n]; j["niveau"] = {"G": j["n"][3], "D": (j["n"][3] * 2 + j["n"][0] + j["n"][2]) / 4, "M": sum(j["n"]) / 4, "A": (j["n"][0] + j["n"][1] * 2 + j["n"][2]) / 4}[p]
    j["special"] = "" if p == "G" else CHOIX.get(j["equipe"], {}).get(COURTS.get(j["nom"], j["nom"].split()[-1])) or tir_special(*j["n"][:3])
    if j["equipe"] == "Nini FC" and j["nom"] in NINI:
        j["num"], j["special"] = NINI[j["nom"]]; pris.setdefault("Nini FC", set()).add(j["num"])
# les 18 meilleurs : le minimum par poste, puis les plus forts
moy = {p: (lambda v: sum(v) / len(v))([j["niveau"] for j in L if j["poste"] == p]) for p in "GDMA"}; garde = []
# la saison réelle compte aussi : un buteur ou un titulaire passe devant un remplaçant mieux noté
valeur = lambda j: j["niveau"] - moy[j["poste"]] + .5 * int(j["buts"]) + (int(j["titularisations_pct"]) - 50) / 20
for e in dict.fromkeys(j["equipe"] for j in L):
    q = sorted((j for j in L if j["equipe"] == e), key=lambda j: -valeur(j)); pris_e = [j for p in "GDMA" for j in [k for k in q if k["poste"] == p][:MINI[p]]]
    pris_e += [j for j in q if j not in pris_e and j["poste"] != "G"][:TAILLE - len(pris_e)]; garde += pris_e; sortis = [j["nom"] for j in q if j not in pris_e]
    if __name__ == "__main__": print(f"{e} : {len(pris_e)} gardés, {len(sortis)} écartés", ", ".join(sortis))
L = [j for j in L if j in garde]
for j in sorted(L, key=lambda j: -j["niveau"]):
    if "num" not in j:
        s = pris.setdefault(j["equipe"], set()); j["num"] = next(x for x in NUMEROS[j["poste"]] + list(range(35, 60)) if x not in s); s.add(j["num"])
with open(os.path.join(ICI, "joueurs.csv"), "w", newline="", encoding="utf8") as f:
    w = csv.writer(f, lineterminator="\n"); w.writerow("equipe,numero,nom,poste,vitesse,tir,passe,defense,tir_special,nom_complet,club,note_mpg,titularisations_pct,ajustement,source".split(","))
    for j in L: w.writerow([j["equipe"], j["num"], COURTS.get(j["nom"], j["nom"].split()[-1]), j["poste"], *j["n"], j["special"], j["nom"], j["club"], j["note_mpg"], j["titularisations_pct"], j["aj"], j["source"]])
# le même contenu pour le jeu, et deux calculs partagés par jeu.js et simuler.cjs
JS = """/* attaque, milieu, défense, gardien : les quatre notes affichées au choix de l'équipe, d'après son onze type en 2-2-2 */
const lignes = l => {
  const val = p => p[2] === "G" ? p[6] * 2 + p[5] * .2 : p[3] + p[5] + (p[2] === "D" ? p[6] * 2 : p[4] * 1.5), moy = l => Math.round(l.reduce((a, x) => a + x, 0) / l.length);
  const par = (r, k, f) => moy(l.filter(p => p[2] === r).sort((a, b) => val(b) - val(a)).slice(0, k).map(f));
  return [par("A", 2, p => (p[3] + p[4]) / 2), par("M", 2, p => (p[3] + p[4] + p[5] + p[6]) / 4), par("D", 2, p => (p[6] * 2 + p[3]) / 3), par("G", 1, p => p[6])];
};
/* vitesse de la jauge de tir spécial : 4 % de plus par point de moyenne en dessous de la ligue, 4 % de moins au-dessus */
const ELAN = (() => { const m = Object.fromEntries(Object.entries(EQUIPES).map(([c, l]) => [c, lignes(l).reduce((a, x) => a + x) / 4])), g = Object.values(m).reduce((a, x) => a + x) / 8; return Object.fromEntries(Object.entries(m).map(([c, x]) => [c, 1 + (g - x) * .04])); })();
if (typeof module !== "undefined") module.exports = { EQUIPES, CALENDRIER, lignes, ELAN };
"""
eq = {}
for j in L: eq.setdefault(j["equipe"], []).append([j["num"], COURTS.get(j["nom"], j["nom"].split()[-1]), j["poste"], *j["n"], j["special"]])
cal = {}
for c in csv.DictReader(open(os.path.join(ICI, "calendrier.csv"), encoding="utf8")): cal.setdefault(int(c["journee"]), [c["date"].rsplit(" ", 1)[0], []])[1].append([c["domicile"], c["exterieur"]])
with open(os.path.join(ICI, "../jeu/donnees.js"), "w", encoding="utf8") as f:
    f.write("/* Effectifs et calendrier de la ligue. Fichier créé par outils-jeu/notes.py : modifier les CSV, pas ce fichier. */\n/* numéro, nom, poste, vitesse, tir, passe, défense (réflexes pour les gardiens), tir spécial */\nconst EQUIPES = {\n")
    f.write(",\n".join(f"  {json.dumps(e, ensure_ascii=False)}: [\n" + ",\n".join("    " + json.dumps(x, ensure_ascii=False) for x in l) + "\n  ]" for e, l in eq.items()))
    f.write("\n};\n/* date, matchs (domicile, extérieur) */\nconst CALENDRIER = [\n" + ",\n".join("  " + json.dumps(cal[k], ensure_ascii=False) for k in sorted(cal)) + "\n];\n" + JS)
if __name__ == "__main__":
    from collections import Counter
    print(len(L), "joueurs ; tirs spéciaux", dict(Counter(j["special"] for j in L if j["special"])))
    for e in dict.fromkeys(j["equipe"] for j in L):
        q = [j for j in L if j["equipe"] == e]; t = lambda p, k: sorted((j for j in q if j["poste"] == p), key=lambda j: -j["niveau"])[:k]; x = t("G", 1) + t("D", 2) + t("M", 2) + t("A", 2)
        noms = [COURTS.get(j["nom"], j["nom"].split()[-1]) for j in q]; assert len(set(noms)) == len(noms), (e, Counter(noms).most_common(2))
        print(f"{e:20}", len(q), "type 2-2-2 :", *[round(sum(j["n"][i] for j in x[1:]) / 6) for i in range(4)], "| gardien", x[0]["n"][3], "|", ", ".join(COURTS.get(j["nom"], j["nom"].split()[-1]) for j in x))
