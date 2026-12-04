// Ukur responsivitas server selama window backup (boot+45s).
// Sebelum fix: spike ribuan ms saat backup. Sesudah: tetap belasan ms.
(async () => {
  console.log('tunggu deploy + boot (~100s)...');
  await new Promise(r => setTimeout(r, 100000));
  const samples = [];
  const t0 = Date.now();
  // sampling 90 detik — pasti kena window backup di boot+45s
  while (Date.now() - t0 < 90000) {
    const s = Date.now();
    try {
      await fetch('http://127.0.0.1:3000/manifest.json', { signal: AbortSignal.timeout(8000) });
      samples.push(Date.now() - s);
    } catch { samples.push(9999); }
    await new Promise(r => setTimeout(r, 400));
  }
  const max = Math.max(...samples);
  const avg = Math.round(samples.reduce((a, b) => a + b, 0) / samples.length);
  const spikes = samples.filter(x => x > 500).length;
  console.log(`responsivitas selama window backup: avg ${avg}ms, max ${max}ms, spike>500ms: ${spikes}`);
  console.log(max < 500 ? '✓ FREEZE HILANG — server tetap responsif saat backup' : '✗ masih freeze — investigasi lagi');
  process.exit(0);
})();
