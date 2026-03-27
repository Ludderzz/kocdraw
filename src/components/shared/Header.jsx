import { motion } from 'framer-motion';
import logo from '../../assets/koc-logo.png';
import UKClock from './UKClock';
import styles from './Header.module.css';

export default function Header({ competitionTitle }) {
  return (
    <motion.header
      className={styles.header}
      initial={{ opacity: 0, y: -30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
    >
      <div className={styles.inner}>
        <motion.img
          src={logo}
          alt="King of Comps"
          className={styles.logo}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2, type: 'spring', stiffness: 220 }}
        />
        <div className={styles.textBlock}>
          <motion.h1
            className={styles.title}
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
          >
            Official Draw System
          </motion.h1>
          {competitionTitle && (
            <motion.p
              className={styles.comp}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              {competitionTitle}
            </motion.p>
          )}
        </div>

        <div className={styles.right}>
          <div className={styles.badges}>
            <span className={styles.badge}>🔐 Cryptographic</span>
            <span className={styles.badge}>✓ Verified</span>
            <span className={styles.badge}>🌐 Zero-Server</span>
          </div>
          <div className={styles.clockWrap}>
            <UKClock />
          </div>
        </div>
      </div>
      <div className={styles.divider} />
    </motion.header>
  );
}
