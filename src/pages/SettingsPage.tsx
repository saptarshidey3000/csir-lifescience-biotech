import { useState } from 'react';
import { Copy, Download, ExternalLink, RotateCcw, Upload } from 'lucide-react';
import { PlaylistManagerPanel } from '../components/PlaylistManagerPanel';
import type { Manifest, VideoPlaylist } from '../types';

interface SettingsPageProps {
  manifest: Manifest;
  studioReadyCount: number;
  playlists: VideoPlaylist[];
  onAddPlaylist: (
    entry: Omit<VideoPlaylist, 'id' | 'youtubePlaylistId' | 'youtubeUrl' | 'isCustom'> & { url: string },
  ) => { ok: boolean; error?: string };
  onTogglePlaylistActive: (playlistId: string, nextActive: boolean) => void;
  onRemoveCustomPlaylist: (playlistId: string) => void;
  onExportPlaylistsJson: () => string;
  examDate: string;
  dailyTarget: number;
  onChangeExamDate: (d: string) => void;
  onChangeDailyTarget: (n: number) => void;
  onExportCode: () => string;
  onImportCode: (code: string) => boolean;
  onReset: () => void;
}

export function SettingsPage({
  manifest,
  studioReadyCount,
  playlists,
  onAddPlaylist,
  onTogglePlaylistActive,
  onRemoveCustomPlaylist,
  onExportPlaylistsJson,
  examDate,
  dailyTarget,
  onChangeExamDate,
  onChangeDailyTarget,
  onExportCode,
  onImportCode,
  onReset,
}: SettingsPageProps) {
  const [code, setCode] = useState('');
  const [status, setStatus] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const handleCopyBackup = async () => {
    const encoded = onExportCode();
    setCode(encoded);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(encoded);
        setStatus('Backup code generated and copied to clipboard.');
        return;
      }
    } catch {
      // safe fallback
    }
    setStatus('Backup code generated below — select and copy to save.');
  };

  const handleDownloadBackup = () => {
    const encoded = onExportCode();
    setCode(encoded);
    const blob = new Blob([encoded], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `csir-net-preparation-progress-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    setStatus('Backup file downloaded.');
  };

  const handleRestore = () => {
    const ok = onImportCode(code);
    setStatus(
      ok
        ? 'Progress restored successfully!'
        : 'Could not read that backup code. Paste the complete code and try again.',
    );
  };

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      setStatus('Click "Confirm Reset?" again to clear all saved progress, revision items, and scratchpads.');
      window.setTimeout(() => setConfirmReset(false), 5000);
      return;
    }
    onReset();
    setConfirmReset(false);
    setCode('');
    setStatus('All saved browser progress cleared.');
  };

  return (
    <div>
      <div className="section-head">
        <div>
          <p className="section-eyebrow">Preferences &amp; Data</p>
          <h1 className="page-title">Settings</h1>
          <p className="section-sub">
            Manage your exam target, daily pacing, and cross-device progress backup &amp; restore.
          </p>
        </div>
      </div>

      {/* Exam & Pacing Preferences */}
      <section className="surface-card" style={{ marginBottom: 20 }}>
        <div className="card-kicker" style={{ marginBottom: 14 }}>
          Study Preferences
        </div>
        <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <div>
            <label
              htmlFor="settings-exam-date"
              className="mono"
              style={{ display: 'block', fontSize: 11.5, color: 'var(--text-secondary)', marginBottom: 6 }}
            >
              Target Exam Date
            </label>
            <input
              id="settings-exam-date"
              type="date"
              className="input"
              style={{ width: 200 }}
              value={examDate}
              onChange={(e) => onChangeExamDate(e.target.value)}
            />
          </div>
          <div>
            <label
              htmlFor="settings-daily-target"
              className="mono"
              style={{ display: 'block', fontSize: 11.5, color: 'var(--text-secondary)', marginBottom: 6 }}
            >
              Daily Chapter Target
            </label>
            <select
              id="settings-daily-target"
              className="select"
              style={{ width: 200 }}
              value={dailyTarget}
              onChange={(e) => onChangeDailyTarget(Number(e.target.value))}
            >
              {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? 'chapter' : 'chapters'} / day
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Backup & Restore */}
      <section className="surface-card" style={{ marginBottom: 20 }}>
        <div className="card-kicker" style={{ marginBottom: 6 }}>
          Backup &amp; Restore Progress
        </div>
        <p style={{ margin: '0 0 16px', fontSize: 13.5, color: 'var(--text-secondary)' }}>
          All checkboxes, revision items, recent history, and personal chapter scratchpads are stored privately in
          your browser under <span className="mono">csir_lsbt_progress_v1</span>. Export a backup code to
          sync across laptop and phone.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
          <button type="button" className="btn btn-primary" onClick={handleCopyBackup}>
            <Copy size={14} />
            Copy Backup Code
          </button>
          <button type="button" className="btn" onClick={handleDownloadBackup}>
            <Download size={14} />
            Download Backup
          </button>
          <button type="button" className="btn" onClick={handleRestore}>
            <Upload size={14} />
            Restore From Code
          </button>
          <button type="button" className="btn btn-danger" onClick={handleReset}>
            <RotateCcw size={14} />
            {confirmReset ? 'Confirm Reset?' : 'Reset All Progress'}
          </button>
        </div>

        <textarea
          className="textarea mono"
          style={{ minHeight: 110, fontSize: 12 }}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Your encoded backup string appears here — or paste a previously saved backup code to restore."
          aria-label="Backup code"
        />
        {status && (
          <p className="mono" style={{ fontSize: 12, color: 'var(--secondary)', margin: '10px 0 0' }}>
            {status}
          </p>
        )}
      </section>

      {/* YouTube Playlist Content Management */}
      <section style={{ marginBottom: 20 }}>
        <PlaylistManagerPanel
          manifest={manifest}
          playlists={playlists}
          onAddPlaylist={onAddPlaylist}
          onToggleActive={onTogglePlaylistActive}
          onRemoveCustom={onRemoveCustomPlaylist}
          onExportJson={onExportPlaylistsJson}
        />
      </section>

      {/* Dataset Integrity Summary */}
      <section className="surface-card">
        <div className="card-kicker" style={{ marginBottom: 10 }}>
          Academic Library Source
        </div>
        <p style={{ margin: '0 0 14px', fontSize: 13.5, color: 'var(--text-secondary)' }}>
          Mapped to <strong style={{ color: 'var(--text-primary)' }}>{manifest.totalSubjects}</strong> exact
          subjects, <strong style={{ color: 'var(--text-primary)' }}>{manifest.totalLectures}</strong> original
          Google Drive PDFs ({manifest.totalSizeMB} MB total), and{' '}
          <strong style={{ color: 'var(--secondary)' }}>{studioReadyCount}</strong> generated Chapter Studios.
        </p>
        <a
          href={manifest.driveFolderUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-sm"
        >
          Open Source Google Drive Folder
          <ExternalLink size={12} />
        </a>
      </section>
    </div>
  );
}
