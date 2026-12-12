(() => {
  const root = document.getElementById('landing');
  if (!root || !window.ScrollCraft) return;
  ScrollCraft.mount(root, { lerp: 0.2 });

  const clamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x;
  const smooth = x => { x = clamp01(x); return x * x * (3 - 2 * x); };
  const progressOf = act => parseFloat(getComputedStyle(act).getPropertyValue('--sc-p')) || 0;
  const crosses = [...document.querySelectorAll('.cross')];
  const mergeAct = document.querySelector('.act-merge');
  const mhL = document.querySelector('.mh-left');
  const mhR = document.querySelector('.mh-right');
  const seam = document.querySelector('.mergeseam');
  const zig = document.querySelector('.stitchline .zig');
  const finalCouple = document.querySelector('.finalcouple');
  const minis = [...document.querySelectorAll('.mergehalf .mini')];

  function frame() {
    const vw = innerWidth, vh = innerHeight;
    for (const el of crosses) {
      const act = el.closest('[data-sc-act]');
      if (!act) continue;
      const p = clamp01(progressOf(act));
      const [x0 = 0, x1 = 0, y0 = 0, y1 = 0, spin = 0] = el.dataset.cross.split(',').map(Number);
      const x = (x0 + (x1 - x0) * p) * vw / 100;
      const y = (y0 + (y1 - y0) * p) * vh / 100;
      const rot = spin * Math.sin(p * Math.PI);
      el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${rot.toFixed(2)}deg)`;
    }

    if (mergeAct && mhL && mhR) {
      const p = clamp01(progressOf(mergeAct));
      const mp = smooth((p - 0.12) / 0.58);
      const gap = (1 - mp) * 7.5;
      mhL.style.transform = `translate3d(${(-gap).toFixed(3)}vw,0,0)`;
      mhR.style.transform = `translate3d(${gap.toFixed(3)}vw,0,0)`;
      const seamVis = 0.72 * (1 - smooth((p - 0.46) / 0.18));
      seam.style.opacity = seamVis.toFixed(3);
      zig.style.strokeDashoffset = (100 * (1 - clamp01((p - 0.16) / 0.58))).toFixed(2);
      zig.style.opacity = (1 - smooth((p - 0.66) / 0.18)).toFixed(3);
      const fp = smooth((p - 0.48) / 0.26);
      finalCouple.style.opacity = fp.toFixed(3);
      finalCouple.style.transform = `translateX(-50%) scale(${(0.82 + fp * 0.18).toFixed(3)})`;
      const miniVis = 1 - smooth((p - 0.5) / 0.2);
      for (const m of minis) m.style.opacity = miniVis.toFixed(3);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
