// Server render SEURO: menerima perintah dari n8n, merender video/carousel dengan Remotion,
// lalu menyajikan hasilnya lewat URL publik (dipakai Instagram & Telegram).
const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { bundle } = require('@remotion/bundler');
const { selectComposition, renderMedia, renderStill } = require('@remotion/renderer');
const { susunTimeline } = require('./timeline');

const PORT = 3000;
const KEY = process.env.RENDER_KEY || '';
const PUBLIC_URL = (process.env.PUBLIC_URL || '').replace(/\/$/, '');
const SIMPAN_HARI = Number(process.env.SIMPAN_HARI || 10);
const DATA = '/data';
const JOBS = path.join(DATA, 'jobs');
const ASSETS = path.join(DATA, 'assets');
const LOCAL = `http://127.0.0.1:${PORT}/files`;
const FOLDER_ASET = ['maskot', 'musik/fakta', 'musik/ai'];
const LOTTIE_DIR = path.join(ASSETS, 'lottie');
const CONFIG = path.join(DATA, 'config.json');
const bacaConfig = () => { try { return JSON.parse(fs.readFileSync(CONFIG, 'utf8')); } catch (e) { return {}; } };
const simpanConfig = (c) => fs.writeFileSync(CONFIG, JSON.stringify({ ...bacaConfig(), ...c }));

if (!KEY || KEY.startsWith('GANTI')) {
  console.error('RENDER_KEY belum diisi di file .env');
  process.exit(1);
}

// ---------- persiapan folder & aset awal ----------
for (const f of FOLDER_ASET) fs.mkdirSync(path.join(ASSETS, f), { recursive: true });
fs.mkdirSync(JOBS, { recursive: true });
fs.mkdirSync(LOTTIE_DIR, { recursive: true });
const SEED = path.join(__dirname, '..', 'aset-awal', 'maskot');
if (fs.existsSync(SEED)) {
  for (const file of fs.readdirSync(SEED)) {
    const tujuan = path.join(ASSETS, 'maskot', file);
    if (!fs.existsSync(tujuan)) fs.copyFileSync(path.join(SEED, file), tujuan);
  }
}

const app = express();
app.use(express.json({ limit: '60mb' }));

// Hasil render boleh diakses publik; aset (musik berlisensi) hanya untuk renderer di dalam server.
app.use('/files/jobs', express.static(JOBS, { maxAge: '1h' }));
app.use('/files/assets', (req, res, next) => {
  const ip = req.socket.remoteAddress || '';
  if (ip.includes('127.0.0.1') || ip === '::1') return next();
  return res.status(403).send('Terlarang');
}, express.static(ASSETS));

function cekKunci(req, res, next) {
  const k = req.get('x-api-key') || (req.body && req.body.key) || req.query.key;
  if (k !== KEY) return res.status(401).json({ error: 'Kunci salah' });
  next();
}

// ---------- status pekerjaan ----------
const statusMem = {};
function simpanStatus(id, data) {
  statusMem[id] = { ...(statusMem[id] || {}), ...data, id, diperbarui: new Date().toISOString() };
  try {
    fs.mkdirSync(path.join(JOBS, id), { recursive: true });
    fs.writeFileSync(path.join(JOBS, id, 'status.json'), JSON.stringify(statusMem[id]));
  } catch (e) { /* abaikan */ }
}
function bacaStatus(id) {
  if (statusMem[id]) return statusMem[id];
  try { return JSON.parse(fs.readFileSync(path.join(JOBS, id, 'status.json'), 'utf8')); } catch (e) { return null; }
}
const idValid = (id) => typeof id === 'string' && /^[a-z0-9-]{3,80}$/.test(id);

// ---------- bundle Remotion (sekali saat server menyala) ----------
let bundlePromise = null;
function ambilBundle() {
  if (!bundlePromise) {
    console.log('Menyiapkan bundle Remotion...');
    bundlePromise = bundle({ entryPoint: path.join(__dirname, '..', 'remotion', 'index.js') })
      .then((loc) => { console.log('Bundle siap.'); return loc; })
      .catch((e) => { bundlePromise = null; throw e; });
  }
  return bundlePromise;
}

