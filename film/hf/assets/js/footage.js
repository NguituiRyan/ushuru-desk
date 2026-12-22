/* Ushuru Desk film: helpers for the flat product shots. The real recording
   sits in a browser window on the studio floor; a camera wrapper pushes in on
   the part that matters, and callouts live inside the camera so they track. */
(function () {
  "use strict";
  const UD = (window.UD = window.UD || {});
  const WIN = (UD.WIN = { x: 160, y: 67, bar: 46, w: 1600, h: 900 });

  // Page CSS px (the recorded viewport) to stage px, for a page drawn at scale k.
  UD.pageToStage = (k, px, py) => [WIN.x + px * k, WIN.y + WIN.bar + py * k];

  // Camera transform that puts the centre of a page rect at the anchor point.
  UD.camFor = function (k, shot) {
    if (!shot.rect) {
      // the whole window, optionally scaled about the frame centre
      const s = shot.s || 1;
      return { x: 960 - 960 * s, y: 540 - 540 * s, scale: s };
    }
    const r = shot.rect;
    const c = UD.pageToStage(k, r[0] + r[2] / 2, r[1] + r[3] / 2);
    const a = shot.anchor || [960, 540];
    return { x: a[0] - shot.s * c[0], y: a[1] - shot.s * c[1], scale: shot.s };
  };

  // shots: [{t, rect?, s, anchor?, dur?, ease?}] — the first is the opening framing.
  UD.camMoves = function (tl, cam, k, shots) {
    let prev = UD.camFor(k, shots[0]);
    tl.set(cam, Object.assign({ transformOrigin: "0 0" }, prev), 0);
    for (let i = 1; i < shots.length; i++) {
      const to = UD.camFor(k, shots[i]);
      tl.fromTo(cam, Object.assign({}, prev), Object.assign({ duration: shots[i].dur || 0.55, ease: shots[i].ease || "power2.inOut", immediateRender: false }, to), shots[i].t);
      prev = to;
    }
    return prev;
  };

  // A callout around a page rect: the box draws on, the label lands, both leave together.
  // el holds <svg><rect pathLength="1"/></svg> and an optional .ud-label. s = camera scale while it shows.
  UD.callout = function (tl, el, o) {
    const scale = o.k * o.s;
    const rect = el.querySelector("rect");
    const label = el.querySelector(".ud-label");
    rect.setAttribute("rx", (10 / scale).toFixed(2));
    rect.style.strokeWidth = (3 / scale).toFixed(3) + "px";
    if (label) {
      label.style.fontSize = (28 / scale).toFixed(2) + "px";
      label.style.padding = (8 / scale).toFixed(2) + "px " + (16 / scale).toFixed(2) + "px";
      label.style.marginBottom = (12 / scale).toFixed(2) + "px";
      if (o.below) {
        label.style.bottom = "auto";
        label.style.top = "100%";
        label.style.marginTop = (12 / scale).toFixed(2) + "px";
      }
    }
    tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.05, ease: "none" }, o.t);
    tl.fromTo(rect, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.35, ease: "power3.out" }, o.t);
    if (label) tl.fromTo(label, { opacity: 0, filter: "blur(6px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.2, ease: "expo.out" }, o.t + 0.18);
    tl.to(el, { opacity: 0, duration: 0.16, ease: "power2.in" }, o.out);
  };

  // Words that land one by one: blur 6 -> 0 and opacity, 0.13 s each, `gap` apart.
  UD.words = function (tl, el, t, gap) {
    const ws = el.querySelectorAll(".w");
    ws.forEach((w, i) => tl.fromTo(w, { opacity: 0, filter: "blur(6px)" }, { opacity: 1, filter: "blur(0px)", duration: 0.13, ease: "power2.out" }, t + i * (gap || 0.08)));
    return t + ws.length * (gap || 0.08);
  };
  // Leave word by word with a blur-out.
  UD.wordsOut = function (tl, el, t, gap) {
    el.querySelectorAll(".w").forEach((w, i) => tl.to(w, { opacity: 0, filter: "blur(6px)", duration: 0.15, ease: "power2.in" }, t + i * (gap || 0.04)));
  };
})();
