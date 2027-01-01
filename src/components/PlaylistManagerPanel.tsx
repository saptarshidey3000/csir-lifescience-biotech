import { useMemo, useState } from 'react';
import { Copy, Download, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { extractYouTubePlaylistId } from '../hooks/usePlaylists';
import type { Manifest, PlaylistScope, VideoPlaylist } from '../types';

interface PlaylistManagerPanelProps {
  manifest: Manifest;
  playlists: VideoPlaylist[];
  defaultSubjectSlug?: string;
  onAddPlaylist: (
    entry: Omit<VideoPlaylist, 'id' | 'youtubePlaylistId' | 'youtubeUrl' | 'isCustom'> & { url: string },
  ) => { ok: boolean; error?: string };
  onToggleActive: (playlistId: string, nextActive: boolean) => void;
  onRemoveCustom: (playlistId: string) => void;
  onExportJson: () => string;
}

export function PlaylistManagerPanel({
  manifest,
  playlists,
  defaultSubjectSlug,
  onAddPlaylist,
  onToggleActive,
  onRemoveCustom,
  onExportJson,
}: PlaylistManagerPanelProps) {
  const initialSlug = defaultSubjectSlug || manifest.subjects[0]?.slug || '';
  const [subjectId, setSubjectId] = useState(initialSlug);
  const [extraSubjects, setExtraSubjects] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [scope, setScope] = useState<PlaylistScope>('subject-wide');
  const [channelName, setChannelName] = useState('');
  const [language, setLanguage] = useState('English');
  const [videoCount, setVideoCount] = useState('');
  const [topicsRaw, setTopicsRaw] = useState('');
  const [description, setDescription] = useState('');
  const [chapterIds, setChapterIds] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);

  const selectedSubject = useMemo(
    () => manifest.subjects.find((s) => s.slug === subjectId) || null,
    [manifest.subjects, subjectId],
  );

  const parsedId = extractYouTubePlaylistId(url);

  const toggleExtraSubject = (slug: string) => {
    setExtraSubjects((prev) =>
      prev.includes(slug) ? prev.filter((x) => x !== slug) : [...prev, slug],
    );
  };

  const toggleChapter = (chapterId: string) => {
    setChapterIds((prev) =>
      prev.includes(chapterId) ? prev.filter((x) => x !== chapterId) : [...prev, chapterId],
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const subjectIds = Array.from(new Set([subjectId, ...extraSubjects].filter(Boolean)));
    const topics = topicsRaw
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    if (scope === 'chapter-specific' && chapterIds.length === 0) {
      setFeedback({
        type: 'err',
        msg: 'Select at least one chapter when Scope is Chapter-Specific.',
      });
      return;
    }

    const res = onAddPlaylist({
      subjectId,
      subjectIds,
      title,
      url,
      thumbnail: '',
      channelName,
      videoCount: videoCount ? Number(videoCount) : undefined,
      language,
      description,
      topics,
      scope,
      chapterIds,
      active: true,
    });

    if (!res.ok) {
      setFeedback({ type: 'err', msg: res.error || 'Could not add playlist.' });
      return;
    }

    setTitle('');
    setUrl('');
    setChannelName('');
    setVideoCount('');
    setTopicsRaw('');
    setDescription('');
    setChapterIds([]);
    setExtraSubjects([]);
    setFeedback({
      type: 'ok',
      msg: `Added playlist (${parsedId}). Export playlists.json to commit permanently.`,
    });
  };

  const handleCopyJson = async () => {
    const json = onExportJson();
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(json);
        setFeedback({ type: 'ok', msg: 'Copied playlists.json to clipboard.' });
        return;
      }
    } catch {
      // ignore
    }
    setFeedback({ type: 'ok', msg: 'Use Download JSON to save playlists.json.' });
  };

  const handleDownloadJson = () => {
    const json = onExportJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = 'playlists.json';
    a.click();
    URL.revokeObjectURL(blobUrl);
    setFeedback({ type: 'ok', msg: 'Downloaded playlists.json.' });
  };

  return (
    <div className="surface-card playlist-manager-card">
      <div className="surface-card-header" style={{ flexWrap: 'wrap' }}>
        <div>
          <div className="card-kicker">Content Management · YouTube Playlists</div>
          <h3 className="section-title" style={{ marginTop: 4 }}>
            Add or Manage Video Playlists
          </h3>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-sm" onClick={handleCopyJson}>
            <Copy size={13} />
            Copy JSON
          </button>
          <button type="button" className="btn btn-sm" onClick={handleDownloadJson}>
            <Download size={13} />
            Export playlists.json
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="playlist-form-grid">
        <div>
          <label className="form-label" htmlFor="pl-subject">
            Primary Subject *
          </label>
          <select
            id="pl-subject"
            className="select"
            value={subjectId}
            onChange={(e) => {
              setSubjectId(e.target.value);
              setChapterIds([]);
            }}
          >
            {manifest.subjects.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="form-label" htmlFor="pl-scope">
            Playlist Scope *
          </label>
          <select
            id="pl-scope"
            className="select"
            value={scope}
            onChange={(e) => setScope(e.target.value as PlaylistScope)}
          >
            <option value="subject-wide">Subject-Wide (Independent of PDF chapters)</option>
            <option value="chapter-specific">Chapter-Specific (Explicit mapping)</option>
          </select>
        </div>

        <div>
          <label className="form-label" htmlFor="pl-title">
            Playlist Title *
          </label>
          <input
            id="pl-title"
            className="input"
            placeholder="e.g., Cell Biology Revision Playlist"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </div>

        <div>
          <label className="form-label" htmlFor="pl-url">
            YouTube Playlist URL *
          </label>
          <input
            id="pl-url"
            className="input"
            placeholder="https://www.youtube.com/playlist?list=..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            required
          />
          {url.trim() && (
            <div
              className="mono"
              style={{
                fontSize: 11,
                marginTop: 4,
                color: parsedId ? 'var(--success)' : 'var(--error)',
              }}
            >
              {parsedId
                ? `Valid playlist ID: ${parsedId}`
                : 'Invalid URL — must be a youtube.com/youtu.be link containing ?list='}
            </div>
          )}
        </div>

        <div>
          <label className="form-label" htmlFor="pl-channel">
            Channel Name
          </label>
          <input
            id="pl-channel"
            className="input"
            placeholder="e.g., PW CSIR NET & GATE"
            value={channelName}
            onChange={(e) => setChannelName(e.target.value)}
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div>
            <label className="form-label" htmlFor="pl-lang">
              Language
            </label>
            <select
              id="pl-lang"
              className="select"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              <option value="English">English</option>
              <option value="Hinglish">Hinglish</option>
              <option value="Hindi">Hindi</option>
            </select>
          </div>
          <div>
            <label className="form-label" htmlFor="pl-count">
              Video Count
            </label>
            <input
              id="pl-count"
              type="number"
              min={1}
              className="input"
              placeholder="Optional"
              value={videoCount}
              onChange={(e) => setVideoCount(e.target.value)}
            />
          </div>
        </div>

        <div style={{ gridColumn: '1 / -1' }}>
          <label className="form-label" htmlFor="pl-topics">
            Topics Covered (comma-separated)
          </label>
          <input
            id="pl-topics"
            className="input"
            placeholder="e.g., One Shot, DNA Replication, Question Practice"
            value={topicsRaw}
            onChange={(e) => setTopicsRaw(e.target.value)}
          />
        </div>

        <div style={{ gridColumn: '1 / -1' }}>
          <label className="form-label" htmlFor="pl-desc">
            Description
          </label>
          <textarea
            id="pl-desc"
            className="textarea"
            style={{ minHeight: 68 }}
            placeholder="Brief factual summary of what this playlist covers."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div style={{ gridColumn: '1 / -1' }}>
          <div className="form-label">Also Show Under Other Subjects (optional)</div>
          <div className="playlist-checkbox-wrap">
            {manifest.subjects
              .filter((s) => s.slug !== subjectId)
              .map((s) => (
                <label key={s.slug} className="playlist-check-pill">
                  <input
                    type="checkbox"
                    checked={extraSubjects.includes(s.slug)}
                    onChange={() => toggleExtraSubject(s.slug)}
                  />
                  <span>{s.name}</span>
                </label>
              ))}
          </div>
        </div>

        {scope === 'chapter-specific' && selectedSubject && (
          <div style={{ gridColumn: '1 / -1' }}>
            <div className="form-label">
              Explicit Chapter Associations ({selectedSubject.name}) *
            </div>
            <div className="playlist-checkbox-wrap">
              {selectedSubject.lectures.map((lec) => (
                <label key={lec.id} className="playlist-check-pill">
                  <input
                    type="checkbox"
                    checked={chapterIds.includes(lec.id)}
                    onChange={() => toggleChapter(lec.id)}
                  />
                  <span>Lec {lec.code}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <button type="submit" className="btn btn-primary btn-sm">
            <Plus size={14} />
            Add Playlist
          </button>
          {feedback && (
            <span
              className="mono"
              style={{
                fontSize: 11.5,
                color: feedback.type === 'ok' ? 'var(--success)' : 'var(--error)',
              }}
            >
              {feedback.msg}
            </span>
          )}
        </div>
      </form>

      {/* Existing Playlists List */}
      <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
        <div className="card-kicker" style={{ marginBottom: 10 }}>
          Configured Playlists ({playlists.length})
        </div>
        <div className="playlist-admin-list">
          {playlists.map((pl) => (
            <div key={pl.id} className="playlist-admin-row">
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: 13.5, color: 'var(--text-primary)' }}>
                  {pl.title}
                  {!pl.active && (
                    <span className="pill pill-warning" style={{ marginLeft: 8 }}>
                      Inactive
                    </span>
                  )}
                </div>
                <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                  {pl.youtubePlaylistId} · {pl.scope} · {pl.language}
                  {pl.videoCount ? ` · ${pl.videoCount} videos` : ''}
                  {pl.isCustom ? ' · Local custom' : ''}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => onToggleActive(pl.id, !pl.active)}
                  title={pl.active ? 'Hide playlist' : 'Activate playlist'}
                >
                  {pl.active ? <EyeOff size={13} /> : <Eye size={13} />}
                  {pl.active ? 'Deactivate' : 'Activate'}
                </button>
                {pl.isCustom && (
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={() => onRemoveCustom(pl.id)}
                    title="Delete custom playlist"
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
