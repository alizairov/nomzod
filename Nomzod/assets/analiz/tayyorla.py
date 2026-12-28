#!/usr/bin/env python3
"""AI hisobot: hisobot.json ni tekshiradi va dashboard hujjatlarini tayyorlaydi.
  python3 tayyorla.py tekshir hisobot.json
  python3 tayyorla.py hujjat hisobot.json shablon.html /_blob/<id> chiqish_papkasi
"""
import datetime, json, os, re, sys

HOLAT = {"mos", "qisman", "mos_emas", "nomalum"}
TUR = {"ok", "warn", "bad"}


def tekshir(h):
    x = []
    for k in ("nomzod", "lavozim", "manba", "sana", "xulosa", "past_izoh", "yuqori_izoh"):
        if not isinstance(h.get(k), str) or not h[k].strip():
            x.append(k + ": matn kerak")
    q = h.get("qaror") or {}
    if q.get("tur") not in TUR or not q.get("matn"):
        x.append("qaror: {matn, tur: ok|warn|bad} kerak")
    m = h.get("mezonlar") or []
    if not 6 <= len(m) <= 10:
        x.append("mezonlar: 6-10 ta bo'lsin")
    for r in m:
        try:
            v, p, b, y = (float(r[k]) for k in ("vazn", "past", "baho", "yuqori"))
            if v <= 0 or not 0 <= p <= b <= y <= 5:
                x.append("mezon '%s': 0 <= past <= baho <= yuqori <= 5 bo'lsin" % r.get("nom"))
        except (KeyError, TypeError, ValueError):
            x.append("mezon '%s': vazn, past, baho, yuqori raqam bo'lsin" % r.get("nom"))
        if not r.get("nom") or not r.get("izoh"):
            x.append("mezonda nom yoki izoh yo'q")
    if not x and abs(sum(float(r["vazn"]) for r in m) - 100) > 1e-6:
        x.append("vaznlar yig'indisi 100 emas")
    for k in ("kuchli", "xavflar", "tavsiya"):
        a = h.get(k) or []
        if not a or any(not r.get("nom") or not r.get("izoh") for r in a):
            x.append(k + ": [{nom, izoh}] kerak")
    if not 5 <= len(h.get("savollar") or []) <= 8:
        x.append("savollar: 5-8 ta bo'lsin")
    for r in h.get("savollar") or []:
        if not r.get("savol") or not r.get("izoh"):
            x.append("savollar: {savol, izoh} kerak")
    for r in h.get("yol") or []:
        if not all(r.get(k) for k in ("davr", "lavozim", "joy", "tur")) or not isinstance(r.get("oy"), (int, float)):
            x.append("yol: {davr, oy, lavozim, joy, tur} kerak")
    if len({r.get("tur") for r in h.get("yol") or []}) > 5:
        x.append("yol: tur 5 xildan oshmasin")
    f = h.get("kompaniya_mosligi")
    if f and (not f.get("xulosa") or not f.get("bandlar") or any(r.get("holat") not in HOLAT or not r.get("nom") or not r.get("izoh") for r in f["bandlar"])):
        x.append("kompaniya_mosligi: {xulosa, bandlar: [{nom, holat, izoh, manba}]}, holat: " + "|".join(sorted(HOLAT)))
    for k, maydon in (("maosh", "gacha"), ("test", "ball")):
        t = h.get(k)
        if t and (not t.get("izoh") or not t.get("qatorlar") or any(not r.get("nom") or not isinstance(r.get(maydon), (int, float)) for r in t["qatorlar"])):
            x.append("%s: {izoh, qatorlar: [{nom, %s}]} kerak" % (k, maydon))
    if h.get("maosh") and not h["maosh"].get("valyuta"):
        x.append("maosh: valyuta kerak")
    t = h.get("topilma")
    if t and not all(t.get(k) for k in ("sarlavha", "chap", "ong", "izoh")):
        x.append("topilma: {sarlavha, chap, ong, izoh} kerak")
    if re.search(r"\+?998[\s\-()]*\d{2}[\s\-()]*\d{3}|[\w.]+@[\w-]+\.\w+", json.dumps(h, ensure_ascii=False)):
        x.append("telefon yoki email bor: olib tashlang")
    return x


def ball(h, k):
    # JS Math.round bilan bir xil yaxlitlash
    return int(sum(float(r["vazn"]) * float(r[k]) / 5 for r in h["mezonlar"]) + 0.5)


def main():
    h = json.load(open(sys.argv[2], encoding="utf-8"))
    x = tekshir(h)
    if x:
        sys.exit("XATO:\n- " + "\n- ".join(x))
    print("OK. Ball %d, past %d, yuqori %d" % tuple(ball(h, k) for k in ("baho", "past", "yuqori")))
    if sys.argv[1] != "hujjat":
        return
    shablon, blob, papka = sys.argv[3:6]
    if not blob.startswith("/_blob/"):
        sys.exit("XATO: blob manzili /_blob/ bilan boshlanadi")
    os.makedirs(papka, exist_ok=True)
    hozir = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    hujjat = {
        "meta": {"title": "%s: AI hisobot" % h["nomzod"], "lang": "uz"},
        "hisobot": {
            "title": "Nomzod tahlili",
            "description": "Claude rezyume, anketa va lavozim talablari asosida tayyorlagan baholar.",
            "source": {"kind": "file", "url": blob, "name": "hisobot.json", "format": "json"},
            "updated": {"at": hozir, "by": "Claude"}, "fixed": True,
        },
        "page": {"text": open(shablon, encoding="utf-8").read()},
    }
    for nom, d in hujjat.items():
        yol = os.path.abspath(os.path.join(papka, nom + ".json"))
        json.dump(d, open(yol, "w", encoding="utf-8"), ensure_ascii=False)
        print(yol)


if __name__ == "__main__":
    main()
