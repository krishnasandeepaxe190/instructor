import { initCampus } from "/scene.js";

const DEPARTMENTS = {
  eee: {
    eyebrow: "Electrical & power systems",
    headline: "AI for the grid that powers tomorrow.",
    summary: "Feeder load forecasting, solar integration, voltage analysis and equipment anomaly detection.",
    build: "Use feeder simulation and meter data to test a forecast or identify voltage issues; validate all recommendations against engineering limits.",
    skills: "Power systems, Python, data validation, simulation and clear technical reporting.",
  },
  civil: {
    eyebrow: "Civil & infrastructure",
    headline: "AI for structures and cities that last.",
    summary: "Structural health monitoring, construction progress tracking, water network analysis and traffic studies.",
    build: "Use sensor or survey data to flag anomalies in a structural member or estimate demand on a water network; check every result against design codes and hand calculations.",
    skills: "Structural and geotechnical fundamentals, GIS, data cleaning, uncertainty and code-compliant reporting.",
  },
  mech: {
    eyebrow: "Mechanical & manufacturing",
    headline: "AI on the shop floor and in the design loop.",
    summary: "Predictive maintenance, quality inspection, process optimisation and simulation-assisted design.",
    build: "Use vibration or temperature records from a machine to detect early wear, or screen design options with a surrogate model; confirm findings with physical tests.",
    skills: "Thermal and machine design fundamentals, signal processing, experiment design and failure analysis.",
  },
  ece: {
    eyebrow: "Electronics & communication",
    headline: "Intelligence at the edge.",
    summary: "Embedded machine learning, signal classification, sensor networks and hardware test automation.",
    build: "Deploy a small model on a microcontroller to classify a sensor signal, then measure accuracy, latency and power against a classical baseline.",
    skills: "Signals and systems, embedded programming, measurement, model compression and benchmarking.",
  },
  cse: {
    eyebrow: "Computer science, AI & ML",
    headline: "From using models to engineering systems.",
    summary: "Model evaluation, data engineering, retrieval and agent systems, and secure software delivery.",
    build: "Build and evaluate an AI application for a problem defined by another department, with tests, documentation and a clear account of failure cases.",
    skills: "Software engineering, evaluation methods, data pipelines, security, and working with domain experts.",
  },
  cross: {
    eyebrow: "Cross-campus",
    headline: "One problem. Several disciplines.",
    summary: "Campus energy, water, mobility and maintenance challenges tackled by mixed teams through the IDEA Lab.",
    build: "Form a team across departments to instrument a campus system, analyse the data and propose a change that leadership can evaluate on cost and evidence.",
    skills: "Problem framing, teamwork, prototyping, stakeholder communication and responsible use of data.",
  },
};

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

let campus = null;

function showPage(id, push = true) {
  if (!document.getElementById(id)) id = "vision";
  $$(".page").forEach((p) => p.classList.toggle("active", p.id === id));
  $$(".nav button").forEach((b) => {
    const on = b.dataset.page === id;
    b.classList.toggle("active", on);
    if (on) b.scrollIntoView({ block: "nearest", inline: "center" });
  });
  if (push) history.replaceState(null, "", `#${id}`);
  window.scrollTo({ top: 0 });
  campus?.setActive(id === "vision");
}

function showDept(id) {
  const d = DEPARTMENTS[id] || DEPARTMENTS.eee;
  $$(".sub button").forEach((b) => b.classList.toggle("active", b.dataset.dept === id));
  $("#dept-content").innerHTML = `<div class="two"><div class="card dark"><div class="eyebrow" style="color:#d8e6a5">${escapeHtml(d.eyebrow)}</div><h2 style="font:500 38px Georgia">${escapeHtml(d.headline)}</h2><p>${escapeHtml(d.summary)}</p></div><div class="card"><span class="chip">Illustrative lab</span><h3>What students could build</h3><p>${escapeHtml(d.build)}</p><h3>Skills developed</h3><p>${escapeHtml(d.skills)}</p></div></div>`;
}

document.addEventListener("click", (e) => {
  const t = e.target.closest("button");
  if (!t) return;
  if (t.dataset.page) showPage(t.dataset.page);
  else if (t.dataset.go) showPage(t.dataset.go);
  else if (t.dataset.dept) showDept(t.dataset.dept);
});

// --- Live indicator: SSE connection to the backend + campus (IST) clock ---
const liveEl = $("#live");
const liveText = $("#live-text");
let viewers = null;
let connected = false;
const istClock = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
function renderLive() {
  liveEl.classList.toggle("on", connected);
  const time = `${istClock.format(new Date())} IST`;
  liveText.innerHTML = connected ? `Live · ${Number(viewers)} viewing<span class="t"> · ${time}</span>` : `Offline<span class="t"> · ${time}</span>`;
}
function connectLive() {
  const es = new EventSource("/api/live");
  es.onmessage = (ev) => {
    viewers = JSON.parse(ev.data).viewers;
    connected = true;
    renderLive();
  };
  es.onerror = () => {
    connected = false;
    renderLive();
  };
}
setInterval(renderLive, 1000);
connectLive();

// --- College profile from the backend ---
async function loadCollege() {
  try {
    const res = await fetch("/api/college");
    if (!res.ok) throw new Error(res.statusText);
    const college = await res.json();
    const strip = $("#college-stats");
    if (strip && Array.isArray(college.stats)) {
      strip.innerHTML = college.stats.map((s) => `<div><strong>${escapeHtml(s.value)}</strong><small>${escapeHtml(s.label)}</small></div>`).join("");
    }
    return college;
  } catch {
    return null; // static HTML already carries the same figures
  }
}

const college = await loadCollege();
try {
  campus = initCampus($("#campus"), {
    name: college?.name || "Sri Vasavi Engineering College",
    blocks: college?.campusBlocks,
    onSelect: (id) => {
      showPage("disciplines");
      showDept(id);
    },
  });
} catch (err) {
  console.warn("3D campus unavailable:", err);
}
showPage(location.hash.slice(1) || "vision", false);