function pilihMusik(kategori) {
  const urutan = kategori === 'ai' ? ['ai', 'fakta'] : ['fakta', 'ai'];
  for (const k of urutan) {
    const dir = path.join(ASSETS, 'musik', k);
    const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /\.(mp3|wav|m4a)$/i.test(f)) : [];
    if (files.length) return `${LOCAL}/assets/musik/${k}/${encodeURIComponent(files[Math.floor(Math.random() * files.length)])}`;
  }
  return null;
}


// ---------- emoji beranimasi (Noto Animated Emoji, lisensi CC BY 4.0) ----------
const EMOJI_RE = /\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic}|\p{Emoji_Modifier})*/u;
const kodeEmoji = (e) => Array.from(String(e)).map((c) => c.codePointAt(0)).filter((cp) => cp !== 0xfe0f).map((cp) => cp.toString(16)).join('_');
async function siapkanEmoji(e) {
  if (!e) return null;
  const m = String(e).match(EMOJI_RE);
  if (!m) return null;
  const emoji = m[0];
  const kode = kodeEmoji(emoji);
  const file = path.join(LOTTIE_DIR, kode + '.json');
  const tanda = path.join(LOTTIE_DIR, kode + '.tidak-ada');
  if (!fs.existsSync(file) && !fs.existsSync(tanda)) {
    try {
      const r = await fetch(`https://fonts.gstatic.com/s/e/notoemoji/latest/${kode}/lottie.json`);
      if (r.ok) fs.writeFileSync(file, await r.text());
      else fs.writeFileSync(tanda, '');
    } catch (err) { /* internet bermasalah: pakai emoji biasa */ }
  }
  return { e: emoji, src: fs.existsSync(file) ? `${LOCAL}/assets/lottie/${kode}.json` : null };
}
async function lengkapiVisual(scenes) {
  const out = [];
  for (const s of scenes) {
    const daftar = [...(Array.isArray(s.emojis) ? s.emojis : []), s.emoji].filter(Boolean).slice(0, 3);
    const visual = [];
    for (const e of daftar) { const v = await siapkanEmoji(e); if (v) visual.push(v); }
    let poinVisual = null;
    if (Array.isArray(s.poin)) {
      poinVisual = [];
      for (const p of s.poin.slice(0, 4)) {
        const v = await siapkanEmoji(p);
        const teks = String(p).replace(new RegExp('^\\s*' + EMOJI_RE.source, 'u'), '').trim();
        poinVisual.push({ ...(v || {}), teks });
      }
    }
    out.push({ ...s, visual, poinVisual });
  }
  return out;
}


