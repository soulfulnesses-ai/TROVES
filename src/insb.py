# INSIGHTS والسجل صفحة واحدة (يُنفَّذ داخل build.py)
ls('let view = null, day = null, month = null, legend = null;','let view = null, day = null, month = null, legend = null, from = "";')
i=L.index('    let o = document.getElementById("ledger");');j=L.index('    if (view === "paper") layPaper(o);',i)
L=L[:i]+"""    const paper = view === "paper", home = window.nsLedger?.home(); let o = document.getElementById("ledger"); if (!view || !home) return; sync();
    if (!o) { o = document.createElement("div"); o.id = "ledger"; }
    const at = paper ? document.body : home; if (o.parentElement !== at) at.appendChild(o);
    o.className = paper ? "" : "in"; if (paper) { o.setAttribute("role", "dialog"); o.setAttribute("aria-label", "The Ledger"); } else { o.removeAttribute("role"); o.removeAttribute("aria-label"); }
    ["ledger-open", "ledger-paper"].forEach(c => document.documentElement.classList.toggle(c, paper));
    const y = paper ? o.scrollTop : window.scrollY, tab = (id, n) => { const on = view === id || paper && back === id; return `<span class="${on ? "on" : ""}" data-view="${id}" role="button" aria-pressed="${on}">${n}</span>`; };
    const h = { day:dayHTML, month:monthHTML, report:reportHTML, progress:progressHTML, rhythm: () => monthNav() + (window.nsLedger.rhythm?.(month) || ""), paper:paperHTML }[view](), cut = !paper && h.startsWith('<div class="ledger-nav">') ? h.indexOf("</div>") + 6 : 0;
    o.innerHTML = `<div class="ledger-page"${paper ? ' dir="ltr"' : ""}>${from && !paper ? `<div class="ledger-top"><span data-close="1" role="button">‹ Back</span></div>` : ""}
      ${paper ? "<header><b>THE LEDGER</b><i>Daily Life Record</i></header>" : ""}${paper ? "" : h.slice(0, cut) || `<div class="ledger-nav one"><span>Progress</span></div>`}<div class="ledger-tabs">${tab("month", "Month")}${tab("day", "Day")}${tab("report", "Report")}${tab("progress", "Progress")}${tab("rhythm", "Reflect")}</div>
      <div id="ledger-warn" class="ledger-warn" ${lastSaveOk ? "hidden" : ""}>This could not be saved on your phone. Save a copy from Month.</div>
      ${h.slice(cut)}</div>`;
    window.nsLedger.fill(view, o, conf); o.querySelectorAll('[role="button"]').forEach(x => { x.tabIndex = 0; });
"""+L[j:]
ls('    o.scrollTop = y;\n','    if (paper) o.scrollTop = y; else if (window.scrollY !== y) window.scrollTo(0, y);\n')
ls('const top = () => { document.getElementById("ledger").scrollTop = 0; };','const top = () => { document.getElementById("ledger").scrollTop = 0; window.scrollTo(0, 0); };')
ls('() => { form = null; view = null; render(); });','() => { const f = from; form = null; from = ""; view = "month"; window.nsLedger.go(f); });')
i=L.index('      <h3 class="ledger-sub">Month in numbers</h3>');j=L.index('      <div class="ledger-foot"><span data-paper',i);L=L[:i]+'      <div class="ledger-hint">✓ done, without a number</div>\n'+L[j:]
ls('    const today = todayDateKey(), ks = monthDays(month);\n    return `${monthNav()}','    const today = todayDateKey(), ks = monthDays(month), rows = ks.map(k => k > today ? COLS.map(() => "") : cells(k)), nil = COLS.map((_, i) => rows.every(r => r[i] === "")), nc = i => nil[i] ? "nil" : "";\n    return `${monthNav()}')
ls('<table class="ledger-t"><thead><tr><th></th>${COLS.map((c, i) => `<th class="${legend === i ? "on" : ""}"','<table class="ledger-t ${COLS.length > 11 ? "many" : ""}"><colgroup><col style="width:28px">${COLS.map((_, i) => nil[i] && !nil.every(Boolean) ? `<col style="width:17px">` : "<col>").join("")}</colgroup><thead><tr><th></th>${COLS.map((c, i) => `<th class="${legend === i ? "on" : nc(i)}"')
ls('<tbody>${ks.map(k => `<tr','<tbody>${ks.map((k, r) => `<tr')
L=L.replace('${(k > today ? COLS.map(() => "") : cells(k)).map(c => `<td>${esc(c)}</td>`).join("")}','${rows[r].map((c, i) => `<td class="${nc(i)}" dir="ltr" data-nt>${esc(c)}</td>`).join("")}',1) # الأولى فقط: جدول الشهر، والورقة كما هي
ls('<b>${COLS[legend][0]}</b> ${COLS[legend][1]}','<b>${COLS[legend][0]}</b> <span ${conf.nt[cids[legend]] ? "data-nt" : ""}>${COLS[legend][1]}</span>')
ls('<p dir="auto">${esc(x.t)}${x.w !== undefined','<p dir="auto"><span data-nt>${esc(x.t)}</span>${x.w !== undefined')
assert L.count('<div class="ledger-found">')==2;L=L.replace('<div class="ledger-found">','<div class="ledger-found" data-nt>')
ls('    open: k => { day = k;','    show: () => { if (!view) { view = "month"; day = todayDateKey(); month = day.slice(0, 7); } if (view !== "paper") render(); }, home: () => { view = "month"; day = todayDateKey(); month = day.slice(0, 7); from = ""; form = legend = null; }, leave: () => { from = ""; form = null; if (view === "paper") { view = back; render(); } },\n    open: k => { const f = window.nsLedger.from(); window.nsLedger.go(); from = f; form = null; day = k;')
ls('`${esc(r[0])}<small>${esc(r[1])}</small>` : "—"}</dd>','(/^days?$/.test(r[1]) ? esc(`${r[0]} ${r[1]}`) : `${esc(r[0])}<small>${esc(r[1])}</small>`) : "—"}</dd>')
# المرساة بدل الشمس
sub('<circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>','<circle cx="12" cy="4.6" r="1.9"/><path d="M12 6.500V21M8 9.800h8M3.900 14.200C4.600 18.800 7.900 21 12 21s7.400-2.200 8.100-6.800M2.500 15.900l1.400-1.700 1.900 1.200M21.500 15.900l-1.400-1.700-1.900 1.200"/>')

