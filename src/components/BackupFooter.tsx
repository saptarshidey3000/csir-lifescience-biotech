import { useState } from 'react';
import { Copy, Download, RotateCcw, Upload } from 'lucide-react';
import type { Manifest } from '../types';

interface BackupFooterProps {
  manifest: Manifest;
  studioReadyCount: number;
  examDate: string;
  onChangeExamDate: (d: string) => void;
  onExportCode: () => string;
  onImportCode: (code: string) => boolean;
  onReset: () => void;
}

export function BackupFooter({
  manifest,
  studioReadyCount,
  examDate,
  onChangeExamDate,
  onExportCode,
  onImportCode,
  onReset,
}: BackupFooterProps) {
  const [code, setCode] = useState('');
  const [status, setStatus] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const handleBackup = async () => {
    const encoded = onExportCode();
    setCode(encoded);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(encoded);
        setStatus('Backup code generated and copied to clipboard.');
        return;
      }
    } catch {
      // Fallback safely when clipboard API is blocked
    }
    setStatus('Backup code generated below — select & copy to save.');
  };

  const handleDownloadJson = () => {
    const encoded = onExportCode();
    setCode(encoded);
    const blob = new Blob([encoded], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `csir-lsbt-progress-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    setStatus('Downloaded backup file.');
  };

  const handleRestore = () => {
    const ok = onImportCode(code);
    setStatus(
      ok
        ? 'Progress restored successfully!'
        : 'Could not read that backup code. Paste the full code and try again.',
    );
  };

  const handleResetClick = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      setStatus('Click "Confirm reset?" again to clear all saved progress.');
      window.setTimeout(() => setConfirmReset(false), 5000);
      return;
    }
    onReset();
    setConfirmReset(false);
    setCode('');
    setStatus('All progress cleared.');
  };

  return (
    <footer className="site-footer">
      <div className="wrap">
        <h3>Sync Progress Across Laptop &amp; Phone</h3>
        <p style={{ margin: '0 0 10px' }}>
          All checkboxes, bookmarks, and personal chapter notes stay privately in this browser. Copy your backup
          code below anytime you switch devices.
        </p>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
          <label htmlFor="exam-date-input" style={{ fontFamily: 'var(--mono)', fontSize: 11.5 }}>
            Target exam date:
          </label>
          <input
            id="exam-date-input"
            type="date"
            value={examDate}
            onChange={(e) => onChangeExamDate(e.target.value)}
            style={{
              height: 32,
              borderRadius: 7,
              border: '1px solid var(--border)',
              background: 'var(--surface)',
              padding: '0 9px',
              fontFamily: 'var(--mono)',
              fontSize: 12,
            }}
          />
        </div>

        <div className="io-buttons">
          <button type="button" className="btn" onClick={handleBackup}>
            <Copy size={13} />
            Copy backup code
          </button>
          <button type="button" className="btn" onClick={handleDownloadJson}>
            <Download size={13} />
            Download backup
          </button>
          <button type="button" className="btn" onClick={handleRestore}>
            <Upload size={13} />
            Restore from code
          </button>
          <button type="button" className="btn btn-danger" onClick={handleResetClick}>
            <RotateCcw size={13} />
            {confirmReset ? 'Confirm reset?' : 'Reset all progress'}
          </button>
        </div>

        <textarea
          className="backup-box"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Your backup code appears here — or paste a saved code to restore."
          aria-label="Backup code"
        />
        <p className="io-status">{status}</p>

        <p className="foot-summary">
          {manifest.totalSubjects} exact subjects · {manifest.totalLectures} Drive PDFs ({manifest.totalSizeMB} MB
          total) · {studioReadyCount} full NotebookLM-style Chapter Studios ·{' '}
          <a href={manifest.driveFolderUrl} target="_blank" rel="noopener noreferrer">
            Open source Google Drive folder
          </a>
        </p>
      </div>
    </footer>
  );
}
