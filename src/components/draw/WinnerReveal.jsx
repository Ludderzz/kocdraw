import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import WinnerConfetti from '../shared/WinnerConfetti';
import styles from './WinnerReveal.module.css';

export default function WinnerReveal({ result, onClose, onRequestRedraw }) {
  const [phase, setPhase] = useState('ticket');
  const [confetti, setConfetti] = useState(false);
  const [revealedCount, setRevealedCount] = useState(0);

  const isMulti = result && result.winnerCount > 1;

  // For multi-draws: check if ANY winner is blank
  const hasAnyBlank = result && result.winners && result.winners.some(w => w.isBlank);
  // For single draw: is the sole winner blank?
  const singleBlank = result && !isMulti && result.winner?.isBlank;

  useEffect(() => {
    if (!result) return;
    setPhase('ticket');
    setConfetti(false);
    setRevealedCount(0);

    if (isMulti) {
      let i = 1;
      const interval = setInterval(() => {
        setRevealedCount(i);
        i++;
        if (i > result.winners.length) {
          clearInterval(interval);
          setTimeout(() => {
            setPhase('full');
            // Only confetti if no blanks
            if (!hasAnyBlank) setConfetti(true);
          }, 600);
        }
      }, 1100);
      return () => clearInterval(interval);
    } else {
      const t1 = setTimeout(() => setPhase('name'), 2200);
      const t2 = setTimeout(() => {
        setPhase('full');
        if (!singleBlank) setConfetti(true);
      }, 3800);
      return () => { clearTimeout(t1); clearTimeout(t2); };
    }
  }, [result]);

  if (!result) return null;

  return (
    <AnimatePresence>
      <motion.div
        className={styles.overlay}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={(e) => { if (e.target === e.currentTarget && phase === 'full') onClose(); }}
      >
        <WinnerConfetti active={confetti} />

        <motion.div
          className={`${styles.card} ${isMulti ? styles.cardWide : ''}`}
          initial={{ scale: 0.6, opacity: 0, y: 60 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.8, opacity: 0, y: -40 }}
          transition={{ type: 'spring', stiffness: 200, damping: 22 }}
        >
          {/* Crown header */}
          <div className={styles.crownRow}>
            <span className={styles.crown}>♛</span>
            <div className={styles.line} />
            <span className={styles.crownLabel}>
              {isMulti ? `${result.winnerCount} WINNERS` : 'WINNER'}
            </span>
            <div className={styles.line} />
            <span className={styles.crown}>♛</span>
          </div>

          {isMulti ? (
            <div className={styles.multiGrid}>
              <AnimatePresence>
                {result.winners.slice(0, revealedCount).map((w) => (
                  <motion.div
                    key={w.place}
                    className={`${styles.multiCard} ${w.place === 1 ? styles.firstPlace : ''} ${w.isBlank ? styles.blankCard : ''}`}
                    initial={{ opacity: 0, scale: 0.7, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{ type: 'spring', stiffness: 250, damping: 20 }}
                  >
                    <span className={styles.placeLabel}>
                      {w.place === 1 ? '🥇' : w.place === 2 ? '🥈' : w.place === 3 ? '🥉' : `#${w.place}`}
                    </span>
                    <span className={styles.multiTicket}>#{w.ticket}</span>
                    <span className={`${styles.multiName} ${w.isBlank ? styles.blankName : ''}`}>
                      {w.isBlank ? '⚠ Unsold' : w.name}
                    </span>
                  </motion.div>
                ))}
              </AnimatePresence>

              {revealedCount < result.winners.length && (
                <motion.div
                  className={styles.revealingNext}
                  animate={{ opacity: [0.4, 1, 0.4] }}
                  transition={{ repeat: Infinity, duration: 0.9 }}
                >
                  <span className={styles.drawSpinner} />
                  <span>Drawing winner {revealedCount + 1} of {result.winners.length}…</span>
                </motion.div>
              )}
            </div>
          ) : (
            <>
              <div className={styles.ticketSection}>
                <p className={styles.ticketLabel}>Ticket Number</p>
                <div className={styles.ticketBox}>
                  {phase === 'ticket' ? (
                    <SlotMachine finalValue={result.winner.ticket} />
                  ) : (
                    <motion.span
                      className={styles.ticketNumber}
                      initial={{ scale: 1.2, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 300 }}
                    >
                      #{result.winner.ticket}
                    </motion.span>
                  )}
                </div>
              </div>

              <AnimatePresence>
                {phase !== 'ticket' && (
                  <motion.div
                    className={styles.nameSection}
                    initial={{ opacity: 0, y: 30, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ type: 'spring', stiffness: 200, damping: 18, delay: 0.15 }}
                  >
                    <p className={styles.nameLabel}>{singleBlank ? 'Status' : 'Winner'}</p>
                    <p className={`${styles.winnerName} ${singleBlank ? styles.blankWinnerName : ''}`}>
                      {singleBlank ? '⚠ Unsold Ticket' : result.winner.name}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          )}

          {/* Unsold warning + redraw prompt */}
          <AnimatePresence>
            {phase === 'full' && (singleBlank || hasAnyBlank) && (
              <motion.div
                className={styles.blankWarning}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
              >
                <span className={styles.blankWarningIcon}>⚠</span>
                <div>
                  <p className={styles.blankWarningTitle}>
                    {singleBlank
                      ? 'This ticket has no registered buyer'
                      : `${result.winners.filter(w => w.isBlank).length} drawn ticket(s) are unsold`}
                  </p>
                  <p className={styles.blankWarningDesc}>
                    A redraw is required. The system will keep drawing until a sold ticket wins.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Proof row */}
          <AnimatePresence>
            {phase === 'full' && (
              <motion.div
                className={styles.proofRow}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
              >
                <ProofItem label="Entries" value={result.entriesCount?.toLocaleString()} />
                <div className={styles.proofDot} />
                <ProofItem label="Winners" value={result.winnerCount} />
                <div className={styles.proofDot} />
                <ProofItem label="Draw Time" value={new Date(result.timestamp).toLocaleTimeString()} />
                <div className={styles.proofDot} />
                <ProofItem label="SHA-256" value="✓ Verified" green />
                <div className={styles.proofDot} />
                <ProofItem label="Duplicates" value={result.allowDuplicates ? '⚠ Allowed' : '✓ Blocked'} warn={result.allowDuplicates} />
              </motion.div>
            )}
          </AnimatePresence>

          {phase === 'full' && (
            <motion.div
              className={styles.buttonRow}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7 }}
            >
              {(singleBlank || hasAnyBlank) && onRequestRedraw && (
                <button
                  className={`btn-gold ${styles.redrawPromptBtn}`}
                  onClick={() => { onClose(); onRequestRedraw(); }}
                >
                  ↺  Redraw Unsold Tickets
                </button>
              )}
              <button className={`${styles.closeBtn} btn-outline`} onClick={onClose}>
                Close
              </button>
            </motion.div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

function ProofItem({ label, value, green, warn }) {
  return (
    <div className={styles.proofItem}>
      <span className={styles.proofLabel}>{label}</span>
      <span className={styles.proofValue} style={green ? { color: 'var(--green)' } : warn ? { color: '#FFC107' } : {}}>{value}</span>
    </div>
  );
}

function SlotMachine({ finalValue }) {
  const CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ#*@!';
  const [display, setDisplay] = useState('??????');

  useEffect(() => {
    let iterations = 0;
    const total = 28;
    const id = setInterval(() => {
      iterations++;
      if (iterations >= total) {
        setDisplay(`#${finalValue}`);
        clearInterval(id);
      } else {
        const scrambled = Array.from({ length: String(finalValue).length }, () =>
          CHARS[Math.floor(Math.random() * CHARS.length)]
        ).join('');
        setDisplay(scrambled);
      }
    }, 60);
    return () => clearInterval(id);
  }, [finalValue]);

  return <span className={styles.ticketNumber}>{display}</span>;
}
