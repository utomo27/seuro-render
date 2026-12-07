import React from 'react';
import { Img } from 'remotion';
import { loadFont } from '@remotion/google-fonts/PlusJakartaSans';

const { fontFamily } = loadFont('normal', { weights: ['500', '700', '800'], subsets: ['latin'] });

export const h = React.createElement;
export const FONT = `${fontFamily}, 'Noto Color Emoji', sans-serif`;
export const C = {
  bg: '#FAF7F2', ink: '#16161A', yellow: '#FFD43B', blue: '#3D7BFF', coral: '#FF6B57',
  mint: '#2BC48A', card: '#FFFFFF', line: '#ECE6DC', soft: '#6B675F',
};

const POSE_3D = ['melambai', 'berpikir', 'kaget', 'menunjuk', 'jempol', 'pegang-hp'];
const POSE_PIXEL = ['melambai', 'berpikir', 'kaget', 'menunjuk', 'jempol', 'bingung', 'tertawa', 'utama-lampu'];
export const pose3d = (p) => (POSE_3D.includes(p) ? p : 'berpikir');
export const posePixel = (p) => (POSE_PIXEL.includes(p) ? p : 'utama-lampu');

export const plain = (t) => String(t || '').replace(/\*/g, '');

// Ukuran huruf mengecil otomatis untuk teks panjang
export const fit = (text, base, idealLen, min) => {
  const len = plain(text).length || 1;
  if (len <= idealLen) return base;
  return Math.max(min, Math.round(base * Math.sqrt(idealLen / len)));
};

// Teks berwarna gelap atau terang tergantung warna latar
export const inkOn = (hex) => {
  const c = String(hex || '#FFD43B').replace('#', '');
  const r = parseInt(c.slice(0, 2), 16), g = parseInt(c.slice(2, 4), 16), b = parseInt(c.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? C.ink : '#FFFFFF';
};

// Kata di antara *bintang* diberi sorotan stabilo
export const Marked = ({ text, hl }) => h(React.Fragment, null,
  String(text || '').split(/(\*[^*]+\*)/g).filter(Boolean).map((part, i) => (
    part.startsWith('*') && part.endsWith('*')
      ? h('span', { key: i, style: { background: `linear-gradient(transparent 58%, ${hl || C.yellow} 58%)`, padding: '0 .06em' } }, part.slice(1, -1))
      : h('span', { key: i }, part)
  )));

export const Chip = ({ label, warna, size = 34 }) => h('div', {
  style: {
    display: 'inline-block', background: warna || C.yellow, color: inkOn(warna || C.yellow),
    fontWeight: 800, fontSize: size, padding: `${size * 0.3}px ${size * 0.8}px`, borderRadius: 999, whiteSpace: 'nowrap',
  },
}, label);

export const cardStyle = {
  background: C.card, borderRadius: 44, border: `3px solid ${C.line}`, boxShadow: '0 18px 40px rgba(22,22,26,.08)',
};

export const Pattern = () => h('div', {
  style: {
    position: 'absolute', inset: 0,
    backgroundImage: 'radial-gradient(rgba(22,22,26,.055) 2.2px, transparent 2.2px)', backgroundSize: '38px 38px',
  },
});

export const Maskot = ({ assetBase, pose, gaya = '3d', height, style }) => {
  const nama = gaya === 'pixel' ? `seuro-pixel-${posePixel(pose)}.png` : `seuro-3d-${pose3d(pose)}.png`;
  return h(Img, {
    src: `${assetBase}/maskot/${nama}`,
    style: { height, position: 'absolute', imageRendering: gaya === 'pixel' ? 'pixelated' : 'auto', ...style },
  });
};
