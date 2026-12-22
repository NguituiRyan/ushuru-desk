/* Ushuru Desk film: the green studio and its objects, built in code with
   three.js r147 (the global THREE loaded by index.html). Nothing here reads a
   clock: every scene calls renderAt(t) with its own timeline time. */
(function () {
  "use strict";
  const UD = (window.UD = window.UD || {});
  const W = 1920;
  const H = 1080;
  THREE.ColorManagement.legacyMode = false; // hex colours are sRGB, as in the site's CSS

  UD.C = {
    green: 0x0b5d3b,
    greenDark: 0x08452c,
    horizon: 0x05301f,
    paper: 0xf6f4ee,
    paperEdge: 0xe4dfd2,
    line: 0xdcd8cc,
    ink: 0x17251f,
    amber: 0xf2c14e,
    graphite: 0x2b2f2c,
    glass: 0x0d100f,
    slate: 0x1b3a5b,
  };
  UD.css = { green: "#0b5d3b", greenDark: "#08452c", paper: "#f6f4ee", ink: "#17251f", inkSoft: "#3d4d45", muted: "#5b6a62", amber: "#f2c14e", line: "#dcd8cc", slate: "#1b3a5b" };
  UD.font = { serif: '"Playfair Display"', sans: '"Inter"', mono: '"IBM Plex Mono"' };

  // ---- time helpers -------------------------------------------------------
  const E = (UD.ease = {
    lin: (t) => t,
    inOut2: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
    inOut3: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    out3: (t) => 1 - Math.pow(1 - t, 3),
    in3: (t) => t * t * t,
    outExpo: (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
  });
  UD.clamp01 = (x) => Math.max(0, Math.min(1, x));
  UD.seg = (t, a, b) => UD.clamp01((t - a) / (b - a));
  UD.lerp = (a, b, p) => a + (b - a) * p;

  // Camera keys: [{t, pos:[x,y,z], look:[x,y,z], fov, ease}] — each key's ease
  // shapes the move that ends on it. Between moves the camera holds.
  UD.camAt = function (keys, t) {
    let i = 0;
    while (i < keys.length - 1 && t >= keys[i + 1].t) i++;
    const a = keys[i];
    const b = keys[Math.min(i + 1, keys.length - 1)];
    if (a === b || t <= a.t) return { pos: a.pos, look: a.look, fov: a.fov };
    const p = (E[b.ease || "inOut2"] || E.inOut2)(UD.seg(t, a.t, b.t));
    const mix = (u, v) => u.map((x, k) => UD.lerp(x, v[k], p));
    return { pos: mix(a.pos, b.pos), look: mix(a.look, b.look), fov: UD.lerp(a.fov, b.fov, p) };
  };
  UD.applyCam = function (camera, c) {
    camera.position.set(c.pos[0], c.pos[1], c.pos[2]);
    if (camera.fov !== c.fov) {
      camera.fov = c.fov;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(c.look[0], c.look[1], c.look[2]);
  };
  // Where a world point lands on the 1920x1080 frame (for tracked HTML labels).
  UD.project = function (camera, v) {
    const p = new THREE.Vector3(v[0], v[1], v[2]).project(camera);
    return { x: (p.x * 0.5 + 0.5) * W, y: (-p.y * 0.5 + 0.5) * H, behind: p.z > 1 };
  };

  // ---- fonts and textures -------------------------------------------------
  UD.fontsReady = Promise.all([
    document.fonts.load('700 120px "Playfair Display"'),
    document.fonts.load('400 60px "Playfair Display"'),
    document.fonts.load('600 40px "Inter"'),
    document.fonts.load('700 40px "Inter"'),
    document.fonts.load('400 40px "IBM Plex Mono"'),
  ]).catch(() => null);

  UD.canvasTex = function (w, h, draw) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 8;
    return t;
  };
  // Resolves with the texture once the image has decoded.
  UD.loadTex = function (src) {
    return new Promise((resolve, reject) => {
      new THREE.TextureLoader().load(
        src,
        (t) => {
          t.encoding = THREE.sRGBEncoding;
          t.anisotropy = 8;
          resolve(t);
        },
        undefined,
        reject,
      );
    });
  };
  // A scene's async build: fonts first, then its images, then build(); the
  // runtime holds rendering on window.__hf.buildReady[key] until it resolves.
  UD.whenReady = function (key, images, build) {
    window.__hf = window.__hf || {};
    window.__hf.buildReady = window.__hf.buildReady || {};
    const p = UD.fontsReady.then(() => Promise.all(images.map(UD.loadTex))).then(build);
    window.__hf.buildReady[key] = p;
    return p;
  };
  UD.roundRect = function (g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  };

  // ---- the stage ----------------------------------------------------------
  UD.stage = function (canvas, opts) {
    opts = opts || {};
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    renderer.setSize(W, H, false);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = opts.exposure || 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    const horizon = new THREE.Color(opts.horizon || UD.C.horizon);
    scene.background = horizon;
    scene.fog = new THREE.Fog(horizon, opts.fogNear || 13, opts.fogFar || 34);
    scene.add(UD.sweep(opts.ground || UD.C.green));

    scene.add(new THREE.HemisphereLight(0xe6f4ec, 0x062a1b, 0.6));
    const key = new THREE.DirectionalLight(0xfff1d6, 2.2);
    key.position.set(-6, 9, 7);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    scene.add(key, key.target);
    const rim = new THREE.DirectionalLight(0xcfe8ff, 1.2);
    rim.position.set(6, 4, -6);
    scene.add(rim);

    const camera = new THREE.PerspectiveCamera(opts.fov || 32, W / H, 0.05, 200);
    return { renderer, scene, camera, key, render: () => renderer.render(scene, camera) };
  };

  // A seamless studio sweep: floor, a quarter-round cove, then the back wall.
  UD.sweep = function (color) {
    const R = 4;
    const floorLen = 22;
    const wallH = 14;
    const zFront = 14;
    const arc = (Math.PI * R) / 2;
    const total = floorLen + arc + wallH;
    const geo = new THREE.PlaneGeometry(70, total, 1, 120);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const s = p.getY(i) + total / 2;
      let y;
      let z;
      if (s <= floorLen) {
        y = 0;
        z = zFront - s;
      } else if (s <= floorLen + arc) {
        const a = (s - floorLen) / R;
        y = R - R * Math.cos(a);
        z = zFront - floorLen - R * Math.sin(a);
      } else {
        y = R + (s - floorLen - arc);
        z = zFront - floorLen - R;
      }
      p.setXYZ(i, p.getX(i), y, z);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.93, metalness: 0 }));
    mesh.receiveShadow = true;
    return mesh;
  };

  const std = (color, rough, metal) => new THREE.MeshStandardMaterial({ color, roughness: rough == null ? 0.8 : rough, metalness: metal || 0 });
  const shadowy = (m) => {
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };

  // A low paper plinth (table) the props stand on.
  UD.plinth = function (w, h, d, color) {
    const m = shadowy(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), std(color || 0xefebe1, 0.85)));
    m.position.y = h / 2;
    return m;
  };

  // ---- the desk calendar --------------------------------------------------
  function pageTexture(month, note) {
    return UD.canvasTex(640, 768, (g, w, h) => {
      g.fillStyle = UD.css.paper;
      g.fillRect(0, 0, w, h);
      g.fillStyle = UD.css.green;
      g.fillRect(0, 0, w, 168);
      g.fillStyle = UD.css.paper;
      g.font = "700 92px " + UD.font.serif;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(month.split("").join(String.fromCharCode(8202)), w / 2, 92);
      g.fillStyle = UD.css.ink;
      g.font = "700 380px " + UD.font.serif;
      g.fillText("30", w / 2, 420);
      g.fillStyle = UD.css.inkSoft;
      g.font = "600 54px " + UD.font.sans;
      g.fillText("2027", w / 2, 640);
      if (note) {
        g.fillStyle = UD.css.muted;
        g.font = "600 34px " + UD.font.sans;
        g.fillText(note, w / 2, 712);
      }
    });
  }

  // Returns {group, setCurl(theta), setFly(p)}. The front page (JUNE) curls
  // over the binding and flies off, revealing the page beneath (APRIL).
  UD.calendar = function () {
    const group = new THREE.Group();
    const PW = 1.0;
    const PH = 1.2;
    const pad = new THREE.Group();
    pad.rotation.x = -0.22; // leans back on its easel
    pad.position.y = PH / 2 + 0.06;
    group.add(pad);

    const stackDepth = 0.12;
    const under = pageTexture("APRIL", "Return deadline");
    const side = std(UD.C.paperEdge, 0.9);
    const stack = shadowy(
      new THREE.Mesh(new THREE.BoxGeometry(PW, PH, stackDepth), [
        side,
        side,
        side,
        side,
        new THREE.MeshStandardMaterial({ map: under, roughness: 0.85 }),
        std(UD.C.green, 0.7),
      ]),
    );
    pad.add(stack);

    const binding = shadowy(new THREE.Mesh(new THREE.BoxGeometry(PW + 0.06, 0.09, stackDepth + 0.05), std(UD.C.greenDark, 0.5, 0.2)));
    binding.position.set(0, PH / 2 + 0.03, 0.01);
    pad.add(binding);
    const easel = shadowy(new THREE.Mesh(new THREE.BoxGeometry(0.7, PH * 0.95, 0.03), std(UD.C.greenDark, 0.6)));
    easel.position.set(0, -0.06, -0.32);
    easel.rotation.x = 0.5;
    pad.add(easel);

    // The curling page: rows from the hinge (top) to the bottom edge.
    const ROWS = 48;
    const geo = new THREE.PlaneGeometry(PW, PH, 1, ROWS);
    const front = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: pageTexture("JUNE", "Last year's deadline"), roughness: 0.85, side: THREE.FrontSide }));
    const back = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xece8de, roughness: 0.9, side: THREE.BackSide }));
    front.castShadow = back.castShadow = true;
    const page = new THREE.Group();
    page.add(front, back);
    const hinge = new THREE.Group(); // origin on the binding line
    hinge.position.set(0, PH / 2, stackDepth / 2 + 0.003);
    hinge.add(page);
    pad.add(hinge);

    const pos = geo.attributes.position;
    function setCurl(theta) {
      // integrate the page from the hinge downward; angle grows towards the free edge
      let y = 0;
      let z = 0;
      const step = PH / ROWS;
      for (let r = 0; r <= ROWS; r++) {
        if (r > 0) {
          const d = (r - 0.5) / ROWS;
          const phi = theta * Math.pow(d, 1.7);
          y += -Math.cos(phi) * step;
          z += Math.sin(phi) * step;
        }
        for (let c = 0; c < 2; c++) {
          const i = r * 2 + c;
          pos.setXYZ(i, c === 0 ? -PW / 2 : PW / 2, y, z);
        }
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    }
    function setFly(p) {
      // after the tear: lift, drift right and tumble out of frame
      const e = E.in3(p);
      hinge.position.set(e * 2.4, PH / 2 + e * 1.6, stackDepth / 2 + 0.003 + e * 1.2);
      hinge.rotation.set(-e * 0.9, e * 0.5, -e * 1.1);
      page.visible = p < 1;
    }
    setCurl(0);
    return { group, setCurl, setFly, pageHeight: PH };
  };

  // ---- a generic, unbranded laptop ---------------------------------------
  UD.laptop = function (screenTex) {
    const group = new THREE.Group();
    const BW = 1.9;
    const BD = 1.25;
    const BH = 0.05;
    const metal = std(UD.C.graphite, 0.45, 0.6);
    const base = shadowy(new THREE.Mesh(new THREE.BoxGeometry(BW, BH, BD), metal));
    base.position.y = BH / 2;
    group.add(base);
    const well = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 0.56), std(0x1a1d1b, 0.7));
    well.rotation.x = -Math.PI / 2;
    well.position.set(0, BH + 0.001, -0.22);
    group.add(well);
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.36), std(0x3a3f3b, 0.35, 0.5));
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(0, BH + 0.001, 0.33);
    group.add(pad);

    const lid = new THREE.Group();
    lid.position.set(0, BH, -BD / 2);
    lid.rotation.x = -0.26; // opened past upright
    group.add(lid);
    const LH = 1.08;
    const bezel = std(UD.C.glass, 0.25, 0.1);
    const shell = shadowy(new THREE.Mesh(new THREE.BoxGeometry(BW, LH, 0.035), [metal, metal, metal, metal, bezel, metal]));
    shell.position.set(0, LH / 2, 0);
    lid.add(shell);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.9), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }));
    screen.position.set(0, LH / 2 + 0.02, 0.0185);
    lid.add(screen);
    group.userData.screen = screen;
    return group;
  };
  // World-space centre and normal of the laptop screen (for the push-through).
  UD.screenFrame = function (laptop) {
    laptop.updateMatrixWorld(true);
    const s = laptop.userData.screen;
    const c = new THREE.Vector3();
    s.getWorldPosition(c);
    const n = new THREE.Vector3(0, 0, 1).applyQuaternion(s.getWorldQuaternion(new THREE.Quaternion()));
    return { c, n };
  };

  // ---- a site on a plinth: a standing slab showing a real page ------------
  UD.labelTex = function (text, opts) {
    opts = opts || {};
    return UD.canvasTex(opts.w || 1024, opts.h || 128, (g, w, h) => {
      g.fillStyle = opts.bg || "#efebe1";
      g.fillRect(0, 0, w, h);
      g.fillStyle = opts.color || UD.css.ink;
      g.font = (opts.weight || 400) + " " + (opts.size || 54) + "px " + (opts.family || UD.font.mono);
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(text, w / 2, h / 2 + 2);
    });
  };
  UD.siteSlab = function (pageTex, hostname, opts) {
    opts = opts || {};
    const group = new THREE.Group();
    const SW = opts.w || 1.6;
    const SH = SW * (9 / 16);
    const base = shadowy(new THREE.Mesh(new THREE.BoxGeometry(SW + 0.3, 0.42, 0.9), std(0xefebe1, 0.85)));
    base.position.y = 0.21;
    group.add(base);
    if (hostname) {
      const lab = new THREE.Mesh(new THREE.PlaneGeometry(SW + 0.2, (SW + 0.2) / 8), new THREE.MeshStandardMaterial({ map: UD.labelTex(hostname), roughness: 0.85 }));
      lab.position.set(0, 0.21, 0.451);
      group.add(lab);
    }
    const frame = shadowy(new THREE.Mesh(new THREE.BoxGeometry(SW + 0.06, SH + 0.06, 0.05), std(opts.frame || UD.C.greenDark, 0.5, 0.15)));
    frame.position.set(0, 0.42 + 0.04 + (SH + 0.06) / 2, 0);
    group.add(frame);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({ map: pageTex, toneMapped: false }));
    face.position.set(0, frame.position.y, 0.026);
    group.add(face);
    group.userData.face = face;
    group.userData.faceY = frame.position.y;
    return group;
  };

  // ---- the AI model: a plain slab with a speech-bubble mark, never lit up --
  UD.modelSlab = function () {
    const group = new THREE.Group();
    const tex = UD.canvasTex(800, 460, (g, w, h) => {
      g.fillStyle = "#dfe6e1";
      g.fillRect(0, 0, w, h);
      g.strokeStyle = UD.css.inkSoft;
      g.lineWidth = 14;
      UD.roundRect(g, 250, 70, 300, 190, 40);
      g.stroke();
      g.beginPath();
      g.moveTo(330, 258);
      g.lineTo(300, 320);
      g.lineTo(390, 258);
      g.stroke();
      g.fillStyle = UD.css.ink;
      g.font = "600 74px " + UD.font.sans;
      g.textAlign = "center";
      g.fillText("AI model", w / 2, 410);
    });
    const slab = shadowy(new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.8, 0.06), [std(0xc9d3cc), std(0xc9d3cc), std(0xc9d3cc), std(0xc9d3cc), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }), std(0xc9d3cc)]));
    group.add(slab);
    const post = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.6, 16), std(0x9aa79f, 0.5, 0.4)));
    post.position.y = -1.7;
    group.add(post);
    return group;
  };

  // ---- the sealed P9: a paper folder with a green seal --------------------
  UD.p9Folder = function () {
    const tex = UD.canvasTex(720, 504, (g, w, h) => {
      g.fillStyle = UD.css.paper;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = UD.css.line;
      g.lineWidth = 4;
      g.strokeRect(10, 10, w - 20, h - 20);
      g.fillStyle = UD.css.ink;
      g.font = "700 72px " + UD.font.serif;
      g.fillText("P9 · 2026", 46, 104);
      g.fillStyle = UD.css.line;
      for (let i = 0; i < 5; i++) g.fillRect(46, 150 + i * 46, 360 - (i % 2) * 90, 16);
      g.fillStyle = UD.css.green;
      g.beginPath();
      g.arc(560, 330, 112, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = UD.css.amber;
      g.font = "700 40px " + UD.font.sans;
      g.textAlign = "center";
      g.fillText("private", 560, 322);
      g.fillText("context", 560, 366);
    });
    const m = shadowy(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 0.02), [std(UD.C.paperEdge), std(UD.C.paperEdge), std(UD.C.paperEdge), std(UD.C.paperEdge), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }), std(0xe9e4d8)]));
    return m;
  };

  // ---- a path that draws on (a thin amber tube) ---------------------------
  UD.path = function (points, radius) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    const geo = new THREE.TubeGeometry(curve, 240, radius || 0.012, 10, false);
    const mesh = new THREE.Mesh(geo, std(UD.C.amber, 0.55));
    mesh.castShadow = true;
    const full = geo.index.count;
    mesh.userData.curve = curve;
    mesh.userData.setDrawn = (p) => geo.setDrawRange(0, Math.floor((UD.clamp01(p) * full) / 6) * 6);
    mesh.userData.setDrawn(0);
    return mesh;
  };
})();
