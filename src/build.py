# يبني index.html (وnext.html وstudio.html) من base/ وملفات الإضافات. يحسب بصمات CSP بنفسه: لا يُشغَّل tools-csp.py بعده
# مرة واحدة: npm install (داخل src) · ثم: python3 src/build.py
import re,base64,subprocess
import os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
ES='node_modules/.bin/esbuild'
T='base/'
# ١: تصغير الإضافات
for a,x in [('plus.js','plus.slim.js'),('plus.css','plus.slim.css')]: subprocess.run([ES,a,*(['--minify-identifiers'] if a.endswith('.js') else []),'--minify-whitespace','--charset=utf8','--outfile='+x,'--log-level=warning'],check=True)
s=open(T+'index.html').read()
def sub(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:90]);s=s.replace(a,b)
L=open(T+'ledger.js').read();V=open(T+'voyage.js').read()

i=L.index('  const css = document.createElement("link");');j=L.index('document.head.appendChild(css);')+len('document.head.appendChild(css);');L=L[:i]+L[j:]
def ls(a,b):
    global L
    assert L.count(a)==1,(L.count(a),a[:80]);L=L.replace(a,b)
ls('    switch (id) {\n      case "sleep"','    const px = window.pxLedger?.(k, id); if (px) return px; // الكنوز والأحبّة\n    switch (id) {\n      case "sleep"')
ls('(mk) : ""}</i>` : ""}</span>`;','(mk) : ""}</i>` : (p => p?.v && p.v !== v ? `<i class="ledger-src" title="From TROVES">✦ ${p.v}</i>` : "")(window.pxLedger?.(k, id))}</span>`;')
ls('    return a.sort(byDate);\n  }\n  const mv','    (window.pxMiles?.(ym) || []).forEach(x => a.push(x));\n    return a.sort(byDate);\n  }\n  const mv')
ls('    const c = clean(r);' if L.count('    const c = clean(r);')==1 else 'let n = 0; const c = clean(r);','const n = take(r); say(n ? `${n} record${n > 1 ? "s" : ""} restored ✓` : "Nothing new in it ✓");\n  }\n  function take(r){\n    let n = 0; const c = clean(r);')
ls('save(); render(); say(n ? `${n} record${n > 1 ? "s" : ""} restored ✓` : "Nothing new in it ✓");','save(); render(); return n;')
ls('  window.trovesLedger = {','''  window.trovesLedger = {
    pack: () => JSON.parse(JSON.stringify({ ledger:1, ...L })), size: () => Object.keys(L.days).length + Object.keys(L.months).length + Object.keys(LISTS).reduce((s, x) => s + L[x].length, 0),
    take: r => r && r.ledger === 1 && r.days && typeof r.days === "object" ? take(r) : null,
    typed: id => Object.entries(L.days).filter(([, d]) => d[id] > 0).map(([k, d]) => [k, d[id]]),
    open: k => { day = k; month = k.slice(0, 7); legend = null; view = "day"; render(); top(); },''')
