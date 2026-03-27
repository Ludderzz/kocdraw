import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import styles from './EntriesTable.module.css';

const ROW_HEIGHT = 38;
const OVERSCAN = 15;
const PAGE_SIZE = 50;

export default function EntriesTable({ entries, competitionTitle, winners = [] }) {
  const [search, setSearch] = useState('');
  const [collapsed, setCollapsed] = useState(false);
  const [sortDir, setSortDir] = useState('asc'); // 'asc' | 'desc' | 'none'
  const [sortCol, setSortCol] = useState('ticket');
  const containerRef = useRef(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [containerHeight, setContainerHeight] = useState(480);

  const winnerTickets = new Set(winners.map(w => w.ticket));

  // Filter
  const filtered = entries.filter(e => {
    if (!search) return true;
    const q = search.toLowerCase();
    return e.ticket.toLowerCase().includes(q) || e.name.toLowerCase().includes(q);
  });

  // Sort
  const sorted = [...filtered].sort((a, b) => {
    if (sortDir === 'none') return 0;
    let va = a[sortCol], vb = b[sortCol];
    if (sortCol === 'ticket') { va = Number(va) || va; vb = Number(vb) || vb; }
    if (va < vb) return sortDir === 'asc' ? -1 : 1;
    if (va > vb) return sortDir === 'asc' ? 1 : -1;
    return 0;
  });

  // Virtual scroll
  const totalHeight = sorted.length * ROW_HEIGHT;
  const startIdx = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - OVERSCAN);
  const endIdx   = Math.min(sorted.length, Math.ceil((scrollTop + containerHeight) / ROW_HEIGHT) + OVERSCAN);
  const visibleRows = sorted.slice(startIdx, endIdx);

  const handleScroll = useCallback((e) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;
    const ro = new ResizeObserver(([entry]) => {
      setContainerHeight(entry.contentRect.height);
    });
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  const handleSort = (col) => {
    if (sortCol === col) {
      setSortDir(d => d === 'asc' ? 'desc' : d === 'desc' ? 'none' : 'asc');
    } else {
      setSortCol(col);
      setSortDir('asc');
    }
  };

  const SortIcon = ({ col }) => {
    if (sortCol !== col || sortDir === 'none') return <span className={styles.sortIcon}>⇅</span>;
    return <span className={styles.sortIconActive}>{sortDir === 'asc' ? '↑' : '↓'}</span>;
  };

  if (!entries.length) return null;

  return (
    <motion.section
      className={styles.section}
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.1 }}
    >
      {/* Section header */}
      <div className={styles.sectionHeader} onClick={() => setCollapsed(c => !c)}>
        <div className={styles.sectionLeft}>
          <span className={styles.sectionIcon}>◈</span>
          <div>
            <h3 className={styles.sectionTitle}>Entry Register</h3>
            {competitionTitle && <p className={styles.sectionComp}>{competitionTitle}</p>}
          </div>
        </div>
        <div className={styles.sectionRight}>
          <span className={styles.totalBadge}>
            {entries.length.toLocaleString()} entries
          </span>
          {winners.length > 0 && (
            <span className={styles.winnerBadge}>
              ♛ {winners.length} winner{winners.length > 1 ? 's' : ''}
            </span>
          )}
          <motion.span
            className={styles.chevron}
            animate={{ rotate: collapsed ? 0 : 180 }}
            transition={{ duration: 0.25 }}
          >
            ▲
          </motion.span>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {!collapsed && (
          <motion.div
            key="body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: 'easeInOut' }}
            style={{ overflow: 'hidden' }}
          >
            {/* Search + stats bar */}
            <div className={styles.toolbar}>
              <div className={styles.searchWrap}>
                <span className={styles.searchIcon}>⌕</span>
                <input
                  className={styles.searchInput}
                  type="text"
                  placeholder="Search ticket or name…"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
                {search && (
                  <button className={styles.clearSearch} onClick={() => setSearch('')}>✕</button>
                )}
              </div>
              <div className={styles.statsRow}>
                {search ? (
                  <span className={styles.stat}>
                    <span className={styles.statNum}>{sorted.length.toLocaleString()}</span> results
                  </span>
                ) : (
                  <>
                    <span className={styles.stat}>
                      <span className={styles.statNum}>{entries.length.toLocaleString()}</span> total
                    </span>
                    {winners.length > 0 && (
                      <span className={styles.stat} style={{ color: 'var(--gold-light)' }}>
                        <span className={styles.statNum}>{winners.length}</span> winner{winners.length > 1 ? 's' : ''} drawn
                      </span>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Table */}
            <div className={styles.tableWrap}>
              {/* Fixed header */}
              <div className={styles.tableHead}>
                <div className={styles.colNum}>#</div>
                <div
                  className={`${styles.colTicket} ${styles.sortable}`}
                  onClick={() => handleSort('ticket')}
                >
                  Ticket <SortIcon col="ticket" />
                </div>
                <div
                  className={`${styles.colName} ${styles.sortable}`}
                  onClick={() => handleSort('name')}
                >
                  Name <SortIcon col="name" />
                </div>
                <div className={styles.colStatus}>Status</div>
              </div>

              {/* Virtual scroll body */}
              <div
                ref={containerRef}
                className={styles.tableBody}
                onScroll={handleScroll}
              >
                {/* Total height spacer */}
                <div style={{ height: totalHeight, position: 'relative' }}>
                  {visibleRows.map((entry, i) => {
                    const globalIdx = startIdx + i;
                    const isWinner = winnerTickets.has(entry.ticket);
                    return (
                      <div
                        key={entry.ticket + globalIdx}
                        className={`${styles.row} ${isWinner ? styles.winnerRow : ''} ${globalIdx % 2 === 0 ? styles.rowEven : styles.rowOdd}`}
                        style={{
                          position: 'absolute',
                          top: globalIdx * ROW_HEIGHT,
                          left: 0,
                          right: 0,
                          height: ROW_HEIGHT,
                        }}
                      >
                        <div className={styles.colNum}>{(globalIdx + 1).toLocaleString()}</div>
                        <div className={styles.colTicket}>
                          <span className={styles.ticketChip}>#{entry.ticket}</span>
                        </div>
                        <div className={styles.colName}>{entry.name}</div>
                        <div className={styles.colStatus}>
                          {isWinner ? (
                            <span className={styles.winnerTag}>♛ Winner</span>
                          ) : (
                            <span className={entry.isBlank ? styles.unsoldTag : styles.enteredTag}>{entry.isBlank ? "Unsold" : "Entered"}</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {sorted.length === 0 && (
                <div className={styles.noResults}>
                  <span>No entries match "{search}"</span>
                </div>
              )}
            </div>

            <div className={styles.footer}>
              <span>Scroll to browse all {entries.length.toLocaleString()} entries · Virtualised for performance</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
