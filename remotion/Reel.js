import React, { useMemo } from 'react';
import {
  AbsoluteFill, Sequence, Audio, OffthreadVideo, useCurrentFrame, useVideoConfig, interpolate, spring,
} from 'remotion';
import { h, C, FONT, Marked, Chip, cardStyle, Pattern, Maskot, fit, inkOn } from './theme.js';

// Area konten: y 260–1260. Subtitle: y ~1320–1560. Bagian bawah dibiarkan kosong untuk tombol Instagram.
const AREA = { position: 'absolute', left: 80, right: 80, top: 260, height: 1000 };

const TopBar = ({ seri, progress }) => h(React.Fragment, null,
  h('div', { style: { position: 'absolute', left: 80, top: 104 } }, h(Chip, { label: seri.label, warna: seri.warna, size: 36 })),
  h('div', { style: { position: 'absolute', right: 80, top: 112, fontWeight: 800, fontSize: 36, letterSpacing: 1, opacity: 0.8 } }, 'SEURO'),
  h('div', { style: { position: 'absolute', left: 80, right: 80, top: 196, height: 10, borderRadius: 10, background: 'rgba(22,22,26,.1)' } },
    h('div', { style: { width: `${Math.min(100, progress * 100)}%`, height: '100%', borderRadius: 10, background: seri.warna || C.yellow } })),
);

function useMasuk(delay = 0) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping: 15, mass: 0.8 } });
}

const Masuk = ({ delay = 0, children, style }) => {
  const m = useMasuk(delay);
  return h('div', { style: { opacity: m, transform: `translateY(${(1 - m) * 60}px) scale(${0.96 + 0.04 * m})`, ...style } }, children);
};

// ---------- tata letak per adegan ----------
const LayoutJudul = ({ s, props, pertama }) => {
  const pakaiVideo = pertama && props.hookVideoUrl;
  if (pakaiVideo) {
    return h(AbsoluteFill, null,
      h(OffthreadVideo, { src: props.hookVideoUrl, muted: true, style: { width: '100%', height: '100%', objectFit: 'cover' } }),
      h(AbsoluteFill, { style: { background: 'linear-gradient(180deg, rgba(0,0,0,.25) 0%, rgba(0,0,0,.15) 40%, rgba(0,0,0,.65) 100%)' } }),
      h('div', { style: { ...AREA, display: 'flex', alignItems: 'center' } },
        h(Masuk, { style: { color: '#fff', fontWeight: 800, letterSpacing: '-.03em', lineHeight: 1.04, fontSize: fit(s.judul || props.judul, 112, 28, 76), textShadow: '0 6px 30px rgba(0,0,0,.45)' } },
          h(Marked, { text: s.judul || props.judul }))));
  }
  return h('div', { style: AREA },
    h(Masuk, null, h(Chip, { label: '🤔 Kamu tahu?', warna: '#FFFFFF', size: 38 })),
    h(Masuk, { delay: 4, style: { marginTop: 36, fontWeight: 800, letterSpacing: '-.03em', lineHeight: 1.03, fontSize: fit(s.judul || props.judul, 124, 24, 80), maxWidth: 920 } },
      h(Marked, { text: s.judul || props.judul, hl: props.seri.warna })),
    h(Masuk, { delay: 8 }, h(Maskot, { assetBase: props.assetBase, pose: s.pose || 'kaget', height: 600, style: { right: -20, top: 400 } })));
};

const LayoutAngka = ({ s, props }) => h('div', { style: { ...AREA, display: 'flex', flexDirection: 'column', justifyContent: 'center' } },
  h(Masuk, { style: { ...cardStyle, padding: '64px 56px', textAlign: 'center' } },
    h('div', { style: { fontSize: fit(s.angka, 240, 5, 120), fontWeight: 800, letterSpacing: '-.04em', lineHeight: 1, color: props.seri.warna } }, s.angka || '?'),
    h('div', { style: { fontSize: 60, fontWeight: 800, marginTop: 24, lineHeight: 1.15 } }, h(Marked, { text: s.label || s.judul })),
    s.teks ? h('div', { style: { fontSize: 44, marginTop: 22, color: C.soft, lineHeight: 1.35 } }, s.teks) : null));

