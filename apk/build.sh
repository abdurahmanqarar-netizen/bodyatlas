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
# version grows every build so a new APK installs over the old one
VC=${GITHUB_RUN_NUMBER:-1}
sed -i "s/versionCode [0-9]*/versionCode $VC/; s/versionName \"[^\"]*\"/versionName \"1.$VC\"/" android/app/build.gradle
cd android; chmod +x gradlew; ./gradlew assembleRelease --no-daemon -q
BT=$(ls -d $ANDROID_HOME/build-tools/* | sort -V | tail -1)
$BT/zipalign -f -p 4 app/build/outputs/apk/release/app-release-unsigned.apk /tmp/aligned.apk
$BT/apksigner sign --ks $ROOT/apk/nibras.keystore --ks-pass pass:android --ks-key-alias androiddebugkey --key-pass pass:android \
  --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true --min-sdk-version 22 --out $ROOT/al-nibras.apk /tmp/aligned.apk
$BT/apksigner verify --verbose --print-certs $ROOT/al-nibras.apk
$BT/aapt2 dump badging $ROOT/al-nibras.apk | head -5 || true
