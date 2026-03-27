import { motion } from 'framer-motion';
import styles from './TabNav.module.css';

const TABS = [
  { id: 'draw',  label: 'Classic Draw', icon: '♛', desc: 'Instant reveal' },
  { id: 'wheel', label: 'Spin Wheel',   icon: '◎', desc: 'Dramatic spin' },
  { id: 'race',  label: 'Horse Race',   icon: '🏇', desc: 'Live race' },
];

export default function TabNav({ active, onChange }) {
  return (
    <nav className={styles.nav}>
      {TABS.map((tab) => (
        <button
          key={tab.id}
          className={`${styles.tab} ${active === tab.id ? styles.active : ''}`}
          onClick={() => onChange(tab.id)}
        >
          <span className={styles.icon}>{tab.icon}</span>
          <span className={styles.label}>{tab.label}</span>
          <span className={styles.desc}>{tab.desc}</span>
          {active === tab.id && (
            <motion.div
              className={styles.indicator}
              layoutId="tab-indicator"
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            />
          )}
        </button>
      ))}
    </nav>
  );
}
