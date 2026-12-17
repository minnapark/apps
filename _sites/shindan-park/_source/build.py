#!/usr/bin/env python3
"""Build the playable quizzes, their static entries and the index from the same records."""
import argparse
import hashlib
import html
import json
import re
import shutil
import tempfile
from dataclasses import dataclass, field
from datetime import date
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parent
SITE = ROOT / "site"
DATA = ROOT / "data"
TEMPLATES = ROOT / "templates"
BRAND = "ひみつのタイプ図鑑"
MIN_PAGE_LENGTH = 200
PROFILE_LABELS = {"animal": "どうぶつ", "rpg-job": "RPG職業", "study-style": "勉強・仕事スタイル", "family-role": "家族ポジション",
                  "onigiri": "おにぎりの具", "sweets": "スイーツ",
                  "tenki": "お天気", "kisetsu": "季節", "color": "カラー", "zense": "前世", "inu": "犬種", "todofuken": "都道府県"}
e = html.escape


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def template(text, **values):
    """Expand named build tokens once. Embedded JSON and user text stay literal."""
    return re.sub(r"@([A-Z][A-Z0-9_]*)@", lambda match: str(values[match[1]]) if match[1] in values else match[0], text)


def script_json(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).replace("<", r"\u003c").replace("\u2028", r"\u2028").replace("\u2029", r"\u2029")


def quiz_path(slug):
    return f"/quiz/{slug}/"


def link(url, label):
    return f'<a href="{e(url)}">{e(label)}</a>'


def jp_date(value):
    parsed = date.fromisoformat(value)
    return f'<time datetime="{value}">{parsed.year}年{parsed.month}月{parsed.day}日</time>'


@dataclass
class Entry:
    slug: str
    name: str
    emoji: str
    lead: str
    description: str = ""
    good: list = field(default_factory=list)
    tip: str = ""
    special: str = ""
    weak: str = ""
    match: str = ""
    meal_meta: str = ""
    teaser: str = ""

    @property
    def length(self):
        fixed = [self.lead, self.description, *self.good, self.tip, self.special, self.weak]
        return sum(len(part.strip()) for part in fixed)

    def url(self, quiz_slug):
        if quiz_slug in PROFILE_LABELS or self.length >= MIN_PAGE_LENGTH:
            return f"{quiz_path(quiz_slug)}{self.slug}/"
        return f"{quiz_path(quiz_slug)}#type-{self.slug}"


def entries_for(quiz):
    if quiz["kind"] == "standard":
        return {key: Entry(key, row["name"], row["emoji"], row["catch"], row["desc"],
                           row["good"], row["tip"], match=row["match"])
                for key, row in quiz["types"].items()}
    if quiz["kind"] == "meal":
        entries = {}
        for row in quiz["meals"]:
            temp = "温かい" if row["temp"] == "hot" else "冷たい"
            meta = f'目安 {row["price"]:,}円・{row["minutes"]}分・{temp}'
            key = row["id"]
            entries[key] = Entry(key, row["name"], row["emoji"], row["desc"], meal_meta=meta, teaser=row["teaser"])
        return entries
    if quiz["kind"] != "story":
        raise ValueError(f'Unknown quiz kind: {quiz["kind"]}')
    entries = {}
    for trait, cards in quiz["jokes"].items():
        for mood, card in cards.items():
            key = f"{trait}-{mood}"
            entries[key] = Entry(key, card["title"], card["emoji"], card["line"],
                                 special=card["special"], weak=card["weak"])
    return entries


def entry_body(entry, quiz_slug, siblings):
    parts = [f'<p class="entry-lead">{e(entry.lead)}</p>']
    if entry.description:
        parts.append(f"<p>{e(entry.description)}</p>")
    if entry.good:
        items = "".join(f"<li>{e(line)}</li>" for line in entry.good)
        parts.append(f"<dl><dt>いいところ</dt><dd><ul>{items}</ul></dd></dl>")
    facts = [("ひとことアドバイス", entry.tip), ("必殺技", entry.special), ("弱点", entry.weak)]
    rows = [f"<dt>{label}</dt><dd>{e(value)}</dd>" for label, value in facts if value]
    if entry.match:
        other = siblings[entry.match]
        match = link(other.url(quiz_slug), other.emoji + " " + other.name)
        rows.append(f"<dt>相性のいいタイプ</dt><dd>{match}　— {e(other.lead)}</dd>")
    if rows:
        parts.append("<dl>" + "".join(rows) + "</dl>")
    if entry.meal_meta:
        parts.append(f'<p class="entry-meta">{e(entry.meal_meta)}</p>')
    return "\n".join(parts)


