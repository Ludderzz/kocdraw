import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { cryptoRandInt, sha256 } from '../../utils/crypto';
import FileUpload from '../shared/FileUpload';
import WinnerCountPicker from '../shared/WinnerCountPicker';
import WinnerConfetti from '../shared/WinnerConfetti';
import styles from './WheelMode.module.css';

const GOLD_SHADES = [
  '#9B7010','#D4A017','#A07828','#E8B830','#6B4E12',
  '#C9952E','#D4A017','#C9952E','#F5CC55','#A07828',
];

export default function WheelMode({ spreadsheet, onResult }) {
  const { entries, competitionTitle, fileName, loading, error, parseFile, reset } = spreadsheet;
  const [winnerCount, setWinnerCount] = useState(1);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState(null);
  const [confetti, setConfetti] = useState(false);
  const [totalRotation, setTotalRotation] = useState(0);
  const [winners, setWinners] = useState([]);
  const canvasRef = useRef(null);
  const rotationRef = useRef(0);
  const animRef = useRef(null);

  // Use up to 60 entries on wheel for readability; draw from full list
  const wheelEntries = entries.length <= 60 ? entries : entries.slice(0, 60);

  const drawWheel = useCallback((rotation = 0) => {
    const canvas = canvasRef.current;
    if (!canvas || wheelEntries.length === 0) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const cx = W / 2, cy = W / 2, r = W / 2 - 8;
    const sliceAngle = (2 * Math.PI) / wheelEntries.length;

    ctx.clearRect(0, 0, W, W);

    // Outer glow ring
    const glow = ctx.createRadialGradient(cx, cy, r - 4, cx, cy, r + 8);
    glow.addColorStop(0, 'rgba(212,160,23,0.4)');
    glow.addColorStop(1, 'transparent');
    ctx.beginPath();
    ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
    ctx.fillStyle = glow;
    ctx.fill();

    // Draw slices
    wheelEntries.forEach((entry, i) => {
      const startAngle = rotation + i * sliceAngle;
      const endAngle = startAngle + sliceAngle;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, startAngle, endAngle);
      ctx.closePath();

      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      const base = GOLD_SHADES[i % GOLD_SHADES.length];
      grad.addColorStop(0, '#1a1508');
      grad.addColorStop(0.5, base + '44');
      grad.addColorStop(1, base);
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.strokeStyle = 'rgba(212,160,23,0.4)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Label
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(startAngle + sliceAngle / 2);
      const labelR = r * 0.68;
      ctx.translate(labelR, 0);

      const maxChars = Math.max(6, Math.floor(40 / wheelEntries.length) + 4);
      const label = entry.name.length > maxChars
        ? entry.name.slice(0, maxChars - 1) + '…'
        : entry.name;

      const fontSize = Math.max(8, Math.min(13, 280 / wheelEntries.length));
      ctx.font = `800 ${fontSize}px 'Nunito', sans-serif`;
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'right';
      ctx.shadowColor = 'rgba(0,0,0,0.8)';
      ctx.shadowBlur = 4;
      ctx.fillText(label, 0, 4);
      ctx.restore();
    });

    // Centre hub
    const hubGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 28);
    hubGrad.addColorStop(0, '#F5CC55');
    hubGrad.addColorStop(0.4, '#D4A017');
    hubGrad.addColorStop(1, '#9B7010');
    ctx.beginPath();
    ctx.arc(cx, cy, 28, 0, Math.PI * 2);
    ctx.fillStyle = hubGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(212,160,23,0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = 'bold 16px serif';
    ctx.fillStyle = '#050505';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('♛', cx, cy);
  }, [wheelEntries]);

  useEffect(() => {
    drawWheel(rotationRef.current);
  }, [drawWheel]);

  const spin = async () => {
    if (spinning || !entries.length) return;
    setSpinning(true);
    setWinner(null);
    setConfetti(false);

    // Pick winner cryptographically from FULL list
    const idx = cryptoRandInt(entries.length);
    const picked = entries[idx];

    // Find which wheel slice corresponds (or nearest name)
    const wheelIdx = wheelEntries.findIndex(e => e.ticket === picked.ticket);
    const targetSlice = wheelIdx >= 0 ? wheelIdx : cryptoRandInt(wheelEntries.length);

    const sliceAngle = (2 * Math.PI) / wheelEntries.length;
    // We want targetSlice to land at top (pointer = -PI/2)
    const targetAngle = -(targetSlice * sliceAngle + sliceAngle / 2) - Math.PI / 2;
    const extraSpins = (8 + cryptoRandInt(6)) * 2 * Math.PI;
    const finalRotation = extraSpins + targetAngle;

    const duration = 5000 + cryptoRandInt(1500);
    const startTime = performance.now();
    const startRot = rotationRef.current;

    const animate = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = easeOutQuintic(progress);
      const currentRot = startRot + finalRotation * eased;
      rotationRef.current = currentRot;
      drawWheel(currentRot);

      if (progress < 1) {
        animRef.current = requestAnimationFrame(animate);
      } else {
        rotationRef.current = currentRot;
        setWinner(picked);
        setWinners(prev => [picked, ...prev]);
        sha256(`${picked.ticket}:${picked.name}:${Date.now()}:KINGS_WHEEL`).then(proofHash => {
          onResult({ winner: picked, winners: [picked], winnerCount: 1, proofHash, entriesHash: '', timestamp: new Date().toISOString(), entriesCount: entries.length });
        });
        setSpinning(false);
        setTimeout(() => setConfetti(true), 300);
      }
    };

    animRef.current = requestAnimationFrame(animate);
  };

  return (
    <div className={styles.wrapper}>
      <WinnerConfetti active={confetti} />

      <motion.div className={styles.header}
        initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <span className={styles.modeTag}>Spin to Win</span>
        <h2 className={styles.title}>Wheel of Fortune</h2>
        <p className={styles.desc}>Upload entries then spin the wheel for a dramatic live reveal. Winner is cryptographically selected from all entries.</p>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <FileUpload onFile={parseFile} loading={loading} error={error} fileName={fileName} entriesCount={entries.length} competitionTitle={competitionTitle} />
      </motion.div>

      <AnimatePresence>
        {entries.length > 0 && (
          <motion.div className={styles.main}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}>

            <div className={styles.wheelWrap}>
              {/* Pointer */}
              <div className={styles.pointer}>▼</div>
              <canvas
                ref={canvasRef}
                width={420} height={420}
                className={styles.canvas}
              />
              <motion.button
                className={`${styles.spinBtn} btn-gold`}
                onClick={spin}
                disabled={spinning}
                whileHover={!spinning ? { scale: 1.05 } : {}}
                whileTap={!spinning ? { scale: 0.95 } : {}}
              >
                {spinning ? '…' : '♛ SPIN'}
              </motion.button>
            </div>

            <div className={styles.sidebar}>
              <div className={styles.statCard}>
                <span className={styles.statNum}>{entries.length.toLocaleString()}</span>
                <span className={styles.statLabel}>Entries</span>
              </div>
              {entries.length > 60 && (
                <p className={styles.notice}>Wheel shows first 60 entries for clarity. Winner drawn from all {entries.length.toLocaleString()} entries.</p>
              )}

              <AnimatePresence>
                {winner && (
                  <motion.div className={styles.winnerCard}
                    initial={{ opacity: 0, y: 20, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ type: 'spring', stiffness: 220 }}>
                    <p className={styles.winnerLabel}>🎉 Winner!</p>
                    <p className={styles.winnerName}>{winner.name}</p>
                    <p className={styles.winnerTicket}>#{winner.ticket}</p>
                  </motion.div>
                )}
              </AnimatePresence>

              {winners.length > 0 && (
                <div className={styles.historyBox}>
                  <p className={styles.historyTitle}>Draw History</p>
                  {winners.slice(0, 8).map((w, i) => (
                    <div key={i} className={styles.historyRow}>
                      <span className={styles.historyPlace}>#{i + 1}</span>
                      <span className={styles.historyName}>{w.name}</span>
                      <span className={styles.historyTicket}>{w.ticket}</span>
                    </div>
                  ))}
                </div>
              )}

              <button className="btn-outline" onClick={() => { reset(); setWinner(null); setWinners([]); }} style={{ fontSize: 10, marginTop: 8 }}>
                Clear & Reset
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function easeOutQuintic(t) {
  return 1 - Math.pow(1 - t, 5);
}
