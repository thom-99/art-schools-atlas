const initialShell = document.querySelector("#packed") ? document.documentElement.outerHTML : "";
if (document.querySelector("#packed") && !location.hash) {
  const hash = JSON.parse(document.querySelector("#packed").textContent);
  if (hash) history.replaceState(null, "", hash);
}
const paths = {
  Mappa: "M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16 M15 5v16",
  Elenco: "M8 5h13M8 12h13M8 19h13M3 5h.2M3 12h.2M3 19h.2",
  Confronta: "M3 4h7v16H3zM14 4h7v16h-7z",
  Calendario: "M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M3 10h18M8 3v4m8-4v4",
  Metodo: "M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18M12 11v5m0-9v.3",
  share: "M9 15l6-6M10 7l2-2a5 5 0 0 1 7 7l-2 2M14 17l-2 2a5 5 0 0 1-7-7l2-2",
  search: "M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0M16 16l5 5",
  down: "M6 9l6 6 6-6",
  right: "M9 6l6 6-6 6",
  back: "M20 12H4m7-7-7 7 7 7",
  globe: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M3 12h18M12 3q-8 9 0 18 8-9 0-18",
  filter:
    "M3 7h3m4 0h11M3 17h11m4 0h3M10 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M18 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  layers: "M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5",
  reset: "M4 10a8 8 0 1 1 1 7M4 4v6h6",
  expand: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  pin: "M19 10q0 5-7 12-7-7-7-12a7 7 0 1 1 14 0M14.4 10a2.4 2.4 0 1 1-4.8 0 2.4 2.4 0 1 1 4.8 0",
  sort: "M7 20V4L3 8M17 4v16l4-4",
  close: "M5 5l14 14M19 5 5 19",
  plus: "M4 12h16M12 4v16",
  minus: "M4 12h16",
  cap: "M2 9l10-5 10 5-10 5zM6 11v6q6 4 12 0v-6M22 9v7",
  euro: "M19 6a8 9 0 1 0 0 12M3 10h12M3 14h10",
};
const icon = (k) => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[k]}"/></svg>`;
const esc = (s) =>
  String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
const link = (url, title) => `<a href="${esc(url)}" target="_blank" rel="noopener">${title} ↗</a>`;
const views = ["Mappa", "Elenco", "Confronta", "Calendario", "Metodo"];
const options = (items, selected) =>
  Object.entries(items)
    .map(
      ([v, t]) => `<option value="${v}" ${v === String(selected) ? "selected" : ""}>${t}</option>`,
    )
    .join("");
const panel = $("#panel"),
  pop = $("#popover");
const mobile = () => window.matchMedia("(max-width:760px)").matches;
let beforeDetail;
function rememberMap() {
  if (view === "Mappa" && !panel.classList.contains("detail")) {
    beforeDetail = { center: [...center], zoom, autoFit, scroll: panel.scrollTop };
  }
}
function returnToMap() {
  if (!beforeDetail || view !== "Mappa" || panel.classList.contains("detail")) return;
  autoFit = beforeDetail.autoFit;
  move(...beforeDetail.center, beforeDetail.zoom);
  panel.scrollTop = beforeDetail.scroll;
  beforeDetail = null;
}
const selectedCourses = () => compare.map((id) => courses.find((c) => c.id === id));
let f,
  view,
  compare,
  mode,
  sort,
  month,
  cal,
  schoolId,
  cityId,
  courseId,
  allSchool = false,
  menu = "",
  results,
  found;
function restore() {
  const p = new URLSearchParams(location.hash.slice(1));
  f = defaults();
  for (const k in f) {
    if (!p.has(k)) continue;
    const val = p.get(k);
    if (Array.isArray(f[k])) f[k] = unique(p.getAll(k).filter(Boolean));
    else if (k === "uncertain") f[k] = val === "true";
    else if (k === "year") f[k] = availableYears.includes(+val) ? +val : catalog.edition.year;
    else f[k] = val;
  }
  f.countries = codes.filter((k) => f.countries.includes(k));
  if (!/^[1-5]$/.test(f.intl)) f.intl = "";
  view = views.find((v) => v === p.get("vista")) || "Mappa";
  compare = unique(p.getAll("confronto"))
    .filter((id) => courses.some((c) => c.id === id))
    .slice(0, 4);
  mode = Object.keys(themes).find((k) => k === p.get("tema")) || "count";
  sort = ["fee", "intl"].includes(p.get("ordine")) ? p.get("ordine") : "name";
  month = /^20\d\d-(0[1-9]|1[012])$/.test(p.get("mese")) ? p.get("mese") : f.year + "-01";
  cal = ["Mese", "Cronologia", "Date"].find((v) => v === p.get("cal")) || "Mese";
  schoolId = p.get("scuola");
  cityId = p.get("citta");
  courseId = p.get("corso");
  allSchool = p.has("tutti");
  $("#query").value = f.q;
}
function persist() {
  const p = new URLSearchParams(),
    base = defaults();
  for (const k in f) {
    if (JSON.stringify(f[k]) === JSON.stringify(base[k])) continue;
    for (const v of [].concat(f[k]).length ? [].concat(f[k]) : [""]) p.append(k, v);
  }
  for (const v of compare) p.append("confronto", v);
  for (const [k, v] of Object.entries({
    vista: view,
    tema: mode !== "count" && mode,
    ordine: sort !== "name" && sort,
    scuola: schoolId,
    citta: cityId,
    corso: courseId,
    tutti: allSchool && 1,
    mese: month !== f.year + "-01" && month,
    cal: cal !== "Mese" && cal,
  }))
    if (v) p.set(k, v);
  const hash = "#" + p;
  if (hash !== location.hash) history.replaceState(null, "", hash);
}
function clearDetail() {
  cityId = schoolId = courseId = "";
  allSchool = false;
  panel.classList.remove("expanded");
}
function reset() {
  f = defaults();
  $("#query").value = "";
  mode = "count";
  sort = "name";
  month = f.year + "-01";
  cal = "Mese";
  clearDetail();
  autoFit = true;
}
const plur = (n, one, many) => n + " " + (n === 1 ? one : many);
const counts = () =>
  `<span aria-live="polite">${plur(found.length, "scuola", "scuole")} <i>·</i> ${plur(results.length, "corso", "corsi")}</span>`;
