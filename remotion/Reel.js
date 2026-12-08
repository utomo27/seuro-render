import React, { useEffect, useMemo, useState } from 'react';
import {
  AbsoluteFill, Sequence, Audio, OffthreadVideo, Img, useCurrentFrame, useVideoConfig, interpolate, spring,
  delayRender, continueRender, Easing,
} from 'remotion';
import { Lottie } from '@remotion/lottie';
import { h, C, FONT, Marked, cardStyle, Maskot, fit, inkOn, plain } from './theme.js';

/*
  Gaya "dunia SEURO" (ATM dari video referensi):
  - Visual penuh layar: satu dunia panjang dengan lantai berperspektif; kamera berjalan dari satu "pos" ke pos berikutnya tiap adegan.
  - Header kiri atas: titik progres + label kecil huruf kapital, judul tebal dengan kata kunci berwarna, chip kecil (DULU / SEKARANG).
  - Subtitle 1-3 kata dalam pil putih, kata aktif berwarna.
  - Maskot ikut "berjalan" saat kamera pindah, melayang pelan saat diam (tanpa getaran).
*/

const W = 1080;
const PAN = 16; // lama kamera berpindah pos (frame)
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };
const ALIAS = { judul: 'hook', angka_besar: 'angka', daftar_poin: 'proses', ikon: 'ilustrasi', maskot_tip: 'tip' };

// ---------- warna ----------
const hex = (c) => { const x = String(c || '#FFD43B').replace('#', ''); return [0, 2, 4].map((i) => parseInt(x.slice(i, i + 2), 16)); };
const campur = (a, b, t) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };

// ---------- emoji beranimasi ----------
const LottieEmoji = ({ v, size, style }) => {
  const frame = useCurrentFrame();
  const [data, setData] = useState(null);
  const [handle] = useState(() => (v && v.src ? delayRender('emoji ' + v.e) : null));
  useEffect(() => {
    if (!v || !v.src) return;
    fetch(v.src).then((r) => r.json()).then((j) => { setData(j); continueRender(handle); })
      .catch(() => continueRender(handle));
  }, [v && v.src]);
  const box = { width: size, height: size, display: 'grid', placeItems: 'center', ...style };
  if (data) return h('div', { style: box }, h(Lottie, { animationData: data, loop: true, style: { width: size, height: size } }));
  const goyang = Math.sin(frame / 28) * 3;
  return h('div', { style: { ...box, fontSize: size * 0.78, lineHeight: 1, transform: `rotate(${goyang}deg)` } }, (v && v.e) || '💡');
};

// Emoji berdiri di lantai, lengkap dengan bayangan
const Properti = ({ v, size, delay = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const m = spring({ frame: frame - delay, fps, config: { damping: 13, mass: 0.8 } });
  const melayang = Math.sin((frame + delay * 7) / 32) * 10;
  return h('div', { style: { display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: Math.min(1, m * 1.5) } },
    h('div', { style: { transform: `translateY(${(1 - m) * -260 + melayang}px) scale(${0.5 + 0.5 * m})` } }, h(LottieEmoji, { v, size })),
    h('div', { style: { width: size * 0.62, height: size * 0.11, borderRadius: '50%', background: 'rgba(22,22,26,.16)', filter: 'blur(4px)', marginTop: -size * 0.04, transform: `scale(${0.7 + 0.3 * m - melayang / 300})` } }));
};

// ---------- utilitas ----------
const Pop = ({ delay = 0, children, style, dari = 'bawah' }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const m = spring({ frame: frame - delay, fps, config: { damping: 14, mass: 0.7 } });
  const geser = { bawah: `translateY(${(1 - m) * 70}px)`, kiri: `translateX(${(m - 1) * 160}px)`, kanan: `translateX(${(1 - m) * 160}px)`, skala: '' }[dari] || '';
  return h('div', { style: { opacity: Math.min(1, m * 1.4), transform: `${geser} scale(${0.7 + 0.3 * m})`, ...style } }, children);
};

// Judul: kata muncul berurutan dengan efek fokus; kata di *bintang* berwarna
const Judul = ({ text, warna, size }) => {
  const frame = useCurrentFrame();
  const bagian = String(text || '').split(/(\*[^*]+\*)/g).filter(Boolean).flatMap((p) => {
    const tanda = p.startsWith('*') && p.endsWith('*');
    return (tanda ? p.slice(1, -1) : p).split(/\s+/).filter(Boolean).map((w) => ({ w, tanda }));
  });
  return h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '0 .26em', fontSize: size, fontWeight: 800, letterSpacing: '-.03em', lineHeight: 1.04, color: C.ink } },
    bagian.map((b, i) => {
      const p = interpolate(frame, [4 + i * 2, 14 + i * 2], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
      return h('span', { key: i, style: { opacity: p, filter: `blur(${(1 - p) * 10}px)`, transform: `translateY(${(1 - p) * 18}px)`, display: 'inline-block', color: b.tanda ? warna : C.ink } }, b.w);
    }));
};

