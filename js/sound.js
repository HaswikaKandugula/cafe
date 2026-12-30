/* Makes a rough impression of how loud a cafe is: a murmur and a few cups. No recording is used. */
(function (root) {
  let ctx = null, timer = 0;
  function stop() { clearTimeout(timer); if (ctx) ctx.close(); ctx = null; }
  function play(quiet) {
    stop();
    const Audio = root.AudioContext || root.webkitAudioContext;
    if (!Audio) return false;
    ctx = new Audio();
    const loud = (6 - quiet) / 5, out = ctx.createGain();
    out.gain.setValueAtTime(0, ctx.currentTime); out.gain.linearRampToValueAtTime(0.06 + loud * 0.34, ctx.currentTime + 1); out.connect(ctx.destination);
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), d = buffer.getChannelData(0);
    let last = 0; for (let i = 0; i < d.length; i++) { last = (last + 0.03 * (Math.random() * 2 - 1)) / 1.03; d[i] = last * 6; }
    for (const [freq, speed] of [[260, 0.7], [520, 1.1], [900, 1.7]]) {
      const src = ctx.createBufferSource(), band = ctx.createBiquadFilter(), g = ctx.createGain(), wave = ctx.createOscillator(), depth = ctx.createGain();
      src.buffer = buffer; src.loop = true; band.type = "bandpass"; band.frequency.value = freq; band.Q.value = 1.4; g.gain.value = 0.7;
      wave.frequency.value = speed; depth.gain.value = 0.3; wave.connect(depth).connect(g.gain);
      src.connect(band).connect(g).connect(out); src.start(0, Math.random() * 3); wave.start();
    }
    const clink = () => {
      if (!ctx) return;
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
      o.frequency.value = 1900 + Math.random() * 1600; g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
      o.connect(g).connect(out); o.start(t); o.stop(t + 0.3);
      timer = setTimeout(clink, 400 + Math.random() * 5200 * (1.2 - loud));
    };
    timer = setTimeout(clink, 700);
    return true;
  }
  root.CafeSound = { play, stop };
})(this);