def catalog(quiz_slug, quiz, entries):
    title = {"standard": f"出てくる{len(entries)}タイプ", "story": f"出てくる{len(entries)}のネタ称号",
             "meal": f"ランチ候補（全{len(entries)}品）"}[quiz["kind"]]
    chips = []
    articles = []
    for entry in entries.values():
        chips.append(f"<li>{link(entry.url(quiz_slug),entry.name)}</li>")
        if quiz_slug in PROFILE_LABELS or entry.length < MIN_PAGE_LENGTH:
            heading = f'<h4><span aria-hidden="true">{e(entry.emoji)}</span> {e(entry.name)}</h4>'
            body = entry_body(entry, quiz_slug, entries)
            if quiz_slug in PROFILE_LABELS:
                body += "<p>" + link(entry.url(quiz_slug), "くわしく読む" if quiz_slug == "animal" else "くわしく見る") + "</p>"
            articles.append(f'<article class="zukan-entry" id="type-{entry.slug}" tabindex="-1">{heading}\n{body}</article>')
    content = f'<h3>{e(title)}</h3>\n<ul class="park-types">{"".join(chips)}</ul>\n' + "\n".join(articles)
    if quiz["kind"] == "meal":
        return '<section class="park-notes lunch-catalog" aria-label="ランチ図鑑">' + content + "</section>"
    return content


def standard_notes(quiz_slug, quiz, entries, quizzes):
    related = " ".join(link(quiz_path(key), quizzes[key]["title"] + " ↗") for key in quiz["related"])
    return f"""<section class="park-notes" aria-labelledby="park-notes-title">
  <h2 id="park-notes-title">この診断で遊ぶには</h2><p>{e(quiz["scene"])}</p>
  <h3>結果の見方</h3><p>{e(quiz["reading"])}</p>
  {catalog(quiz_slug, quiz, entries)}
  <h3 class="park-related">次に遊ぶなら</h3><p>{related}</p>
  <noscript><p class="park-noscript">診断を始めるには、ブラウザーでJavaScriptを有効にしてください。</p></noscript>
</section>"""


def trait_guide(quiz):
    sections = []
    for trait in quiz["traits"]:
        rows = "".join(f"<dt>{label}</dt><dd>{e(trait[key])}</dd>"
                       for key, label in [("lo", "33%以下"), ("mid", "34〜66%"), ("hi", "67%以上")])
        sections.append(f'<div><h4>{e(trait["name"])}</h4><p>{e(trait["what"])}</p><dl>{rows}</dl></div>')
    return ('<details class="trait-guide"><summary>回答で変わる8つの項目の読み方</summary>'
            '<p>称号が同じでも、物語の中で選んだ行動によって各項目の説明は変わります。</p>'
            + "\n".join(sections) + "</details>")


def render_quiz(slug, quiz, entries, quizzes, game_html, game_js):
    kind = quiz["kind"]
    if kind == "standard":
        types = {key: dict(value, entryUrl=entries[key].url(slug)) for key, value in quiz["types"].items()}
        payload = dict(id=slug, title=quiz["title"], types=types, questions=quiz["questions"])
        return template(game_html, ID=slug, TITLE=e(quiz["title"]), DESCRIPTION=e(quiz["description"]),
                        LEAD=e(quiz["lead"]), EMOJI=e(quiz["emoji"]), CHIP=e(quiz["chip"]),
                        BODY_ATTR=' class="dark-button"' if quiz["darkButton"] else "",
                        NOTES=standard_notes(slug, quiz, entries, quizzes),
                        GAME_SCRIPT=template(game_js, GAME_DATA=script_json(payload)),
                        **{key.upper(): value for key, value in quiz["theme"].items()})
    markup = (SITE / "quiz" / slug / "index.html").read_text(encoding="utf-8")
    section = catalog(slug, quiz, entries)
    if kind == "meal":
        meals = [dict(row, entryUrl=entries[row["id"]].url(slug)) for row in quiz["meals"]]
        return template(markup, MEALS=script_json(meals), CATALOG=section)
    jokes = {trait: {mood: dict(card, entryUrl=entries[f"{trait}-{mood}"].url(slug))
                     for mood, card in cards.items()} for trait, cards in quiz["jokes"].items()}
    return template(markup, JOKES=script_json(jokes), TRAITS=script_json(quiz["traits"]),
                    CATALOG=section, PARAMETERS=trait_guide(quiz))


