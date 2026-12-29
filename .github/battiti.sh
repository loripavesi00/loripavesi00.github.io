#!/usr/bin/env bash
# Il ramo "dati" ha sempre un solo commit, così i giorni vecchi non restano nella storia.
set -euo pipefail
script="$PWD/.github/battiti.mjs" d="$(mktemp -d)"
if git fetch -q --depth 1 origin dati 2>/dev/null; then git archive FETCH_HEAD | tar -x -C "$d"; fi
node "$script" "$d"
node "${script%battiti.mjs}record.mjs" "$d" || echo "Record non aggiornati."
export GIT_INDEX_FILE="$(mktemp -u)"
git --work-tree="$d" add -A -f .
c="$(git -c user.name=battiti -c user.email=battiti@users.noreply.github.com commit-tree "$(git write-tree)" -m 'Battiti cifrati')"
git push -q -f origin "$c:refs/heads/dati"
