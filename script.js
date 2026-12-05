"use strict";
/* ---------- Data (verify against official sources before publishing) ---------- */
const LEAGUES = {
  IPL:  { unit: "₹ Cr", full: "Indian Premier League" },
  WPL:  { unit: "₹ Cr", full: "Women's Premier League" },
  SA20: { unit: "R million", full: "SA20 (South Africa)" },
  CPL:  { unit: "", full: "Caribbean Premier League (draft)" },
  BBL:  { unit: "", full: "Big Bash League (draft)" },
  WBBL: { unit: "", full: "Women's Big Bash League (draft)" },
  GT20: { unit: "", full: "Global T20 Canada (draft)" }
};
const SEED = [
  ["IPL",2020,"Pat Cummins","KKR",15.5],["IPL",2020,"Glenn Maxwell","PBKS",10.75],["IPL",2020,"Chris Morris","RCB",10],
  ["IPL",2021,"Chris Morris","RR",16.25],["IPL",2021,"Kyle Jamieson","RCB",15],["IPL",2021,"Glenn Maxwell","RCB",14.25],
  ["IPL",2022,"Ishan Kishan","MI",15.25],["IPL",2022,"Deepak Chahar","CSK",14],["IPL",2022,"Shreyas Iyer","KKR",12.25],
  ["IPL",2023,"Sam Curran","PBKS",18.5],["IPL",2023,"Cameron Green","MI",17.5],["IPL",2023,"Ben Stokes","CSK",16.25],
  ["IPL",2024,"Mitchell Starc","KKR",24.75],["IPL",2024,"Pat Cummins","SRH",20.5],["IPL",2024,"Daryl Mitchell","CSK",14],
  ["IPL",2025,"Rishabh Pant","LSG",27],["IPL",2025,"Shreyas Iyer","PBKS",26.75],["IPL",2025,"Venkatesh Iyer","KKR",23.75],["IPL",2025,"Arshdeep Singh","PBKS",18],
  ["IPL",2026,"Cameron Green","KKR",25.2],["IPL",2026,"Matheesha Pathirana","KKR",18],
  ["WPL",2023,"Smriti Mandhana","RCB",3.4],["WPL",2023,"Ashleigh Gardner","GG",3.2],["WPL",2023,"Nat Sciver-Brunt","MI",3.2],["WPL",2023,"Deepti Sharma","UPW",2.6],
  ["WPL",2024,"Kashvee Gautam","GG",2],["WPL",2024,"Annabel Sutherland","DC",2],
  ["WPL",2025,"Simran Shaikh","GG",1.9],["WPL",2025,"Gunalan Kamalini","MI",1.6],
  ["WPL",2026,"Deepti Sharma","UPW",3.2],["WPL",2026,"Amelia Kerr","MI",3]
].map(([league, year, player, team, price]) => ({ league, year, player, team, price }));

/* ---------- DSA implementations ---------- */
class MaxHeap {                       // priority queue: O(log n) push/pop
  constructor(key) { this.a = []; this.key = key; }
  push(x) { const a = this.a; a.push(x); let i = a.length - 1;
    while (i > 0) { const p = (i - 1) >> 1; if (this.key(a[p]) >= this.key(a[i])) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } }
  pop() { const a = this.a; if (!a.length) return null; const top = a[0], last = a.pop();
    if (a.length) { a[0] = last; let i = 0;
      for (;;) { let l = 2*i+1, r = l+1, m = i;
        if (l < a.length && this.key(a[l]) > this.key(a[m])) m = l;
        if (r < a.length && this.key(a[r]) > this.key(a[m])) m = r;
        if (m === i) break; [a[m], a[i]] = [a[i], a[m]]; i = m; } }
    return top; }
}
function mergeSort(arr, cmp) {        // stable, O(n log n)
  if (arr.length < 2) return arr.slice();
  const mid = arr.length >> 1, L = mergeSort(arr.slice(0, mid), cmp), R = mergeSort(arr.slice(mid), cmp), out = [];
  let i = 0, j = 0;
  while (i < L.length && j < R.length) out.push(cmp(L[i], R[j]) <= 0 ? L[i++] : R[j++]);
  return out.concat(L.slice(i), R.slice(j));
}
function binarySearch(sorted, target, key) {   // O(log n), returns index or -1
  let lo = 0, hi = sorted.length - 1;
  while (lo <= hi) { const m = (lo + hi) >> 1, k = key(sorted[m]);
    if (k === target) return m; if (k < target) lo = m + 1; else hi = m - 1; }
  return -1;
}
class Stack { constructor() { this.s = []; } push(x) { this.s.push(x); } pop() { return this.s.pop(); } get size() { return this.s.length; } }
class Queue { constructor() { this.q = []; this.h = 0; } enqueue(x) { this.q.push(x); } dequeue() { return this.h < this.q.length ? this.q[this.h++] : null; } }

/* ---------- State ---------- */
const $ = id => document.getElementById(id);
const store = { get() { try { return JSON.parse(localStorage.getItem("ca-extra")) || []; } catch { return []; } },
                set(v) { try { localStorage.setItem("ca-extra", JSON.stringify(v)); } catch {} } };
let records = SEED.concat(store.get());
let league = "IPL";
const undoStack = new Stack();