# ما تختاره في الضبط: conf من niConf، والأصل في base
ls('  const GROUPS = [','  let GROUPS = [');ls('  const COLS = [[','  let COLS = [[')
ls('  // ---------- التقرير الشهري والتقدم التراكمي ----------\n','  const CIDS = ["sleep", "prayer", "quran", "water", "nutrition", "exercise", "health", "drive", "write", "code", "read"], BASE = { groups:GROUPS, cols:COLS.map((c, i) => [CIDS[i], ...c]) };\n  let cids = CIDS, conf = { nt:{}, types:{}, src:{}, own:[], foods:FLAGS, moves:[], chips:CHIPS, prog:[], water:"cup" };\n  const sync = () => { const c = window.nsLedger?.conf(); if (!c) return; conf = c; GROUPS = c.groups; cids = c.cols.map(x => x[0]); COLS = c.cols.map(x => [x[1], x[2]]); if (legend >= COLS.length) legend = null; };\n  const mineId = /^x[a-z0-9]{2,20}$/, lim = id => NUM[id] ?? 100000;\n  const WU = { cup:"cups", l:"L", ml:"mL" }, wOut = c => conf.water === "ml" ? Math.round(c * 250) : conf.water === "l" ? Math.round(c * 25) / 100 : Math.round(c * 100) / 100, wIn = n => Math.round((conf.water === "ml" ? n / 250 : conf.water === "l" ? n * 4 : n) * 1e4) / 1e4, wMark = w => conf.water === "ml" ? { "1L+":"1000+", "½–1L":"500+", "<½L":"<500" }[w] || w : w;\n  const lbH = (id, t) => conf.nt[id] ? `<span data-nt dir="auto">${t}</span>` : t;\n  // ---------- التقرير الشهري والتقدم التراكمي ----------\n')
ls('    if (!x || typeof x.t !== "string" || !isDay(x.d) || !LISTS[kind].includes(x.c)) return [];','    if (!x || typeof x.t !== "string" || !isDay(x.d) || (kind === "prog" ? typeof x.c !== "string" || !x.c.trim() || x.c.length > 40 : !LISTS[kind].includes(x.c))) return [];')
ls('{ const a = CHIPS[id].filter(x => d[id].includes(x)); if (a.length) o[id] = a; }','{ const a = [...new Set(d[id].filter(x => typeof x === "string" && x.trim()).map(x => x.slice(0, 40)))].slice(0, 40); if (a.length) o[id] = a; }\n    for (const id of Object.keys(d)) if (mineId.test(id) && typeof d[id] === "number" && isFinite(d[id]) && d[id] >= 0 && d[id] <= 100000) o[id] = d[id];')
ls('return w ? { mark:w } : null; }','return w ? { mark:wMark(w) } : null; }')
ls('    }\n    return null;\n  }\n  // أيام Dormancy','    }\n    if (conf.src[id]) { const r = sub("VITAL-Nutrients"); return SUBLISTS["VITAL-Nutrients"].items.some(i => r[i.key]) ? { v:r[conf.src[id]] ? 1 : 0 } : null; }\n    return null;\n  }\n  // أيام Dormancy')
ls('const v = FLAGS.map(f => val(k, f));','const v = conf.foods.map(f => val(k, f));')
ls('const v = EX.map(f => val(k, f))','const v = [...EX, ...conf.moves].map(f => val(k, f))')
i=L.index('    return [s ? hm(s) : "", n("prayer")');j=L.index('\n',i)
L=L[:i]+"""    const one = id => { const v = val(k, id), h = plannerData.heart?.[k], t = conf.types[id]; if (id === "sleep") return s ? hm(s) : ""; if (id === "water") return v === null ? mark(k, id) : wOut(v); if (id === "nutrition") return nutrition(k) ?? ""; if (id === "exercise") return ex || exMark(k) || (ex ?? ""); if (id === "health") return `${val(k, "pain") ?? ""}${ev ? "•" : ""}`; if (id === "weight") return plannerData.weights?.[k] ?? ""; if (id === "heart") return h && (h.low || h.high) ? `${h.low || ""}–${h.high || ""}` : "";
      return t === "chips" ? L.days[k]?.[id]?.length || auto(k, id)?.list ? "✓" : "" : t === "flag" ? v === 1 ? "✓" : v === 0 ? "–" : "" : n(id); };
    return cids.map(one);"""+L[j:]
