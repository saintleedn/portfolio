// Interactive terrestrial globe and perspective point field. No WebGL dependency.
(() => {
  const el = (s) => document.querySelector(s),
    sky = el("#sky"),
    front = el("#object");
  const bg = sky.getContext("2d"),
    fg = front.getContext("2d");
  if (!bg || !fg) return;
  const { sin, cos, PI, min, max, abs } = Math,
    tau = PI * 2,
    clamp = (x) => max(0, min(1, x)),
    mix = (a, b, t) => a + (b - a) * t;
  const smooth = (x) => ((x = clamp(x)), x * x * (3 - 2 * x));
  let seed = 43;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function surface(size) {
    const s = document.createElement("canvas");
    s.width = s.height = size;
    return s.getContext("2d");
  }
  const glow = surface(192),
    gradient = glow.createRadialGradient(96, 96, 0, 96, 96, 96);
  ["#fff", "#ff6a4c", "#ff240bcc", "#ff140444", "#ed160d00"].forEach(
    (color, i) => gradient.addColorStop([0, 0.035, 0.09, 0.36, 1][i], color),
  );
  glow.fillStyle = gradient;
  glow.fillRect(0, 0, 192, 192);
  function light(c, x, y, r) {
    c.drawImage(glow.canvas, x - r, y - r, r * 2, r * 2);
  }
  // The SL mark is also the sampling mask for the final particle formation.
  const mark = new Path2D(
    "M9 3h23l-5 7H12l-2 3h15L14 33H0l4-7h7l3-6H0zM35 3h9L31 26h17l-5 7H18Z",
  );
  const sign = surface(96);
  sign.scale(2, 2);
  sign.fill(mark);
  const mask = sign.getImageData(0, 0, 96, 96).data;
  const points = Array.from({ length: 1650 }, () => {
    let m;
    do m = Math.floor(random() * 96 * 72);
    while (!mask[m * 4 + 3]);
    return [
      random() * tau,
      random() * 2 - 1,
      random(),
      ((m % 96) - 48) / 96,
      (Math.floor(m / 96) - 36) / 96,
      random(),
      random(),
    ];
  });
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let area,
    W,
    H,
    dpr,
    mobile,
    n,
    raf,
    time = 0,
    last = 0,
    dirty = true,
    layout = {},
    mx = 0,
    my = 0,
    px = 0,
    py = 0,
    yaw = 0,
    pitch = 0,
    turn = 0,
    inertia = 0,
    grip = null;
  let moved = false;
  const home = el("#home"),
    target = el(".rotate"),
    headline = el(".headline"),
    header = el("header"),
    bar = el("#progress");
  const sections = [...document.querySelectorAll("main section,.map")];
  let meters = [...document.querySelectorAll("dd")].map((dd) => [
    dd.firstChild,
    Number(dd.firstChild.nodeValue.trim()),
  ]);
  function measure() {
    cachedView = null;
    W = innerWidth;
    H = innerHeight;
    mobile = W <= 760;
    dpr = min(
      devicePixelRatio,
      mobile ? 1.6 : 1.35,
      Math.sqrt(2200000 / (W * H)),
    );
    n = mobile ? 620 : W > 1600 ? 1400 : 1050;
    area = Math.ceil(min(W * 1.2, max(420, H * 0.61)));
    front.width = front.height = area * dpr;
    front.style.width = front.style.height = area + "px";
    const ratio = min(dpr, Math.sqrt(1024000 / (W * H)));
    sky.width = W * ratio;
    sky.height = H * ratio;
    bg.setTransform(ratio, 0, 0, ratio, 0, 0);
    for (const node of sections) {
      const r = node.getBoundingClientRect();
      layout[node.id || "map"] = {
        top: r.top + scrollY,
        x: r.left + r.width / 2,
        y: r.top + r.height / 2 + scrollY,
        h: r.height,
      };
    }
    dirty = false;
  }
  function invalidate() {
    dirty = true;
    request();
  }
  new ResizeObserver(invalidate).observe(document.body);
  addEventListener("resize", invalidate);
  addEventListener("scroll", request, { passive: true });
  reduce.addEventListener("change", request);
  document.addEventListener("visibilitychange", () => {
    last = 0;
    request();
  });
  document.addEventListener("pointermove", (e) => {
    if (e.pointerType === "mouse") {
      mx = e.clientX / W - 0.5;
      my = e.clientY / H - 0.5;
    }
    if (grip && e.pointerId === grip.id) {
      let dx = e.clientX - grip.x;
      if (abs(dx) + abs(e.clientY - grip.y) > 1) moved = true;
      yaw += dx * 0.012;
      inertia = dx * 0.008;
      pitch = max(-1.6, min(1.6, pitch + (e.clientY - grip.y) * 0.009));
      grip.x = e.clientX;
      grip.y = e.clientY;
      request();
    }
  });
  target.onpointerdown = (e) => {
    moved = false;
    target.setPointerCapture(e.pointerId);
    grip = { id: e.pointerId, x: e.clientX, y: e.clientY };
    inertia = 0;
  };
  target.onlostpointercapture = () => (grip = null);
  function spin() {
    if (reduce.matches) yaw += PI / 2;
    else turn += PI / 2;
    request();
  }
  el("#drag").onclick = spin;
  target.onclick = (e) => {
    if (!e.detail || !moved) spin();
  };
  target.onkeydown = (e) => {
    if (e.key.startsWith("Arrow")) {
      e.preventDefault();
      yaw += e.key === "ArrowLeft" ? -0.25 : e.key === "ArrowRight" ? 0.25 : 0;
      pitch += e.key === "ArrowUp" ? -0.25 : e.key === "ArrowDown" ? 0.25 : 0;
      request();
    }
  };
  // Rotate the sampled world around its polar axis and cull its far hemisphere.
  const world = (
    window.landPoints || (typeof landPoints !== "undefined" ? landPoints : [])
  ).map(([lon, lat]) => {
    const phi = (lat * PI) / 180,
      l = (lon * PI) / 180;
    return [cos(phi) * sin(l), -sin(phi), cos(phi) * cos(l)];
  });
  const cities = [
    [108.2, 16.05],
    [109.2, 12.24],
    [106.67, 10.82],
  ];
  // Keep the rasterized globe while the angular change remains below half a pixel.
  let cachedView = null,
    visibleGlobe = false;
  function globe(cx, cy, radius, longitude, tilt, opacity) {
    if (opacity <= 0 || radius < 4) return;
    front.style.transform =
      "translate3d(" + (cx - area / 2) + "px," + (cy - area / 2) + "px,0)";
    visibleGlobe = true;
    if (
      cachedView &&
      cachedView.size === front.width &&
      radius === cachedView.radius &&
      opacity === cachedView.opacity &&
      radius *
        dpr *
        (abs(cachedView.longitude - longitude) + abs(cachedView.tilt - tilt)) <
        0.5
    )
      return;
    cachedView = { size: front.width, radius, longitude, tilt, opacity };
    fg.clearRect(0, 0, front.width, front.height);
    const a = cos(longitude),
      b = sin(longitude),
      c = cos(tilt),
      d = sin(tilt);
    fg.save();
    fg.globalAlpha = opacity;
    fg.translate(front.width / 2, front.height / 2);
    fg.scale(radius * dpr, radius * dpr);
    const rim = fg.createRadialGradient(0, 0, 0.08, 0, 0, 1);
    rim.addColorStop(0, "#1b0504fa");
    rim.addColorStop(0.76, "#3c0708e0");
    rim.addColorStop(0.955, "#91140ba8");
    rim.addColorStop(1, "#ff3826d9");
    fg.beginPath();
    fg.arc(0, 0, 1, 0, tau);
    fg.fillStyle = rim;
    fg.fill();
    fg.strokeStyle = "#ff5d42";
    fg.lineWidth = 1 / radius;
    fg.stroke();
    fg.strokeStyle = "#ff8e7442";
    fg.lineWidth = 0.7 / radius;
    fg.beginPath();
    // Geographic grid follows the same geographic projection as the land.
    fg.beginPath();
    for (let j = -5; j <= 5; j++) {
      const t = (j * PI) / 12;
      for (let i = 0; i <= 60; i++) {
        let v = (i * PI) / 60 - PI / 2,
          x = cos(t) * sin(v),
          y = -sin(t),
          z = cos(t) * cos(v);
        if (z * c - y * d < 0) continue;
        fg.lineTo(x, y * c + z * d);
      }
      fg.stroke();
      fg.beginPath();
    }
    for (let j = 0; j < 24; j++) {
      const v = (j * PI) / 12 - longitude;
      for (let i = 0; i <= 48; i++) {
        const u = (i * PI) / 48 - PI / 2,
          x = cos(u) * sin(v),
          y = sin(u),
          z = cos(u) * cos(v);
        if (z * c - y * d > 0) fg.lineTo(x, y * c + z * d);
      }
      fg.stroke();
      fg.beginPath();
    }
    const dot = min(0.019, 2.35 / radius);
    fg.fillStyle = "#ff674b";
    for (let i = 0; i < world.length; i++) {
      const [x, y, z] = world[i],
        depth = z * a + x * b;
      if (depth * c - y * d <= 0) continue;
      fg.fillRect(
        x * a - z * b - dot / 2,
        y * c + depth * d - dot / 2,
        dot,
        dot,
      );
    }
    for (const [lon, lat] of cities) {
      const v = (lon * PI) / 180 - longitude,
        t = (lat * PI) / 180;
      const x = cos(t) * sin(v),
        y = -sin(t),
        z = cos(t) * cos(v);
      if (z * c - y * d > 0) light(fg, x, y * c + z * d, 0.126);
    }
    fg.restore();
  }
  function orbit(x, y, r, t, alpha) {
    bg.save();
    bg.translate(x, y);
    bg.globalAlpha = alpha;
    for (let k = 0; k < 5; k++) {
      bg.save();
      bg.rotate(
        [-0.24, -0.245, 0.16, 0.155, -0.39][k] + 0.045 * sin(t * 0.32 + k),
      );
      let rx = r * [1, 0.94, 0.83, 0.89, 0.69][k],
        ry = r * [0.168, 0.16, 0.19, 0.197, 0.34][k];
      bg.beginPath();
      bg.ellipse(0, 0, rx, ry, 0, 0, tau);
      bg.strokeStyle = [
        "#ff442eff",
        "#ff553680",
        "#ff281bbc",
        "#ff66584a",
        "#ffd6d72a",
      ][k];
      bg.lineWidth = k === 0 ? 1.3 : 0.8;
      bg.stroke();
      let u = t * (0.22 + k * 0.03) + k * 4.73;
      for (let j = 0; j < 6; j++) {
        let angle = u + (j * tau) / 6,
          ox = rx * cos(angle),
          oy = ry * sin(angle);
        if (j % 2 === 0) light(bg, ox, oy, j === 0 ? 32 : 16);
        bg.fillStyle = "#fff";
        bg.fillRect(ox - 1, oy - 1, 2, 2);
      }
      bg.restore();
    }
    bg.restore();
  }
  function field(cx, cy, R, t, g, depth, ending, opacity) {
    bg.save();
    bg.globalAlpha = opacity;
    const stars = [],
      lines = new Path2D();
    let a = t * 0.12 + depth * 2,
      sa = sin(a),
      ca = cos(a);
    for (let i = 0; i < n; i++) {
      const [theta, h, q, lx, ly, s, u] = points[i];
      const v = Math.sqrt(1 - h * h),
        dx = v * cos(theta),
        dz = v * sin(theta);
      const z = dz * ca - dx * sa,
        dist = 1 / (1.45 - z * 0.53);
      const tunnel = 1 + depth * 2.2;
      const rad = R * mix(0.4 + q * 2.9, 0.96 + 0.08 * q, g) * dist;
      let x = (dx * ca + dz * sa) * rad * tunnel,
        y = h * rad * tunnel;
      if (g < 1) {
        x *= 1 + (1 - g) * 0.75;
        y *= 0.85 + 0.15 * g;
      }
      const convergence = smooth(ending * 1.5 - q * 0.5);
      x = cx + mix(x, lx * R * 1.62, convergence);
      y = cy + mix(y, ly * R * 1.62, convergence);
      const b = (0.35 + s * 1.3) * dist * (1 + g * 0.45 + convergence * 0.66);
      if (i < (mobile ? 85 : 151)) {
        for (const p of stars) {
          if ((x - p[0]) ** 2 + (y - p[1]) ** 2 < (R * 0.32) ** 2) {
            lines.moveTo(x, y);
            lines.lineTo(...p);
          }
        }
        stars.push([x, y]);
      }
      if (x < -15 || y < -15 || x > W + 15 || y > H + 15) continue;
      bg.fillStyle = u > 0.85 ? "#ffdfcb" : u > 0.45 ? "#ff4429" : "#ff1a0aa8";
      if (i % 19 === 0 && ending < 0.7) light(bg, x, y, b * 11);
      if (i % 13 === 0 && depth > 0.08) {
        bg.strokeStyle = "#ff6544";
        bg.strokeRect(x, y, b * 6, b * 6);
      } else bg.fillRect(x, y, b, b);
    }
    bg.strokeStyle = "rgba(255,60,36," + (0.13 + g * 0.38) * (1 - ending) + ")";
    bg.lineWidth = 0.8;
    bg.stroke(lines);
    bg.restore();
  }
  // Reconstruct each community photo from a coarse local sample, then uncover the original.
  const photos = [...document.querySelectorAll(".photo")].map((button) => {
    const img = button.querySelector("img");
    const ctx = surface(320);
    ctx.canvas.height = 200;
    ctx.canvas.hidden = true;
    ctx.canvas.setAttribute("aria-hidden", "true");
    button.append(ctx.canvas);
    img.addEventListener("load", request);
    return { ctx, img, button };
  });
  function unveil(still) {
    for (const tile of photos) {
      const { img, ctx, button } = tile;
      if (!img.naturalWidth) continue;
      const top = button.getBoundingClientRect().top;
      const phase = still ? 1 : smooth((H - top) / (H * 0.43));
      if (phase === tile.phase) continue;
      tile.phase = phase;
      ctx.canvas.hidden = phase === 1 || top >= H;
      if (ctx.canvas.hidden) continue;
      const rows = mobile ? 10 : 15,
        cols = rows * 1.6,
        w = 320 / cols;
      ctx.clearRect(0, 0, 320, 200);
      const cut = img.naturalWidth / 1.6,
        off = (img.naturalHeight - cut) / 2;
      const small = tile.sample || (tile.sample = surface(cols));
      small.drawImage(img, 0, off, img.naturalWidth, cut, 0, 0, cols, rows);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(small.canvas, 0, 0, cols, rows, 0, 0, 320, 200);
      ctx.fillStyle = "rgba(138,15,8," + (1 - phase) * 0.8 + ")";
      ctx.fillRect(0, 0, 320, 200);
      for (let i = 0; i < cols * rows; i++) {
        const x = (i % cols) * w,
          y = Math.floor(i / cols) * w;
        const boundary = points[i][5] * 0.57 + (0.43 * y) / 200;
        if (phase > boundary) ctx.clearRect(x, y, w, w);
        else if (boundary - phase > 0.32) {
          ctx.fillStyle = "#0c0808";
          ctx.fillRect(x, y, w + 0.6, w + 0.6);
          ctx.fillStyle = "#fa4635";
          ctx.fillRect(x + w / 2, y + w / 2, 2, 2);
        }
      }
    }
  }
  function frame(now) {
    raf = 0;
    if (document.hidden) return;
    if (dirty) measure();
    let dt = last ? min((now - last) / 1000, 0.06) : 0.016;
    last = now;
    const still = reduce.matches;
    if (!still) {
      time += dt;
      px += (mx - px) * dt * 5;
      py += (my - py) * dt * 5;
      let step = turn * dt * 6;
      yaw += step;
      turn -= step;
      if (!grip) {
        yaw += inertia * dt * 60;
        inertia *= Math.exp(-dt * 5);
      }
    } else {
      px = py = 0;
      inertia = 0;
    }
    const Y = scrollY,
      V = layout.home.h,
      t = still ? 0 : time;
    header.classList.toggle("scrolled", Y > 30);
    bar.style.transform =
      "scaleX(" + Y / max(1, document.documentElement.scrollHeight - H) + ")";
    const focus = (id) => layout[id].y - Y;
    const hero = still ? Number(Y > V * 0.78) : smooth(Y / (V * 0.68)),
      genesis = still ? 1 : smooth((Y / V - 0.54) * 2.25);
    let exploration = smooth(
      (H * 0.64 - focus("about")) / (layout.explore.y - layout.about.y),
    );
    let eco = smooth(
      (H * 0.65 - focus("explore")) / (layout.ecosystem.y - layout.explore.y),
    );
    if (still) {
      exploration = Math.round(exploration);
      eco = Math.round(eco);
    }
    const dashboard = smooth((H - layout.work.top + Y) / (0.78 * H));
    const community = smooth((H - layout.events.top + Y) / H);
    const end = clamp((H - layout.next.top + Y) / H);
    const enter = still ? 1 : smooth(time / 1.45);
    const shift = still ? 0 : sin(t * 0.9) * V * 0.006;
    let x = W * 0.5 + px * 32,
      y = V * (mobile ? 0.485 : 0.514) - Y + shift + py * 14;
    const S = min(V * (mobile ? 0.196 : 0.211), W * (mobile ? 0.448 : 0.29));
    const r = S * (1 + hero * 0.24);
    headline.style.transform = still
      ? "none"
      : "translate(" +
        -px * 17 +
        "px," +
        Y * 0.22 +
        "px) scale(" +
        (1 + hero * 0.24) +
        ")";
    bg.clearRect(0, 0, W, H);
    visibleGlobe = false;
    if (hero < 1) {
      bg.save();
      bg.globalAlpha = 1 - hero;
      bg.globalCompositeOperation = "lighter";
      light(bg, x, y, r * 2.65);
      light(bg, x + px * r, y + py * r, r * 1.33);
      orbit(
        x,
        y,
        min(W * (mobile ? 0.57 : 0.468), r * 3.22),
        t + hero * 4,
        1 - hero,
      );
      bg.restore();
      field(x, y, r * 1.25, t + hero * 4, 0, hero, 0, 1 - hero);
      if (!still) bg.globalAlpha = 1 - hero;
      globe(
        x,
        y,
        r * (mobile ? 1 : 1.065),
        1.12 -
          yaw +
          px * 0.63 +
          sin(t * 0.18) * 0.35 +
          (1 - enter) * 1.12 +
          hero * 1.9,
        0.16 + py * 0.35 + pitch,
        1 - hero,
      );
      home.style.setProperty("--avatar-x", (-px * 12).toFixed(1) + "px");
      bg.globalAlpha = fg.globalAlpha = 1;
    }
    if (hero > 0.15 && dashboard < 1) {
      const p = mobile ? 0.5 : 0.735;
      let ax = mix(W * p, W * (1 - p), exploration),
        ay = mobile ? layout.about.top - Y + H * 0.235 : H * 0.5;
      if (mobile) ay = mix(ay, layout.explore.top - Y + H * 0.225, exploration);
      ax = mix(ax, layout.map.x, eco);
      ay = mix(ay, focus("map"), eco);
      const size = min(W * (mobile ? 0.33 : 0.22), H * (mobile ? 0.16 : 0.3));
      const reveal = (1 - dashboard) * smooth((hero - 0.42) * 1.75);
      let zoom = sin(exploration * PI) * 0.74 + exploration * (1 - eco) * 0.24;
      if (mobile) {
        const view1 = layout.about.top - Y + H * 0.213,
          view2 = layout.explore.top - Y + H * 0.213;
        if (view1 > -H * 0.25) {
          ay = view1;
          zoom = 0;
        } else if (view2 > -H * 0.25) {
          ay = view2;
          zoom = 0.12;
        } else {
          ay = focus("map");
          zoom = 0;
        }
      }
      bg.globalAlpha = reveal;
      light(bg, ax, ay, size * 1.25);
      bg.globalAlpha = 1;
      field(
        ax,
        ay,
        size * (0.025 + 0.975 * genesis),
        t + exploration * 5 + eco * 2,
        1,
        zoom,
        0,
        reveal,
      );
      if (exploration > 0.08 && (!mobile || (ay > 0 && ay < H * 1.3))) {
        globe(
          ax,
          ay,
          size * (0.63 - 0.32 * eco),
          1.65 - yaw + sin(t * 0.28) * 0.44 + exploration * PI * 2,
          0.25 + pitch,
          reveal *
            (1 - eco) *
            (mobile ? 1 : 1 - 0.85 * sin(exploration * PI) ** 4),
        );
        fg.globalAlpha = 1;
      }
    }
    if (!visibleGlobe && cachedView) {
      fg.clearRect(0, 0, front.width, front.height);
      cachedView = null;
    }
    const meter = still ? 1 : smooth(dashboard * 1.36);
    if (meter !== frame.meter) {
      frame.meter = meter;
      el("#work").style.setProperty("--meter", meter);
      for (let [node, val] of meters) node.nodeValue = Math.round(val * meter);
    }
    if (
      layout.events.top - Y < H &&
      focus("events") + layout.events.h * 0.5 > 0
    )
      unveil(still);
    if (dashboard > 0 && end < 1) {
      const q = dashboard * (1 - end);
      bg.globalAlpha = q * 0.65;
      bg.beginPath();
      for (let i = 0; i < 90; i++) {
        let xx = (W * i) / 89,
          yy =
            H *
            (0.45 +
              0.15 * sin(i * 0.16 + Y * 0.002) +
              0.07 * cos(i * 0.29 + Y * 0.0025));
        bg.moveTo(xx, yy);
        bg.lineTo(xx, yy + H * (0.08 + points[i][2] * 0.23));
      }
      bg.lineWidth = 1;
      bg.strokeStyle = "#ad221d55";
      bg.stroke();
      bg.globalAlpha = 1;
      el("#events").style.setProperty(
        "--angle",
        (1 - community) * (still ? 0 : 52) + "deg",
      );
    }
    if (end > 0) {
      const finish = still ? 1 : smooth((end - 0.16) * 1.27);
      const ex = W / 2,
        ey = layout.next.top - Y + layout.next.h * 0.282;
      const scale = min(W * 0.35, H * 0.205) * mix(0.58, 1, finish);
      bg.save();
      bg.translate(ex, ey);
      bg.scale((scale * 1.62) / 48, (scale * 1.62) / 48);
      bg.translate(-24, -18);
      bg.globalAlpha = smooth((finish - 0.78) / 0.22) * 0.85;
      bg.fillStyle = "#f02619";
      bg.fill(mark);
      bg.restore();
      field(ex, ey, scale, t + end * 3, 1, 1 - end, finish, end);
    }
    if (!still && (hero < 1 || dashboard < 1 || grip)) request();
  }
  function request() {
    if (!raf && !document.hidden) raf = requestAnimationFrame(frame);
  }
  request();
})();
