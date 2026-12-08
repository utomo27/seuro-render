import React, { useEffect, useMemo, useState } from 'react';
import {
  AbsoluteFill, Sequence, Audio, OffthreadVideo, useCurrentFrame, useVideoConfig, interpolate, spring,
  delayRender, continueRender, Easing,
} from 'remotion';
import { Lottie } from '@remotion/lottie';
import { h, C, FONT, Marked, Chip, cardStyle, Maskot, fit, inkOn, plain } from './theme.js';

// Area konten: y 250–1290. Subtitle: y ~1330. Bagian bawah kosong untuk tombol Instagram.
const AREA = { position: 'absolute', left: 70, right: 70, top: 250, height: 1040 };
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };

// Nama layout lama tetap didukung
const ALIAS = { judul: 'hook', angka_besar: 'angka', daftar_poin: 'proses', ikon: 'ilustrasi', maskot_tip: 'tip' };

// ---------- emoji beranimasi (Noto Animated Emoji, Lottie) ----------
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
  // cadangan: emoji biasa yang bergoyang
  const goyang = Math.sin(frame / 6) * 6;
  const denyut = 1 + Math.sin(frame / 9) * 0.04;
  return h('div', { style: { ...box, fontSize: size * 0.78, lineHeight: 1, transform: `rotate(${goyang}deg) scale(${denyut})` } }, (v && v.e) || '💡');
};

// ---------- utilitas animasi ----------
const useMasuk = (delay = 0, damping = 14) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping, mass: 0.7 } });
};

const Pop = ({ delay = 0, children, style, dari = 'bawah' }) => {
  const m = useMasuk(delay);
  const geser = { bawah: `translateY(${(1 - m) * 80}px)`, kiri: `translateX(${(m - 1) * 160}px)`, kanan: `translateX(${(1 - m) * 160}px)`, skala: '' }[dari] || '';
  return h('div', { style: { opacity: Math.min(1, m * 1.4), transform: `${geser} scale(${0.6 + 0.4 * m})`, ...style } }, children);
};

// Teks muncul kata per kata
const KataMuncul = ({ text, delay = 0, jeda = 3, hl, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const bagian = String(text || '').split(/(\*[^*]+\*)/g).filter(Boolean).flatMap((p) => {
    const tanda = p.startsWith('*') && p.endsWith('*');
    return (tanda ? p.slice(1, -1) : p).split(/\s+/).filter(Boolean).map((w) => ({ w, tanda }));
  });
  return h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '0 .28em', ...style } },
    bagian.map((b, i) => {
      const s = spring({ frame: frame - delay - i * jeda, fps, config: { damping: 12, mass: 0.6 } });
      return h('span', {
        key: i,
        style: {
          display: 'inline-block', opacity: s, transform: `translateY(${(1 - s) * 40}px) scale(${0.7 + 0.3 * s})`,
          background: b.tanda ? `linear-gradient(transparent 58%, ${hl || C.yellow} 58%)` : 'none', padding: b.tanda ? '0 .06em' : 0,
        },
      }, b.w);
    }));
};

