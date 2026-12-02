#!/usr/bin/env python3
"""Creatividades para anuncios de la Rally Experience (Instagram/Facebook): 4:5, 1:1 y 9:16.

Uso: python3 tools/creatividades.py RUTA_FUENTES CARPETA_HTML
  RUTA_FUENTES: carpeta con jost-latin-{700,800,900}-italic.woff2 e inter-latin-{400,500,600,700}-normal.woff2
  (paquetes de npm @fontsource/jost y @fontsource/inter).
Genera un HTML por creatividad en CARPETA_HTML; se pasan a PNG (creatividades/*.png) con Playwright.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "creatividades"
FOTOS = ROOT / "assets/img/fotos"

LOGO = re.search(r'<svg class="logo__svg".*?</svg>', (ROOT / "index.html").read_text(encoding="utf-8"), re.S).group(0)

ICON = {
    "cal": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
    "clock": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>',
    "pin": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-7.6 8-13a8 8 0 0 0-16 0c0 5.4 8 13 8 13z"/><circle cx="12" cy="9" r="3"/></svg>',
    "car": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 17h14M3 13l2-5a2 2 0 0 1 2-1h10a2 2 0 0 1 2 1l2 5v4a1 1 0 0 1-1 1h-1a2 2 0 0 1-4 0H9a2 2 0 0 1-4 0H4a1 1 0 0 1-1-1z"/></svg>',
    "users": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/></svg>',
    "shield": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    "helmet": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 15a9 9 0 0 1 18-2v4a2 2 0 0 1-2 2H6a3 3 0 0 1-3-3z"/><path d="M12 11h9"/></svg>',
    "gift": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5"/></svg>',
    "check": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 6 9 17l-5-5"/></svg>',
}


# Formatos: alto, escala de textos y márgenes seguros (en 9:16 la interfaz de Stories/Reels tapa arriba y abajo)
FORMATS = {"4x5": dict(H=1350, k=1.0, top=0, bot=0), "1x1": dict(H=1080, k=0.8, top=0, bot=0), "9x16": dict(H=1920, k=1.0, top=180, bot=250)}


def css(fonts, H):
    f = Path(fonts)
    faces = "".join(
        f"@font-face{{font-family:'{fam}';src:url('{(f / file).as_uri()}') format('woff2');font-weight:{w};font-style:{st}}}"
        for fam, file, w, st in [("Jost", "jost-latin-700-italic.woff2", 700, "italic"), ("Jost", "jost-latin-800-italic.woff2", 800, "italic"),
                                 ("Jost", "jost-latin-900-italic.woff2", 900, "italic"), ("Inter", "inter-latin-400-normal.woff2", 400, "normal"),
                                 ("Inter", "inter-latin-500-normal.woff2", 500, "normal"), ("Inter", "inter-latin-600-normal.woff2", 600, "normal"),
                                 ("Inter", "inter-latin-700-normal.woff2", 700, "normal")])
    return faces + f"""