ls('    return [["Average sleep"','    const seen = id => conf.vis?.has(id) || cids.includes(id), exOn = cids.includes("exercise") || EX.some(seen), W = ks.map(k => plannerData.weights?.[k]).filter(x => x !== undefined && x !== null && x !== ""), H = ks.map(k => plannerData.heart?.[k]).filter(h => h && (h.low || h.high));\n    const on = ["sleep", "prayer", "quran", "water", "@n", "@e", "@e", "drive", "drive", "write", "code", "read", "pain"].map(id => id === "@n" ? conf.foods.length > 0 : id === "@e" ? exOn : seen(id));\n    return [["Average sleep"')
ls('["Average pain", avg(v("pain"))]];','["Average pain", avg(v("pain"))]].filter((_, i) => on[i]).concat(conf.own.map(([id, n, t, u]) => { const a = col(v(id)), y = a.filter(x => x > 0).length; return [lbH(id, n), t === "num" ? tot(id, u) : y ? [y, y > 1 ? "days" : "day"] : null]; }), W.length ? [["Weight", [W.at(-1), "kg"]]] : [], H.length ? [["Heart rate", [`${H.at(-1).low || ""}–${H.at(-1).high || ""}`, "bpm"]]] : []);')
ls('["Average water", avg(v("water"))]','["Average water", avg(v("water"), x => wOut(x) + (conf.water === "cup" ? "" : " " + WU[conf.water]))]')
L=L.replace('<span class="ledger-lb">${label}','<span class="ledger-lb">${lbH(id, label)}')
ls('CHIPS[id].map(c => `<b class="${L.days[k]?.[id]?.includes(c) ? "on" : ""}" data-chip="${id}:${c}" role="button">${c}</b>`)','[...new Set([...(conf.chips[id] || []), ...(L.days[k]?.[id] || [])])].map(c => `<b class="${L.days[k]?.[id]?.includes(c) ? "on" : ""}" data-chip="${id}:${esc(c)}" role="button" ${CHIPS[id].includes(c) ? "" : "data-nt"}>${esc(c)}</b>`)')
ls('const inp = `<input inputmode="numeric" data-num="${id}" value="${v ?? ""}"','const wt = id === "water"; if (wt) unit = WU[conf.water]; const inp = `<input inputmode="${wt || mineId.test(id) ? "decimal" : "numeric"}" data-num="${id}" value="${wt && v !== null ? wOut(v) : v ?? ""}"')
ls('nutrition(k) + " / 4"','nutrition(k) + " / " + conf.foods.length')
ls('role="button">${g.name}<em data-head','role="button">${lbH("g:" + g.key, g.name)}<em data-head')
ls('${LISTS.prog.map(c => {','${conf.prog.map((c, pi) => { if (c[0] === "@") return `<div data-slot="${c.slice(1)}"></div>`; const std = LISTS.prog.includes(c);')
ls('data-add="prog:${c}"','data-add="prog:${esc(c)}"')
ls('sect("p-" + c.toLowerCase(), c, body','sect(std ? "p-" + c.toLowerCase() : "p-own" + String.fromCharCode(97 + pi % 26), std ? c : `<span data-nt dir="auto">${esc(c)}</span>`, body')
ls('GROUPS.at(-1).f.map(','(GROUPS.find(g => g.key === "life")?.f || []).filter(f => f[2] === "chips").map(')
ls('    on("[data-num]", x => { typed(x); const id = x.dataset.num, t = digits(x.value);','    on("[data-num]", x => { typed(x); const id = x.dataset.num; if (id === "water" || mineId.test(id)) { let t = x.value.replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[٫,]/g, ".").replace(/[^\\d.]/g, ""); const p = t.indexOf("."); if (p >= 0) t = t.slice(0, p + 1) + t.slice(p + 1).replace(/\\./g, ""); if (t !== x.value) x.value = t; set(k, id, t === "" || t === "." ? null : Math.min(id === "water" ? wIn(+t) : +t, lim(id))); heads(); return; } const t = digits(x.value);')
ls('x.value = val(k, x.dataset.num) ?? ""; }, "blur")','const w = val(k, x.dataset.num); x.value = w === null ? "" : x.dataset.num === "water" ? wOut(w) : w; }, "blur")')
ls('    show: () => {','    base: { ...BASE, evals:EVALS, prog:LISTS.prog, chips:CHIPS },\n    show: () => {')
# صف نهاية الأسبوع كان يحمل اسم صنف WEEKLY نفسه فيأخذ لونه على الورق
import re as _re
assert L.count('"wk"')==2
L=L.replace('"wk"','"wkend"');L=_re.sub(r'\.wk\b|(?<=tr\.)wk\b','.wkend',L)

