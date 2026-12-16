#!/usr/bin/env python3
"""Flyer A5 de la Rally Experience (cara delantera y trasera), con 3 mm de sangrado para imprenta.

Uso: python3 tools/flyer.py RUTA_FUENTES CARPETA_HTML
  Genera flyer-delante.html y flyer-detras.html (154 × 216 mm: A5 + 3 mm de sangrado por lado).
  Se pasan a PDF de imprenta y a JPG con Playwright (render en el README del flyer).
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from creatividades import LOGO, ICON, foto  # noqa: E402
from qr import qr_svg  # noqa: E402

QR_URL = "https://deyscom.com/experiencia-rally/?utm_source=flyer"
W, H, B = 154, 216, 3          # mm: página con sangrado y sangrado
SAFE = B + 7                    # margen de seguridad para textos


def css(fonts):
    f = Path(fonts)
    faces = "".join(
        f"@font-face{{font-family:'{fam}';src:url('{(f / file).as_uri()}') format('woff2');font-weight:{w};font-style:{st}}}"
        for fam, file, w, st in [("Jost", "jost-latin-700-italic.woff2", 700, "italic"), ("Jost", "jost-latin-800-italic.woff2", 800, "italic"),
                                 ("Jost", "jost-latin-900-italic.woff2", 900, "italic"), ("Inter", "inter-latin-400-normal.woff2", 400, "normal"),
                                 ("Inter", "inter-latin-500-normal.woff2", 500, "normal"), ("Inter", "inter-latin-600-normal.woff2", 600, "normal"),
                                 ("Inter", "inter-latin-700-normal.woff2", 700, "normal")])
    return faces + f"""