def breadcrumbs(items):
    links = [f"<li>{link(url,label)}</li>" for url, label in items[:-1]]
    links.append(f'<li aria-current="page">{e(items[-1][1])}</li>')
    return '<nav class="zukan-crumbs" aria-label="パンくず"><ol>' + "".join(links) + "</ol></nav>"


def paper(title, description, main):
    return f"""<!doctype html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#fff7e8"><title>{e(title)}</title>
<meta name="description" content="{e(description)}"><link rel="canonical" href="@CANONICAL@">
<link rel="icon" href="/assets/park.svg" type="image/svg+xml"><link rel="stylesheet" href="@CSS@">
</head><body class="site">@HEADER@<main class="paper zukan-paper">{main}</main>@FOOTER@</body></html>"""


def plaza_sections(plazas, content, level):
    sections = []
    for plaza in plazas:
        heading = f'<h{level} id="hiroba-{e(plaza["id"])}">{e(plaza["name"])}</h{level}>'
        body = "\n".join(content[key] for key in plaza["quizzes"])
        if level == 3:
            body = f'<ul class="cards">{body}</ul>'
        sections.append(f'<section class="hiroba">{heading}<p>{e(plaza["intro"])}</p>{body}</section>')
    return "\n".join(sections)


def zukan_index(quizzes, all_entries, plazas):
    groups = {}
    for slug, quiz in quizzes.items():
        entries = all_entries[slug]
        items = []
        for entry in entries.values():
            teaser = entry.teaser or entry.lead
            name = link(entry.url(slug), entry.emoji + " " + entry.name)
            items.append(f"<li>{name}<span>{e(teaser)}</span></li>")
        groups[slug] = (f'<section id="quiz-{slug}"><h3>{link(quiz_path(slug),quiz["title"])}</h3>'
                      f'<ul class="zukan-list">{"".join(items)}</ul></section>')
    count = sum(map(len, all_entries.values()))
    description = f"全{len(quizzes)}本の診断に登場する{count}件を収録。動物や犬種、前世の姿から、今日のお昼ご飯の候補まで、気になる名前を選んで結果を読めます。"
    heading = breadcrumbs([("/", "トップ"), ("/zukan/", "図鑑")]) + (
        f'<h1>図鑑</h1><p class="paper-deck">全{len(quizzes)}本の診断から、{count}件のタイプとランチ候補を集めました。'
        '広場ごとに並べています。気になる名前を選ぶと、その結果の説明が開きます。遊んだあとなら、自分が出なかったタイプものぞいてみてね。</p>'
    )
    return paper("図鑑｜全タイプ・ランチ候補｜" + BRAND, description, heading + plaza_sections(plazas, groups, 2))


def individual_page(slug, quiz, entry, entries, origin, profiles, plaza, quizzes):
    items = [("/", "トップ"), (quiz_path(slug), quiz["title"]), (entry.url(slug), entry.name)]
    main = breadcrumbs(items) + f'<h1>{e(entry.emoji)} {e(entry.name)}</h1>' + entry_body(entry, slug, entries)
    if slug in PROFILE_LABELS:
        profile = profiles[entry.slug]
        main += "<h2>あるある</h2><ul>" + "".join(f"<li>{e(s)}</li>" for s in profile["scenes"]) + "</ul>"
        for title, field in [("まわりからの見え方", "impression"), ("いっしょだと動きやすいタイプ", "team"),
                             ("このタイプの人とのつきあい方", "together")]:
            main += f"<h2>{title}</h2><p>{e(profile[field])}</p>"
        if "tips" in profile:
            main += "<h2>進め方のコツ</h2><p>試し方の一例</p><ul>" + "".join(
                f"<li>{e(tip)}</li>" for tip in profile["tips"]) + "</ul>"
        examples = []
        for n, i in profile["examples"]:
            question = quiz["questions"][n - 1]
            answer = question["a"][i]
            if entry.slug not in answer["p"]:
                raise ValueError(f"Unscored example for {entry.slug} at Q{n}")
            examples.append(f'<li>第{n}問「{e(question["q"])}」で〈{e(answer["t"])}〉。</li>')
        main += "<h2>この結果になりやすい回答</h2><ul>" + "".join(examples) + "</ul>"
        main += "<p>※ 遊びの診断です。結果は性格や能力を判定するものではありません。回答はこの端末の中だけで使い、送信しません。</p>"
        main += f"<h2>ほかの{PROFILE_LABELS[slug]}タイプ</h2><ul>" + "".join(
            f"<li>{link(other.url(slug), other.name)}</li>" for other in entries.values() if other != entry) + "</ul>"
        schema = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": i, "name": label, "item": origin + path}
            for i, (path, label) in enumerate(items, 1)]}
        main += '<script type="application/ld+json">' + script_json(schema) + "</script>"
    main += f'<p class="paper-actions">{link(quiz_path(slug),quiz["title"]+"で遊ぶ")}　{link("/zukan/","図鑑に戻る")}</p>'
    if slug in PROFILE_LABELS:
        name = e(plaza["name"])
        main += f'<nav aria-label="{name}のほかの診断"><h3>{name}のほかの診断</h3><ul>' + "".join(
            f"<li>{link(quiz_path(key), quizzes[key]['title'])}</li>" for key in plaza["quizzes"] if key != slug
        ) + '</ul><p>' + link(f"/#hiroba-{plaza['id']}", f"トップの{plaza['name']}へ") + "</p></nav>"
    desc = f'{quiz["title"]}の「{entry.name}」。{entry.lead} {entry.description}'.strip()[:155]
    return paper(f'{entry.name}｜{quiz["title"]}｜{BRAND}', desc, main)


