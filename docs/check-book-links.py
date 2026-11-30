import argparse
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.anchors = set()
        self.links = []
        self.feed(path.read_text(encoding="utf-8"))
        self.close()

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        if attributes.get("id"):
            self.anchors.add(attributes["id"])
        if tag == "a" and attributes.get("name"):
            self.anchors.add(attributes["name"])
        if tag in ("a", "area") and attributes.get("href"):
            line, _ = self.getpos()
            self.links.append((line, attributes["href"]))


def link_error(book, page, href, pages):
    try:
        url = urlsplit(href.strip())
        if url.scheme or url.netloc:
            return None

        path = unquote(url.path)
        if path.startswith("/"):
            target = book / path.lstrip("/")
        elif path:
            target = page.parent / path
        else:
            target = page
        if target.is_dir():
            target = target / "index.html"
        target = target.resolve()
    except (OSError, RuntimeError, ValueError):
        return "invalid link path"

    if target != book and book not in target.parents:
        return "target is outside the book"
    if not target.is_file():
        return "target file does not exist"

    fragment = unquote(url.fragment)
    if fragment and target in pages and fragment not in pages[target].anchors:
        return f"anchor #{fragment} does not exist"
    return None


def main():
    parser = argparse.ArgumentParser(description="Check links in a rendered mdBook.")
    parser.add_argument("book", type=Path)
    book = parser.parse_args().book.resolve()
    pages = {path: Page(path) for path in sorted(book.rglob("*.html"))}
    if not pages:
        print(f"No HTML pages found in {book}", file=sys.stderr)
        return 1

    failures = 0
    for path, page in pages.items():
        for line, href in page.links:
            error = link_error(book, path, href, pages)
            if error:
                print(f"{path.relative_to(book)}:{line}: {href!r}: {error}", file=sys.stderr)
                failures += 1

    if failures:
        return 1
    print(f"Checked internal links in {len(pages)} HTML pages.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