const LayoutDaftar = ({ s, props }) => {
  const poin = (s.poin || []).slice(0, 4);
  return h('div', { style: AREA },
    h(Masuk, { style: { fontSize: fit(s.judul, 84, 22, 60), fontWeight: 800, letterSpacing: '-.02em', lineHeight: 1.08 } }, h(Marked, { text: s.judul })),
    h('div', { style: { marginTop: 40, display: 'flex', flexDirection: 'column', gap: 26 } },
      poin.map((p, i) => h(Masuk, { key: i, delay: 6 + i * 7, style: { ...cardStyle, padding: '34px 40px', display: 'flex', alignItems: 'center', gap: 28 } },
        h('div', { style: { flex: 'none', width: 76, height: 76, borderRadius: 38, background: props.seri.warna, color: inkOn(props.seri.warna), display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 40 } }, String(i + 1)),
        h('div', { style: { fontSize: fit(p, 52, 26, 38), fontWeight: 700, lineHeight: 1.25 } }, p)))));
};

const LayoutBanding = ({ s, props }) => {
  const kotak = (teks, warna, delay) => h(Masuk, { delay, style: { ...cardStyle, padding: '48px 44px', borderLeft: `20px solid ${warna}`, fontSize: fit(teks, 60, 26, 42), fontWeight: 800, lineHeight: 1.2 } }, teks);
  return h('div', { style: { ...AREA, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 26 } },
    s.judul ? h(Masuk, { style: { fontSize: fit(s.judul, 76, 22, 56), fontWeight: 800, marginBottom: 14, lineHeight: 1.1 } }, h(Marked, { text: s.judul, hl: props.seri.warna })) : null,
    kotak(s.kiri || '-', C.coral, 4),
    h(Masuk, { delay: 8, style: { alignSelf: 'center', width: 110, height: 110, borderRadius: 55, background: C.ink, color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 40 } }, 'VS'),
    kotak(s.kanan || '-', C.mint, 12));
};

