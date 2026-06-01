// ============================================================
//  CSV helpers — pure, dependency-free, unit-testable.
//  Used by the admin Guests tab to import an arbitrary invite
//  list and to export tables back out as CSV.
// ============================================================

// Our canonical importable fields (order = preview/UI order).
// `name` is required; everything else is optional.
export const GUEST_FIELDS = [
  { key: 'name', label: 'Name', required: true },
  { key: 'email', label: 'Email' },
  { key: 'party_size', label: 'Party size' },
  { key: 'group_name', label: 'Group / family' },
  { key: 'lang', label: 'Language' },
  { key: 'side', label: 'Side' },
  { key: 'notes', label: 'Notes' },
];

/**
 * Parse CSV text into { headers, rows }.
 * Handles quoted fields containing commas, newlines, and escaped
 * double-quotes (""). Tolerates \r\n and \r line endings. Assumes the
 * first record is the header row.
 *
 * @param {string} text
 * @returns {{ headers: string[], rows: string[][] }}
 */
export function parseCsv(text) {
  const records = parseRecords(text);
  if (records.length === 0) return { headers: [], rows: [] };
  const [headers, ...rows] = records;
  return { headers, rows };
}

// Parse into a 2D array of records without assuming a header row.
// Exported for callers that toggle "first row is data".
export function parseRecords(text) {
  const records = [];
  let field = '';
  let record = [];
  let inQuotes = false;
  let i = 0;
  const s = String(text ?? '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  const pushField = () => { record.push(field); field = ''; };
  const pushRecord = () => { pushField(); records.push(record); record = []; };

  while (i < s.length) {
    const ch = s[i];
    if (inQuotes) {
      if (ch === '"') {
        if (s[i + 1] === '"') { field += '"'; i += 2; continue; }
        inQuotes = false; i++; continue;
      }
      field += ch; i++; continue;
    }
    if (ch === '"') { inQuotes = true; i++; continue; }
    if (ch === ',') { pushField(); i++; continue; }
    if (ch === '\n') { pushRecord(); i++; continue; }
    field += ch; i++;
  }
  // Flush the final field/record unless the input ended on a clean newline.
  if (field !== '' || record.length > 0) pushRecord();

  // Drop fully-empty trailing records (e.g. a trailing blank line).
  return records.filter((r) => !(r.length === 1 && r[0] === ''));
}

/**
 * Serialize a 2D array of rows into a CSV string. Every cell is quoted
 * and internal quotes are escaped, so commas/newlines are safe.
 * @param {Array<Array<string|number|null|undefined>>} rows
 * @returns {string}
 */
export function toCsv(rows) {
  return rows
    .map((row) =>
      row
        .map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`)
        .join(',')
    )
    .join('\n');
}

// Normalize a header for fuzzy matching: lowercase, strip everything
// that isn't a letter, digit, or '#'. Keeps '#' because it signals party size.
function normalize(h) {
  return String(h ?? '').toLowerCase().replace(/[^a-z0-9#]/g, '');
}

// Patterns are matched (in order) against normalized headers. First field
// that matches an as-yet-unclaimed header wins; each header maps once.
const FIELD_PATTERNS = [
  // email before name so "e-mail address" doesn't get grabbed by /name/.
  ['email', /(email|mail|correo|eotmail)/],
  ['party_size', /(party|guests|seats|headcount|pax|#|numberof|numinparty|cantidad|convidados|invitados)/],
  ['group_name', /(group|family|familia|familia|household|table|mesa|grupo)/],
  ['lang', /(lang|language|idioma|lingua|língua|locale)/],
  ['side', /(side|bride|groom|novia|novio|lado)/],
  ['notes', /(notes|note|comment|remark|nota|observ)/],
  // name last — broadest pattern, catches "guest name", "full name", "nombre".
  ['name', /(name|nombre|nome|guest|invitado|convidado)/],
];

/**
 * Auto-guess a mapping from canonical field -> header index (or null).
 * Case-insensitive; ignores spaces/punctuation. Each header is claimed by
 * at most one field. Returns an object keyed by every GUEST_FIELDS key.
 *
 * @param {string[]} headers
 * @returns {Record<string, number|null>}
 */
export function guessMapping(headers) {
  const norm = headers.map(normalize);
  const claimed = new Set();
  const mapping = {};
  for (const { key } of GUEST_FIELDS) mapping[key] = null;

  for (const [field, re] of FIELD_PATTERNS) {
    if (mapping[field] != null) continue;
    for (let idx = 0; idx < norm.length; idx++) {
      if (claimed.has(idx)) continue;
      if (re.test(norm[idx])) {
        mapping[field] = idx;
        claimed.add(idx);
        break;
      }
    }
  }
  return mapping;
}