@page{{size:{W}mm {H}mm;margin:0}}
*{{box-sizing:border-box;margin:0;padding:0}}
:root{{--pink:#ff66c4;--ink:#0b0b0e;--muted:#b4b4c0}}
html,body{{width:{W}mm;height:{H}mm;background:var(--ink);color:#fff;font-family:Inter,Arial,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}}
.pg{{position:relative;width:{W}mm;height:{H}mm;overflow:hidden;background:var(--ink)}}
.bg{{position:absolute;left:0;top:0;width:100%;object-fit:cover}}
.layer{{position:absolute;left:0;right:0}}
.lay{{position:absolute;inset:0;padding:{SAFE}mm {SAFE}mm {SAFE + 1}mm;display:flex;flex-direction:column}}
.bar{{display:flex;justify-content:space-between;align-items:center}}
.bar svg{{height:10mm;width:auto;--logo-a:#fff;--logo-b:var(--pink);filter:drop-shadow(0 1mm 4mm rgba(0,0,0,.5))}}
.tag{{border-radius:1.6mm;background:var(--pink);color:#000;font-family:Jost;font-style:italic;font-weight:800;letter-spacing:.06em;text-transform:uppercase;line-height:1;font-size:3.3mm;padding:1.8mm 2.8mm}}
.tag--w{{background:#fff}}
.disp{{font-family:Jost;font-style:italic;font-weight:900;text-transform:uppercase;line-height:.92;letter-spacing:-.01em}}
.pink{{color:var(--pink)}}
.brand{{display:inline-block;font-size:7mm;padding:1.6mm 3mm 1.2mm;border:.7mm solid var(--pink);border-radius:2mm;background:rgba(11,11,14,.55);line-height:1}}
.chip{{display:inline-flex;align-items:center;gap:1.8mm;border:.4mm solid rgba(255,255,255,.28);border-radius:20mm;font-weight:600;background:rgba(11,11,14,.6);line-height:1;font-size:3.5mm;padding:2.2mm 3.4mm}}
.chip svg,.ic svg{{width:4.2mm;height:4.2mm;color:var(--pink);flex:none}}
.stripes{{position:absolute;transform:skewX(-18deg);background:repeating-linear-gradient(90deg,var(--pink) 0 2.4mm,transparent 2.4mm 5.4mm)}}
.price{{font-family:Jost;font-style:italic;font-weight:900;line-height:.85;white-space:nowrap;text-align:right}}
.price small{{display:block;font-family:Inter;font-style:normal;font-weight:700;font-size:3mm;letter-spacing:.12em;color:var(--muted);text-transform:uppercase;margin-top:1.6mm}}
.h2{{font-family:Jost;font-style:italic;font-weight:800;text-transform:uppercase;letter-spacing:.12em;color:var(--pink);font-size:3.4mm;display:flex;align-items:center;gap:2.4mm;margin-bottom:2.6mm}}
.h2::before{{content:"";width:6mm;height:.9mm;background:var(--pink)}}
.ic{{flex:none;width:9.5mm;height:9.5mm;border-radius:2.4mm;background:rgba(255,102,196,.16);display:grid;place-items:center}}
.it b{{display:block;font-family:Jost;font-style:italic;font-weight:800;text-transform:uppercase;font-size:4mm;line-height:1.05}}
.it div span{{display:block;font-size:3mm;line-height:1.3;color:#cfcfd8;margin-top:.6mm}}
.box{{border:.35mm solid rgba(255,255,255,.14);border-radius:3mm;background:rgba(255,255,255,.04);padding:3.6mm 4mm}}
"""


def page(fonts, body):
    return f'<!doctype html><html lang="es"><head><meta charset="utf-8"><style>{css(fonts)}</style></head><body><div class="pg">{body}</div></body></html>'


def chip(ic, t):
    return f'<span class="chip">{ICON[ic]}{t}</span>'


def front():
    return f"""
<img class="bg" src="{foto('p206-derrape')}" style="height:138mm;object-position:50% 58%">
<div class="layer" style="top:0;height:45mm;background:linear-gradient(180deg,rgba(0,0,0,.62),transparent)"></div>
<div class="layer" style="top:88mm;height:52mm;background:linear-gradient(180deg,rgba(11,11,14,0),var(--ink))"></div>
<div class="stripes" style="right:-6mm;top:24mm;width:30mm;height:8mm;opacity:.95"></div>
<div class="lay">
  <div class="bar"><div>{LOGO}</div><span class="tag">Curso de rally en tierra</span></div>
  <div style="margin-top:auto">
    <div class="disp brand">Rally <span class="pink">Experience</span></div>
    <h1 class="disp" style="font-size:12.4mm;margin:3.4mm 0 3.4mm;white-space:nowrap">Pilota un coche<br>de rally <span class="pink">de verdad</span></h1>
    <p style="font-size:4.1mm;line-height:1.38;font-weight:500;color:#e6e6ee;max-width:122mm">Conduce coches de rally sobre tierra con monitores en pista. <b style="color:#fff">Sin experiencia: solo necesitas carnet.</b></p>
    <div style="display:flex;flex-wrap:wrap;gap:2mm;margin-top:4mm">{chip('cal', 'Sábado 23 y domingo 24 de enero')}{chip('pin', 'Circuito El Hito (Cuenca) · a 1 h de Madrid')}</div>
  </div>
  <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:4mm;margin-top:6mm;padding-top:5mm;border-top:.35mm solid rgba(255,255,255,.16)">
    <div>
      <div style="display:flex;align-items:center;gap:2mm;font-family:Jost;font-style:italic;font-weight:800;text-transform:uppercase;font-size:4.3mm;line-height:1.1">
        <span style="width:5mm;height:5mm;color:var(--pink);display:block">{ICON['gift']}</span>También para regalar</div>
      <p style="font-size:3.3mm;color:var(--muted);margin-top:1.2mm">Con fecha abierta · Reserva en <b style="color:#fff">deyscom.com</b></p>
    </div>
    <div class="price" style="font-size:17mm">299€<small>por persona</small></div>
  </div>
</div>"""


def back():
    items = [("car", "4 coches de rally", "2 de tracción delantera y 2 de propulsión trasera"),
             ("helmet", "Monitores en pista", "Te explican y corrigen cada ejercicio"),
             ("users", "Grupos reducidos", "Para conducir más y esperar menos"),
             ("shield", "Seguro incluido", "Responsabilidad civil del día")]
    grid = "".join(f'<div class="it" style="display:flex;gap:2.6mm;align-items:center"><span class="ic">{ICON[ic]}</span><div><b>{t}</b><span>{d}</span></div></div>'
                   for ic, t, d in items)
    turnos = "".join(f'<li style="display:flex;justify-content:space-between;gap:3mm;padding:1.7mm 0;border-bottom:.3mm solid rgba(255,255,255,.12);font-size:3.4mm">'
                     f'<b style="font-weight:700">{d}</b><span style="color:var(--pink);font-weight:700">{t}</span></li>'
                     for d, t in [("Sábado 23 de enero", "Mañana"), ("Sábado 23 de enero", "Tarde"), ("Domingo 24 de enero", "Mañana")])
    steps = "".join(f'<div style="flex:1;display:flex;gap:2.4mm"><span class="disp pink" style="font-size:9mm;line-height:.8">{n}</span>'
                    f'<p style="font-size:3.1mm;line-height:1.35;color:#dcdce4"><b style="color:#fff">{t}</b> {d}</p></div>'
                    for n, t, d in [(1, "Ejercicios por zonas.", "4 zonas con un ejercicio distinto: repites cada uno 4 o 5 veces."),
                                    (2, "Circuito completo.", "Das vueltas aplicando todo lo aprendido.")])
    return f"""
<img class="bg" src="{foto('bmw-polvo')}" style="height:62mm;object-position:62% 52%">
<div class="layer" style="top:0;height:30mm;background:linear-gradient(180deg,rgba(0,0,0,.6),transparent)"></div>
<div class="layer" style="top:28mm;height:36mm;background:linear-gradient(180deg,rgba(11,11,14,0),var(--ink))"></div>
<div class="lay" style="gap:0">
  <div class="bar"><div>{LOGO}</div><span class="tag tag--w">Rally Experience</span></div>
  <h2 class="disp" style="font-size:10.6mm;margin:19mm 0 4.4mm">Así es tu<br><span class="pink">día de piloto</span></h2>
  <div class="h2">Qué incluye</div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:3.4mm 4mm">{grid}</div>
  <div class="h2" style="margin-top:4.6mm">Cómo es</div>
  <div style="display:flex;gap:4mm">{steps}</div>
  <div style="display:flex;gap:3.4mm;margin-top:4.6mm">
    <div class="box" style="flex:1.25"><div class="h2" style="margin-bottom:1mm">Elige tu turno</div><ul style="list-style:none">{turnos}</ul>
      <p style="font-size:2.9mm;color:var(--muted);margin-top:1.8mm">Circuito El Hito (Cuenca), a 1 h de Madrid</p></div>
    <div class="box" style="flex:1;border-color:var(--pink);background:rgba(255,102,196,.1)">
      <div style="width:7mm;height:7mm;color:var(--pink)">{ICON['gift']}</div>
      <p class="disp" style="font-size:5.6mm;margin:1.8mm 0 1.6mm">Regálalo con <span class="pink">fecha abierta</span></p>
      <p style="font-size:3mm;line-height:1.35;color:#dcdce4">Quien lo recibe elige día y turno. Te llega la tarjeta regalo por email.</p></div>
  </div>
  <div style="margin-top:auto;display:flex;align-items:center;gap:4.4mm;background:#fff;color:var(--ink);border-radius:3.4mm;padding:3mm">
    <div style="flex:none;width:28mm;height:28mm">{qr_svg(QR_URL, "M", quiet=2).replace('<svg ', '<svg style="width:100%;height:100%;display:block" ', 1)}</div>
    <div style="flex:1">
      <p class="disp" style="font-size:6mm;line-height:.95;white-space:nowrap">Escanea y <span style="color:#e0359f">reserva</span><br>tu plaza</p>
      <p style="font-size:3.2mm;font-weight:600;margin-top:1.8mm">deyscom.com/experiencia-rally</p>
      <p style="font-size:2.9mm;color:#55555f;line-height:1.45;margin-top:1.4mm">WhatsApp 615 97 22 33 · info@deyscom.com<br>Deyscom Motorsport · Torrelaguna (Madrid)</p>
    </div>
    <div class="price" style="font-size:10mm;color:var(--ink);align-self:center">299€<small style="color:#77777f">por persona</small></div>
  </div>
</div>"""


def main(fonts, html_dir):
    d = Path(html_dir)
    d.mkdir(parents=True, exist_ok=True)
    out = []
    for name, fn in [("flyer-delante", front), ("flyer-detras", back)]:
        p = d / f"{name}.html"
        p.write_text(page(fonts, fn()), encoding="utf-8")
        out.append(p)
    both = (f'<!doctype html><html lang="es"><head><meta charset="utf-8"><style>{css(fonts)}html,body{{height:auto}}.pg+.pg{{break-before:page}}</style></head>'
            f'<body><div class="pg">{front()}</div><div class="pg">{back()}</div></body></html>')
    p = d / "flyer-imprenta.html"
    p.write_text(both, encoding="utf-8")
    out.append(p)
    return out


if __name__ == "__main__":
    for f in main(sys.argv[1], sys.argv[2]):
        print(f)
