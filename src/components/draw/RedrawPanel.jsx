import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { pickWinner } from '../../utils/crypto';
import WinnerConfetti from '../shared/WinnerConfetti';
import styles from './RedrawPanel.module.css';

export default function RedrawPanel({ blankWinner, entries, onRealWinner, onClose }) {
  const [history, setHistory] = useState([blankWinner]); // all blank draws so far
  const [currentWinner, setCurrentWinner] = useState(blankWinner);
  const [redrawing, setRedrawing] = useState(false);
  const [finalWinner, setFinalWinner] = useState(null);
  const [confetti, setConfetti] = useState(false);

  const redraw = async () => {
    if (redrawing) return;
    setRedrawing(true);
    setConfetti(false);
    await new Promise(r => setTimeout(r, 700));

    const res = await pickWinner(entries, 1, false);
    const w = res.winner;

    if (w.isBlank) {
      setHistory(h => [...h, w]);
      setCurrentWinner(w);
    } else {
      setFinalWinner(w);
      setConfetti(true);
      onRealWinner({ ...res, winner: w, winners: [{ ...w, place: 1 }] });
    }
    setRedrawing(false);
  };

  if (finalWinner) {
    return (
      <>
        <WinnerConfetti active={confetti} />
        <motion.div
          className={styles.overlay}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
        >
          <motion.div
            className={styles.card}
            initial={{ scale: 0.7, opacity: 0, y: 40 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 220, damping: 20 }}
          >
            <div className={styles.crownRow}>
              <span className={styles.crown}>♛</span>
              <div className={styles.line} />
              <span className={styles.crownLabel}>Real Winner Found</span>
              <div className={styles.line} />
              <span className={styles.crown}>♛</span>
            </div>

            <div className={styles.winnerBlock}>
              <p className={styles.winnerLabel}>Ticket Number</p>
              <p className={styles.winnerTicket}>#{finalWinner.ticket}</p>
              <p className={styles.winnerLabel} style={{ marginTop: 12 }}>Winner</p>
              <p className={styles.winnerName}>{finalWinner.name}</p>
            </div>

            {history.length > 0 && (
              <div className={styles.historyBlock}>
                <p className={styles.historyTitle}>
                  {history.length} unsold ticket{history.length > 1 ? 's' : ''} skipped before this winner
                </p>
                <div className={styles.historyList}>
                  {history.map((h, i) => (
                    <span key={i} className={styles.historyChip}>#{h.ticket} [Unsold]</span>
                  ))}
                </div>
              </div>
            )}

            <button className={`btn-gold ${styles.closeBtn}`} onClick={onClose}>
              Close
            </button>
          </motion.div>
        </motion.div>
      </>
    );
  }

  return (
    <motion.div
      className={styles.overlay}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      onClick={(e) => { if (e.target === e.currentTarget && !redrawing) onClose(); }}
    >
      <motion.div
        className={styles.card}
        initial={{ scale: 0.75, opacity: 0, y: 50 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 220, damping: 22 }}
      >
        {/* Warning header */}
        <div className={styles.warningBanner}>
          <span className={styles.warningIcon}>⚠</span>
          <div>
            <p className={styles.warningTitle}>Unsold Ticket Drawn</p>
            <p className={styles.warningDesc}>This ticket has no registered buyer. A redraw is required.</p>
          </div>
        </div>

        {/* Current blank winner */}
        <div className={styles.blankCard}>
          <p className={styles.blankLabel}>Drawn Ticket (Unsold)</p>
          <p className={styles.blankTicket}>#{currentWinner.ticket}</p>
          <p className={styles.blankStatus}>No name registered on this ticket</p>
        </div>

        {/* Redraw counter */}
        {history.length > 1 && (
          <motion.div
            className={styles.counter}
            key={history.length}
            initial={{ scale: 1.1 }}
            animate={{ scale: 1 }}
          >
            <span className={styles.counterNum}>{history.length}</span>
            <span className={styles.counterLabel}>unsold ticket{history.length > 1 ? 's' : ''} drawn so far</span>
          </motion.div>
        )}

        {/* History of blanks */}
        {history.length > 1 && (
          <div className={styles.blankHistory}>
            <p className={styles.blankHistoryTitle}>Previous unsold draws:</p>
            <div className={styles.blankChips}>
              {history.map((h, i) => (
                <span key={i} className={styles.blankChip}>#{h.ticket}</span>
              ))}
            </div>
          </div>
        )}

        {/* Redraw button */}
        <motion.button
          className={`btn-gold ${styles.redrawBtn}`}
          onClick={redraw}
          disabled={redrawing}
          whileHover={!redrawing ? { scale: 1.03 } : {}}
          whileTap={!redrawing ? { scale: 0.97 } : {}}
        >
          {redrawing ? (
            <span className={styles.redrawingRow}>
              <span className={styles.spinner} />
              Drawing again…
            </span>
          ) : (
            '↺  Redraw Until Real Winner'
          )}
        </motion.button>

        <p className={styles.note}>
          The system will keep redrawing from all {entries.length.toLocaleString()} tickets until a sold ticket is selected. Every draw is cryptographically logged.
        </p>

        <button className="btn-outline" onClick={onClose} style={{ fontSize: 10, marginTop: 4 }}>
          Cancel
        </button>
      </motion.div>
    </motion.div>
  );
}
