#!/usr/bin/env python3
"""يحدّث بصمات CSP في الصفحة. يجب تشغيله بعد كل تعديل على index.html وقبل النشر:
    python3 tools-csp.py index.html        (تحديث)
    python3 tools-csp.py --check index.html (تحقق فقط)
بدونه يرفض المتصفح تشغيل السكربت المعدّل وتظهر الصفحة فارغة."""
import re, sys, base64, hashlib
check = "--check" in sys.argv
bad = 0
for p in [a for a in sys.argv[1:] if not a.startswith("--")]:
    t = open(p, encoding="utf-8", newline="").read()
    if "PX_B" in t: print("skip", p, "(built by src/build.py, which writes its own CSP)"); continue
    hs = " ".join("'sha256-" + base64.b64encode(hashlib.sha256(s.encode()).digest()).decode() + "'"
                  for s in re.findall(r"<script>(.*?)</script>", t, re.S))
    policy = ("default-src 'none'; script-src 'self' " + hs + "; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
              "font-src https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; manifest-src 'self'; "
              "worker-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'")
    tag = '<meta http-equiv="Content-Security-Policy" content="' + policy + '">'
    old = re.search(r'<meta http-equiv="Content-Security-Policy"[^>]*>', t)
    new = t.replace(old.group(0), tag) if old else t.replace('<meta charset="UTF-8">\n', '<meta charset="UTF-8">\n' + tag + "\n", 1)
    if new != t:
        if check: bad = 1; print("STALE", p)
        else: open(p, "w", encoding="utf-8", newline="").write(new); print("updated", p)
    else: print("ok", p)
sys.exit(bad)