sub("const text = JSON.stringify(plannerData);","const text = JSON.stringify(pxPack());");sub("JSON.stringify(plannerData, null, 2)","JSON.stringify(pxPack(), null, 2)")
sub("ومعها ${pics} من الصور.","ومعها ${pics} من الصور، وسجل INSIGHTS كاملًا (${window.trovesLedger.size()} تسجيلًا)${wlSay()}.")
sub('plannerData.settings.velvetVioletOn ? "VELVET VIOLET" : "𐙚"','"𐙚"') # أيقونة Velvet بحجم واحد
# إشارة Velvet: القمر في كل مكان
sub('<span class="arrow">🪩</span>','<span class="arrow">🌑</span>')
sub('id="velvetIcon">🪩</div>','id="velvetIcon">🌑</div>')
sub('state.velvetOn ? "🌑" : "🪩"','"🌑"')
sub('title="اكتمل">🪩</span>','title="اكتمل">🌑</span>')
sub('data-act="velvet"><span class="ic">🪩</span>','data-act="velvet"><span class="ic vm-m">🌑</span>')
# Velvet mode في الضبط يحمل وظيفة الفيونكة كلها: صفحة اليوم المخملية وتشغيلها التلقائي، مع لونه. الفيونكة أزيلت من الصف
sub('const vvActive = () => !!plannerData.settings.velvetVioletOn && !isDormant();','const vmOn = () => state.velvetOn || !!plannerData.settings.velvetVioletOn && !isDormant() && !(weeklyFocusOn() && new Date().getDate() > 28); // آخر الشهر للمنارة، وصفحة Velvet حين تُشغَّل باليد\nconst vvActive = () => vmOn() && !isDormant();')
sub('  else if (dow === 0) plannerData.settings.velvetVioletOn = false;','  // التلقائي يبقى في أيامه فقط (٢٩ إلى آخر الشهر، والجمعة والسبت)، واليدوي يبقى حتى الأحد ولو لم يُفتح التطبيق يومها\n  else if (gap > dow) { plannerData.settings.velvetVioletOn = false; state.velvetOn = false; plannerData.settings.velvetMode = false; }\n  else if (!state.velvetOn && !(dow === 6 && !weeklyFocusOn())) plannerData.settings.velvetVioletOn = false;')
sub('  plannerData.settings.velvetVioletLastCheckedDate = todayKey;','  const gap = Math.round((parseKey(todayKey) - parseKey(plannerData.settings.velvetVioletLastCheckedDate || shiftKey(todayKey, -7))) / 864e5);\n  plannerData.settings.velvetVioletLastCheckedDate = todayKey;')
sub('return state.velvetOn || state.phase.key === "DORMANCY";','return state.phase.key === "DORMANCY";')
sub('${sw(!!state.velvetOn)}','${sw(vmOn())}')
sub("""() => { state.velvetOn = !state.velvetOn; state.veilOpen = false; updateUI(); renderSettings(); }""","""() => { const v = !vmOn(); state.velvetOn = v; plannerData.settings.velvetVioletOn = v; state.veilOpen = false; updateUI(); renderSettings(); }""")
sub('<div class="velvet-violet-badge" id="velvetVioletBadge">','<div class="velvet-violet-badge" id="velvetVioletBadge" hidden>')
sub('id.startsWith("todo:FLUFFY-Velvet:") ||','id.startsWith("todo:FLUFFY-Velvet:") || id.startsWith("todo:VITAL-Purgation:") ||') # عناصر Purgation الجاهزة
# النسخة الفورية لا تزاحم دفتر WEALTH على مساحة الجهاز: إن كبر السجل جدًا بقي في القاعدة الأساسية وحدها، بعد التأكد من حفظه فيها
sub('localStorage.setItem(BACKUP_KEY, JSON.stringify(blindStart ? { ...rest, _blind: 1 } : rest));\n      kept = true;','const J = JSON.stringify(blindStart ? { ...rest, _blind: 1 } : rest); if (J.length > 19e5) throw new Error("large"); localStorage.setItem(BACKUP_KEY, J);\n      kept = true;')
sub('if (await StorageAdapter.set(STORAGE_KEY, plannerData)) kept = true; }','if (await StorageAdapter.set(STORAGE_KEY, plannerData)) { if (!kept && StorageAdapter.db) localStorage.removeItem(BACKUP_KEY); kept = true; } }')
# طلب بقاء البيانات: يُخبر الجهاز ألا يمسحها عند ضيق المساحة
sub('  applyAppIcon();\n  if (document.fonts','  try { navigator.storage?.persist?.()?.catch?.(() => {}); } catch (e) {}\n  applyAppIcon();\n  if (document.fonts')
sub('  blindStart = false;\n  // نسخة أمان','  await fbTake(pxB, before.fable);\n  blindStart = false;\n  // نسخة أمان') # نص الرواية مع النسخة نفسها
sub("  data = cleanImport(data);","  data = cleanImport(data); const pxL = data._ledger, pxW = data._wealth, pxB = data._fable; delete data._ledger; delete data._wealth; delete data._fable;")
sub('  setImportStatus("تم الاستيراد ✓");','  const pxS = window.trovesLedger.take(pxL) === null ? "تم الاستيراد ✓ هذه النسخة لا تحوي سجل INSIGHTS، وسجلك الحالي باقٍ كما هو" : "تم الاستيراد ✓ ومعه سجل INSIGHTS";\n  setImportStatus(pxS); render();\n  setImportStatus(pxS + await wlTake(pxW));')
sub("سيُستبدل كل ما في الصفحة الآن بمحتوى النسخة الاحتياطية. متابعة؟","سيُستبدل كل ما في الصفحة الآن بمحتوى النسخة الاحتياطية. أما سجل INSIGHTS فيُكمَّل الناقص منه ولا يُمسح. ويُستبدل دفتر WEALTH إن كان في الملف. متابعة؟")
for t in ('voyage-ship','voyage-chart','voyage-arrival'): sub('<'+t+' lang="en"','<'+t+' lang="${window.plLang?.() || "en"}"')
# الضبط: لا يُعاد الرسم أثناء الكتابة في خانة أخرى، واسم الصندوق يصل إلى يومه إن لم يُسمَّ اليوم وحده
sub("function czSaved(){ applyCustom(); applyEmojis(); scheduleSave(); updateTasksUI(); renderSettings(); }","function czSaved(){ applyCustom(); applyEmojis(); scheduleSave(); updateTasksUI(); if (window.event?.type === \"change\") setTimeout(czCalm); else renderSettings(); }\nfunction czCalm(){ const a = document.activeElement; if (a?.closest?.(\"#settingsBody\") && a.matches(\"input, textarea\")) a.addEventListener(\"blur\", () => setTimeout(czCalm), { once: true }); else if (app.tab === \"settings\") renderSettings(); }")
sub("f.name = o.name || DAY_BASE[i].name;","f.name = o.name || f.box && DAY_BASE[i].name === BOX_BASE.find((_, j) => BOXES[j].key === f.box)?.name && c.boxes?.[f.box]?.name || DAY_BASE[i].name;")
import re as _r
s,_n=_r.subn(r'\n *<div class="set-row" data-act="icon">.*?</div>(?=\n)','',s);assert _n==1,_n
# أيام VELVET آخر الشهر، وأيام Dormancy خارج كل تقييم
sub('const focusFor = k => WEEK_FOCUS','const focusFor = k => window.plVelDay?.(k) || WEEK_FOCUS')
sub('DEFAULT_CYCLE_DURATIONS = { DORMANCY: 7, REVIVAL: 7, FLOURISH: 4, EMBRACE: 10 }','DEFAULT_CYCLE_DURATIONS = { DORMANCY: 7, REVIVAL: 14, FLOURISH: 3, EMBRACE: 10 }')
sub('name:"Luminary",     line:"Mind · healing · creativity · deep work"','name:"Slow Living",  line:"Stillness · writing · colouring · healing"')
sub('name:"Wander Day",   line:"Going out · cafés · exploring · little adventures"','name:"Wonder",       line:"Freedom · going out · cafés · new things"')
sub('name:"Velvet Day",','name:"Velvet",')
sub('const isRestDayKey = k => WEEK_FOCUS','const isRestDayKey = k => !!window.plVelDay?.(k) || WEEK_FOCUS')
sub('else if (weeklyFocusOn() && isRestDayKey(k)) d.setDate','else if (weeklyFocusOn() && isRestDayKey(k) || phaseKeyFor(k) === "DORMANCY") d.setDate')
exec(open('insb.py').read())
ls('<tbody>${ks.map((k, r) => `<tr class="','<tbody>${ks.map((k, r) => `<tr class="${k <= today && window.plDorm?.(k) ? "dorm " : ""}')
assert '</script' not in (L+V)

