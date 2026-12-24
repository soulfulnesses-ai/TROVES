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
  const COLS = [["SL", "Sleep — hours"], ["PR", "Prayer — of 5"], ["QR", "Qur’an — pages"], ["WT", "Water — cups"], ["NT", "Nutrition — of 4"], ["EX", "Exercise — minutes"], ["HL", "Pain 0–5 · • a health event"], ["DR", "Driving — minutes"], ["WR", "Writing — words"], ["CD", "Coding — minutes"], ["RD", "Reading — pages"]];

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
    const out = { v:1, savedAt: +raw?.savedAt || 0, shut:{}, days:{} };
    GROUPS.forEach(g => { if (raw?.shut?.[g.key]) out.shut[g.key] = 1; });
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
  // القيمة النهائية: ما كتبتِه أولًا، ثم ما وُجد في TROVES
  const val = (k, id) => L.days[k]?.[id] ?? auto(k, id)?.v ?? null;
  const mark = (k, id) => val(k, id) === null ? auto(k, id)?.mark || "" : "";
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
    return `<div class="ledger-nav"><b data-month="-1" role="button" aria-label="Previous month">‹</b><span>${monthName(month)}</span><b data-month="1" role="button" aria-label="Next month" class="${month >= today.slice(0, 7) ? "off" : ""}">›</b></div>
      <div class="ledger-hint">${legend === null ? "Tap a symbol for its meaning · tap a day to edit it" : `<b>${COLS[legend][0]}</b> ${COLS[legend][1]}`}</div>
      <table class="ledger-t"><thead><tr><th></th>${COLS.map((c, i) => `<th class="${legend === i ? "on" : ""}" data-legend="${i}">${c[0]}</th>`).join("")}</tr></thead>
      <tbody>${ks.map(k => `<tr class="${k > today ? "future" : ""} ${k === today ? "now" : ""} ${parseKey(k).getDay() === 6 ? "wk" : ""}" ${k <= today ? `data-open="${k}"` : ""}><th>${+k.slice(8)}</th>${(k > today ? COLS.map(() => "") : cells(k)).map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>
      <h3 class="ledger-sub">Month in numbers</h3>
      <dl class="ledger-n">${numbers(month).map(([n, r]) => `<div><dt>${n}</dt><dd>${r ? `${esc(r[0])}<small>${esc(r[1])}</small>` : "—"}</dd></div>`).join("")}</dl>
      <div class="ledger-hint">Averages count only the days you recorded · ✓ done, without a number</div>
      <div class="ledger-foot"><span data-copy="1" role="button">Save a copy</span><span data-restore="1" role="button">Restore</span><input type="file" id="ledger-file" accept=".json,application/json" hidden><i id="ledger-msg"></i></div>`;
  }
  function render(){
    let o = document.getElementById("ledger");
    if (!view) { o?.remove(); document.documentElement.classList.remove("ledger-open"); return; }
    if (!o) { o = document.createElement("div"); o.id = "ledger"; o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "The Ledger"); document.body.appendChild(o); document.documentElement.classList.add("ledger-open"); }
    const y = o.scrollTop;
    o.innerHTML = `<div class="ledger-page" dir="ltr"><div class="ledger-top"><span data-close="1" role="button">‹ INSIGHTS</span></div>
      <header><b>THE LEDGER</b><i>Daily Life Record</i></header>
      <div class="ledger-tabs"><span class="${view === "day" ? "on" : ""}" data-view="day" role="button">Day</span><span class="${view === "month" ? "on" : ""}" data-view="month" role="button">Month</span></div>
      <div id="ledger-warn" class="ledger-warn" ${lastSaveOk ? "hidden" : ""}>This could not be saved on your phone. Save a copy from Month.</div>
      ${view === "day" ? dayHTML() : monthHTML()}</div>`;
    o.scrollTop = y;
    bind(o);
  }
  const digits = s => String(s).replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[^\d]/g, "");
  const top = () => { document.getElementById("ledger").scrollTop = 0; };
  function bind(o){
    const on = (sel, f, ev = "click") => o.querySelectorAll(sel).forEach(x => x.addEventListener(ev, e => f(x, e)));
    const k = day, split = s => { const i = s.indexOf(":"); return [s.slice(0, i), s.slice(i + 1)]; };
    const heads = () => GROUPS.forEach(g => { const h = o.querySelector(`[data-head="${g.key}"]`); if (h) h.textContent = headNote(k, g); });
    on("[data-close]", () => { view = null; render(); });
    on("[data-view]", x => { view = x.dataset.view; if (view === "month") month = day.slice(0, 7); render(); top(); });
    on("[data-day]", x => { if (x.classList.contains("off")) return; day = shiftKey(day, +x.dataset.day); render(); });
    on("[data-month]", x => { if (x.classList.contains("off")) return; month = shiftMonth(month, +x.dataset.month); render(); });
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
    save(); render(); say(n ? `${n} day${n > 1 ? "s" : ""} restored ✓` : "Nothing new in it ✓");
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
