/**
 * Kings Draw — Cryptographic Fairness Utilities
 * All randomness uses window.crypto.getRandomValues (CSPRNG).
 * No Math.random() is used anywhere in the draw process.
 */

/**
 * Generate a cryptographically secure random integer in [0, max)
 */
export function cryptoRandInt(max) {
  if (max <= 0) throw new Error('max must be > 0');
  const byteLen = Math.ceil(Math.log2(max) / 8) + 1;
  const maxUnbiased = Math.floor(2 ** (byteLen * 8) / max) * max;
  while (true) {
    const buf = new Uint8Array(byteLen);
    window.crypto.getRandomValues(buf);
    let val = 0;
    for (const b of buf) val = val * 256 + b;
    if (val < maxUnbiased) return val % max;
  }
}

/**
 * Cryptographically pick one OR multiple winners from an entries array.
 *
 * allowDuplicates = false (default)
 *   No ticket can win more than once. Uses partial Fisher-Yates so every
 *   remaining entry keeps an exactly equal probability each round.
 *
 * allowDuplicates = true
 *   Each pick is fully independent. The same ticket number can win
 *   multiple prizes in one draw.
 */
export async function pickWinner(entries, winnerCount = 1, allowDuplicates = false) {
  if (!entries || entries.length === 0) throw new Error('No entries provided');
  if (winnerCount < 1) throw new Error('Winner count must be at least 1');
  if (!allowDuplicates && winnerCount > entries.length)
    throw new Error(`Cannot pick ${winnerCount} unique winners from ${entries.length} entries`);

  const timestamp = new Date().toISOString();
  const entriesCount = entries.length;

  // SHA-256 of full entry list proves the pool was not altered after draw
  const entriesString = entries.map(e => `${e.ticket}:${e.name}`).join('|');
  const entriesHash = await sha256(entriesString + timestamp);

  let pickedIndices = [];

  if (allowDuplicates) {
    // Independent picks — same index can appear more than once
    for (let i = 0; i < winnerCount; i++) {
      pickedIndices.push(cryptoRandInt(entriesCount));
    }
  } else {
    // Partial Fisher-Yates — guarantees no duplicate tickets
    const pool = [...Array(entriesCount).keys()];
    for (let i = 0; i < winnerCount; i++) {
      const j = i + cryptoRandInt(entriesCount - i);
      [pool[i], pool[j]] = [pool[j], pool[i]];
      pickedIndices.push(pool[i]);
    }
  }

  const winners = pickedIndices.map((idx, place) => ({
    ...entries[idx],
    place: place + 1,
    originalIndex: idx,
  }));

  // Proof hash embeds the duplicate-mode flag so it cannot be suppressed
  const proofHash = await sha256(
    `${entriesHash}|${pickedIndices.join(',')}|${timestamp}|KINGS_DRAW_SECURE|DUPES:${allowDuplicates}`
  );

  return {
    winner: winners[0],
    winners,
    winnerCount,
    allowDuplicates,
    proofHash,
    entriesHash,
    timestamp,
    entriesCount,
    winnerIndex: pickedIndices[0],
  };
}

/** SHA-256 of a UTF-8 string → lowercase hex string */
export async function sha256(str) {
  const buf = new TextEncoder().encode(str);
  const hashBuf = await window.crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(hashBuf))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

/** Cryptographic Fisher-Yates shuffle */
export function cryptoShuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = cryptoRandInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Truncate a hash for display */
export function shortHash(hash) {
  if (!hash || hash.length < 24) return hash;
  return `${hash.slice(0, 16)}…${hash.slice(-8)}`;
}
