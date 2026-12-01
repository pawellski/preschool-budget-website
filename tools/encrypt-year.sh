#!/usr/bin/env bash
# Encrypts every JSON file of one data folder (a school year or "birthday")
# into the .enc files the site reads.
# The password is checked against the hash in static/scripts/login.js first,
# so a typo can't produce files nobody can open.
#
# Usage: tools/encrypt-year.sh 2026-27
#        tools/encrypt-year.sh birthday
set -euo pipefail

year="${1:?Usage: $0 <data folder, e.g. 2026-27 or birthday>}"
root="$(cd "$(dirname "$0")/.." && pwd)"
dir="$root/static/data/$year"
[ -d "$dir" ] || { echo "No such folder: static/data/$year" >&2; exit 1; }

expected_hash="$(sed -n 's/^const VALID_HASH = "\([0-9a-f]*\)".*/\1/p' "$root/static/scripts/login.js")"
[ -n "$expected_hash" ] || { echo "Could not read VALID_HASH from login.js" >&2; exit 1; }

read -rsp "Password: " PASS; echo
if [ "$(printf '%s' "$PASS" | sha256sum | cut -d' ' -f1)" != "$expected_hash" ]; then
    echo "Wrong password (does not match login.js). Nothing was encrypted." >&2
    exit 1
fi
export PASS

shopt -s nullglob
files=("$dir"/*.json)
[ ${#files[@]} -gt 0 ] || { echo "No .json files in static/data/$year" >&2; exit 1; }

for json in "${files[@]}"; do
    openssl enc -aes-256-cbc -salt -pbkdf2 -iter 10000 -base64 \
        -in "$json" -out "${json%.json}.enc" -pass env:PASS
    echo "encrypted: static/data/$year/$(basename "${json%.json}.enc")"
done
