#!/usr/bin/env python3
"""Al-Nibras news collector: nibras/data/sources.json -> nibras/data/news.json
RSS/Atom (feedparser), Telegram public preview (t.me/s/), RTA JSON API, HTML listings, X (best effort)."""
import json, re, time, hashlib, datetime as dt, html as H, concurrent.futures as cf
from urllib.parse import urljoin
import requests, feedparser
from bs4 import BeautifulSoup

SRC = "nibras/data/sources.json"
OUT = "nibras/data/news.json"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"
TIMEOUT = 15
PER_SOURCE = 10
MAX_AGE_H = 48
KEEP = 300
START = time.time()
BUDGET = 230  # seconds total
NOW = dt.datetime.now(dt.timezone.utc)

S = requests.Session()
S.headers.update({"User-Agent": UA})


def left():
    return BUDGET - (time.time() - START)


def get(url, **kw):
    if left() < 5:
        raise TimeoutError("time budget exhausted")
    r = S.get(url, timeout=min(TIMEOUT, max(3, left())), **kw)
    r.raise_for_status()
    return r


def clean(s, n=1500):
    if not s:
        return ""
    if "<" in s:
        s = BeautifulSoup(s, "html.parser").get_text(" ")
    s = H.unescape(s)
    s = re.sub(r"The post .{0,200} appeared first on .*$", "", s)
    s = re.sub(r"^(Summary|خلاصه|لنډیز)\s*:\s*", "", s.strip())
    s = re.sub(r"(?<!\w)@\w{4,}\s*$", "", s.strip())
    s = re.sub(r"\s+", " ", s).strip()
    return s[:n]


def iso(t):
    if t is None:
        return None
    if isinstance(t, time.struct_time):
        t = dt.datetime(*t[:6], tzinfo=dt.timezone.utc)
    if isinstance(t, str):
        try:
            t = dt.datetime.fromisoformat(t.replace("Z", "+00:00"))
        except Exception:
            return None
    if t.tzinfo is None:
        t = t.replace(tzinfo=dt.timezone.utc)
    return t.astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def age_ok(t):
    if not t:
        return True
    d = dt.datetime.fromisoformat(t.replace("Z", "+00:00"))
    return NOW - d < dt.timedelta(hours=MAX_AGE_H) and d - NOW < dt.timedelta(hours=2)


def og(url):
    """Return (image, description, video, time) from an article page."""
    try:
        h = get(url).text
    except Exception:
        return "", "", "", None
    soup = BeautifulSoup(h, "html.parser")

    def m(*names):
        for n in names:
            t = soup.find("meta", attrs={"property": n}) or soup.find("meta", attrs={"name": n})
            if t and t.get("content"):
                return t["content"].strip()
        return ""
    img = m("og:image", "twitter:image")
    vid = m("og:video:secure_url", "og:video:url", "og:video")
    if vid and not re.search(r"\.mp4(\?|$)", vid):
        vid = ""
    return (urljoin(url, img) if img else ""), m("og:description", "description"), vid, \
        iso(m("article:published_time", "og:updated_time") or None)


# ---------- fetchers ----------
def f_rss(src):
    r = get(src["url"])
    feed = feedparser.parse(r.content)
    if not feed.entries:
        raise ValueError("no entries")
    flt = re.compile(src["filter"], re.I) if src.get("filter") else None
    out = []
    for e in feed.entries:
        title = clean(e.get("title"), 300)
        body = ""
        if e.get("content"):
            body = e.content[0].get("value", "")
        body = clean(body or e.get("summary") or e.get("description"))
        if flt and not flt.search(title + " " + body):
            continue
        t = iso(e.get("published_parsed") or e.get("updated_parsed"))
        if not age_ok(t):
            continue
        img = vid = ""
        for k in ("media_content", "media_thumbnail"):
            for mc in e.get(k) or []:
                u = mc.get("url", "")
                if not u:
                    continue
                if (mc.get("medium") == "video" or re.search(r"\.mp4(\?|$)", u)) and not vid:
                    vid = u
                elif not img:
                    img = u
        for en in e.get("enclosures") or []:
            ty, u = en.get("type", ""), en.get("href") or en.get("url", "")
            if ty.startswith("image") and not img:
                img = u
            if ty.startswith("video") and not vid:
                vid = u
        if not img:
            mm = re.search(r'<img[^>]+src="([^"]+)"', (e.get("content") or [{}])[0].get("value", "") + (e.get("summary") or ""))
            if mm:
                img = mm.group(1)
        out.append(dict(title=title, text=body, url=e.get("link", ""), image=img, video=vid, time=t))
        if len(out) >= PER_SOURCE:
            break
    return out


