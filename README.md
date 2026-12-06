# PickleEngine site

The landing page at <https://pickleengine.littlehelpers.se/>.

PickleEngine is a C++20/CUDA inference engine for Qwen4-35B-A3B (NVFP4) on one
RTX 5090, a research fork of [qwengine](https://github.com/satellitedown/qwengine)
by satellitedown (Apache-2.0). The engine's own repository is not public yet; this
repository holds only the website.

## Layout

- `index.html`, `404.html`: the pages. Static HTML, no JavaScript, no build step,
  no external requests.
- `assets/`: stylesheet, favicon and the social preview image (`og.png`, 1200x630).
- `sources/`: the notes the page was written from. `facts.md` has a list of
  corrections at the top; where it and the page disagree, the page is right.
- `robots.txt`, `sitemap.xml`, `CNAME`, `.nojekyll`: hosting files for GitHub Pages.

## Editing

Open `index.html` in a browser. Pushing to `main` publishes. Every number on the
page must come from a recorded benchmark result or a stated formula; if a number
changes, change it in the hero, the table, the meta description and `og.png`.

## License

Code is MIT, text and images are CC BY 4.0; see `LICENSE`. MIT keeps the markup
and CSS free to reuse, and CC BY lets the text be quoted with credit.
