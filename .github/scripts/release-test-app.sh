#!/usr/bin/env bash
# Puts the APK of an Expo build in the GitHub release "preview", the fixed download link of the testers (ADR 0018).
# Usage: release-test-app.sh <build id> <APK URL> <commit>
set -euo pipefail

build_id=$1
apk_url=$2
commit=$3

export GH_REPO=CDV-Ardennes/Sillage
tag=preview
apk=sillage.apk

# The notes hold the id of the build. The same build needs no new upload, and Expo may have deleted its APK since.
if gh release view "$tag" --json body,assets \
  | jq -e --arg id "$build_id" --arg apk "$apk" '(.body | contains($id)) and any(.assets[]; .name == $apk)' > /dev/null; then
  echo "The release already has the APK of the build $build_id."
  exit 0
fi

if [ -z "$apk_url" ]; then
  echo "::error::Expo has no APK for the build $build_id any more: start a new build (ADR 0018)."
  exit 1
fi

dir=$(mktemp -d)
trap 'rm -rf "$dir"' EXIT

curl -fsSL --retry 3 -o "$dir/$apk" "$apk_url"
# An APK is a zip file: refuse an error page or a truncated file.
unzip -tqq "$dir/$apk"

cat > "$dir/notes.md" <<EOF
L’application de test de Sillage, pour les téléphones Android 64 bits.

1. Téléchargez \`$apk\` ci-dessous sur le téléphone, puis ouvrez-le.
2. Android demande l’autorisation d’installer l’application : acceptez.
3. Au premier lancement, attendez quelques secondes, puis fermez et relancez l’application : elle télécharge sa dernière version. Les mises à jour suivantes arrivent de la même façon.

La connexion demande un compte Coupée.

Code natif : $commit. Build Expo : \`$build_id\`.
EOF

if gh release view "$tag" > /dev/null 2>&1; then
  gh release upload "$tag" "$dir/$apk" --clobber
  # The notes come last: when the upload fails, the next run tries again.
  gh release edit "$tag" --notes-file "$dir/notes.md"
else
  gh release create "$tag" "$dir/$apk" --prerelease --target "$commit" \
    --title "Application de test (Android)" --notes-file "$dir/notes.md"
fi