const LayoutIkon = ({ s, props }) => h('div', { style: { ...AREA, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center' } },
  h(Masuk, { style: { width: 360, height: 360, borderRadius: 180, background: props.seri.warna, display: 'grid', placeItems: 'center', fontSize: 190, boxShadow: 'inset 0 -20px 0 rgba(0,0,0,.08)' } }, s.emoji || '💡'),
  h(Masuk, { delay: 5, style: { marginTop: 50, fontSize: fit(s.judul, 88, 20, 60), fontWeight: 800, letterSpacing: '-.02em', lineHeight: 1.08 } }, h(Marked, { text: s.judul })),
  s.teks ? h(Masuk, { delay: 9, style: { marginTop: 24, fontSize: 46, color: C.soft, lineHeight: 1.35, maxWidth: 860 } }, s.teks) : null);

const LayoutMaskotTip = ({ s, props }) => h('div', { style: AREA },
  h(Masuk, { style: { ...cardStyle, padding: '48px 52px', marginTop: 20, position: 'relative' } },
    h(Chip, { label: s.judul ? s.judul.replace(/\*/g, '') : '💡 Tips', warna: props.seri.warna, size: 34 }),
    h('div', { style: { marginTop: 26, fontSize: fit(s.teks, 58, 60, 42), fontWeight: 700, lineHeight: 1.3 } }, h(Marked, { text: s.teks }))),
  h(Masuk, { delay: 6 }, h(Maskot, { assetBase: props.assetBase, pose: s.pose || 'menunjuk', height: 580, style: { left: 0, top: 400 } })));

const LayoutPenutup = ({ s, props }) => h('div', { style: AREA },
  h(Masuk, { style: { fontSize: fit(s.judul, 100, 22, 66), fontWeight: 800, letterSpacing: '-.03em', lineHeight: 1.05, maxWidth: 920 } }, h(Marked, { text: s.judul || 'Gimana, *baru tahu*?' })),
  h(Masuk, { delay: 6, style: { ...cardStyle, marginTop: 44, padding: '40px 46px', width: 620, background: C.yellow, border: 0 } },
    h('div', { style: { fontSize: 56, fontWeight: 800 } }, 'Komen SEURO 👇'),
    h('div', { style: { fontSize: 36, marginTop: 8, fontWeight: 600 } }, s.teks || 'link Perpustakaan SEURO aku kirim lewat DM')),
  h(Masuk, { delay: 10 }, h(Maskot, { assetBase: props.assetBase, pose: 'jempol', height: 560, style: { right: -10, top: 440 } })));

const LAYOUT = { judul: LayoutJudul, angka_besar: LayoutAngka, daftar_poin: LayoutDaftar, banding: LayoutBanding, ikon: LayoutIkon, maskot_tip: LayoutMaskotTip, penutup: LayoutPenutup };

const Adegan = ({ s, i, props }) => {
  const Komp = LAYOUT[s.layout] || LayoutIkon;
  return h(AbsoluteFill, null, h(Komp, { s, props, pertama: i === 0 }));
};

// ---------- subtitle kata per kata ----------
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
  if (!potongan.length) return null;
  let aktif = -1;
  for (let i = 0; i < potongan.length; i++) if (t >= potongan[i][0].s - 0.05) aktif = i;
  if (aktif < 0) return null;
  const grup = potongan[aktif];
  if (t > grup[grup.length - 1].e + 0.6 && aktif === potongan.length - 1) return null;
  return h('div', { style: { position: 'absolute', left: 60, right: 60, top: 1330, display: 'flex', justifyContent: 'center' } },
    h('div', { style: { background: 'rgba(255,255,255,.94)', borderRadius: 30, padding: '18px 26px', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '6px 14px', boxShadow: '0 10px 30px rgba(0,0,0,.12)', maxWidth: 940 } },
      grup.map((w, k) => {
        const sedang = t >= w.s - 0.03 && t < w.e + 0.05;
        const sejak = Math.max(0, frame - Math.round(w.s * fps));
        const pop = w.emph && sedang ? 1 + 0.18 * Math.max(0, 1 - sejak / 8) : 1;
        const getar = w.emph && sedang && sejak < 12 ? Math.sin(sejak * 2.2) * 7 * (1 - sejak / 12) : 0;
        return h('span', {
          key: k,
          style: {
            fontSize: 74, fontWeight: 800, lineHeight: 1.15, padding: '2px 14px', borderRadius: 16,
            background: sedang ? (w.emph ? warna || C.yellow : C.yellow) : 'transparent',
            color: sedang && w.emph ? inkOn(warna || C.yellow) : C.ink,
            transform: `translateX(${getar}px) scale(${pop})`, display: 'inline-block',
          },
        }, w.t);
      })));
};

export const Reel = (props) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const seri = props.seri || { label: 'SEURO', warna: C.yellow };
  const p = { ...props, seri };
  return h(AbsoluteFill, { style: { background: C.bg, fontFamily: FONT, color: C.ink } },
    h(Pattern),
    (props.scenes || []).map((s, i) => h(Sequence, {
      key: i, from: Math.round(s.mulai * fps), durationInFrames: Math.max(1, Math.round((s.selesai - s.mulai) * fps)),
    }, h(Adegan, { s, i, props: p }))),
    h(TopBar, { seri, progress: frame / durationInFrames }),
    h(Subtitle, { words: props.words, warna: seri.warna }),
    props.voiceUrl ? h(Audio, { src: props.voiceUrl }) : null,
    props.musicUrl ? h(Audio, {
      src: props.musicUrl, loop: true,
      volume: (f) => interpolate(f, [0, 15, durationInFrames - 30, durationInFrames], [0, 0.12, 0.12, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
    }) : null);
};