s=re.sub(r'<link rel="preconnect"[^>]*>\s*','',s);s=re.sub(r'<link href="https://fonts.googleapis[^>]*>','',s)
sub('<script src="voyage.js"></script>','<script>'+V+'</script>');sub('<script src="ledger.js"></script>','<script>'+L+'</script>')


sub('if (!c || app.tab !== "troves") return;','if (!c || !pxTrovesOn()) return;');sub('#view-troves .view-title','#trovesBoard .none')
sub('const cbEntryEmpty = e => ','const cbEntryEmpty = e => !e.path && ')

cover='''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 600"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#16294a"/><stop offset=".62" stop-color="#6d5c86"/><stop offset="1" stop-color="#e3a9bd"/></linearGradient><linearGradient id="w" x2="0" y2="1"><stop stop-color="#7d6a92"/><stop offset=".5" stop-color="#2c4168"/><stop offset="1" stop-color="#11223d"/></linearGradient><radialGradient id="g"><stop stop-color="#fdeef0" stop-opacity=".55"/><stop offset="1" stop-color="#fdeef0" stop-opacity="0"/></radialGradient></defs><rect width="1200" height="380" fill="url(#s)"/><g fill="#fff">STARS</g><circle cx="820" cy="190" r="190" fill="url(#g)"/><circle cx="820" cy="190" r="50" fill="#fff3ee"/><path d="M0 380q150-60 290-46t230 46z" fill="#5a4f7a" opacity=".6"/><rect y="378" width="1200" height="222" fill="url(#w)"/><g fill="#fbe3e6">GLOW</g><g transform="translate(380 330)"><path d="M0 60h150l-26 34H24z" fill="#1a2b49"/><path d="M72-90V56H2q50-60 70-146z" fill="#f7dfe5"/><path d="M82-66q58 58 62 122H82z" fill="#e2b3c4"/><path d="M76-100V62" stroke="#1a2b49" stroke-width="4"/></g><path d="M0 470q150-24 300 0t300 0 300 0 300 0v130H0z" fill="#1c3256" opacity=".6"/><path d="M0 530q150-24 300 0t300 0 300 0 300 0v70H0z" fill="#0f2039" opacity=".8"/></svg>'''
import random;random.seed(4)
cover=cover.replace('STARS',''.join(f'<circle cx="{random.randint(10,1190)}" cy="{random.randint(8,210)}" r="{random.choice([1,1.4,2])}" opacity="{random.choice([.5,.7,.9])}"/>' for _ in range(46))).replace('GLOW',''.join(f'<rect x="{820-w/2+random.randint(-14,14)}" y="{388+i*13}" width="{w}" height="3" rx="1.5" opacity="{.75-i*.07:.2f}"/>' for i,w in enumerate([120,90,130,70,104,60,84,40])))
sub("      tx.oncomplete = () => resolve(request.result);\n","      const late = mode === \"readonly\" ? setTimeout(() => reject(new Error(\"idb read timeout\")), 5000) : 0; // قراءة معلّقة: نعيد الفتح، ثم النسخة المتزامنة\n      tx.oncomplete = () => { clearTimeout(late); resolve(request.result); };\n")
sub("      tx.onabort = tx.onerror = () => reject(tx.error || request.error);","      tx.onabort = tx.onerror = () => { clearTimeout(late); reject(tx.error || request.error); };")
def wealth(): # صفحة مستقلة داخل إطارها، وخطوطها من الصفحة نفسها
    import gzip,hashlib,subprocess
    w=open('wealth.html').read()
    def m(x):
        r=subprocess.run([ES,'--minify-whitespace','--charset=utf8','--loader=js'],input=x[1],capture_output=True,text=True,check=True).stdout
        assert '</script' not in r;return '<script>'+r+'</script>'
    w=re.sub(r'<script>([\s\S]*?)</script>',m,w);open('wealth.slim.html','w').write(w)
    z=base64.b64encode(gzip.compress(w.encode(),9,mtime=0)).decode();print('WEALTH',len(z)//1024,'KB');return z
P='const PX_COVER = "data:image/svg+xml;base64,'+base64.b64encode(cover.encode()).decode()+'";\n'+open('plus.slim.js').read().replace('@@WEALTH@@',wealth())
WPLAIN=open('wealth.slim.html').read()
PCSS=open('plus.slim.css').read();assert '</style' not in PCSS # كان مضغوطًا داخل الصفحة ويُفك عند كل فتح. الشبكة تضغطه أصلًا، ففكّه كان عبئًا بلا فائدة
assert '</script' not in P
i=s.rindex('</head>');s=s[:i]+'<style>'+open('fonts.css').read()+open(T+'ledger.css').read().replace('tr.wk{','tr.wkend{').replace('tr.wk,','tr.wkend,')+'</style>\n<style id="plusCss">'+PCSS.replace('@@FABLE@@','data:image/webp;base64,'+base64.b64encode(open('fable.webp','rb').read()).decode()).replace('@@WSCENE@@','data:image/webp;base64,'+base64.b64encode(open('wealth.webp','rb').read()).decode())+'</style>\n'+s[i:]
i=s.rindex('</body>');s=s[:i]+'<script>\n'+P+'</script>\n'+s[i:]

import subprocess
def mn(m):
    if len(m[1])<20000: return m[0]
    r=subprocess.run([ES,'--minify-whitespace','--minify-identifiers','--charset=utf8','--loader=js'],input=m[1],capture_output=True,text=True,check=True).stdout
    return '<script>'+(r if '</script' not in r else m[1])+'</script>'
s=re.sub(r'<script>([\s\S]*?)</script>',mn,s)
def mc(m): # تنسيق الصفحة نفسه بلا مسافات ولا تعليقات
    r=subprocess.run([ES,'--minify-whitespace','--charset=utf8','--loader=css','--log-level=error'],input=m[1],capture_output=True,text=True,check=True).stdout
    assert '</style' not in r;return '<style>'+r+'</style>'
s=re.sub(r'<style>([\s\S]*?)</style>',mc,s,count=1)
import hashlib
H=lambda x:"'sha256-"+base64.b64encode(hashlib.sha256(x.encode()).digest()).decode()+"'"
st=re.findall(r'<script>(.*?)</script>',s,re.S)
hs=' '.join(map(H,st+re.findall(r'<script>([\s\S]*?)</script>',WPLAIN)))
s,n=re.subn(r'<meta http-equiv="Content-Security-Policy"[^>]*>','<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'self\' '+hs+'; style-src \'self\' \'unsafe-inline\'; font-src data:; img-src \'self\' data: blob:; connect-src \'self\'; manifest-src \'self\'; worker-src \'self\'; object-src \'none\'; base-uri \'none\'; form-action \'none\'; frame-src \'none\'">',s);assert n==1
[open('../'+f,'w').write(s) for f in ('index.html','next.html','studio.html')];print(len(s)//1024,'KB',re.findall(r'(?:src|href)="(?!data:|#)[^"$]{3,60}"',s)[:9])