# طريقة التسجيل بيدها: لأي فئة نعم أو لا، أو رقم، أو وقت، أو من ٠ إلى ٥. القيم الجديدة في خانة منفصلة (sid)، والقديمة لا تُمس
ls('foods:FLAGS, moves:[]','re:{}, foods:FLAGS, moves:[]')
ls('  const val = (k, id) => id === "prayer" && resting(k) ? null : L.days[k]?.[id] ?? auto(k, id)?.v ?? null;\n  const mark = (k, id) => id === "prayer" && resting(k) ? HEART : val(k, id) === null ? auto(k, id)?.mark || "" : "";',
"""  const sid = id => conf.re[id]?.sid || id, mineV = (k, id) => L.days[k]?.[sid(id)];
  const val0 = (k, id) => L.days[k]?.[id] ?? auto(k, id)?.v ?? null, some0 = (k, id) => { const o = val0(k, id), a = o === null ? auto(k, id) : null; return typeof o === "number" ? o > 0 : !!(o?.length || a?.mark || a?.list?.length); };
  const val = (k, id) => { if (id === "prayer" && resting(k)) return null; const r = conf.re[id]; if (!r?.sid) return val0(k, id); const x = mineV(k, id); if (x !== undefined) return x; const o = val0(k, id); return r.t === "flag" ? some0(k, id) ? 1 : typeof o === "number" ? 0 : null : r.t === "num" && r.b === "scale" ? o : null; };
  const mark = (k, id) => id === "prayer" && resting(k) ? HEART : val(k, id) !== null ? "" : conf.re[id]?.sid ? some0(k, id) ? "✓" : "" : auto(k, id)?.mark || "";""")
