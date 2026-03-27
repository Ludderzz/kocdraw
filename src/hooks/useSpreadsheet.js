import { useState, useCallback } from 'react';
import * as XLSX from 'xlsx';

export function useSpreadsheet() {
  const [entries, setEntries] = useState([]);        // all entries including blanks
  const [soldEntries, setSoldEntries] = useState([]); // only entries with a name
  const [blankEntries, setBlankEntries] = useState([]); // ticket only, no name
  const [competitionTitle, setCompetitionTitle] = useState('');
  const [fileName, setFileName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const parseFile = useCallback((file) => {
    if (!file) return;

    const ext = file.name.split('.').pop().toLowerCase();
    if (!['xlsx', 'xls', 'csv'].includes(ext)) {
      setError('Please upload an Excel (.xlsx, .xls) or CSV file.');
      return;
    }

    setLoading(true);
    setError('');
    setFileName(file.name);

    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];

        const titleCell = sheet['A1'];
        const title = titleCell ? String(titleCell.v).trim() : 'Kings Competition';
        setCompetitionTitle(title);

        const raw = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' });

        const allParsed = [];
        const sold = [];
        const blanks = [];

        for (let i = 1; i < raw.length; i++) {
          const row = raw[i];
          const ticket = row[0] !== undefined && row[0] !== '' ? String(row[0]).trim() : null;
          if (!ticket) continue; // no ticket number at all — skip

          const rawName = row[1] !== undefined && row[1] !== '' ? String(row[1]).trim() : null;
          const isBlank = !rawName;
          const name = isBlank ? '[Unsold Ticket]' : rawName;

          const entry = { ticket, name, isBlank, originalIndex: i };
          allParsed.push(entry);
          if (isBlank) blanks.push(entry);
          else sold.push(entry);
        }

        if (allParsed.length === 0) {
          setError('No valid entries found. Ensure ticket numbers are in column A (from A2) and names in column B (from B2).');
          setLoading(false);
          return;
        }

        if (allParsed.length > 1_000_000) {
          setError(`File contains ${allParsed.length.toLocaleString()} entries. Maximum is 1,000,000.`);
          setLoading(false);
          return;
        }

        setEntries(allParsed);
        setSoldEntries(sold);
        setBlankEntries(blanks);
        setLoading(false);
      } catch (err) {
        setError('Failed to parse file: ' + err.message);
        setLoading(false);
      }
    };

    reader.onerror = () => {
      setError('Failed to read file.');
      setLoading(false);
    };

    reader.readAsArrayBuffer(file);
  }, []);

  const reset = useCallback(() => {
    setEntries([]);
    setSoldEntries([]);
    setBlankEntries([]);
    setCompetitionTitle('');
    setFileName('');
    setError('');
    setLoading(false);
  }, []);

  return {
    entries,        // all (sold + unsold)
    soldEntries,    // named only
    blankEntries,   // unsold/unnamed
    competitionTitle,
    fileName,
    loading,
    error,
    parseFile,
    reset,
  };
}