function toolbar() {
  $("nav").innerHTML = views
    .map(
      (v) =>
        `<button data-view="${v}" ${view === v ? 'aria-current="page"' : ""}>${icon(v)}${v}${v === "Confronta" && compare.length ? "<sup>" + compare.length + "</sup>" : ""}</button>`,
    )
    .join("");
  const group = (id, i, t, active) =>
    `<button data-menu="${id}" class="${active ? "on" : ""}" aria-expanded="${menu === id}">${icon(i)}${t}${id === "all" ? "" : icon("down")}</button>`;
  const n = Object.keys(f).filter(
    (k) =>
      k !== "q" &&
      !(view === "Mappa" && k === "disciplines") &&
      JSON.stringify(f[k]) !== JSON.stringify(defaults()[k]),
  ).length;
  $("#filters").innerHTML =
    group(
      "countries",
      "globe",
      "Paesi · " + f.countries.length + " di 14",
      f.countries.length < 14,
    ) +
    (view === "Mappa"
      ? group("intl", "cap", f.intl ? "Internaz. ≥ " + f.intl + " ★" : "Internazionalità", f.intl)
      : group(
          "disciplines",
          "cap",
          f.disciplines.length ? "Discipline · " + f.disciplines.length : "Disciplina",
          f.disciplines.length,
        )) +
    group("fee", "euro", f.fee !== "" ? "Fino a " + euro(+f.fee) : "Retta annua UE", f.fee !== "") +
    group("all", "filter", "Filtri" + (n ? " · " + n : ""), n) +
    `<button class="reset" data-action="reset">${icon("reset")}Azzera filtri</button>`;
}
const check = (k, v, t = v) =>
  `<label><input type="checkbox" data-field="${k}" value="${v}" ${f[k].includes(v) ? "checked" : ""}>${t}</label>`;
function countryMenu() {
  const active = filtersForView(f, view);
  const subset = courses.filter((c) => matches(c, active, true));
  return (
    `<div class="row"><button data-set="all">Tutti</button><button data-set="none">Nessuno</button><button data-set="inverse">Inverti</button></div>` +
    codes
      .map(
        (k) =>
          `<div class="countryrow">${check("countries", k, countries[k])}<span data-count="${k}">${unique(subset.filter((c) => c.loc.country === k).map((c) => c.school)).length}</span><button data-set="${k}">Solo</button></div>`,
      )
      .join("")
  );
}
const disciplines = () =>
  Object.entries(areas)
    .map(([area, items]) => `<h4>${area}</h4>` + items.map((v) => check("disciplines", v)).join(""))
    .join("");
const numberField = (k, title) =>
  `<label>${title}<input type="number" min="0" placeholder="Nessun limite" data-field="${k}" value="${esc(f[k])}"></label>`;
const uncertain = () =>
  `<label><input type="checkbox" data-field="uncertain" ${f.uncertain ? "checked" : ""}> Includi risultati da verificare</label>`;
const group = (k, title, items) =>
  "<h4>" +
  title +
  "</h4>" +
  items.map((x) => check(k, x, k === "months" ? x + " mesi" : x)).join("");
const years = () =>
  `<label>Anno di ingresso <select data-field="year">${options(Object.fromEntries(availableYears.map((y) => [y, y])), f.year)}</select></label>`;
const intlFilter = () =>
  `<label>Internazionalità minima<select data-field="intl">${options({ "": "Tutte", 1: "1 ★", 2: "2 ★", 3: "3 ★", 4: "4 ★", 5: "5 ★" }, f.intl)}</select></label><small>Stima redazionale su cinque stelle. La soglia usa le stelle arrotondate. Apri una scuola per vedere indicatori e fonti.</small>`;
