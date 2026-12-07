import React from 'react';
import { Composition, Still } from 'remotion';
import { h } from './theme.js';
import { Reel } from './Reel.js';
import { Cover, Slide } from './Still.js';

const FPS = 30;

export const Root = () => h(React.Fragment, null,
  h(Composition, {
    id: 'Reel', component: Reel, width: 1080, height: 1920, fps: FPS, durationInFrames: FPS * 30,
    defaultProps: { durasi: 30, scenes: [], words: [], seri: { label: 'SEURO', warna: '#FFD43B' }, assetBase: '' },
    calculateMetadata: ({ props }) => ({ durationInFrames: Math.max(FPS * 3, Math.ceil((props.durasi || 30) * FPS)) }),
  }),
  h(Still, { id: 'Cover', component: Cover, width: 1080, height: 1920, defaultProps: { judul: 'Judul', seri: { label: 'SEURO', warna: '#FFD43B' }, assetBase: '' } }),
  h(Still, { id: 'Slide', component: Slide, width: 1080, height: 1350, defaultProps: { jenis: 'poin', judul: 'Judul', teks: 'Teks', seri: { label: 'SEURO', warna: '#FFD43B' }, assetBase: '' } }),
);
