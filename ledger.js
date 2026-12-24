// ============================================================
// THE LEDGER — Daily Life Record (داخل INSIGHTS)
// إضافة مستقلة: تقرأ سجلات TROVES (قراءة فقط، لا تكتب فيها شيئًا) وتكمل الناقص من عندك
// ما تكتبينه يُحفظ وحده في "troves_ledger_v1" مع نسخة ثانية في قاعدة مستقلة TrovesLedgerDB
// ============================================================
(() => {
  "use strict";
  const KEY = "troves_ledger_v1", DB = "TrovesLedgerDB";
  const esc = v => escapeHTML(String(v ?? ""));
  const isDay = k => /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(k);

  // ---------- الحقول ----------
  const NUM = { quran:604, water:40, walk:1440, resist:1440, pilates:1440, cycle:1440, other:1440, drive:1440, write:100000, code:1440, read:2000, sleep:1440, prayer:5, pain:5 };
  const FLAGS = ["protein", "veg", "fruit", "balanced"], EX = ["walk", "resist", "pilates", "cycle", "other"];
  const CHIPS = { home:["Cleaning", "Cooking", "Laundry", "Organizing"], care:["Skin", "Hair", "Body", "Nails", "Bath"], out:["Family", "Friends", "Errands", "Walk", "Event"] };
  const GROUPS = [
    { key:"sleep", name:"Sleep", f:[["sleep", "Total sleep", "time"]] },
    { key:"sanctum", name:"Sanctum", f:[["prayer", "Prayer", "scale"], ["quran", "Qur’an", "num", "pages"]] },
    { key:"nutrition", name:"Nutrition", f:[["water", "Water", "step", "cups"], ["protein", "Protein", "flag"], ["veg", "Vegetables", "flag"], ["fruit", "Fruits", "flag"], ["balanced", "Balanced meals", "flag"]] },
    { key:"vitality", name:"Vitality", f:[["walk", "Walking", "num", "min"], ["resist", "Resistance", "num", "min"], ["pilates", "Pilates", "num", "min"], ["cycle", "Cycling", "num", "min"], ["other", "Other exercise", "num", "min"]] },
    { key:"health", name:"Health", f:[["pain", "Pain level", "scale"], ["note", "Note", "text"]] },
    { key:"independence", name:"Independence", f:[["drive", "Driving practice", "num", "min"]] },
    { key:"creation", name:"Creation", f:[["write", "Writing", "num", "words"], ["code", "Programming", "num", "min"], ["read", "Reading", "num", "pages"]] },
    { key:"life", name:"Life", f:[["home", "Home", "chips"], ["care", "Personal care", "chips"], ["out", "Outings", "chips"]] },
  ];
  const COLS = [["SL", "Sleep — hours"], ["PR", "Prayer — of 5 · ♡\uFE0E Dormancy"], ["QR", "Qur’an — pages"], ["WT", "Water — cups"], ["NT", "Nutrition — of 4"], ["EX", "Exercise — minutes"], ["HL", "Pain 0–5 · • a health event"], ["DR", "Driving — minutes"], ["WR", "Writing — words"], ["CD", "Coding — minutes"], ["RD", "Reading — pages"]];

  // ---------- التقرير الشهري والتقدم التراكمي ----------
  const EVALS = ["Sanctum", "Health", "Nutrition", "Vitality", "Independence", "Creation", "Shelter", "Personal Life"];
  const NEXT = [["cont", "Continue"], ["stop", "Stop"], ["start", "Start"], ["main", "Main priority"]];
  // كل قائمة: عناصر { id, d (تاريخ), t (نص), c (نوع), w (مجموع كلمات الرواية) }
  const LISTS = {
    health:["Appointment", "Tests & labs", "Dental", "Health update"],
    miles:["Driving", "Health", "Novel & Writing", "Programming", "Home", "Learning", "Personal Life"],
    prog:["Driving", "Novel", "Programming", "Health", "Home"],
  };
  const cleanList = (a, kind) => { const seen = new Set(); return (Array.isArray(a) ? a : []).slice(0, 2000).flatMap(x => {
    if (!x || typeof x.t !== "string" || !isDay(x.d) || !LISTS[kind].includes(x.c)) return [];
    const id = /^[a-z0-9]{1,24}$/.test(x.id) ? x.id : newId(); if (seen.has(id)) return []; seen.add(id);
    const o = { id, d:x.d, c:x.c, t:x.t.slice(0, 200) }; if (kind === "prog" && Number.isInteger(x.w) && x.w >= 0 && x.w <= 5e6) o.w = x.w;
    return o.t.trim() || o.w !== undefined ? [o] : [];
  }); };
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const cleanMonth = m => {
    const o = {};
    ["pos", "neg"].forEach(s => { for (let i = 0; i < 3; i++) if (typeof m?.[s + i] === "string" && m[s + i].trim()) o[s + i] = m[s + i].slice(0, 140); });
    NEXT.forEach(([id]) => { if (typeof m?.[id] === "string" && m[id].trim()) o[id] = m[id].slice(0, 140); });
    EVALS.forEach((_, i) => { const n = m?.["ev" + i]; if (Number.isInteger(n) && n >= 1 && n <= 5) o["ev" + i] = n; });
    return o;
  };

  // ---------- التخزين المستقل ----------
  const cleanDay = d => {
    const o = {};
    if (!d || typeof d !== "object") return o;
    for (const id in NUM) { const n = d[id]; if (typeof n === "number" && isFinite(n) && n >= 0 && n <= NUM[id]) o[id] = n; }
    FLAGS.forEach(id => { if (d[id] === 0 || d[id] === 1) o[id] = d[id]; });
    if (typeof d.note === "string" && d.note.trim()) o.note = d.note.slice(0, 300);
    for (const id in CHIPS) if (Array.isArray(d[id])) { const a = CHIPS[id].filter(x => d[id].includes(x)); if (a.length) o[id] = a; }
    return o;
  };
  const clean = raw => {
    const out = { v:1, savedAt: +raw?.savedAt || 0, shut:{}, days:{}, months:{} };
    Object.keys(raw?.shut || {}).forEach(k => { if (/^[a-z-]{1,20}$/.test(k)) out.shut[k] = 1; });
    Object.entries(raw?.months || {}).forEach(([k, m]) => { if (isDay(k + "-01")) { const c = cleanMonth(m); if (Object.keys(c).length) out.months[k] = c; } });
    for (const kind in LISTS) out[kind] = cleanList(raw?.[kind], kind);
    Object.entries(raw?.days || {}).forEach(([k, d]) => { if (isDay(k)) { const c = cleanDay(d); if (Object.keys(c).length) out.days[k] = c; } });
    return out;
  };
  let L = clean(null), lastSaveOk = true;
  const idb = (mode, work) => new Promise(res => {
    try {
      const rq = indexedDB.open(DB, 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore("ledger");
      rq.onerror = () => res(undefined);
      rq.onsuccess = () => { const db = rq.result;
        try { const tx = db.transaction("ledger", mode), r = work(tx.objectStore("ledger")); tx.oncomplete = () => { db.close(); res(mode === "readonly" ? r.result : true); }; tx.onerror = tx.onabort = () => { db.close(); res(undefined); }; }
        catch (e) { db.close(); res(undefined); } };
    } catch (e) { res(undefined); }
  });
  function save(){
    L.savedAt = Date.now();
    lastSaveOk = false;
    try { localStorage.setItem(KEY, JSON.stringify(L)); lastSaveOk = true; } catch (e) {}
    const copy = JSON.parse(JSON.stringify(L));
    idb("readwrite", s => s.put(copy, KEY)).then(ok => { if (ok) lastSaveOk = true; warn(); });
  }
  const warn = () => { const w = document.getElementById("ledger-warn"); if (w) w.hidden = lastSaveOk; };
  try { L = clean(JSON.parse(localStorage.getItem(KEY) || "null")); } catch (e) {}
  idb("readonly", s => s.get(KEY)).then(r => { if (r && (+r.savedAt || 0) > L.savedAt) { L = clean(r); if (view) render(); } });

  // ---------- القراءة من TROVES (بلا أي كتابة) ----------
  // تُرجع { v } لقيمة كاملة، أو { mark } لشيء مسجّل بلا رقم (مثل Tilawa ✓)
  function auto(k, id){
    const P = plannerData, sub = l => P.sublists?.[k]?.[l] || {}, did = t => !!P.dailyTasks?.[k]?.[t]?.completed && !P.dailyTasks[k][t].deleted;
    const mins = keys => { const r = sub("VITAL-Fitness"); let n = 0, on = false; keys.forEach(x => { n += parseInt(r.minutes?.[x], 10) || 0; on = on || !!r[x]; }); return n ? { v:Math.min(n, 1440) } : on ? { mark:"✓" } : null; };
    switch (id) {
      case "sleep": { const m = sleepMinutes(P.sleepLog?.[k]); return m ? { v:m } : null; }
      case "prayer": { const r = P.prayers?.[k]; const got = r ? PRAYERS.filter(p => r[p]) : []; return got.length ? { v:got.filter(p => r[p] !== "missed").length } : null; }
      case "quran": return sub("SANCTUM-Quranic").Tilawa ? { mark:"✓" } : null;
      case "water": { const w = waterShort(k); return w ? { mark:w } : null; }
      case "protein": case "veg": case "fruit": {
        const items = SUBLISTS["VITAL-Nutrients"].items, r = sub("VITAL-Nutrients");
        if (!items.some(i => r[i.key])) return null;
        const it = items.find(i => i.key.startsWith({ protein:"Protein", veg:"Vegetables", fruit:"Fruits" }[id]));
        return it ? { v:r[it.key] ? 1 : 0 } : null;
      }
      case "walk": return mins(["Walk", "Treadmill"]);
      case "resist": return mins(["Resistance"]);
      case "cycle": return mins(["Bicycle"]);
      case "other": {
        const m = mins(SUBLISTS["VITAL-Fitness"].items.map(i => i.key).filter(x => !["Walk", "Treadmill", "Resistance", "Bicycle"].includes(x)));
        if (m) return m;
        const w = parseFloat(P.recovery?.[k]?.exMin); // دقائق التمرين من بطاقة Strain، إن لم تُفصَّل في Fitness
        return w > 0 && !["walk", "resist", "cycle"].some(x => auto(k, x)) ? { v:Math.min(Math.round(w), 1440) } : null;
      }
      case "drive": return did("SHELTER-Driving") ? { mark:"✓" } : null;
      case "write": return did("LUMINARY-Fabletale") ? { mark:"✓" } : null;
      case "read": return sub("LUMINARY-Tranquil").Bookhaven ? { mark:"✓" } : null;
      case "home": { const log = P.home?.log?.[k] || {}; const a = (P.home?.tasks || []).filter(t => log[t.id]).map(t => t.name); return a.length ? { list:a } : did("SHELTER-Home") ? { list:["Home"] } : null; }
      case "care": { const a = [];
        Object.keys(SUBLISTS).filter(l => /^FLUFFY-(Belle|Velvet|Opaline|Titivate)/.test(l)).forEach(l => { const r = sub(l); SUBLISTS[l].items.forEach(i => { if (r[i.key] && !SUBLISTS[i.opens]) a.push(i.label); }); });
        return a.length ? { list:[...new Set(a)] } : null; }
      case "note": { const a = [];
        (P.boards || []).filter(b => b.id === "health").forEach(b => (b.cards || []).forEach(c => (c.entries || []).forEach(e => { if (e.date === k) a.push(c.name + (e.title ? " · " + e.title : "")); })));
        return a.length ? { list:a } : null; }
    }
    return null;
  }
  // أيام Dormancy: لا صلاة فيها، فيظهر قلب مكانها ولا تدخل في معدّل الصلاة
  const HEART = "♡\uFE0E";
  const resting = k => (plannerData.phaseOverrides?.[k] || (k < todayDateKey() && plannerData.calendar?.[k]?.phase) || cyclePhaseFor(k)?.key || (k === todayDateKey() ? phaseKeyFor(k) : "")) === "DORMANCY";
  // القيمة النهائية: ما كتبتِه أولًا، ثم ما وُجد في TROVES
  const val = (k, id) => id === "prayer" && resting(k) ? null : L.days[k]?.[id] ?? auto(k, id)?.v ?? null;
  const mark = (k, id) => id === "prayer" && resting(k) ? HEART : val(k, id) === null ? auto(k, id)?.mark || "" : "";
  const nutrition = k => { const v = FLAGS.map(f => val(k, f)); return v.some(x => x !== null) ? v.filter(x => x === 1).length : null; };
  const exercise = k => { const v = EX.map(f => val(k, f)).filter(x => x !== null); return v.length ? v.reduce((a, b) => a + b, 0) : null; };
  const exMark = k => EX.some(f => mark(k, f)) ? "✓" : "";
  const hm = m => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
  function cells(k){
    const n = id => val(k, id) ?? mark(k, id), s = val(k, "sleep"), ex = exercise(k), ev = L.days[k]?.note || auto(k, "note");
    return [s ? hm(s) : "", n("prayer"), n("quran"), n("water"), nutrition(k) ?? "", ex || exMark(k) || (ex ?? ""), `${val(k, "pain") ?? ""}${ev ? "•" : ""}`, n("drive"), n("write"), n("code"), n("read")];
  }
  function set(k, id, v){
    const d = L.days[k] ??= {};
    if (v === null || v === "" || (Array.isArray(v) && !v.length)) delete d[id]; else d[id] = v;
    if (!Object.keys(d).length) delete L.days[k];
    save();
  }

  // ---------- أرقام الشهر ----------
  const monthDays = ym => { const [y, m] = ym.split("-").map(Number); return Array.from({ length:new Date(y, m, 0).getDate() }, (_, i) => `${ym}-${String(i + 1).padStart(2, "0")}`); };
  function numbers(ym){
    const today = todayDateKey(), ks = monthDays(ym).filter(k => k <= today);
    const col = f => ks.map(f).filter(v => v !== null), sum = a => a.reduce((x, y) => x + y, 0), one = n => String(Math.round(n * 10) / 10);
    const avg = (f, fmt = one) => { const a = col(f); return a.length ? [fmt(sum(a) / a.length), `${a.length} day${a.length > 1 ? "s" : ""}`] : null; };
    const tot = (id, unit) => { const a = col(k => val(k, id)); return a.length ? [`${sum(a).toLocaleString("en-US")}`, unit] : null; };
    const v = id => k => val(k, id), exd = ks.filter(k => exercise(k) > 0 || exMark(k)).length, drd = ks.filter(k => val(k, "drive") > 0 || mark(k, "drive")).length, ext = col(exercise);
    return [["Average sleep", avg(v("sleep"), m => { m = Math.round(m); return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`; })], ["Average prayers", avg(v("prayer"))], ["Qur’an", tot("quran", "pages")], ["Average water", avg(v("water"))], ["Average nutrition", avg(nutrition)],
      ["Exercise", ext.length ? [sum(ext).toLocaleString("en-US"), "min"] : null], ["Exercise days", exd ? [exd, exd > 1 ? "days" : "day"] : null], ["Driving", tot("drive", "min")], ["Driving days", drd ? [drd, drd > 1 ? "days" : "day"] : null],
      ["Writing", tot("write", "words")], ["Programming", tot("code", "min")], ["Reading", tot("read", "pages")], ["Average pain", avg(v("pain"))]];
  }

  // ---------- العرض ----------
  let view = null, day = null, month = null, legend = null;
  const monthName = ym => parseKey(ym + "-01").toLocaleDateString("en-US", { month:"long", year:"numeric" });
  const shiftMonth = (ym, n) => { const [y, m] = ym.split("-").map(Number), d = new Date(y, m - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };
  const isAuto = (k, id) => L.days[k]?.[id] === undefined && !!auto(k, id);

  function field(k, [id, label, type, unit]){
    if (id === "prayer" && resting(k)) return `<div class="ledger-row"><span class="ledger-lb">${label}</span><span class="ledger-rest">${HEART}</span></div>`;
    const v = val(k, id), a = isAuto(k, id), mk = mark(k, id);
    const tag = `<span class="ledger-lb">${label}${a ? `<i class="ledger-src" title="From TROVES">✦${mk ? " " + esc(mk) : ""}</i>` : ""}</span>`;
    if (type === "time") return `<div class="ledger-row">${tag}<span class="ledger-in ${a ? "auto" : ""}"><input inputmode="numeric" data-time="h" value="${v === null ? "" : Math.floor(v / 60)}" placeholder="–" aria-label="Hours"><em>h</em><input inputmode="numeric" data-time="m" value="${v === null ? "" : v % 60}" placeholder="–" aria-label="Minutes"><em>m</em></span></div>`;
    if (type === "scale") return `<div class="ledger-row">${tag}<span class="ledger-scale ${a ? "auto" : ""}">${[0, 1, 2, 3, 4, 5].map(n => `<b class="${v === n ? "on" : ""}" data-scale="${id}:${n}" role="button">${n}</b>`).join("")}</span></div>`;
    if (type === "flag") return `<div class="ledger-row">${tag}<span class="ledger-flag ${a ? "auto" : ""}"><b class="${v === 1 ? "on" : ""}" data-flag="${id}:1" role="button">Yes</b><b class="${v === 0 ? "on" : ""}" data-flag="${id}:0" role="button">No</b></span></div>`;
    if (type === "text") return `${auto(k, id)?.list ? `<div class="ledger-found">✦ ${auto(k, id).list.map(esc).join(" · ")}</div>` : ""}<input class="ledger-note" data-note="1" maxlength="300" placeholder="Only if something mattered…" value="${esc(L.days[k]?.note)}" aria-label="Health note">`;
    if (type === "chips") return `<div class="ledger-chiprow"><span class="ledger-lb">${label}</span>${auto(k, id)?.list ? `<div class="ledger-found">✦ ${auto(k, id).list.map(esc).join(" · ")}</div>` : ""}<div class="ledger-chips">${CHIPS[id].map(c => `<b class="${L.days[k]?.[id]?.includes(c) ? "on" : ""}" data-chip="${id}:${c}" role="button">${c}</b>`).join("")}</div></div>`;
    const inp = `<input inputmode="numeric" data-num="${id}" value="${v ?? ""}" placeholder="–" aria-label="${label}"><em>${unit}</em>`;
    return `<div class="ledger-row">${tag}<span class="ledger-in ${a && v !== null ? "auto" : ""}">${type === "step" ? `<b data-step="${id}:-1" role="button" aria-label="Less">−</b>${inp}<b data-step="${id}:1" role="button" aria-label="More">+</b>` : inp}</span></div>`;
  }
  const headNote = (k, g) => g.key === "nutrition" ? (nutrition(k) === null ? "" : nutrition(k) + " / 4") : g.key === "vitality" ? (exercise(k) ? exercise(k) + " min" : "") : "";
  function dayHTML(){
    const k = day, d = parseKey(k);
    return `<div class="ledger-nav"><b data-day="-1" role="button" aria-label="Previous day">‹</b><span><i>${d.toLocaleDateString("en-US", { weekday:"long" })}</i>${d.toLocaleDateString("en-US", { month:"long", day:"numeric" })}</span><b data-day="1" role="button" aria-label="Next day" class="${k >= todayDateKey() ? "off" : ""}">›</b></div>
      <div class="ledger-hint">✦ already in TROVES — fill in only what is blank</div>
      ${GROUPS.map(g => `<section class="ledger-g ${L.shut[g.key] ? "shut" : ""}"><h3 data-shut="${g.key}" role="button">${g.name}<em data-head="${g.key}">${headNote(k, g)}</em></h3><div>${g.f.map(f => field(k, f)).join("")}</div></section>`).join("")}`;
  }
  function monthHTML(){
    const today = todayDateKey(), ks = monthDays(month);
    return `${monthNav()}
      <div class="ledger-hint">${legend === null ? "Tap a symbol for its meaning · tap a day to edit it" : `<b>${COLS[legend][0]}</b> ${COLS[legend][1]}`}</div>
      <table class="ledger-t"><thead><tr><th></th>${COLS.map((c, i) => `<th class="${legend === i ? "on" : ""}" data-legend="${i}">${c[0]}</th>`).join("")}</tr></thead>
      <tbody>${ks.map(k => `<tr class="${k > today ? "future" : ""} ${k === today ? "now" : ""} ${parseKey(k).getDay() === 6 ? "wk" : ""}" ${k <= today ? `data-open="${k}"` : ""}><th>${+k.slice(8)}</th>${(k > today ? COLS.map(() => "") : cells(k)).map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>
      <h3 class="ledger-sub">Month in numbers</h3>
      ${numbersHTML(month)}
      <div class="ledger-hint">Averages count only the days you recorded · ✓ done, without a number</div>
      <div class="ledger-foot"><span data-paper="1" role="button">Paper view</span></div>
      <div class="ledger-foot low"><span data-copy="1" role="button">Save a copy</span><span data-restore="1" role="button">Restore</span><input type="file" id="ledger-file" accept=".json,application/json" hidden><i id="ledger-msg"></i></div>`;
  }
  // ---------- التقرير الشهري ----------
  const dm = d => !d ? "" : parseKey(d).toLocaleDateString("en-US", { month:"short", day:"numeric" });
  const byDate = (a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0;
  const inMonth = (kind, ym) => L[kind].filter(x => x.d.startsWith(ym)).sort(byDate);
  // ما هو مسجّل في TROVES بتاريخ داخل الشهر (قراءة فقط)
  function foundHealth(ym){
    const a = [], kinds = { labs:"Tests & labs", appt:"Appointment", eyes:"Appointment" };
    (plannerData.boards || []).filter(b => b.id === "health").forEach(b => (b.cards || []).forEach(c => (c.entries || []).forEach(e => {
      if (String(e.date || "").startsWith(ym)) a.push({ d:e.date, c:c.id === "hteeth" ? "Dental" : kinds[c.kind] || "Health update", t:c.name + (e.title ? " · " + e.title : "") });
    })));
    return a.filter(x => isDay(x.d)).sort(byDate);
  }
  function foundMiles(ym){
    const [y, m] = ym.split("-").map(Number), md = plannerData.year?.[y]?.months?.[m], a = [];
    (md?.wins || []).forEach(w => { if (w?.t) a.push({ d:isDay(w.d) ? w.d : "", c:md.title || "Immersion", t:String(w.t) }); });
    (plannerData.home?.projects || []).forEach(p => { if (p.status === "done" && String(p.finished || "").startsWith(ym) && isDay(p.finished)) a.push({ d:p.finished, c:"Home", t:String(p.name || p.title || "Home project") }); });
    (plannerData.blt || []).forEach(x => { if (isDay(x.done) && x.done.startsWith(ym) && x.text) a.push({ d:x.done, c:"Before it’s late", t:String(x.text) }); });
    return a.sort(byDate);
  }
  const mv = (ym, id) => L.months[ym]?.[id] ?? null;
  function setMonth(ym, id, v){
    const m = L.months[ym] ??= {};
    if (v === null || v === "") delete m[id]; else m[id] = v;
    if (!Object.keys(m).length) delete L.months[ym];
    save();
  }
  const sect = (key, name, body, note = "") => `<section class="ledger-g ${L.shut[key] ? "shut" : ""}"><h3 data-shut="${key}" role="button">${name}<em>${note}</em></h3><div>${body}</div></section>`;
  const numbersHTML = ym => `<dl class="ledger-n">${numbers(ym).map(([n, r]) => `<div><dt>${n}</dt><dd>${r ? `${esc(r[0])}<small>${esc(r[1])}</small>` : "—"}</dd></div>`).join("")}</dl>`;
  const itemHTML = (kind, x) => `<div class="ledger-item"><span>${dm(x.d)}</span><p dir="auto">${esc(x.t)}${x.w !== undefined ? `<b>${x.w.toLocaleString("en-US")} words in total</b>` : ""}${kind === "prog" ? "" : `<i>${esc(x.c)}</i>`}</p>${x.id ? `<em data-edit="${kind}:${x.id}" role="button">Edit</em>` : `<em class="src">✦</em>`}</div>`;
  let form = null; // { kind, id, d, c, t, w } — نموذج الإضافة أو التعديل المفتوح
  function formHTML(){
    const f = form, novel = f.kind === "prog" && f.c === "Novel";
    return `<div class="ledger-form">${f.kind === "prog" ? "" : `<div class="ledger-chips">${LISTS[f.kind].map(c => `<b class="${f.c === c ? "on" : ""}" data-fc="${c}" role="button">${c}</b>`).join("")}</div>`}
      <input class="ledger-note" data-ff="t" dir="auto" maxlength="200" placeholder="${novel ? "What moved forward? (optional)" : "In a few words…"}" value="${esc(f.t)}" aria-label="Text">
      ${novel ? `<div class="ledger-row"><span class="ledger-lb">Total words so far</span><span class="ledger-in"><input data-ff="w" inputmode="numeric" value="${f.w ?? ""}" placeholder="–" aria-label="Total words"><em>words</em></span></div>` : ""}
      <div class="ledger-row"><span class="ledger-lb">Date</span><input class="ledger-date" type="date" data-ff="d" value="${f.d}" max="9999-12-31" aria-label="Date"></div>
      <div class="ledger-acts">${f.id ? `<span data-fdel="1" role="button">Remove</span>` : ""}<span data-fx="1" role="button">Cancel</span><span class="main" data-fok="1" role="button">Save</span></div></div>`;
  }
  const listHTML = (kind, items, c) => {
    const here = form && form.kind === kind && (!c || form.c === c);
    return items.map(x => here && form.id && form.id === x.id ? formHTML() : itemHTML(kind, x)).join("") + (here && !form.id ? formHTML() : `<div class="ledger-add" data-add="${kind}:${c || ""}" role="button">+ Add</div>`) + (here && form.id && !items.some(x => x.id === form.id) ? formHTML() : "");
  };
  const lineHTML = (id, label) => `<label class="ledger-line"><span>${label}</span><input class="ledger-note" dir="auto" data-mt="${id}" maxlength="140" value="${esc(mv(month, id))}" placeholder="…"></label>`;
  const monthNav = () => `<div class="ledger-nav"><b data-month="-1" role="button" aria-label="Previous month">‹</b><span>${monthName(month)}</span><b data-month="1" role="button" aria-label="Next month" class="${month >= todayDateKey().slice(0, 7) ? "off" : ""}">›</b></div>`;
  function reportHTML(){
    return `${monthNav()}<div class="ledger-hint">✦ already in TROVES — everything else is yours to add</div>
      ${sect("r-num", "Month in numbers", numbersHTML(month) + `<div class="ledger-hint">Averages count only the days you recorded</div>`)}
      ${sect("r-health", "Health &amp; wellness", listHTML("health", [...foundHealth(month), ...inMonth("health", month)].sort(byDate)))}
      ${sect("r-miles", "Milestones", listHTML("miles", [...foundMiles(month), ...inMonth("miles", month)].sort(byDate)))}
      ${sect("r-pos", "Positive progress", [0, 1, 2].map(i => lineHTML("pos" + i, i + 1)).join(""))}
      ${sect("r-neg", "Challenges &amp; setbacks", [0, 1, 2].map(i => lineHTML("neg" + i, i + 1)).join(""))}
      ${sect("r-eval", "Monthly evaluation", EVALS.map((n, i) => `<div class="ledger-row"><span class="ledger-lb">${n}</span><span class="ledger-scale">${[1, 2, 3, 4, 5].map(v => `<b class="${mv(month, "ev" + i) === v ? "on" : ""}" data-ev="ev${i}:${v}" role="button">${v}</b>`).join("")}</span></div>`).join(""))}
      ${sect("r-next", "Next month", NEXT.map(([id, n]) => lineHTML(id, n)).join(""))}
      <div class="ledger-foot"><span data-paper="1" role="button">Paper view</span></div>`;
  }

  // ---------- التقدم التراكمي ----------
  // مجموع الكلمات في نهاية شهر = آخر رقم كتبتِه حتى نهايته
  const novelAt = ym => L.prog.filter(x => x.c === "Novel" && x.w !== undefined && x.d.slice(0, 7) <= ym).sort(byDate).at(-1)?.w ?? null;
  function novelMonths(){
    const ms = [...new Set(L.prog.filter(x => x.c === "Novel" && x.w !== undefined).map(x => x.d.slice(0, 7)))].sort();
    return ms.map((m, i) => ({ m, w:novelAt(m), diff:i ? novelAt(m) - novelAt(ms[i - 1]) : null }));
  }
  const signed = n => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n).toLocaleString("en-US");
  function progressHTML(){
    const nov = novelMonths();
    return `<div class="ledger-hint wide">What you have built across the months, kept apart from the daily numbers</div>
      ${LISTS.prog.map(c => {
        const items = L.prog.filter(x => x.c === c).sort(byDate).reverse();
        let body = "", last = "";
        if (c === "Novel" && nov.length) body += `<table class="ledger-nov"><tr><th>Month</th><th>Total words</th><th>Change</th></tr>${[...nov].reverse().map(r => `<tr><td>${monthName(r.m)}</td><td>${r.w.toLocaleString("en-US")}</td><td>${r.diff === null ? "—" : signed(r.diff)}</td></tr>`).join("")}</table>`;
        const years = new Set(items.map(x => x.d.slice(0, 4)));
        body += form && form.kind === "prog" && form.c === c && !form.id ? formHTML() : `<div class="ledger-add" data-add="prog:${c}" role="button">+ Add</div>`;
        body += items.map(x => { const m = x.d.slice(0, 7), h = m !== last ? `<h4 data-gomonth="${m}" role="button">${monthName(m)}</h4>` : ""; last = m; return h + (form?.id === x.id ? formHTML() : itemHTML("prog", x)); }).join("");
        return sect("p-" + c.toLowerCase(), c, body, c === "Novel" && nov.length ? nov.at(-1).w.toLocaleString("en-US") + " words" : items.length ? items.length + (items.length > 1 ? " entries" : " entry") : "");
      }).join("")}`;
  }

  // ---------- PAPER VIEW: ورقة B5 عرضية (250 × 176 مم) ----------
  let paperBig = false, back = "month";
  function paperUnits(){
    const h = n => `<h5>${n}</h5>`, u = [], add = (name, lines) => lines.forEach((l, i) => u.push((i ? "" : h(name)) + l));
    const items = a => a.map(x => `<p dir="auto"><i>${dm(x.d)}</i> ${esc(x.t)} <small>${esc(x.c)}</small></p>`);
    const ns = numbers(month).filter(r => r[1]);
    if (ns.length) u.push(h("Month in numbers") + `<dl>${ns.map(([n, r]) => `<div><dt>${n}</dt><dd>${esc(r[0])} <small>${esc(r[1])}</small></dd></div>`).join("")}</dl>`);
    add("Health &amp; wellness", items([...foundHealth(month), ...inMonth("health", month)].sort(byDate)));
    add("Milestones", items([...foundMiles(month), ...inMonth("miles", month)].sort(byDate)));
    const txt = s => [0, 1, 2].map(i => mv(month, s + i)).filter(Boolean).map((t, i) => `<p dir="auto">${i + 1}. ${esc(t)}</p>`);
    add("Positive progress", txt("pos")); add("Challenges &amp; setbacks", txt("neg"));
    if (EVALS.some((_, i) => mv(month, "ev" + i))) u.push(h("Evaluation") + `<dl>${EVALS.map((n, i) => `<div><dt>${n}</dt><dd>${mv(month, "ev" + i) ?? "—"}</dd></div>`).join("")}</dl>`);
    add("Next month", NEXT.filter(([id]) => mv(month, id)).map(([id, n]) => `<p dir="auto"><i>${n}</i> ${esc(mv(month, id))}</p>`));
    const past = monthDays(month).filter(k => k <= todayDateKey()), life = GROUPS.at(-1).f.map(([id, n]) => [n, past.filter(k => L.days[k]?.[id]?.length || auto(k, id)?.list).length]).filter(r => r[1]);
    const notes = monthDays(month).filter(k => L.days[k]?.note).map(k => `<p dir="auto"><i>${+k.slice(8)}</i> ${esc(L.days[k].note)}</p>`);
    add("Health notes", notes); if (life.length) u.push(h("Life") + `<dl>${life.map(([n, d]) => `<div><dt>${n}</dt><dd>${d} <small>day${d > 1 ? "s" : ""}</small></dd></div>`).join("")}</dl>`);
    return u;
  }
  function paperHTML(){
    const today = todayDateKey();
    return `${monthNav()}<div class="ledger-hint">B5 landscape · tap the page to ${paperBig ? "fit it to the screen" : "enlarge it"}</div>
      <div class="ledger-desk ${paperBig ? "big" : ""}" data-zoom="1"><div class="ledger-sheets"><div class="ledger-sheet"><div class="ledger-ph"><b>THE LEDGER</b><span>${monthName(month)}</span></div><div class="ledger-pb"><table><thead><tr><th></th>${COLS.map(c => `<th>${c[0]}</th>`).join("")}</tr></thead><tbody>${monthDays(month).map(k => `<tr class="${parseKey(k).getDay() === 6 ? "wk" : ""}"><th>${+k.slice(8)}</th>${(k > today ? COLS.map(() => "") : cells(k)).map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table><div class="ledger-pc"></div></div></div></div></div>
      <div class="ledger-foot"><span data-print="1" role="button">Print</span><span data-view="${back}" role="button">Back</span></div>`;
  }
  // يوزّع التقرير على الورقة، وما زاد ينتقل إلى ورقة ثانية بدل أن يُقصّ
  function layPaper(o, tight){
    const wrap = o.querySelector(".ledger-sheets"); wrap.classList.toggle("tight", !!tight); let col = o.querySelector(".ledger-pc"), rest = [];
    const next = () => {
      if (rest.length) return rest.shift();
      const s = document.createElement("div"); s.className = "ledger-sheet";
      s.innerHTML = `<div class="ledger-ph"><b>THE LEDGER</b><span>${monthName(month)} — continued</span></div><div class="ledger-pb"><div class="ledger-pc"></div><div class="ledger-pc"></div></div>`;
      wrap.appendChild(s); rest = [...s.querySelectorAll(".ledger-pc")]; return rest.shift();
    };
    paperUnits().forEach(html => {
      const d = document.createElement("div"); d.innerHTML = html; col.appendChild(d);
      if (col.scrollHeight > col.clientHeight + 1 && col.children.length > 1) { d.remove(); col = next(); col.appendChild(d); }
    });
    if (!tight && wrap.children.length > 1) { // سطور أقرب أولًا، علّها تكفي ورقة واحدة
      [...wrap.children].slice(1).forEach(s => s.remove()); wrap.querySelector(".ledger-pc").innerHTML = "";
      return layPaper(o, true);
    }
    if (!wrap.querySelector(".ledger-pc > div")) wrap.querySelector(".ledger-pc").innerHTML = `<div><p>Your report will settle here as you fill it in.</p></div>`;
    const desk = o.querySelector(".ledger-desk"), k = paperBig ? 1 : Math.min(1, desk.clientWidth / 945);
    wrap.style.transform = `scale(${k})`; desk.style.height = wrap.offsetHeight * k + "px";
  }
  addEventListener("resize", () => { if (view === "paper") render(); });

  function render(){
    let o = document.getElementById("ledger");
    if (!view) { o?.remove(); document.documentElement.classList.remove("ledger-open", "ledger-paper"); return; }
    if (!o) { o = document.createElement("div"); o.id = "ledger"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "The Ledger"); document.body.appendChild(o); document.documentElement.classList.add("ledger-open"); }
    document.documentElement.classList.toggle("ledger-paper", view === "paper");
    const y = o.scrollTop;
    o.innerHTML = `<div class="ledger-page" dir="ltr"><div class="ledger-top"><span data-close="1" role="button">‹ INSIGHTS</span></div>
      <header><b>THE LEDGER</b><i>Daily Life Record</i></header>
      <div class="ledger-tabs"><span class="${view === "day" ? "on" : ""}" data-view="day" role="button">Day</span><span class="${view === "month" || (view === "paper" && back === "month") ? "on" : ""}" data-view="month" role="button">Month</span><span class="${view === "report" || (view === "paper" && back === "report") ? "on" : ""}" data-view="report" role="button">Report</span><span class="${view === "progress" ? "on" : ""}" data-view="progress" role="button">Progress</span></div>
      <div id="ledger-warn" class="ledger-warn" ${lastSaveOk ? "hidden" : ""}>This could not be saved on your phone. Save a copy from Month.</div>
      ${{ day:dayHTML, month:monthHTML, report:reportHTML, progress:progressHTML, paper:paperHTML }[view]()}</div>`;
    if (view === "paper") layPaper(o);
    o.scrollTop = y;
    bind(o);
  }
  const digits = s => String(s).replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[^\d]/g, "");
  const top = () => { document.getElementById("ledger").scrollTop = 0; };
  function bind(o){
    const on = (sel, f, ev = "click") => o.querySelectorAll(sel).forEach(x => x.addEventListener(ev, e => f(x, e)));
    const k = day, split = s => { const i = s.indexOf(":"); return [s.slice(0, i), s.slice(i + 1)]; };
    const heads = () => GROUPS.forEach(g => { const h = o.querySelector(`[data-head="${g.key}"]`); if (h) h.textContent = headNote(k, g); });
    on("[data-close]", () => { form = null; view = null; render(); });
    on("[data-view]", x => { if (view === "day" && x.dataset.view !== "day") month = day.slice(0, 7); view = x.dataset.view; form = null; render(); top(); });
    on("[data-day]", x => { if (x.classList.contains("off")) return; day = shiftKey(day, +x.dataset.day); render(); });
    on("[data-month]", x => { if (x.classList.contains("off")) return; month = shiftMonth(month, +x.dataset.month); form = null; render(); });
    on("[data-legend]", x => { legend = legend === +x.dataset.legend ? null : +x.dataset.legend; render(); });
    on("[data-open]", x => { day = x.dataset.open; view = "day"; render(); top(); });
    on("[data-shut]", x => { const g = x.dataset.shut; if (L.shut[g]) delete L.shut[g]; else L.shut[g] = 1; save(); render(); });
    on("[data-scale]", x => { const [id, n] = split(x.dataset.scale); set(k, id, L.days[k]?.[id] === +n ? null : +n); render(); });
    on("[data-flag]", x => { const [id, n] = split(x.dataset.flag); set(k, id, L.days[k]?.[id] === +n ? null : +n); render(); });
    on("[data-chip]", x => { const [id, c] = split(x.dataset.chip), a = L.days[k]?.[id] || []; set(k, id, a.includes(c) ? a.filter(v => v !== c) : [...a, c]); render(); });
    on("[data-step]", x => { const [id, n] = split(x.dataset.step), v = (val(k, id) ?? 0) + +n; set(k, id, v < 0 ? null : Math.min(v, NUM[id])); render(); });
    const typed = x => { const r = x.closest(".ledger-row"); r.querySelector(".ledger-src")?.remove(); r.querySelector(".auto")?.classList.remove("auto"); }; // صار رقمك أنت
    on("[data-num]", x => { typed(x); const id = x.dataset.num, t = digits(x.value); if (t !== x.value) x.value = t; set(k, id, t === "" ? null : Math.min(+t, NUM[id])); heads(); }, "input");
    on("[data-num]", x => { x.value = val(k, x.dataset.num) ?? ""; }, "blur"); // فارغ = يعود لما وُجد في TROVES
    on("[data-time]", x => { typed(x); const t = digits(x.value); if (t !== x.value) x.value = t; const g = p => o.querySelector(`[data-time="${p}"]`).value; set(k, "sleep", g("h") === "" && g("m") === "" ? null : Math.min(+g("h") * 60 + +g("m"), 1440)); }, "input");
    on("[data-note]", x => set(k, "note", x.value.trim() ? x.value.slice(0, 300) : null), "input");
    on("[data-mt]", x => setMonth(month, x.dataset.mt, x.value.trim() ? x.value.slice(0, 140) : null), "input");
    on("[data-ev]", x => { const [id, n] = split(x.dataset.ev); setMonth(month, id, mv(month, id) === +n ? null : +n); render(); });
    on("[data-gomonth]", x => { month = x.dataset.gomonth; form = null; view = "report"; render(); top(); });
    on("[data-paper]", () => { back = view === "report" ? "report" : "month"; form = null; view = "paper"; paperBig = false; render(); top(); });
    on("[data-zoom]", () => { paperBig = !paperBig; render(); });
    on("[data-print]", () => window.print());
    // الإضافة والتعديل
    const focus = () => o.querySelector('[data-ff="t"]')?.focus();
    on("[data-add]", x => { const [kind, c] = split(x.dataset.add), today = todayDateKey(); form = { kind, c:c || LISTS[kind][0], t:"", d:kind === "prog" || today.startsWith(month) ? today : monthDays(month).at(-1) }; render(); focus(); });
    on("[data-edit]", x => { const [kind, id] = split(x.dataset.edit), it = L[kind].find(y => y.id === id); if (it) { form = { kind, ...it }; render(); } });
    on("[data-fc]", x => { form.c = x.dataset.fc; o.querySelectorAll("[data-fc]").forEach(y => y.classList.toggle("on", y === x)); });
    on("[data-ff]", x => { const f = x.dataset.ff; if (f === "w") { x.value = digits(x.value); form.w = x.value === "" ? undefined : Math.min(+x.value, 5e6); } else form[f] = x.value; }, "input");
    on("[data-fx]", () => { form = null; render(); });
    on("[data-fok]", () => {
      const { kind, id } = form, [it] = cleanList([{ ...form, id:id || newId(), t:form.t.trim() }], kind);
      if (!it) { o.querySelector(isDay(form.d) ? '[data-ff="t"]' : '[data-ff="d"]').focus(); return; }
      const i = L[kind].findIndex(y => y.id === it.id); if (i < 0) L[kind].push(it); else L[kind][i] = it;
      form = null; save(); render();
    });
    on("[data-fdel]", x => { if (!x.classList.contains("sure")) { x.classList.add("sure"); x.textContent = "Tap again to remove"; return; } L[form.kind] = L[form.kind].filter(y => y.id !== form.id); form = null; save(); render(); });
    on("[data-copy]", copy);
    on("[data-restore]", () => { const f = o.querySelector("#ledger-file"); f.value = ""; f.click(); });
    on("#ledger-file", x => restore(x.files[0]), "change");
  }
  const say = t => { const m = document.getElementById("ledger-msg"); if (m) m.textContent = t; };
  async function copy(){
    const name = `troves-ledger-${todayDateKey()}.json`, file = new File([JSON.stringify({ ledger:1, ...L })], name, { type:"application/json" });
    if (navigator.canShare?.({ files:[file] })) { try { await navigator.share({ files:[file], title:name }); say("Saved ✓"); } catch (e) { if (e.name !== "AbortError") say("Not saved"); } return; }
    const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); say("Saved ✓");
  }
  // الاستعادة تُكمل الناقص فقط: ما هو مكتوب عندك الآن لا يُستبدل
  async function restore(f){
    if (!f) return;
    let r; try { r = JSON.parse(await f.text()); } catch (e) { say("This file can’t be read"); return; }
    if (!r || r.ledger !== 1 || typeof r.days !== "object") { say("Not a Ledger copy"); return; }
    let n = 0; const c = clean(r);
    Object.entries(c.days).forEach(([k, d]) => { const mine = L.days[k] || {}; if (Object.keys(d).some(id => mine[id] === undefined)) n++; L.days[k] = { ...d, ...mine }; });
    Object.entries(c.months).forEach(([k, m]) => { const mine = L.months[k] || {}; if (Object.keys(m).some(id => mine[id] === undefined)) n++; L.months[k] = { ...m, ...mine }; });
    for (const kind in LISTS) c[kind].forEach(x => { if (!L[kind].some(y => y.id === x.id)) { L[kind].push(x); n++; } });
    save(); render(); say(n ? `${n} record${n > 1 ? "s" : ""} restored ✓` : "Nothing new in it ✓");
  }

  // ملف تنسيق مستقل (لا وسم style داخل الصفحة: فاحص التحديث يقارن الأنماط الداخلية بالنسخة المنشورة)
  const css = document.createElement("link");
  css.rel = "stylesheet"; css.href = "ledger.css";
  document.head.appendChild(css);

  // بطاقة INSIGHTS — تُستدعى من renderInsights بعد البطاقات الحالية
  window.trovesLedger = {
    card(host){
      const k = todayDateKey(), n = cells(k).filter(c => c !== "").length, c = document.createElement("div");
      c.className = "in-card ledger-card";
      c.innerHTML = `<div class="in-h"><b>THE LEDGER</b><em>${n} of ${COLS.length} today</em></div><p>Daily Life Record — a page for each day, ready for your paper book.</p>`;
      c.addEventListener("click", () => { day = todayDateKey(); month = day.slice(0, 7); legend = null; view = "day"; render(); top(); });
      host.appendChild(c);
    }
  };
})();