function filters() {
  return `<details><summary>Paesi · ${f.countries.length} di 14</summary>${countryMenu()}</details>
 ${view === "Mappa" ? "" : `<details><summary>Disciplina</summary>${disciplines()}</details>`}
 <details><summary>Corso</summary>
 ${group("approach", "Approccio didattico", ["Artistico", "Sperimentale", "Concettuale", "Tecnico", "Commerciale", "Professionale", "Di ricerca", "Interdisciplinare", "Sociale", "Narrativo"])}
 ${group("title", "Titolo", unique(courses.map((c) => c.title)))}${group(
   "months",
   "Durata",
   unique(courses.map((c) => String(c.months))).sort((a, b) => a - b),
 )}</details>
 <details><summary>Scuola</summary>${group("type", "Istituzione", ["Pubblica", "Privata"])}
 ${group("band", "Fascia accademica", ["S", "A", "B", "C", "D", insufficient])}
 ${intlFilter()}</details>
 <details open><summary>Costi massimi in euro</summary>${numberField("fee", "Retta annua UE")}${numberField("living", "Vita al mese")}${numberField("total", "Totale corso")}</details>
 <details><summary>Ammissione</summary>${years()}<label>Candidatura<input type="month" data-field="period" value="${esc(f.period)}"></label>${group("status", "Compatibilità DAPL06", outcomes)}</details>${uncertain()}`;
}
function openMenu(id) {
  menu = id;
  const item = $('[data-menu="' + id + '"]');
  const title = {
    all: "Filtri",
    fee: "Retta annua UE",
    countries: "Paesi",
    disciplines: "Disciplina",
    intl: "Internazionalità",
  }[id];
  pop.innerHTML = `<div class="pophead"><strong>${title}</strong><button data-action="close" aria-label="Chiudi">${icon("close")}</button></div><div class="scroll">${id === "all" ? filters() : id === "intl" ? intlFilter() : id === "countries" ? countryMenu() : id === "disciplines" ? disciplines() : numberField("fee", "Massimo in €") + uncertain()}</div>
 <div class="popfoot"><button data-action="reset">Azzera filtri</button><button class="primary" data-action="close"></button></div>`;
  pop.hidden = false;
  pop.style.left =
    Math.max(10, Math.min(innerWidth - pop.offsetWidth - 12, item.getBoundingClientRect().left)) +
    "px";
  item.setAttribute("aria-expanded", "true");
  updateMenu();
  pop.querySelector("button").focus();
}
function updateMenu() {
  if (!menu) return;
  pop.querySelector(".primary").textContent = f.countries.length
    ? "Mostra " + plur(results.length, "corso", "corsi")
    : "Mostra tutti";
  const active = filtersForView(f, view);
  const subset = courses.filter((c) => matches(c, active, true));
  pop
    .querySelectorAll("[data-count]")
    .forEach(
      (n) =>
        (n.textContent = unique(
          subset.filter((c) => c.loc.country === n.dataset.count).map((c) => c.school),
        ).length),
    );
  pop
    .querySelectorAll("[data-field=countries]")
    .forEach((n) => (n.checked = f.countries.includes(n.value)));
  const summary = menu === "all" && pop.querySelector("summary");
  if (summary) summary.textContent = "Paesi · " + f.countries.length + " di 14";
}
function closeMenu() {
  if (!menu) return;
  const btn = $('[data-menu="' + menu + '"]');
  btn.setAttribute("aria-expanded", "false");
  if (menu === "countries" || menu === "all") {
    autoFit = true;
    frame(f.countries);
  }
  pop.hidden = true;
  pop.replaceChildren();
  menu = "";
  btn.focus();
}
// Abstract illustrations identify schools in the atlas. They are not institutional marks.
const posters = [
  [
    "#f7cf4e",
    "#211f26",
    "#f65334",
    '<circle cx="66" cy="31" r="24" fill="currentColor"/><path d="M-5 100 38 5 78 100H56L38 56 18 100Z"/>',
  ],
  [
    "#f5eadd",
    "#203daa",
    "#ed4730",
    '<rect y="49" width="50" height="51"/><circle cx="50" cy="48" r="35" fill="currentColor"/><path d="M50 0v100h50Z" fill="#17181a"/>',
  ],
  [
    "#f7a8d1",
    "#241f28",
    "#eb4a24",
    Array.from(
      { length: 11 },
      (_, i) => `<ellipse cx="50" cy="50" rx="45" ry="12" transform="rotate(${i * 16.36} 50 50)"/>`,
    ).join("") + '<circle cx="50" cy="50" r="12" fill="currentColor"/>',
  ],
  [
    "#153cbe",
    "#bbed87",
    "#fbf7da",
    '<path d="M0 10Q50 10 50 60Q50 10 100 10V50Q50 50 50 100Q50 50 0 50Z"/><circle cx="50" cy="21" r="13" fill="currentColor"/>',
  ],
  [
    "#fa643c",
    "#26212e",
    "#ffdda8",
    Array.from({ length: 6 }, (_, i) => `<path d="M${i * 19 - 10} 110v-70l13-21v91Z"/>`).join("") +
      '<circle cx="47" cy="28" r="20" fill="currentColor"/>',
  ],
  [
    "#bbe8cd",
    "#0b665a",
    "#f7f4df",
    '<circle cx="0" cy="50" r="50"/><circle cx="100" cy="50" r="50"/><circle cx="50" cy="50" r="21" fill="currentColor"/>',
  ],
  [
    "#c5bafa",
    "#2e228e",
    "#ef613c",
    '<path d="M0 0h50v50H0zM50 50h50v50H50z"/><circle cx="50" cy="50" r="31" fill="currentColor"/>',
  ],
];
function poster(s) {
  const [bg, ink, accent, art] = posters[schools.indexOf(s) % posters.length];
  return `<svg class="poster" viewBox="0 0 100 100" aria-hidden="true" style="background:${bg};color:${accent};fill:${ink}">${art}</svg>`;
}
const town = (s) => s.loc.city + ", " + countries[s.loc.country];
const subset = (s) => results.filter((c) => c.school === s);
const tags = (a) =>
  '<div class="tags">' + a.map((v) => "<span>" + v + "</span>").join("") + "</div>";
function card(s) {
  const list = subset(s);
  return `<button class="school" data-school="${s.id}">${poster(s)}<span class="info"><strong>${s.name}</strong><span class="place">${icon("pin")}${town(s)}</span>
 <span class="meta">${plur(list.length, "corso", "corsi")} <i>·</i> ${s.type}</span>
 ${s.intl ? `<span class="intlScore" title="Internazionalità stimata">Internaz. <span class="stars">${stars(s.intl)}</span> ${s.intl.toFixed(1).replace(".", ",")}/5</span>` : ""}</span>${icon("right")}</button>`;
}
const summaryBar = () =>
  `<div class="summary">${counts()}<label>${icon("sort")}<select id="sort" aria-label="Ordina scuole">${options({ name: "Nome A–Z", fee: "Retta UE", intl: "Internazionalità" }, sort)}</select></label></div>`;
const empty = () =>
  `<div class="empty"><h2>${f.countries.length ? "Nessun corso trovato" : "Seleziona almeno un Paese"}</h2><p>Il censimento è parziale. Consulta il Metodo per la copertura.</p><button class="primary" data-action="${f.countries.length ? "reset" : "every"}">${f.countries.length ? "Azzera filtri" : "Mostra tutti"}</button></div>`;
