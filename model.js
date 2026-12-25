const countries = {
  AUT: "Austria",
  BEL: "Belgio",
  DNK: "Danimarca",
  FIN: "Finlandia",
  FRA: "Francia",
  DEU: "Germania",
  IRL: "Irlanda",
  ITA: "Italia",
  LUX: "Lussemburgo",
  NOR: "Norvegia",
  NLD: "Paesi Bassi",
  PRT: "Portogallo",
  ESP: "Spagna",
  SWE: "Svezia",
};
const codes = Object.keys(countries);
const areas = {
  "Illustrazione e narrazione": [
    "Illustrazione",
    "Fumetto",
    "Narrazione visiva",
    "Incisione e stampa d’arte",
  ],
  "Comunicazione visiva": [
    "Grafica",
    "Editoria",
    "Tipografia",
    "Identità visiva",
    "Design dell’informazione",
  ],
  "Arti digitali": ["Animazione", "Motion design", "Concept art", "Game art", "Arti multimediali"],
  "Prodotto e spazio": ["Design industriale e di prodotto", "Interni", "Progettazione degli spazi"],
  "Moda e tessile": ["Moda", "Tessuti e accessori"],
  "Interazione e servizi": ["Interaction design", "UX/UI", "Design dei servizi"],
};
const missing = "Da verificare",
  insufficient = "Dati insufficienti";
const outcomes = ["Compatibile", "Con condizioni", "Incompatibile", missing];
const unique = (a) => [...new Set(a)];
const normalize = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
const euro = (n) => n.toLocaleString("it-IT", { maximumFractionDigits: 2 }) + " €";
const range = (a, format = euro) => (a ? unique(a.map(format)).join(" – ") : missing);
const priceScore = (v, life = false) =>
  life
    ? 5 - [800, 1000, 1250, 1500].filter((x) => v >= x).length
    : 5 - [500, 2000, 5000, 10000].filter((x) => v > x).length;
const stars = (n) => "★".repeat(Math.round(n)) + "☆".repeat(5 - Math.round(n));
const price = (a, life = false) =>
  a
    ? range(a) +
      '<br><span class="stars">' +
      range(a, (v) => stars(priceScore(v, life))) +
      "</span>"
    : missing;
function total(c) {
  if (!c.fee || !c.loc.living || c.once == null) return null;
  return c.fee.map((v, i) => (v * c.months) / 12 + c.loc.living[i] * c.months + c.once);
}
function rating(items = [], international = false) {
  const weights = international ? [25, 25, 25, 25] : [30, 25, 20, 15, 10];
  let sum = 0,
    weight = 0;
  weights.forEach((w, i) => {
    const item = items[i];
    if (item?.url && item.score >= 1 && item.score <= 5) {
      weight += w;
      sum += item.score * w;
    }
  });
  return weight >= 70 ? sum / weight : null;
}
const band = (n) =>
  n == null ? insufficient : n >= 4.5 ? "S" : n >= 4 ? "A" : n >= 3 ? "B" : n >= 2 ? "C" : "D";
const schools = catalog.schools.map((s) => ({
  ...s,
  loc: catalog.locations.find((l) => l.id === s.location),
  academic: rating(s.quality),
  intl: rating(s.international, true),
}));
const courses = catalog.courses.map((c) => {
  const school = schools.find((s) => s.id === c.school);
  return { ...c, school, loc: school.loc };
});
const cycle = (c, year) => catalog.cycles.find((a) => a.course === c.id && a.year === year);
const events = (c, year) => cycle(c, year)?.events || [];
const entryYears = (c) => c.entryYears || [catalog.edition.year];
const availableYears = unique([
  catalog.edition.year - 1,
  catalog.edition.year,
  catalog.edition.year + 1,
  ...catalog.cycles.map((a) => a.year),
  ...courses.flatMap(entryYears),
]).sort();
function windows(c, year) {
  const all = events(c, year);
  return all
    .filter((e) => e.type.startsWith("Domanda"))
    .map((end) => ({
      end,
      start: all.find((e) => e.type === "Apertura" && e.round === end.round),
    }));
}
const defaults = () => ({
  q: "",
  countries: [...codes],
  disciplines: [],
  approach: [],
  title: [],
  months: [],
  type: [],
  band: [],
  status: [],
  intl: "",
  fee: "",
  living: "",
  total: "",
  period: "",
  year: catalog.edition.year,
  uncertain: false,
});
// Keep the list selection intact while exploring the map.
function filtersForView(filters, view) {
  return view === "Mappa" ? { ...filters, disciplines: [], searchDisciplines: false } : filters;
}
function matches(c, f, ignoreCountry = false) {
  const s = c.school,
    l = c.loc;
  if (!ignoreCountry && !f.countries.includes(l.country)) return false;
  if (!entryYears(c).includes(f.year) && !cycle(c, f.year) && !f.uncertain) return false;
  if (
    !normalize(
      [
        s.name,
        l.city,
        c.name,
        c.degree,
        c.title,
        ...(f.searchDisciplines === false ? [] : c.disciplines),
      ].join(" "),
    ).includes(normalize(f.q.trim()))
  )
    return false;
  const fields = {
    disciplines: c.disciplines,
    approach: c.approach,
    title: [c.title],
    months: [String(c.months)],
    type: [s.type],
    status: [outcomes[c.status]],
    band: [band(s.academic)],
  };
  if (Object.entries(fields).some(([k, a]) => f[k].length && !a.some((v) => f[k].includes(v))))
    return false;
  if (f.intl && (s.intl == null ? !f.uncertain : Math.round(s.intl) < +f.intl)) return false;
  for (const [k, value] of Object.entries({ fee: c.fee, living: l.living, total: total(c) })) {
    if (f[k] !== "" && (!value ? !f.uncertain : value[f.uncertain ? 0 : 1] > +f[k])) return false;
  }
  if (f.period) {
    const w = windows(c, f.year);
    if (!w.length) return f.uncertain;
    return w.some(
      ({ start, end }) =>
        end.date.slice(0, 7) >= f.period &&
        (start ? start.date.slice(0, 7) <= f.period : f.uncertain || end.date.startsWith(f.period)),
    );
  }
  return true;
}
