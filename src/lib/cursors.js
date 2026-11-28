/**
 * Custom cursors drawn as SVG and handed to the OS via CSS `cursor: url()`.
 * The OS renders them, so they track at hardware speed with zero lag.
 */
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
const uri = (s) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;

const INK = '#141413';
const IVORY = '#faf9f5';
const CLAY = '#cc785c';

const arrow = svg(28, 28, `
  <path d="M6 3.5 L6 21.2 L10.6 17.1 L13.6 24 L16.7 22.7 L13.8 15.9 L19.8 15.6 Z" fill="${INK}" stroke="${IVORY}" stroke-width="1.6" stroke-linejoin="round"/>`);

const point = svg(32, 32, `
  <circle cx="16" cy="16" r="10.5" fill="rgba(250,249,245,0.55)" stroke="${IVORY}" stroke-width="3"/>
  <circle cx="16" cy="16" r="10.5" fill="none" stroke="${INK}" stroke-width="1.4"/>
  <circle cx="16" cy="16" r="2.6" fill="${CLAY}"/>`);

const scrub = svg(32, 32, `
  <rect x="14.6" y="4" width="2.8" height="24" rx="1.4" fill="${CLAY}" stroke="${IVORY}" stroke-width="1.2"/>
  <path d="M10 12 L5.5 16 L10 20" fill="none" stroke="${IVORY}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M22 12 L26.5 16 L22 20" fill="none" stroke="${IVORY}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M10 12 L5.5 16 L10 20" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M22 12 L26.5 16 L22 20" fill="none" stroke="${INK}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`);

const play = svg(44, 44, `
  <circle cx="22" cy="22" r="17" fill="rgba(250,249,245,0.9)" stroke="${INK}" stroke-width="1.4"/>
  <path d="M18.5 15.5 L29 22 L18.5 28.5 Z" fill="${INK}"/>`);

const pause = svg(44, 44, `
  <circle cx="22" cy="22" r="17" fill="rgba(250,249,245,0.9)" stroke="${INK}" stroke-width="1.4"/>
  <rect x="16.5" y="15.5" width="4" height="13" rx="1.2" fill="${INK}"/><rect x="23.5" y="15.5" width="4" height="13" rx="1.2" fill="${INK}"/>`);

const grab = svg(32, 32, `
  <circle cx="16" cy="16" r="9" fill="${INK}" stroke="${IVORY}" stroke-width="2"/>
  <path d="M12 16 h8 M16 12 v8" stroke="${IVORY}" stroke-width="1.6" stroke-linecap="round"/>`);

export function installCursors() {
  const r = document.documentElement.style;
  r.setProperty('--cur-arrow', `${uri(arrow)} 6 4, default`);
  r.setProperty('--cur-point', `${uri(point)} 16 16, pointer`);
  r.setProperty('--cur-scrub', `${uri(scrub)} 16 16, ew-resize`);
  r.setProperty('--cur-play', `${uri(play)} 22 22, pointer`);
  r.setProperty('--cur-pause', `${uri(pause)} 22 22, pointer`);
  r.setProperty('--cur-grab', `${uri(grab)} 16 16, grab`);
}
