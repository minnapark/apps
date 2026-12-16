#!/usr/bin/env python3
"""Check static output without rendering JavaScript or contacting an external service."""
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit
from xml.etree import ElementTree as ET
from build import ROOT, DATA, entries_for, quiz_path, read_json

class Page(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True)
        self.ids = set()
        self.urls = []
        self.anchors = []
        self.meta = {}
        self.words = []
        self.entries = {}
        self.canonicals = []
        self.title = ""
        self.in_title = self.skip = False
        self.entry = None
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in ("script", "style"):
            self.skip = True
        if tag == "title":
            self.in_title = True
        if "id" in a:
            assert a["id"] not in self.ids, a["id"]
            self.ids.add(a["id"])
        if tag == "article" and a.get("id", "").startswith("type-"):
            self.entry = a["id"]
            self.entries[self.entry] = []
        if tag == "meta":
            name = a.get("property") or a.get("name")
            if name:
                assert name not in self.meta, name
                self.meta[name] = a.get("content", "")
        if tag == "link" and a.get("rel") == "canonical":
            self.canonicals.append(a["href"])
        if tag == "a" and "href" in a:
            self.anchors.append(a["href"])
        for attr in ("href", "src"):
            if a.get(attr):
                self.urls.append(a[attr])
        assert tag != "ins" or "adsbygoogle" not in a.get("class", ""), a
        if tag == "script":
            assert "googlesyndication.com" not in a.get("src", ""), a

    def handle_data(self, text):
        if self.in_title:
            self.title += text
        if not self.skip:
            self.words.append(text)
            if self.entry:
                self.entries[self.entry].append(text)

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False
        elif tag in ("script", "style"):
            self.skip = False
        elif tag == "article":
            self.entry = None


def verify():
    dist = ROOT / "dist"
    origin = read_json(ROOT / "settings.json")["origin"].rstrip("/")
    pages = {}
    for path in dist.rglob("*.html"):
        rel = "/" + path.relative_to(dist).as_posix()
        route = rel[:-10] if rel.endswith("/index.html") else rel
        pages[route] = Page(path)
    publisher = next(line.split(",")[1].strip() for line in (dist / "ads.txt").read_text().splitlines()
                     if line.startswith("google.com,"))
    for route, page in pages.items():
        meta = page.meta
        assert page.canonicals == [origin + route], route
        assert page.title and meta["description"] and meta["og:title"] == page.title, route
        assert meta["og:description"] == meta["description"] and meta["og:url"] == origin + route, route
        assert meta["google-adsense-account"] == "ca-" + publisher, route
        assert "/zukan/" in page.anchors, route
        for url in page.urls + [meta["og:image"]]:
            absolute = urlsplit(urljoin(origin + route, url))
            if absolute.netloc != urlsplit(origin).netloc or absolute.scheme != "https":
                continue
            target = absolute.path or "/"
            if target in pages:
                assert not absolute.fragment or unquote(absolute.fragment) in pages[target].ids, (route, url)
            else:
                assert (dist / target[1:]).is_file(), (route, url)
    for values in ([p.title for p in pages.values()], [p.meta["description"] for p in pages.values()]):
        assert len(set(values)) == len(values), values
    order = read_json(DATA / "order.json")
    expected = []
    for slug in order:
        quiz = read_json(DATA / (slug + ".json"))
        entries = entries_for(quiz)
        for key, item in entries.items():
            target = item.url(slug)
            expected.append(target)
            url = urlsplit(target)
            page = pages[url.path]
            text = "".join(page.entries[url.fragment] if url.fragment else page.words)
            words = [item.name, item.lead, item.description, item.tip, item.special, item.weak, *item.good, item.meal_meta]
            if item.match:
                words += [entries[item.match].name, entries[item.match].lead]
            assert all(word in text for word in words), (slug, key)
            assert target in pages[quiz_path(slug)].anchors, (slug, key)
    assert len(set(expected)) == len(expected)
    zukan_counts = Counter(pages["/zukan/"].anchors)
    assert all(zukan_counts[url] == 1 for url in expected), zukan_counts
    sitemap = ET.parse(dist / "sitemap.xml").findall(".//{*}loc")
    assert Counter(n.text for n in sitemap) == Counter(origin + u for u in pages if u != "/404.html")
    assert pages["/404.html"].meta["robots"] == "noindex"
    robots = (dist / "robots.txt").read_text()
    assert "Allow: /" in robots and "Sitemap: " + origin + "/sitemap.xml" in robots
    print(f"{len(pages)} HTML documents, {len(expected)} static results and {len(sitemap)} sitemap URLs verified.")


if __name__ == "__main__":
    verify()
