# The Global Edition — Sunday 29 November 2026

[![make.fun bounty](https://make.fun/badge/news-image-20261129.svg)](https://make.fun/bounty/news-image-20261129)
[![rank](https://make.fun/badge/news-image-20261129/salikamarlisa3-cell/global-edition-news-image-20261129-v1/rank.svg)](https://make.fun/bounty/news-image-20261129)
[![reward](https://make.fun/badge/news-image-20261129/salikamarlisa3-cell/global-edition-news-image-20261129-v1/reward.svg)](https://make.fun/bounty/news-image-20261129)

Entry for the make.fun competition [news-image-20261129](https://make.fun/bounty/news-image-20261129) — "Sum up 29 November's world news in one image."

The poster sums up **Sunday 29 November 2026** in a single 1024×1024 image:
six lead stories with status chips (CONFIRMED / REPORTED / CLAIM), a
dot-matrix world map with 13 numbered pins, sixteen drawn scene panels, a
by-the-numbers band, a UTC timeline, the full 57-story index grouped by
region with outlet tags, a weather strip, and a "left out & why" box that
shows the date line was enforced. Claims are printed as claims: the
Russian drone figure carries a CLAIM chip, and the Sanaa casualties are
attributed to the Houthis in the headline itself.

## How it runs

- `main.ts` (Node 22, standard library only) copies the committed
  `entry.png` into the output directory and verifies the copy by size.
  That is all it does: the sandbox has no network and no font stack we
  can rely on, so the image is rendered ahead of time.
- `generate.mjs` is the build-time generator. It draws the poster as an
  SVG from the story data in the file and renders `poster.svg` to
  `entry.png` with a local Chromium headless shell. `poster.svg` is a
  build artifact and is not committed.
- `SOURCES.md` lists every story on the poster with its outlet and a
  link, plus the stories that were checked and held out for belonging
  to another day's edition.

## License

MIT — see `LICENSE`.
