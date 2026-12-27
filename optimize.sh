#!/bin/bash
# Run after copying fresh builder files into nibras/*. Shares fonts/logo/hark.* at nibras/ root,
# uses subset fonts + quantized logo, registers offline service worker.
set -e
cd /workspace/work/bodyatlas/nibras
cp /workspace/work/bodyatlas/opt/BahijJanna-Bold.woff2 /workspace/work/bodyatlas/opt/BahijJanna-Regular.woff2 /workspace/work/bodyatlas/opt/logo-480.png .
cp /workspace/work/bodyatlas/opt/sw.js .
rm -f logo-240.png
perl -pi -e 's/(["(])logo-240\.png/${1}logo-480.png/g' index.html
for d in poster video rates reel; do
  rm -f $d/BahijJanna-Bold.woff2 $d/BahijJanna-Regular.woff2 $d/logo-480.png $d/hark.css $d/hark.js
  perl -pi -e 's#(["(\x27])(BahijJanna-(?:Bold|Regular)\.woff2|logo-480\.png|hark\.css|hark\.js)#${1}../${2}#g' $d/index.html $d/*.js
done
for f in index.html poster/index.html video/index.html rates/index.html reel/index.html news/index.html; do
  case $f in index.html) sw="sw.js";; *) sw="../sw.js";; esac
  grep -q "serviceWorker.register" $f || perl -0pi -e "s#</body>#<script>if('serviceWorker' in navigator){addEventListener('load',function(){navigator.serviceWorker.register('$sw',{scope:'$( [ $f = index.html ] && echo ./ || echo ../ )'}).catch(function(){})})}</script>\n</body>#" $f
done
# cache-bust local js/css on every deploy (GitHub Pages sends max-age=600)
BV=$(date +%s)
for f in index.html poster/index.html video/index.html rates/index.html reel/index.html news/index.html; do
  perl -pi -e 's#((?:src|href)="(?!https?:|//|data:)[^"?]+\.(?:js|css))(?:\?v=\d+)?"#$1?v='$BV'"#g' $f
done
