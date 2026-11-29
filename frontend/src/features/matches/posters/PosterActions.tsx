'use client';

import { useState } from 'react';
import { errorMessage } from '@/lib/api/client';
import { IS_DEMO_DATA } from '@/config/data-mode';
import type { Match } from '@/types';
import { useAuth } from '@/features/auth/AuthProvider';
import {
  createPosterSvg,
  posterFileName,
  renderPosterPng,
  type PosterKind,
} from './poster';
import styles from './PosterActions.module.css';

interface PosterActionsProps {
  match: Match;
  competitionName: string;
  publicMatch: boolean;
  teamNamesAvailable: boolean;
  home: string;
  homeShort?: string;
  away: string;
  awayShort?: string;
  scorers?: { side: 'home' | 'away'; minute: number; addedMinutes?: number; name: string }[];
}

interface GeneratedPoster {
  kind: PosterKind;
  svg: string;
}

export function PosterActions({ match, competitionName, publicMatch, teamNamesAvailable, home, homeShort, away, awayShort, scorers }: PosterActionsProps) {
  const { canIn } = useAuth();
  const [generated, setGenerated] = useState<GeneratedPoster | null>(null);
  const [busy, setBusy] = useState<PosterKind | 'download' | null>(null);
  const [error, setError] = useState('');
  const manager = canIn('matches.manage', match.competitionId);
  const matchdayAvailable = match.status === 'scheduled';
  const fulltimeAvailable = match.status === 'full-time' && match.resultConfirmed && match.score !== null;

  if (IS_DEMO_DATA || !manager || !teamNamesAvailable || (!matchdayAvailable && !fulltimeAvailable)) return null;
  if (!publicMatch) {
    return <p className={styles.note} role="note">Poster generation will be available after this fixture is published publicly, so its QR code opens without sign-in.</p>;
  }

  const generate = async (kind: PosterKind) => {
    setBusy(kind);
    setError('');
    try {
      const svg = await createPosterSvg(kind, {
        home,
        homeShort,
        away,
        awayShort,
        competition: competitionName,
        dateTime: match.kickoffAt,
        venue: match.venue,
        round: match.round,
        score: match.score ?? undefined,
        scorers,
        publicUrl: new URL(`/matches/${encodeURIComponent(match.id)}`, window.location.origin).toString(),
      });
      setGenerated({ kind, svg });
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setBusy(null);
    }
  };

  const download = async () => {
    if (!generated) return;
    setBusy('download');
    setError('');
    try {
      const blob = await renderPosterPng(generated.svg);
      const href = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = href;
      anchor.download = posterFileName(generated.kind, home, away);
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(href), 1000);
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className={styles.panel} aria-labelledby="poster-actions-title">
      <div className={styles.heading}>
        <div>
          <h2 id="poster-actions-title">Match posters</h2>
          <p>Preview and download the approved TOUCHLINE artwork.</p>
        </div>
        <div className={styles.actions}>
          {matchdayAvailable ? (
            <button type="button" disabled={busy !== null} onClick={() => void generate('matchday')}>
              {busy === 'matchday' ? 'Generating…' : generated?.kind === 'matchday' ? 'Refresh Matchday Poster' : 'Generate Matchday Poster'}
            </button>
          ) : null}
          {fulltimeAvailable ? (
            <button type="button" disabled={busy !== null} onClick={() => void generate('fulltime')}>
              {busy === 'fulltime' ? 'Generating…' : generated?.kind === 'fulltime' ? 'Refresh Full-Time Poster' : 'Generate Full-Time Poster'}
            </button>
          ) : null}
        </div>
      </div>
      {generated ? (
        <div className={styles.preview}>
          <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(generated.svg)}`} alt={`${generated.kind === 'matchday' ? 'Matchday' : 'Full-Time'} poster preview for ${home} versus ${away}`} />
          <div className={styles.downloadRow}>
            <span>Preview is ready at the supplied template’s 3:4 aspect ratio.</span>
            <button type="button" disabled={busy !== null} onClick={() => void download()}>
              {busy === 'download' ? 'Preparing PNG…' : 'Download PNG'}
            </button>
          </div>
        </div>
      ) : null}
      {error ? <p className={styles.error} role="alert">{error}</p> : null}
      <p className={styles.note}>The supplied templates have no crest image placeholders. Match statistics unavailable from the match detail API are omitted.</p>
    </section>
  );
}