def f_telegram(src):
    h = get(src["url"]).text
    soup = BeautifulSoup(h, "html.parser")
    msgs = soup.select("div.tgme_widget_message")
    if not msgs:
        raise ValueError("no messages (channel private/empty)")
    out = []
    for m in reversed(msgs):
        post = m.get("data-post", "")
        tx = m.select_one(".tgme_widget_message_text")
        text = ""
        if tx:
            for br in tx.find_all("br"):
                br.replace_with("\n")
            text = tx.get_text()
        text = H.unescape(text).strip()
        tm = m.select_one("time[datetime]")
        t = iso(tm["datetime"]) if tm else None
        if not age_ok(t):
            continue
        img = vid = ""
        ph = m.select_one(".tgme_widget_message_photo_wrap") or m.select_one(".tgme_widget_message_video_thumb") \
            or m.select_one(".link_preview_image")
        if ph and ph.get("style"):
            mm = re.search(r"url\('([^']+)'\)", ph["style"])
            if mm:
                img = mm.group(1)
        v = m.select_one("video[src]")
        if v:
            vid = v["src"]
        if not text and not img and not vid:
            continue
        lines = [l.strip() for l in text.split("\n") if l.strip()]
        title = re.sub(r"^[^\w\u0600-\u06FF]+", "", lines[0] if lines else "")
        title = re.sub(r"(?<!\w)@\w{4,}", "", title).strip()[:160] or src["name"]
        body = clean(" ".join(lines[1:]) if len(lines) > 1 else "")
        out.append(dict(title=title, text=body, url="https://t.me/" + post if post else src["url"],
                        image=img, video=vid, time=t))
        if len(out) >= PER_SOURCE:
            break
    return out


def f_rta(src):
    base = "https://www.rta.af"
    lang = src["url"].rstrip("/").split("/")[-2]
    get(base + ("/ps" if lang == "ps" else "/fa"))  # session cookie
    r = get(src["url"], headers={"Accept": "application/json", "X-Requested-With": "XMLHttpRequest"})
    data = r.json().get("data") or []
    if isinstance(data, dict):
        data = data.get("data") or data.get("items") or []
    out = []
    for n in data:
        t = iso(n.get("published_at") or n.get("created_at"))
        if not age_ok(t):
            continue
        out.append(dict(title=clean(n.get("title"), 300), text=clean(n.get("content") or n.get("summary")),
                        url=f"{base}/{'ps' if lang == 'ps' else 'fa'}/news/{n.get('slug')}",
                        image=n.get("cover_image") or "", video=n.get("video_url") or "", time=t,
                        breaking=bool(n.get("is_breaking"))))
        if len(out) >= PER_SOURCE:
            break
    if not data:
        raise ValueError("empty api")
    return out


def f_html(src):
    """Generic listing scrape: article links containing /YYYY/MM/DD/ (WordPress style)."""
    h = get(src["url"]).text
    links = []
    for a in re.findall(r'href="([^"]+/20\d\d/\d\d/\d\d/[^"#?]+)"', h):
        u = urljoin(src["url"], a)
        if src["url"].rstrip("/").endswith("/ps") or "/ps/" in src["url"]:
            if "/ps/" not in u:
                continue
        elif re.search(r"\.com/(ps|fa)/", u):
            continue
        if u not in links:
            links.append(u)
    if not links:
        raise ValueError("no article links")
    links.sort(key=lambda u: re.search(r"/(20\d\d/\d\d/\d\d)/", u).group(1), reverse=True)
    out = []
    for u in links[:PER_SOURCE]:
        if left() < 20:
            break
        try:
            hh = get(u).text
        except Exception:
            continue
        soup = BeautifulSoup(hh, "html.parser")

        def m(n):
            t = soup.find("meta", attrs={"property": n}) or soup.find("meta", attrs={"name": n})
            return (t.get("content") or "").strip() if t else ""
        t = iso(m("article:published_time")) or iso(re.search(r"/(20\d\d)/(\d\d)/(\d\d)/", u).expand(r"\1-\2-\3T00:00:00Z"))
        if not age_ok(t):
            continue
        paras = " ".join(p.get_text(" ") for p in soup.select("article p, .entry-content p, .post-content p")[:12])
        out.append(dict(title=clean(m("og:title") or (soup.title.string if soup.title else ""), 300),
                        text=clean(paras or m("og:description")), url=u,
                        image=urljoin(u, m("og:image")) if m("og:image") else "", video="", time=t))
    return out


