import type { Submission, TraceDraft, TraceRow } from '../types';

let counter = 0;

export function rowId(): string {
  counter += 1;
  return `row-${Date.now().toString(36)}-${counter}`;
}

export function newRow(): TraceRow {
  return {
    id: rowId(),
    low: '',
    high: '',
    mid: '',
    value: '',
    decision: '',
    decisionValue: '',
  };
}

export function emptyTrace(): TraceDraft {
  return { rows: [], finalIndex: '', inspected: '' };
}

export function traceHasContent(trace: TraceDraft): boolean {
  return (
    trace.rows.some((row) =>
      [row.low, row.high, row.mid, row.value, row.decision, row.decisionValue].some(Boolean)
    ) ||
    Boolean(trace.finalIndex.trim()) ||
    Boolean(trace.inspected.trim())
  );
}

export function parseIndex(value: string, max = 10_000): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const number = Number(trimmed);
  if (!Number.isInteger(number) || number < 0 || number > max) return null;
  return number;
}

export function rowMid(
  row: TraceRow | null | undefined,
  max = 10_000
): number | null {
  if (!row) return null;
  return parseIndex(row.mid, max);
}

export function rowBounds(
  row: TraceRow | null | undefined,
  max = 10_000
): { low: number; high: number } | null {
  if (!row) return null;
  const low = parseIndex(row.low, max);
  const high = parseIndex(row.high, max);
  if (low === null || high === null || low > high) return null;
  return { low, high };
}

export function selectedRow(rows: TraceRow[], selectedId: string | null): TraceRow | null {
  if (!rows.length) return null;
  return rows.find((row) => row.id === selectedId) ?? rows[rows.length - 1] ?? null;
}

export function clampCaret(value: string, maxLength = 12): string {
  return value.replace(/[^\d-]/g, '').slice(0, maxLength);
}

export function freezeRows(rows: TraceRow[]): TraceRow[] {
  return rows.map((row) => ({ ...row }));
}

export function rowSummary(row: TraceRow): string {
  return [row.low || '—', row.high || '—', row.mid || '—', row.value || '—'].join(' / ');
}

export function decisionLabel(row: TraceRow): string {
  if (row.decision === 'new-low') return `New low ${row.decisionValue || '—'}`;
  if (row.decision === 'new-high') return `New high ${row.decisionValue || '—'}`;
  if (row.decision === 'found') return 'Target found';
  return '—';
}

export interface FieldChange {
  label: string;
  from: string;
  to: string;
}

export function compareSubmissions(
  first: Submission,
  second: Submission
): { changes: FieldChange[]; hasRows: boolean } {
  const changes: FieldChange[] = [];
  const hasRows = first.rows.length > 0 || second.rows.length > 0;
  const max = Math.max(first.rows.length, second.rows.length);

  for (let index = 0; index < max; index += 1) {
    const a = first.rows[index];
    const b = second.rows[index];

    if (!a || !b) {
      changes.push({
        label: `Step ${index + 1}`,
        from: a ? rowSummary(a) : '—',
        to: b ? rowSummary(b) : '—',
      });
      continue;
    }

    for (const field of ['low', 'high', 'mid', 'value'] as const) {
      const before = a[field].trim() || '—';
      const after = b[field].trim() || '—';
      if (before !== after) {
        changes.push({
          label: `Step ${index + 1} · ${field === 'value' ? 'inspected value' : field}`,
          from: before,
          to: after,
        });
      }
    }

    if (a.decision !== b.decision || a.decisionValue !== b.decisionValue) {
      const kind =
        b.decision === 'new-low' || a.decision === 'new-low'
          ? 'new low'
          : b.decision === 'new-high' || a.decision === 'new-high'
            ? 'new high'
            : 'result';

      const beforeValue =
        a.decision === 'found'
          ? 'found'
          : a.decision === 'new-low' || a.decision === 'new-high'
            ? a.decisionValue || '—'
            : '—';

      const afterValue =
        b.decision === 'found'
          ? 'found'
          : b.decision === 'new-low' || b.decision === 'new-high'
            ? b.decisionValue || '—'
            : '—';

      changes.push({
        label: `Step ${index + 1} · ${kind}`,
        from: beforeValue,
        to: afterValue,
      });
    }
  }

  const fields: Array<[string, string, string]> = [
    ['final index', first.finalIndex, second.finalIndex],
    ['elements inspected', first.inspected, second.inspected],
  ];

  for (const [label, before, after] of fields) {
    if ((before.trim() || '—') !== (after.trim() || '—')) {
      changes.push({ label, from: before.trim() || '—', to: after.trim() || '—' });
    }
  }

  return { changes: changes.slice(0, 8), hasRows };
}
