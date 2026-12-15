# Decisions

Append-only. Newest at the bottom. Never edit or delete an entry; if a decision is
reversed, append a new entry saying so.

## 2026-12-15 — Adopted the project-log doc set
**Context:** Work is handed between different AI agents and sessions.
**Choice:** README + AGENTS + DECISIONS + KNOWN_ISSUES + TASKS, versioned snapshots.
**Why:** Prevents re-explaining the project and re-breaking solved problems.
**Cost:** Docs must be updated at the end of every session.

## 2026-12-15 — 源码进 repo，party.html 不进 git
**Context:** 以前线上只有 index.html，源码只在 claude.ai 的 zip 里，容易不见。
**Choice:** `src/`、`test/`、`build.py` 放 repo 根目录；`party.html`（build 产物）、`shots/`、`node_modules/` 进 .gitignore；index.html 只在「上线」时更新。
**Why:** index.html 是线上那份，不能每次 build 就变；源码有了才能重建。
**Reversing this means:** 又要靠 zip 才有源码。