*{{box-sizing:border-box;margin:0;padding:0}}
:root{{--pink:#ff66c4;--ink:#0b0b0e;--muted:#b4b4c0}}
html,body{{width:1080px;height:{H}px;background:var(--ink);color:#fff;font-family:Inter,Arial,sans-serif;overflow:hidden}}
.ad{{position:relative;width:1080px;height:{H}px;overflow:hidden;background:var(--ink)}}
.bg{{position:absolute;left:0;top:0;width:1080px;object-fit:cover}}
.layer{{position:absolute;left:0;right:0}}
.lay{{position:absolute;inset:0;display:flex;flex-direction:column}}
.bar{{display:flex;justify-content:space-between;align-items:center}}
.bar svg{{width:auto;--logo-a:#fff;--logo-b:var(--pink);filter:drop-shadow(0 4px 18px rgba(0,0,0,.45))}}
.tag{{border-radius:8px;background:#fff;color:#000;font-family:Jost;font-style:italic;font-weight:800;letter-spacing:.06em;text-transform:uppercase;line-height:1}}
.tag--pink{{background:var(--pink)}}
.disp{{font-family:Jost;font-style:italic;font-weight:900;text-transform:uppercase;line-height:.92;letter-spacing:-.01em}}
.pink{{color:var(--pink)}}
.eyebrow{{text-shadow:0 2px 14px rgba(0,0,0,.7);display:flex;align-items:center;font-family:Jost;font-style:italic;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:var(--pink);line-height:1}}
.eyebrow::before{{content:"";width:46px;height:5px;background:var(--pink);margin-right:16px}}
.cta{{white-space:nowrap;display:inline-flex;align-items:center;background:var(--pink);color:#000;font-family:Jost;font-style:italic;font-weight:800;text-transform:uppercase;letter-spacing:.03em;line-height:1;clip-path:polygon(4% 0,100% 0,96% 100%,0 100%)}}
.web{{font-weight:700;color:#fff;letter-spacing:.02em}}
.price{{font-family:Jost;font-style:italic;font-weight:900;color:#fff;line-height:.9;white-space:nowrap}}
.price small{{font-weight:700;color:var(--muted);text-transform:uppercase;margin-left:8px}}
.stripes{{position:absolute;transform:skewX(-18deg);background:repeating-linear-gradient(90deg,var(--pink) 0 16px,transparent 16px 36px)}}
.chip{{display:inline-flex;align-items:center;border:2px solid rgba(255,255,255,.25);border-radius:100px;font-weight:600;background:rgba(11,11,14,.6);line-height:1}}
.chip svg{{color:var(--pink)}}
.foot{{display:flex;align-items:flex-end;justify-content:space-between;gap:20px}}
"""


class F:
    """Medidas de un formato: z(px) escala tamaños; los márgenes respetan las zonas seguras."""
    def __init__(self, fmt):
        self.__dict__.update(FORMATS[fmt])
        self.name = fmt

    def z(self, px):
        return round(px * self.k)

    def lay(self):
        return f'padding:{self.top + self.z(54)}px 64px {self.bot + self.z(60)}px'

    def bar(self, tag, pink=True):
        t = f'<span class="tag{" tag--pink" if pink else ""}" style="font-size:{self.z(26)}px;padding:{self.z(12)}px {self.z(20)}px">{tag}</span>' if tag else ""
        return f'<div class="bar"><div style="height:{self.z(74)}px">{LOGO.replace("<svg ", f"<svg style=\"height:{self.z(74)}px\" ", 1)}</div>{t}</div>'

    def eyebrow(self, text):
        return f'<div class="eyebrow" style="font-size:{self.z(30)}px">{text}</div>'

    def cta(self, text, icon=None):
        ic = ICON[icon].replace("<svg ", f'<svg style="width:{self.z(36)}px;height:{self.z(36)}px;margin-right:{self.z(14)}px" ', 1) if icon else ""
        return f'<span class="cta" style="font-size:{self.z(38)}px;padding:{self.z(26)}px {self.z(44)}px">{ic}{text}</span>'

    def price(self, size=108, per=True):
        return f'<div class="price" style="font-size:{self.z(size)}px">299€{f"<small style=\"display:block;text-align:right;margin:{self.z(8)}px 0 0;font-size:{self.z(26)}px\">por persona</small>" if per else ""}</div>'

    def chip(self, ic, t):
        svg = ICON[ic].replace("<svg ", f'<svg style="width:{self.z(30)}px;height:{self.z(30)}px" ', 1)
        return f'<span class="chip" style="font-size:{self.z(29)}px;padding:{self.z(14)}px {self.z(22)}px;gap:{self.z(12)}px">{svg}{t}</span>'

    def facts(self, extra=None, mt=24):
        chips = [self.chip("cal", "Sáb 23 y dom 24 de enero"), self.chip("pin", "Circuito El Hito · a 1 h de Madrid")] + ([self.chip(*extra)] if extra else [])
        return f'<div style="margin-top:{self.z(mt)}px;display:flex;flex-wrap:wrap;gap:{self.z(12)}px">{"".join(chips)}</div>'

    def web(self):
        return f'<p class="web" style="font-size:{self.z(30)}px;margin-top:{self.z(20)}px">deyscom.com</p>'


def page(fonts, body, H):
    return f'<!doctype html><html lang="es"><head><meta charset="utf-8"><style>{css(fonts, H)}</style></head><body><div class="ad">{body}</div></body></html>'


def foto(name):
    return (FOTOS / f"{name}.jpg").as_uri()


def venta_1(f):
    """Venta 1 · La emoción: «Conduce un coche de rally». Fechas, lugar, precio y reserva."""
    ph = round(f.H * (0.58 if f.H > 1400 else 0.6))
    return f"""
<img class="bg" src="{foto('peugeot-206-rally-tierra-deyscom-motorsport')}" style="height:{ph}px;object-position:50% 60%">
<div class="layer" style="top:0;height:{f.top + 320}px;background:linear-gradient(180deg,rgba(0,0,0,.65),transparent)"></div>
<div class="layer" style="top:{ph - 360}px;bottom:0;background:linear-gradient(180deg,transparent 0,var(--ink) 340px)"></div>
<div class="lay" style="{f.lay()}">
  {f.bar('Plazas limitadas')}
  <div style="margin-top:auto">
    {f.eyebrow('Rally Experience · Deyscom')}
    <h1 class="disp" style="font-size:{f.z(96)}px;margin:{f.z(22)}px 0 {f.z(20)}px;white-space:nowrap">Conduce un<br><span class="pink">coche de rally</span></h1>
    <p style="font-size:{f.z(33)}px;line-height:1.35;font-weight:500;color:#e6e6ee;max-width:930px">Pilota coches de rally con monitores en pista. Sin experiencia previa: solo necesitas carnet.</p>
    {f.facts(("users", "Máx. 16 por turno"))}
  </div>
  <div class="foot" style="margin-top:{f.z(40)}px"><div>{f.cta('Reserva tu plaza', 'cal')}{f.web()}</div>{f.price(100)}</div>
</div>"""


def venta_2(f):
    """Venta 2 · Las fechas: los 3 turnos en tarjetas."""
    slots = [("Sáb", "23", "Mañana"), ("Sáb", "23", "Tarde"), ("Dom", "24", "Mañana")]
    cards = "".join(f'<div style="flex:1;padding:{f.z(30)}px 10px {f.z(28)}px;border-radius:22px;background:rgba(20,20,25,.92);border:2px solid rgba(255,102,196,.55);text-align:center">'
                    f'<div style="font-size:{f.z(26)}px;font-weight:700;letter-spacing:.18em;color:var(--muted);text-transform:uppercase">{d}</div>'
                    f'<div class="disp" style="font-size:{f.z(120)}px;margin:{f.z(8)}px 0 2px">{n}</div><div style="font-size:{f.z(26)}px;font-weight:700;letter-spacing:.14em;color:var(--muted)">ENERO</div>'
                    f'<div style="display:inline-block;margin-top:{f.z(18)}px;padding:{f.z(10)}px {f.z(22)}px;border-radius:100px;background:var(--pink);color:#000;font-size:{f.z(28)}px;font-weight:700">{t}</div></div>'
                    for d, n, t in slots)
    chip = lambda ic, t: f'<span class="chip" style="font-size:{f.z(30)}px;padding:{f.z(14)}px {f.z(22)}px;gap:{f.z(12)}px">{ICON[ic].replace("<svg ", f"<svg style=width:{f.z(30)}px;height:{f.z(30)}px ", 1)}{t}</span>'
    return f"""
<img class="bg" src="{foto('bmw-e36-rally-tierra-contraluz-deyscom')}" style="height:{f.H}px;object-position:62% 50%">
<div class="layer" style="inset:0;background:linear-gradient(180deg,rgba(11,11,14,.8) 0,rgba(11,11,14,.35) 36%,rgba(11,11,14,.9) 62%,var(--ink) 100%)"></div>
<div class="lay" style="{f.lay()}">
  {f.bar('Solo 3 turnos', pink=False)}
  <div style="margin-top:{f.z(90)}px">{f.eyebrow('Rally Experience · 23 y 24 de enero')}
    <h1 class="disp" style="font-size:{f.z(112)}px;margin-top:{f.z(20)}px">Elige tu turno<br><span class="pink">y pilota</span></h1>
    <p style="margin-bottom:{f.z(30)}px;font-size:{f.z(33)}px;line-height:1.35;font-weight:500;color:#e6e6ee;margin-top:{f.z(18)}px;max-width:900px">Pilota coches de rally de tracción delantera y propulsión trasera, con monitores en pista.</p></div>
  <div style="margin-top:auto;display:flex;gap:{f.z(22)}px">{cards}</div>
  <div style="margin-top:{f.z(26)}px;display:flex;flex-wrap:wrap;gap:{f.z(14)}px">{chip('pin', 'Circuito El Hito · a 1 h de Madrid')}{chip('users', 'Máx. 16 por turno')}</div>
  <div class="foot" style="margin-top:{f.z(44)}px"><div>{f.cta('Reserva tu plaza', 'cal')}{f.web()}</div>{f.price(96)}</div>
</div>"""


def venta_3(f):
    """Venta 3 · Qué incluye: lista de beneficios."""
    items = [("clock", "Conducción 100 % práctica", "Ejercicios por zonas y vueltas al circuito completo"),
             ("car", "4 coches de rally", "2 de tracción delantera y 2 de propulsión trasera"),
             ("helmet", "Monitores en pista", "Totalmente práctico: te explican y te corrigen"),
             ("shield", "Seguro incluido", "Solo necesitas carnet de conducir")]
    li = "".join(f'<li style="display:flex;gap:{f.z(26)}px;align-items:center;padding:{f.z(16)}px 0;border-bottom:2px solid rgba(255,255,255,.1)">'
                 f'<span style="flex:none;width:{f.z(84)}px;height:{f.z(84)}px;border-radius:20px;background:rgba(255,102,196,.16);color:var(--pink);display:grid;place-items:center">'
                 f'<span style="width:{f.z(44)}px;height:{f.z(44)}px;display:block">{ICON[ic]}</span></span>'
                 f'<div><b style="display:block;font-family:Jost;font-style:italic;font-weight:800;font-size:{f.z(42)}px;line-height:1.05;text-transform:uppercase">{t}</b>'
                 f'<span style="font-size:{f.z(29)}px;line-height:1.3;font-weight:500;color:var(--muted)">{d}</span></div></li>' for ic, t, d in items)
    ph = round(f.H * (0.46 if f.H > 1400 else 0.4))
    return f"""
<img class="bg" src="{foto('bmw-e36-rally-tierra-deyscom-motorsport')}" style="height:{ph}px;object-position:50% 55%">
<div class="layer" style="top:0;height:{f.top + 260}px;background:linear-gradient(180deg,rgba(0,0,0,.6),transparent)"></div>
<div class="layer" style="top:{ph - 240}px;height:240px;background:linear-gradient(180deg,transparent,var(--ink))"></div>
<div class="stripes" style="right:-170px;top:-140px;width:{f.z(260)}px;height:{round(ph * 0.72)}px;opacity:.9"></div>
<div class="lay" style="{f.lay()}">
  {f.bar(None)}
  <div style="margin-top:auto">{f.eyebrow('Rally Experience · Todo incluido')}
    <h1 class="disp" style="font-size:{f.z(84)}px;margin:{f.z(16)}px 0 {f.z(4)}px">Tu día de <span class="pink">piloto</span></h1>
    <ul style="list-style:none;margin-top:{f.z(6)}px">{li}</ul>
    {f.facts(mt=22)}</div>
  <div class="foot" style="margin-top:{f.z(34)}px"><div>{f.cta('Reserva tu plaza', 'cal')}{f.web()}</div>{f.price(96)}</div>
</div>"""


def gift_card(s, rot=-5):
    return f"""
<div style="width:{760 * s}px;aspect-ratio:1.586;transform:rotate({rot}deg);border-radius:{34 * s}px;overflow:hidden;position:relative;padding:{46 * s}px {50 * s}px;
  background:linear-gradient(135deg,#1f1f28 0%,#0f0f13 65%);border:2px solid rgba(255,255,255,.16);box-shadow:0 50px 90px rgba(0,0,0,.65),inset 0 2px 0 rgba(255,255,255,.08);display:flex;flex-direction:column;justify-content:space-between">
  <div style="position:absolute;right:{-110 * s}px;top:-80px;width:{250 * s}px;height:160%;transform:skewX(-18deg);background:repeating-linear-gradient(90deg,var(--pink) 0 {16 * s}px,transparent {16 * s}px {36 * s}px);-webkit-mask-image:linear-gradient(90deg,transparent,#000 45%)"></div>
  <div style="position:relative;display:flex;justify-content:space-between;align-items:center"><div style="height:{64 * s}px">{LOGO.replace('<svg ', f'<svg style="height:{64 * s}px;width:auto;--logo-a:#fff;--logo-b:#ff66c4" ', 1)}</div>
    <span style="background:#fff;color:#000;font:800 {22 * s}px/1 Inter;letter-spacing:.18em;padding:{10 * s}px {16 * s}px;border-radius:6px">TARJETA REGALO</span></div>
  <div style="position:relative"><div style="font:600 {22 * s}px/1 Inter;letter-spacing:.24em;color:var(--muted)">EXPERIENCIA DE CONDUCCIÓN</div>
    <div class="disp" style="font-size:{86 * s}px;margin:{10 * s}px 0 {8 * s}px">Rally <span class="pink">Experience</span></div>
    <div style="font:500 {26 * s}px/1 Inter;color:#d2d2dc">Circuito El Hito · Cuenca</div></div>
  <div style="position:relative;display:flex;justify-content:space-between;align-items:flex-end;gap:30px"><div style="flex:1"><div style="font:600 {18 * s}px/1 Inter;letter-spacing:.22em;color:var(--muted);margin-bottom:{12 * s}px">PARA</div><div style="height:2px;background:rgba(255,255,255,.4)"></div></div>
    <div style="text-align:right;padding:{12 * s}px {18 * s}px;border-radius:12px;background:rgba(12,12,15,.85)"><div style="font:600 {18 * s}px/1 Inter;letter-spacing:.2em;color:var(--muted)">FECHA ABIERTA</div><div class="disp" style="font-size:{62 * s}px;margin-top:6px">299 €</div></div></div>
</div>"""


def regalo_1(f):
    """Regalo 1 · La tarjeta regalo como protagonista."""
    return f"""
<img class="bg" src="{foto('peugeot-206-rally-polvo-contraluz-deyscom')}" style="height:{f.H}px;object-position:40% 50%">
<div class="layer" style="inset:0;background:radial-gradient(ellipse at 50% 52%,rgba(11,11,14,.55),rgba(11,11,14,.94) 75%)"></div>
<div class="lay" style="{f.lay()};text-align:center">
  {f.bar('Idea regalo')}
  <div style="margin-top:{f.z(70)}px"><h1 class="disp" style="font-size:{f.z(112)}px">Regala <span class="pink">adrenalina</span></h1>
    <p style="font-size:{f.z(36)}px;line-height:1.35;font-weight:500;color:#e6e6ee;margin-top:{f.z(20)}px">Pilotar un coche de rally, con monitores en pista</p></div>
  <div style="margin:auto 0;display:flex;justify-content:center;padding:{f.z(30)}px 0">{gift_card(f.k * (0.92 if f.H < 1200 else 1.0))}</div>
  <div><p style="font-family:Jost;font-style:italic;font-weight:700;font-size:{f.z(44)}px;line-height:1.2;text-transform:uppercase;margin-bottom:{f.z(26)}px">Fecha abierta: <span class="pink">quien lo recibe elige cuándo</span></p>
    {f.cta('Regálalo en deyscom.com', 'gift')}</div>
</div>"""


def regalo_2(f):
    """Regalo 2 · Navidad y Reyes: el regalo que no olvidará."""
    ph = round(f.H * (0.58 if f.H > 1400 else 0.6))
    return f"""
<img class="bg" src="{foto('bmw-e36-rally-tierra-deyscom-motorsport')}" style="height:{ph}px;object-position:50% 50%">
<div class="layer" style="top:0;height:{f.top + 300}px;background:linear-gradient(180deg,rgba(0,0,0,.65),transparent)"></div>
<div class="layer" style="top:{ph - 350}px;bottom:0;background:linear-gradient(180deg,transparent 0,var(--ink) 330px)"></div>
<div class="lay" style="{f.lay()}">
  {f.bar('Navidad · Reyes', pink=False)}
  <div style="margin-top:auto">{f.eyebrow(ICON['gift'].replace('<svg ', f'<svg style="width:{f.z(34)}px;height:{f.z(34)}px;margin-right:12px" ', 1) + 'No más calcetines')}
    <h1 class="disp" style="font-size:{f.z(112)}px;margin:{f.z(22)}px 0 {f.z(22)}px">El regalo que<br><span class="pink">no olvidará</span></h1>
    <p style="font-size:{f.z(34)}px;line-height:1.38;font-weight:500;color:#e6e6ee;max-width:930px">Regala la Rally Experience de Deyscom: pilotar coches de rally con monitores en pista. <b style="color:#fff">Quien lo recibe elige día y turno.</b></p></div>
  <div class="foot" style="margin-top:{f.z(40)}px"><div>{f.cta('Regalar ahora', 'gift')}{f.web()}</div>{f.price(100, per=False)}</div>
</div>"""


def regalo_3(f):
    """Regalo 3 · Cómo funciona en 3 pasos."""
    steps = [("01", "Regálalo hoy", "Elige «Regalar» al reservar y paga online en un minuto"),
             ("02", "Lo dejamos a su nombre", "Te escribimos para prepararlo para quien va a conducir"),
             ("03", "Elige fecha y ¡a conducir!", "Quien lo recibe escoge día y turno entre las fechas disponibles")]
    li = "".join(f'<li style="display:grid;grid-template-columns:{f.z(120)}px 1fr;gap:{f.z(20)}px;padding:{f.z(28)}px 0;border-bottom:2px solid rgba(255,255,255,.12)">'
                 f'<span class="disp pink" style="font-size:{f.z(78)}px;line-height:1">{n}</span><div><b style="display:block;font-family:Jost;font-style:italic;font-weight:800;font-size:{f.z(46)}px;line-height:1.05;text-transform:uppercase;margin-bottom:{f.z(8)}px">{t}</b>'
                 f'<span style="font-size:{f.z(30)}px;line-height:1.35;font-weight:500;color:var(--muted)">{d}</span></div></li>' for n, t, d in steps)
    return f"""
<div class="stripes" style="right:-150px;top:-330px;width:{f.z(260)}px;height:{f.top + f.z(520)}px;opacity:.95"></div>
<div class="lay" style="{f.lay()}">
  {f.bar(None)}
  <div style="margin:auto 0">{f.eyebrow('Tarjeta regalo · Rally Experience')}
    <h1 class="disp" style="font-size:{f.z(104)}px;margin:{f.z(22)}px 0 {f.z(10)}px">Regalar es <span class="pink">así de fácil</span></h1>
    <ul style="list-style:none;margin-top:{f.z(16)}px;max-width:952px">{li}</ul></div>
  <div class="foot" style="align-items:flex-end">{f.cta('deyscom.com', 'gift')}
    <div style="text-align:right"><div style="font-size:{f.z(24)}px;font-weight:600;letter-spacing:.2em;color:var(--muted)">FECHA ABIERTA</div><div style="margin-top:6px">{f.price(96, per=False)}</div></div></div>
</div>"""


CREAS = [("venta-1-conduce-un-coche-de-rally", venta_1), ("venta-2-elige-tu-turno", venta_2), ("venta-3-que-incluye", venta_3),
         ("regalo-1-tarjeta-regalo", regalo_1), ("regalo-2-navidad-reyes", regalo_2), ("regalo-3-como-funciona", regalo_3)]


def main(fonts, html_dir):
    html_dir = Path(html_dir)
    files = []
    for fmt in FORMATS:
        d = html_dir / fmt
        d.mkdir(parents=True, exist_ok=True)
        fo = F(fmt)
        for name, fn in CREAS:
            p = d / f"{name}.html"
            p.write_text(page(fonts, fn(fo), fo.H), encoding="utf-8")
            files.append(p)
    return files


if __name__ == "__main__":
    for f in main(sys.argv[1], sys.argv[2]):
        print(f)
