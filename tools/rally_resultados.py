#!/usr/bin/env python3
"""Lee en carrerasonline.es los tiempos de los equipos de Deyscom y los resume en JSON.

Uso:  python3 tools/rally_resultados.py RALLYE-CAM-COLMENAR-VIEJO_F262 [--dorsales 20,49,53]

Por cada tramo: tiempo, posición en el tramo y en su clase, y acumulado tras el tramo,
solo de los dorsales indicados. Además, su posición en la clasificación final y si han
abandonado. Solo lee la web (una petición por sección): no escribe nada.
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
    c = re.sub(r"</?br\s*/?>", " / ", c, flags=re.I)
    return " ".join(html.unescape(re.sub(r"<[^>]+>", " ", c)).replace("\xa0", " ").split()).strip(" /")


def colkey(k):
    return re.sub(r"[^a-z#]", "", k.lower().replace("í", "i").replace("º", ""))


def tablas(page):
    """Cada <table> → (título, filas como dict columna→valor)."""
    out = []
    for tb in re.findall(r"<table.*?</table>", page, re.S):
        titulo, cols, filas = "", [], []
        for tr in re.findall(r"<tr.*?</tr>", tb, re.S):
            raw = re.findall(r"<t[dh]([^>]*)>(.*?)</t[dh]>", tr, re.S)
            cells = [clean(c) for _, c in raw]
            if not cells:
                continue
            if len(cells) == 1 and "colspan" in raw[0][0]:
                titulo = cells[0]
            elif cells[0] == "#":
                cols = [colkey(c) for c in cells]
            elif cols and re.match(r"^\d+º?$", cells[0]):
                filas.append({k: v for k, v in zip(cols, cells) if k})
        out.append((titulo, filas))
    return out


def fila(r):
    m = re.search(r"(\d+)º\s*CL0?(\w+)", r.get("grupoclase", ""))
    t = r.get("tiempo", "").split(" / ")
    d = r.get("primeroanterior", "").split(" / ")
    return {"pos": int(r["#"].rstrip("º")), "dorsal": r.get("num") or r.get("n", ""), "pos_clase": int(m.group(1)) if m else None,
            "clase": m.group(2) if m else None, "tiempo": t[0], "penalizacion": t[1] if len(t) > 1 else "",
            "dif_primero": d[0] if d else "", "dif_anterior": d[1] if len(d) > 1 else ""}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("prueba")
    ap.add_argument("--dorsales", default="20,49,53")
    a = ap.parse_args()
    dors = [x.strip() for x in a.dorsales.split(",") if x.strip()]
    op = opener()
    home = get(op, a.prueba)
    copa = re.search(r"ClasifFinal\(-1, -1, '([^']+)'\)", home).group(1)
    tramos = re.findall(r"ClasifManga\('([^']+)'.*?\);\">\s*(?:<[^>]+>\s*)*([^<]+)", home, re.S)

    equipos = {}
    for tr in re.findall(r"<tr.*?</tr>", get(op, "inscritos.php", autorizados=0), re.S):
        c = [clean(x) for x in re.findall(r"<t[dh][^>]*>(.*?)</t[dh]>", tr, re.S)]
        if len(c) >= 6 and c[0] in dors:
            equipos[c[0]] = {"escuderia": c[1], "pilotos": c[2], "coche": c[3], "clase": c[5]}

    res_tramos = []
    for idm, nombre in tramos:
        ts = tablas(get(op, "clasif_manga.php", idManga=idm, grupo=-1, clase=-1, copa=copa, intermedios=0, acumulado=1))
        tramo = next((f for t, f in ts if re.match(r"TC", t, re.I)), [])
        acum = next((f for t, f in ts if "ACUMULADO" in t.upper()), [])
        res_tramos.append({
            "tramo": clean(nombre), "id": idm, "coches_con_tiempo": len(tramo),
            "mejor": fila(tramo[0]) if tramo else None,
            "deyscom": {d: {"tramo": next((fila(f) for f in tramo if (f.get("num") or f.get("n")) == d), None),
                            "acumulado": next((fila(f) for f in acum if (f.get("num") or f.get("n")) == d), None)} for d in dors}})

    final = next((f for t, f in tablas(get(op, "clasif_final.php", grupo=-1, clase=-1, copa=copa)) if "CLASIFICACI" in t.upper()), [])
    abandonos = {}
    for tr in re.findall(r"<tr.*?</tr>", get(op, "abandonos.php", idManga=0), re.S):
        c = [clean(x) for x in re.findall(r"<t[dh][^>]*>(.*?)</t[dh]>", tr, re.S)]
        if len(c) >= 6 and c[0] in dors:
            abandonos[c[0]] = c[-1]

    json.dump({"prueba": a.prueba, "equipos": equipos, "tramos": res_tramos, "abandonos": abandonos,
               "hay_final": bool(final), "total_clasificados": len(final),
               "final": {d: next((fila(f) for f in final if f.get("num") == d), None) for d in dors}},
              sys.stdout, ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