// ---------- header kiri atas (ikut berganti tiap adegan) ----------
const Header = ({ s, i, n, seri, durasiF }) => {
  const frame = useCurrentFrame();
  const keluar = interpolate(frame, [durasiF - 6, durasiF], [1, 0], clamp);
  const label = String(s.kategori || plain(s.judul || '').split(/\s+/).slice(0, 2).join(' ') || 'SEURO').toUpperCase();
  const gelap = campur(seri.warna, '#16161A', 0.35);
  const chips = (Array.isArray(s.chips) ? s.chips : []).slice(0, 2);
  return h('div', { style: { position: 'absolute', left: 64, right: 64, top: 108, opacity: keluar } },
    h('div', { style: { display: 'flex', alignItems: 'center', gap: 14, opacity: interpolate(frame, [0, 8], [0, 1], clamp) } },
      h('div', { style: { display: 'flex', gap: 7 } }, Array.from({ length: n }).map((_, k) => h('div', {
        key: k, style: { height: 12, width: k === i ? 40 : 12, borderRadius: 8, background: k <= i ? seri.warna : 'rgba(22,22,26,.22)' },
      }))),
      h('div', { style: { fontFamily: 'monospace', fontWeight: 700, fontSize: 28, letterSpacing: '.22em', color: 'rgba(22,22,26,.6)' } }, label)),
    h('div', { style: { marginTop: 16, maxWidth: 900 } }, h(Judul, { text: s.judul || ' ', warna: gelap, size: fit(s.judul, 84, 24, 60) })),
    chips.length ? h('div', { style: { display: 'flex', gap: 12, marginTop: 18, flexWrap: 'wrap' } }, chips.map((c, k) => {
      const [lab, teks] = String(c).includes(':') ? String(c).split(/:(.*)/s) : ['', c];
      const utama = k === chips.length - 1;
      return h(Pop, { key: k, delay: 14 + k * 6, dari: 'kiri' },
        h('div', { style: { display: 'flex', alignItems: 'center', gap: 10, padding: '8px 16px', borderRadius: 10, fontWeight: 800, fontSize: 30, background: utama ? seri.warna : 'rgba(22,22,26,.08)', color: utama ? inkOn(seri.warna) : 'rgba(22,22,26,.55)' } },
          lab ? h('span', { style: { fontSize: 20, letterSpacing: '.14em', opacity: 0.75 } }, lab.trim().toUpperCase()) : null, plain(teks).trim()));
    })) : null);
};

// ---------- isi tiap pos (area y ±520–1130) ----------
const BODY = { position: 'absolute', left: 60, right: 60, top: 600, height: 620, display: 'flex', alignItems: 'center', justifyContent: 'center' };

const Panggung = ({ visual, besar = 330, jeda = 10 }) => {
  const v = (visual || []).slice(0, 3);
  if (!v.length) return null;
  const size = v.length === 1 ? besar * 1.3 : v.length === 2 ? besar : besar * 0.78;
  return h('div', { style: { display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 10 } },
    v.flatMap((x, i) => {
      const el = [h(Properti, { key: 'e' + i, v: x, size, delay: 4 + i * jeda })];
      if (i < v.length - 1) el.push(h(Pop, { key: 'p' + i, delay: 4 + i * jeda + Math.round(jeda * 0.6), dari: 'kiri', style: { fontSize: 72, fontWeight: 800, color: 'rgba(22,22,26,.4)', alignSelf: 'center' } }, '→'));
      return el;
    }));
};

