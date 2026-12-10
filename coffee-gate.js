/*
  Coffee gate for tjdevane.github.io/portfolio
  Press and hold to brew a cup, then the portfolio opens.
  Works with mouse, touch (phone/tablet), and keyboard (hold Space or Enter).
  Shows once per browser visit. Skip link and Escape close it right away.
*/
(function () {
  var KEY = "coffeeGateDone";
  try { if (sessionStorage.getItem(KEY)) return; } catch (e) {}

  var FULL = 1500;   // ms of holding to fill the cup
  var DRAIN = 500;   // ms to drain if released early

  var css = "\
#cg-overlay{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(26,26,26,.45);opacity:1;transition:opacity .5s ease;-webkit-tap-highlight-color:transparent}\
#cg-overlay.cg-hide{opacity:0;pointer-events:none}\
#cg-modal{position:relative;width:100%;max-width:360px;outline:none;background:#fff;border-radius:20px;padding:46px 24px 28px;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.12);font-family:Inter,system-ui,sans-serif;color:var(--text-primary,#1a1a1a)}\
#cg-title{font-family:'Playfair Display',Georgia,serif;font-weight:600;font-size:clamp(22px,6vw,26px);line-height:1.2;margin:0 0 14px;color:inherit}\
#cg-title::before,#cg-title::after{content:none!important;display:none!important}\
#cg-art{display:block;width:min(170px,50vw);height:auto;margin:0 auto 20px}\
#cg-brew{-webkit-appearance:none;appearance:none;border:0;cursor:pointer;min-height:48px;min-width:170px;padding:12px 30px;border-radius:999px;background:var(--accent,#4e7c59);color:#fff;font:600 16px Inter,system-ui,sans-serif;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;transition:background .15s,transform .1s}\
#cg-brew:hover{background:var(--accent-hover,#3b5e47)}\
#cg-brew.cg-down{transform:scale(.97)}\
#cg-brew:focus-visible{outline:3px solid var(--accent-on-dark,#9cc7a7);outline-offset:3px}\
#cg-skip{position:absolute;top:10px;right:10px;min-height:36px;padding:6px 10px;border:0;background:none;cursor:pointer;font:400 13px Inter,system-ui,sans-serif;color:var(--text-secondary,#555)}\
#cg-skip:hover{color:var(--text-primary,#1a1a1a);text-decoration:underline}\
.cg-steam{opacity:0;transform:translateY(6px);transition:opacity .4s ease,transform .9s ease}\
.cg-steam.cg-on{opacity:1;transform:translateY(-4px)}\
@media (prefers-reduced-motion:reduce){#cg-overlay,.cg-steam,#cg-brew{transition:none}}";

  var svg = '\
<svg id="cg-art" viewBox="0 0 200 190" aria-hidden="true" focusable="false">\
<circle cx="100" cy="100" r="88" fill="var(--accent-soft,#e8f0ea)"/>\
<defs><clipPath id="cg-cup"><path d="M63 112H107V150Q107 163 94 163H76Q63 163 63 150Z"/></clipPath></defs>\
<g fill="#fff" stroke="#1a1a1a" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">\
<rect x="40" y="22" width="120" height="38" rx="8"/><rect x="128" y="60" width="32" height="108"/>\
<rect x="34" y="168" width="132" height="10" rx="4"/><rect x="76" y="60" width="18" height="9" rx="2"/></g>\
<circle cx="58" cy="41" r="5" fill="var(--accent,#4e7c59)"/>\
<rect id="cg-stream" x="83" y="69" width="4" height="43" rx="2" fill="#7a5233" opacity="0"/>\
<path d="M60 110H110V150Q110 166 94 166H76Q60 166 60 150Z" fill="#fff"/>\
<rect id="cg-fill" x="60" y="163" width="50" height="0" fill="#7a5233" clip-path="url(#cg-cup)"/>\
<g fill="none" stroke="#1a1a1a" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">\
<path d="M60 110H110V150Q110 166 94 166H76Q60 166 60 150Z"/><path d="M110 122Q124 122 124 134Q124 146 110 146"/></g>\
<g fill="none" stroke="var(--accent,#4e7c59)" stroke-width="2" stroke-linecap="round">\
<path class="cg-steam" d="M74 102q-5-8 0-16q5-8 0-16"/>\
<path class="cg-steam" style="transition-delay:.1s" d="M85 102q-5-8 0-16q5-8 0-16"/>\
<path class="cg-steam" style="transition-delay:.2s" d="M96 102q-5-8 0-16q5-8 0-16"/></g></svg>';

  function init() {
    var style = document.createElement("style");
    style.textContent = css;
    document.head.appendChild(style);

    var overlay = document.createElement("div");
    overlay.id = "cg-overlay";
    overlay.innerHTML =
      '<div id="cg-modal" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="cg-title">' +
      '<button id="cg-skip" type="button">Skip</button>' +
      '<h2 id="cg-title">Brewing something good.</h2>' + svg +
      '<button id="cg-brew" type="button" aria-label="Hold to brew. Press and hold Space or Enter.">Hold to brew</button>' +
      "</div>";
    document.body.appendChild(overlay);

    var prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";

    var brew = document.getElementById("cg-brew");
    var fill = document.getElementById("cg-fill");
    var stream = document.getElementById("cg-stream");
    var steam = overlay.querySelectorAll(".cg-steam");
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

    var p = 0, holding = false, done = false, last = 0, raf = null;

    function draw() {
      var h = 53 * p;
      fill.setAttribute("y", 163 - h);
      fill.setAttribute("height", h);
      stream.setAttribute("opacity", holding && !done ? 1 : 0);
    }
    function tick(t) {
      var dt = last ? t - last : 16; last = t;
      p = holding ? Math.min(1, p + dt / FULL) : Math.max(0, p - dt / DRAIN);
      draw();
      if (p >= 1 && !done) { finish(); return; }
      if (holding || p > 0) raf = requestAnimationFrame(tick); else { raf = null; last = 0; }
    }
    function start() {
      if (done || holding) return;
      holding = true;
      brew.classList.add("cg-down");
      brew.textContent = "Brewing…";
      if (!raf) { last = 0; raf = requestAnimationFrame(tick); }
    }
    function stop() {
      brew.classList.remove("cg-down");
      if (done || !holding) return;
      holding = false;
      brew.textContent = "Hold to brew";
    }
    function close() {
      try { sessionStorage.setItem(KEY, "1"); } catch (e) {}
      overlay.classList.add("cg-hide");
      document.documentElement.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onEsc);
      document.removeEventListener("visibilitychange", onHide);
      setTimeout(function () { overlay.remove(); style.remove(); }, reduce ? 0 : 600);
    }
    function finish() {
      done = true; holding = false; raf = null; last = 0; draw();
      brew.classList.remove("cg-down");
      brew.textContent = "Ready";
      if (reduce) { setTimeout(close, 300); return; }
      for (var i = 0; i < steam.length; i++) steam[i].classList.add("cg-on");
      setTimeout(close, 1100);
    }
    function onEsc(e) { if (e.key === "Escape") close(); }
    function onHide() { if (document.hidden) stop(); }

    // Mouse, touch and pen all arrive as pointer events (iOS 13+, Android, desktop)
    brew.addEventListener("pointerdown", function (e) {
      if (e.button !== undefined && e.button > 0) return;
      e.preventDefault();
      try { brew.setPointerCapture(e.pointerId); } catch (err) {}
      start();
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (ev) {
      brew.addEventListener(ev, stop);
    });
    brew.addEventListener("contextmenu", function (e) { e.preventDefault(); });

    // Keyboard: hold Space or Enter
    brew.addEventListener("keydown", function (e) {
      if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); start(); }
    });
    brew.addEventListener("keyup", function (e) {
      if (e.key === " " || e.key === "Enter") { e.preventDefault(); stop(); }
    });
    brew.addEventListener("blur", stop);

    document.getElementById("cg-skip").addEventListener("click", close);
    document.addEventListener("keydown", onEsc);
    document.addEventListener("visibilitychange", onHide);

    // Move focus into the dialog without showing a ring; Tab reaches the button, Space/Enter also brew from here
    document.getElementById("cg-modal").focus({ preventScroll: true });
    document.getElementById("cg-modal").addEventListener("keydown", function (e) {
      if (e.target !== this) return;
      if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); brew.focus(); start(); }
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
