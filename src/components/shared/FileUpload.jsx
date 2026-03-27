import { useCallback, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import styles from './FileUpload.module.css';

export default function FileUpload({ onFile, loading, error, fileName, entriesCount, competitionTitle }) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef(null);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) onFile(file);
  }, [onFile]);

  const handleChange = (e) => {
    const file = e.target.files[0];
    if (file) onFile(file);
    e.target.value = '';
  };

  return (
    <div className={styles.wrapper}>
      <div
        className={`${styles.dropzone} ${dragging ? styles.dragging : ''} ${fileName && !error ? styles.loaded : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          style={{ display: 'none' }}
          onChange={handleChange}
        />

        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div key="loading" className={styles.state}
              initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
              <div className={styles.spinner} />
              <p className={styles.label}>Parsing spreadsheet…</p>
            </motion.div>
          ) : fileName && !error ? (
            <motion.div key="loaded" className={styles.state}
              initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <div className={styles.successIcon}>✦</div>
              {competitionTitle && (
                <p className={styles.compTitle}>{competitionTitle}</p>
              )}
              <p className={styles.fileName}>{fileName}</p>
              <p className={styles.count}>
                <span className={styles.countNum}>{entriesCount?.toLocaleString()}</span>
                <span className={styles.countLabel}> entries loaded</span>
              </p>
              <p className={styles.change}>Click to change file</p>
            </motion.div>
          ) : (
            <motion.div key="empty" className={styles.state}
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className={styles.uploadIcon}>
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
                  <polyline points="17 8 12 3 7 8" />
                  <line x1="12" y1="3" x2="12" y2="15" />
                </svg>
              </div>
              <p className={styles.label}>Drop your spreadsheet here</p>
              <p className={styles.sub}>or click to browse</p>
              <div className={styles.formatBadges}>
                {['.xlsx', '.xls', '.csv'].map(f => (
                  <span key={f} className={styles.badge}>{f}</span>
                ))}
              </div>
              <p className={styles.hint}>Column A (from A2): Ticket Numbers · Column B (from B2): Names · A1: Competition Title</p>
              <p className={styles.limit}>Up to 1,000,000 entries supported</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {error && (
          <motion.div className={styles.error}
            initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <span>⚠</span> {error}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