const IsiHook = ({ s, props, pertama }) => (pertama && props.hookVideoUrl)
  ? null
  : h('div', { style: BODY }, h(Panggung, { visual: s.visual, besar: 340, jeda: 8 }));

const IsiIlustrasi = ({ s, props, durasiF }) => h('div', { style: { ...BODY, flexDirection: 'column' } },
  h(Panggung, { visual: s.visual, besar: 320, jeda: Math.max(8, Math.round((durasiF * 0.45) / Math.max(1, (s.visual || []).length))) }),
  s.teks ? h(Pop, { delay: 18, style: { marginTop: 30, fontSize: 40, fontWeight: 600, color: 'rgba(22,22,26,.7)', textAlign: 'center', maxWidth: 860, lineHeight: 1.35 } }, h(Marked, { text: s.teks, hl: props.seri.warna })) : null);

const IsiAngka = ({ s, props }) => {
  const frame = useCurrentFrame();
  const teks = String(s.angka || '?');
  const m = teks.match(/^([^\d]*)([\d.,]+)(.*)$/);
  let tampil = teks;
  if (m) {
    const target = parseFloat(m[2].replace(/\./g, '').replace(',', '.'));
    const desimal = (m[2].split(/[.,]/)[1] || '').length;
    const p = interpolate(frame, [4, 34], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
    const nilai = target * p;
    tampil = m[1] + (m[2].includes(',') && desimal ? nilai.toFixed(desimal).replace('.', ',') : Math.round(nilai).toLocaleString('id-ID')) + m[3];
  }
  const busur = interpolate(frame, [4, 40], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const R = 230, K = 2 * Math.PI * R;
  return h('div', { style: { ...BODY, flexDirection: 'column' } },
    h(Pop, { dari: 'skala', style: { position: 'relative', width: 540, height: 540 } },
      h('svg', { width: 540, height: 540, style: { position: 'absolute', inset: 0, transform: 'rotate(-90deg)' } },
        h('circle', { cx: 270, cy: 270, r: R, fill: '#fff', stroke: 'rgba(22,22,26,.08)', strokeWidth: 24 }),
        h('circle', { cx: 270, cy: 270, r: R, fill: 'none', stroke: props.seri.warna, strokeWidth: 24, strokeLinecap: 'round', strokeDasharray: K, strokeDashoffset: K * (1 - busur) })),
      h('div', { style: { position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' } },
        (s.visual || [])[0] ? h(LottieEmoji, { v: s.visual[0], size: 130 }) : null,
        h('div', { style: { fontSize: fit(teks, 150, 5, 90), fontWeight: 800, letterSpacing: '-.04em', lineHeight: 1 } }, tampil))),
    s.label ? h(Pop, { delay: 16, style: { marginTop: 20, fontSize: 44, fontWeight: 700, textAlign: 'center', maxWidth: 860 } }, plain(s.label)) : null);
};

const IsiProses = ({ s, props, durasiF }) => {
  const frame = useCurrentFrame();
  const poin = (s.poinVisual || (s.poin || []).map((t) => ({ teks: t }))).slice(0, 4);
  const n = Math.max(1, poin.length);
  const munculDi = (i) => Math.round(6 + (i * (durasiF * 0.7)) / n);
  return h('div', { style: { ...BODY, alignItems: 'stretch', justifyContent: 'center', flexDirection: 'column', gap: 22, left: 70, right: 70 } },
    poin.map((p, i) => {
      const aktif = frame >= munculDi(i) && (i === n - 1 || frame < munculDi(i + 1));
      return h(Pop, { key: i, delay: munculDi(i), dari: 'kanan' },
        h('div', { style: { display: 'flex', alignItems: 'center', gap: 24, ...cardStyle, borderRadius: 34, padding: '18px 28px 18px 18px', borderColor: aktif ? props.seri.warna : 'rgba(22,22,26,.06)', borderWidth: 4, opacity: aktif ? 1 : 0.72, transform: `scale(${aktif ? 1.02 : 1})` } },
          h('div', { style: { flex: 'none', width: 110, height: 110, borderRadius: 55, background: aktif ? props.seri.warna : '#F1ECE3', display: 'grid', placeItems: 'center' } },
            p.e ? h(LottieEmoji, { v: p, size: 88 }) : h('div', { style: { fontSize: 48, fontWeight: 800 } }, String(i + 1))),
          h('div', { style: { fontSize: fit(p.teks, 46, 28, 34), fontWeight: 700, lineHeight: 1.25 } }, plain(p.teks))));
    }));
};

const IsiBanding = ({ s, props, durasiF }) => {
  const frame = useCurrentFrame();
  const v = s.visual || [];
  const kedua = Math.round(durasiF * 0.42);
  const sisi = (teks, warna, vis, delay) => h(Pop, { delay, dari: 'skala', style: { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' } },
    vis ? h(Properti, { v: vis, size: 250, delay }) : null,
    h('div', { style: { marginTop: 18, background: '#fff', borderRadius: 26, borderTop: `14px solid ${warna}`, padding: '20px 22px', fontSize: fit(teks, 40, 24, 30), fontWeight: 800, textAlign: 'center', lineHeight: 1.2, boxShadow: '0 14px 30px rgba(22,22,26,.08)', width: '100%' } }, plain(teks)));
  const vs = 1 + Math.max(0, Math.sin((frame - kedua) / 5)) * 0.08;
  return h('div', { style: { ...BODY, gap: 20, alignItems: 'flex-end' } },
    sisi(s.kiri || '-', C.coral, v[0], 4),
    h(Pop, { delay: kedua - 4, dari: 'skala', style: { alignSelf: 'center' } },
      h('div', { style: { width: 104, height: 104, borderRadius: 52, background: C.ink, color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 38, transform: `scale(${vs})` } }, 'VS')),
    sisi(s.kanan || '-', C.mint, v[1], kedua));
};

const IsiTip = ({ s, props, durasiF }) => {
  const frame = useCurrentFrame();
  const teks = plain(s.teks || '');
  const n = Math.round(interpolate(frame, [8, Math.max(20, durasiF * 0.7)], [0, teks.length], clamp));
  return h('div', { style: { ...BODY, alignItems: 'flex-start', justifyContent: 'flex-start', top: 540 } },
    h(Pop, { style: { ...cardStyle, padding: '40px 44px', width: 760, position: 'relative' } },
      (s.visual || [])[0] ? h('div', { style: { position: 'absolute', right: -40, top: -60 } }, h(LottieEmoji, { v: s.visual[0], size: 130 })) : null,
      h('div', { style: { fontSize: fit(teks, 50, 70, 38), fontWeight: 700, lineHeight: 1.32, minHeight: 170 } },
        teks.slice(0, n), h('span', { style: { opacity: Math.floor(frame / 10) % 2 ? 0 : 1, color: props.seri.warna } }, n < teks.length ? '▍' : '')),
      h('div', { style: { position: 'absolute', right: 90, bottom: -34, width: 0, height: 0, borderLeft: '30px solid transparent', borderRight: '30px solid transparent', borderTop: '36px solid #fff' } })));
};

const IsiPenutup = ({ s, props }) => {
  const frame = useCurrentFrame();
  const denyut = 1 + Math.sin(frame / 10) * 0.025;
  return h('div', { style: { ...BODY, justifyContent: 'flex-start', top: 560 } },
    h(Pop, { delay: 6 },
      h('div', { style: { ...cardStyle, padding: '38px 44px', width: 620, background: C.yellow, border: 0, transform: `scale(${denyut})`, transformOrigin: 'left center' } },
        h('div', { style: { display: 'flex', alignItems: 'center', gap: 12, fontSize: 58, fontWeight: 800 } }, 'Komen SEURO', h(LottieEmoji, { v: (s.visual || [])[0] || { e: '👇' }, size: 80 })),
        h('div', { style: { fontSize: 32, marginTop: 8, fontWeight: 600, lineHeight: 1.3 } }, plain(s.teks) || 'Link Perpustakaan SEURO aku kirim lewat DM'))));
};

const ISI = { hook: IsiHook, ilustrasi: IsiIlustrasi, angka: IsiAngka, proses: IsiProses, banding: IsiBanding, tip: IsiTip, penutup: IsiPenutup };

// ---------- gambar AI penuh layar per pos, dengan gerak kamera pelan ----------
const GambarPos = ({ src, durasiF, i }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [0, durasiF + PAN], [0, 1], clamp);
  const skala = 1.06 + p * 0.1;
  const geserX = (i % 2 ? -1 : 1) * p * 40;
  const geserY = -p * 30;
  return h('div', { style: { position: 'absolute', inset: 0, overflow: 'hidden', background: C.bg } },
    h(Img, { src, style: { width: '100%', height: '100%', objectFit: 'cover', transform: `translate(${geserX}px, ${geserY}px) scale(${skala})` } }));
};

// ---------- dunia: latar, dinding, lantai berperspektif ----------
const Dunia = ({ n, warna, cam }) => {
  const lebar = (n + 2) * W;
  const dinding = campur(C.bg, warna, 0.10);
  const dinding2 = campur(C.bg, warna, 0.18);
  const lantai = campur('#E9DFCF', warna, 0.12);
  const garis = campur('#D8CBB6', warna, 0.12);
  return h(React.Fragment, null,
    // dinding belakang (bergerak lebih lambat = efek kedalaman)
    h('div', { style: { position: 'absolute', left: -W, top: 0, width: lebar, height: 1160, transform: `translateX(${-cam * 0.55}px)`, background: `linear-gradient(180deg, ${dinding} 0%, ${dinding2} 100%)` } },
      Array.from({ length: (n + 2) * 2 }).map((_, k) => h('div', { key: k, style: { position: 'absolute', left: k * (W / 2) + 250, top: 0, width: 26, height: 1160, background: 'rgba(255,255,255,.35)' } })),
      h('div', { style: { position: 'absolute', left: 0, right: 0, top: 860, height: 300, background: campur(dinding2, '#16161A', 0.05) } }),
      h('div', { style: { position: 'absolute', left: 0, right: 0, top: 852, height: 14, background: 'rgba(255,255,255,.6)' } })),
    // lantai kayu berperspektif (SVG 2D, garis papan bergeser mengikuti kamera)
    h('svg', { width: W, height: 780, style: { position: 'absolute', left: 0, top: 1150 } },
      h('rect', { x: 0, y: 0, width: W, height: 780, fill: lantai }),
      Array.from({ length: 26 }).map((_, k) => {
        const jarak = 150;
        const xb = ((k - 8) * jarak) - (cam % jarak);
        const vx = W / 2;
        const xt = vx + (xb - vx) * 0.32;
        return h('line', { key: k, x1: xt, y1: 0, x2: xb, y2: 780, stroke: garis, strokeWidth: 4 });
      }),
      h('rect', { x: 0, y: 0, width: W, height: 300, fill: 'url(#bayang)' }),
      h('defs', null, h('linearGradient', { id: 'bayang', x1: 0, y1: 0, x2: 0, y2: 1 },
        h('stop', { offset: '0%', stopColor: 'rgba(22,22,26,.12)' }), h('stop', { offset: '100%', stopColor: 'rgba(22,22,26,0)' })))),
    h('div', { style: { position: 'absolute', left: 0, right: 0, top: 1140, height: 14, background: campur('#16161A', warna, 0.2), opacity: 0.25 } }));
};

// ---------- maskot: diam melayang pelan, "berjalan" saat kamera pindah ----------
const MaskotPemandu = ({ props, scenes, fps }) => {
  const frame = useCurrentFrame();
  let k = 0;
  for (let i = 0; i < scenes.length; i++) if (frame >= Math.round(scenes[i].mulai * fps)) k = i;
  const mulai = Math.round(scenes[k].mulai * fps);
  const jalan = k > 0 ? interpolate(frame, [mulai, mulai + 4, mulai + PAN, mulai + PAN + 6], [0, 1, 1, 0], clamp) : 0;
  const langkah = Math.abs(Math.sin((frame - mulai) / 3.2)) * 22 * jalan;
  const condong = 5 * jalan;
  const melayang = Math.sin(frame / 30) * 8 * (1 - jalan);
  const masuk = spring({ frame, fps, config: { damping: 14 } });
  const s = scenes[k];
  const nama = ALIAS[s.layout] || s.layout;
  const pose = s.pose || { hook: 'kaget', tip: 'menunjuk', penutup: 'jempol', proses: 'berpikir', angka: 'kaget' }[nama] || 'berpikir';
  const besar = nama === 'tip' ? 480 : 400;
  return h('div', { style: { position: 'absolute', right: 30, top: 1680 - besar, transform: `translateY(${(1 - masuk) * 500 - langkah + melayang}px) rotate(${condong}deg)`, transformOrigin: 'bottom center' } },
    h('div', { style: { position: 'absolute', left: '18%', right: '18%', bottom: -8, height: 26, borderRadius: '50%', background: 'rgba(22,22,26,.18)', filter: 'blur(4px)', transform: `scale(${1 - langkah / 80})` } }),
    h(Maskot, { assetBase: props.assetBase, pose, height: besar, style: { position: 'relative' } }));
};

// ---------- subtitle: pil putih per kata, kata aktif berwarna ----------
function susunPotongan(words) {
  const out = [];
  let cur = [];
  for (const w of words) {
    cur.push(w);
    if (cur.length >= 3 || /[.,!?;:]$/.test(w.t)) { out.push(cur); cur = []; }
  }
  if (cur.length) out.push(cur);
  return out;
}

const Subtitle = ({ words, warna }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const potongan = useMemo(() => susunPotongan(words || []), [words]);
  let aktif = -1;
  for (let i = 0; i < potongan.length; i++) if (t >= potongan[i][0].s - 0.05) aktif = i;
  if (aktif < 0) return null;
  const grup = potongan[aktif];
  if (t > grup[grup.length - 1].e + 0.6 && aktif === potongan.length - 1) return null;
  return h('div', { style: { position: 'absolute', left: 60, right: 330, top: 1300, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '10px 12px' } },
    grup.map((w, k) => {
      const sedang = t >= w.s - 0.03 && t < w.e + 0.05;
      const sudah = t >= w.s - 0.03;
      const muncul = interpolate(t, [w.s - 0.12, w.s], [0, 1], clamp);
      const pop = sedang ? 1 + (w.emph ? 0.12 : 0.05) * Math.max(0, 1 - Math.max(0, frame - Math.round(w.s * fps)) / 7) : 1;
      return h('span', {
        key: k,
        style: {
          display: 'inline-block', fontSize: 70, fontWeight: 800, lineHeight: 1.12, padding: '4px 18px 8px', borderRadius: 18,
          background: sedang && w.emph ? warna : '#fff', color: sedang && w.emph ? inkOn(warna) : C.ink,
          boxShadow: '0 8px 22px rgba(22,22,26,.18)', opacity: sudah ? 1 : 0.75 + 0.25 * muncul, transform: `scale(${pop})`,
        },
      }, w.t);
    }));
};

// ---------- komposisi utama ----------
export const Reel = (props) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const seri = props.seri || { label: 'SEURO', warna: C.yellow };
  const p = { ...props, seri };
  const scenes = props.scenes || [];
  const n = Math.max(1, scenes.length);
  const mulaiF = scenes.map((s) => Math.round(s.mulai * fps));

  // posisi kamera: berpindah pos di awal tiap adegan, lalu bergeser pelan
  let k = 0;
  for (let i = 0; i < n; i++) if (frame >= (mulaiF[i] || 0)) k = i;
  const drift = (d) => interpolate(d, [0, 220], [0, 60], clamp);
  const zoomOf = (d) => interpolate(d, [0, 220], [0, 0.04], clamp);
  const pindah = k > 0 ? interpolate(frame, [mulaiF[k], mulaiF[k] + PAN], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) }) : 1;
  let camX, zoom;
  if (k === 0) {
    camX = drift(frame);
    zoom = 1 + zoomOf(frame);
  } else {
    const lama = mulaiF[k] - mulaiF[k - 1];
    const awal = (k - 1) * W + drift(lama);
    const setelah = Math.max(0, frame - mulaiF[k] - PAN);
    camX = awal + (k * W - awal) * pindah + drift(setelah);
    zoom = 1 + zoomOf(lama) * (1 - pindah) + zoomOf(setelah);
  }

  const hookVideo = scenes[0] && (ALIAS[scenes[0].layout] || scenes[0].layout) === 'hook' && props.hookVideoUrl;

  return h(AbsoluteFill, { style: { fontFamily: FONT, color: C.ink, background: C.bg, overflow: 'hidden' } },
    h(AbsoluteFill, { style: { transform: `scale(${zoom})`, transformOrigin: '540px 900px' } },
      h(Dunia, { n, warna: seri.warna, cam: camX }),
      // isi tiap pos ikut bergerak bersama dunia
      h('div', { style: { position: 'absolute', left: 0, top: 0, width: W, height: 1920, zIndex: 2, transform: `translateX(${-camX}px)` } },
        scenes.map((s, i) => {
          const durasiF = Math.max(1, Math.round((s.selesai - s.mulai) * fps));
          const Isi = ISI[ALIAS[s.layout] || s.layout] || IsiIlustrasi;
          return h(Sequence, { key: i, from: mulaiF[i], durationInFrames: durasiF + PAN + 4, layout: 'none' },
            h('div', { style: { position: 'absolute', left: i * W, top: 0, width: W, height: 1920 } },
              s.gambarUrl ? h(GambarPos, { src: s.gambarUrl, durasiF, i }) : null,
              s.gambarUrl && ['hook', 'ilustrasi'].includes(ALIAS[s.layout] || s.layout)
                ? (s.teks ? h('div', { style: { position: 'absolute', left: 60, right: 60, top: 1080, display: 'flex', justifyContent: 'center' } },
                    h(Pop, { delay: 14, style: { background: 'rgba(255,255,255,.92)', borderRadius: 22, padding: '14px 24px', fontSize: 36, fontWeight: 700, textAlign: 'center', lineHeight: 1.3, boxShadow: '0 10px 26px rgba(22,22,26,.15)' } }, plain(s.teks))) : null)
                : h(Isi, { s, props: p, pertama: i === 0, durasiF })));
        }))),
    hookVideo ? h(Sequence, { from: 0, durationInFrames: Math.max(1, Math.round((scenes[0].selesai - scenes[0].mulai) * fps)) },
      h(OffthreadVideo, { src: props.hookVideoUrl, muted: true, style: { width: '100%', height: '100%', objectFit: 'cover' } })) : null,
    scenes.some((s) => s.gambarUrl) ? h('div', { style: { position: 'absolute', left: 0, right: 0, top: 0, height: 560, background: `linear-gradient(180deg, ${C.bg} 0%, rgba(250,247,242,.92) 45%, rgba(250,247,242,0) 100%)` } }) : null,
    h(MaskotPemandu, { props: p, scenes: scenes.length ? scenes : [{ mulai: 0, layout: 'hook' }], fps }),
    scenes.map((s, i) => h(Sequence, { key: 'h' + i, from: mulaiF[i], durationInFrames: Math.max(1, Math.round((s.selesai - s.mulai) * fps)), layout: 'none' },
      h(Header, { s, i, n, seri, durasiF: Math.max(1, Math.round((s.selesai - s.mulai) * fps)) }))),
    h('div', { style: { position: 'absolute', right: 64, top: 112, fontWeight: 800, fontSize: 30, letterSpacing: 1, opacity: 0.55 } }, 'SEURO'),
    h(Subtitle, { words: props.words, warna: seri.warna }),
    props.voiceUrl ? h(Audio, { src: props.voiceUrl }) : null,
    props.musicUrl ? h(Audio, {
      src: props.musicUrl, loop: true,
      volume: (f) => interpolate(f, [0, 15, durationInFrames - 30, durationInFrames], [0, 0.12, 0.12, 0], clamp),
    }) : null);
};
