/* =========================================================
   DEYSCOM MOTORSPORT — Interacción y conversión
   ========================================================= */
(function () {
  "use strict";
  var CFG = window.DEYSCOM || {};
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  window.dataLayer = window.dataLayer || [];
  function track(event, data) {
    var payload = Object.assign({ event: event }, data || {});
    window.dataLayer.push(payload);
    if (window.DM_USE_GTAG && typeof window.gtag === "function") window.gtag("event", event, data || {});
    if (typeof window.fbq === "function") {
      var fb = { generate_lead: "Lead", begin_checkout: "InitiateCheckout", purchase: "Purchase", add_to_cart: "AddToCart" }[event];
      if (fb) window.fbq("track", fb, metaData(data));
    }
  }
  $$("[data-promo]").forEach(function (a) { a.addEventListener("click", function () { track("promo_click", { promo: "rally_experience", accion: a.getAttribute("data-promo"), origen: a.getAttribute("data-from") || "" }); }); });
  function metaData(d) {
    d = d || {};
    var o = { content_name: d.servicio || d.form || (d.items && d.items[0] && d.items[0].item_name) || document.title };
    if (d.form) o.content_category = d.form;
    if (d.value != null) { o.value = Number(d.value) || 0; o.currency = d.currency || "EUR"; }
    return o;
  }
  /* Conversión propia de Meta para una experiencia (p. ej. «ReservaRallyExperience»). */
  function trackMeta(name, data) {
    if (typeof window.fbq === "function") window.fbq("trackCustom", name, data || {});
  }

  /* ---------- Enlaces de WhatsApp con mensaje contextual ---------- */
  function waUrl(topic) {
    var msg = (CFG.whatsappMsg || "") + (topic || "vuestros servicios") + ".";
    return "https://wa.me/" + CFG.whatsapp + "?text=" + encodeURIComponent(msg);
  }
  $$("[data-wa]").forEach(function (a) {
    a.href = waUrl(a.getAttribute("data-wa") || document.body.getAttribute("data-topic"));
    a.target = "_blank"; a.rel = "noopener";
    a.addEventListener("click", function () { track("whatsapp_click", { location: a.getAttribute("data-loc") || "link" }); });
  });
  $$('a[href^="tel:"]').forEach(function (a) { a.addEventListener("click", function () { track("phone_click"); }); });
  $$('a[href^="mailto:"]').forEach(function (a) { a.addEventListener("click", function () { track("email_click"); }); });

  /* ---------- Compra directa (cursos / experiencias) ---------- */
  $$("[data-buy]").forEach(function (a) {
    var url = CFG.payLinks && CFG.payLinks[a.getAttribute("data-buy")];
    if (url) { a.href = url; a.target = "_blank"; a.rel = "noopener"; }
    a.addEventListener("click", function () { track("begin_checkout", { item: a.getAttribute("data-buy") }); });
  });

  /* ---------- Redes ---------- */
  $$("[data-social]").forEach(function (a) {
    var url = CFG.social && CFG.social[a.getAttribute("data-social")];
    if (url) { a.href = url; a.target = "_blank"; a.rel = "noopener"; }
  });

  /* ---------- Menú ---------- */
  var burger = $(".burger");
  if (burger) {
    burger.addEventListener("click", function () {
      var open = document.body.classList.toggle("nav-open");
      burger.setAttribute("aria-expanded", open);
    });
    $$(".nav a").forEach(function (a) { a.addEventListener("click", function () { document.body.classList.remove("nav-open"); }); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") document.body.classList.remove("nav-open"); });
  }
  /* ---------- Submenús (Experiencias, Cursos) ---------- */
  var subs = $$(".nav__item.has-sub");
  function closeSubs(except) {
    subs.forEach(function (it) { if (it !== except) { it.classList.remove("is-open"); $(".nav__toggle", it).setAttribute("aria-expanded", "false"); } });
  }
  subs.forEach(function (it) {
    var btn = $(".nav__toggle", it);
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = !it.classList.contains("is-open");
      closeSubs(it);
      it.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", open);
    });
    it.addEventListener("keydown", function (e) { if (e.key === "Escape") { closeSubs(); btn.focus(); } });
    it.addEventListener("focusout", function (e) { if (!it.contains(e.relatedTarget) && window.innerWidth > 1100) { it.classList.remove("is-open"); btn.setAttribute("aria-expanded", "false"); } });
  });
  document.addEventListener("click", function (e) { if (!e.target.closest(".nav__item.has-sub") && window.innerWidth > 1100) closeSubs(); });
  // En móvil se abre desplegado el apartado de la página actual
  subs.forEach(function (it) { if ($('.nav__sub [aria-current="page"]', it) && window.innerWidth <= 1100) { it.classList.add("is-open"); $(".nav__toggle", it).setAttribute("aria-expanded", "true"); } });

  var header = $(".header");
  var onScroll = function () { if (header) header.classList.toggle("is-scrolled", window.scrollY > 20); };
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  /* ---------- Abierto / cerrado ahora (hora de Madrid) ---------- */
  function madridNow() {
    try {
      var p = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Madrid", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
      var o = {}; p.forEach(function (x) { o[x.type] = x.value; });
      var days = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      return { day: days[o.weekday], h: parseInt(o.hour, 10) % 24 + parseInt(o.minute, 10) / 60 };
    } catch (e) { var d = new Date(); return { day: d.getDay(), h: d.getHours() + d.getMinutes() / 60 }; }
  }
  var now = madridNow();
  var slot = CFG.hours && CFG.hours[now.day];
  var isOpen = !!(slot && now.h >= slot[0] && now.h < slot[1]);
  $$("[data-open-status]").forEach(function (el) {
    el.textContent = isOpen ? "Abierto ahora · hasta las 15:00" : (window.innerWidth < 760 ? "Cerrado · L-V 7–15h" : "Cerrado ahora · L-V 07:00–15:00");
  });
  $$(".status-dot").forEach(function (d) { d.classList.toggle("is-open", isOpen); });
  $$(".hours tr[data-day]").forEach(function (tr) {
    if (tr.getAttribute("data-day").split(",").indexOf(String(now.day)) > -1) tr.classList.add("is-today");
  });

  /* ---------- Imágenes: si no existe la foto, se queda el fondo artístico ---------- */
  $$("img[data-optional]").forEach(function (img) {
    var kill = function () { img.remove(); };
    if (img.complete && img.naturalWidth === 0) kill();
    img.addEventListener("error", kill);
  });

  /* ---------- Ticker infinito ---------- */
  $$(".ticker__track").forEach(function (t) { t.innerHTML += t.innerHTML; t.setAttribute("aria-hidden", "true"); });

  /* ---------- Rayas de velocidad en el hero ---------- */
  $$(".hero__speed").forEach(function (box) {
    for (var i = 0; i < 14; i++) {
      var s = document.createElement("i");
      s.style.top = Math.random() * 100 + "%";
      s.style.width = 20 + Math.random() * 45 + "%";
      s.style.animationDelay = Math.random() * 2.4 + "s";
      s.style.animationDuration = 1.4 + Math.random() * 1.8 + "s";
      s.style.opacity = 0;
      box.appendChild(s);
    }
  });

  /* ---------- Reveal on scroll ---------- */
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
    }, { threshold: .12, rootMargin: "0px 0px -40px 0px" });
    $$(".reveal").forEach(function (el) { io.observe(el); });
  } else { $$(".reveal").forEach(function (el) { el.classList.add("is-in"); }); }

  /* ---------- Antes / Después ---------- */
  $$(".ba").forEach(function (ba) {
    var r = $(".ba__range", ba), dragging = false, hinted = false;
    function set(p) {
      p = Math.max(0, Math.min(100, p));
      ba.style.setProperty("--pos", p + "%");
      if (r) { r.value = Math.round(p); r.setAttribute("aria-valuetext", Math.round(p) + "% en cabina"); }
    }
    function fromEvent(e) { var b = ba.getBoundingClientRect(); return (e.clientX - b.left) / b.width * 100; }
    ba.addEventListener("pointerdown", function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      dragging = true; ba.classList.add("is-dragging", "was-used");
      try { ba.setPointerCapture(e.pointerId); } catch (x) { /* nada */ }
      set(fromEvent(e)); e.preventDefault();
    });
    ba.addEventListener("pointermove", function (e) { if (dragging) set(fromEvent(e)); });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (t) {
      ba.addEventListener(t, function () { dragging = false; ba.classList.remove("is-dragging"); });
    });
    if (r) r.addEventListener("input", function () { ba.classList.add("was-used"); set(Number(r.value)); });
    // Pista de movimiento la primera vez que se ve
    if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      var o = new IntersectionObserver(function (en) {
        if (!en[0].isIntersecting || hinted) return; hinted = true; o.disconnect();
        var keys = [50, 30, 70, 50], i = 0;
        ba.classList.add("is-hinting");
        (function step() { if (dragging || i >= keys.length) { ba.classList.remove("is-hinting"); return; } set(keys[i++]); setTimeout(step, 520); })();
      }, { threshold: .6 });
      o.observe(ba);
    }
    set(50);
  });

  /* ---------- Burbuja de WhatsApp ---------- */
  var wa = $(".wa-float");
  if (wa) {
    setTimeout(function () { wa.classList.add("show-bubble"); }, 6000);
    setTimeout(function () { wa.classList.remove("show-bubble"); }, 16000);
  }

  /* ---------- Aviso de cookies · Google Consent Mode v2 ---------- */
  (function () {
    var box = $("#cc"); if (!box) return;
    var KEY = "dm_consent", MAX_AGE = 1000 * 60 * 60 * 24 * 395; // se vuelve a preguntar a los 13 meses
    var read = function () { try { var c = JSON.parse(localStorage.getItem(KEY) || "null"); return c && c.v === 1 && (Date.now() - c.t) < MAX_AGE ? c : null; } catch (e) { return null; } };
    var prefs = $(".cc__prefs", box), saveBtn = $('[data-cc="save"]', box), cfgBtn = $('[data-cc="config"]', box);
    var cats = $$("[data-cc-cat]", box);
    function apply(c) {
      if (typeof window.gtag === "function") {
        window.gtag("consent", "update", {
          analytics_storage: c.a ? "granted" : "denied",
          ad_storage: c.m ? "granted" : "denied",
          ad_user_data: c.m ? "granted" : "denied",
          ad_personalization: c.m ? "granted" : "denied",
          personalization_storage: c.p ? "granted" : "denied"
        });
      }
      if (c.m && typeof window.dmPixel === "function") window.dmPixel();
      else if (!c.m && typeof window.fbq === "function") window.fbq("consent", "revoke");
      window.dataLayer.push({ event: "consent_update", consent_analytics: !!c.a, consent_ads: !!c.m, consent_personalization: !!c.p });
    }
    function save(a, m, p) {
      var c = { v: 1, t: Date.now(), a: !!a, m: !!m, p: !!p };
      try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) { /* sin almacenamiento */ }
      apply(c); close();
    }
    function open(withPrefs) {
      var c = read() || {};
      cats.forEach(function (i) { i.checked = !!c[i.getAttribute("data-cc-cat")]; });
      prefs.hidden = !withPrefs; saveBtn.hidden = !withPrefs; cfgBtn.hidden = !!withPrefs;
      box.hidden = false; document.body.classList.add("cc-open");
      setTimeout(function () { var f = $("button:not([hidden])", box); if (f) f.focus(); }, 50);
    }
    function close() { box.hidden = true; document.body.classList.remove("cc-open"); }
    box.addEventListener("click", function (e) {
      var b = e.target.closest("[data-cc]"); if (!b) return;
      var act = b.getAttribute("data-cc");
      if (act === "accept") save(true, true, true);
      else if (act === "reject") save(false, false, false);
      else if (act === "config") { prefs.hidden = false; saveBtn.hidden = false; cfgBtn.hidden = true; }
      else if (act === "save") { var v = {}; cats.forEach(function (i) { v[i.getAttribute("data-cc-cat")] = i.checked; }); save(v.a, v.m, v.p); }
    });
    $$("[data-cc-open]").forEach(function (b) { b.addEventListener("click", function () { open(true); }); });
    if (!read()) open(false);
  })();

  /* ---------- Año ---------- */
  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- UTM / origen del lead ---------- */
  var params = new URLSearchParams(location.search);
  try {
    ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "fbclid"].forEach(function (k) {
      if (params.get(k)) sessionStorage.setItem("dm_" + k, params.get(k));
    });
    if (!sessionStorage.getItem("dm_landing")) sessionStorage.setItem("dm_landing", location.pathname);
    if (!sessionStorage.getItem("dm_referrer")) sessionStorage.setItem("dm_referrer", document.referrer || "directo");
  } catch (e) { /* almacenamiento no disponible */ }
  function attribution() {
    var out = {};
    try {
      for (var i = 0; i < sessionStorage.length; i++) {
        var k = sessionStorage.key(i);
        if (k.indexOf("dm_") === 0) out[k.slice(3)] = sessionStorage.getItem(k);
      }
    } catch (e) { /* nada */ }
    return out;
  }

  /* ---------- Formulario por pasos ---------- */
  $$("form[data-steps]").forEach(function (form) {
    var steps = $$(".fstep", form);
    var bars = $$(".stepper i", form);
    var cur = 0;
    function show(i) {
      cur = i;
      steps.forEach(function (s, j) { s.classList.toggle("is-active", j === i); });
      bars.forEach(function (b, j) { b.classList.toggle("is-on", j <= i); });
    }
    function valid(step) {
      var ok = true;
      $$("input, select, textarea", step).forEach(function (f) {
        if (ok && !f.checkValidity()) { f.reportValidity(); ok = false; }
      });
      return ok;
    }
    $$("[data-next]", form).forEach(function (b) {
      b.addEventListener("click", function () { if (valid(steps[cur])) { show(Math.min(cur + 1, steps.length - 1)); track("form_step", { step: cur + 1 }); } });
    });
    $$("[data-prev]", form).forEach(function (b) { b.addEventListener("click", function () { show(Math.max(cur - 1, 0)); }); });
    // Avanza automáticamente al elegir una opción en el primer paso
    $$('input[type="radio"]', steps[0]).forEach(function (r) {
      r.addEventListener("change", function () { setTimeout(function () { show(1); }, 260); });
    });
    show(0);
  });

  /* ---------- Ficha de producto (merch) ---------- */
  var pdp = $("[data-product]");
  if (pdp) {
    var unit = Number(pdp.getAttribute("data-price")) || 0;
    var stage = $("[data-mock]", pdp);
    var qty = $('input[name="cantidad"]', pdp);
    var fmt = function (n) { return new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 2 }).format(n).replace(",00", ""); };
    var update = function () {
      var q = Math.max(1, Math.min(50, parseInt(qty.value, 10) || 1));
      qty.value = q;
      $$("[data-total]", pdp).forEach(function (el) { el.textContent = fmt(unit * q); });
      var ti = $("[data-total-input]", pdp); if (ti) ti.value = (unit * q).toFixed(2);
    };
    $$("[data-qty]", pdp).forEach(function (b) {
      b.addEventListener("click", function () { qty.value = (parseInt(qty.value, 10) || 1) + Number(b.getAttribute("data-qty")); update(); });
    });
    qty.addEventListener("input", update);
    $$('input[name="color"]', pdp).forEach(function (r) {
      r.addEventListener("change", function () {
        (r.getAttribute("data-style") || "").split(";").forEach(function (d) {
          var kv = d.split(":"); if (kv.length === 2) stage.style.setProperty(kv[0].trim(), kv[1].trim());
        });
        var n = $("[data-color-name]", pdp); if (n) n.textContent = r.value;
      });
    });
    $$("[data-view]", pdp).forEach(function (b) {
      b.addEventListener("click", function () {
        stage.setAttribute("data-show", b.getAttribute("data-view"));
        $$("[data-view]", pdp).forEach(function (x) { x.classList.toggle("is-on", x === b); });
      });
    });
    var order = $("[data-order]", pdp);
    var openBtn = $("[data-open-order]", pdp);
    if (openBtn) openBtn.addEventListener("click", function () {
      order.hidden = false; openBtn.closest(".pdp__row").querySelector(".pdp__open").hidden = true;
      track("begin_checkout", { item: document.title, value: unit * (parseInt(qty.value, 10) || 1) });
      var f = $("input[name=nombre]", order); if (f) f.focus();
    });
    $$('input[name="entrega"]', pdp).forEach(function (r) {
      r.addEventListener("change", function () {
        var ship = r.getAttribute("data-ship") === "1";
        var a = $("[data-address]", pdp); a.hidden = !ship;
        $("textarea", a).required = ship;
      });
    });
    update();
  }

  /* ---------- Experiencias: reserva + pago con Stripe Payment Links ---------- */
  var edData = {};
  try { var edEl = $("#ed-data"); if (edEl) edData = JSON.parse(edEl.textContent); } catch (e) { edData = {}; }
  var buy = $("[data-book]");
  var fmtEur = function (n) { return new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: Number(n) % 1 ? 2 : 0 }).format(Number(n) || 0); };
  var newId = function () {
    var a = "abcdefghijklmnopqrstuvwxyz0123456789", out = "w", r = new Uint8Array(11);
    (window.crypto || window.msCrypto).getRandomValues(r);
    for (var i = 0; i < 11; i++) out += a[r[i] % a.length];
    return out;
  };
  var stripeUrl = function (base, id, email) {
    var u = base + (base.indexOf("?") > -1 ? "&" : "?") + "client_reference_id=" + encodeURIComponent(id);
    if (email) u += "&prefilled_email=" + encodeURIComponent(email);
    return u;
  };
  if (buy) {
    // Reserva de experiencias en 3 pasos (turno o regalo → datos → pago) → lead en el CRM → enlace de pago general
    var bForm = $("form", buy), bMsg = $(".form-msg", buy), avail = $("[data-book-avail]", buy), bBtn = $('button[type="submit"]', buy);
    var isGift = function () { var m = $("input[name=modo]:checked", bForm); return !!m && m.value === "regalo"; };
    // Regalo con fecha abierta: misma experiencia y precio, sin día ni turno (lo elige quien lo recibe)
    var giftEd = function () {
      var any = edData[Object.keys(edData)[0]]; if (!any) return null;
      return { id: "regalo", experiencia: any.experiencia, nombre: any.nombre, etiqueta: "Regalo · fecha abierta", precio: any.precio, stripe: any.stripe };
    };
    var picked = function () {
      if (isGift()) return giftEd();
      var i = $("input[name=ed]:checked", bForm);
      return i && edData[i.value] ? edData[i.value] : null;
    };
    var refresh = function () {
      var gift = isGift();
      buy.classList.toggle("is-gift", gift);
      $$("[data-mode-turno]", bForm).forEach(function (el) { el.hidden = gift; });
      $$("[data-mode-regalo]", bForm).forEach(function (el) { el.hidden = !gift; });
      var nl = $("[data-name-label]", bForm); if (nl) nl.textContent = gift ? "Tu nombre (quien regala)" : "Nombre y apellidos de quien conduce";
      var cta = $("[data-buy-cta]", bForm), price = $("[data-buy-price]", bForm);
      if (cta && price) cta.textContent = (gift ? "Regalar y pagar " : "Reservar y pagar ") + price.textContent;
      // Turnos completos: no se pueden elegir
      $$("input[name=ed]", bForm).forEach(function (i) {
        var e = edData[i.value], full = !!e && (e.estado === "Completa" || e.libres === 0);
        i.disabled = full;
        var sl = i.closest(".slot"); if (sl) { sl.classList.toggle("is-full", full); var st = $("[data-slot-state]", sl); if (st) st.textContent = full ? "Completo" : "Plazas limitadas"; }
      });
      var cur = $("input[name=ed]:checked", bForm);
      if (cur && cur.disabled) { cur.checked = false; cur = null; }
      if (!cur && !gift) { var first = $("input[name=ed]:not(:disabled)", bForm); if (first) first.checked = true; }
      var e = picked();
      $$("[data-ed]").forEach(function (r) { r.classList.toggle("is-picked", !gift && !!e && r.getAttribute("data-ed") === e.id); });
      if (gift) { avail.textContent = "Regalo · fecha abierta"; bBtn.disabled = false; return; }
      if (!e) { avail.textContent = "Todos los turnos están completos"; bBtn.disabled = true; return; }
      avail.textContent = e.etiqueta.charAt(0).toUpperCase() + e.etiqueta.slice(1);
      bBtn.disabled = false;
    };
    $$("input[name=ed], input[name=modo]", bForm).forEach(function (i) { i.addEventListener("change", refresh); });
    var setGift = function (on) {
      $$("input[name=modo]", bForm).forEach(function (m) { m.checked = (m.value === "regalo") === on; });
      refresh();
    };
    // Enlaces «Regalar» de la misma página (#regalar): abren el formulario en modo regalo
    $$('a[href$="#regalar"]').forEach(function (a) {
      a.addEventListener("click", function (ev) {
        var norm = function (x) { return x.replace(/\.html$/, "").replace(/\/+$/, ""); };
        if (norm(a.pathname) !== norm(location.pathname)) return;
        ev.preventDefault(); setGift(true);
        buy.scrollIntoView({ behavior: "smooth", block: "start" });
        try { history.replaceState(null, "", "#regalar"); } catch (err) { /* nada */ }
      });
    });
    var pick = function (id) {
      var e = edData[id]; if (!e) return;
      $$("input[name=modo]", bForm).forEach(function (m) { m.checked = m.value === "turno"; });
      $$("input[name=ed]", bForm).forEach(function (i) { i.checked = i.value === e.id; });
      refresh();
      buy.scrollIntoView({ behavior: "smooth", block: "start" });
      var n = $("input[name=nombre]", bForm); if (n) setTimeout(function () { n.focus({ preventScroll: true }); }, 400);
      track("view_item", { currency: "EUR", value: Number(e.precio) || 0, items: [{ item_id: e.id, item_name: e.nombre + " · " + e.etiqueta, price: Number(e.precio) || 0 }] });
    };
    $$("[data-pick]").forEach(function (b) { b.addEventListener("click", function () { pick(b.getAttribute("data-pick")); }); });
    window.__dmBookRefresh = refresh;
    refresh();
    bForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var cur = picked();
      if (!cur) return;
      if (bForm.elements._hp && bForm.elements._hp.value) return;
      if (!bForm.checkValidity()) { bForm.reportValidity(); return; }
      bBtn.classList.add("is-loading"); bBtn.disabled = true;
      var data = formToObject(bForm);
      var gift = isGift();
      delete data.dia; delete data.turno_pref; delete data.modo; delete data.ed;
      data.id = newId();
      data.formulario = cur.experiencia; data.servicio = cur.nombre; data.edicion = cur.id; data.fecha_elegida = cur.etiqueta; data.plazas = "1";
      if (gift) { data.regalo = "sí"; data.etiquetas = "regalo"; }
      data.mensaje = gift ? "🎁 Regalo con fecha abierta" + (data.para ? " para " + data.para : "") + ": quien lo recibe elige día y turno."
        : "Preferencia: " + cur.etiqueta + (data.regalo ? " · Es un regalo" : "");
      data.pagina = location.pathname; data.fecha = new Date().toLocaleString("es-ES", { timeZone: "Europe/Madrid" });
      Object.assign(data, attribution());
      var item = { item_id: cur.id, item_name: cur.nombre + " · " + cur.etiqueta, price: Number(cur.precio) || 0, quantity: 1 };
      track("begin_checkout", { currency: "EUR", value: Number(cur.precio) || 0, items: [item] });
      track("generate_lead", { form: "reserva-" + cur.experiencia, servicio: cur.nombre, value: Number(cur.precio) || 0, currency: "EUR" });
      if (cur.experiencia === "ds-pilot-course") trackMeta("ReservaRallyExperience", { content_name: "Rally Experience", fecha: cur.etiqueta, value: Number(cur.precio) || 0, currency: "EUR" });
      try { sessionStorage.setItem("dmx_purchase", JSON.stringify({ lead: data.id, ed: cur, ts: Date.now() })); } catch (err) { /* nada */ }
      var sent = Promise.resolve();
      if (CFG.SHEETS_ENDPOINT) {
        var body = new URLSearchParams(); Object.keys(data).forEach(function (k) { body.append(k, data[k]); });
        sent = fetch(CFG.SHEETS_ENDPOINT, { method: "POST", mode: "no-cors", body: body, keepalive: true }).catch(function () {});
      }
      if (cur.stripe) {
        var go = function () { location.href = stripeUrl(cur.stripe, data.id, data.email); };
        Promise.race([sent, new Promise(function (r) { setTimeout(r, 1500); })]).then(go);
        return;
      }
      Promise.race([sent, new Promise(function (r) { setTimeout(r, 2500); })]).then(function () {
        bBtn.classList.remove("is-loading"); bBtn.disabled = false;
        if (!CFG.SHEETS_ENDPOINT) window.open(waFromLead(data), "_blank", "noopener");
        bMsg.className = "form-msg is-ok";
        bMsg.textContent = gift ? "¡Regalo reservado! Te enviamos el enlace de pago lo antes posible." : "¡Plaza reservada! Te enviamos el enlace de pago lo antes posible.";
        bForm.reset(); refresh();
      });
    });
    var hashBuy = location.hash.match(/^#reservar-(.+)$/); if (hashBuy && edData[hashBuy[1]]) pick(hashBuy[1]);
    if (location.hash === "#regalar") setGift(true);
  }
  /* ---------- Experiencias: equipos interactivos, «Tu día», cifras y cuenta atrás ---------- */
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  $$("[data-teamplay]").forEach(function (box) {
    var teams = $$(".tp-team", box), name = $("[data-tp-name]", box), cta = $("[data-tp-cta]", box);
    var verdicts = [[45, "🏆 Leyenda del tramo"], [35, "🔥 Piloto Deyscom"], [20, "💪 Piloto en progreso"], [0, "🚦 Rookie con ganas"]];
    var setTeam = function (b) {
      teams.forEach(function (t) { t.setAttribute("aria-checked", t === b ? "true" : "false"); t.tabIndex = t === b ? 0 : -1; });
      box.style.setProperty("--team", b.getAttribute("data-color"));
      var tn = b.getAttribute("data-team-name");
      $("[data-tp-team]", box).textContent = tn;
      $("span", cta).textContent = "Reservar en el " + tn.toLowerCase();
      var tl = $("[data-tee-letter]", box); if (tl) tl.textContent = b.getAttribute("data-team");
      try { sessionStorage.setItem("dmx_team", tn); } catch (e) { /* nada */ }
      track("select_team", { team: tn });
    };
    var total = function () {
      var sum = 0;
      $$("[data-score]", box).forEach(function (r) { sum += Number(r.value); var b = r.closest("li").querySelector("[data-pts]"); b.textContent = r.value; r.style.setProperty("--v", r.value * 10 + "%"); });
      $("[data-tp-total]", box).textContent = sum;
      for (var i = 0; i < verdicts.length; i++) if (sum >= verdicts[i][0]) { $("[data-tp-verdict]", box).textContent = verdicts[i][1]; break; }
    };
    teams.forEach(function (t, i) {
      t.addEventListener("click", function () { setTeam(t); });
      t.addEventListener("keydown", function (e) {
        var d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
        if (d) { e.preventDefault(); var n = teams[(i + d + teams.length) % teams.length]; setTeam(n); n.focus(); }
      });
    });
    name.addEventListener("input", function () {
      var v = name.value.trim();
      $("[data-tp-card-name]", box).textContent = v || "Tu nombre";
      var tn = $("[data-tee-name]", box); if (tn) tn.textContent = (v || "Tu nombre").toUpperCase().slice(0, 14);
      try { sessionStorage.setItem("dmx_name", v); } catch (e) { /* nada */ }
    });
    $$("[data-score]", box).forEach(function (r) { r.addEventListener("input", total); });
    $("[data-tp-random]", box).addEventListener("click", function () {
      var rows = $$("[data-score]", box), target = rows.map(function () { return 4 + Math.floor(Math.random() * 7); });
      if (reduceMotion) { rows.forEach(function (r, i) { r.value = target[i]; }); total(); return; }
      var step = 0, timer = setInterval(function () {
        step++;
        rows.forEach(function (r, i) { r.value = step < 12 ? Math.floor(Math.random() * 11) : target[i]; });
        total();
        if (step >= 12) clearInterval(timer);
      }, 70);
      track("simulate_day", {});
    });
    setTeam(teams[0]); total();
  });
  // Duelo 206 vs E36: semáforo, tiempo de reacción y carrera animada por la pista
  $$("[data-race]").forEach(function (box) {
    var picks = $$("[data-race-pick]", box), go = $("[data-race-go]", box), goTxt = $("span", go);
    var path = $("[data-race-path]", box), lights = $$(".race__lights i", box), dust = $("[data-race-dust]", box);
    var clock = $("[data-race-clock]", box), msg = $("[data-race-msg]", box), res = $("[data-race-result]", box);
    var cars = {}; $$("[data-race-car]", box).forEach(function (g) { cars[g.getAttribute("data-race-car")] = g; });
    var NAMES = { "206": "tracción delantera", e36: "propulsión trasera" };
    var TIPS = {
      "206": ["S1 · Cambios de peso: carga el eje delantero y el coche gira solo.", "S2 · Pie izquierdo: frena sin soltar el gas y colócalo en la curva.",
        "S3 · Recta: poco peso y mucha tracción. Vuela.", "S4 · Horquilla: gas pronto y volante recto para que tire hacia la salida."],
      e36: ["S1 · Cambios de peso: la propulsión pide manos suaves al entrar.", "S2 · Derrape: con propulsión, el gas también gira el coche.",
        "S3 · Recta: toda la potencia empujando desde atrás.", "S4 · Sobreviraje: contravolante y gas constante. ¡Sales de lado!"]
    };
    var SECT = $$("[data-sector]", box).map(function (g) { return Number(g.getAttribute("data-sector")); });
    var len = path.getTotalLength(), mine = "206", state = "idle", lightTimers = [], outAt = 0, jump = false, raf = 0;
    var fmt = function (n) { return n.toFixed(2).replace(".", ",") + "\u00a0s"; };
    // sitúa los sectores sobre la pista
    $$("[data-sector]", box).forEach(function (g) { var pt = path.getPointAtLength(Number(g.getAttribute("data-sector")) * len); g.setAttribute("transform", "translate(" + pt.x.toFixed(1) + " " + pt.y.toFixed(1) + ")"); });
    var place = function (k, u, lane) {
      var d = ((u % 1) + 1) % 1 * len, a = path.getPointAtLength(d), b = path.getPointAtLength(Math.min(len, d + 1.5));
      if (d + 1.5 > len) b = path.getPointAtLength(1.5);
      var ang = Math.atan2(b.y - a.y, b.x - a.x), nx = -Math.sin(ang) * lane, ny = Math.cos(ang) * lane;
      cars[k].setAttribute("transform", "translate(" + (a.x + nx).toFixed(1) + " " + (a.y + ny).toFixed(1) + ") rotate(" + (ang * 180 / Math.PI).toFixed(1) + ") scale(1.25)");
      return { x: a.x + nx, y: a.y + ny };
    };
    var reset = function () {
      cancelAnimationFrame(raf); lightTimers.forEach(clearTimeout); lightTimers = [];
      lights.forEach(function (l) { l.className = ""; });
      place("206", 0, -10); place("e36", 0, 10); dust.innerHTML = ""; clock.textContent = fmt(0);
      $$("[data-sector]", box).forEach(function (g) { g.classList.remove("is-hit"); });
      box.classList.remove("is-racing"); state = "idle"; goTxt.textContent = "Salida"; go.disabled = false;
    };
    var pick = function (b) {
      if (state === "racing" || state === "lights") return;
      picks.forEach(function (p) { p.setAttribute("aria-checked", p === b ? "true" : "false"); p.tabIndex = p === b ? 0 : -1; });
      mine = b.getAttribute("data-race-pick"); box.setAttribute("data-mine", mine);
      msg.textContent = "Sales con " + NAMES[mine] + ". Pulsa «Salida».";
      try { sessionStorage.setItem("dmx_car", NAMES[mine]); } catch (e) { /* nada */ }
    };
    picks.forEach(function (p, i) {
      p.addEventListener("click", function () { pick(p); });
      p.addEventListener("keydown", function (e) {
        var d = /Right|Down/.test(e.key) ? 1 : /Left|Up/.test(e.key) ? -1 : 0;
        if (d) { e.preventDefault(); var n = picks[(i + d + picks.length) % picks.length]; pick(n); n.focus(); }
      });
    });
    var puff = function (pt, k) {
      if (reduceMotion || dust.childNodes.length > 40) return;
      var c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      c.setAttribute("cx", (pt.x + (Math.random() - .5) * 8).toFixed(1)); c.setAttribute("cy", (pt.y + (Math.random() - .5) * 8).toFixed(1));
      c.setAttribute("r", (3 + Math.random() * 4).toFixed(1)); c.setAttribute("class", "race__puff race__puff--" + k);
      dust.appendChild(c); setTimeout(function () { c.remove(); }, 900);
    };
    var run = function (react) {
      state = "racing"; box.classList.add("is-racing"); res.hidden = true;
      var rival = mine === "206" ? "e36" : "206", penalty = jump ? 0.5 : 0;
      var base = reduceMotion ? 2.2 : 6.2;
      var tMine = base + Math.max(0, react - 0.2) * 1.6 + penalty + (Math.random() - 0.5) * 0.5;
      var tRival = base + 0.12 + (Math.random() - 0.4) * 0.5;
      var T = {}; T[mine] = tMine; T[rival] = tRival;
      // cada coche gana tiempo donde su tracción manda: el 206 en lo lento, el E36 en la recta y la horquilla
      var wob = { "206": 0.035, e36: -0.035 };
      var prog = function (k, t) { var u = Math.min(1, t / T[k]); return Math.min(1, u + wob[k] * Math.sin(u * Math.PI * 2) * (reduceMotion ? 0 : 1)); };
      var t0 = performance.now(), told = -1, hit = 0, f = 0;
      var tick = function (now) {
        var t = (now - t0) / 1000, um = prog(mine, t), ur = prog(rival, t);
        var pm = place(mine, um, mine === "206" ? -10 : 10), pr = place(rival, ur, rival === "206" ? -10 : 10);
        if (++f % 3 === 0) { if (um < 1) puff(pm, mine); if (ur < 1) puff(pr, rival); }
        clock.textContent = fmt(Math.min(t, tMine) * 10);
        while (hit < SECT.length && um >= SECT[hit]) {
          msg.textContent = TIPS[mine][hit]; $$("[data-sector]", box)[hit].classList.add("is-hit"); hit++;
        }
        if (um < 1 || ur < 1) { raf = requestAnimationFrame(tick); return; }
        finish(tMine, tRival, react, rival);
      };
      raf = requestAnimationFrame(tick);
      track("race_start", { car: NAMES[mine] });
    };
    var finish = function (tm, tr, react, rival) {
      state = "done"; box.classList.remove("is-racing"); go.disabled = false; goTxt.textContent = "Otra salida";
      var win = tm <= tr, gap = Math.abs(tm - tr) * 10;
      clock.textContent = fmt(tm * 10);
      $("[data-race-kicker]", box).textContent = jump ? "Salida en falso · +5 s" : "Reacción: " + react.toFixed(3).replace(".", ",") + " s";
      $("[data-race-title]", box).textContent = win ? "¡Victoria con " + NAMES[mine] + "!" : "La " + NAMES[rival] + " te gana por " + fmt(gap);
      $("[data-race-text]", box).textContent = win
        ? "Le sacas " + fmt(gap) + " a la " + NAMES[rival] + ". Ahora imagina el volante en tus manos: en la Rally Experience conduces los dos tipos de coche, con tu instructor al lado."
        : (jump ? "Te has adelantado al semáforo. " : "") + "Esas décimas se ganan con técnica: cambios de peso, pie izquierdo y control del sobreviraje. Justo lo que aprendes en la Rally Experience.";
      msg.textContent = win ? "🏁 Bandera a cuadros. ¡Ganas tú!" : "🏁 Bandera a cuadros. Toca revancha.";
      res.hidden = false;
      track("race_finish", { car: NAMES[mine], win: win ? 1 : 0 });
    };
    var start = function () {
      reset(); state = "lights"; jump = false; goTxt.textContent = "¡Acelera!";
      msg.textContent = "Atento a las luces…";
      var step = reduceMotion ? 250 : 550;
      lights.forEach(function (l, i) { lightTimers.push(setTimeout(function () { l.className = "is-on"; }, step * (i + 1))); });
      lightTimers.push(setTimeout(function () {
        lights.forEach(function (l) { l.className = "is-go"; });
        outAt = performance.now(); state = "armed"; msg.textContent = "¡YA! Acelera (toca la pista)";
        // si no reaccionas en 1,5 s, sale igual
        lightTimers.push(setTimeout(function () { if (state === "armed") run(1.5); }, 1500));
      }, step * 5 + 400 + Math.random() * 1200));
    };
    var stage = $(".race__stage", box);
    var press = function () {
      if (state === "lights") { jump = true; msg.textContent = "¡Salida en falso! +5 s de penalización"; return true; }
      if (state === "armed") { lightTimers.forEach(clearTimeout); run((performance.now() - outAt) / 1000); return true; }
      return false;
    };
    go.addEventListener("click", function () {
      if (state === "idle" || state === "done") {
        start();
        var r = stage.getBoundingClientRect();
        if (r.top < 0 || r.bottom > innerHeight) stage.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
        return;
      }
      press();
    });
    // en móvil se acelera tocando la pista
    stage.addEventListener("pointerdown", function (e) { if (!e.target.closest("a,button") && press()) e.preventDefault(); });
    $("[data-race-again]", box).addEventListener("click", function () { res.hidden = true; start(); go.focus(); });
    pick(picks[0]); reset(); msg.textContent = "Elige coche y pulsa «Salida».";
  });
  // Configurador «Monta tu coche de rally»: arrastrar (ratón o dedo) o tocar cada pieza
  $$("[data-builder]").forEach(function (box) {
    var DATA = {}; try { DATA = JSON.parse(box.getAttribute("data-builder")); } catch (e) { return; }
    var svg = $("[data-bc-svg]", box), drop = $("[data-bc-drop]", box), parts = $$(".bc__part", box);
    var cats = Object.keys(DATA), state = {}, BASE_CV = 60;
    var NAMES = { llantas: "Llantas", motor: "Motor", autoblocante: "Autoblocante", frenos: "Frenos", suspension: "Suspensión", jaula: "Jaula" };
    var pct = function (v) { return Math.max(4, Math.min(100, Math.round(v))) + "%"; };
    var render = function () {
      var cv = BASE_CV, tr = 30, ct = 30, sg = 15;
      cats.forEach(function (c) {
        var o = state[c], d = o && DATA[c][o];
        if (o) svg.setAttribute("data-" + c, o); else svg.removeAttribute("data-" + c);
        var ch = $('[data-bc-chosen="' + c + '"]', box); if (ch) ch.textContent = d ? d.label.split(" · ")[0] : "Sin montar";
        $('[data-cat-box="' + c + '"]', box).classList.toggle("is-set", !!o);
        var hot = $('[data-hot="' + c + '"]', svg); if (hot) hot.classList.toggle("is-done", !!o);
        if (!d) return;
        if (d.cv) cv = d.cv; tr += d.traccion || 0; ct += d.control || 0; sg += d.seguridad || 0;
        if (d.color) svg.style.setProperty("--rim", d.color);
      });
      if (!state.llantas) svg.style.removeProperty("--rim");
      parts.forEach(function (b) { b.setAttribute("aria-pressed", state[b.getAttribute("data-cat")] === b.getAttribute("data-opt") ? "true" : "false"); });
      $("[data-bc-cv]", box).textContent = cv; var badge = $("[data-bc-cv-badge]", box); if (badge) badge.textContent = cv + " CV";
      $('[data-bc-bar="potencia"]', box).style.width = pct(cv / 170 * 100);
      $('[data-bc-bar="traccion"]', box).style.width = pct(tr);
      $('[data-bc-bar="control"]', box).style.width = pct(ct);
      $('[data-bc-bar="seguridad"]', box).style.width = pct(sg);
      var n = cats.filter(function (c) { return state[c]; }).length;
      $$("[data-bc-count]", box).forEach(function (x) { x.textContent = n; });
      var full = n === cats.length;
      $$("[data-bc-done]", box).forEach(function (x) { x.hidden = !full; });
      if (full) {
        var tt = cv >= 160 ? "🔥 ¡Un AX Kit Car de verdad!" : cv >= 120 ? "🏁 ¡Listo para el tramo!" : "✅ ¡Tu AX de rally está montado!";
        var sm = cats.map(function (c) { return NAMES[c] + ": " + DATA[c][state[c]].label.split(" · ")[0]; }).join(" · ");
        $$("[data-bc-title]", box).forEach(function (x) { x.textContent = tt; });
        $$("[data-bc-sum]", box).forEach(function (x) { x.textContent = sm; });
      }
      box.classList.toggle("is-full", full);
    };
    var install = function (cat, opt) {
      if (!DATA[cat] || !DATA[cat][opt]) return;
      var wasFull = cats.every(function (c) { return state[c]; });
      state[cat] = opt; render();
      drop.classList.remove("is-pop"); void drop.offsetWidth; drop.classList.add("is-pop");
      track("build_part", { part: cat, option: opt });
      if (!wasFull && cats.every(function (c) { return state[c]; })) track("build_complete", { cv: state.motor });
    };
    // arrastrar con ratón o dedo (pointer events); si no se mueve, cuenta como toque
    var drag = null, suppress = false;
    var over = function (x, y) { var r = drop.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; };
    parts.forEach(function (b) {
      b.addEventListener("pointerdown", function (e) {
        if (e.button !== 0) return;
        drag = { b: b, x: e.clientX, y: e.clientY, ghost: null, id: e.pointerId };
      });
      b.addEventListener("click", function () {
        if (suppress) { suppress = false; return; }
        install(b.getAttribute("data-cat"), b.getAttribute("data-opt"));
      });
    });
    document.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.ghost) {
        if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) < 8) return;
        var g = drag.b.cloneNode(true); g.className = "bc__part bc__ghost"; g.removeAttribute("data-cat");
        g.style.width = drag.b.offsetWidth + "px"; document.body.appendChild(g); drag.ghost = g;
        try { drag.b.setPointerCapture(e.pointerId); } catch (err) { /* nada */ }
        box.classList.add("is-dragging"); box.setAttribute("data-drag", drag.b.getAttribute("data-cat"));
      }
      e.preventDefault();
      drag.ghost.style.transform = "translate(" + (e.clientX - drag.ghost.offsetWidth / 2) + "px," + (e.clientY - 24) + "px) rotate(-4deg)";
      drop.classList.toggle("is-over", over(e.clientX, e.clientY));
    }, { passive: false });
    var end = function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (drag.ghost) {
        suppress = true; setTimeout(function () { suppress = false; }, 50);
        if (e.type === "pointerup" && over(e.clientX, e.clientY)) install(drag.b.getAttribute("data-cat"), drag.b.getAttribute("data-opt"));
        drag.ghost.remove();
      }
      box.classList.remove("is-dragging"); box.removeAttribute("data-drag"); drop.classList.remove("is-over");
      drag = null;
    };
    document.addEventListener("pointerup", end); document.addEventListener("pointercancel", end);
    // las piezas se pueden arrastrar en móvil sin mover la página
    parts.forEach(function (b) { b.style.touchAction = "none"; });
    $$("[data-bc-reset]", box).forEach(function (r) { r.addEventListener("click", function () { state = {}; render(); }); });
    // el montaje viaja al formulario de presupuesto
    $$("[data-bc-cta]", box).forEach(function (cta) { cta.addEventListener("click", function () {
      var form = $("#presupuesto form"); if (!form) return;
      var list = cats.filter(function (c) { return state[c]; }).map(function (c) { return "- " + NAMES[c] + ": " + DATA[c][state[c]].label; });
      var msg = $("textarea[name=mensaje]", form), veh = $("input[name=vehiculo]", form);
      if (msg && list.length) msg.value = "Quiero preparar un coche de rally así (configurador web):\n" + list.join("\n") + (msg.value ? "\n\n" + msg.value : "");
      if (veh && !veh.value) veh.value = "Citroën AX (configurador)";
      track("build_quote", { parts: list.length });
    }); });
    render();
  });
  // Juego AX Rally: el motor del juego solo se descarga cuando el visitante se acerca a él
  var axBox = $("[data-axgame]");
  if (axBox) {
    var axLoad = function () {
      if (axBox.getAttribute("data-loaded")) return; axBox.setAttribute("data-loaded", "1");
      var me = document.querySelector('script[src*="assets/js/main.js"]'), v = me ? (me.getAttribute("src").split("?")[1] || "") : "";
      var tr = document.createElement("script"); tr.src = "/assets/js/ax-tracks.js" + (v ? "?" + v : "");
      tr.onload = tr.onerror = function () { var sc = document.createElement("script"); sc.src = "/assets/js/ax-rally.js" + (v ? "?" + v : ""); document.body.appendChild(sc); };
      document.body.appendChild(tr);
    };
    if ("IntersectionObserver" in window && !/axdebug/.test(location.search)) {
      var axIo = new IntersectionObserver(function (en) { if (en.some(function (x) { return x.isIntersecting; })) { axIo.disconnect(); axLoad(); } }, { rootMargin: "800px 0px" });
      axIo.observe(axBox);
    } else axLoad();
    if (location.hash === "#ax-rally") axLoad();
  }
  // «Tu día»: pestañas con avance automático hasta que el usuario toca
  $$("[data-dayplan]").forEach(function (box) {
    var tabs = $$("[data-day-tab]", box), bar = $("[data-day-bar]", box), cur = 0, auto = !reduceMotion, timer = null;
    var show = function (i, user) {
      cur = i;
      tabs.forEach(function (t, k) { t.classList.toggle("is-on", k === i); t.setAttribute("aria-selected", k === i ? "true" : "false"); t.tabIndex = k === i ? 0 : -1; });
      $$(".day__panel", box).forEach(function (p, k) { p.hidden = k !== i; p.classList.toggle("is-on", k === i); });
      if (bar) bar.style.width = ((i + 1) / tabs.length * 100) + "%";
      if (user) { auto = false; clearInterval(timer); }
    };
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { show(i, true); });
      t.addEventListener("keydown", function (e) {
        var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (d) { e.preventDefault(); var n = (i + d + tabs.length) % tabs.length; show(n, true); tabs[n].focus(); }
      });
    });
    show(0);
    if (auto && "IntersectionObserver" in window) {
      new IntersectionObserver(function (en, ob) {
        if (!en[0].isIntersecting) return;
        ob.disconnect();
        timer = setInterval(function () { if (auto) show((cur + 1) % tabs.length); }, 4500);
      }, { threshold: 0.4 }).observe(box);
    }
  });
  // cifras que cuentan al aparecer y cuenta atrás hasta la primera fecha
  $$("[data-countdown]").forEach(function (el) {
    var d = new Date(el.getAttribute("data-countdown") + "T09:00:00"), days = Math.ceil((d - new Date()) / 86400000);
    var b = $("b", el);
    if (days > 0) { b.setAttribute("data-count", days); b.textContent = days; }
    else el.hidden = true;
  });
  var counters = $$("[data-count]");
  if (counters.length && "IntersectionObserver" in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        var el = en.target, end = Number(el.getAttribute("data-count")) || 0, t0 = null;
        var tick = function (ts) { if (!t0) t0 = ts; var p = Math.min(1, (ts - t0) / 900); el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(tick); };
        requestAnimationFrame(tick);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { io.observe(c); });
  }

  // Plazas libres en directo (ventas de Stripe sincronizadas en el CRM)
  if ($$("[data-ed]").length && CFG.SHEETS_ENDPOINT) {
    fetch(CFG.SHEETS_ENDPOINT + "?action=plazas").then(function (r) { return r.json(); }).then(function (res) {
      ((res && res.ediciones) || []).forEach(function (e) {
        if (edData[e.id]) { edData[e.id].libres = e.libres; if (e.completa) edData[e.id].estado = "Completa"; }
        $$('[data-ed="' + e.id + '"]').forEach(function (row) {
          var s = $("[data-seats]", row);
          if (e.completa) {
            row.classList.add("is-full");
            if (s) s.textContent = "Completo";
            var b = $("[data-pick]", row); if (b) { b.outerHTML = '<span class="date-row__full">Completo</span>'; }
          }  // las plazas libres no se muestran al público: solo «Completo»
        });
      });
      if (window.__dmBookRefresh) window.__dmBookRefresh();
    }).catch(function () { /* se queda la información publicada */ });
  }
  // Página de gracias: confirmación y conversión de compra en GA4
  if (document.body.getAttribute("data-page") === "gracias") {
    var pending = null; try { pending = JSON.parse(sessionStorage.getItem("dmx_purchase") || "null"); } catch (e) { pending = null; }
    var sid = (location.search.match(/[?&]session_id=([^&]+)/) || [])[1] || "";
    // Importa el pago en el CRM y dispara el email con el justificante sin esperar a la sincronización periódica
    if (CFG.SHEETS_ENDPOINT) {
      var confirmPay = function () { fetch(CFG.SHEETS_ENDPOINT + "?action=confirmar", { cache: "no-store" }).catch(function () {}); };
      confirmPay(); setTimeout(confirmPay, 25000);
    }
    if (pending && pending.ed) {
      var ed = pending.ed, t = $("[data-thanks]"), isGiftBuy = ed.id === "regalo" || !ed.fecha;
      if (t) t.textContent = isGiftBuy
        ? "¡Gracias! Tu regalo de la " + ed.nombre + " está pagado. En unos minutos te llegará un email con la tarjeta regalo (con su código, para imprimirla o reenviarla) y el justificante de pago. Revisa también la carpeta de spam. Quien lo reciba elige día y turno."
        : "Tu plaza en " + ed.nombre + " (" + ed.etiqueta + (ed.lugar ? ", " + ed.lugar : "") + ") está confirmada. En unos minutos te llegará un email con la confirmación y el justificante de pago (revisa también la carpeta de spam). Unos días antes te mandaremos el horario exacto y la ubicación.";
      if (isGiftBuy) { var h1 = $(".hero h1"); if (h1) h1.innerHTML = '<span class="line"><span>¡Regalo</span></span><span class="line"><span class="outline">listo!</span></span>'; }
      var cal = isGiftBuy ? null : $("[data-thanks-cal]");
      var d = isGiftBuy ? "" : ed.fecha.replace(/-/g, ""), next = new Date((ed.fecha || "2000-01-01") + "T12:00:00"); next.setDate(next.getDate() + 1);
      var d2 = next.toISOString().slice(0, 10).replace(/-/g, "");
      if (cal) { cal.href = "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(ed.nombre + " · Deyscom Motorsport") + "&dates=" + d + "/" + d2 + "&details=" + encodeURIComponent("Turno de " + String(ed.turno).toLowerCase() + ". Te enviaremos el horario exacto.") + "&location=" + encodeURIComponent(ed.lugar || ""); cal.hidden = false; }
      var key = "dmx_purchased_" + (sid || pending.lead);
      var done = false; try { done = !!sessionStorage.getItem(key); } catch (e) { done = false; }
      if (!done) {
        track("purchase", { transaction_id: sid || pending.lead, currency: "EUR", value: Number(ed.precio) || 0,
          items: [{ item_id: ed.id, item_name: ed.nombre + " · " + ed.etiqueta, price: Number(ed.precio) || 0, quantity: 1 }] });
        try { sessionStorage.setItem(key, "1"); } catch (e) { /* nada */ }
      }
    }
  }

  /* ---------- Coches en venta (Wallapop vía Apps Script) ---------- */
  var stockBox = $("[data-stock]");
  if (stockBox) {
    var esc = function (t) { var d = document.createElement("div"); d.textContent = t == null ? "" : String(t); return d.innerHTML; };
    var money = function (n, c) {
      if (n === null || n === "" || isNaN(Number(n))) return "Consultar";
      return new Intl.NumberFormat("es-ES", { style: "currency", currency: c || "EUR", maximumFractionDigits: 0 }).format(Number(n));
    };
    var empty = function () { stockBox.innerHTML = ""; var e = $("[data-stock-empty]"); if (e) e.hidden = false; };
    var render = function (res) {
      var items = (res && res.items) || [];
      if (!items.length) return empty();
      var count = $("[data-stock-count]"); if (count) count.textContent = items.length;
      stockBox.innerHTML = items.map(function (it) {
        var specs = [it.year, it.km ? Number(it.km).toLocaleString("es-ES") + " km" : "", it.fuel, it.gearbox].filter(Boolean)
          .map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("");
        var wa = "https://wa.me/" + CFG.whatsapp + "?text=" + encodeURIComponent("¡Hola Deyscom! Me interesa: " + it.title + " (" + money(it.price, it.currency) + "). " + (it.url || ""));
        return '<article class="car reveal is-in">' +
          '<a class="car__media" href="' + esc(it.url) + '" target="_blank" rel="noopener">' +
            '<div class="art" aria-hidden="true"><div class="art__stripe"></div></div>' +
            (it.image ? '<img src="' + esc(it.image) + '" alt="' + esc(it.title) + '" loading="lazy">' : "") +
            (it.reserved ? '<span class="car__flag">Reservado</span>' : "") +
          "</a>" +
          '<div class="car__body">' +
            '<div class="car__price">' + money(it.price, it.currency) + "</div>" +
            "<h3>" + esc(it.title) + "</h3>" +
            (specs ? '<ul class="car__specs">' + specs + "</ul>" : "") +
            '<div class="car__cta">' +
              '<a class="btn btn--wa" href="' + wa + '" target="_blank" rel="noopener" data-track="stock_wa">Me interesa</a>' +
              '<a class="btn btn--ghost" href="' + esc(it.url) + '" target="_blank" rel="noopener">Ver en Wallapop</a>' +
            "</div>" +
          "</div>" +
        "</article>";
      }).join("");
      $$("img", stockBox).forEach(function (img) { img.addEventListener("error", function () { img.remove(); }); });
      $$('[data-track="stock_wa"]', stockBox).forEach(function (a) { a.addEventListener("click", function () { track("whatsapp_click", { location: "stock" }); }); });
    };
    if (!CFG.SHEETS_ENDPOINT) { empty(); }
    else {
      fetch(CFG.SHEETS_ENDPOINT + "?action=stock", { method: "GET" })
        .then(function (r) { return r.json(); })
        .then(render)
        .catch(empty);
    }
  }

  /* ---------- Envío de formularios → Google Sheets ---------- */
  function formToObject(form) {
    var data = {};
    new FormData(form).forEach(function (v, k) {
      if (k === "_hp") return;
      data[k] = data[k] ? data[k] + ", " + v : v;
    });
    return data;
  }
  function waFromLead(d) {
    var lines = ["¡Hola Deyscom! Os escribo desde la web:"];
    Object.keys(d).forEach(function (k) {
      if (["pagina", "fecha", "consentimiento", "formulario", "landing", "referrer", "gclid", "fbclid", "precio_unidad", "edicion", "id"].indexOf(k) > -1 || k.indexOf("utm_") === 0 || !d[k]) return;
      lines.push("• " + k.charAt(0).toUpperCase() + k.slice(1) + ": " + d[k]);
    });
    return "https://wa.me/" + CFG.whatsapp + "?text=" + encodeURIComponent(lines.join("\n"));
  }

  $$("form[data-lead]").forEach(function (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var msg = $(".form-msg", form);
      if (msg) { msg.className = "form-msg"; msg.textContent = ""; }
      if (form.elements._hp && form.elements._hp.value) return; // bot
      if (!form.checkValidity()) { form.reportValidity(); return; }

      var btn = $('button[type="submit"]', form);
      var data = formToObject(form);
      data.formulario = form.getAttribute("data-lead");
      data.pagina = location.pathname;
      data.fecha = new Date().toLocaleString("es-ES", { timeZone: "Europe/Madrid" });
      Object.assign(data, attribution());

      var done = function (viaWa) {
        var wrap = form.closest("[data-form-wrap]") || form;
        wrap.classList.add("is-sent");
        var w = $("[data-success-wa]", wrap);
        if (w) w.href = waFromLead(data);
        if (viaWa) { var n = $("[data-success-note]", wrap); if (n) n.textContent = "Te hemos abierto WhatsApp con tu solicitud. Si no se ha abierto, pulsa el botón."; }
        track("generate_lead", { form: data.formulario, servicio: data.servicio || "" });
        var pay = $("[data-pay]", wrap);
        var slug = location.pathname.replace(/\/+$/, "").split("/").pop().replace(".html", "");
        if (pay && CFG.payLinks && CFG.payLinks[slug]) { pay.href = CFG.payLinks[slug]; pay.hidden = false; }
        wrap.scrollIntoView({ behavior: "smooth", block: "center" });
      };

      if (!CFG.SHEETS_ENDPOINT) {
        // Sin endpoint configurado: el lead no se pierde, se manda por WhatsApp.
        window.open(waFromLead(data), "_blank", "noopener");
        done(true);
        return;
      }

      if (btn) btn.classList.add("is-loading");
      var body = new URLSearchParams(); Object.keys(data).forEach(function (k) { body.append(k, data[k]); });
      fetch(CFG.SHEETS_ENDPOINT, { method: "POST", mode: "no-cors", body: body })
        .then(function () { done(false); form.reset(); })
        .catch(function () {
          if (msg) {
            msg.className = "form-msg is-error";
            msg.innerHTML = 'No hemos podido enviar el formulario. Escríbenos por <a href="' + waFromLead(data) + '" target="_blank" rel="noopener" style="text-decoration:underline">WhatsApp</a> o llama al <a href="tel:' + CFG.phone + '">' + CFG.phoneDisplay + "</a>.";
          }
        })
        .then(function () { if (btn) btn.classList.remove("is-loading"); });
    });
  });
})();

