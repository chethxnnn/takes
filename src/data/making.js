/**
 * The Making Of: real excerpts of this site's own source, and its git history.
 * Excerpts are cut by an anchor line, so they stay correct as the files change.
 */
import clock from '../lib/clock.js?raw';
import sequence from '../lib/sequence.js?raw';
import score from '../lib/score.js?raw';
import film from '../components/cinema/film.js?raw';
import senses from '../lib/senses.js?raw';
import log from './buildlog.json';

function cut(src, anchor, n) {
  const lines = src.split('\n');
  const i = Math.max(0, lines.findIndex((l) => l.includes(anchor)));
  return lines.slice(i, i + n).join('\n').trimEnd();
}

export const CODE = [
  { id: 'clock', file: 'src/lib/clock.js', title: 'One clock for everything', note: 'Every animation on this site reads a single number, --p, from 0 to 1. The editor writes it sixty times a second. Nothing re-renders to move; CSS does the work.', code: cut(clock, 'export const clock', 18) },
  { id: 'captions', file: 'src/lib/sequence.js', title: 'Captions that keep time', note: 'The voice-over script records when each sentence starts. Captions look those times up, so subtitles never drift from the audio, even when you scrub.', code: cut(sequence, 'export function captionIndex', 18) },
  { id: 'score', file: 'src/lib/score.js', title: 'A score with no audio files', note: 'The film music is synthesised in your browser: a pad and a pluck per mood, scheduled a little ahead of time so it never stutters.', code: cut(score, 'function tick()', 17) },
  { id: 'interval', file: 'src/components/cinema/film.js', title: 'The interval decides part two', note: 'Whatever you pick at the interval becomes reel two, in the order you picked it. New chapters join the film by themselves.', code: cut(film, 'export function reelTwo', 6) },
  { id: 'clap', file: 'src/lib/senses.js', title: 'Clap to cut', note: 'A clap is a sharp peak far above the room’s background level. The background level keeps learning, so a noisy café does not count as applause.', code: cut(senses, 'const loop = () => {', 12) },
];

export const COMMITS = log;
