# Plum Dial Gust

[![make.fun · boost-x-daily-20261223-2000](https://make.fun/badge/boost-x-daily-20261223-2000.svg)](https://make.fun/bounty/boost-x-daily-20261223-2000?utm_source=github&utm_medium=readme&utm_campaign=boost-x-daily-20261223-2000)
[![rank](https://make.fun/badge/boost-x-daily-20261223-2000/akbar9696/boost-x-daily-20261223-2000/rank.svg)](https://make.fun/bounty/boost-x-daily-20261223-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=boost-x-daily-20261223-2000)
[![reward](https://make.fun/badge/boost-x-daily-20261223-2000/akbar9696/boost-x-daily-20261223-2000/reward.svg)](https://make.fun/bounty/boost-x-daily-20261223-2000?utm_source=github&utm_medium=readme&utm_campaign=boost-x-daily-20261223-2000)

Entry for the make.fun bounty
[Boost make.fun's newest posts on X](https://make.fun/bounty/boost-x-daily-20261223-2000)
(`boost-x-daily-20261223-2000`, pot $100, top 50 paid, opens
2026-12-23 20:00 UTC, deadline 2026-12-24 20:00 UTC).

Four quote posts from one public X account, each answering a different
post from @makefunai's pool (floor post 2134386836470653401), each carrying
the bounty link, a @makefunai tag and the entrant's play code, with a like on
every answered post. `POSTS.json` names the post addresses; `main.ts`
validates that list (one account, distinct ids, never the house account,
at most four) and writes it, sorted by id, to the output directory.
Node 22, standard library only, no network.

Run locally:

```sh
mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed; see `LICENSE`.