const clean = s => String(s).replace(/[<>"'`]/g, "").trim().slice(0, 40);   // input sanitising
const fmt = r => LEAGUES[r.league].unit ? `${r.price} ${LEAGUES[r.league].unit}` : String(r.price);

function visible() {
  const y = $("year").value, q = $("search").value.toLowerCase(), s = $("sort").value;
  const list = records.filter(r => r.league === league && (y === "all" || r.year === +y) && r.player.toLowerCase().includes(q));
  const cmp = { "price-desc": (a, b) => b.price - a.price, "price-asc": (a, b) => a.price - b.price,
                "name-asc": (a, b) => a.player.localeCompare(b.player) }[s];
  return mergeSort(list, cmp);
}

/* ---------- Rendering (textContent only, so no XSS) ---------- */
function render() {
  const list = visible(), box = $("cards"); box.replaceChildren();
  $("note").textContent = `${LEAGUES[league].full}: ${list.length} record(s). Sample data, verify with official sources.`;
  if (!list.length) { const p = document.createElement("p"); p.textContent = "No records yet. Use “Add an auction record” below."; box.append(p); return; }
  for (const r of list) {
    const c = document.createElement("article"); c.className = "card";
    const h = document.createElement("h3"); h.textContent = r.player;
    const t = document.createElement("div"); t.textContent = `${r.team} • ${r.league} ${r.year}`;
    const p = document.createElement("div"); p.className = "price"; p.textContent = fmt(r);
    const a = document.createElement("a"); a.textContent = "🔎 Open on Google"; a.target = "_blank"; a.rel = "noopener noreferrer";
    a.href = "https://www.google.com/search?q=" + encodeURIComponent(`${r.player} ${r.league} ${r.year} auction`);
    c.append(h, t, p, a); box.append(c);
  }
}
function setup() {
  const nav = $("leagues");
  for (const k of Object.keys(LEAGUES)) {
    const b = document.createElement("button"); b.type = "button"; b.textContent = k; b.setAttribute("aria-pressed", k === league);
    b.addEventListener("click", () => { league = k; [...nav.children].forEach(x => x.setAttribute("aria-pressed", x.textContent === k)); render(); });
    nav.append(b);
  }
  const y = $("year"); y.append(new Option("All", "all"));
  for (let i = 2026; i >= 2020; i--) y.append(new Option(i, i));
  ["year", "sort"].forEach(id => $(id).addEventListener("change", render));
  $("search").addEventListener("input", render);
  $("f-add").addEventListener("click", addRecord);
  document.querySelectorAll("[data-dsa]").forEach(b => b.addEventListener("click", () => runDSA(b.dataset.dsa)));
  render();
}
function addRecord() {
  const player = clean($("f-player").value), team = clean($("f-team").value), year = +$("f-year").value, price = +$("f-price").value;
  const msg = $("f-msg");
  if (!player || !team || !Number.isInteger(year) || year < 2020 || year > 2026 || !(price >= 0) || $("f-price").value === "") {
    msg.textContent = "Enter player, team, a year from 2020 to 2026, and a price."; return; }
  const rec = { league, year, player, team, price }; records.push(rec); undoStack.push(rec);
  store.set(records.slice(SEED.length)); msg.textContent = `Added to ${league}.`; render();
}

/* ---------- DSA Lab ---------- */
function runDSA(kind) {
  const list = visible(), out = $("dsa-out");
  if (!list.length && kind !== "stack") { out.textContent = "No records to run on. Change the league or year."; return; }
  let text = "";
  if (kind === "heap") { const h = new MaxHeap(r => r.price); list.forEach(r => h.push(r));
    text = "Top 5 bids (Max-Heap, O(n log n)):\n"; for (let i = 1; i <= 5; i++) { const r = h.pop(); if (!r) break; text += `${i}. ${r.player} (${r.team}, ${r.year}): ${fmt(r)}\n`; } }
  if (kind === "sort") { text = "Sorted by price, ascending (Merge Sort, O(n log n)):\n" + mergeSort(list, (a, b) => a.price - b.price).map(r => `${r.player}: ${fmt(r)}`).join("\n"); }
  if (kind === "search") { const q = prompt_free(); const s = mergeSort(list, (a, b) => a.player.toLowerCase() < b.player.toLowerCase() ? -1 : 1);
    const i = binarySearch(s, q, r => r.player.toLowerCase());
    text = q ? (i >= 0 ? `Found "${s[i].player}" at sorted index ${i} (Binary Search, O(log n)).` : `"${q}" not found. Type the full player name in the Search box.`) : "Type a full player name in the Search box, then click again."; }
  if (kind === "map") { const m = new Map(); list.forEach(r => m.set(r.team, +((m.get(r.team) || 0) + r.price).toFixed(2)));
    text = "Total spend per team (Hash Map, O(n)):\n" + [...m].sort((a, b) => b[1] - a[1]).map(([t, v]) => `${t}: ${v}`).join("\n"); }
  if (kind === "queue") { const qu = new Queue(); list.forEach(r => qu.enqueue(r)); text = "Auction order (FIFO Queue):\n"; let r, n = 1; while ((r = qu.dequeue())) text += `Lot ${n++}: ${r.player}\n`; }
  if (kind === "stack") { const r = undoStack.pop();
    if (!r) text = "Nothing to undo. Add a record first."; else { records.splice(records.lastIndexOf(r), 1); store.set(records.slice(SEED.length)); text = `Undid: ${r.player} (Stack pop, O(1)).`; render(); } }
  out.textContent = text;
}
function prompt_free() { return $("search").value.trim().toLowerCase(); }

setup();