def f_x(src):
    """X has no free feed: try syndication timeline, then nitter-style RSS mirrors."""
    user = src["url"]
    errs = []
    try:
        r = S.get(f"https://syndication.twitter.com/srv/timeline-profile/screen-name/{user}", timeout=TIMEOUT)
        if r.status_code == 200:
            mm = re.search(r'<script id="__NEXT_DATA__" type="application/json">(.*?)</script>', r.text, re.S)
            if mm:
                d = json.loads(mm.group(1))
                ents = d["props"]["pageProps"]["timeline"]["entries"]
                out, newest = [], ""
                for e in ents:
                    tw = e.get("content", {}).get("tweet")
                    if not tw:
                        continue
                    t = iso(dt.datetime.strptime(tw["created_at"], "%a %b %d %H:%M:%S %z %Y"))
                    newest = max(newest, t or "")
                    if not age_ok(t):
                        continue
                    txt = re.sub(r"https://t\.co/\S+", "", tw.get("full_text") or tw.get("text", "")).strip()
                    img = vid = ""
                    for md in (tw.get("extended_entities") or tw.get("entities") or {}).get("media", []):
                        img = img or md.get("media_url_https", "")
                        for var in (md.get("video_info") or {}).get("variants", []):
                            if var.get("content_type") == "video/mp4":
                                vid = var["url"]
                    out.append(dict(title=txt[:160], text=clean(txt), url=f"https://x.com/{user}/status/{tw['id_str']}",
                                    image=img, video=vid, time=t))
                    if len(out) >= PER_SOURCE:
                        break
                if out:
                    return out
                errs.append(f"syndication stale ({len(ents)} entries, newest {newest or 'none'})")
            else:
                errs.append("syndication: no data")
        else:
            errs.append(f"syndication HTTP {r.status_code}")
    except Exception as ex:
        errs.append("syndication " + type(ex).__name__)
    for inst in ("nitter.net", "xcancel.com", "nitter.privacydev.net", "nitter.poast.org"):
        if left() < 20:
            break
        try:
            r = S.get(f"https://{inst}/{user}/rss", timeout=10)
            f = feedparser.parse(r.content)
            if r.status_code == 200 and f.entries:
                out = []
                for e in f.entries[:PER_SOURCE]:
                    t = iso(e.get("published_parsed"))
                    if not age_ok(t):
                        continue
                    txt = clean(e.get("description") or e.get("title"))
                    mm = re.search(r'<img src="([^"]+)"', e.get("description", ""))
                    out.append(dict(title=clean(e.get("title"), 160), text=txt,
                                    url=re.sub(r"https?://[^/]+/", "https://x.com/", e.get("link", "")).split("#")[0],
                                    image=mm.group(1) if mm else "", video="", time=t))
                return out
            errs.append(f"{inst} HTTP {r.status_code}")
        except Exception as ex:
            errs.append(f"{inst} {type(ex).__name__}")
    raise ValueError("; ".join(errs))


FETCH = {"rss": f_rss, "telegram": f_telegram, "rta": f_rta, "html": f_html, "x": f_x}


def run(src):
    items = FETCH[src["type"]](src)
    # enrich missing image / text from article page (not for telegram/x)
    if src["type"] in ("rss",):
        for it in items:
            if left() < 30:
                break
            if (not it["image"] or len(it["text"]) < 80) and it["url"].startswith("http"):
                img, desc, vid, t = og(it["url"])
                it["image"] = it["image"] or img
                it["video"] = it["video"] or vid
                if len(it["text"]) < len(desc):
                    it["text"] = clean(desc)
                it["time"] = it["time"] or t
    return items


