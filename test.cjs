const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const { test } = require("node:test");

const context = vm.createContext({});
const run = (script) => vm.runInContext(script, context);
for (const name of ["catalog", "model"])
  run(fs.readFileSync(__dirname + "/" + name + ".js", "utf8"));
const {
  catalog,
  courses,
  schools,
  codes,
  areas,
  matches,
  defaults,
  total,
  priceScore,
  rating,
  band,
  windows,
} = run(
  "({catalog,courses,schools,codes,areas,matches,defaults,total,priceScore,rating,band,windows})",
);
const filter = (fields) => courses.filter((c) => matches(c, { ...defaults(), ...fields }));
const course = (id) => courses.find((c) => c.id === id);

test("JSON, collegamenti tra record e fonti", () => {
  for (const [k, v] of Object.entries(catalog)) {
    assert.deepEqual(JSON.parse(JSON.stringify(v)), require("./data/" + k + ".json"));
  }
  for (const records of [schools, courses, catalog.locations]) {
    assert.equal(new Set(records.map((r) => r.id)).size, records.length);
  }
  for (const c of courses) {
    assert(c.school && codes.includes(c.loc.country));
    assert(c.disciplines.every((d) => Object.values(areas).flat().includes(d)));
    assert(c.approach.length <= 3 && c.reason);
    assert.equal(new URL(c.url).protocol, "https:");
  }
  for (const cycle of catalog.cycles) {
    assert(course(cycle.course));
    assert.equal(new URL(cycle.url).protocol, "https:");
    let previous = "";
    for (const e of cycle.events) {
      assert(e.date >= previous && Number.isFinite(Date.parse(e.date)));
      previous = e.date;
    }
  }
  assert.equal(codes.length, 14);
  assert(codes.every((k) => catalog.europe[k].length));
});
test("Paesi e conteggi distinti", () => {
  assert.equal(filter({ countries: [] }).length, 0);
  const milan = filter({ q: "MILANO" });
  assert.equal(new Set(milan.map((c) => c.school)).size, 4);
  assert.equal(milan.length, 9);
  assert.equal(
    filter({ countries: ["ESP", "PRT"], disciplines: ["Fumetto", "Illustrazione"], fee: 3000 })
      .length,
    0,
  );
  assert(matches(course("story"), { ...defaults(), countries: [], fee: 3000 }, true));
});
test("I filtri combinati si applicano allo stesso corso", () => {
  const f = { ...defaults(), disciplines: ["Fumetto", "Illustrazione"], fee: 3000 };
  const base = course("story");
  assert(!matches({ ...base, fee: [8000, 8000] }, f));
  assert(!matches({ ...base, disciplines: ["Moda"], fee: [2000, 2000] }, f));
  assert(matches({ ...base, disciplines: ["Illustrazione"], fee: [3000, 3000] }, f));
  assert(!matches(course("did"), f));
});
test("Fasce, dati mancanti e totale", () => {
  const f = { ...defaults(), fee: 3000 };
  for (const c of [course("did"), course("ic")]) {
    assert(!matches(c, f));
    assert(matches(c, { ...f, uncertain: true }));
  }
  assert.equal(total(course("did")), null);
  assert.equal(
    total({ fee: [2000, 2000], loc: { living: [950, 950] }, months: 24, once: 100 })[0],
    26900,
  );
  assert.equal(priceScore(500), 5);
  assert.equal(priceScore(5000), 3);
  assert.equal(priceScore(800, true), 4);
  assert.equal(priceScore(1500, true), 1);
});
test("Soglie delle valutazioni", () => {
  const point = { score: 5, url: "https://example.org" };
  assert.equal(rating([point, point]), null);
  assert.equal(rating([point, point, point], true), 5);
  assert.equal(band(rating([point, point, { ...point, score: 2 }])), "A");
  assert.equal(band(4.5), "S");
});
test("Finestre, turni, anno e date mancanti", () => {
  const c = course("csim");
  assert.equal(windows(c, 2027).length, 3);
  assert.equal(windows(c, 2028).length, 0);
  assert(filter({ period: "2026-12" }).includes(c));
  assert(!filter({ period: "2027-07" }).includes(c));
  assert(!filter({ period: "2027-01" }).includes(course("did")));
  assert(filter({ period: "2027-01", uncertain: true }).includes(course("did")));
});
test("Copertura e stime internazionali documentate", () => {
  assert.equal(new Set(courses.map((c) => c.loc.country)).size, codes.length);
  for (const s of schools) {
    assert(courses.some((c) => c.school === s));
    assert.equal(s.international.length, 4);
    assert(s.international.filter(Boolean).length >= 3);
    for (const item of s.international.filter(Boolean)) {
      assert.equal(new URL(item.url).protocol, "https:");
      assert(item.note && item.score >= 1 && item.score <= 5);
    }
    assert.equal(s.intl, rating(s.international, true));
  }
  for (const intl of ["3", "4", "5"]) {
    const ranked = filter({ intl });
    assert(ranked.length);
    assert.deepEqual(
      ranked,
      courses.filter((c) => Math.round(c.school.intl) >= Number(intl)),
    );
  }
});

test("Italia, illustrazione e sessioni RUFA", () => {
  const italian = filter({ countries: ["ITA"] });
  assert.equal(italian.length, 18);
  assert.equal(new Set(italian.map(c => c.loc.city)).size, 5);
  const print = course("rufa-print");
  assert(filter({ countries: ["ITA"], disciplines: ["Illustrazione"] }).includes(print));
  assert.equal(windows(print, 2027).length, 5);
  assert(filter({ period: "2027-09" }).includes(print));
});
