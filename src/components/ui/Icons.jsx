/* A small, consistent icon set: 20px grid, 1.6 stroke, round caps. */
const P = (d, extra = {}) => (props) => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...extra} {...props}>{d}</svg>
);

export const I = {
  edit: P(<path d="M12.8 4.2l3 3L7.5 15.5l-3.8.8.8-3.8z M11.2 5.8l3 3" />),
  lock: P(<><rect x="4.5" y="9" width="11" height="8" rx="1.6" /><path d="M7 9V6.5a3 3 0 0 1 6 0V9" /></>),
  cmd: P(<path d="M7.5 7.5h5v5h-5zM7.5 7.5V6a1.5 1.5 0 1 0-1.5 1.5h1.5Zm5 0V6A1.5 1.5 0 1 1 14 7.5h-1.5Zm0 5V14a1.5 1.5 0 1 0 1.5-1.5h-1.5Zm-5 0V14A1.5 1.5 0 1 1 6 12.5h1.5Z" />),
  phone: P(<><rect x="6" y="2.8" width="8" height="14.4" rx="2" /><path d="M9 14.6h2" /></>),
  spark: P(<path d="M10 3.2 11.4 8.6 16.8 10l-5.4 1.4L10 16.8l-1.4-5.4L3.2 10l5.4-1.4Z" />),
  trophy: P(<><path d="M6.5 3.8h7v4a3.5 3.5 0 0 1-7 0Z" /><path d="M6.5 5.2H4.2a2.3 2.3 0 0 0 2.6 3.4M13.5 5.2h2.3a2.3 2.3 0 0 1-2.6 3.4M10 11.3v2.6M7 16.2h6M8 13.9h4" /></>),
  mic: P(<><rect x="7.5" y="3" width="5" height="9" rx="2.5" /><path d="M5 9.6a5 5 0 0 0 10 0M10 14.6v2.4" /></>),
  hand: P(<path d="M7 10V5.2a1.2 1.2 0 0 1 2.4 0V9.4m0-4.9V4a1.2 1.2 0 0 1 2.4 0v5.4m0-4a1.2 1.2 0 0 1 2.4 0v5.2m0-3a1.2 1.2 0 0 1 2.3.4V12a5 5 0 0 1-5 5h-.9a5 5 0 0 1-4-2l-2.3-3.1a1.2 1.2 0 0 1 1.9-1.5L7 11.6" />),
  popout: P(<><rect x="3" y="5" width="11" height="11" rx="2" /><path d="M10 3h7v7M17 3l-6.5 6.5" /></>),
  download: P(<path d="M10 3.5v9m0 0-3.5-3.5M10 12.5l3.5-3.5M4 15.5h12" />),
  card: P(<><rect x="2.8" y="5" width="14.4" height="10" rx="2" /><path d="M5.8 12h4M5.8 9.2h2.6" /><circle cx="13.6" cy="9.6" r="1.4" /></>),
  calendar: P(<><rect x="3.2" y="4.4" width="13.6" height="12.2" rx="2" /><path d="M3.2 8.2h13.6M7 3v2.8M13 3v2.8" /></>),
  wave: P(<path d="M2.8 10h1.6M6.4 6.5v7M9.6 4v12M12.8 7v6M16 9v2" />),
  play: P(<path d="M6.5 4.6v10.8a.6.6 0 0 0 .9.5l8.4-5.4a.6.6 0 0 0 0-1L7.4 4.1a.6.6 0 0 0-.9.5Z" fill="currentColor" stroke="none" />),
  pause: P(<><rect x="5.2" y="4.2" width="3.4" height="11.6" rx="1" fill="currentColor" stroke="none" /><rect x="11.4" y="4.2" width="3.4" height="11.6" rx="1" fill="currentColor" stroke="none" /></>),
  prev: P(<><path d="M5 4.5v11" /><path d="M15.5 5.2v9.6a.5.5 0 0 1-.8.4L8.6 10.4a.5.5 0 0 1 0-.8l6.1-4.8a.5.5 0 0 1 .8.4Z" fill="currentColor" stroke="none" /></>),
  next: P(<><path d="M15 4.5v11" /><path d="M4.5 5.2v9.6a.5.5 0 0 0 .8.4l6.1-4.8a.5.5 0 0 0 0-.8L5.3 4.8a.5.5 0 0 0-.8.4Z" fill="currentColor" stroke="none" /></>),
  back: P(<path d="M12.5 4.5 7 10l5.5 5.5" />),
  chevron: P(<path d="m6 8 4 4 4-4" />),
  soundOn: P(<><path d="M3.5 8v4h3l4 3.5v-11L6.5 8z" /><path d="M13.5 7.2a4 4 0 0 1 0 5.6M15.6 5a7 7 0 0 1 0 10" /></>),
  soundOff: P(<><path d="M3.5 8v4h3l4 3.5v-11L6.5 8z" /><path d="m13.5 8 4 4m0-4-4 4" /></>),
  cc: P(<><rect x="2.5" y="4.5" width="15" height="11" rx="2.5" /><path d="M8.6 8.4a2 2 0 1 0 0 3.2M14.1 8.4a2 2 0 1 0 0 3.2" /></>),
  expand: P(<path d="M3.5 7.5v-4h4M16.5 7.5v-4h-4M3.5 12.5v4h4M16.5 12.5v4h-4" />),
  export: P(<><path d="M10 12.5V3.5M6.5 7 10 3.5 13.5 7" /><path d="M4 11v4.5a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V11" /></>),
  search: P(<><circle cx="9" cy="9" r="5" /><path d="m13 13 3.5 3.5" /></>),
  film: P(<><rect x="3" y="3.5" width="14" height="13" rx="2" /><path d="M6.5 3.5v13M13.5 3.5v13M3 7h3.5M3 10h3.5M3 13h3.5M13.5 7H17M13.5 10H17M13.5 13H17" /></>),
  edits: P(<><rect x="3" y="4" width="14" height="10" rx="2" /><path d="M6 17h8" /></>),
  chart: P(<><path d="M4 16V9M8.5 16V5M13 16v-5M17 16V7" /></>),
  trash: P(<><path d="M4 6h12M8 6V4.5h4V6M5.5 6l.8 10a1 1 0 0 0 1 .9h5.4a1 1 0 0 0 1-.9l.8-10" /></>),
  book: P(<><path d="M10 5.5C8.5 4.5 6.5 4 3.5 4v11c3 0 5 .5 6.5 1.5 1.5-1 3.5-1.5 6.5-1.5V4c-3 0-5 .5-6.5 1.5Z" /><path d="M10 5.5v11" /></>),
  plus: P(<path d="M10 4.5v11M4.5 10h11" />),
  close: P(<path d="m5.5 5.5 9 9m0-9-9 9" />),
  check: P(<path d="m4.5 10.5 3.5 3.5 7.5-8" />),
  up: P(<path d="m6 12 4-4 4 4" />),
  down: P(<path d="m6 8 4 4 4-4" />),
  link: P(<><path d="M8.5 11.5a3 3 0 0 0 4.2 0l2.6-2.6a3 3 0 0 0-4.2-4.2l-.9.9" /><path d="M11.5 8.5a3 3 0 0 0-4.2 0l-2.6 2.6a3 3 0 0 0 4.2 4.2l.9-.9" /></>),
  arrowUpRight: P(<path d="M6.5 13.5 13.5 6.5M7.5 6.5h6v6" />),
  eye: P(<><path d="M2.5 10s2.7-5 7.5-5 7.5 5 7.5 5-2.7 5-7.5 5-7.5-5-7.5-5Z" /><circle cx="10" cy="10" r="2.2" /></>),
  eyeOff: P(<><path d="M2.5 10s2.7-5 7.5-5c1.4 0 2.6.4 3.6 1M17.5 10s-2.7 5-7.5 5c-1.4 0-2.6-.4-3.6-1" /><path d="m4 16 12-12" /></>),
  upload: P(<><path d="M10 13V4M6.5 7.5 10 4l3.5 3.5" /><path d="M4 13.5v2a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-2" /></>),
  logout: P(<><path d="M12 6V4.5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V14" /><path d="M9 10h8M14.5 7.5 17 10l-2.5 2.5" /></>),
  sidebar: P(<><rect x="3" y="4" width="14" height="12" rx="2" /><path d="M8 4v12" /></>),
  inspector: P(<><rect x="3" y="4" width="14" height="12" rx="2" /><path d="M12 4v12" /></>),
  live: P(<circle cx="10" cy="10" r="3.2" fill="currentColor" stroke="none" />),
  user: P(<><circle cx="10" cy="7" r="3" /><path d="M4 16.5c1.2-3 3.4-4.5 6-4.5s4.8 1.5 6 4.5" /></>),
  layers: P(<><path d="m10 3.5 7 3.8-7 3.8-7-3.8z" /><path d="m3 11 7 3.8 7-3.8" /></>),
  key: P(<><rect x="3" y="6" width="14" height="9" rx="2" /><path d="M6 9h1M9 9h1M12 9h1M7 12h6" /></>),
  quote: P(<path d="M8 6.5c-2 .6-3 2-3 4.2V14h3.5v-3.5H6.6M15 6.5c-2 .6-3 2-3 4.2V14h3.5v-3.5h-1.9" />),
  settings: P(<><circle cx="10" cy="10" r="2.5" /><path d="M10 2.8v2M10 15.2v2M17.2 10h-2M4.8 10h-2M15.1 4.9l-1.4 1.4M6.3 13.7l-1.4 1.4M15.1 15.1l-1.4-1.4M6.3 6.3 4.9 4.9" /></>),
  drag: P(<><circle cx="7.5" cy="6" r=".9" fill="currentColor" /><circle cx="12.5" cy="6" r=".9" fill="currentColor" /><circle cx="7.5" cy="10" r=".9" fill="currentColor" /><circle cx="12.5" cy="10" r=".9" fill="currentColor" /><circle cx="7.5" cy="14" r=".9" fill="currentColor" /><circle cx="12.5" cy="14" r=".9" fill="currentColor" /></>),
  copy: P(<><rect x="7" y="7" width="9.5" height="9.5" rx="2" /><path d="M13 7V5a1.5 1.5 0 0 0-1.5-1.5h-6A1.5 1.5 0 0 0 4 5v6A1.5 1.5 0 0 0 5.5 12.5H7" /></>),
};

/**
 * The Takes wordmark. Pure type: the name set in the display serif, with a small
 * tally light after it that glows like a camera's REC lamp while an edit plays.
 */
export function Wordmark({ name = 'Takes', by, live = false, size = 'md' }) {
  return (
    <span className={`wm wm-${size} ${live ? 'is-live' : ''}`} aria-label={by ? `${name} by ${by}` : name}>
      <span className="wm-name" aria-hidden="true">{name}</span>
      <span className="wm-rec" aria-hidden="true" />
      {by && <span className="wm-by" aria-hidden="true">by {by}</span>}
    </span>
  );
}

/** The Takes mark: a clapperboard folded into a T. Original artwork. */
export function Mark({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect x="1" y="1" width="30" height="30" rx="8" fill="#141413" />
      <path d="M8 13h16v10.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 8 23.5z" fill="#faf9f5" />
      <path d="M8 13 9.4 8.2 24 6.6l.6 2.3z" fill="#cc785c" />
      <path d="M12.2 8.9 11.8 12.4M16.4 8.4l-.4 3.6M20.6 7.9l-.4 3.6" stroke="#141413" strokeWidth="1.4" />
      <path d="M13 17h6M16 17v5" stroke="#141413" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