def operator_fields(settings, release):
    owner, contact = settings["operator"].strip(), settings["contact"].strip()
    joined = urlsplit(contact)
    form = joined.scheme == "https" and bool(joined.netloc) and not joined.username
    mailbox = joined.scheme == "mailto" and re.fullmatch(r"[^\s@?,]+@[^\s@?,]+\.[^\s@?,]+", joined.path)
    if contact and not (form or mailbox):
        raise ValueError("contact must be an HTTPS form URL or a mailto address")
    if release and not (owner and contact):
        raise ValueError("公開用の生成には、settings.json の operator と contact を入力してください。")
    contact_text = (link(contact, joined.path if mailbox else "お問い合わせフォーム") if contact
                    else "公開のお問い合わせ窓口は準備中です。")
    return {"OPERATOR": e(owner) if owner else "公開時の運営者表記を確認中です。",
            "CONTACT": contact_text, "PURPOSE": e(settings["purpose"]),
            "PUBLISHED_DATE": jp_date(settings["published"]),
            "REVISION": jp_date(settings["revision"]),
            "REVISION_LABEL": "改定日" if release else "改定案の作成日",
            "CHANGE_LABEL": "" if release else "（公開前の改修案）"}


def metadata(markup, canonical, origin, publisher):
    title = html.unescape(re.search(r"<title>(.*?)</title>", markup, re.S)[1])
    desc = html.unescape(re.search(r'<meta name="description" content="([^"]*)"', markup)[1])
    props = {"og:type": "website", "og:locale": "ja_JP", "og:site_name": BRAND, "og:title": title,
             "og:description": desc, "og:url": canonical, "og:image": origin + "/assets/zukan-og.png",
             "og:image:alt": BRAND + "の診断チケット"}
    tags = [f'<meta property="{key}" content="{e(value)}">' for key, value in props.items()]
    tags.append('<meta name="google-site-verification" content="Tgx4Ak9RAc8BGGY_ARHnnAYv0pZKdiqt7U4vdgQZ75I" />')
    tags.append(f'<meta name="google-adsense-account" content="ca-{publisher}">')
    return markup.replace("</head>", "\n".join(tags) + "\n</head>", 1)