// Maskot yang bernapas, melompat masuk, dan "berbicara" saat suara aktif
const MaskotHidup = ({ props, pose, height, style, mulaiFrame = 0, delay = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = (frame + mulaiFrame) / fps;
  const bicara = (props.words || []).some((w) => t >= w.s && t <= w.e);
  const m = spring({ frame: frame - delay, fps, config: { damping: 11, mass: 0.8 } });
  const napas = Math.sin(frame / 12) * 6;
  const goyang = bicara ? Math.sin(frame * 1.3) * 1.6 : Math.sin(frame / 20) * 1.2;
  const sy = bicara ? 1 + Math.abs(Math.sin(frame * 0.9)) * 0.025 : 1;
  return h('div', {
    style: { position: 'absolute', ...style, transform: `translateY(${(1 - m) * 500 + napas}px) rotate(${goyang}deg) scaleY(${sy})`, transformOrigin: 'bottom center' },
  }, h(Maskot, { assetBase: props.assetBase, pose, height, style: { position: 'relative' } }));
};

// Latar: bentuk-bentuk lembut yang melayang
const Latar = ({ warna }) => {
  const frame = useCurrentFrame();
  const blob = (x, y, r, k, o) => h('div', {
    style: {
      position: 'absolute', left: x + Math.sin(frame / k) * 40, top: y + Math.cos(frame / (k * 1.3)) * 50, width: r, height: r,
      borderRadius: '50%', background: warna, opacity: o, filter: 'blur(6px)',
    },
  });
  return h(AbsoluteFill, { style: { background: C.bg } },
    h('div', { style: { position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(22,22,26,.05) 2.2px, transparent 2.2px)', backgroundSize: '38px 38px', transform: `translateY(${(frame / 3) % 38}px)` } }),
    blob(-120, 300, 420, 40, 0.10), blob(760, 900, 360, 33, 0.08), blob(600, -80, 260, 27, 0.07));
};

const TopBar = ({ seri, progress }) => h(React.Fragment, null,
  h('div', { style: { position: 'absolute', left: 70, top: 100 } }, h(Chip, { label: seri.label, warna: seri.warna, size: 36 })),
  h('div', { style: { position: 'absolute', right: 70, top: 108, fontWeight: 800, fontSize: 36, letterSpacing: 1, opacity: 0.8 } }, 'SEURO'),
  h('div', { style: { position: 'absolute', left: 70, right: 70, top: 190, height: 10, borderRadius: 10, background: 'rgba(22,22,26,.1)' } },
    h('div', { style: { width: `${Math.min(100, progress * 100)}%`, height: '100%', borderRadius: 10, background: seri.warna || C.yellow } })));

// Bagian visual utama: 1-3 emoji beranimasi dengan panah di antaranya
const Panggung = ({ visual, size = 300, delay = 0, jedaAntar = 0 }) => {
  const v = (visual || []).slice(0, 3);
  if (!v.length) return null;
  const ukuran = v.length === 1 ? size * 1.45 : v.length === 2 ? size * 1.05 : size * 0.8;
  return h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 18 } },
    v.flatMap((x, i) => {
      const el = [h(Pop, { key: 'e' + i, delay: delay + i * jedaAntar, dari: 'skala' }, h(LottieEmoji, { v: x, size: ukuran }))];
      if (i < v.length - 1) el.push(h(Pop, { key: 'p' + i, delay: delay + i * jedaAntar + Math.round(jedaAntar * 0.6), dari: 'kiri', style: { fontSize: 80, fontWeight: 800, color: C.soft } }, '→'));
      return el;
    }));
};

