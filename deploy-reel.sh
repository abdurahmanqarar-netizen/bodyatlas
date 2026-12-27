#!/bin/bash
set -e; cd /workspace/work/bodyatlas; B=/workspace/built/sites/88881b36-56e9-46a9-afd5-424985e8ff31; R=nibras/reel
for f in $B/*.js $B/index.html $B/logo-icon.png $B/sfx-pop.mp3 $B/logo-sting.mp3 $B/worldmap-dots.png $B/hark-hero.css; do case $(basename $f) in hark.js|chart.js|datalabels.js|hark-*.js) ;; *) cp $f $R/;; esac; done
perl -pi -e 's#(["\x27])audio/(?!\*)#${1}../audio/#g' $R/index.html $R/*.js
perl -0pi -e 's#<link[^>]*fonts\.(googleapis|gstatic)\.com[^>]*>\s*##g' $R/index.html
for f in $R/*.js; do node --check $f; done; ls $R
