// One CSV cell for the data export. Kept free of imports so the unit tests
// (scripts/tests) can load it directly.

export function csvCell(v: unknown): string {
  if (v === null || v === undefined) return '';
  let s = typeof v === 'string' ? v : typeof v === 'object' ? JSON.stringify(v) : String(v);
  // Spreadsheet formula injection: a participant's free text starting with
  // =, +, -, @, |, a tab or CR (also after leading spaces, which Excel and
  // LibreOffice skip) would run as a formula. Plain numbers stay numbers.
  if (/^[\s]*[=+\-@|\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) {
    s = `'${s}`;
  }
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
