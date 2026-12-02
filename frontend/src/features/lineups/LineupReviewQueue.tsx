'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Undo2 } from 'lucide-react';
import { errorMessage } from '@/lib/api/client';
import { lineupsApi } from '@/lib/api/endpoints';
import type { LineupReviewItemDto, LineupReviewPlayerDto } from '@/lib/api/types';
import { formatDateTime } from '@/lib/format';
import { positionLabel } from '@/lib/positions';
import { DISPLAY_TIME_ZONE } from '@/types';
import styles from './LineupReviewQueue.module.css';

const STATUS_LABEL: Record<string, string> = {
  submitted: 'Awaiting review',
  confirmed: 'Approved',
  published: 'Approved and published',
  returned: 'Returned for changes',
};

function rosterLine(player: LineupReviewPlayerDto): string {
  const number = player.shirtNumber === null ? '—' : `#${player.shirtNumber}`;
  const position = player.position ? positionLabel(player.position) ?? player.position : 'Position not set';
  return `${number} ${player.fullName} · ${position}${player.isCaptain ? ' · Captain' : ''}`;
}

function Roster({ item }: { item: LineupReviewItemDto }) {
  const starters = item.players.filter((player) => player.role === 'starter');
  const substitutes = item.players.filter((player) => player.role === 'substitute');
  return (
    <div className={styles.roster}>
      <div>
        <h5>Starting XI</h5>
        {starters.length === 0 ? <p className={styles.muted}>No starting players recorded.</p> : (
          <ol>{starters.map((player) => <li key={player.playerRegistrationId}>{rosterLine(player)}</li>)}</ol>
        )}
      </div>
      <div>
        <h5>Substitutes</h5>
        {substitutes.length === 0 ? <p className={styles.muted}>No substitutes named.</p> : (
          <ul>{substitutes.map((player) => <li key={player.playerRegistrationId}>{rosterLine(player)}</li>)}</ul>
        )}
      </div>
    </div>
  );
}

function ReviewCard({
  item,
  busy,
  returning,
  reason,
  onApprove,
  onStartReturn,
  onCancelReturn,
  onReasonChange,
  onReturn,
}: {
  item: LineupReviewItemDto;
  busy: boolean;
  returning: boolean;
  reason: string;
  onApprove: () => void;
  onStartReturn: () => void;
  onCancelReturn: () => void;
  onReasonChange: (value: string) => void;
  onReturn: () => void;
}) {
  const kickoff = item.scheduledAt ? formatDateTime(item.scheduledAt, DISPLAY_TIME_ZONE) : 'Kick-off not set';
  return (
    <article className={styles.card}>
      <div className={styles.cardHead}>
        <div>
          <strong>{item.teamName} <span className={styles.muted}>v</span> {item.opponentTeamName ?? 'Opponent'}</strong>
          <p className={styles.muted}>
            {kickoff} · {item.formation ?? 'Formation not set'} · Submitted{' '}
            {item.submittedAt ? formatDateTime(item.submittedAt, DISPLAY_TIME_ZONE) : 'not recorded'}
          </p>
        </div>
        <span className="tl-badge">{STATUS_LABEL[item.status] ?? item.status}</span>
      </div>
      <Roster item={item} />
      <div className={styles.actions}>
        <button type="button" className="tl-btn tl-btn-sm tl-btn-primary" onClick={onApprove} disabled={busy}>
          <CheckCircle2 size={14} aria-hidden /> {busy && !returning ? 'Approving…' : 'Approve lineup'}
        </button>
        <button type="button" className="tl-btn tl-btn-sm" onClick={onStartReturn} disabled={busy}>
          <Undo2 size={14} aria-hidden /> Return for changes
        </button>
      </div>
      {returning ? (
        <div className={styles.returnForm}>
          <label className="tl-field">
            <span className="tl-label">Reason for returning</span>
            <textarea
              className="tl-textarea"
              rows={3}
              maxLength={2000}
              value={reason}
              onChange={(event) => onReasonChange(event.target.value)}
              placeholder="Explain what the team must correct before resubmitting."
            />
          </label>
          <div className={styles.actions}>
            <button type="button" className="tl-btn tl-btn-sm tl-btn-primary" onClick={onReturn} disabled={busy || reason.trim().length === 0}>
              {busy ? 'Returning…' : 'Confirm return'}
            </button>
            <button type="button" className="tl-btn tl-btn-sm" onClick={onCancelReturn} disabled={busy}>Cancel</button>
          </div>
        </div>
      ) : null}
    </article>
  );
}