// ---------- tata letak per adegan ----------
const LayoutHook = ({ s, props, pertama, durasiF }) => {
  if (pertama && props.hookVideoUrl) {
    return h(AbsoluteFill, null,
      h(OffthreadVideo, { src: props.hookVideoUrl, muted: true, style: { width: '100%', height: '100%', objectFit: 'cover' } }),
      h(AbsoluteFill, { style: { background: 'linear-gradient(180deg, rgba(0,0,0,.25) 0%, rgba(0,0,0,.1) 40%, rgba(0,0,0,.65) 100%)' } }),
      h('div', { style: { ...AREA, display: 'flex', alignItems: 'center' } },
        h(KataMuncul, { text: s.judul || props.judul, style: { color: '#fff', fontWeight: 800, letterSpacing: '-.03em', lineHeight: 1.05, fontSize: fit(s.judul || props.judul, 110, 28, 76), textShadow: '0 6px 30px rgba(0,0,0,.45)' } })));
  }
  return h(React.Fragment, null,
    h('div', { style: { ...AREA, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' } },
      h('div', { style: { marginTop: 10 } }, h(Panggung, { visual: s.visual, size: 300, jedaAntar: 6 })),
      h(KataMuncul, { text: s.judul || props.judul, delay: 6, hl: props.seri.warna, style: { marginTop: 40, justifyContent: 'center', fontWeight: 800, letterSpacing: '-.03em', lineHeight: 1.05, fontSize: fit(s.judul || props.judul, 112, 24, 76) } })),
    h(MaskotHidup, { props, pose: s.pose || 'kaget', height: 430, delay: 10, mulaiFrame: s.mulaiF, style: { right: 10, top: 860 } }));
};

const LayoutAngka = ({ s, props, durasiF }) => {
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
  const R = 250, K = 2 * Math.PI * R;
  return h(React.Fragment, null,
    h('div', { style: { ...AREA, display: 'flex', flexDirection: 'column', alignItems: 'center' } },
      h('div', { style: { position: 'relative', width: 600, height: 600, marginTop: 10 } },
        h('svg', { width: 600, height: 600, style: { position: 'absolute', inset: 0, transform: 'rotate(-90deg)' } },
          h('circle', { cx: 300, cy: 300, r: R, fill: '#fff', stroke: C.line, strokeWidth: 26 }),
          h('circle', { cx: 300, cy: 300, r: R, fill: 'none', stroke: props.seri.warna, strokeWidth: 26, strokeLinecap: 'round', strokeDasharray: K, strokeDashoffset: K * (1 - busur) })),
        h('div', { style: { position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' } },
          (s.visual || [])[0] ? h(LottieEmoji, { v: s.visual[0], size: 150 }) : null,
          h('div', { style: { fontSize: fit(teks, 170, 5, 96), fontWeight: 800, letterSpacing: '-.04em', lineHeight: 1, color: C.ink } }, tampil))),
      h(KataMuncul, { text: s.label || s.judul, delay: 14, hl: props.seri.warna, style: { marginTop: 40, justifyContent: 'center', textAlign: 'center', fontSize: fit(s.label || s.judul, 64, 30, 46), fontWeight: 800, lineHeight: 1.15 } }),
      s.teks ? h(Pop, { delay: 24, style: { marginTop: 18, fontSize: 40, color: C.soft, textAlign: 'center', lineHeight: 1.35 } }, plain(s.teks)) : null));
};

const LayoutProses = ({ s, props, durasiF }) => {
  const frame = useCurrentFrame();
  const poin = (s.poinVisual || (s.poin || []).map((t) => ({ teks: t }))).slice(0, 4);
  const n = Math.max(1, poin.length);
  const munculDi = (i) => Math.round(8 + (i * (durasiF * 0.7)) / n);
  return h('div', { style: AREA },
    h(KataMuncul, { text: s.judul, hl: props.seri.warna, style: { fontSize: fit(s.judul, 80, 22, 58), fontWeight: 800, letterSpacing: '-.02em', lineHeight: 1.08 } }),
    h('div', { style: { position: 'relative', marginTop: 44 } },
      h('div', {
        style: {
          position: 'absolute', left: 64, top: 60, width: 8, borderRadius: 8, background: props.seri.warna,
          height: interpolate(frame, [munculDi(0), munculDi(n - 1) + 10], [0, Math.max(0, (n - 1) * 200)], clamp),
        },
      }),
      poin.map((p, i) => {
        const aktif = frame >= munculDi(i) && (i === n - 1 || frame < munculDi(i + 1));
        return h(Pop, { key: i, delay: munculDi(i), dari: 'kanan', style: { marginBottom: 40 } },
          h('div', { style: { display: 'flex', alignItems: 'center', gap: 26, ...cardStyle, padding: '22px 30px 22px 18px', transform: `scale(${aktif ? 1.03 : 1})`, borderColor: aktif ? props.seri.warna : C.line, minHeight: 160 } },
            h('div', { style: { flex: 'none', width: 120, height: 120, borderRadius: 60, background: aktif ? props.seri.warna : '#F3EFE8', display: 'grid', placeItems: 'center' } },
              p.e ? h(LottieEmoji, { v: p, size: 96 }) : h('div', { style: { fontSize: 52, fontWeight: 800, color: inkOn(props.seri.warna) } }, String(i + 1))),
            h('div', { style: { fontSize: fit(p.teks, 48, 28, 36), fontWeight: 700, lineHeight: 1.25 } }, plain(p.teks))));
      })));
};

const LayoutBanding = ({ s, props, durasiF }) => {
  const frame = useCurrentFrame();
  const v = s.visual || [];
  const kedua = Math.round(durasiF * 0.42);
  const kartu = (teks, warna, vis, delay, dari) => h(Pop, { delay, dari, style: { flex: 1 } },
    h('div', { style: { ...cardStyle, padding: '34px 34px', borderTop: `18px solid ${warna}`, display: 'flex', alignItems: 'center', gap: 24, minHeight: 260 } },
      vis ? h(LottieEmoji, { v: vis, size: 170 }) : null,
      h('div', { style: { fontSize: fit(teks, 54, 26, 40), fontWeight: 800, lineHeight: 1.2 } }, plain(teks))));
  const vs = 1 + Math.max(0, Math.sin((frame - kedua) / 4)) * 0.12;
  return h('div', { style: { ...AREA, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 28 } },
    s.judul ? h(KataMuncul, { text: s.judul, hl: props.seri.warna, style: { fontSize: fit(s.judul, 74, 22, 56), fontWeight: 800, marginBottom: 10, lineHeight: 1.1 } }) : null,
    kartu(s.kiri || '-', C.coral, v[0], 6, 'kiri'),
    h(Pop, { delay: kedua - 6, dari: 'skala', style: { alignSelf: 'center' } },
      h('div', { style: { width: 120, height: 120, borderRadius: 60, background: C.ink, color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 44, transform: `scale(${vs})` } }, 'VS')),
    kartu(s.kanan || '-', C.mint, v[1], kedua, 'kanan'));
};

const LayoutIlustrasi = ({ s, props, durasiF }) => {
  const frame = useCurrentFrame();
  const jeda = Math.max(8, Math.round((durasiF * 0.5) / Math.max(1, (s.visual || []).length)));
  const naik = Math.sin(frame / 15) * 10;
  return h('div', { style: { ...AREA, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' } },
    h(KataMuncul, { text: s.judul, hl: props.seri.warna, style: { justifyContent: 'center', fontSize: fit(s.judul, 84, 22, 58), fontWeight: 800, letterSpacing: '-.02em', lineHeight: 1.08 } }),
    h('div', { style: { marginTop: 40, transform: `translateY(${naik}px)` } }, h(Panggung, { visual: s.visual, size: 330, delay: 4, jedaAntar: jeda })),
    s.teks ? h(Pop, { delay: 10 + jeda, style: { marginTop: 40, fontSize: 44, color: C.soft, lineHeight: 1.35, maxWidth: 880 } }, h(Marked, { text: s.teks, hl: props.seri.warna })) : null);
};

const LayoutTip = ({ s, props, durasiF }) => {
  const frame = useCurrentFrame();
  const teks = plain(s.teks || '');
  const n = Math.round(interpolate(frame, [8, Math.max(20, durasiF * 0.7)], [0, teks.length], clamp));
  return h(React.Fragment, null,
    h('div', { style: AREA },
      h(Pop, { style: { ...cardStyle, padding: '44px 48px', position: 'relative' } },
        h('div', { style: { display: 'flex', alignItems: 'center', gap: 18 } },
          (s.visual || [])[0] ? h(LottieEmoji, { v: s.visual[0], size: 90 }) : null,
          h(Chip, { label: plain(s.judul) || 'Tips', warna: props.seri.warna, size: 34 })),
        h('div', { style: { marginTop: 24, fontSize: fit(teks, 54, 70, 40), fontWeight: 700, lineHeight: 1.32, minHeight: 200 } },
          teks.slice(0, n), h('span', { style: { opacity: Math.floor(frame / 8) % 2 ? 0 : 1 } }, n < teks.length ? '▍' : '')),
        h('div', { style: { position: 'absolute', left: 120, bottom: -34, width: 0, height: 0, borderLeft: '30px solid transparent', borderRight: '30px solid transparent', borderTop: '36px solid #fff' } }))),
    h(MaskotHidup, { props, pose: s.pose || 'menunjuk', height: 560, delay: 4, mulaiFrame: s.mulaiF, style: { left: 30, top: 760 } }));
};

const LayoutPenutup = ({ s, props }) => {
  const frame = useCurrentFrame();
  const denyut = 1 + Math.sin(frame / 5) * 0.035;
  return h(React.Fragment, null,
    h('div', { style: AREA },
      h(KataMuncul, { text: s.judul || 'Gimana, *baru tahu*?', hl: props.seri.warna, style: { fontSize: fit(s.judul, 100, 22, 66), fontWeight: 800, letterSpacing: '-.03em', lineHeight: 1.05, maxWidth: 940 } }),
      h(Pop, { delay: 8, style: { marginTop: 50 } },
        h('div', { style: { ...cardStyle, padding: '40px 46px', width: 640, background: C.yellow, border: 0, transform: `scale(${denyut})`, transformOrigin: 'left center' } },
          h('div', { style: { display: 'flex', alignItems: 'center', gap: 14, fontSize: 58, fontWeight: 800 } }, 'Komen SEURO', h(LottieEmoji, { v: (s.visual || [])[0] || { e: '👇' }, size: 80 })),
          h('div', { style: { fontSize: 34, marginTop: 8, fontWeight: 600, lineHeight: 1.3 } }, plain(s.teks) || 'Link Perpustakaan SEURO aku kirim lewat DM')))),
    h(MaskotHidup, { props, pose: s.pose || 'jempol', height: 520, delay: 6, mulaiFrame: s.mulaiF, style: { right: 20, top: 780 } }));
};

const LAYOUT = { hook: LayoutHook, angka: LayoutAngka, proses: LayoutProses, banding: LayoutBanding, ilustrasi: LayoutIlustrasi, tip: LayoutTip, penutup: LayoutPenutup };

// Pembungkus adegan: transisi masuk/keluar + zoom kamera pelan
const Adegan = ({ s, i, props, durasiF }) => {
  const frame = useCurrentFrame();
  const nama = ALIAS[s.layout] || s.layout;
  const Komp = LAYOUT[nama] || LayoutIlustrasi;
  const masuk = interpolate(frame, [0, 10], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const keluar = interpolate(frame, [durasiF - 8, durasiF], [1, 0], clamp);
  const zoom = interpolate(frame, [0, durasiF], [1, 1.05], clamp);
  const arah = i % 2 ? -1 : 1;
  return h(AbsoluteFill, {
    style: { opacity: Math.min(masuk, keluar), transform: `translateX(${(1 - masuk) * 120 * arah}px) scale(${zoom * (0.96 + 0.04 * keluar)})` },
  }, h(Komp, { s, props, pertama: i === 0, durasiF }));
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
  return h('div', { style: { position: 'absolute', left: 60, right: 60, top: 1335, display: 'flex', justifyContent: 'center' } },
    h('div', { style: { background: 'rgba(255,255,255,.95)', borderRadius: 30, padding: '16px 24px', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '6px 12px', boxShadow: '0 10px 30px rgba(0,0,0,.12)', maxWidth: 940 } },
      grup.map((w, k) => {
        const sedang = t >= w.s - 0.03 && t < w.e + 0.05;
        const sejak = Math.max(0, frame - Math.round(w.s * fps));
        const pop = sedang ? 1 + (w.emph ? 0.2 : 0.06) * Math.max(0, 1 - sejak / 8) : 1;
        const getar = w.emph && sedang && sejak < 12 ? Math.sin(sejak * 2.2) * 7 * (1 - sejak / 12) : 0;
        return h('span', {
          key: k,
          style: {
            fontSize: 72, fontWeight: 800, lineHeight: 1.15, padding: '2px 14px', borderRadius: 16,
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
  return h(AbsoluteFill, { style: { fontFamily: FONT, color: C.ink } },
    h(Latar, { warna: seri.warna }),
    (props.scenes || []).map((s, i) => {
      const from = Math.round(s.mulai * fps);
      const durasiF = Math.max(1, Math.round((s.selesai - s.mulai) * fps));
      return h(Sequence, { key: i, from, durationInFrames: durasiF },
        h(Adegan, { s: { ...s, mulaiF: from }, i, props: p, durasiF }));
    }),
    h(TopBar, { seri, progress: frame / durationInFrames }),
    h(Subtitle, { words: props.words, warna: seri.warna }),
    props.voiceUrl ? h(Audio, { src: props.voiceUrl }) : null,
    props.musicUrl ? h(Audio, {
      src: props.musicUrl, loop: true,
      volume: (f) => interpolate(f, [0, 15, durationInFrames - 30, durationInFrames], [0, 0.12, 0.12, 0], clamp),
    }) : null);
};
