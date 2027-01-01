import { useState } from 'react';
import { Download, ExternalLink, FileText, Maximize2, X } from 'lucide-react';
import type { LectureRecord } from '../../types';

interface PdfViewerViewProps {
  lecture: LectureRecord;
  subjectName: string;
}

export function PdfViewerView({ lecture, subjectName }: PdfViewerViewProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const previewUrl = `https://drive.google.com/file/d/${lecture.driveId}/preview`;

  return (
    <div>
      <div
        className="surface-card"
        style={{
          marginBottom: 16,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
          <div
            className="resource-icon-wrap"
            style={{
              background: 'var(--gold-soft)',
              borderColor: 'var(--gold-border)',
              color: 'var(--gold)',
              flexShrink: 0,
            }}
          >
            <FileText size={21} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div className="card-kicker">{subjectName} · Original Class Notes PDF</div>
            <div
              style={{
                fontWeight: 600,
                fontSize: 15,
                color: 'var(--text-primary)',
                wordBreak: 'break-word',
              }}
            >
              {lecture.originalFilename}
            </div>
            <div className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
              {lecture.sizeMB.toFixed(2)} MB · Drive ID: {lecture.driveId}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-sm" onClick={() => setIsFullscreen(true)}>
            <Maximize2 size={13} />
            Fullscreen
          </button>
          <a
            href={lecture.driveDownloadUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-sm"
          >
            <Download size={13} />
            Download
          </a>
          <a
            href={lecture.driveViewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-sm btn-gold"
          >
            Open Original
            <ExternalLink size={12} />
          </a>
        </div>
      </div>

      <div className={`pdf-viewer-frame${isFullscreen ? ' is-fullscreen' : ''}`}>
        {isFullscreen && (
          <button
            type="button"
            className="btn btn-sm btn-gold mindmap-fs-close"
            onClick={() => setIsFullscreen(false)}
          >
            <X size={14} />
            Exit Fullscreen
          </button>
        )}
        <iframe
          src={previewUrl}
          title={lecture.originalFilename}
          allow="autoplay"
        />
      </div>

      <p className="mono" style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 10 }}>
        If the embedded Google Drive preview is blocked by your browser or account permissions, use{' '}
        <a href={lecture.driveViewUrl} target="_blank" rel="noopener noreferrer">
          Open Original on Google Drive
        </a>{' '}
        or download the PDF directly.
      </p>
    </div>
  );
}
