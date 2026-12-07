import React from 'react';
import { AbsoluteFill } from 'remotion';
import { h, C, FONT, Marked, Chip, cardStyle, Pattern, Maskot, fit, inkOn, plain } from './theme.js';

// ---------- Cover Reels (1080x1920, teks penting berada di tengah agar aman saat dipotong 4:5 di grid) ----------
export const Cover = ({ seri, judul, pose, assetBase }) => {
  const s = seri || { label: 'SEURO', warna: C.yellow };
  return h(AbsoluteFill, { style: { background: C.bg, fontFamily: FONT, color: C.ink } },
    h(Pattern),
    h('div', { style: { position: 'absolute', left: 80, right: 80, top: 430 } },
      h(Chip, { label: s.label, warna: s.warna, size: 40 }),
      h('div', { style: { marginTop: 40, fontSize: fit(judul, 128, 22, 82), fontWeight: 800, letterSpacing: '-.035em', lineHeight: 1.02, maxWidth: 900 } },
        h(Marked, { text: judul, hl: s.warna }))),
    h(Maskot, { assetBase, pose: pose || 'berpikir', height: 640, style: { right: 10, top: 1020 } }),
    h('div', { style: { position: 'absolute', left: 80, top: 1360, fontWeight: 800, fontSize: 40, opacity: 0.75 } }, '@seuro.id'));
};

// ---------- Slide carousel (1080x1350) ----------
const Kerangka = ({ seri, index, total, children, latar }) => h(AbsoluteFill, { style: { background: latar || C.bg, fontFamily: FONT, color: C.ink } },
  h(Pattern),
  h('div', { style: { position: 'absolute', left: 72, top: 64 } }, h(Chip, { label: seri.label, warna: seri.warna, size: 30 })),
  h('div', { style: { position: 'absolute', right: 72, top: 72, fontWeight: 800, fontSize: 30, opacity: 0.7 } }, `${index}/${total}`),
  children,
  h('div', { style: { position: 'absolute', left: 72, bottom: 56, fontWeight: 800, fontSize: 28, opacity: 0.7 } }, 'SEURO'),
  index < total ? h('div', { style: { position: 'absolute', right: 72, bottom: 50, fontWeight: 800, fontSize: 30 } }, 'Geser →') : null);

const SlideCover = (p) => h(Kerangka, p,
  h('div', { style: { position: 'absolute', left: 72, right: 72, top: 200 } },
    h('div', { style: { fontSize: fit(p.judul, 118, 22, 76), fontWeight: 800, letterSpacing: '-.035em', lineHeight: 1.02 } }, h(Marked, { text: p.judul, hl: p.seri.warna })),
    p.subjudul ? h('div', { style: { marginTop: 30, fontSize: 42, fontWeight: 600, color: C.soft, lineHeight: 1.3, maxWidth: 640 } }, p.subjudul) : null),
  h(Maskot, { assetBase: p.assetBase, pose: p.pose || 'menunjuk', height: 560, style: { right: 20, bottom: 100 } }));

const SlidePoin = (p) => h(Kerangka, p,
  h('div', { style: { position: 'absolute', left: 72, right: 72, top: 190 } },
    h('div', { style: { width: 180, height: 180, borderRadius: 90, background: p.seri.warna, display: 'grid', placeItems: 'center', fontSize: 100 } }, p.emoji || '💡'),
    h('div', { style: { marginTop: 44, fontSize: fit(p.judul, 84, 26, 58), fontWeight: 800, letterSpacing: '-.025em', lineHeight: 1.08 } }, h(Marked, { text: p.judul, hl: p.seri.warna })),
    h('div', { style: { ...cardStyle, marginTop: 40, padding: '40px 44px', fontSize: fit(p.teks, 46, 140, 34), fontWeight: 500, lineHeight: 1.42 } }, h(Marked, { text: p.teks, hl: p.seri.warna }))));

const SlideRingkasan = (p) => h(Kerangka, p,
  h('div', { style: { position: 'absolute', left: 72, right: 72, top: 190 } },
    h('div', { style: { fontSize: fit(p.judul, 80, 24, 58), fontWeight: 800, letterSpacing: '-.025em', lineHeight: 1.08 } }, h(Marked, { text: p.judul || 'Ringkasnya', hl: p.seri.warna })),
    h('div', { style: { marginTop: 40, display: 'flex', flexDirection: 'column', gap: 22 } },
      (p.poin || []).slice(0, 6).map((t, i) => h('div', { key: i, style: { ...cardStyle, padding: '26px 32px', display: 'flex', gap: 24, alignItems: 'center' } },
        h('div', { style: { flex: 'none', width: 60, height: 60, borderRadius: 30, background: p.seri.warna, color: inkOn(p.seri.warna), display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 32 } }, '✓'),
        h('div', { style: { fontSize: fit(t, 40, 50, 30), fontWeight: 700, lineHeight: 1.3 } }, plain(t)))))));

const SlideCta = (p) => h(Kerangka, { ...p, latar: C.yellow },
  h('div', { style: { position: 'absolute', left: 72, right: 72, top: 200 } },
    h('div', { style: { fontSize: fit(p.judul, 96, 22, 66), fontWeight: 800, letterSpacing: '-.03em', lineHeight: 1.04 } }, plain(p.judul || 'Mau versi lengkapnya?')),
    h('div', { style: { ...cardStyle, marginTop: 46, padding: '40px 44px', width: 640 } },
      h('div', { style: { fontSize: 58, fontWeight: 800 } }, 'Komen SEURO 👇'),
      h('div', { style: { fontSize: 36, marginTop: 10, fontWeight: 600, lineHeight: 1.35 } }, p.teks || 'Link Perpustakaan SEURO aku kirim lewat DM.')),
    h('div', { style: { marginTop: 40, fontSize: 38, fontWeight: 700 } }, '💾 Simpan biar nggak lupa')),
  h(Maskot, { assetBase: p.assetBase, pose: 'jempol', height: 520, style: { right: 20, bottom: 100 } }));

const JENIS = { cover: SlideCover, poin: SlidePoin, ringkasan: SlideRingkasan, cta: SlideCta };

export const Slide = (props) => {
  const p = { ...props, seri: props.seri || { label: 'SEURO', warna: C.yellow }, index: props.index || 1, total: props.total || 1 };
  return h(JENIS[props.jenis] || SlidePoin, p);
};