def build(release=False):
    settings = read_json(ROOT / "settings.json")
    origin = settings["origin"].rstrip("/")
    if not re.fullmatch(r"https://[a-z0-9.-]+", origin):
        raise ValueError("origin must be an HTTPS hostname")
    fields = operator_fields(settings, release)
    ads = (SITE / "ads.txt").read_text(encoding="utf-8")
    publisher, = re.findall(r"^google\.com,\s*(pub-\d{16}),\s*DIRECT,\s*f08c47fec0942fa0\s*$", ads, re.M)
    order = read_json(DATA / "order.json")
    quizzes = {slug: read_json(DATA / (slug + ".json")) for slug in order}
    entries = {slug: entries_for(quiz) for slug, quiz in quizzes.items()}
    game = (TEMPLATES / "quiz.html").read_text(encoding="utf-8")
    js = (TEMPLATES / "quiz.js").read_text(encoding="utf-8")
    pages = {}
    for route in ["/", "/about/", "/privacy/", "/guide/", "/404.html"]:
        name = route[1:] + ("index.html" if route.endswith("/") else "")
        pages[route] = (SITE / name).read_text(encoding="utf-8")
    plazas = read_json(DATA / "hiroba.json")
    cards = (TEMPLATES / "home-cards.html").read_text()
    card_by_quiz = {re.search(r'href="/quiz/([^/]+)/"', card)[1]: card
                    for card in re.findall(r"<li data-category=.*?</li>", cards, re.S)}
    nav = "".join(f'<a href="#hiroba-{e(p["id"])}">{e(p["name"])}</a>' for p in plazas)
    pages["/"] = template(pages["/"], PLAZAS=plaza_sections(plazas, card_by_quiz, 3), QUIZ_COUNT=len(quizzes),
                          PLAZA_NAV=f'<nav class="filters" aria-label="広場へ移動">{nav}</nav>')
    pages["/zukan/"] = zukan_index(quizzes, entries, plazas)
    profiles = {key: read_json(DATA / (key + "-profiles.json")) for key in PROFILE_LABELS}
    plaza_of = {key: plaza for plaza in plazas for key in plaza["quizzes"]}
    for slug, quiz in quizzes.items():
        group = entries[slug]
        pages[quiz_path(slug)] = render_quiz(slug, quiz, group, quizzes, game, js)
        for key, entry in group.items():
            if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", key):
                raise ValueError(f"Invalid entry slug {slug}/{key}")
            if slug in PROFILE_LABELS or entry.length >= MIN_PAGE_LENGTH:
                pages[entry.url(slug)] = individual_page(slug, quiz, entry, group, origin, profiles.get(slug, {}), plaza_of[slug], quizzes)
    common = {"HEADER": (TEMPLATES / "header.html").read_text(encoding="utf-8").strip(),
              "FOOTER": (TEMPLATES / "footer.html").read_text(encoding="utf-8").strip(),
              "CSS": "/assets/park.css?v=" + hashlib.sha256((SITE / "assets/park.css").read_bytes()).hexdigest()[:8],
              **fields}
    # Replace the generated tree together, so shortening a type removes its obsolete stand-alone page.
    with tempfile.TemporaryDirectory(dir=ROOT) as temp:
        stage = Path(temp) / "site"
        shutil.copytree(SITE / "assets", stage / "assets")
        for route, content in pages.items():
            canonical = origin + route
            markup = template(content, CANONICAL=canonical, **common)
            markup = metadata(markup, canonical, origin, publisher)
            if re.search(r"@[A-Z][A-Z0-9_]*@", markup):
                raise ValueError(f"Unexpanded template in {route}")
            filename = route[1:] + ("index.html" if route.endswith("/") else "")
            path = stage / filename
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(markup, encoding="utf-8")
        for name in ["robots.txt", "ads.txt"]:
            source = (SITE / name).read_text(encoding="utf-8")
            (stage / name).write_text(template(source, ORIGIN=origin), encoding="utf-8")
        sitemap = ET.Element("urlset", xmlns="http://www.sitemaps.org/schemas/sitemap/0.9")
        modified = read_json(DATA / "page-modified.json")
        for route in pages:
            if route == "/404.html":
                continue
            # A type first published with its quiz uses that quiz's editorial date.
            parent = route.rsplit("/", 2)[0] + "/"
            stamp = modified[route] if route in modified else modified[parent]
            node = ET.SubElement(sitemap, "url")
            ET.SubElement(node, "loc").text = origin + route
            ET.SubElement(node, "lastmod").text = date.fromisoformat(stamp).isoformat()
        ET.indent(sitemap)
        ET.ElementTree(sitemap).write(stage / "sitemap.xml", encoding="utf-8", xml_declaration=True)
        dist, previous = ROOT / "dist", Path(temp) / "previous"
        if dist.exists():
            dist.rename(previous)
        try:
            stage.rename(dist)
        except OSError:
            if previous.exists():
                previous.rename(dist)
            raise
    print(f"{len(quizzes)} quizzes, {sum(map(len,entries.values()))} entries, {len(pages)-1} indexable pages.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--release", action="store_true", help="Generate final dates and validate public contact information.")
    try:
        build(parser.parse_args().release)
    except ValueError as err:
        parser.exit(2, str(err) + "\n")