ls('[...EX, ...conf.moves].map(f => val(k, f))','[...EX.filter(f => !conf.re[f]?.sid), ...conf.moves].map(f => val(k, f))')
ls('EX.some(f => mark(k, f)) ? "✓" : ""','EX.some(f => mark(k, f) || conf.re[f]?.sid && val(k, f) > 0) ? "✓" : ""')
ls('if (id === "sleep") return s ? hm(s) : ""; if (id === "water")','if (id === "sleep" && !conf.re.sleep) return s ? hm(s) : ""; if (t === "flag" && id === "nutrition") return nutrition(k) > 0 ? "✓" : nutrition(k) === 0 ? "–" : ""; if (t === "flag" && id === "exercise") return ex || exMark(k) ? "✓" : ex === 0 ? "–" : ""; if (id === "water" && !conf.re.water)')
ls('`${val(k, "pain") ?? ""}${ev ? "•" : ""}`; if (id === "weight")','`${conf.types.pain === "flag" ? val(k, "pain") ? "✓" : "" : val(k, "pain") ?? ""}${ev ? "•" : ""}`; if (id === "weight")')
ls('t === "flag" ? v === 1 ? "✓" : v === 0 ? "–" : "" : n(id); };','t === "flag" ? v === 1 ? "✓" : v === 0 ? "–" : mark(k, id) === HEART ? HEART : "" : t === "time" && v !== null ? hm(v) : n(id); };')
ls('    const d = L.days[k] ??= {};\n','    const d = L.days[k] ??= {}; id = sid(id);\n')
ls('    return [["Average sleep"','''    const stat = (id, n, t, u) => { const a = col(v(id)), y = a.filter(x => x > 0).length, s = sum(a); return [n, t === "flag" ? y ? [y, y > 1 ? "days" : "day"] : null : t === "scale" ? avg(v(id)) : t === "time" ? a.length ? [`${Math.floor(s / 60)}h ${String(s % 60).padStart(2, "0")}m`, `${a.length} day${a.length > 1 ? "s" : ""}`] : null : tot(id, u)]; }, IDS = ["sleep", "prayer", "quran", "water", "", "", "", "drive", "", "write", "code", "read", "pain"], nameOf = id => { for (const g of GROUPS) for (const f of g.f) if (f[0] === id) return f; return [id, conf.re[id].n, "", conf.re[id].u]; };
    return [["Average sleep"''')
