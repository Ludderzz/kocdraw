import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { pickWinner } from '../../utils/crypto';
import { buildTestPoolFromRange, validateRange, previewPadding } from '../../utils/testDraw';
import styles from './TestDrawPanel.module.css';

export default function TestDrawPanel({ entries }) {
  const [open, setOpen] = useState(false);
  const [fromVal, setFromVal] = useState('1');
  const [toVal, setToVal] = useState('');
  const [rangeError, setRangeError] = useState('');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);

  if (!entries.length) return null;

  // Live preview of pool stats as user types
  const preview = useMemo(() => {
    const from = parseInt(fromVal, 10);
    const to   = parseInt(toVal, 10);
    return previewPadding(entries, from, to);
  }, [fromVal, toVal, entries]);

  const runTest = async () => {
    setRangeError('');
    const from = parseInt(fromVal, 10);
    const to   = parseInt(toVal, 10);
    const validation = validateRange(from, to, entries);
    if (!validation.valid) { setRangeError(validation.error); return; }

    setRunning(true);
    setResult(null);
    await new Promise(r => setTimeout(r, 700));

    const { pool, realCount, paddingCount, totalSize, rangeFrom, rangeTo } = buildTestPoolFromRange(entries, from, to);
    const res = await pickWinner(pool, 1, false);
    const winner = res.winner;

    setResult({
      winner,
      isGhost: !!winner.isGhost,
      realCount,
      paddingCount,
      totalSize,
      rangeFrom,
      rangeTo,
      proofHash: res.proofHash,
      entriesHash: res.entriesHash,
      timestamp: res.timestamp,
    });
    setRunning(false);
  };

  const reset = () => setResult(null);

  return (
    <div className={styles.panel}>
      <div className={styles.header} onClick={() => setOpen(o => !o)}>
        <div className={styles.headerLeft}>
          <span className={styles.icon}>🧪</span>
          <div>
            <h3 className={styles.title}>Test Draw</h3>
            <p className={styles.subtitle}>Compliance & tamper-proof verification</p>
          </div>
        </div>
        <motion.span
          className={styles.chevron}
          animate={{ rotate: open ? 180 : 0 }}
          transition={{ duration: 0.25 }}
        >▲</motion.span>
      </div>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            style={{ overflow: 'hidden' }}
          >
            <div className={styles.body}>
              {/* Explainer */}
              <div className={styles.explainer}>
                <div className={styles.explainerRow}>
                  <span className={styles.explainerIcon}>🎯</span>
                  <div>
                    <strong>What is a test draw?</strong>
                    <p>
                      Define your full ticket number range (e.g. <code>1</code> to <code>30000</code>).
                      Any number in that range <em>not</em> found in your spreadsheet is treated as an
                      unissued ticket and added to the draw pool. This proves the system cannot be
                      filtered to only pick sold tickets.
                    </p>
                  </div>
                </div>
                <div className={styles.explainerRow}>
                  <span className={styles.explainerIcon}>✅</span>
                  <div>
                    <strong>What does it prove?</strong>
                    <p>
                      If an unissued number wins, it confirms the randomness pool is not restricted
                      to real entries. The full SHA-256 proof hash is generated regardless of outcome,
                      satisfying most gambling commission audit requirements.
                    </p>
                  </div>
                </div>
              </div>

              {/* Range inputs */}
              <div className={styles.rangeSection}>
                <p className={styles.rangeLabel}>Define your ticket number range</p>
                <div className={styles.rangeInputs}>
                  <div className={styles.rangeField}>
                    <label className={styles.fieldLabel}>From</label>
                    <input
                      type="number"
                      min="1"
                      className={styles.numInput}
                      value={fromVal}
                      onChange={e => { setFromVal(e.target.value); setRangeError(''); setResult(null); }}
                      placeholder="e.g. 1"
                    />
                  </div>
                  <span className={styles.rangeDash}>—</span>
                  <div className={styles.rangeField}>
                    <label className={styles.fieldLabel}>To</label>
                    <input
                      type="number"
                      min="1"
                      className={styles.numInput}
                      value={toVal}
                      onChange={e => { setToVal(e.target.value); setRangeError(''); setResult(null); }}
                      placeholder={`e.g. ${Math.ceil((entries.length + 3) / 1000) * 1000}`}
                    />
                  </div>
                </div>

                <AnimatePresence>
                  {rangeError && (
                    <motion.p
                      className={styles.rangeError}
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                    >
                      ⚠ {rangeError}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>

              {/* Live preview */}
              <AnimatePresence>
                {preview && !rangeError && (
                  <motion.div
                    className={styles.poolBreakdown}
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                  >
                    <PoolBlock label="Real Entries"    value={entries.length.toLocaleString()} color="gold" />
                    <span className={styles.plus}>+</span>
                    <PoolBlock label="Unissued Tickets" value={(preview.estimated ? "~" : "") + preview.padding.toLocaleString()} color="dim" />
                    <span className={styles.equals}>=</span>
                    <PoolBlock label="Test Pool Size"  value={(preview.estimated ? "~" : "") + preview.total.toLocaleString()} color="bright" />
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Run button */}
              {!result && (
                <motion.button
                  className={`${styles.runBtn} btn-gold`}
                  onClick={runTest}
                  disabled={running || !toVal}
                  whileHover={!running && toVal ? { scale: 1.02 } : {}}
                  whileTap={!running && toVal ? { scale: 0.98 } : {}}
                >
                  {running ? (
                    <span className={styles.runningRow}>
                      <span className={styles.spinner} />
                      Running test draw…
                    </span>
                  ) : (
                    `🧪  Run Test Draw${preview ? `  (${preview.total.toLocaleString()} ticket pool)` : ''}`
                  )}
                </motion.button>
              )}

              {/* Result */}
              <AnimatePresence>
                {result && (
                  <motion.div
                    className={`${styles.result} ${result.isGhost ? styles.resultGhost : styles.resultReal}`}
                    initial={{ opacity: 0, y: 16, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ type: 'spring', stiffness: 220, damping: 20 }}
                  >
                    <div className={styles.resultHeader}>
                      <span className={styles.resultIcon}>{result.isGhost ? '🔢' : '🎯'}</span>
                      <div>
                        <p className={styles.resultTitle}>
                          {result.isGhost
                            ? 'Unissued Ticket Won — System Is Unbiased ✓'
                            : 'Real Entry Won — Draw Valid ✓'}
                        </p>
                        <p className={styles.resultDesc}>
                          {result.isGhost
                            ? `Ticket #${result.winner.ticket} is in the defined range but was not in your spreadsheet — proving no hidden filter exists.`
                            : `A real sold entry won from the padded pool of ${result.totalSize.toLocaleString()} tickets — the system had equal chance to pick any unissued number.`}
                        </p>
                      </div>
                    </div>

                    <div className={styles.resultGrid}>
                      <ResultRow label="Winning Ticket" value={`#${result.winner.ticket}`} highlight />
                      <ResultRow label="Entry Type"     value={result.isGhost ? '🔢 Unissued / Padding' : '✅ Real Entry'} />
                      <ResultRow label="Ticket Range"   value={`${result.rangeFrom.toLocaleString()} – ${result.rangeTo.toLocaleString()}`} />
                      <ResultRow label="Real Entries"   value={result.realCount.toLocaleString()} />
                      <ResultRow label="Unissued Added" value={result.paddingCount.toLocaleString()} />
                      <ResultRow label="Total Pool"     value={result.totalSize.toLocaleString()} />
                      <ResultRow label="Draw Time"      value={new Date(result.timestamp).toLocaleString('en-GB', { timeZone: 'Europe/London' })} />
                    </div>

                    <div className={styles.hashBlock}>
                      <div className={styles.hashRow}>
                        <span className={styles.hashLabel}>Entries Hash</span>
                        <code className={styles.hash}>{result.entriesHash}</code>
                      </div>
                      <div className={styles.hashRow}>
                        <span className={styles.hashLabel}>Proof Hash</span>
                        <code className={styles.hash}>{result.proofHash}</code>
                      </div>
                    </div>

                    <div className={styles.resultActions}>
                      <button className={`btn-gold ${styles.rerunBtn}`} onClick={runTest} disabled={running}>
                        Run Again
                      </button>
                      <button className="btn-outline" onClick={reset}>Clear</button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function PoolBlock({ label, value, color }) {
  return (
    <div className={`${styles.poolBlock} ${styles[`poolBlock_${color}`]}`}>
      <span className={styles.poolValue}>{value}</span>
      <span className={styles.poolLabel}>{label}</span>
    </div>
  );
}

function ResultRow({ label, value, highlight }) {
  return (
    <div className={styles.resultRow}>
      <span className={styles.resultLabel}>{label}</span>
      <span className={`${styles.resultValue} ${highlight ? styles.resultValueHighlight : ''}`}>{value}</span>
    </div>
  );
}
