import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { pickWinner } from '../../utils/crypto';
import FileUpload from '../shared/FileUpload';
import WinnerCountPicker from '../shared/WinnerCountPicker';
import WinnerReveal from './WinnerReveal';
import RedrawPanel from './RedrawPanel';
import TestDrawPanel from './TestDrawPanel';
import styles from './DrawMode.module.css';

export default function DrawMode({ spreadsheet, onResult }) {
  const { entries, soldEntries, blankEntries, competitionTitle, fileName, loading, error, parseFile, reset } = spreadsheet;
  const [winnerCount, setWinnerCount] = useState(1);
  const [allowDuplicates, setAllowDuplicates] = useState(false);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [showRedraw, setShowRedraw] = useState(false);
  const [blankWinner, setBlankWinner] = useState(null);

  const handleDraw = async () => {
    if (!entries.length || running) return;
    setRunning(true);
    setResult(null);
    setShowRedraw(false);
    await new Promise(r => setTimeout(r, 600));
    const res = await pickWinner(entries, winnerCount, allowDuplicates);
    setResult(res);
    onResult(res);
    setRunning(false);
  };

  const handleRequestRedraw = () => {
    // Open the redraw panel with the blank winner
    setBlankWinner(result?.winner);
    setShowRedraw(true);
    setResult(null);
  };

  const handleRedrawRealWinner = (res) => {
    onResult(res);
    // RedrawPanel handles its own final display
  };

  const handleRedrawClose = () => {
    setShowRedraw(false);
    setBlankWinner(null);
  };

  const hasBlankEntries = blankEntries.length > 0;

  return (
    <div className={styles.wrapper}>
      <motion.div
        className={styles.header}
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <span className={styles.modeTag}>Classic Draw</span>
        <h2 className={styles.title}>Random Winner Draw</h2>
        <p className={styles.desc}>
          Upload your entry spreadsheet, set how many winners to draw, then reveal — all cryptographically verified.
        </p>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <FileUpload
          onFile={parseFile}
          loading={loading}
          error={error}
          fileName={fileName}
          entriesCount={entries.length}
          competitionTitle={competitionTitle}
        />
      </motion.div>

      {/* Unsold ticket notice */}
      <AnimatePresence>
        {hasBlankEntries && (
          <motion.div
            className={styles.blankNotice}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            <span>⚠</span>
            <div>
              <strong>{blankEntries.length.toLocaleString()} unsold ticket{blankEntries.length > 1 ? 's' : ''} detected</strong>
              <span> — these are included in the draw. If one wins, you will be prompted to redraw until a sold ticket wins.</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {entries.length > 0 && (
          <motion.div
            className={styles.drawSection}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 200 }}
          >
            <WinnerCountPicker
              value={winnerCount}
              onChange={setWinnerCount}
              max={entries.length}
              allowDuplicates={allowDuplicates}
              onDuplicatesChange={setAllowDuplicates}
            />

            <div className={styles.entryInfo}>
              <div className={styles.infoBlock}>
                <span className={styles.infoNum}>{entries.length.toLocaleString()}</span>
                <span className={styles.infoLabel}>Total Tickets</span>
              </div>
              <div className={styles.infoSep} />
              <div className={styles.infoBlock}>
                <span className={styles.infoNum}>{soldEntries.length.toLocaleString()}</span>
                <span className={styles.infoLabel}>Sold</span>
              </div>
              {hasBlankEntries && (
                <>
                  <div className={styles.infoSep} />
                  <div className={styles.infoBlock}>
                    <span className={styles.infoNum} style={{ color: '#FC8181' }}>{blankEntries.length.toLocaleString()}</span>
                    <span className={styles.infoLabel}>Unsold</span>
                  </div>
                </>
              )}
              <div className={styles.infoSep} />
              <div className={styles.infoBlock}>
                <span className={styles.infoNum} style={{ color: allowDuplicates ? '#FFC107' : 'var(--green)', fontSize: 13 }}>
                  {allowDuplicates ? 'DUPES ON' : 'NO DUPES'}
                </span>
                <span className={styles.infoLabel}>Mode</span>
              </div>
            </div>

            <motion.button
              className={`${styles.drawBtn} btn-gold`}
              onClick={handleDraw}
              disabled={running}
              whileHover={!running ? { scale: 1.03 } : {}}
              whileTap={!running ? { scale: 0.97 } : {}}
            >
              {running ? (
                <span className={styles.runningText}>
                  <span className={styles.drawSpinner} />
                  Drawing{winnerCount > 1 ? ` ${winnerCount} winners` : ''}…
                </span>
              ) : (
                `♛  Draw ${winnerCount > 1 ? `${winnerCount} Winners` : 'Winner'}  ♛`
              )}
            </motion.button>

            <button
              className="btn-outline"
              onClick={() => { reset(); setWinnerCount(1); setAllowDuplicates(false); }}
              style={{ marginTop: 4, fontSize: 10 }}
            >
              Clear & Reset
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {entries.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ delay: 0.15 }}
          >
            <TestDrawPanel entries={entries} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main draw reveal */}
      <WinnerReveal
        result={result}
        onClose={() => setResult(null)}
        onRequestRedraw={handleRequestRedraw}
      />

      {/* Redraw panel — shown when a blank ticket wins */}
      <AnimatePresence>
        {showRedraw && blankWinner && (
          <RedrawPanel
            blankWinner={blankWinner}
            entries={entries}
            onRealWinner={handleRedrawRealWinner}
            onClose={handleRedrawClose}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
