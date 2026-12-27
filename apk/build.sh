#!/bin/bash
# Runs inside GitHub Actions: builds the Al-Nibras APK from nibras/
set -e
ROOT=$(pwd); W=$RUNNER_TEMP/app; rm -rf $W; mkdir -p $W; cd $W
npm init -y >/dev/null
npm i --silent @capacitor/core@6 @capacitor/cli@6 @capacitor/android@6 @capacitor/filesystem@6 @capacitor/share@6 @capacitor/toast@6
cp $ROOT/apk/capacitor.config.json .
mkdir www; cp -r $ROOT/nibras/. www/
cp node_modules/@capacitor/core/dist/capacitor.js www/capacitor.js 2>/dev/null || true
cp $ROOT/apk/bridge/nibras-app.js www/nibras-app.js
# live rates from the web when online, bundled copy offline
find www -name '*.js' -o -name '*.html' | xargs sed -i 's#"\.\./data/rates\.json"#"https://abdurahmanqarar-netizen.github.io/bodyatlas/nibras/data/rates.json"#g'
for f in $(find www -name index.html); do
  d=$(dirname ${f#www/}); pre=""; [ "$d" != "." ] && pre="../"
  sed -i "s#</head>#<script src=\"${pre}nibras-app.js\"></script></head>#" $f
done
npx cap add android
npx cap sync android
R=android/app/src/main/res
for n in mdpi hdpi xhdpi xxhdpi xxxhdpi; do
  cp $ROOT/apk/icons/$n.png $R/mipmap-$n/ic_launcher.png
  cp $ROOT/apk/icons/$n-round.png $R/mipmap-$n/ic_launcher_round.png
  cp $ROOT/apk/icons/$n.png $R/mipmap-$n/ic_launcher_foreground.png
done
rm -rf $R/mipmap-anydpi-v26
mkdir -p ~/.android; cp $ROOT/apk/nibras.keystore ~/.android/debug.keystore
cd android; chmod +x gradlew; ./gradlew assembleDebug --no-daemon -q
cp app/build/outputs/apk/debug/app-debug.apk $ROOT/al-nibras.apk
