import {icon} from '../icons.js';

// Somente símbolos locais. Os nomes vêm do mapa fixo de navegação.
const strokes={
  owner:'M3 17 2 6l5.5 4L12 3l4.5 7L22 6l-1 11zM5 21h14',
  counter:'M4 14V9a8 8 0 0 1 16 0v7q0 5-6 5h-2M4 10H3q-1 0-1 2v3q0 2 2 2h3v-7ZM20 10h1q1 0 1 2v3q0 2-2 2h-3v-7Z',
  cook:'M5 14a5 5 0 1 1 2-10 6 6 0 0 1 10 0 5 5 0 1 1 2 10v7H5Zm0 3h14m-9-6v3m4-3v3',
  rider:'M8 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm14 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM8 18h4l4-8h-5m4-5h2l2 14m-7-7H2V5h8v7M6 5v3',
  switch:'M3 7h17l-4-4M21 17H4l4 4',
  enter:'M14 4h5q2 0 2 2v12q0 2-2 2h-5M3 12h12m-5-5 5 5-5 5',
  arrow:'m9 6 6 6-6 6',
  external:'M14 3h7v7m0-7L10 14m0-10H5q-2 0-2 2v13q0 2 2 2h13q2 0 2-2v-5',
  restore:'M3 4v6h6M3.5 10A9 9 0 1 1 4 16',
  sidebar:'M4 3h16q2 0 2 2v14q0 2-2 2H4q-2 0-2-2V5q0-2 2-2ZM9 3v18m-4-14h1m-1 4h1',
  menu:'M3 6h18M3 12h18M3 18h18',
  orders:'M5 3h14v19l-4-2-3 2-3-2-4 2ZM9 8h6m-6 4h6m-6 4h3',
  staff:'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2m10-14a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Zm5-3a3.5 3.5 0 0 1 0 7m0 4q5 1 5 6',
  cash:'M20 8V5L6 6a3 3 0 1 0 0 6h15v6a2 2 0 0 1-2 2H6q-3 0-3-3V9m1 1h16l1 2m0 2h-5v3h5',
  chart:'M3 3v18h18M8 16v-5m5 5V5m5 11V8',
  settings:'M3 7h9m6 0h3M3 17h3m6 0h9M18 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm-6 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  history:'M3 4v6h6M3.5 10A9 9 0 1 1 4 16M12 7v6l3 2',
  ready:'M21 12a9 9 0 1 1-4-7m-9 6 4 4 9-10',
  tools:'m4 3 7 7M3 7l4-4m0 0 4 7-4 1-4-4m11 7 6 6M4 20 20 4m-4 0h4v4',
  info:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 11v5m0-9v.5',
  home:'M3 10 12 3l9 7v9a2 2 0 0 1-2 2h-4v-8H9v8H5a2 2 0 0 1-2-2Z',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  route:'M8 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm14 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM8 6h9a3 3 0 0 1 0 6H7a3 3 0 0 0 0 6h9',
  bell:'M2 17a10 10 0 0 1 20 0Zm0 4h20M10 3h4m-2 0v4',
  box:'m3 7 9-5 9 5v10l-9 5-9-5Zm0 0 9 5 9-5m-9 5v10m-5-17 10 5v4',
  tag:'M3 3h9l10 10-9 9L3 12ZM8 8h.1'
};
export function glyph(name,size=20){
  if(!Object.hasOwn(strokes,name))return icon(name,size);
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${strokes[name]}"/></svg>`;
}
