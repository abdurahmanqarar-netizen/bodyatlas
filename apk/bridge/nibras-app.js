/* Al-Nibras APK bridge: saves downloads to the phone and shares them (WebView can't use <a download>) */
(function () {
  var C = window.Capacitor; if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  var P = C.Plugins || {}, FS = P.Filesystem, SH = P.Share, TO = P.Toast;
  document.documentElement.classList.add('is-app');
  try { navigator.serviceWorker && navigator.serviceWorker.getRegistrations().then(function (r) { r.forEach(function (x) { x.unregister(); }); }); } catch (e) {}
  function toast(t) { if (TO) TO.show({ text: t, duration: 'long' }); else alert(t); }
  function b64(blob) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result).split(',')[1]); }; r.onerror = rej; r.readAsDataURL(blob); }); }
  function save(blob, name) {
    name = (name || ('alnibras-' + Date.now())).replace(/[^\w.\-]+/g, '_');
    return b64(blob).then(function (data) {
      return FS.writeFile({ path: 'Al-Nibras/' + name, data: data, directory: 'DOCUMENTS', recursive: true })
        .catch(function () { return FS.writeFile({ path: name, data: data, directory: 'CACHE' }); });
    }).then(function (r) {
      toast('خوندي شو: Documents/Al-Nibras/' + name);
      if (SH) SH.share({ title: name, files: [r.uri], dialogTitle: 'شریکول یا ګالري ته' }).catch(function () {});
    }).catch(function (e) { toast('خوندي نه شو: ' + (e && e.message || e)); });
  }
  window.NibrasApp = { save: save };
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[download]');
    if (!a || !a.href) return;
    e.preventDefault(); e.stopImmediatePropagation();
    fetch(a.href).then(function (r) { return r.blob(); }).then(function (b) { save(b, a.getAttribute('download')); });
  }, true);
  var oc = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (this.hasAttribute('download') && this.href) { var a = this; fetch(a.href).then(function (r) { return r.blob(); }).then(function (b) { save(b, a.getAttribute('download')); }); return; }
    return oc.apply(this, arguments);
  };
  if (navigator.share) {
    var os = navigator.share.bind(navigator);
    navigator.share = function (d) { if (d && d.files && d.files.length) return save(d.files[0], d.files[0].name); return os(d); };
  } else {
    navigator.share = function (d) { if (d && d.files && d.files.length) return save(d.files[0], d.files[0].name); return Promise.reject(new Error('no share')); };
  }
  if (!navigator.canShare) navigator.canShare = function (d) { return !!(d && d.files); };
})();
