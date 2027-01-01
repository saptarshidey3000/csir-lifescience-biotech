import { useState } from 'react';
import { Download, RotateCcw } from 'lucide-react';

interface VideoScratchpadViewProps {
  videoId: string;
  videoTitle: string;
  playlistTitle: string;
  value: string;
  onChange: (next: string) => void;
}

export function VideoScratchpadView({
  videoId,
  videoTitle,
  playlistTitle,
  value,
  onChange,
}: VideoScratchpadViewProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const words = value.trim() ? value.trim().split(/\s+/).length : 0;

  const handleDownload = () => {
    const content = `# ${playlistTitle}\n## ${videoTitle} (${videoId})\n\n${value}`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${videoId}-notes.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleClear = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      window.setTimeout(() => setConfirmClear(false), 4000);
      return;
    }
    onChange('');
    setConfirmClear(false);
  };

  return (
    <div className="surface-card">
      <div className="surface-card-header" style={{ flexWrap: 'wrap' }}>
        <div>
          <div className="card-kicker">Personal Scratchpad · Auto-Saved Per Video</div>
          <h3 className="section-title" style={{ marginTop: 4, fontSize: 18 }}>
            Your Notes for This Lecture
          </h3>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className="pill mono">{words} words</span>
          <button
            type="button"
            className="btn btn-sm"
            disabled={!value.trim()}
            onClick={handleDownload}
          >
            <Download size={13} />
            Export .txt
          </button>
          <button
            type="button"
            className="btn btn-sm btn-danger"
            disabled={!value.trim()}
            onClick={handleClear}
          >
            <RotateCcw size={13} />
            {confirmClear ? 'Confirm Clear?' : 'Clear'}
          </button>
        </div>
      </div>

      <textarea
        className="textarea"
        style={{ minHeight: 280, fontSize: 14.5, lineHeight: 1.65 }}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Jot down timestamp notes, doubts, mnemonics, or exam reminders specific to this video…"
        aria-label="Personal video scratchpad"
      />
    </div>
  );
}
