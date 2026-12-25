const $ = (q) => document.querySelector(q);
const mapEl = $("#map"),
  land = $("#land"),
  pins = $("#pins");
const merc = (y) => (180 / Math.PI) * Math.asinh(Math.tan((y * Math.PI) / 180));
const inverse = (y) => (180 / Math.PI) * Math.atan(Math.sinh((y * Math.PI) / 180));
const shapes = Object.entries(catalog.europe)
  .map(([id, polys]) => {
    const d = polys
      .flatMap((p) =>
        p.map((r) => "M" + r.map(([x, y]) => x + "," + (-merc(y)).toFixed(4)).join("L") + "Z"),
      )
      .join("");
    return '<path vector-effect="non-scaling-stroke" id="geo-' + id + '" d="' + d + '"/>';
  })
  .join("");
const labels = [
  ["PORTOGALLO", 39.5, -8.1],
  ["SPAGNA", 39.6, -3.3],
  ["FRANCIA", 46.6, 2.1],
  ["ITALIA", 42.4, 12.9],
  ["IRLANDA", 52.4, -8.6],
  ["REGNO UNITO", 54.9, -2.8],
  ["GERMANIA", 51.3, 9.3],
  ["POLONIA", 52, 19.5],
  ["SVEZIA", 61.2, 15.2],
  ["NORVEGIA", 61.8, 8.9],
  ["FINLANDIA", 63.1, 26.8],
  ["DANIMARCA", 56.8, 9.3],
  ["PAESI BASSI", 52.8, 5.4],
  ["BELGIO", 50.4, 4.6],
  ["AUSTRIA", 47.55, 14.4],
  ["SVIZZERA", 46.8, 8],
  ["CECHIA", 49.9, 15.3],
  ["UNGHERIA", 47.2, 19.4],
  ["ROMANIA", 45.7, 25],
  ["GRECIA", 39, 22],
  ["ESTONIA", 58.7, 25.5],
  ["LETTONIA", 56.9, 25],
  ["LITUANIA", 55.3, 23.8],
  ["UCRAINA", 49.3, 31],
  ["CROAZIA", 45.4, 16],
  ["SERBIA", 44, 21],
  ["BULGARIA", 42.8, 25.3],
  ["BIELORUSSIA", 53.6, 28],
  ["Mare del Nord", 56.7, 2],
  ["Oceano Atlantico", 46.5, -11],
  ["Mar Mediterraneo", 38, 7],
  ["Mar Baltico", 57.2, 19.9],
];
const centers = {
  AUT: [47.6, 14],
  BEL: [50.7, 4.5],
  DNK: [56, 10],
  FIN: [64, 26],
  FRA: [46.7, 2],
  DEU: [51, 10],
  IRL: [53, -8],
  ITA: [42, 12],
  LUX: [49.8, 6],
  NOR: [63, 11],
  NLD: [52.2, 5.5],
  PRT: [39.6, -8],
  ESP: [40, -3],
  SWE: [62, 16],
};
let leaflet,
  center = [53, 9],
  zoom = 4,
  autoFit = true,
  points = [],
  selected = "",
  key = "count";
