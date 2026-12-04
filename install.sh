#!/bin/bash
# Builds Blinders, signs it with your Apple Development certificate so Safari
# keeps it after a restart, and installs it to /Applications.
set -euo pipefail
cd "$(dirname "$0")"

ID=$(security find-identity -v -p codesigning | grep "Apple Development" | head -1 | awk '{print $2}' || true)
if [ -z "$ID" ]; then
  echo "No Apple Development certificate found."
  echo "In Xcode: Settings, Accounts, add your Apple ID. Then Manage Certificates, +, Apple Development."
  echo "Run this script again after that."
  exit 1
fi

xcodebuild -project Blinders.xcodeproj -scheme Blinders -configuration Release \
  -derivedDataPath build build \
  CODE_SIGN_STYLE=Manual CODE_SIGN_IDENTITY=- DEVELOPMENT_TEAM= PROVISIONING_PROFILE_SPECIFIER= \
  | tail -3

APP="build/Build/Products/Release/Blinders.app"
codesign --force --options runtime --timestamp=none \
  --entitlements "Blinders Extension/Blinders_Extension.entitlements" \
  --sign "$ID" "$APP/Contents/PlugIns/Blinders Extension.appex"
codesign --force --options runtime --timestamp=none \
  --entitlements "Blinders/Blinders.entitlements" \
  --sign "$ID" "$APP"

rm -rf /Applications/Blinders.app
cp -R "$APP" /Applications/Blinders.app
rm -rf build
codesign -dv --verbose=2 /Applications/Blinders.app 2>&1 | grep -E "Authority=Apple Development|TeamIdentifier"
open /Applications/Blinders.app
echo "Installed. Quit and reopen Safari, then turn on Blinders in Settings, Extensions."
