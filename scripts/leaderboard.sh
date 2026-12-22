#!/bin/bash
# Creates the Supabase project, loads the tables, and hands the keys to Vercel without showing them.
# Usage: scripts/leaderboard.sh <supabase org id>      Safe to run again if it stops halfway.
set -euo pipefail
cd "$(dirname "$0")/.."
ORG=${1:?Give the Supabase organization id. See: supabase orgs list}
vc() { ${VERCEL:-npx --yes vercel} "$@"; }
# Prints one field of the project named maroonillion, or nothing.
project() { supabase projects list -o json 2>/dev/null | node -e '
  const j = JSON.parse(require("fs").readFileSync(0, "utf8")), p = (j.projects ?? j).find((p) => p.name === "maroonillion" && (p.organization_id ?? process.argv[2]) === process.argv[2]);
  process.stdout.write(String(p?.[process.argv[1]] ?? ""))' "$1" "$ORG"; }
put() { vc env add "$1" production --sensitive --force --yes >/dev/null 2>&1 || { echo "Vercel did not accept $1. Is the folder linked? Try: npx vercel link"; exit 1; }; echo "  $1 saved"; }

REF=$(project ref)
if [ -z "$REF" ]; then
  echo "Creating the Supabase project"
  supabase projects create maroonillion --org-id "$ORG" --region us-east-1 --db-password "$(openssl rand -hex 24)" >/dev/null
  REF=$(project ref)
fi
[ -n "$REF" ] || { echo "No project was created."; exit 1; }

echo "Waiting for it to start (a minute or two)"
for _ in $(seq 60); do [ "$(project status)" = ACTIVE_HEALTHY ] && break; sleep "${PAUSE:-5}"; done
[ "$(project status)" = ACTIVE_HEALTHY ] || { echo "It is still starting. Run this again in a few minutes."; exit 1; }

echo "Loading the tables"
supabase db query --project-ref "$REF" -f supabase/schema.sql >/dev/null

echo "Giving Vercel the keys"
KEY=$(supabase projects api-keys --project-ref "$REF" --reveal -o json 2>/dev/null | node -e '
  const j = JSON.parse(require("fs").readFileSync(0, "utf8")), keys = Array.isArray(j) ? j : j.keys;
  const k = keys.find((k) => k.api_key?.startsWith("sb_secret_") && !/[*·•]/.test(k.api_key)) ?? keys.find((k) => k.name === "service_role");
  process.stdout.write(k?.api_key ?? "")')
[ -n "$KEY" ] || { echo "Could not read the Secret key. Make one under Settings, API Keys, and run this again."; exit 1; }
printf %s "https://$REF.supabase.co" | put SUPABASE_URL
printf %s "$KEY" | put SUPABASE_SERVICE_ROLE_KEY
if [ ! -s .data/preview-link.txt ]; then
  PASS=$(openssl rand -hex 16); mkdir -p .data
  printf %s "$PASS" | put PREVIEW_KEY
  echo "https://maroonillion.vercel.app/preview?key=$PASS" > .data/preview-link.txt
fi

echo "Putting the site up again with the new keys"
vc redeploy maroonillion.vercel.app >/dev/null 2>&1 || { echo "The redeploy failed. Press Redeploy on Vercel, or push any commit."; exit 1; }
echo "Done. Your early access link is in .data/preview-link.txt. Keep it to yourself."