export function LineupReviewQueue({
  competitionId,
  seasonId,
}: {
  competitionId: string;
  seasonId: string;
}) {
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [returningId, setReturningId] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const queueQ = useQuery({
    queryKey: ['lineup-review-queue', competitionId, seasonId],
    queryFn: () => lineupsApi.reviewQueue({ competitionId, seasonId }),
  });

  const refresh = async (matchId?: string) => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['lineup-review-queue', competitionId, seasonId] }),
      queryClient.invalidateQueries({ queryKey: ['admin-fixtures', seasonId] }),
      ...(matchId
        ? [
            queryClient.invalidateQueries({ queryKey: ['admin-match', matchId] }),
            queryClient.invalidateQueries({ queryKey: ['official-match', matchId] }),
            queryClient.invalidateQueries({ queryKey: ['match', matchId] }),
            queryClient.invalidateQueries({ queryKey: ['lineups', matchId] }),
          ]
        : []),
    ]);
  };

  const approve = async (item: LineupReviewItemDto) => {
    setBusyId(item.id);
    setError(null);
    setNotice(null);
    try {
      await lineupsApi.confirm(item.id);
      await refresh(item.matchId);
      setNotice(`${item.teamName} lineup approved. It is now the official lineup for match operators.`);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusyId(null);
    }
  };

  const startReturn = (item: LineupReviewItemDto) => {
    setReturningId(item.id);
    setReason('');
    setError(null);
    setNotice(null);
  };

  const returnLineup = async (item: LineupReviewItemDto) => {
    setBusyId(item.id);
    setError(null);
    setNotice(null);
    try {
      await lineupsApi.returnLineup(item.id, reason.trim());
      await refresh(item.matchId);
      setReturningId(null);
      setReason('');
      setNotice(`${item.teamName} lineup returned. The team can edit and resubmit it.`);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusyId(null);
    }
  };

  const pending = queueQ.data?.pending ?? [];
  const recent = queueQ.data?.recent ?? [];

  return (
    <section className={`tl-card ${styles.panel}`} aria-labelledby="lineup-review-heading">
      <div className={styles.head}>
        <div>
          <h3 id="lineup-review-heading">Lineup review</h3>
          <p className="tl-muted">
            Submitted lineups for this competition and season. Approving makes the lineup official for the match centre and operators; returning sends it back to the team for correction.
          </p>
        </div>
        <span className="tl-badge">{pending.length} awaiting review</span>
      </div>

      {error ? <p className="tl-alert tl-alert-error" role="alert">{error}</p> : null}
      {notice ? <p className="tl-alert tl-alert-success" role="status">{notice}</p> : null}

      {queueQ.isLoading ? <p className="tl-muted">Loading lineups…</p> : queueQ.isError ? (
        <p className="tl-alert tl-alert-error" role="alert">Could not load the lineup review queue.</p>
      ) : (
        <>
          <h4 className={styles.subheading}>Awaiting review</h4>
          {pending.length === 0 ? (
            <p className={styles.muted}>No lineups are awaiting review. Captains see the returned state in their workspace when a lineup is sent back.</p>
          ) : (
            <div className={styles.list}>
              {pending.map((item) => (
                <ReviewCard
                  key={item.id}
                  item={item}
                  busy={busyId === item.id}
                  returning={returningId === item.id}
                  reason={returningId === item.id ? reason : ''}
                  onApprove={() => void approve(item)}
                  onStartReturn={() => startReturn(item)}
                  onCancelReturn={() => { setReturningId(null); setReason(''); }}
                  onReasonChange={setReason}
                  onReturn={() => void returnLineup(item)}
                />
              ))}
            </div>
          )}

          <h4 className={styles.subheading}>Recently reviewed</h4>
          {recent.length === 0 ? (
            <p className={styles.muted}>No approved or returned lineups have been recorded for this competition and season yet.</p>
          ) : (
            <ul className={styles.recentList}>
              {recent.map((item) => (
                <li key={item.id} className={styles.recentRow}>
                  <details>
                    <summary>
                      <strong>{item.teamName}</strong> v {item.opponentTeamName ?? 'Opponent'}
                      <span className="tl-badge">{STATUS_LABEL[item.status] ?? item.status}</span>
                      <span className={styles.muted}>
                        {item.confirmedAt ? `Approved ${formatDateTime(item.confirmedAt, DISPLAY_TIME_ZONE)}` : item.returnedAt ? `Returned ${formatDateTime(item.returnedAt, DISPLAY_TIME_ZONE)}` : ''}
                      </span>
                    </summary>
                    {item.returnReason ? <p className={styles.muted}>Reason: {item.returnReason}</p> : null}
                    <Roster item={item} />
                  </details>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      <p className={styles.muted}>
        Reviewers cannot approve or return a lineup for a team they captain. Approval is refused after kick-off, and only submitted lineups can be approved.
      </p>
    </section>
  );
}
