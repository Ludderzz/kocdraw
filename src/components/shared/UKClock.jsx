import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import styles from './UKClock.module.css';

function getUKParts() {
  const now = new Date();
  const ukStr = now.toLocaleString('en-GB', {
    timeZone: 'Europe/London',
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  // Parse into parts cleanly
  const timePart = now.toLocaleString('en-GB', {
    timeZone: 'Europe/London',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const datePart = now.toLocaleString('en-GB', {
    timeZone: 'Europe/London',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const [hh, mm, ss] = timePart.split(':');

  // Determine BST or GMT
  const janOffset = new Date(now.getFullYear(), 0, 1).getTimezoneOffset();
  const julOffset = new Date(now.getFullYear(), 6, 1).getTimezoneOffset();
  const isDST = Math.min(janOffset, julOffset) !== new Date().getTimezoneOffset();
  // Check London DST properly
  const londonOffset = -new Date().toLocaleString('en-GB', { timeZone: 'Europe/London', timeZoneName: 'short' })
    .split(' ').pop().replace('GMT', '') || 0;

  const isBST = (() => {
    const testDate = new Date();
    const londonTime = new Date(testDate.toLocaleString('en-US', { timeZone: 'Europe/London' }));
    const utcTime = new Date(testDate.toLocaleString('en-US', { timeZone: 'UTC' }));
    return londonTime - utcTime > 0;
  })();

  return { hh, mm, ss, datePart, timezone: isBST ? 'BST' : 'GMT' };
}

export default function UKClock() {
  const [parts, setParts] = useState(getUKParts);
  const [tick, setTick] = useState(true);

  useEffect(() => {
    const id = setInterval(() => {
      setParts(getUKParts());
      setTick(t => !t);
    }, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className={styles.clock}>
      <div className={styles.timeRow}>
        <span className={styles.digits}>{parts.hh}</span>
        <motion.span
          className={styles.colon}
          animate={{ opacity: tick ? 1 : 0.2 }}
          transition={{ duration: 0.15 }}
        >:</motion.span>
        <span className={styles.digits}>{parts.mm}</span>
        <motion.span
          className={styles.colon}
          animate={{ opacity: tick ? 1 : 0.2 }}
          transition={{ duration: 0.15 }}
        >:</motion.span>
        <span className={styles.seconds}>{parts.ss}</span>
        <span className={styles.tz}>{parts.timezone}</span>
      </div>
      <div className={styles.date}>{parts.datePart}</div>
    </div>
  );
}
