// Pure helpers for the export files. No browser or database access, so
// `node --test src/lib/*.test.js` runs their tests without any setup.

export function sanitizeFilename(name) {
  if (!name) return 'unknown';
  // For Hebrew names, use the name but replace problematic chars
  return String(name).replace(/[^a-zA-Z0-9א-ת\-_.]/g, '_').substring(0, 50);
}

/** `photos/house_<n>/<id>_<name>.jpg`, the same for the link and the ZIP entry. */
export function photoRelativePath(houseNumber, personId, fullName) {
  // House numbers are free text ("12/3"): unsanitized they add ZIP folders,
  // climb out with "..", or close the string inside the HYPERLINK formula.
  return `photos/house_${sanitizeFilename(houseNumber)}/${personId}_${sanitizeFilename(fullName)}.jpg`;
}

const PLAIN_NUMBER_OR_PHONE = /^[+-]?[\d\s().-]+$/;

function csvCell(value, isFormula) {
  let text = String(value ?? '');
  // Excel runs a cell that starts with one of these, even when it is quoted.
  if (!isFormula && /^[=+\-@\t\r]/.test(text) && !PLAIN_NUMBER_OR_PHONE.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replace(/"/g, '""')}"`;
}

/** CSV with a BOM. `photoLink` is the one column that holds our own formula. */
export function toCSV(headers, rows) {
  return [
    '\uFEFF' + headers.join(','),
    ...rows.map(r => headers.map(h => csvCell(r[h], h === 'photoLink')).join(',')),
  ].join('\n');
}
