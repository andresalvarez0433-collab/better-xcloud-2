# NovaCloud Beta

NovaCloud is a community modification based on [Better xCloud](https://github.com/redphx/better-xcloud), preserving its upstream features and adding an initial per-game statistics panel and input-device indicator.

## Current beta additions
- Detects the active Xbox Cloud Gaming title.
- Displays connected controller / keyboard / mouse activity.
- Stores counters separately for each game (Fortnite includes a chest counter).
- Counters are manually incremented in this first beta. Automatic recognition of chests, eliminations and deaths from the streamed video is not implemented yet.

## Build
Run the **Build NovaCloud Beta** workflow from the Actions tab. Download the **NovaCloud-Beta** artifact ZIP and install the userscript using Tampermonkey or Violentmonkey on `https://www.xbox.com/play`.

## Upstream and license
This project is based on Better xCloud by redphx and retains its MIT license and copyright notices. NovaCloud is not affiliated with Microsoft or Xbox. See [LICENSE](LICENSE).
