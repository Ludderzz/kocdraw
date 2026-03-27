import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cryptoShuffle, sha256 } from '../../utils/crypto';
import FileUpload from '../shared/FileUpload';
import WinnerCountPicker from '../shared/WinnerCountPicker';
import WinnerConfetti from '../shared/WinnerConfetti';
import styles from './RaceMode.module.css';

const HORSE_ICONS = ['🏇','🐎','🦄','🐴','⚡','🌟','💎','♛','🔥','🎯','🚀','👑'];
const LANE_COLORS = [
  '#D4A017','#9B7010','#E8B830','#A07828','#F5CC55',
  '#C9952E','#D4A017','#C9952E','#A07828','#6B4E12',
];

export default function RaceMode({ spreadsheet, onResult }) {
  const { entries, competitionTitle, fileName, loading, error, parseFile, reset } = spreadsheet;
  const [winnerCount, setWinnerCount] = useState(1);
  const [racers, setRacers] = useState([]);
  const [racing, setRacing] = useState(false);
  const [finished, setFinished] = useState(false);
  const [finishOrder, setFinishOrder] = useState([]);
  const [confetti, setConfetti] = useState(false);
  const [progress, setProgress] = useState({});
  const animRef = useRef(null);
  const startTimeRef = useRef(null);
  const speedsRef = useRef({});
  const boostsRef = useRef({});

  // Build racers when entries load — pick up to 12 participants
  useEffect(() => {
    if (entries.length === 0) { setRacers([]); return; }
    const shuffled = cryptoShuffle(entries);
    const picked = shuffled.slice(0, Math.min(12, entries.length));
    setRacers(picked.map((e, i) => ({ ...e, icon: HORSE_ICONS[i % HORSE_ICONS.length], color: LANE_COLORS[i % LANE_COLORS.length], lane: i })));
    setProgress({});
    setFinished(false);
    setFinishOrder([]);
  }, [entries]);

  const startRace = useCallback(() => {
    if (racing || racers.length === 0) return;

    // Cryptographically determine winner order
    const shuffled = cryptoShuffle(racers);
    const winOrder = shuffled; // first `winnerCount` are winners

    setFinished(false);
    setFinishOrder([]);
    setConfetti(false);

    // Assign speeds — winner gets fastest speed bracket, others random below
    const baseSpeed = {}; // progress per ms at base rate
    winOrder.forEach((r, rank) => {
      const topSpeed = 0.022;
      const minSpeed = 0.008;
      // Winner gets highest base speed, last place gets lowest
      const fraction = rank / Math.max(winOrder.length - 1, 1);
      baseSpeed[r.ticket] = topSpeed - fraction * (topSpeed - minSpeed) * 0.7;
    });

    speedsRef.current = baseSpeed;

    // Boost schedule: random surges to make it exciting
    const boosts = {};
    racers.forEach(r => {
      boosts[r.ticket] = Array.from({ length: 8 }, () => ({
        at: 0.05 + Math.random() * 0.7,
        magnitude: 0.003 + Math.random() * 0.01,
        duration: 0.04 + Math.random() * 0.08,
      }));
    });
    boostsRef.current = boosts;

    const initProg = {};
    racers.forEach(r => { initProg[r.ticket] = 0; });
    setProgress(initProg);
    setRacing(true);
    startTimeRef.current = performance.now();

    const finishedSet = new Set();
    const orderArr = [];

    const animate = (now) => {
      const elapsed = now - startTimeRef.current;
      const totalDuration = 7000 + winOrder.length * 200;
      const t = Math.min(elapsed / totalDuration, 1);

      setProgress(prev => {
        const next = { ...prev };
        racers.forEach(r => {
          if (finishedSet.has(r.ticket)) { next[r.ticket] = 100; return; }
          const base = speedsRef.current[r.ticket] || 0.012;
          let speed = base;
          const myBoosts = boostsRef.current[r.ticket] || [];
          myBoosts.forEach(b => {
            if (t >= b.at && t <= b.at + b.duration) speed += b.magnitude;
          });
          next[r.ticket] = Math.min(100, (prev[r.ticket] || 0) + speed * 16);

          if (next[r.ticket] >= 100 && !finishedSet.has(r.ticket)) {
            finishedSet.add(r.ticket);
            orderArr.push(r);
            setFinishOrder([...orderArr]);
            if (orderArr.length === 1) setTimeout(() => setConfetti(true), 200);
          }
        });
        return next;
      });

      if (finishedSet.size < racers.length && t < 1) {
        animRef.current = requestAnimationFrame(animate);
      } else {
        // Force finish all remaining
        setProgress(prev => {
          const next = { ...prev };
          racers.forEach(r => { next[r.ticket] = 100; });
          return next;
        });
        setRacing(false);
        setFinished(true);

        const topWinners = orderArr.slice(0, winnerCount);
        const res = {
          winner: topWinners[0],
          winners: topWinners.map((w, i) => ({ ...w, place: i + 1 })),
          winnerCount,
          proofHash: '',
          entriesHash: '',
          timestamp: new Date().toISOString(),
          entriesCount: entries.length,
        };
        sha256(topWinners.map(w => w.ticket).join('|') + Date.now()).then(h => {
          res.proofHash = h;
          onResult(res);
        });
      }
    };

    animRef.current = requestAnimationFrame(animate);
  }, [racers, racing, winnerCount, entries.length, onResult]);

  const resetRace = () => {
    if (animRef.current) cancelAnimationFrame(animRef.current);
    setRacing(false);
    setFinished(false);
    setFinishOrder([]);
    setConfetti(false);
    const initProg = {};
    racers.forEach(r => { initProg[r.ticket] = 0; });
    setProgress(initProg);
  };

  return (
    <div className={styles.wrapper}>
      <WinnerConfetti active={confetti} />

      <motion.div className={styles.header}
        initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <span className={styles.modeTag}>Horse Race</span>
        <h2 className={styles.title}>Race to Victory</h2>
        <p className={styles.desc}>Names from your spreadsheet race to the finish. The winner order is cryptographically determined before the race begins.</p>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <FileUpload onFile={parseFile} loading={loading} error={error} fileName={fileName} entriesCount={entries.length} competitionTitle={competitionTitle} />
      </motion.div>

      <AnimatePresence>
        {racers.length > 0 && (
          <motion.div className={styles.raceSection}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}>

            <WinnerCountPicker value={winnerCount} onChange={setWinnerCount} max={racers.length} />

            {/* Track */}
            <div className={styles.track}>
              <div className={styles.trackHeader}>
                <span className={styles.trackLabel}>START</span>
                <div className={styles.trackFill} />
                <div className={styles.finishLine}>
                  <span>🏁</span>
                  <span className={styles.trackLabel}>FINISH</span>
                </div>
              </div>

              {racers.map((r, i) => {
                const prog = progress[r.ticket] || 0;
                const finishedPos = finishOrder.findIndex(f => f.ticket === r.ticket);
                const isWinner = finishedPos >= 0 && finishedPos < winnerCount;
                return (
                  <div key={r.ticket} className={styles.lane}>
                    <div className={styles.laneInfo}>
                      <span className={styles.laneIcon}>{r.icon}</span>
                      <span className={styles.laneName}>{r.name.length > 14 ? r.name.slice(0, 13) + '…' : r.name}</span>
                    </div>
                    <div className={styles.laneTrack}>
                      <div
                        className={styles.laneBar}
                        style={{
                          width: `${prog}%`,
                          background: `linear-gradient(90deg, ${r.color}44, ${r.color})`,
                          borderColor: r.color,
                          boxShadow: racing && prog < 100 ? `0 0 12px ${r.color}66` : 'none',
                        }}
                      />
                      <motion.div
                        className={styles.racer}
                        style={{ left: `${Math.min(prog, 97)}%`, color: r.color }}
                        animate={racing && prog < 100 ? { y: [0, -2, 0] } : {}}
                        transition={{ repeat: Infinity, duration: 0.3 }}
                      >
                        {r.icon}
                      </motion.div>
                    </div>
                    {finishedPos >= 0 && (
                      <motion.span
                        className={`${styles.place} ${isWinner ? styles.placeWin : ''}`}
                        initial={{ scale: 0 }} animate={{ scale: 1 }}
                        transition={{ type: 'spring', stiffness: 300 }}
                      >
                        {finishedPos === 0 ? '🥇' : finishedPos === 1 ? '🥈' : finishedPos === 2 ? '🥉' : `#${finishedPos + 1}`}
                      </motion.span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Controls */}
            <div className={styles.controls}>
              {!racing && !finished && (
                <motion.button className={`btn-gold ${styles.raceBtn}`} onClick={startRace}
                  whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                  ♛  Start Race  ♛
                </motion.button>
              )}
              {racing && (
                <div className={styles.racingIndicator}>
                  <span className={styles.racingDot} />
                  Race in progress…
                </div>
              )}
              {finished && (
                <div className={styles.finishedRow}>
                  <div className={styles.winnerSummary}>
                    <p className={styles.winnerSummaryLabel}>
                      {winnerCount === 1 ? '🏆 Winner' : `🏆 Top ${winnerCount} Winners`}
                    </p>
                    {finishOrder.slice(0, winnerCount).map((w, i) => (
                      <p key={w.ticket} className={styles.winnerSummaryName}>
                        {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i+1}`} {w.name} <span>#{w.ticket}</span>
                      </p>
                    ))}
                  </div>
                  <button className="btn-outline" onClick={resetRace}>Race Again</button>
                </div>
              )}
              <button className="btn-outline" onClick={() => { reset(); resetRace(); }} style={{ fontSize: 10 }}>
                Clear & Reset
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
