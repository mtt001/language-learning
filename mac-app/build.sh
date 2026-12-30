#!/bin/bash
# 建置並安裝到 ~/Applications（或第一個參數指定的資料夾）。
set -euo pipefail
cd "$(dirname "$0")"
DEST="${1:-$HOME/Applications}"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
APP="$WORK/MT日劇日語學習室.app"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources" "$WORK/AppIcon.iconset"
for s in 16 32 128 256 512; do
  sips -z $s $s ../icons/icon-512.png --out "$WORK/AppIcon.iconset/icon_${s}x${s}.png" >/dev/null
  d=$((s * 2)); [ $d -le 512 ] && sips -z $d $d ../icons/icon-512.png --out "$WORK/AppIcon.iconset/icon_${s}x${s}@2x.png" >/dev/null
done
iconutil -c icns "$WORK/AppIcon.iconset" -o "$APP/Contents/Resources/AppIcon.icns"
cat > "$APP/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>MT日劇日語學習室</string>
  <key>CFBundleDisplayName</key><string>MT日劇日語學習室</string>
  <key>CFBundleIdentifier</key><string>io.github.mtt001.language-learning</string>
  <key>CFBundleExecutable</key><string>LanguageLearning</string>
  <key>CFBundleIconFile</key><string>AppIcon</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>1.3</string>
  <key>CFBundleVersion</key><string>4</string>
  <key>LSMinimumSystemVersion</key><string>12.0</string>
  <key>NSHighResolutionCapable</key><true/>
  <key>WKAppBoundDomains</key><array><string>mtt001.github.io</string></array>
</dict></plist>
PLIST
swiftc -O main.swift -o "$APP/Contents/MacOS/LanguageLearning"
codesign --force --sign - "$APP"
mkdir -p "$DEST"
rm -rf "$DEST/MT日劇日語學習室.app"
ditto "$APP" "$DEST/MT日劇日語學習室.app"
echo "Installed: $DEST/MT日劇日語學習室.app"