const palette = ["#5744e4", "#107965", "#bc5018", "#a63270", "#24589c", "#87511d"];
const themes = {
  count: "Numero di scuole",
  academic: "Fascia accademica",
  intl: "Internazionalità",
  fee: "Costo annuo UE",
};
function categories(c) {
  if (key === "academic") return [band(c.school.academic)];
  if (key === "intl") return [c.school.intl ? Math.round(c.school.intl) + " ★" : insufficient];
  if (key === "fee") return [c.fee ? range(c.fee, (v) => priceScore(v) + " ★") : missing];
  return [];
}
let themeValues = [];
function symbol(v) {
  if (!v || [missing, insufficient].includes(v)) return ["#62677a", v ? "?" : "±"];
  if (key === "intl") {
    const n = parseInt(v, 10);
    return [["#853346", "#af5419", "#705392", "#265aaa", "#107965"][n - 1], String(n)];
  }
  const i = themeValues.indexOf(v);
  return [palette[i % 6], String.fromCharCode(65 + i)];
}
function mapResults(results, active, mode, chosen) {
  selected = active;
  key = mode;
  codes.forEach((k) =>
    $("#geo-" + k).setAttribute("class", chosen.includes(k) ? "included" : "excluded"),
  );
  points = unique(results.map((c) => c.loc)).map((loc) => {
    const list = results.filter((c) => c.loc === loc);
    return {
      ...loc,
      count: unique(list.map((c) => c.school)).length,
      values: unique(list.flatMap(categories)),
    };
  });
  themeValues = unique(points.flatMap((p) => p.values)).sort();
  pins.innerHTML =
    points
      .map((p) => {
        const [color, label] =
          key === "count"
            ? ["#5846df", p.count]
            : symbol(p.values.length === 1 ? p.values[0] : null);
        return `<button class="pin ${p.id === active ? "active" : ""}" data-city="${p.id}" style="--pin:${color}" aria-label="${p.city}, ${p.count} scuole"><b>${label}</b><span>${p.city}</span></button>`;
      })
      .join("") +
    labels
      .map(
        ([name]) =>
          `<span class="country ${name.toUpperCase() === name ? "" : "sea"}">${name}</span>`,
      )
      .join("");
  $("#legend").classList.toggle("compact", key === "intl");
  $("#legend").innerHTML =
    key === "count"
      ? "<b>1</b> Numero di scuole per città"
      : themeValues
          .map((v) => {
            const [color, label] = symbol(v);
            return `<div><b style="background:${color}">${label}</b> ${v}</div>`;
          })
          .join("") + '<div><b style="background:#62677a">±</b> Risultati diversi</div>';
  draw();
}
function draw() {
  const w = mapEl.clientWidth,
    h = mapEl.clientHeight;
  if (!w || !h) return;
  if (leaflet) {
    const p = leaflet.getCenter();
    center = [p.lat, p.lng];
    zoom = leaflet.getZoom();
  }
  const scale = (256 * 2 ** zoom) / 360;
  const x = w / 2 - center[1] * scale,
    y = h / 2 + merc(center[0]) * scale;
  land.firstElementChild.setAttribute("transform", `translate(${x},${y}) scale(${scale})`);
  const occupied = [];
  function place(node, px, py, city) {
    node.style.left = px + "px";
    node.style.top = py + "px";
    const box = (cx, cy, a, b) => [cx - a, cy - b, cx + a, cy + b];
    const free = (r) =>
      !occupied.some((s) => s[0] < r[2] && s[2] > r[0] && s[1] < r[3] && s[3] > r[1]);
    if (city) {
      const radius = w < 550 ? 15 : 19;
      const label = node.lastElementChild;
      const half = label.offsetWidth / 2 + 3;
      const sides = [
        ["below", 0, radius + 10],
        ["above", 0, -radius - 10],
        ["left", -radius - half, 0],
        ["right", radius + half, 0],
      ];
      const side = sides.find(
        ([, dx, dy]) =>
          free(box(px + dx, py + dy, half, 10)) && px + dx - half > 0 && px + dx + half < w,
      );
      label.className = side?.[0] || "hide";
      if (side) occupied.push(box(px + side[1], py + side[2], half, 10));
    } else {
      const r = box(px, py, node.offsetWidth / 2 + 5, 9);
      node.style.visibility = free(r) ? "visible" : "hidden";
      if (free(r)) occupied.push(r);
    }
  }
  // Separate nearby buttons symmetrically at low zoom without moving the map.
  const positions = points.map((p) => ({ x: x + p.lng * scale, y: y - merc(p.lat) * scale }));
  const gap = mobile() ? 32 : 40;
  for (let iter = 0; iter < 25; iter++) {
    positions.forEach((a, i) => {
      for (const b of positions.slice(i + 1)) {
        const dx = b.x - a.x,
          dy = b.y - a.y,
          d = Math.hypot(dx, dy);
        if (d >= gap || !d) continue;
        const shift = (gap - d) / (2 * d);
        b.x += dx * shift;
        b.y += dy * shift;
        a.x -= dx * shift;
        a.y -= dy * shift;
      }
    });
  }
  positions.forEach((p) =>
    occupied.push([p.x - gap / 2, p.y - gap / 2, p.x + gap / 2, p.y + gap / 2]),
  );
  positions.forEach((p, i) => place(pins.children[i], p.x, p.y, true));
  labels.forEach(([, lat, lng], i) =>
    place(pins.children[i + points.length], x + scale * lng, y - scale * merc(lat), false),
  );
}
function move(lat, lng, z) {
  zoom = Math.min(9, Math.max(2, z));
  center = [Math.max(28, Math.min(72, lat)), Math.max(-20, Math.min(43, lng))];
  if (leaflet) {
    const fitted = autoFit;
    leaflet.setView(center, zoom, { animate: false });
    autoFit = fitted;
  }
  draw();
}
function frame(chosen = codes) {
  if (!mapEl.clientWidth) return;
  autoFit = true;
  const bounds =
    chosen.length && chosen.length < 14
      ? chosen.map((k) => centers[k])
      : [
          [39, -10],
          [65, 28],
        ];
  const xs = bounds.map((p) => p[1]),
    ys = bounds.map((p) => merc(p[0]));
  let dx = Math.max(...xs) - Math.min(...xs),
    dy = Math.max(...ys) - Math.min(...ys);
  const small = chosen.length > 0 && chosen.length < 14;
  // Reserve space below the Iberian peninsula for the map legend.
  const top = mobile() ? 42 : 30;
  const bottom = mobile() ? 150 : 95;
  const scale = Math.min(
    (mapEl.clientWidth - 48) / (dx + (small ? 13 : 1)),
    (mapEl.clientHeight - top - bottom) / (dy + (small ? 16 : 0)),
  );
  move(
    inverse(Math.min(...ys) + dy / 2 - (bottom - top) / (2 * Math.max(4, scale))),
    Math.min(...xs) + dx / 2,
    Math.log2((Math.max(4, scale) * 360) / 256),
  );
}
function panByPixels(dx, dy) {
  const unit = 360 / (256 * 2 ** zoom);
  autoFit = false;
  move(inverse(merc(center[0]) + dy * unit), center[1] - dx * unit, zoom);
}
function enableLeaflet() {
  if (!window.L || leaflet) return;
  leaflet = L.map(mapEl, {
    zoomControl: false,
    attributionControl: false,
    keyboard: false,
    zoomSnap: 0,
    zoomDelta: 0.5,
    minZoom: 2,
    maxZoom: 9,
    zoomAnimation: false,
    fadeAnimation: false,
    maxBounds: [
      [12, -58],
      [81, 73],
    ],
  }).setView(center, zoom);
  leaflet.on("move", draw).on("dragstart zoomstart", () => (autoFit = false));
  draw();
}
let drag;
mapEl.onpointerdown = (e) => {
  if (leaflet) return;
  mapEl.setPointerCapture(e.pointerId);
  drag = [e.clientX, e.clientY];
};
mapEl.onpointermove = (e) => {
  if (!drag || leaflet) return;
  panByPixels(e.clientX - drag[0], e.clientY - drag[1]);
  drag = [e.clientX, e.clientY];
};
mapEl.onlostpointercapture = () => (drag = null);
mapEl.onwheel = (e) => {
  if (leaflet) return;
  e.preventDefault();
  autoFit = false;
  move(...center, zoom - Math.sign(e.deltaY) * 0.35);
};
mapEl.onkeydown = (e) => {
  const delta = { ArrowLeft: [60, 0], ArrowRight: [-60, 0], ArrowDown: [0, -60], ArrowUp: [0, 60] }[
    e.key
  ];
  if (delta) panByPixels(...delta);
  else if (["+", "=", "-"].includes(e.key)) {
    autoFit = false;
    move(...center, zoom + (e.key === "-" ? -0.5 : 0.5));
  } else return;
  e.preventDefault();
};