/* Pestañas por tramo en el post de tiempos */
(function () {
  document.querySelectorAll("[data-tramos]").forEach(function (box) {
    var tabs = box.querySelectorAll(".tramos__tab"), panels = box.querySelectorAll(".tramos__panel");
    function show(n) {
      tabs.forEach(function (t, i) { t.setAttribute("aria-selected", i === n ? "true" : "false"); t.tabIndex = i === n ? 0 : -1; });
      panels.forEach(function (p, i) { p.hidden = i !== n; });
    }
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { show(i); });
      t.addEventListener("keydown", function (e) {
        var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (d) { e.preventDefault(); var n = (i + d + tabs.length) % tabs.length; show(n); tabs[n].focus(); }
      });
    });
    box.classList.add("is-ready");
    var a = +box.getAttribute("data-active") || 0;
    show(a);
    if (tabs[a] && tabs[a].scrollIntoView && a > 2) box.querySelector(".tramos__nav").scrollLeft = tabs[a].offsetLeft - 8;
  });

  /* ---------- Visor de fotos de la galería de experiencias ---------- */
  (function () {
  var $ = function (q, c) { return (c || document).querySelector(q); };
  var $$ = function (q, c) { return Array.prototype.slice.call((c || document).querySelectorAll(q)); };
  var track = function (ev, data) { (window.dataLayer = window.dataLayer || []).push(Object.assign({ event: ev }, data || {})); };
  $$("[data-lb-group]").forEach(function (group) {
    var links = $$("a[data-lb]", group);
    if (!links.length) return;
    var box, img, cap, cur = 0, last = null;
    function build() {
      box = document.createElement("div");
      box.className = "lb"; box.hidden = true;
      box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", "Foto ampliada");
      box.innerHTML = '<img alt=""><p class="lb__cap"></p><button type="button" class="lb__btn lb__close" aria-label="Cerrar">×</button>' +
        '<button type="button" class="lb__btn lb__prev" aria-label="Foto anterior">‹</button><button type="button" class="lb__btn lb__next" aria-label="Foto siguiente">›</button>';
      document.body.appendChild(box);
      img = $("img", box); cap = $(".lb__cap", box);
      $(".lb__close", box).addEventListener("click", close);
      $(".lb__prev", box).addEventListener("click", function () { show(cur - 1); });
      $(".lb__next", box).addEventListener("click", function () { show(cur + 1); });
      box.addEventListener("click", function (e) { if (e.target === box) close(); });
      var x0 = null;
      box.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
      box.addEventListener("touchend", function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) show(cur + (dx < 0 ? 1 : -1)); x0 = null; });
    }
    function show(i) {
      cur = (i + links.length) % links.length;
      var a = links[cur];
      img.src = a.getAttribute("href"); img.alt = a.getAttribute("data-lb") || "";
      cap.textContent = (a.getAttribute("data-lb") || "") + " · " + (cur + 1) + "/" + links.length;
    }
    function key(e) { if (e.key === "Escape") close(); else if (e.key === "ArrowRight") show(cur + 1); else if (e.key === "ArrowLeft") show(cur - 1); }
    function close() { box.hidden = true; document.body.classList.remove("lb-open"); document.removeEventListener("keydown", key); if (last) last.focus(); }
    links.forEach(function (a, i) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        if (!box) build();
        last = a; show(i); box.hidden = false; document.body.classList.add("lb-open");
        document.addEventListener("keydown", key); $(".lb__close", box).focus();
        track("galeria_foto", { foto: a.getAttribute("href") });
      });
    });
  });
  })();
})();