const source = (url, title = "Fonte ufficiale", checked = catalog.edition.checked) =>
  `<p class="source">${link(url, title)} · Consultazione ${dateText(checked)}</p>`;
const dateText = (d) =>
  new Date(d + "T12:00:00").toLocaleDateString("it-IT", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
const today = () => new Date().toLocaleDateString("sv-SE");
const eventLabel = (e) =>
  e.type + (e.round ? " · turno " + e.round : "") + (e.time ? " · " + e.time : "");
function next(c) {
  const dates = events(c, f.year).filter((e) => e.type !== "Apertura" && e.date >= today());
  if (dates[0]?.type === "Inizio lezioni" && !windows(c, f.year).length)
    return "Domanda da verificare · " + eventLabel(dates[0]) + " " + dateText(dates[0].date);
  return dates.length
    ? dateText(dates[0].date) + " · " + eventLabel(dates[0])
    : events(c, f.year).length
      ? "Nessuna altra data confermata"
      : "Date da pubblicare";
}
function compareBtn(c) {
  const checked = compare.includes(c.id);
  return `<button class="compare ${checked ? "on" : ""}" data-compare="${c.id}" aria-pressed="${checked}">${icon(checked ? "minus" : "plus")}${checked ? "Rimuovi dal confronto" : "Confronta"}</button>`;
}
const courseLink = (c) =>
  `<button class="courseLink" data-course="${c.id}">${c.name}${icon("right")}</button>`;
function courseCard(c) {
  return `<div class="course">${courseLink(c)}<p>${c.title} · ${c.months} mesi · ${range(c.fee)} / anno</p>${tags(c.disciplines)}${compareBtn(c)}</div>`;
}
function resultsList() {
  return (
    summaryBar() +
    (!found.length
      ? empty()
      : view === "Mappa"
        ? found.map(card).join("")
        : '<div class="grid">' +
          found
            .map((s) => `<article>${card(s)}${subset(s).map(courseCard).join("")}</article>`)
            .join("") +
          "</div>")
  );
}
const back = () =>
  `<div class="summary"><button data-action="back">${icon("back")} Indietro</button><button data-action="dismiss" aria-label="Chiudi scheda">${icon("close")}</button></div>`;
const facts = (rows) =>
  "<dl>" +
  rows.map(([t, v]) => `<div><dt>${t}</dt><dd>${v ?? missing}</dd></div>`).join("") +
  "</dl>";
const score = (n) =>
  n ? '<span class="stars">' + stars(n) + "</span> " + n.toFixed(2) + "/5" : insufficient;
const evaluations = (s) => [
  ["Fascia accademica", band(s.academic)],
  ["Qualità", score(s.academic)],
  ["Internazionalità stimata", score(s.intl)],
];
function internationalEvidence(s) {
  const titles = ["Comunità internazionale", "Offerta in inglese", "Scambi", "Progetti esteri"];
  const data = s.international || [];
  return `<details class="evidence"><summary>Come nasce la stima · ${data.filter(Boolean).length}/4 indicatori</summary>
 <p>Media redazionale su fonti con ambiti e anni diversi. I dati generali dell’ateneo possono differire da quelli del corso.</p>
 ${titles
   .map((title, i) => {
     const item = data[i];
     return item
       ? `<p><b>${title} · ${item.score}/5</b><br>${item.note} ${link(item.url, "Fonte")}${item.more ? " · " + link(item.more, "Secondo corso") : ""}</p>`
       : `<p>${title} · dati insufficienti</p>`;
   })
   .join("")}
 <button data-view="Metodo">Criteri di valutazione</button></details>`;
}
function distribution(list) {
  if (mode === "count") return "";
  const vals = unique(list.flatMap(categories));
  return tags(
    vals.map(
      (v) =>
        v +
        " · " +
        unique(
          list
            .filter((c) => categories(c).includes(v))
            .map((c) => (mode === "intl" ? c.school : c)),
        ).length,
    ),
  );
}
function detail(s, c, city) {
  if (c) return back() + courseDetail(c);
  if (!s) {
    const local = found.filter((x) => x.loc === city);
    return (
      back() +
      `<div class="inner"><h2>${city.city}</h2>${local.length} scuole · ${countries[city.country]}${distribution(results.filter((x) => x.loc === city))}</div>` +
      local.map(card).join("")
    );
  }
  const list = allSchool ? courses.filter((x) => x.school === s) : subset(s);
  const amounts = list.flatMap((x) => x.fee || []);
  const fee = amounts.length ? [Math.min(...amounts), Math.max(...amounts)] : null;
  return (
    back() +
    `<div class="inner">${poster(s)}<h2>${s.name}</h2>${town(s)} · ${s.type}<p>${s.description}</p>
 ${link(s.url, "Sito ufficiale")}<p>${[s.show && link(s.show, "Mostra di diploma"), s.works && link(s.works, "Progetti della scuola")].filter(Boolean).join(" · ") || "Mostra e raccolta lavori · " + missing}</p>
 ${distribution(list)}${facts([...evaluations(s), ["Retta UE / anno", price(fee) + (amounts.length < list.length * 2 && fee ? "<br>Altri importi da verificare" : "")], ["Vita / mese", price(s.loc.living, true)]])}
 ${internationalEvidence(s)}
 <h3>Corsi in inglese · ${list.length}</h3>
 ${courses.filter((x) => x.school === s).length > subset(s).length ? `<button data-action="allSchool">${allSchool ? "Torna ai risultati filtrati" : "Mostra tutti i corsi della scuola"}</button>` : ""}
 ${list.map(courseCard).join("")}</div>`
  );
}
const admission = {
  grade: "Voto minimo",
  english: "Lingua",
  portfolio: "Portfolio",
  test: "Prova pratica",
  interview: "Colloquio",
  letter: "Lettera",
  references: "Referenze",
  application: "Tassa di domanda",
};
function courseDetail(c) {
  const a = cycle(c, f.year),
    s = c.school;
  const previous = cycle(c, f.year - 1);
  const historical = previous
    ? `<details><summary>Riferimento storico · ${previous.year}</summary>${previous.events.map((e) => eventRow(c, { ...e, url: e.url || previous.url })).join("")}</details>`
    : "";
  return `<div class="inner"><small>${s.name}</small><h2>${c.name}</h2>${compareBtn(c)}
 ${facts([
   ["Retta UE / anno", price(c.fee)],
   ["Prossima data", next(c)],
   ["Titolo di Bologna", outcomes[c.status]],
   ["Approccio", c.approach.join(" · ")],
 ])}
 <p>${c.summary}</p>${tags(c.disciplines)}
 ${facts([
   ["Sede", town(s)],
   ["Titolo", c.degree || c.title],
   ["Rilasciato da", c.issuerUrl ? link(c.issuerUrl, c.issuer) : c.issuer || s.name],
   ["Durata", c.months + " mesi · " + c.credits],
   ["Lingua", "Inglese"],
   ["Frequenza", c.mode || "In presenza"],
 ])}
 ${source(c.url, "Piano di studi", c.checked)}
 <h3>Accesso · DAPL06</h3><b>${outcomes[c.status]}</b><p>${c.reason}</p>
 <p>Diploma in Fumetto e illustrazione, Bologna · 180 CFA. La scuola decide sull’ammissione.</p>
 ${facts(Object.entries(admission).map(([k, t]) => [t, c[k]]))}
 <small>Per il portfolio, verificare nel bando i limiti e gli allegati non indicati.</small>
 ${source(c.requirements || c.url, "Requisiti", c.checked)}
 <h3>Costi in euro</h3><p>${c.feeNote || missing}</p>${source(c.feeUrl || c.url, "Retta UE", c.feeChecked)}
 ${facts([
   ["Vita / mese", price(c.loc.living, true)],
   ["Una tantum", c.once == null ? missing : euro(c.once)],
   ["Totale stimato", range(total(c))],
 ])}
 <p>${c.loc.note || "Alloggio, vitto, trasporti e materiali da verificare."} Stima su ${c.months} mesi, a tariffe costanti.</p>
 ${source(c.loc.url || s.url, "Sede", c.loc.checked)}
 <h3>Candidatura UE · ${f.year}</h3>${a ? (a.note ? "<p>" + a.note + "</p>" : "") + a.events.map((e) => eventRow(c, e)).join("") + source(a.url, "Bando", a.checked) : "Date da pubblicare" + source(c.url)}${historical}</div>`;
}
function comparison() {
  const list = selectedCourses();
  if (!list.length)
    return '<div class="empty"><h2>Confronta fino a quattro corsi</h2><p>Apri una scuola e scegli i corsi da affiancare.</p><button class="primary" data-view="Elenco">Vai all’elenco</button></div>';
  const rows = (c) => [
    ["Scuola", c.school.name],
    ["Sede", town(c.school)],
    ["Titolo", c.degree || c.title],
    ["Durata", c.months + " mesi · " + c.credits],
    ["Istituzione", c.school.type],
    ["Approccio", c.approach.join(" · ")],
    ...evaluations(c.school),
    ["Retta UE / anno", price(c.fee)],
    ["Vita / mese", price(c.loc.living, true)],
    ["Una tantum", c.once == null ? missing : euro(c.once)],
    ["Totale", range(total(c))],
    ["DAPL06", outcomes[c.status] + " · " + c.reason],
    ["Portfolio", c.portfolio || missing],
    ["Prossima data", next(c)],
    ["Fonti", link(c.url, "Scheda ufficiale")],
  ];
  return `<h2>Confronta · ${list.length} di 4</h2><div class="table"><table><thead><tr><th>Corso</th>${list.map((c) => `<th>${courseLink(c)}${!results.includes(c) ? '<p>Fuori dai filtri</p><button data-action="reset">Ripristina ricerca</button>' : ""}${compareBtn(c)}</th>`).join("")}</tr></thead><tbody>${rows(
    list[0],
  )
    .map(
      ([t], i) =>
        "<tr><th>" +
        t +
        "</th>" +
        list.map((c) => "<td>" + rows(c)[i][1] + "</td>").join("") +
        "</tr>",
    )
    .join("")}</tbody></table></div>`;
}
function eventRow(c, e) {
  return `<div class="event">${link(e.url || cycle(c, f.year).url, dateText(e.date) + " · " + eventLabel(e))}<br>${c.name}</div>`;
}
function calendar() {
  const dated = results
    .flatMap((c) => events(c, f.year).map((e) => ({ c, e })))
    .sort((a, b) => a.e.date.localeCompare(b.e.date));
  const pending = results.filter((c) => !windows(c, f.year).length);
  let body = "";
  if (cal === "Mese") {
    const first = new Date(month + "-01T12:00:00");
    const length = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    body = `<div class="row"><button data-month="-1" aria-label="Mese precedente">‹</button><strong>${first.toLocaleDateString("it-IT", { month: "long", year: "numeric" })}</strong><button data-month="1" aria-label="Mese successivo">›</button></div><div class="table"><div class="month">${["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"].map((d) => "<b>" + d + "</b>").join("")}`;
    for (let i = 0; i < (first.getDay() + 6) % 7; i++) body += "<div></div>";
    for (let day = 1; day <= length; day++) {
      const stamp = month + "-" + String(day).padStart(2, "0");
      body +=
        "<div>" +
        day +
        dated
          .filter((x) => x.e.date === stamp)
          .map(
            ({ e, c }) =>
              `<div class="event">${link(e.url || cycle(c, f.year).url, c.name + " · " + eventLabel(e))}</div>`,
          )
          .join("") +
        "</div>";
    }
    body += "</div></div>";
  } else if (cal === "Date") body = dated.map(({ e, c }) => eventRow(c, e)).join("");
  else {
    const start = Date.UTC(f.year - 1, 8, 1),
      span = Date.UTC(f.year, 10, 1) - start;
    const at = (d) => (100 * (Date.parse(d) - start)) / span;
    body =
      '<div class="table"><div class="timeline"><div class="track">' +
      ["Set", "Ott", "Nov", "Dic", "Gen", "Feb", "Mar", "Apr", "Mag", "Giu", "Lug", "Ago", "Set", "Ott"]
        .map((m) => "<span>" + m + "</span>")
        .join("") +
      "</div>";
    for (const c of results.filter((c) => events(c, f.year).length)) {
      body +=
        courseLink(c) +
        '<div class="track">' +
        windows(c, f.year)
          .map(({ start, end }) => {
            const x = at(start?.date || end.date),
              width = Math.max(1, at(end.date) - x);
            const label =
              (start ? dateText(start.date) : "Apertura da verificare") +
              " – " +
              dateText(end.date);
            return `<a href="${cycle(c, f.year).url}" target="_blank" rel="noopener" title="${label}" aria-label="${label}" style="left:${x}%;width:${width}%">${end.round || ""}</a>`;
          })
          .join("") +
        "</div>" +
        events(c, f.year)
          .map((e) => link(e.url || cycle(c, f.year).url, eventLabel(e) + " " + dateText(e.date)))
          .join(" · ");
    }
    body += "</div></div>";
  }
  return `<div class="row"><h2>Calendario</h2>${years()}</div>
 <div class="row">${["Mese", "Cronologia", "Date"].map((k) => `<button data-cal="${k}" class="${cal === k ? "primary" : ""}">${k}</button>`).join("")}</div>
 <p>Ingresso ${f.year} · Orari locali della sede. Le date passate sono riferimenti storici.</p>
 ${results.length ? body : empty()}${pending.length ? "<h3>Date da pubblicare · " + pending.length + "</h3>" + pending.map((c) => courseLink(c)).join("") : ""}`;
}
function method() {
  const notes = catalog.edition.reviews;
  return `<article class="method"><h2>Metodo e copertura</h2>
 <p>Prototipo · 25 dicembre 2026. La ricerca riguarda i titoli di secondo ciclo conseguibili in inglese. Il campione deriva dalle pagine delle scuole. Il controllo sistematico dei registri nazionali, delle attività obbligatorie e dei bandi è ancora in corso. Verifica le condizioni aggiornate prima di candidarti.</p>
 <h3>Copertura per Paese</h3>${codes
   .map((k) => {
     const list = schools.filter((s) => s.loc.country === k);
     return `<details><summary>${countries[k]} · ${list.length ? "Parziale" : notes[k] ? "In esame" : "Da censire"} · ${list.length} scuole</summary>${list
       .map(
         (s) =>
           "<p>" +
           link(s.url, s.name) +
           " · " +
           courses
             .filter((c) => c.school === s)
             .map((c) => link(c.url, c.name))
             .join(", ") +
           "</p>",
       )
       .join(
         "",
       )}${notes[k] ? link(notes[k][1], notes[k][0]) : list.length ? "" : "Nessun istituto esaminato."}</details>`;
   })
   .join("")}
 <h3>Ammissione</h3><p>Il riferimento è il Diploma accademico di primo livello in Fumetto e illustrazione, DAPL06, 180 CFA, dell’Accademia di Belle Arti di Bologna. ${link("https://www.ababo.it/courses-and-subjects/courses-index/fumetto-e-illustrazione", "Scheda del corso")} · ${link("https://assets.ababo.it/674d1afc-6eab-450f-bda8-9c449e0649b0-faq-a-a-2025-2026.pdf", "FAQ sui titoli")}</p>
 <p>Compatibile indica un ambito e livello ammessi. Con condizioni segnala prerequisiti da dimostrare. Incompatibile richiede un’esclusione esplicita senza alternative. Da verificare indica prove incomplete. L’ammissione spetta sempre alla scuola. Gli approcci sono sintesi redazionali delle attività descritte nei programmi.</p>
 <h3>Costi</h3><p>Le stime usano gli importi in euro dell’anno indicato, anche quando il nuovo tariffario manca. Sommiamo rette per tutta la durata, spese mensili per i mesi di permanenza e oneri iniziali. In mancanza di una voce il totale resta da verificare. Il filtro considera l’estremo superiore, oppure quello inferiore e gli importi ignoti con “Includi risultati da verificare”.</p>
 <p>Da cinque a una stella, i limiti annuali UE sono 500, 2.000, 5.000 e 10.000 € inclusi. Per la vita mensile sono 800, 1.000, 1.250 e 1.500 € esclusi.</p>
 <h3>Valutazioni sperimentali</h3><p>Qualità accademica per area di studio. Classifiche 30%, esiti professionali 25%, progetti finali 20%, docenti e collaborazioni 15%, premi 10%. Media ponderata sui dati documentati con almeno il 70% dei pesi. Fasce S da 4,5, A da 4, B da 3, C da 2, D sotto 2.</p>
 <p>Per le classifiche usiamo i quintili dal basso verso l’alto, per gli esiti professionali intervalli di 20 punti percentuali. Per progetti, collaborazioni e premi documentati nel triennio, attribuiamo da 1 a 5 punti per 0, 1, 2–3, 4–5 o almeno 6 casi. Mancano ancora prove comparabili per le fasce accademiche.</p>
 <h3>Internazionalità stimata</h3>
 <p>La media usa almeno tre dei quattro indicatori con peso uguale. Ogni scuola mostra le prove disponibili. Le stelle e il filtro arrotondano la media all’intero più vicino, mentre l’ordinamento usa la media completa.</p>
 <ul>
 <li><b>Comunità.</b> Consideriamo insieme studenti e personale dove disponibili. 2 punti per testimonianze qualitative o indirette, 3 per una presenza quantificata, 4 da 30 Paesi o dal 20% di presenze internazionali, 5 da 100 Paesi o dal 40%. Usiamo la soglia più alta documentata.</li>
 <li><b>Inglese.</b> 3 punti per un percorso specifico, 4 per un intero corso e 5 per almeno due corsi in inglese nel catalogo. Il risultato dipende dalla copertura del censimento.</li>
 <li><b>Scambi.</b> 2 punti se documentati solo per un altro ciclo, 3 per un programma di mobilità, 4 da 50 partner o 20 Paesi, 5 da 150 partner o 60 Paesi.</li>
 <li><b>Progetti esteri.</b> 2 punti per una collaborazione annunciata, 3 per un progetto realizzato, 4 per un’iniziativa ricorrente o un’alleanza operativa, 5 per più programmi congiunti.</li></ul>
 <p>Un’assenza documentata vale 1. I dati mancanti restano fuori dalla media. Le stime favoriscono talvolta le università grandi o con informazioni più complete. Le opportunità di scambio vanno verificate per il singolo corso.</p>
 <p>Cartografia generalizzata ${link("https://www.naturalearthdata.com/", "Natural Earth")}. Le illustrazioni geometriche sono originali dell’Atlante.</p></article>`;
}
function render() {
  const active = filtersForView(f, view);
  results = courses.filter((c) => matches(c, active));
  found = unique(results.map((c) => c.school));
  if (sort === "name") found.sort((a, b) => a.name.localeCompare(b.name, "it"));
  if (sort === "intl")
    found.sort((a, b) => (b.intl ?? 0) - (a.intl ?? 0) || a.name.localeCompare(b.name, "it"));
  if (sort === "fee") {
    const min = (s) => Math.min(...subset(s).map((c) => c.fee?.[0] ?? Infinity));
    found.sort((a, b) => min(a) - min(b));
  }
  const s = (allSchool ? schools : found).find((x) => x.id === schoolId);
  const city = found.find((x) => x.location === cityId)?.loc;
  const c = (allSchool ? courses : results).find((x) => x.id === courseId && x.school === s);
  const show = !!(s || city) && ["Mappa", "Elenco"].includes(view);
  document.body.dataset.view = view;
  panel.classList.toggle("detail", show);
  toolbar();
  updateMenu();
  $("#theme").value = mode;
  if (view === "Mappa") mapResults(results, s?.location || city?.id, mode, f.countries);
  panel.innerHTML = show
    ? detail(s, c, city)
    : view === "Confronta"
      ? comparison()
      : view === "Calendario"
        ? calendar()
        : view === "Metodo"
          ? method()
          : resultsList();
  if (view === "Mappa" && !results.length) {
    $("#legend").innerHTML = f.countries.length
      ? 'Nessun corso trovato · <button data-action="reset">Azzera filtri</button>'
      : 'Seleziona almeno un Paese <button data-action="every">Mostra tutti</button>';
  }
  if (view === "Mappa" && mobile()) {
    if (show)
      panel.insertAdjacentHTML(
        "afterbegin",
        '<button class="handle" data-action="expand" aria-label="Espandi o riduci scheda"></button>',
      );
    else
      panel.innerHTML = `<button class="mobileList" data-view="Elenco">${icon("Elenco")}${counts()}</button>`;
  }
  persist();
}
let timer;
function notice(msg) {
  $("#toast").textContent = msg;
  clearTimeout(timer);
  timer = setTimeout(() => ($("#toast").textContent = ""), 3200);
}
function navigate() {
  render();
  panel.scrollTop = 0;
  if (view === "Mappa") {
    leaflet?.invalidateSize();
    if (autoFit) frame(f.countries);
    draw();
  }
  panel.focus({ preventScroll: true });
}
function changed() {
  clearDetail();
  if (view === "Metodo") view = "Elenco";
  render();
  panel.scrollTop = 0;
}
$("#query").oninput = (e) => {
  f.q = e.target.value;
  changed();
};
function highlightSchool(e, on) {
  const id = e.target.closest("[data-school]")?.dataset.school;
  if (!id || view !== "Mappa") return;
  const loc = schools.find((s) => s.id === id)?.location;
  $('[data-city="' + loc + '"]')?.classList.toggle("highlight", on);
}
for (const type of ["mouseover", "mouseout", "focusin", "focusout"]) {
  panel.addEventListener(type, (e) =>
    highlightSchool(e, type === "mouseover" || type === "focusin"),
  );
}
document.addEventListener("input", (e) => {
  const el = e.target,
    k = el.dataset.field;
  if (!k) return;
  if (Array.isArray(f[k]))
    f[k] = el.checked ? [...f[k], el.value] : f[k].filter((v) => v !== el.value);
  else if (k === "year") {
    f.year = +el.value;
    month = f.year + "-01";
    f.period = "";
    if (pop.querySelector("[data-field=period]"))
      pop.querySelector("[data-field=period]").value = "";
  } else f[k] = el.type === "checkbox" ? el.checked : el.value;
  changed();
});
document.addEventListener("change", (e) => {
  if (e.target.id === "theme") {
    mode = e.target.value;
    render();
  }
  if (e.target.id === "sort") {
    sort = e.target.value;
    render();
  }
});
document.addEventListener("click", (e) => {
  const btn = e.target.closest("button,a[data-view]");
  const d = btn?.dataset || {};
  if (d.menu) {
    const same = menu === d.menu;
    closeMenu();
    if (!same) openMenu(d.menu);
    return;
  }
  if (!pop.contains(e.target) && menu) closeMenu();
  if (!btn) return;
  if (d.view) {
    e.preventDefault();
    view = d.view;
    if (d.view === "Mappa" && btn.classList.contains("brand")) clearDetail();
  } else if (d.city) {
    rememberMap();
    clearDetail();
    const local = found.filter((s) => s.location === d.city);
    if (local.length === 1) schoolId = local[0].id;
    else cityId = d.city;
  } else if (d.school) {
    rememberMap();
    schoolId = d.school;
    courseId = "";
    allSchool = false;
    const l = found.find((x) => x.id === schoolId).loc;
    if (view === "Mappa") {
      const pin = $('[data-city="' + l.id + '"]').getBoundingClientRect(),
        box = mapEl.getBoundingClientRect();
      if (
        pin.left < box.left ||
        pin.right > box.right ||
        pin.top < box.top ||
        pin.bottom > box.bottom
      )
        move(l.lat, l.lng, zoom);
    }
  } else if (d.course) {
    courseId = d.course;
    schoolId = courses.find((c) => c.id === courseId).school.id;
    if (!["Mappa", "Elenco"].includes(view)) {
      view = "Elenco";
      allSchool = !results.some((c) => c.id === courseId);
      cityId = "";
    }
  } else if (d.compare) {
    if (compare.includes(d.compare)) compare = compare.filter((id) => id !== d.compare);
    else if (compare.length < 4) compare.push(d.compare);
    else return notice("Puoi confrontare al massimo quattro corsi.");
    const top = panel.scrollTop;
    render();
    panel.scrollTop = top;
    panel.querySelector('[data-compare="' + d.compare + '"]')?.focus({ preventScroll: true });
    return;
  } else if (d.cal) cal = d.cal;
  else if (d.month) {
    const dt = new Date(month + "-01T12:00:00Z");
    dt.setUTCMonth(dt.getUTCMonth() + Number(d.month));
    month = dt.toISOString().slice(0, 7);
  } else if (d.set) {
    f.countries =
      d.set === "all"
        ? [...codes]
        : d.set === "none"
          ? []
          : d.set === "inverse"
            ? codes.filter((k) => !f.countries.includes(k))
            : [d.set];
    changed();
    return;
  } else if (d.zoom) {
    if (d.zoom === "fit") frame(f.countries);
    else {
      autoFit = false;
      move(...center, zoom + Number(d.zoom));
    }
    return;
  } else
    switch (d.action) {
      case "close":
        if (btn.classList.contains("primary") && !f.countries.length) {
          f.countries = [...codes];
          changed();
        }
        closeMenu();
        return;
      case "reset":
        closeMenu();
        reset();
        break;
      case "every":
        f.countries = [...codes];
        autoFit = true;
        break;
      case "expand":
        panel.classList.toggle("expanded");
        return;
      case "allSchool":
        allSchool = !allSchool;
        break;
      case "dismiss":
        clearDetail();
        break;
      case "back":
        if (courseId) courseId = "";
        else if (schoolId) schoolId = "";
        else clearDetail();
        break;
      default:
        return;
    }
  navigate();
  if (["back", "dismiss"].includes(d.action)) returnToMap();
});
document.onkeydown = (e) => {
  if (menu && e.key === "Tab") {
    const elements = [...pop.querySelectorAll("button,input,select,summary")].filter(
      (el) => el.getClientRects().length,
    );
    const edge = e.shiftKey ? elements[0] : elements.at(-1);
    if (document.activeElement === edge) {
      e.preventDefault();
      (e.shiftKey ? elements.at(-1) : elements[0]).focus();
    }
  }
  if (e.key === "Escape" && !$("#copy").open) {
    if (menu) closeMenu();
    else if (panel.classList.contains("detail")) {
      clearDetail();
      navigate();
      returnToMap();
    }
  }
};
$("#share").innerHTML = icon("share") + "<span>Condividi</span>";
$("#share").onclick = () => {
  const input = $("#copy input");
  input.value = location.href;
  if (location.protocol === "file:") {
    $("#shareHint").textContent =
      "Il link locale funziona su questo dispositivo. Per aprire la ricerca sul telefono, salva la copia HTML e trasferiscila sul dispositivo.";
  }
  $("#export").hidden = !$("#packed");
  $("#copy").showModal();
  input.select();
};
$("#copyLink").onclick = async () => {
  const input = $("#copy input");
  try {
    await navigator.clipboard.writeText(input.value);
    $("#copy").close();
    notice("Link copiato");
  } catch {
    input.select();
    $("#shareHint").textContent =
      "Usa il comando Copia del dispositivo per copiare il testo selezionato.";
  }
};
$("#export").onclick = () => {
  // Serialize only the original document, without the device path or live map panes.
  const state = JSON.stringify(location.hash).replaceAll("<", "\\u003c");
  const page = initialShell.replace(/(id="packed">)[^<]*/, (_, tag) => tag + state);
  const url = URL.createObjectURL(
    new Blob(["<!doctype html>", page], { type: "text/html;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "Ricerca-Atlante.html";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  $("#copy").close();
};
$("#lens").innerHTML = icon("search");
$("#layers").innerHTML =
  icon("layers") +
  '<select id="theme" aria-label="Visualizza sulla mappa">' +
  options(themes, key) +
  "</select>" +
  icon("down");
$("#controls").innerHTML = [
  ["fit", "expand", "Inquadra Paesi"],
  ["0.5", "plus", "Ingrandisci"],
  ["-0.5", "minus", "Riduci"],
]
  .map(
    ([z, i, t]) =>
      `<button class="floating" data-zoom="${z}" aria-label="${t}">${icon(i)}</button>`,
  )
  .join("");
land.innerHTML = "<g>" + shapes + "</g>";
$("#leaflet").addEventListener("load", enableLeaflet);
enableLeaflet();
restore();
render();
frame(f.countries);
window.onhashchange = () => {
  restore();
  navigate();
};
window.onresize = () => {
  render();
  leaflet?.invalidateSize();
  if (autoFit) frame(f.countries);
  draw();
};
