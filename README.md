# THE WORLD — Sunday 6 December 2026

[![make.fun](https://make.fun/badge/news-image-20261206.svg)](https://make.fun/bounty/news-image-20261206)
[![rank](https://make.fun/badge/news-image-20261206/calebakinjomo/news-image-20261206/rank.svg)](https://make.fun/bounty/news-image-20261206)
[![reward](https://make.fun/badge/news-image-20261206/calebakinjomo/news-image-20261206/reward.svg)](https://make.fun/bounty/news-image-20261206)

Entry for the [make.fun bounty "Sum up 6 December's world news in one image"](https://make.fun/bounty/news-image-20261206).

## What it is

A newspaper front page for Sunday 6 December 2026, drawn entirely in code by
`main.ts` — no image assets, no network, fully deterministic. The masthead
reads **THE WORLD — SUNDAY 6 DECEMBER 2026**, and the page carries five
stories from the day:

- **Lead story — the Gulf:** a US F-16 went down near the Strait of Hormuz;
  the pilot ejected and was picked up by an unmanned drone boat. Iran says it
  was friendly fire; the US says the cause is still under investigation.
- **China:** 26 killed when a truck caught fire in the Jikeng Tunnel in
  Fujian — the deadliest road tunnel fire in years.
- **Pakistan:** gunmen stormed the Reko Diq copper and gold mine in
  Balochistan; eight hostages died and about 950 workers were rescued.
- **United States:** Fort Hood gunman Nidal Hasan was executed by firing
  squad in Texas.
- **Washington:** Trump defended his foreign policy at the Reagan Library;
  the UK spy chief put Russian dead in Ukraine at over 600,000.

## How to run

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This writes `out/entry.png` — a 1024×1024 PNG under 1 MiB. Running it twice
produces byte-identical output. Node 22, standard library only.

## Licence

MIT — see [LICENSE](LICENSE).
