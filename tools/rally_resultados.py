#!/usr/bin/env python3
"""Lee la clasificación de una prueba de carrerasonline.es y la resume en JSON.

Uso:  python3 tools/rally_resultados.py RALLYE-CAM-COLMENAR-VIEJO_F262 [--equipo DEYSCOM]

Saca: clasificación final general, pódium por clase (según el orden de la
general), abandonos, el mejor de cada tramo y las filas de los equipos que
contengan --equipo. Solo lee la web: no escribe nada en el repositorio.
"""
import argparse, html, http.cookiejar, json, re, sys, urllib.parse, urllib.request

BASE = "https://carrerasonline.es/"


def opener():
    return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))


def get(op, path, **params):
    url = BASE + path + ("?" + urllib.parse.urlencode(params) if params else "")
    with op.open(url, timeout=30) as r:
        return r.read().decode("utf-8", "ignore")


def clean(c):
    return " ".join(html.unescape(re.sub(r"<[^>]+>", " ", c)).replace("\xa0", " ").split())


def rows(page):
    out = []
    for r in re.findall(r"<tr.*?</tr>", page, re.S):
        cells = [clean(c) for c in re.findall(r"<t[dh][ >].*?</t[dh]>", r, re.S)]
        if cells and re.match(r"^\d+º?$", cells[0]):
            out.append(cells)
    return out


def parse_final(page):
    res = []
    for c in rows(page):
        if len(c) < 7:
            continue
        gc = c[4]
        m = re.search(r"(\d+)º\s*CL0?(\w+)", gc)
        res.append({"pos": int(c[0].rstrip("º")), "dorsal": c[1], "equipo_pilotos": c[2], "coche": c[3],
                    "grupo_clase": gc, "pos_clase": int(m.group(1)) if m else None,
                    "clase": m.group(2) if m else None, "dif": c[5], "tiempo": c[6]})
    return res


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("prueba")
    ap.add_argument("--equipo", default="DEYSCOM")
    a = ap.parse_args()
    op = opener()
    home = get(op, a.prueba)
    copa = re.search(r"ClasifFinal\(-1, -1, '([^']+)'\)", home).group(1)
    tramos = re.findall(r"ClasifManga\('([^']+)'.*?\);\">\s*(?:<[^>]+>\s*)*([^<]+)", home, re.S)
    final = parse_final(get(op, "clasif_final.php", grupo=-1, clase=-1, copa=copa))
    clases = {}
    for r in final:
        if r["clase"]:
            clases.setdefault(r["clase"], []).append(r)
    podios = {k: [x for x in v if x["pos_clase"] and x["pos_clase"] <= 3] for k, v in sorted(clases.items())}
    mejores = []
    for idm, nombre in tramos:
        t = rows(get(op, "clasif_manga.php", idManga=idm, grupo=-1, clase=-1, copa=copa, intermedios=0, acumulado=0))
        mejores.append({"tramo": clean(nombre), "id": idm, "ganador": t[0][:5] if t else None,
                        "equipo": [x for x in t if a.equipo.upper() in " ".join(x).upper()]})
    ins_equipo = []
    for r in re.findall(r"<tr.*?</tr>", get(op, "inscritos.php", autorizados=0), re.S):
        cells = [clean(c) for c in re.findall(r"<td.*?</td>", r, re.S)]
        if any(a.equipo.upper() in c.upper() for c in cells):
            ins_equipo.append(cells)
    abandonos = [clean(r) for r in re.findall(r"<tr.*?</tr>", get(op, "abandonos.php", idManga=0), re.S)]
    json.dump({"prueba": a.prueba, "copa": copa, "hay_final": bool(final), "general_top10": final[:10],
               "podios_por_clase": podios, "equipo": [r for r in final if a.equipo.upper() in r["equipo_pilotos"].upper()],
               "equipo_inscritos": ins_equipo, "tramos": mejores, "abandonos": [x for x in abandonos if x][:80],
               "total_clasificados": len(final)}, sys.stdout, ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
