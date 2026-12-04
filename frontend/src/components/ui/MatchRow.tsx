import Link from 'next/link';
import type { Match, Team } from '@/types';
import { formatTime } from '@/lib/format';
import { Crest } from './Crest';
import { StatusBadge } from './StatusBadge';
import styles from './MatchRow.module.css';

export function MatchRow({ match, teams, tz, showDay = true, competitionName }: { match: Match; teams: Map<string, Team>; tz: string; showDay?: boolean; competitionName?: string }) {
  const home = teams.get(match.homeTeamId)?.name ?? 'Unknown team';
  const away = teams.get(match.awayTeamId)?.name ?? 'Unknown team';
  const hasScore = match.score !== null && match.status !== 'scheduled';
  return (
    <Link href={`/matches/${match.id}`} className={styles.row}>
      <span className={`${styles.side} ${styles.home}`}>
        <Crest name={home} size={26} />
        <span>{home}</span>
      </span>
      <span className={styles.middle}>
        <span className={styles.score} aria-label={hasScore ? `${match.score!.home} to ${match.score!.away}` : `Kick-off ${formatTime(match.kickoffAt, tz)}`}>
          {hasScore ? <><span className="num">{match.score!.home} – {match.score!.away}</span><StatusBadge status={match.status} /></> : <span className="num">{formatTime(match.kickoffAt, tz)}</span>}
        </span>
        {competitionName ? <span className={styles.competition}>{competitionName}{typeof match.round === 'number' ? ` · Round ${match.round}` : ''}</span> : null}
      </span>
      <span className={`${styles.side} ${styles.away}`}>
        <span>{away}</span>
        <Crest name={away} size={26} />
      </span>
      {showDay ? <span className={styles.date}><StatusBadge status={match.status} /></span> : null}
    </Link>
  );
}
