# Build the documentation into docs/book.
build:
    mdbook build

# Build the book and verify its internal links.
check: build
    python3 check-book-links.py book

# Preview the documentation locally with live reload.
serve:
    mdbook serve
