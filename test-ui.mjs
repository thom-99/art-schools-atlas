const { Window } = await import(process.env.HAPPY_DOM || "happy-dom");
import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";
const read = (p) => fs.readFileSync(p, "utf8");
assert.equal(read("index.html"), read("Atlante.html"));
for (const width of [1440, 390]) {
  const window = new Window({
    url: "http://localhost:8765/",
    width,
    height: 900,
    settings: {
      disableJavaScriptFileLoading: true,
      disableJavaScriptEvaluation: true,
      disableCSSFileLoading: true,
    },
  });
  const { document } = window;
  document.body.innerHTML = read("index.html").split("<body>")[1].split("</body>")[0];
  document.head.innerHTML = read("index.html").split("<head>")[1].split("</head>")[0];
  const q = (s) => document.querySelector(s);
  Object.defineProperties(q("#map"), {
    clientWidth: { value: width === 390 ? 390 : 1010 },
    clientHeight: { value: 700 },
  });
  const ctx = vm.createContext({
    window,
    document,
    console,
    location: window.location,
    history: window.history,
    innerWidth: width,
    URLSearchParams,
    setTimeout,
    clearTimeout,
  });
  for (const el of document.querySelectorAll("script:not([id])"))
    vm.runInContext(el.textContent, ctx);
  const click = (s) => {
    const el = q(s);
    assert(el, s);
    el.click();
  };
  const val = (s) => vm.runInContext(s, ctx);
  assert.equal(val("mobile()"), width === 390);
  assert.equal(val("found.length"), 44);
  click("[data-menu=all]");
  assert(!q("[data-menu=disciplines]"));
  assert(!q("[data-field=disciplines]"));
  assert(!q("#theme option[value=disciplines]"));
  click("[value=PRT]");
  assert.equal(val("f.countries.length"), 13);
  click("[data-set=none]");
  assert.equal(val("results.length"), 0);
  click("[data-set=inverse]");
  assert.equal(val("found.length"), 44);
  click(".popfoot .primary");
  function select(selector, value, type = "change") {
    const el = q(selector);
    el.value = value;
    el.dispatchEvent(new window.Event(type, { bubbles: true }));
  }
  select("#theme", "intl");
  assert.equal(val("mode"), "intl");
  click(width === 390 ? "[data-menu=all]" : "[data-menu=intl]");
  select("[data-field=intl]", "5", "input");
  click(".popfoot .primary");
  assert.equal(val("found.length"), 7);
  assert(val("found.every(s=>Math.round(s.intl)===5)"));
  assert.equal(document.querySelectorAll(".pin").length, 6);
  click("nav [data-view=Elenco]");
  select("#sort", "intl");
  assert.equal(val("found[0].id"), "aalto");
  val("restore();render()");
  assert.equal(val("sort"), "intl");
  assert.equal(val("found.length"), 7);
  click("[data-school=aalto]");
  assert(q(".evidence").textContent.includes("117 nazionalità"));
  const summary = q(".evidence summary");
  const toggle = new window.Event("click", { bubbles: true, cancelable: true });
  summary.dispatchEvent(toggle);
  assert(!toggle.defaultPrevented);
  assert(summary.isConnected);
  click("[data-menu=all]");
  click(".popfoot [data-action=reset]");
  click("nav [data-view=Mappa]");
  click("[data-city=roma]");
  click("[data-school=rufa]");
  click("[data-course=rufa-print]");
  assert(q("#panel").textContent.includes("12 CFA"));
  assert(q("#panel").textContent.includes("turno 5"));
  click("[data-action=dismiss]");
  click("[data-city=mi]");
  assert(q("[data-school=poli]"));
  click("[data-school=poli]");
  click("[data-compare=did]");
  click("[data-compare=pssd]");
  click("nav [data-view=Confronta]");
  assert.equal(document.querySelectorAll("thead th").length, 3);
  click("nav [data-view=Calendario]");
  click("[data-cal=Cronologia]");
  click("[data-cal=Date]");
  click("nav [data-view=Metodo]");
  click("nav [data-view=Elenco]");
  click("[data-menu=all]");
  click("[data-set=ESP]");
  click("[value=PRT]");
  click("[value=Fumetto]");
  click("[value=Illustrazione]");
  q("[data-field=fee]").value = "3000";
  q("[data-field=fee]").dispatchEvent(new window.Event("input", { bubbles: true }));
  click(".popfoot .primary");
  assert.equal(val("found.length"), 0);
  val("restore();render()");
  assert.equal(val("compare.length"), 2);
  assert.equal(val("f.countries.length"), 2);
  click("nav [data-view=Mappa]");
  assert.equal(val("found.length"), 1);
  assert.equal(val("found[0].id"), "upf");
  assert.equal(val("f.disciplines.length"), 2);
  click("[data-menu=all]");
  assert.equal(q("[data-count=ESP]").textContent, "1");
  click(".popfoot .primary");
  click("nav [data-view=Elenco]");
  assert.equal(val("found.length"), 0);
  click("nav [data-view=Confronta]");
  assert(q("#panel").textContent.includes("Fuori dai filtri"));
  click("#panel [data-action=reset]");
  click("nav [data-view=Elenco]");
  click("[data-school=aalto]");
  click("[data-course=vcd]");
  assert(q("#panel").textContent.includes("PDF"));
  let saved;
  ctx.URL = {
    createObjectURL: (blob) => {
      saved = blob;
      return "blob:test";
    },
    revokeObjectURL: () => {},
  };
  ctx.Blob = Blob;
  ctx.setTimeout = () => {};
  q("#copy").close = () => {};
  const anchorClick = window.HTMLAnchorElement.prototype.click;
  window.HTMLAnchorElement.prototype.click = () => {};
  click("#export");
  window.HTMLAnchorElement.prototype.click = anchorClick;
  const page = await saved.text();
  assert(page.includes('id="packed">"#confronto=did'));
  assert(!page.includes('data-city="mi"'));
  for (const code of page.split("<script>").slice(1)) new vm.Script(code.split("</script>")[0]);
  assert.equal(page.split("<script>").length, 5);
  assert(page.includes("<style>") && page.includes("leaflet@1.9.4"));
  const fresh = new Window({
    url: "http://localhost:8765/reopen.html",
    width,
    height: 900,
    settings: {
      disableJavaScriptFileLoading: true,
      disableJavaScriptEvaluation: true,
      disableCSSFileLoading: true,
    },
  });
  fresh.document.head.innerHTML = page.split("<head>")[1].split("</head>")[0];
  fresh.document.body.innerHTML = page.split("<body>")[1].split("</body>")[0];
  const newCtx = vm.createContext({
    window: fresh,
    document: fresh.document,
    console,
    location: fresh.location,
    history: fresh.history,
    innerWidth: width,
    URLSearchParams,
    setTimeout,
    clearTimeout,
  });
  for (const script of fresh.document.querySelectorAll("script:not([id])"))
    vm.runInContext(script.textContent, newCtx);
  assert.equal(vm.runInContext("compare.join()", newCtx), "did,pssd");
  assert.equal(vm.runInContext("courseId", newCtx), "vcd");
  assert.equal(vm.runInContext("view", newCtx), "Elenco");
  assert(fresh.document.querySelector("#panel").textContent.includes("PDF"));
  console.log("Verifiche DOM superate a", width, "px");
}