ls('["Average pain", avg(v("pain"))]].filter((_, i) => on[i])','["Average pain", avg(v("pain"))]].map((r, i) => i === 8 && conf.re.drive ? null : conf.re[IDS[i]] ? stat(IDS[i], lbH(IDS[i], nameOf(IDS[i])[1]), conf.re[IDS[i]].t, nameOf(IDS[i])[3]) : r).filter((r, i) => r && on[i])')
i=L.index('conf.own.map(([id, n, t, u]) => {');j=L.index('return [lbH(id, n), t === "num" ? tot(id, u) : y ? [y, y > 1 ? "days" : "day"] : null]; })',i)
L=L[:i]+'conf.own.map(([id, n, t, u]) => stat(id, lbH(id, n), t, u))'+L[j+len('return [lbH(id, n), t === "num" ? tot(id, u) : y ? [y, y > 1 ? "days" : "day"] : null]; })'):]
ls('L.days[k]?.[id] === undefined && !!auto(k, id)','mineV(k, id) === undefined && !!auto(k, id)')
ls('<input inputmode="numeric" data-time="h" value','<input inputmode="numeric" data-time="h" data-tid="${id}" value')
ls('<input inputmode="numeric" data-time="m" value','<input inputmode="numeric" data-time="m" data-tid="${id}" value')
ls('const wt = id === "water"; if (wt)','const wt = id === "water" && !conf.re.water; if (wt)')
ls('inputmode="${wt || mineId.test(id) ?','inputmode="${wt || mineId.test(sid(id)) ?')
L=L.replace('L.days[k]?.[id] === +n ? null : +n','mineV(k, id) === +n ? null : +n');assert L.count('mineV(k, id) === +n ? null : +n')==2
ls('if (id === "water" || mineId.test(id)) {','if (id === "water" || mineId.test(sid(id))) {')
ls('Math.min(id === "water" ? wIn(+t) : +t, lim(id))','Math.min(id === "water" && !conf.re.water ? wIn(+t) : +t, lim(sid(id)))')
ls('x.dataset.num === "water" ? wOut(w) : w;','x.dataset.num === "water" && !conf.re.water ? wOut(w) : w;')
ls('const g = p => o.querySelector(`[data-time="${p}"]`).value; set(k, "sleep",','const g = p => x.closest(".ledger-row").querySelector(`[data-time="${p}"]`).value; set(k, x.dataset.tid,')
ls('${COLS[legend][1]}</span>`}','${COLS[legend][1]}</span>${["weight", "heart"].includes(cids[legend]) ? "" : ` · <u data-ni="col" data-n="${cids[legend]}" role="button">Change</u>`}`}')

# مزامنة: ما يُكتب في السجل يصل إلى TODAY (window.pxLed في plus.js)، وقراءة ما كتبته هي وحدها
ls('const d = L.days[k] ??= {}; id = sid(id);','const d = L.days[k] ??= {}, id0 = id; id = sid(id);')
ls('    if (!Object.keys(d).length) delete L.days[k];\n    save();\n','    if (!Object.keys(d).length) delete L.days[k];\n    save(); window.pxLed?.(k, id0, v);\n')
ls('  window.trovesLedger = {','  window.trovesLedger = {\n    own: (k, id) => mineV(k, id) ?? L.days[k]?.[id], drop(k, id){ const d = L.days[k]; if (!d) return; const x = sid(id); delete d[x in d ? x : id]; if (!Object.keys(d).length) delete L.days[k]; save(); },')

# LIFE IN MOTION: الدفتر يقرأ منه وقت العرض، ولا يُكتب فيه شيء
ls('  function auto(k, id){','  const auto = (k, id) => { const a = auto0(k, id); return window.lmMix ? window.lmMix(k, id, a) : a; };\n  function auto0(k, id){')
ls('!["walk", "resist", "cycle"].some(x => auto(k, x))','!["walk", "resist", "cycle"].some(x => auto0(k, x))')
ls('if (x !== undefined) return x; const o = val0(k, id);','if (x !== undefined) return x; const lt = r.t === "time" ? window.lmTime?.(k, id) : null; if (lt) return lt; const o = val0(k, id);')
ls('(window.pxLedger?.(k, id))}</span>`;','(window.lmMix?.(k, id, null) || window.pxLedger?.(k, id))}</span>`;')
ls('  window.trovesLedger = {','  window.trovesLedger = {\n    read: (k, id) => ({ v:val(k, id), m:mark(k, id), l:!!(L.days[k]?.[id]?.length || auto(k, id)?.list?.length) }), at: () => ({ day, month }),')
