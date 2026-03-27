import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useSpreadsheet } from './hooks/useSpreadsheet';
import ParticleCanvas from './components/shared/ParticleCanvas';
import Header from './components/shared/Header';
import TabNav from './components/shared/TabNav';
import SecuritySidebar from './components/sidebar/SecuritySidebar';
import DrawMode from './components/draw/DrawMode';
import WheelMode from './components/wheel/WheelMode';
import RaceMode from './components/race/RaceMode';
import EntriesTable from './components/shared/EntriesTable';
import './index.css';
import styles from './App.module.css';

export default function App() {
  const [activeTab, setActiveTab] = useState('draw');
  const [lastResult, setLastResult] = useState(null);
  const [allWinners, setAllWinners] = useState([]);

  const drawSheet  = useSpreadsheet();
  const wheelSheet = useSpreadsheet();
  const raceSheet  = useSpreadsheet();

  const handleResult = (result) => {
    setLastResult(result);
    if (result?.winners?.length) {
      setAllWinners(prev => {
        const existingTickets = new Set(prev.map(w => w.ticket));
        const newOnes = result.winners.filter(w => !existingTickets.has(w.ticket));
        return [...prev, ...newOnes];
      });
    }
  };

  // Active sheet for the entries table
  const activeSheet =
    activeTab === 'draw'  ? drawSheet  :
    activeTab === 'wheel' ? wheelSheet :
    raceSheet;

  const currentTitle = activeSheet.competitionTitle || '';

  return (
    <div className={styles.root}>
      <ParticleCanvas />

      <div className={styles.layout}>
        <SecuritySidebar lastResult={lastResult} />

        <div className={styles.main}>
          <Header competitionTitle={currentTitle} />

          <div className={styles.content}>
            <TabNav active={activeTab} onChange={(tab) => {
              setActiveTab(tab);
              setAllWinners([]); // reset winner highlights when switching mode
            }} />

            <AnimatePresence mode="wait">
              {activeTab === 'draw' && (
                <motion.div key="draw"
                  initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}>
                  <DrawMode spreadsheet={drawSheet} onResult={handleResult} />
                </motion.div>
              )}
              {activeTab === 'wheel' && (
                <motion.div key="wheel"
                  initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}>
                  <WheelMode spreadsheet={wheelSheet} onResult={handleResult} />
                </motion.div>
              )}
              {activeTab === 'race' && (
                <motion.div key="race"
                  initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.3 }}>
                  <RaceMode spreadsheet={raceSheet} onResult={handleResult} />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Entries table — only shows once a spreadsheet is loaded */}
            <AnimatePresence>
              {activeSheet.entries.length > 0 && (
                <EntriesTable
                  entries={activeSheet.entries}
                  competitionTitle={activeSheet.competitionTitle}
                  winners={allWinners}
                />
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
