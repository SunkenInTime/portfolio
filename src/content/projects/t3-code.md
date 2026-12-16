---
title: "T3 Code"
tagline: "Maintainer — Windows, snapshots, Git, and server performance"
description: "Maintainer on T3 Code alongside Theo's team — owning Windows reliability, snapshot work, Git bottlenecks, and server performance (30%+ faster, up to 2x in key paths)."
date: 2026-12-01
timeframe: "2026 —"
status: "maintainer · 95+ merged PRs"
image: "/images/t3code-hero.webp"
home: "lead"
rank: 1
color: "blue"
stat: "95+ merged PRs"
note: "maintainer"
blurb: "Windows, snapshots, Git, and server performance"
sites: ["t3.codes"]
---

![T3 Code running on desktop and mobile](/images/t3code-hero.webp)

## About

[T3 Code](https://t3.codes) is the open-source control plane from Theo and the Ping Labs team for running coding agents — Claude Code, Codex, Cursor, OpenCode, Antigravity, and ACP agents — from desktop, web, and mobile, with **89k+ stars** on GitHub.

I work with Theo and the team as a maintainer and de facto **Windows guy** on the codebase, with **95+ merged pull requests** covering server performance, snapshot paths, Windows and WSL reliability, Git worktrees, theming, and mobile/web fixes.

## What I've worked on

- **Snapshots**: Implemented shared per-tick process snapshots for terminal polling ([`#6377`](https://github.com/pingdotgg/t3code/pull/6377)), cutting Windows scan CPU by 91% and wall time by 38.5%, and rewrote bounded thread-snapshot SQLite queries with partial indexes ([`#17029`](https://github.com/pingdotgg/t3code/pull/17029)) to drop median snapshot reads on large threads from **804 ms to 318 ms (>2x faster)** and turn-item queries by over 7x.
- **Windows Git & server performance**: Tracked down and removed major Windows Git and process-spawn bottlenecks — bypassing Git for Windows' `cmd\git.exe` launcher to call the real binary directly ([`#17707`](https://github.com/pingdotgg/t3code/pull/17707), cutting process spawns by **28%** and eliminating a kernel token leak), stopping cached branch PR lookups from spawning redundant git processes ([`#17063`](https://github.com/pingdotgg/t3code/pull/17063), **62% less CPU** and **73% fewer git spawns**), and moving Windows `CreateProcess` launches onto a worker-thread pool ([`#32260`](https://github.com/pingdotgg/t3code/pull/32260)) so antivirus and slow launches stop freezing the RPC thread. Across hot paths, that pushed performance **30%+ faster — and up to 2x faster** under heavy thread counts.
- **Windows & WSL reliability**: Fixed worktree removal hangs and NTFS junction edge cases ([`#15833`](https://github.com/pingdotgg/t3code/pull/15833), [`#21099`](https://github.com/pingdotgg/t3code/pull/21099), [`#34774`](https://github.com/pingdotgg/t3code/pull/34774)), Windows-on-ARM installer hangs ([`#45719`](https://github.com/pingdotgg/t3code/pull/45719)), antivirus file-lock save races ([`#21062`](https://github.com/pingdotgg/t3code/pull/21062)), WSL cold-boot handling ([`#21070`](https://github.com/pingdotgg/t3code/pull/21070)), and Windows path escaping in chat markdown.
- **UI, theming, and Android**: Expanded custom theme CSS hooks across the redesigned interface, cleaned up sidebar and composer layout details, and shipped Android improvements including gallery video saves, background share recovery, and activity card updates.

## Links

- [T3 Code](https://t3.codes)
- [Source code](https://github.com/pingdotgg/t3code)
- [Merged pull requests](https://github.com/pingdotgg/t3code/pulls?q=is%3Apr+author%3ASunkenInTime+is%3Amerged)
