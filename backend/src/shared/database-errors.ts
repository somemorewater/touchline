/**
 * Helpers for turning PostgreSQL errors into safe, meaningful API conflicts.
 *
 * Drizzle wraps the original driver error in a `DrizzleQueryError` and exposes
 * the driver error through `cause`. The two supported drivers name the violated
 * constraint differently:
 *   - postgres-js (`postgres`) uses `constraint_name` / `table_name`
 *   - node-postgres (`pg`) uses `constraint` / `table`
 * Read both so translation does not silently fall back to a generic message.
 */

export interface DatabaseErrorInfo {
  code: string | undefined;
  constraint: string | undefined;
  table: string | undefined;
}

const MAX_CAUSE_DEPTH = 6;

function stringProperty(
  value: Record<string, unknown>,
  keys: readonly string[],
): string | undefined {
  for (const key of keys) {
    const entry = value[key];
    if (typeof entry === 'string' && entry.length > 0) return entry;
  }
  return undefined;
}

/** Walk the error/cause chain once and collect the fields we may log or map. */
export function databaseErrorInfo(error: unknown): DatabaseErrorInfo {
  let current: unknown = error;
  let code: string | undefined;
  let constraint: string | undefined;
  let table: string | undefined;

  for (let depth = 0; depth < MAX_CAUSE_DEPTH; depth += 1) {
    if (typeof current !== 'object' || current === null) break;
    const record = current as Record<string, unknown>;

    code ??= stringProperty(record, ['code']);
    constraint ??= stringProperty(record, ['constraint_name', 'constraintName', 'constraint']);
    table ??= stringProperty(record, ['table_name', 'tableName', 'table']);

    if (!('cause' in record)) break;
    current = record.cause;
  }

  return { code, constraint, table };
}

export const UNIQUE_CONFLICT_FALLBACK =
  'This action conflicts with the current state of the record. Refresh and try again.';

const UNIQUE_CONSTRAINT_MESSAGES: Readonly<Record<string, string>> = {
  shirt_number_team_uq: 'This shirt number is already used in the team entry.',
  player_matriculation_active_season_uq:
    'This matriculation number is already actively registered in the season.',
  player_season_active_uq: 'The player already has an active registration in this season.',
  player_team_reg_uq: 'This player already has a registration for the team entry.',
  player_registration_pending_edit_uq: 'A registration edit is already awaiting review.',
};

export interface UniqueConflictTranslation {
  message: string;
  /** Whether the constraint is one we can explain precisely to the user. */
  recognized: boolean;
}

/**
 * Return a user-safe message for a unique violation. The constraint name is
 * never included in the response; callers log it separately.
 */
export function uniqueConflictTranslation(
  constraint: string | undefined,
): UniqueConflictTranslation {
  if (constraint && Object.hasOwn(UNIQUE_CONSTRAINT_MESSAGES, constraint)) {
    return {
      message: UNIQUE_CONSTRAINT_MESSAGES[constraint]!,
      recognized: true,
    };
  }
  return { message: UNIQUE_CONFLICT_FALLBACK, recognized: false };
}
