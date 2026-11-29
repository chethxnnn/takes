import { ART_KEYS, ART_NAMES } from '../art/Art';
import { TOKEN_HELP } from '../../lib/tokens';
import { TONES } from '../../lib/sequence';

const vis = { key: 'visible', label: 'Visible on the site', type: 'toggle', def: true };

export const SECTIONS = [
  {
    key: 'profile', group: 'You', label: 'Profile', kind: 'single', icon: 'user',
    blurb: 'Your name, the lines on the cold open, contact details and links. These appear everywhere.',
    fields: [
      { key: 'name', label: 'Full name', type: 'text' },
      { key: 'shortName', label: 'Short name', type: 'text', hint: 'Used in small places like "Takes by Chethan".' },
      { key: 'headline', label: 'Headline', type: 'text', hint: 'Leave empty (recommended) and it always follows your current job, for example "Software Engineer at KPMG India". Typing "{role} at {company}" does the same. ' + TOKEN_HELP },
      { key: 'tagline', label: 'Tagline', type: 'text' },
      { key: 'lede', label: 'Opening line', type: 'textarea', hint: 'The paragraph under your name on the cold open. ' + TOKEN_HELP },
      { key: 'bio', label: 'Bio', type: 'textarea', hint: TOKEN_HELP },
      { key: 'location', label: 'Location', type: 'text' },
      { key: 'status', label: 'Availability', type: 'text', hint: 'For example "Open to new work".' },
      { key: 'email', label: 'Public email', type: 'text', hint: 'Only a professional inbox. Leave empty and every "write to me" goes to your LinkedIn instead, so no personal address appears anywhere.' },
      { key: 'resumeUrl', label: 'Résumé link', type: 'url' },
      { key: 'born', label: 'Date of birth', type: 'text', hint: 'YYYY-MM-DD. Your age is worked out from this every day, so every {age} and {yearsWords} on the site goes up on your birthday by itself.' },
      { key: 'hindiLine', label: 'Hindi line', type: 'text' },
      { key: 'hindiNote', label: 'Hindi line note', type: 'text' },
      { key: 'socials', label: 'Links', type: 'pairs', a: 'label', b: 'url', aLabel: 'Label', bLabel: 'URL' },
    ],
  },
  {
    key: 'chapters', group: 'Story', label: 'Chapters', kind: 'list', icon: 'book', prefix: 'ch', title: (x) => x.title, sub: (x) => x.when,
    blurb: 'Your story, one chapter per clip. The text becomes the live captions and the screenplay dialogue.',
    fields: [
      { key: 'title', label: 'Title', type: 'text' },
      { key: 'when', label: 'When', type: 'text', hint: 'Shown on the clip, for example "2015" or "2020 to 2022".' },
      { key: 'year', label: 'Year', type: 'number', hint: 'Used for the year flags on the timeline.' },
      { key: 'art', label: 'Illustration', type: 'select', options: ART_KEYS.map((k) => [k, ART_NAMES[k] || k]) },
      { key: 'artLabel', label: 'Illustration label', type: 'text', hint: 'The word on the diary, the sign on the boss door, or the caption under your photo.' },
      { key: 'image', label: 'Photo', type: 'image', hint: 'Used by the "Your photo" illustration.' },
      { key: 'text', label: 'Story text', type: 'textarea', rows: 7, hint: 'Each sentence becomes one caption. Tokens like {company} work here.' },
      { key: 'voice', label: 'Voice-over', type: 'voice', hint: 'Upload an MP3 (for example from the Goonj voice tool). The clip length and caption timing follow it.' },
      { key: 'slug', label: 'Screenplay scene heading', type: 'text', hint: 'For example "INT. HACKATHON HALL - 3:00 AM".' },
      { key: 'action', label: 'Screenplay action line', type: 'textarea' },
      { key: 'margin', label: "Director's margin note", type: 'text' },
      vis,
    ],
  },
  {
    key: 'notes', group: 'Story', label: 'Bloopers', kind: 'list', icon: 'quote', prefix: 'nt', title: (x) => x.title, sub: (x) => x.label,
    blurb: 'Short cards for the Bloopers edit. Style "Media offline" turns the card red.',
    fields: [
      { key: 'label', label: 'Label', type: 'text' },
      { key: 'title', label: 'Title', type: 'text' },
      { key: 'body', label: 'Body', type: 'textarea' },
      { key: 'style', label: 'Style', type: 'select', options: [['plain', 'Plain card'], ['offline', 'Media offline']] },
      vis,
    ],
  },
  {
    key: 'projects', group: 'Work', label: 'Projects', kind: 'list', icon: 'edits', prefix: 'pj', title: (x) => x.title, sub: (x) => `${x.status || ''}${x.featured ? ' · featured' : ''}`, thumb: (x) => x.image,
    blurb: 'Featured projects play first. The screenshot goes on the laptop and in the screenplay.',
    fields: [
      { key: 'title', label: 'Title', type: 'text' },
      { key: 'subtitle', label: 'Subtitle', type: 'text' },
      { key: 'type', label: 'Type', type: 'select', options: [['Personal', 'Personal'], ['College', 'College'], ['Client', 'Client'], ['Work', 'Work']] },
      { key: 'status', label: 'Status', type: 'select', options: [['Shipped', 'Shipped'], ['In progress', 'In progress'], ['Paused', 'Paused']] },
      { key: 'year', label: 'Year', type: 'number' },
      { key: 'featured', label: 'Featured', type: 'toggle' },
      { key: 'summary', label: 'One line summary', type: 'textarea', rows: 2 },
      { key: 'description', label: 'Full description', type: 'textarea', rows: 6, hint: 'A new line starts a new paragraph.' },
      { key: 'stack', label: 'Stack', type: 'tags' },
      { key: 'image', label: 'Screenshot', type: 'image' },
      { key: 'liveUrl', label: 'Live link', type: 'url' },
      { key: 'codeUrl', label: 'Code link', type: 'url' },
      { key: 'narration', label: 'Narration (voice-over script)', type: 'narration', flat: true, hint: 'What the project clip says and captions, one caption per sentence. Leave empty and Takes writes one from the fields above, in the same voice as your chapters. Tokens work here.' },
      { key: 'voice', label: 'Voice-over', type: 'voice', hint: 'Generated by the voice tool together with the chapters, or upload your own MP3.' },
      vis,
    ],
  },
  {
    key: 'experience', group: 'Work', label: 'Experience', kind: 'list', icon: 'key', prefix: 'jb', title: (x) => `${x.role} at ${x.company}`, sub: (x) => `${x.start} to ${x.end || 'present'}`,
    blurb: 'Switching jobs? Add the new one here with End empty, and type an End date on the old one. The headline, cold open, current job clip, screenplay and every {company} or {role} line update on their own. Order does not matter: current first, then newest.',
    fields: [
      { key: 'company', label: 'Company', type: 'text' },
      { key: 'role', label: 'Role', type: 'text' },
      { key: 'location', label: 'Location', type: 'text' },
      { key: 'start', label: 'Start', type: 'text', hint: 'For example "Jan 2026".' },
      { key: 'end', label: 'End', type: 'text' },
      { key: 'summary', label: 'Summary', type: 'textarea', rows: 2 },
      { key: 'points', label: 'What you did', type: 'lines', hint: 'One point per line.' },
      { key: 'stack', label: 'Stack', type: 'tags' },
      vis,
    ],
  },
  {
    key: 'education', group: 'Work', label: 'Education', kind: 'list', icon: 'book', prefix: 'ed', title: (x) => x.degree, sub: (x) => x.school,
    blurb: 'The report card clip and the screenplay supers.',
    fields: [
      { key: 'school', label: 'School', type: 'text' }, { key: 'degree', label: 'Degree', type: 'text' }, { key: 'years', label: 'Years', type: 'text' },
      { key: 'score', label: 'Score', type: 'text' }, { key: 'scoreLabel', label: 'Score unit', type: 'text', hint: 'For example "CGPA" or "percent".' },
      { key: 'notes', label: 'Notes', type: 'text' }, vis,
    ],
  },
  {
    key: 'skills', group: 'Work', label: 'Toolkit', kind: 'list', icon: 'key', prefix: 'sk', title: (x) => x.group, sub: (x) => (x.items || []).join(', '),
    blurb: 'Each group becomes a colour of keycap on the keyboard clip.',
    fields: [{ key: 'group', label: 'Group', type: 'text' }, { key: 'items', label: 'Tools', type: 'tags' }, vis],
  },
  {
    key: 'channels', group: 'Media', label: 'Channels', kind: 'list', icon: 'film', prefix: 'cn', title: (x) => x.name, sub: (x) => `${x.platform} · ${x.handle}`, thumb: (x) => x.avatar,
    blurb: 'Your accounts, shown on a phone. If live numbers are connected they replace the stat you type here.',
    fields: [
      { key: 'platform', label: 'Platform', type: 'select', options: [['instagram', 'Instagram'], ['youtube', 'YouTube'], ['linkedin', 'LinkedIn'], ['github', 'GitHub'], ['x', 'X']] },
      { key: 'name', label: 'Account name', type: 'text' }, { key: 'handle', label: 'Handle', type: 'text' }, { key: 'url', label: 'Profile link', type: 'url' },
      { key: 'avatar', label: 'Avatar', type: 'image', hint: 'Optional. Left empty, Takes tries to fetch it.' },
      { key: 'statValue', label: 'Stat', type: 'text' }, { key: 'statLabel', label: 'Stat label', type: 'text' },
      { key: 'description', label: 'Description', type: 'textarea' }, vis,
    ],
  },
  {
    key: 'stats', group: 'Media', label: 'Live numbers', kind: 'single', icon: 'chart',
    blurb: 'Which accounts to count automatically, and the fallback numbers used when live data is not available.',
    fields: [
      { key: 'youtubeHandles', label: 'YouTube handles', type: 'tags', hint: 'Counted live when the server has a YOUTUBE_API_KEY.' },
      { key: 'githubUser', label: 'GitHub username', type: 'text', hint: 'Counted live, no key needed.' },
      { key: 'instagramUsernames', label: 'Instagram usernames', type: 'tags', hint: 'Counted live when the server has an Instagram Graph token.' },
      { key: 'manual', label: 'Fallback numbers', type: 'group', fields: [
        { key: 'totalViews', label: 'Total views', type: 'number' }, { key: 'audience', label: 'Total audience', type: 'number' },
        { key: 'instagramViews', label: 'Instagram views', type: 'number' }, { key: 'instagramFollowers', label: 'Instagram followers', type: 'number' },
        { key: 'youtubeViews', label: 'YouTube views', type: 'number' }, { key: 'youtubeSubscribers', label: 'YouTube subscribers', type: 'number' },
        { key: 'linkedinConnections', label: 'LinkedIn connections', type: 'number' }, { key: 'githubFollowers', label: 'GitHub followers', type: 'number' },
      ] },
    ],
  },
  {
    key: 'videos', group: 'Media', label: 'Footage', kind: 'list', icon: 'play', prefix: 'vd', title: (x) => x.title, sub: (x) => x.url, thumb: (x) => x.poster,
    blurb: 'Drop in any YouTube link or MP4 file. Visible clips play inside the Off the Clock edit and the footage bin.',
    fields: [
      { key: 'title', label: 'Title', type: 'text' }, { key: 'url', label: 'Video link', type: 'url', hint: 'YouTube (watch, shorts or youtu.be) or a direct .mp4 link.' },
      { key: 'poster', label: 'Poster image', type: 'image', hint: 'Optional. YouTube thumbnails are picked automatically.' },
      { key: 'caption', label: 'Caption', type: 'textarea', rows: 2 }, vis,
    ],
  },
  {
    key: 'passions', group: 'Media', label: 'Passions', kind: 'list', icon: 'film', prefix: 'ps', title: (x) => x.title, sub: (x) => (x.tools || []).join(', '),
    blurb: 'Each one becomes a contact sheet. Tools fill the frames.',
    fields: [{ key: 'title', label: 'Title', type: 'text' }, { key: 'frame', label: 'Frame number', type: 'text' }, { key: 'tools', label: 'Tools', type: 'tags' }, { key: 'description', label: 'Description', type: 'textarea' }, vis],
  },
  {
    key: 'sequences', group: 'The film', label: 'Edits', kind: 'list', icon: 'layers', prefix: 'ed', title: (x) => x.name, sub: (x) => x.logline,
    blurb: 'The cuts on the Projects screen. Each edit is an ordered list of clips you can mix freely.',
    fields: [
      { key: 'name', label: 'Name', type: 'text' }, { key: 'logline', label: 'Logline', type: 'text', hint: TOKEN_HELP },
      { key: 'tone', label: 'Colour', type: 'select', options: Object.keys(TONES).map((k) => [k, k[0].toUpperCase() + k.slice(1)]) },
      { key: 'cover', label: 'Cover clip number', type: 'number', hint: 'Which clip (counting from 0) is used as the thumbnail.' },
      { key: 'scenes', label: 'Clips, in order', type: 'scenes' }, vis,
    ],
  },
  {
    key: 'cinema', group: 'The film', label: 'Cinema', kind: 'single', icon: 'film',
    blurb: 'The /cinema experience: box office, certificate, interval and credits. The film itself is built from your chapters and featured projects, so it updates by itself. ' + TOKEN_HELP,
    fields: [
      { key: 'theatre', label: 'Theatre name', type: 'text', hint: 'Shown on the box office, the poster and the ticket.' },
      { key: 'screen', label: 'Screen', type: 'text', hint: 'For example "Audi 1".' },
      { key: 'rating', label: 'Certificate', type: 'text', hint: 'For example "U/A 13+". The board on the certificate is fictional.' },
      { key: 'genres', label: 'Genres', type: 'text' },
      { key: 'languages', label: 'Languages', type: 'text' },
      { key: 'warnings', label: 'Certificate notes', type: 'tags', hint: 'The funny "contains" lines on the certificate. Up to four show.' },
      { key: 'silence', label: 'Phones notice', type: 'text', hint: 'The first card in the hall.' },
      { key: 'intervalAfter', label: 'Interval after chapter', type: 'chapterSelect', hint: 'Every chapter after this one becomes a choice at the interval, with Things I built and Meri media.' },
      { key: 'intervalTitle', label: 'Interval title', type: 'text' },
      { key: 'intervalLine', label: 'Interval line', type: 'text' },
      { key: 'thanks', label: 'Special thanks', type: 'tags', hint: 'Rolled in the end credits, after the visitor\'s own name.' },
      { key: 'disclaimer', label: 'Credits disclaimer', type: 'text' },
      { key: 'stingerLine', label: 'Post-credits line', type: 'text', hint: 'Under "Coming soon" and your in-progress project.' },
      { key: 'returnLine', label: 'Last line of the film', type: 'text' },
    ],
  },
  {
    key: 'multiverse', group: 'The film', label: 'Multiverse', kind: 'list', icon: 'film', prefix: 'mv', title: (x) => x.title, sub: (x) => x.code,
    blurb: 'The /multiverse dial: what-if versions of a chapter. Each one forks from a real chapter and is clearly labelled as fiction. The intro and the line that stays true in every universe are under Words.',
    fields: [
      vis,
      { key: 'title', label: 'Title', type: 'text', hint: 'The thing that went differently, for example "The password held."' },
      { key: 'chapter', label: 'Forks from chapter', type: 'chapterSelect' },
      { key: 'code', label: 'Universe code', type: 'text', hint: 'A label on the dial, for example "E-2015-C".' },
      { key: 'text', label: 'What happens there', type: 'textarea', rows: 6, hint: 'First person, like the chapters. Keep it short.' },
      { key: 'tint', label: 'Picture', type: 'select', options: [['sepia', 'Sepia'], ['mono', 'Black and white'], ['cool', 'Cool'], ['warm', 'Warm'], ['invert', 'Negative']] },
    ],
  },
  {
    key: 'settings', group: 'Site', label: 'Settings', kind: 'single', icon: 'settings',
    blurb: 'Page title, the loading screen lines and defaults.',
    fields: [
      { key: 'appName', label: 'App name', type: 'text', hint: 'Shown in the top bar.' },
      { key: 'timezone', label: 'Home time zone', type: 'select', options: [['Asia/Kolkata', 'India (IST)'], ['Asia/Dubai', 'Dubai'], ['Asia/Singapore', 'Singapore'], ['Europe/London', 'London'], ['Europe/Berlin', 'Berlin'], ['America/New_York', 'New York'], ['America/Los_Angeles', 'Los Angeles'], ['Australia/Sydney', 'Sydney']], hint: 'Your age changes at midnight here, for every visitor.' },
      { key: 'siteTitle', label: 'Browser tab title', type: 'text' }, { key: 'metaDescription', label: 'Search description', type: 'textarea', rows: 2 },
      { key: 'loaderLine1', label: 'Loading screen, line one', type: 'text' }, { key: 'loaderLine2', label: 'Loading screen, line two', type: 'text' },
      { key: 'defaultSequence', label: 'Featured edit', type: 'sequenceSelect' },
      { key: 'soundDefault', label: 'Sound on by default', type: 'toggle' },
      { key: 'accent', label: 'Accent colour', type: 'color' },
      { key: 'onSet', label: 'On set right now', type: 'text', hint: 'A live note on the home screen, for example "Editing the KPMG chapter". Leave empty to show only your latest GitHub push.' },
      { key: 'calUrl', label: 'Booking link', type: 'url', hint: 'A Cal.com (or Calendly) link for "Book a screening" and "Book a call". Leave empty to use email.' },
      { key: 'bgMusicUrl', label: 'Background music', type: 'url', hint: 'A YouTube video or playlist link. Visitors see a Music button and can turn it on; it never plays by itself.' },
    ],
  },
];