# ---------- importance / dedupe ----------
KW = ["امارت", "وزیر", "سرپرست", "ملا", "مولوي", "مولوی", "ویاند", "سخنگو", "مجاهد", "فطرت", "امیرالمؤمنین",
      "عاجل", "فوري", "فوری", "breaking", "IEA", "Islamic Emirate", "Mujahid", "minister", "الإمارة", "طالبان", "Taliban"]
BREAK = re.compile(r"عاجل|فوري|فوری|breaking|بریکنګ|تازه خبر", re.I)


def norm(t):
    t = re.sub(r"[\u064B-\u065F\u0670]", "", t or "")
    t = re.sub(r"[^\w\s]", " ", t.lower())
    return [w for w in t.split() if len(w) > 2]


def main():
    sources = json.load(open(SRC, encoding="utf-8"))
    try:
        old = json.load(open(OUT, encoding="utf-8"))
    except Exception:
        old = {"items": []}
    status, fresh = {}, []
    enabled = [s for s in sources if s.get("enabled")]
    with cf.ThreadPoolExecutor(10) as ex:
        futs = {ex.submit(run, s): s for s in enabled}
        for fu in cf.as_completed(futs):
            s = futs[fu]
            try:
                its = fu.result()
                status[s["id"]] = "ok" if its else "ok (0 new in 48h)"
                for it in its:
                    if not it.get("url") or not it.get("title"):
                        continue
                    it.update(source=s["id"], sourceName=s["name"], lang=s["lang"], group=s["group"])
                    fresh.append(it)
            except Exception as e:
                status[s["id"]] = f"{type(e).__name__}: {str(e)[:150]}"
    # merge with previous run (keeps items of temporarily failing sources)
    byurl = {}
    for it in old.get("items", []) + fresh:
        it["time"] = it.get("time") or iso(NOW)
        if not age_ok(it["time"]):
            continue
        byurl[it["url"]] = {**byurl.get(it["url"], {}), **it}
    items = sorted(byurl.values(), key=lambda x: x["time"], reverse=True)
    # near-identical title dedupe + cross-source counting
    kept, sigs = [], []
    for it in items:
        toks = set(norm(it["title"]))
        dup = False
        it["_srcs"] = {it["source"]}
        for k, st in zip(kept, sigs):
            if not toks or not st:
                continue
            j = len(toks & st) / len(toks | st)
            if j >= 0.85 and k["lang"] == it["lang"]:
                dup = True
                k["_srcs"].add(it["source"])
                break
            if j >= 0.45:
                k["_srcs"].add(it["source"])
                it["_srcs"].add(k["source"])
        if not dup:
            kept.append(it)
            sigs.append(toks)
    out = []
    for it in kept[:KEEP]:
        blob = it["title"] + " " + it.get("text", "")[:400]
        score = 0
        if it["group"] in ("emirate", "official"):
            score += 2
        score += sum(1 for k in KW if k.lower() in blob.lower())
        if BREAK.search(it["title"]) or it.get("breaking"):
            score += 2
        if len(it["_srcs"]) >= 2:
            score += 2
        out.append({"id": hashlib.sha1(it["url"].encode()).hexdigest()[:16], "source": it["source"],
                    "sourceName": it["sourceName"], "lang": it["lang"], "group": it["group"],
                    "title": it["title"], "text": it.get("text", ""), "url": it["url"],
                    "image": it.get("image", ""), "video": it.get("video", ""), "time": it["time"],
                    "important": score >= 3})
    res = {"updated": iso(NOW), "count": len(out), "items": out, "status": dict(sorted(status.items()))}
    json.dump(res, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    ok = sum(1 for v in status.values() if v.startswith("ok"))
    print(f"{len(out)} items, {ok}/{len(enabled)} sources ok, {time.time()-START:.0f}s")
    for k, v in sorted(status.items()):
        print(f"  {k}: {v}")


if __name__ == "__main__":
    main()
