import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import styles from './WinnerCountPicker.module.css';

const PRESETS = [1, 2, 3, 5, 10];

export default function WinnerCountPicker({ value, onChange, max, allowDuplicates, onDuplicatesChange }) {
  const [custom, setCustom] = useState(false);
  const [inputVal, setInputVal] = useState('');

  const safeMax = allowDuplicates ? 1_000_000 : Math.min(max || 1_000_000, 1_000_000);

  const select = (n) => {
    const clamped = Math.max(1, Math.min(n, safeMax));
    onChange(clamped);
    setCustom(false);
    setInputVal('');
  };

  const handleCustomSubmit = (e) => {
    e.preventDefault();
    const n = parseInt(inputVal, 10);
    if (!isNaN(n) && n >= 1) select(n);
  };

  return (
    <div className={styles.wrapper}>
      <div className={styles.topRow}>
        <div className={styles.labelRow}>
          <span className={styles.label}>Number of Winners</span>
          <span className={styles.current}>
            {value === 1 ? '1 Winner' : `${value} Winners`}
          </span>
        </div>

        {/* Duplicates toggle */}
        <label className={styles.dupeToggle} title="When enabled, the same ticket number can win more than one prize">
          <div
            className={`${styles.checkbox} ${allowDuplicates ? styles.checked : ''}`}
            onClick={() => onDuplicatesChange(!allowDuplicates)}
          >
            <AnimatePresence>
              {allowDuplicates && (
                <motion.span
                  className={styles.checkmark}
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0, opacity: 0 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                >
                  ✓
                </motion.span>
              )}
            </AnimatePresence>
          </div>
          <div className={styles.dupeLabel}>
            <span className={styles.dupeLabelMain}>Allow duplicate winners</span>
            <span className={styles.dupeLabelSub}>
              {allowDuplicates
                ? 'Same ticket can win multiple prizes'
                : 'Each ticket can only win once'}
            </span>
          </div>
        </label>
      </div>

      <div className={styles.presets}>
        {PRESETS.map(p => (
          <motion.button
            key={p}
            className={`${styles.preset} ${value === p && !custom ? styles.active : ''}`}
            onClick={() => select(p)}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            {p}
          </motion.button>
        ))}
        <motion.button
          className={`${styles.preset} ${custom ? styles.active : ''}`}
          onClick={() => { setCustom(true); setInputVal(String(value)); }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
        >
          Custom
        </motion.button>
      </div>

      {custom && (
        <motion.form
          className={styles.customRow}
          onSubmit={handleCustomSubmit}
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <input
            type="number"
            min={1}
            max={safeMax}
            value={inputVal}
            onChange={e => setInputVal(e.target.value)}
            placeholder={`1 – ${safeMax.toLocaleString()}`}
            className={styles.input}
            autoFocus
          />
          <button type="submit" className={`btn-gold ${styles.applyBtn}`}>Apply</button>
        </motion.form>
      )}

      <AnimatePresence mode="wait">
        {value > 1 && (
          <motion.p
            key={allowDuplicates ? 'dupes' : 'unique'}
            className={`${styles.hint} ${allowDuplicates ? styles.hintWarning : styles.hintOk}`}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
          >
            {allowDuplicates
              ? `⚠ ${value} winners drawn — same ticket may appear more than once`
              : `✓ ${value} unique winners — no ticket can win twice`}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
