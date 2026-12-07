// Mengubah data "alignment" ElevenLabs (waktu per karakter) menjadi:
// - daftar kata dengan waktu mulai/selesai (untuk subtitle kata per kata)
// - waktu mulai/selesai setiap adegan
const bersih = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9à-ÿ]/gi, '');

function kataDariAlignment(al) {
  const ch = al.characters || [];
  const st = al.character_start_times_seconds || [];
  const en = al.character_end_times_seconds || [];
  const words = [];
  let cur = null;
  for (let i = 0; i < ch.length; i++) {
    const c = ch[i];
    if (/\s/.test(c)) {
      if (cur) { words.push(cur); cur = null; }
      continue;
    }
    if (!cur) cur = { t: '', s: st[i] || 0, e: en[i] || 0, i0: i, i1: i };
    cur.t += c;
    cur.e = en[i] || cur.e;
    cur.i1 = i;
  }
  if (cur) words.push(cur);
  return words;
}

function susunTimeline(scenes, alignment) {
  const narasi = scenes.map((s) => String(s.narasi || '').trim());
  const words = kataDariAlignment(alignment || {});
  if (!words.length) throw new Error('Alignment kosong dari ElevenLabs');
  const durasi = words[words.length - 1].e + 0.9;

  // posisi karakter awal tiap adegan pada teks gabungan
  const offsets = [];
  let pos = 0;
  for (const n of narasi) { offsets.push(pos); pos += n.length + 1; }
  const totalChar = (alignment.characters || []).length;
  const cocok = Math.abs(totalChar - (pos - 1)) <= 3;

  // jumlah kata per adegan (cadangan bila karakter tidak cocok)
  const jumlahKata = narasi.map((n) => n.split(/\s+/).filter(Boolean).length);

  const mulai = [];
  if (cocok) {
    for (const o of offsets) {
      const w = words.find((x) => x.i0 >= o) || words[words.length - 1];
      mulai.push(w.s);
    }
  } else {
    let idx = 0;
    for (const k of jumlahKata) { mulai.push((words[Math.min(idx, words.length - 1)] || {}).s || 0); idx += k; }
  }
  mulai[0] = 0;

  // tandai kata penting per adegan
  const out = scenes.map((s, i) => ({
    ...s,
    mulai: mulai[i],
    selesai: i + 1 < scenes.length ? mulai[i + 1] : durasi,
  }));
  const pentingPerAdegan = scenes.map((s) => new Set((s.kata_penting || []).map(bersih).filter(Boolean)));
  const hasilKata = words.map((w) => {
    let adegan = 0;
    for (let i = 0; i < out.length; i++) if (w.s >= out[i].mulai - 0.01) adegan = i;
    return { t: w.t.replace(/\*/g, ''), s: Math.round(w.s * 1000) / 1000, e: Math.round(w.e * 1000) / 1000, emph: pentingPerAdegan[adegan].has(bersih(w.t)) };
  });
  return { durasi, scenes: out, words: hasilKata };
}

module.exports = { susunTimeline, kataDariAlignment };
