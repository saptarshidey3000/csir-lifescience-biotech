import { useState } from 'react';
import { CheckCircle2, FileText, Trash2, Upload } from 'lucide-react';
import type { TranscriptSegment, UploadedTranscriptRecord } from '../../types';

interface TranscriptUnavailableCardProps {
  videoId: string;
  playlistId: string;
  subjectSlug: string;
  videoTitle: string;
  uploadedTranscript?: UploadedTranscriptRecord;
  onSaveTranscript: (record: UploadedTranscriptRecord) => void;
  onRemoveTranscript: (videoId: string) => void;
}

const TIME_LINE_RE = /^(?:\[)?(\d{1,2}:)?(\d{1,2}):(\d{2})(?:[.,]\d{1,3})?(?:\])?\s*(?:[-–—]\s*)?(.*)$/;

function parseTimeToSeconds(timeStr: string): number {
  const parts = timeStr.replace(/[^\d:]/g, '').split(':').map(Number);
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return 0;
}

function formatSeconds(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function parseTranscriptText(raw: string): TranscriptSegment[] {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  const segments: TranscriptSegment[] = [];
  let pendingTime: { time: string; seconds: number } | null = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line === 'WEBVTT' || /^\d+$/.test(line)) continue;

    // Handle SRT/VTT range lines: 00:01:02,000 --> 00:01:05,000
    if (line.includes('-->')) {
      const start = line.split('-->')[0].trim();
      const seconds = parseTimeToSeconds(start);
      pendingTime = { time: formatSeconds(seconds), seconds };
      continue;
    }

    if (pendingTime) {
      segments.push({ time: pendingTime.time, seconds: pendingTime.seconds, text: line });
      pendingTime = null;
      continue;
    }

    const m = line.match(TIME_LINE_RE);
    if (m && m[4]) {
      const rawTime = `${m[1] || ''}${m[2]}:${m[3]}`;
      const seconds = parseTimeToSeconds(rawTime);
      segments.push({ time: formatSeconds(seconds), seconds, text: m[4].trim() });
    } else {
      segments.push({ time: '', seconds: 0, text: line });
    }
  }
  return segments;
}

export function TranscriptUnavailableCard({
  videoId,
  playlistId,
  subjectSlug,
  videoTitle,
  uploadedTranscript,
  onSaveTranscript,
  onRemoveTranscript,
}: TranscriptUnavailableCardProps) {
  const [pasteText, setPasteText] = useState(uploadedTranscript?.rawText || '');
  const [statusMsg, setStatusMsg] = useState('');
  const [showForm, setShowForm] = useState(false);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      if (!content.trim()) {
        setStatusMsg('Uploaded file was empty.');
        return;
      }
      const segments = parseTranscriptText(content);
      setPasteText(content);
      onSaveTranscript({
        videoId,
        rawText: content,
        segments,
        uploadedAt: new Date().toISOString(),
        filename: file.name,
      });
      setStatusMsg(`Saved transcript from "${file.name}" (${segments.length} lines).`);
    };
    reader.readAsText(file);
  };

  const handleSavePaste = () => {
    if (!pasteText.trim()) {
      setStatusMsg('Paste an authorized transcript before saving.');
      return;
    }
    const segments = parseTranscriptText(pasteText);
    onSaveTranscript({
      videoId,
      rawText: pasteText.trim(),
      segments,
      uploadedAt: new Date().toISOString(),
    });
    setStatusMsg(`Authorized transcript saved locally (${segments.length} segments).`);
  };

  return (
    <div className="surface-card vstudio-empty-card">
      <div className="resource-icon-wrap" style={{ width: 50, height: 50, borderRadius: 13 }}>
        <FileText size={22} />
      </div>

      <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 21, margin: '14px 0 6px', color: 'var(--text-primary)' }}>
        Transcript unavailable. Learning materials have not been generated yet.
      </h3>
      <p style={{ maxWidth: 560, margin: '0 auto 16px', fontSize: 13.5, color: 'var(--text-secondary)' }}>
        To keep every summary, note, concept card, mind map, and practice question faithful to the actual
        lecture, we never generate materials from a video title alone.
      </p>

      {uploadedTranscript && (
        <div className="vstudio-uploaded-banner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <CheckCircle2 size={15} style={{ color: 'var(--success)' }} />
            <span style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-primary)' }}>
              Authorized transcript saved locally ({uploadedTranscript.segments.length} lines)
            </span>
            {uploadedTranscript.filename && (
              <span className="pill">{uploadedTranscript.filename}</span>
            )}
          </div>
          <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 8 }}>
            Ready for generation: run{' '}
            <code>
              python scripts/generate_video_studio.py --video-id {videoId} --playlist-id {playlistId} --subject {subjectSlug} --transcript path/to/transcript.txt
            </code>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <button type="button" className="btn btn-sm" onClick={() => setShowForm((v) => !v)}>
              {showForm ? 'Hide Transcript' : 'View / Edit Transcript'}
            </button>
            <button
              type="button"
              className="btn btn-sm btn-danger"
              onClick={() => {
                onRemoveTranscript(videoId);
                setPasteText('');
                setStatusMsg('Removed saved transcript.');
              }}
            >
              <Trash2 size={13} />
              Remove
            </button>
          </div>
        </div>
      )}

      {!uploadedTranscript && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
          <label className="btn btn-primary btn-sm" style={{ cursor: 'pointer' }}>
            <Upload size={14} />
            Upload Transcript (.txt / .srt / .vtt)
            <input
              type="file"
              accept=".txt,.srt,.vtt,.md"
              onChange={handleFileUpload}
              style={{ display: 'none' }}
            />
          </label>
          <button type="button" className="btn btn-sm" onClick={() => setShowForm((v) => !v)}>
            {showForm ? 'Hide Paste Box' : 'Paste Authorized Transcript'}
          </button>
        </div>
      )}

      {showForm && (
        <div className="vstudio-tx-form">
          <div className="card-kicker" style={{ marginBottom: 6 }}>
            Authorized Transcript · {videoTitle}
          </div>
          <textarea
            className="textarea"
            style={{ minHeight: 160, fontSize: 13 }}
            placeholder="Paste timed captions (e.g. 00:00 Welcome to...) or SRT/VTT/plain transcript text here."
            value={pasteText}
            onChange={(e) => setPasteText(e.target.value)}
            aria-label="Authorized video transcript"
          />
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-primary btn-sm" onClick={handleSavePaste}>
              Save Transcript Locally
            </button>
            <label className="btn btn-sm" style={{ cursor: 'pointer' }}>
              <Upload size={13} />
              Replace via File
              <input
                type="file"
                accept=".txt,.srt,.vtt,.md"
                onChange={handleFileUpload}
                style={{ display: 'none' }}
              />
            </label>
            {statusMsg && (
              <span className="mono" style={{ fontSize: 11.5, color: 'var(--success)' }}>
                {statusMsg}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