SECTIONS.splice(SECTIONS.findIndex((x) => x.key === 'settings'), 0, {
  key: 'copy', group: 'Site', label: 'Words', kind: 'single', icon: 'quote',
  blurb: 'Every other line of text on the site and in the screenplay. ' + TOKEN_HELP,
  fields: [
    { key: 'g1', flat: true, label: 'Projects screen', type: 'group', fields: [
      { key: 'homeHeadline', label: 'Headline', type: 'text' }, { key: 'homeSub', label: 'Sub line', type: 'textarea', rows: 2 },
      { key: 'newProjectTitle', label: 'New project card title', type: 'text' }, { key: 'newProjectSub', label: 'New project card line', type: 'text' },
    ] },
    { key: 'g2', flat: true, label: 'Clips', type: 'group', fields: [
      { key: 'titleKicker', label: 'Cold open kicker', type: 'text' }, { key: 'clapperProduction', label: 'Clapperboard production', type: 'text' },
      { key: 'workKicker', label: 'Project kicker', type: 'text' }, { key: 'jobKicker', label: 'Experience kicker', type: 'text' },
      { key: 'eduKicker', label: 'Education kicker', type: 'text' }, { key: 'eduTitle', label: 'Education title', type: 'text' },
      { key: 'kitKicker', label: 'Toolkit kicker', type: 'text' }, { key: 'kitTitle', label: 'Toolkit title', type: 'text' },
      { key: 'statsKicker', label: 'Media kicker', type: 'text' }, { key: 'statsCaption', label: 'Media caption', type: 'text' },
      { key: 'passionKicker', label: 'Passions kicker', type: 'text' }, { key: 'passionNote', label: 'Passions sticky note', type: 'text' },
      { key: 'footageKicker', label: 'Footage kicker', type: 'text' }, { key: 'blooperFoot', label: 'Blooper footer', type: 'text' },
      { key: 'scoreTrack', label: 'Timeline music track name', type: 'text', hint: 'The fake file name on the A2 Score track.' },
      { key: 'exportKicker', label: 'Contact kicker', type: 'text' }, { key: 'exportTitle', label: 'Contact title', type: 'text' },
      { key: 'exportSub', label: 'Contact sub line', type: 'text' }, { key: 'exportFormats', label: 'Contact formats', type: 'tags' },
    ] },
    { key: 'g3', flat: true, label: 'Screenplay', type: 'group', fields: [
      { key: 'scriptTitle', label: 'Title', type: 'text' }, { key: 'scriptBy', label: 'By line', type: 'text' },
      { key: 'scriptBased', label: 'Based on line', type: 'text' }, { key: 'scriptEnd', label: 'End line', type: 'text' },
      { key: 'scriptEnd2', label: 'After the end', type: 'text' }, { key: 'sequelLabel', label: 'Contact label', type: 'text' },
    ] },
    { key: 'g4', flat: true, label: 'Multiverse', type: 'group', fields: [
      { key: 'multiverseIntro', label: 'Intro', type: 'textarea', rows: 3 },
      { key: 'multiverseConstant', label: 'True in every universe', type: 'text' },
    ] },
  ],
});

export const GROUPS = [...new Set(SECTIONS.map((s) => s.group))];
