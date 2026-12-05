import { describe, expect, it } from 'vitest';
import {
  UNIQUE_CONFLICT_FALLBACK,
  databaseErrorInfo,
  uniqueConflictTranslation,
} from '../src/shared/database-errors.js';

function wrapped(cause: Record<string, unknown>): Error {
  return Object.assign(new Error('Failed query'), { cause });
}

describe('database error translation', () => {
  it('reads the constraint name from a postgres-js error nested in a Drizzle error', () => {
    const error = wrapped({
      code: '23505',
      constraint_name: 'shirt_number_team_uq',
      table_name: 'player_registrations',
    });

    expect(databaseErrorInfo(error)).toEqual({
      code: '23505',
      constraint: 'shirt_number_team_uq',
      table: 'player_registrations',
    });
  });

  it('also reads the constraint name from a node-postgres error', () => {
    const error = wrapped({
      code: '23505',
      constraint: 'player_matriculation_active_season_uq',
      table: 'player_registrations',
    });

    expect(databaseErrorInfo(error)).toEqual({
      code: '23505',
      constraint: 'player_matriculation_active_season_uq',
      table: 'player_registrations',
    });
  });

  it('maps known constraints to specific, safe messages', () => {
    expect(uniqueConflictTranslation('shirt_number_team_uq')).toEqual({
      message: 'This shirt number is already used in the team entry.',
      recognized: true,
    });
    expect(uniqueConflictTranslation('player_matriculation_active_season_uq')).toEqual({
      message: 'This matriculation number is already actively registered in the season.',
      recognized: true,
    });
    expect(uniqueConflictTranslation('player_registration_pending_edit_uq')).toEqual({
      message: 'A registration edit is already awaiting review.',
      recognized: true,
    });
  });

  it('falls back safely for an unknown constraint without exposing the name', () => {
    const translation = uniqueConflictTranslation('some_unexpected_uq');
    expect(translation).toEqual({
      message: UNIQUE_CONFLICT_FALLBACK,
      recognized: false,
    });
    expect(translation.message).not.toContain('some_unexpected_uq');
  });
});
