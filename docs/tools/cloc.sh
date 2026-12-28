#!/usr/bin/env bash
# Lines of implementation and docs, leaving out what is generated, downloaded or vendored.
cd "$(git rev-parse --show-toplevel)" || exit 1

cloc . \
    --fullpath \
    --not-match-d='(^|/)(node_modules|dist|out|coverage|logs|backups|migrations|\.git|\.cache|\.wrangler|private|_source)(/|$)|frontend/grimoire/public|docs/causal/propositions/(img|timeline)' \
    --not-match-f='(bun\.lock|\.eslintcache|\.tsbuildinfo)$' \
    --exclude-lang=JSON,SVG \
    "$@"