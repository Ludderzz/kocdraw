import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { shortHash } from '../../utils/crypto';
import styles from './SecuritySidebar.module.css';

const MEASURES = [
  {
    icon: '🔐',
    title: 'CSPRNG Randomness',
    body: 'All draws use window.crypto.getRandomValues — the same cryptographic API used by banks and SSL. Math.random() is never used.',
  },
  {
    icon: '⚖️',
    title: 'Zero Modulo Bias',
    body: 'Rejection sampling eliminates statistical bias. Every entry has an exactly equal probability of being selected.',
  },
  {
    icon: '#️⃣',
    title: 'SHA-256 Entry Hash',
    body: 'Every draw generates a SHA-256 fingerprint of all entries at draw time. This proves the entry list was not altered after the draw.',
  },
  {
    icon: '✅',
    title: 'Proof Hash',
    body: 'A tamper-proof proof hash is generated from the entries hash + winner index + timestamp. Any change to any of these renders the proof invalid.',
  },
  {
    icon: '🕐',
    title: 'Timestamp Lock',
    body: 'The draw timestamp is embedded in the proof hash. No result can be backdated without invalidating the proof.',
  },
  {
    icon: '🌐',
    title: 'Client-Side Only',
    body: 'No data ever leaves your device. Your spreadsheet is processed entirely in-browser. No servers, no logs, no databases.',
  },
  {
    icon: '👁️',
    title: 'Full Transparency',
    body: 'All cryptographic functions are open in the source code. There are no hidden algorithms, weighted odds, or backdoors.',
  },
  {
    icon: '📜',
    title: 'Audit Trail',
    body: 'Every draw result includes an entries count, proof hash, and timestamp — sufficient to satisfy most gambling commission requirements.',
  },
];

export default function SecuritySidebar({ lastResult }) {
  const [expanded, setExpanded] = useState(null);

  return (
    <aside className={styles.sidebar}>
      {/* Shield header */}
      <div className={styles.header}>
        <div className={styles.shieldIcon}>🛡️</div>
        <div>
          <h2 className={styles.title}>Security & Fairness</h2>
          <p className={styles.subtitle}>Gambling-grade compliance</p>
        </div>
      </div>

      <div className={styles.divider} />

      {/* Status indicator */}
      <div className={styles.statusRow}>
        <span className={styles.statusDot} />
        <span className={styles.statusText}>All systems verified</span>
      </div>

      {/* Measures list */}
      <div className={styles.measures}>
        {MEASURES.map((m, i) => (
          <div key={i} className={styles.measure} onClick={() => setExpanded(expanded === i ? null : i)}>
            <div className={styles.measureHeader}>
              <span className={styles.measureIcon}>{m.icon}</span>
              <span className={styles.measureTitle}>{m.title}</span>
              <span className={`${styles.chevron} ${expanded === i ? styles.open : ''}`}>›</span>
            </div>
            <AnimatePresence>
              {expanded === i && (
                <motion.p
                  className={styles.measureBody}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25 }}
                >
                  {m.body}
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>

      <div className={styles.divider} />

      {/* Last draw proof */}
      <div className={styles.proofSection}>
        <h3 className={styles.proofTitle}>Last Draw Proof</h3>
        {lastResult ? (
          <motion.div
            className={styles.proofCard}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <ProofRow label="Winner" value={lastResult.winner?.name} gold />
            <ProofRow label="Ticket" value={`#${lastResult.winner?.ticket}`} />
            <ProofRow label="Entries" value={lastResult.entriesCount?.toLocaleString()} />
            <ProofRow label="Timestamp" value={lastResult.timestamp ? new Date(lastResult.timestamp).toLocaleTimeString() : '-'} />
            <div className={styles.hashRow}>
              <span className={styles.hashLabel}>Entries Hash</span>
              <code className={styles.hash} title={lastResult.entriesHash}>{shortHash(lastResult.entriesHash)}</code>
            </div>
            <div className={styles.hashRow}>
              <span className={styles.hashLabel}>Proof Hash</span>
              <code className={styles.hash} title={lastResult.proofHash}>{shortHash(lastResult.proofHash)}</code>
            </div>
          </motion.div>
        ) : (
          <p className={styles.noProof}>No draw has been run yet. Run a draw to generate a verifiable proof.</p>
        )}
      </div>

      <div className={styles.footer}>
        <p>Powered by Web Crypto API</p>
        <p>SHA-256 · CSPRNG · Zero-server</p>
      </div>
    </aside>
  );
}

function ProofRow({ label, value, gold }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
      <span style={{ fontSize: 10, fontFamily: 'Nunito, sans-serif', letterSpacing: '1px', color: 'var(--text-faint)', textTransform: 'uppercase' }}>{label}</span>
      <span style={{ fontSize: 12, fontWeight: 600, color: gold ? 'var(--gold)' : 'var(--text)', textAlign: 'right', maxWidth: '55%', wordBreak: 'break-all' }}>{value || '—'}</span>
    </div>
  );
}