// ---------- gambar AI per adegan (Replicate, FLUX Schnell) ----------
const GAYA_GAMBAR = ', 3D cartoon illustration, Pixar-like stylized render, soft studio lighting, warm cream and pastel palette, clean simple background, cozy, high detail, vertical 9:16 composition, main subject centered in the middle, no text, no letters, no words, no watermark';
async function buatGambar(prompt, tujuan) {
  const token = bacaConfig().replicateToken;
  if (!token || !prompt) return false;
  const model = bacaConfig().replicateModel || 'black-forest-labs/flux-schnell';
  const r = await fetch(`https://api.replicate.com/v1/models/${model}/predictions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Prefer: 'wait=60' },
    body: JSON.stringify({ input: { prompt: String(prompt).slice(0, 600) + GAYA_GAMBAR, aspect_ratio: '9:16', output_format: 'jpg', output_quality: 90, num_outputs: 1 } }),
  });
  let j = await r.json();
  if (!r.ok) throw new Error('Replicate: ' + (j.detail || j.title || r.status));
  for (let i = 0; i < 30 && !['succeeded', 'failed', 'canceled'].includes(j.status); i++) {
    await new Promise((ok) => setTimeout(ok, 2000));
    j = await (await fetch(j.urls.get, { headers: { Authorization: `Bearer ${token}` } })).json();
  }
  const url = Array.isArray(j.output) ? j.output[0] : j.output;
  if (j.status !== 'succeeded' || !url) throw new Error('Replicate gagal: ' + (j.error || j.status));
  const img = await fetch(url);
  fs.writeFileSync(tujuan, Buffer.from(await img.arrayBuffer()));
  return true;
}
async function lengkapiGambar(scenes, id) {
  if (!bacaConfig().replicateToken) return { scenes, catatan: 'Token Replicate belum diisi: tanpa gambar AI' };
  const dir = path.join(JOBS, id);
  const catatan = [];
  const hasil = await Promise.all(scenes.map(async (s, i) => {
    const prompt = s.gambar || s.gambar_prompt;
    if (!prompt) return s;
    const nama = `adegan-${i + 1}.jpg`;
    try {
      if (await buatGambar(prompt, path.join(dir, nama))) return { ...s, gambarUrl: `${LOCAL}/jobs/${id}/${nama}` };
    } catch (e) { catatan.push(`adegan ${i + 1}: ${e.message}`); }
    return s;
  }));
  return { scenes: hasil, catatan: catatan.join('; ') };
}

// ---------- antrian render (satu per satu) ----------
const antrian = [];
let sibuk = false;
function tambahAntrian(job) {
  simpanStatus(job.id, { status: 'queued', progress: 0, jenis: job.jenis });
  antrian.push(job);
  jalankan();
}
async function jalankan() {
  if (sibuk) return;
  const job = antrian.shift();
  if (!job) return;
  sibuk = true;
  try {
    simpanStatus(job.id, { status: 'rendering', progress: 0 });
    const hasil = job.jenis === 'reel' ? await renderReel(job) : await renderCarousel(job);
    simpanStatus(job.id, { status: 'done', progress: 1, ...hasil });
    console.log(`Selesai: ${job.id}`);
  } catch (e) {
    console.error(`Gagal: ${job.id}`, e);
    simpanStatus(job.id, { status: 'error', message: String((e && e.message) || e).slice(0, 800) });
  } finally {
    sibuk = false;
    jalankan();
  }
}

async function renderReel(job) {
  const d = job.data;
  const dir = path.join(JOBS, job.id);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'voice.mp3'), Buffer.from(d.voiceBase64, 'base64'));

  const tl = susunTimeline(d.scenes, d.alignment);
  tl.scenes = await lengkapiVisual(tl.scenes);
  const g = await lengkapiGambar(tl.scenes, job.id);
  tl.scenes = g.scenes;
  if (g.catatan) console.log('Gambar AI:', g.catatan);
  const props = {
    durasi: tl.durasi,
    voiceUrl: `${LOCAL}/jobs/${job.id}/voice.mp3`,
    musicUrl: pilihMusik(d.kategori_musik),
    hookVideoUrl: d.hookVideoUrl || null,
    seri: d.seri || { label: 'SEURO', warna: '#FFD43B' },
    judul: d.judul || '',
    scenes: tl.scenes,
    words: tl.words,
    assetBase: `${LOCAL}/assets`,
  };
  const serveUrl = await ambilBundle();
  const comp = await selectComposition({ serveUrl, id: 'Reel', inputProps: props });
  const videoPath = path.join(dir, 'video.mp4');
  await renderMedia({
    composition: comp, serveUrl, codec: 'h264', outputLocation: videoPath, inputProps: props,
    crf: 20, concurrency: 2,
    onProgress: ({ progress }) => { statusMem[job.id] = { ...statusMem[job.id], progress: Math.round(progress * 100) / 100 }; },
  });

  const coverProps = { seri: props.seri, judul: d.judul || '', pose: d.pose_cover || 'berpikir', assetBase: props.assetBase };
  const coverComp = await selectComposition({ serveUrl, id: 'Cover', inputProps: coverProps });
  await renderStill({ composition: coverComp, serveUrl, output: path.join(dir, 'cover.jpg'), inputProps: coverProps, imageFormat: 'jpeg', jpegQuality: 92 });

  return {
    videoUrl: `${PUBLIC_URL}/files/jobs/${job.id}/video.mp4`,
    coverUrl: `${PUBLIC_URL}/files/jobs/${job.id}/cover.jpg`,
    durasi: Math.round(tl.durasi),
    gambar_ai: tl.scenes.filter((x) => x.gambarUrl).length,
    catatan_gambar: g.catatan || '',
  };
}

async function renderCarousel(job) {
  const d = job.data;
  const dir = path.join(JOBS, job.id);
  fs.mkdirSync(dir, { recursive: true });
  const serveUrl = await ambilBundle();
  const slides = (d.slides || []).slice(0, 10);
  const urls = [];
  for (let i = 0; i < slides.length; i++) {
    const props = { ...slides[i], seri: d.seri, index: i + 1, total: slides.length, assetBase: `${LOCAL}/assets` };
    const comp = await selectComposition({ serveUrl, id: 'Slide', inputProps: props });
    const nama = `slide-${String(i + 1).padStart(2, '0')}.jpg`;
    await renderStill({ composition: comp, serveUrl, output: path.join(dir, nama), inputProps: props, imageFormat: 'jpeg', jpegQuality: 92 });
    urls.push(`${PUBLIC_URL}/files/jobs/${job.id}/${nama}`);
    statusMem[job.id] = { ...statusMem[job.id], progress: (i + 1) / slides.length };
  }
  return { slideUrls: urls, jumlah: urls.length };
}

// ---------- endpoint ----------
app.get('/health', (req, res) => {
  const hitung = (f) => { try { return fs.readdirSync(path.join(ASSETS, f)).length; } catch (e) { return 0; } };
  res.json({ ok: true, antrian: antrian.length, sibuk, replicate: !!bacaConfig().replicateToken, aset: { maskot: hitung('maskot'), musik_fakta: hitung('musik/fakta'), musik_ai: hitung('musik/ai') } });
});

app.post('/render/reel', cekKunci, (req, res) => {
  const d = req.body || {};
  if (!idValid(d.id)) return res.status(400).json({ error: 'id tidak valid (huruf kecil, angka, strip)' });
  if (!d.voiceBase64 || !d.alignment || !Array.isArray(d.scenes) || !d.scenes.length) {
    return res.status(400).json({ error: 'voiceBase64, alignment, dan scenes wajib diisi' });
  }
  tambahAntrian({ id: d.id, jenis: 'reel', data: d });
  res.json({ id: d.id, status: 'queued' });
});

app.post('/render/carousel', cekKunci, (req, res) => {
  const d = req.body || {};
  if (!idValid(d.id)) return res.status(400).json({ error: 'id tidak valid' });
  if (!Array.isArray(d.slides) || !d.slides.length) return res.status(400).json({ error: 'slides wajib diisi' });
  tambahAntrian({ id: d.id, jenis: 'carousel', data: d });
  res.json({ id: d.id, status: 'queued' });
});

app.get('/status/:id', cekKunci, (req, res) => {
  const s = bacaStatus(req.params.id);
  if (!s) return res.status(404).json({ status: 'unknown' });
  res.json(s);
});

// ---------- halaman admin untuk upload musik & maskot dari browser ----------
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 40 * 1024 * 1024, files: 40 } });
app.get('/admin', (req, res) => {
  res.type('html').send(`<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Admin Aset SEURO</title><style>body{font:16px system-ui;background:#FAF7F2;color:#16161A;max-width:640px;margin:40px auto;padding:0 16px}
h1{font-size:28px}label{display:block;margin:14px 0 6px;font-weight:700}input,select,button{font:inherit;padding:10px;border-radius:10px;border:1.5px solid #ccc;width:100%}
button{background:#16161A;color:#fff;border:0;margin-top:18px;cursor:pointer}#hasil{margin-top:20px;white-space:pre-wrap;background:#fff;padding:14px;border-radius:10px}</style></head>
<body><h1>Upload aset SEURO</h1><p>Musik fakta untuk seri Kok Bisa? dan Ternyata..., musik AI untuk seri AI Kit dan Coba Ini.</p>
<form id="f"><label>Kunci server (RENDER_KEY)</label><input name="key" type="password" required>
<label>Folder tujuan</label><select name="folder"><option value="musik/fakta">Musik fakta</option><option value="musik/ai">Musik AI</option><option value="maskot">Maskot (PNG)</option></select>
<label>Pilih file (boleh banyak sekaligus)</label><input name="files" type="file" multiple required>
<button>Upload</button></form><div id="hasil"></div>
<h1 style="margin-top:44px">Gambar AI (Replicate)</h1><p>Tempel API token Replicate (diawali r8_). Kosongkan lalu simpan untuk mematikan gambar AI.</p>
<form id="g"><label>Kunci server (RENDER_KEY)</label><input name="key" type="password" required>
<label>Token Replicate</label><input name="token" type="password" placeholder="r8_...">
<button>Simpan token</button></form><div id="hasil2"></div>
<script>document.getElementById('f').onsubmit=async e=>{e.preventDefault();const h=document.getElementById('hasil');h.textContent='Mengunggah...';
const r=await fetch('/admin/upload',{method:'POST',body:new FormData(e.target)});h.textContent=JSON.stringify(await r.json(),null,2)};
document.getElementById('g').onsubmit=async e=>{e.preventDefault();const h=document.getElementById('hasil2');h.textContent='Menyimpan...';
const r=await fetch('/admin/config',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});h.textContent=JSON.stringify(await r.json(),null,2)}</script></body></html>`);
});

app.post('/admin/config', async (req, res) => {
  if ((req.body && req.body.key) !== KEY) return res.status(401).json({ error: 'Kunci salah' });
  const token = String(req.body.token || '').trim();
  if (!token) { simpanConfig({ replicateToken: '' }); return res.json({ ok: true, pesan: 'Gambar AI dimatikan' }); }
  try {
    const r = await fetch('https://api.replicate.com/v1/account', { headers: { Authorization: `Bearer ${token}` } });
    const j = await r.json();
    if (!r.ok) return res.status(400).json({ error: 'Token ditolak Replicate', detail: j.detail || r.status });
    simpanConfig({ replicateToken: token });
    res.json({ ok: true, pesan: 'Token tersimpan', akun: j.username || j.name });
  } catch (e) { res.status(500).json({ error: String(e.message || e) }); }
});

app.post('/admin/upload', upload.array('files', 40), (req, res) => {
  if ((req.body && req.body.key) !== KEY) return res.status(401).json({ error: 'Kunci salah' });
  const folder = req.body.folder;
  if (!FOLDER_ASET.includes(folder)) return res.status(400).json({ error: 'Folder tidak dikenal' });
  const tersimpan = [];
  for (const f of req.files || []) {
    const nama = path.basename(f.originalname).replace(/[^a-zA-Z0-9._-]/g, '-');
    fs.writeFileSync(path.join(ASSETS, folder, nama), f.buffer);
    tersimpan.push(nama);
  }
  const isi = fs.readdirSync(path.join(ASSETS, folder));
  res.json({ ok: true, folder, tersimpan, total_di_folder: isi.length });
});

app.get('/admin/daftar', cekKunci, (req, res) => {
  const out = {};
  for (const f of FOLDER_ASET) out[f] = fs.readdirSync(path.join(ASSETS, f));
  res.json(out);
});

// ---------- bersih-bersih file lama ----------
function bersihkan() {
  const batas = Date.now() - SIMPAN_HARI * 24 * 3600 * 1000;
  for (const id of fs.readdirSync(JOBS)) {
    const p = path.join(JOBS, id);
    try { if (fs.statSync(p).mtimeMs < batas) fs.rmSync(p, { recursive: true, force: true }); } catch (e) { /* abaikan */ }
  }
}
setInterval(bersihkan, 6 * 3600 * 1000);

app.listen(PORT, () => {
  console.log(`Server render SEURO jalan di port ${PORT}`);
  ambilBundle().catch((e) => console.error('Bundle gagal:', e));
});
