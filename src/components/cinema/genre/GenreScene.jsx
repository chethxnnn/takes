/**
 * One scene of a genre film: a set, with the genre's grade laid over it. The grade is the
 * whole difference between genres on screen: horror is cold, dark and foggy with a
 * flicker; comedy is bright and punchy; the documentary is clean, on a blueprint.
 */
import { GENRE_SETS } from './sets';

function Grade({ grade }) {
  if (grade === 'horror') {
    return (
      <div className="gfx gfx-horror" aria-hidden="true">
        <i className="vig" /><i className="fog f1" /><i className="fog f2" /><i className="flick" />
      </div>
    );
  }
  if (grade === 'comedy') return <div className="gfx gfx-comedy" aria-hidden="true"><i className="dots" /></div>;
  if (grade === 'action') return <div className="gfx gfx-action" aria-hidden="true"><i className="vig" /><i className="bars" /></div>;
  if (grade === 'scifi') return <div className="gfx gfx-scifi" aria-hidden="true"><i className="scan" /><i className="vig" /></div>;
  if (grade === 'romance') return <div className="gfx gfx-romance" aria-hidden="true"><i className="glow" /><i className="leak" /></div>;
  if (grade === 'noir') return <div className="gfx gfx-noir" aria-hidden="true"><i className="vig" /><i className="blinds" /></div>;
  if (grade === 'docu') return <div className="gfx gfx-docu" aria-hidden="true"><i className="grain" /></div>;
  return null;
}

export default function GenreScene({ s }) {
  const Set = GENRE_SETS[s.set] || GENRE_SETS.card;
  return (
    <div className={`gscene g-${s.grade || 'none'}`}>
      <div className="gscene-pic"><Set s={s} /></div>
      <Grade grade={s.grade} />
      {s.lower && <div className="glower"><b>{s.lower}</b></div>}
    </div>
  );
}
