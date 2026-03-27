/**
 * Test Draw Utility
 *
 * The operator defines a ticket number range (e.g. 1 – 30000).
 * All ticket numbers in that range NOT present in the real entries
 * are treated as unissued/unsold padding tickets.
 *
 * This proves the system cannot be filtered to only pick sold tickets —
 * if an unissued number wins, a redraw is required.
 */

/**
 * Build the padded pool from a user-defined range.
 * Any integer in [rangeFrom, rangeTo] not present in realEntries
 * becomes an unissued padding ticket.
 */
export function buildTestPoolFromRange(realEntries, rangeFrom, rangeTo) {
  const from = Math.min(rangeFrom, rangeTo);
  const to   = Math.max(rangeFrom, rangeTo);

  const realTicketSet = new Set(realEntries.map(e => String(e.ticket).trim()));

  const padding = [];
  for (let n = from; n <= to; n++) {
    const t = String(n);
    if (!realTicketSet.has(t)) {
      padding.push({
        ticket: t,
        name: '[Unissued Ticket]',
        isGhost: true,
        originalIndex: realEntries.length + padding.length,
      });
    }
  }

  const pool = [...realEntries, ...padding];

  return {
    pool,
    realCount:    realEntries.length,
    paddingCount: padding.length,
    totalSize:    pool.length,
    rangeFrom:    from,
    rangeTo:      to,
  };
}

/**
 * Validate the range inputs.
 * Rules:
 *  - Both values must be valid integers
 *  - from must be >= 1
 *  - to must be > from
 *  - The range must contain at least one number not in the real entries
 *    (i.e. to must be higher than the lowest unissued number, or simply
 *     to > from is enough — we'll warn if no padding results at build time)
 *  - No upper cap — operators may have ranges in the millions
 */
export function validateRange(from, to, realEntries) {
  if (isNaN(from) || isNaN(to))  return { valid: false, error: 'Both fields must be valid whole numbers.' };
  if (!Number.isInteger(from) || !Number.isInteger(to)) return { valid: false, error: 'Please enter whole numbers only.' };
  if (from < 1)  return { valid: false, error: 'Range start must be 1 or higher.' };
  if (to <= from) return { valid: false, error: 'Range end must be greater than range start.' };

  // Check that the range actually produces at least one unissued ticket
  const realTicketSet = new Set(realEntries.map(e => String(e.ticket).trim()));
  let foundPadding = false;
  // Scan up to 10M — if the full range is huge we sample to avoid freezing
  const rangeSize = to - from + 1;
  if (rangeSize <= 10_000_000) {
    for (let n = from; n <= to; n++) {
      if (!realTicketSet.has(String(n))) { foundPadding = true; break; }
    }
  } else {
    // For very large ranges, at least one number beyond the real set is guaranteed
    foundPadding = true;
  }

  if (!foundPadding) {
    return {
      valid: false,
      error: `Every number in ${from.toLocaleString()}–${to.toLocaleString()} already exists in your spreadsheet. Increase the range end so unissued numbers are included.`,
    };
  }

  return { valid: true };
}

/**
 * Quick preview — count how many numbers in the range are unissued.
 * Capped at 10M iterations to stay fast.
 */
export function previewPadding(realEntries, from, to) {
  if (isNaN(from) || isNaN(to) || to <= from || from < 1) return null;

  const rangeSize = to - from + 1;
  const realTicketSet = new Set(realEntries.map(e => String(e.ticket).trim()));

  if (rangeSize > 10_000_000) {
    // Too large to count exactly — estimate
    return {
      padding: rangeSize - realEntries.length,
      total:   rangeSize,
      estimated: true,
    };
  }

  let padding = 0;
  for (let n = from; n <= to; n++) {
    if (!realTicketSet.has(String(n))) padding++;
  }

  return {
    padding,
    total: realEntries.length + padding,
    estimated: false,
  };
}
