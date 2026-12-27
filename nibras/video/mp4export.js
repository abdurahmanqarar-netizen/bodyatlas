/* Al-Nibras MP4 exporter: WebCodecs (H.264 + AAC) into a single, non-fragmented MP4 via mp4-muxer.
   Galleries on Android read this as one whole file, unlike MediaRecorder's fragmented MP4. */
(function () {

  /* Android encoders may give chunk.duration = null; mp4-muxer needs a number */
  function nbAddV(mx, c, m, d) { var b = new Uint8Array(c.byteLength); c.copyTo(b); mx.addVideoChunkRaw(b, c.type, Math.max(0, c.timestamp), (c.duration != null && isFinite(c.duration) && c.duration >= 0) ? c.duration : d, m); }
  function nbAddA(mx, c, m, d) { var b = new Uint8Array(c.byteLength); c.copyTo(b); mx.addAudioChunkRaw(b, c.type, Math.max(0, c.timestamp), (c.duration != null && isFinite(c.duration) && c.duration >= 0) ? c.duration : d, m); }
  var AVC = ["avc1.640028", "avc1.4D4028", "avc1.42E028"];

  function available() {
    return !!(window.VideoEncoder && window.AudioEncoder && window.VideoFrame && window.Mp4Muxer);
  }

  /* opts: { canvas, bitrate, audioTrack (MediaStreamTrack or null), sampleRate, channels }
     resolves a session, or null when this device cannot encode H.264 + AAC */
  function prepare(opts) {
    if (!available()) return Promise.resolve(null);
    var cv = opts.canvas, w = cv.width, h = cv.height;
    var canAudioTrack = !!(opts.audioTrack && window.MediaStreamTrackProcessor && window.AudioData);
    var sr = opts.sampleRate || 48000, ch = opts.channels || 2;

    function pickVideo(i) {
      if (i >= AVC.length) return Promise.resolve(null);
      var cfg = { codec: AVC[i], width: w, height: h, bitrate: opts.bitrate, framerate: 30, avc: { format: "avc" } };
      return VideoEncoder.isConfigSupported(cfg).then(function (r) { return r && r.supported ? cfg : pickVideo(i + 1); }, function () { return pickVideo(i + 1); });
    }
    function audioOK() {
      if (!canAudioTrack) return Promise.resolve(false);
      return AudioEncoder.isConfigSupported({ codec: "mp4a.40.2", sampleRate: sr, numberOfChannels: ch, bitrate: 128000 })
        .then(function (r) { return !!(r && r.supported); }, function () { return false; });
    }

    return pickVideo(0).then(function (vcfg) {
      if (!vcfg) return null;
      return audioOK().then(function (aok) {
        /* AAC encoder missing while audio could be captured: let the caller fall back */
        if (canAudioTrack && !aok) return null;
        return makeSession(vcfg, aok, sr, ch, opts, cv);
      });
    });
  }

  function makeSession(vcfg, withAudio, sr, ch, opts, cv) {
    var aTrack = null, reader = null;
    if (withAudio) {
      try { aTrack = opts.audioTrack.clone(); reader = new MediaStreamTrackProcessor({ track: aTrack }).readable.getReader(); }
      catch (e) { if (aTrack) try { aTrack.stop(); } catch (e2) {} aTrack = null; reader = null; withAudio = false; }
    }
    var M = window.Mp4Muxer, target = new M.ArrayBufferTarget(), error = null, done = false;
    var mcfg = { target: target, fastStart: "in-memory", firstTimestampBehavior: "offset",
      video: { codec: "avc", width: vcfg.width, height: vcfg.height, frameRate: 30 } };
    if (withAudio) mcfg.audio = { codec: "aac", numberOfChannels: ch, sampleRate: sr };
    var muxer = new M.Muxer(mcfg);

    var venc = new VideoEncoder({
      output: function (chunk, meta) { if (!done) try { nbAddV(muxer, chunk, meta, 33333); } catch (e) { error = error || e; } },
      error: function (e) { error = error || e; }
    });
    venc.configure(vcfg);

    var aenc = null, live = false, samples = 0, aRate = 0;
    if (withAudio) {
      aenc = new AudioEncoder({
        output: function (chunk, meta) { if (!done) try { nbAddA(muxer, chunk, meta, 21333); } catch (e) { error = error || e; } },
        error: function (e) { error = error || e; }
      });
      pump();
    }

    /* copy an AudioData and stamp it from a running sample count: starts at 0, never goes back */
    function restamp(d) {
      var planar = /planar/.test(d.format), planes = planar ? d.numberOfChannels : 1, sizes = [], total = 0, i;
      for (i = 0; i < planes; i++) { sizes.push(d.allocationSize({ planeIndex: i })); total += sizes[i]; }
      var buf = new Uint8Array(total), off = 0;
      for (i = 0; i < planes; i++) { d.copyTo(buf.subarray(off, off + sizes[i]), { planeIndex: i }); off += sizes[i]; }
      var out = new AudioData({ format: d.format, sampleRate: d.sampleRate, numberOfFrames: d.numberOfFrames,
        numberOfChannels: d.numberOfChannels, timestamp: Math.round((samples / d.sampleRate) * 1e6), data: buf });
      samples += d.numberOfFrames;
      return out;
    }
    function pump() {
      if (!reader) return;
      reader.read().then(function (r) {
        if (r.done || done) { if (r.value) r.value.close(); return; }
        var d = r.value;
        try {
          if (live && !error && aenc.state !== "closed") {
            if (aenc.state === "unconfigured") {
              aRate = d.sampleRate;
              aenc.configure({ codec: "mp4a.40.2", sampleRate: d.sampleRate, numberOfChannels: d.numberOfChannels, bitrate: 128000 });
            }
            if (d.sampleRate === aRate) { var nd = restamp(d); aenc.encode(nd); nd.close(); }
          }
        } catch (e) { error = error || e; }
        d.close();
        pump();
      }, function () {});
    }

    var lastTs = -1, lastKey = -1e9, frames = 0, MIN_GAP = 25000;
    function frame(t) {
      if (!live || done || error || venc.state !== "configured") return;
      var ts = frames === 0 ? 0 : Math.round(t * 1e6);
      if (frames > 0 && ts - lastTs < MIN_GAP) return;      /* ~30 fps at most, strictly increasing */
      if (venc.encodeQueueSize > 8) return;                  /* encoder busy: drop, keep real time */
      var key = frames === 0 || ts - lastKey >= 2e6;
      var vf;
      try {
        vf = new VideoFrame(cv, { timestamp: ts });
        venc.encode(vf, { keyFrame: key });
        frames++; lastTs = ts; if (key) lastKey = ts;
      } catch (e) { error = error || e; }
      if (vf) vf.close();
    }

    function stopAudio() {
      if (reader) { try { reader.cancel(); } catch (e) {} reader = null; }
      if (aTrack) { try { aTrack.stop(); } catch (e) {} aTrack = null; }
    }
    function finish() {
      live = false;
      stopAudio();
      var ps = [venc.flush()];
      if (aenc && aenc.state === "configured") ps.push(aenc.flush());
      return Promise.all(ps).then(function () {
        if (error) throw error;
        if (!frames) throw new Error("no frames");
        muxer.finalize();
        done = true;
        try { venc.close(); } catch (e) {}
        if (aenc) try { aenc.close(); } catch (e) {}
        return new Blob([target.buffer], { type: "video/mp4" });
      }, function (e) { cancel(); throw error || e; });
    }
    function cancel() {
      live = false; done = true;
      stopAudio();
      try { if (venc.state !== "closed") venc.close(); } catch (e) {}
      if (aenc) try { if (aenc.state !== "closed") aenc.close(); } catch (e) {}
    }

    return {
      audio: withAudio,
      begin: function () { live = true; },
      frame: frame,
      finish: finish,
      cancel: cancel
    };
  }

  window.NibrasMP4 = { available: available, prepare: prepare };
})();
