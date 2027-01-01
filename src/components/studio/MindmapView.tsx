import { useEffect, useRef, useState } from 'react';
import { Transformer } from 'markmap-lib';
import { Markmap } from 'markmap-view';
import {
  CheckCircle2,
  Download,
  Maximize2,
  Minimize2,
  Scan,
  UnfoldVertical,
  FoldVertical,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { ChapterContent } from '../../types';

interface MindmapViewProps {
  chapter: ChapterContent;
  isReviewed: boolean;
  onMarkReviewed: () => void;
}

const transformer = new Transformer();

const INDIGO_PALETTE = ['#8B5CF6', '#A78BFA', '#C4B5FD', '#60A5FA', '#A78BFA'];

function setFoldRecursive(node: { payload?: { fold?: number }; children?: unknown[] }, fold: number) {
  if (!node.payload) node.payload = {};
  node.payload.fold = fold;
  if (Array.isArray(node.children)) {
    for (const child of node.children) {
      setFoldRecursive(child as { payload?: { fold?: number }; children?: unknown[] }, fold);
    }
  }
}

export function MindmapView({ chapter, isReviewed, onMarkReviewed }: MindmapViewProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const mmRef = useRef<Markmap | null>(null);
  const rootRef = useRef<{ payload?: { fold?: number }; children?: unknown[] } | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const parent = svg.parentElement;

    const syncSvgSize = () => {
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        svg.setAttribute('width', String(Math.round(rect.width)));
        svg.setAttribute('height', String(Math.round(rect.height)));
      }
    };

    syncSvgSize();

    const { root } = transformer.transform(chapter.mindmapMarkdown);
    rootRef.current = root as unknown as { payload?: { fold?: number }; children?: unknown[] };
    svg.innerHTML = '';

    const mm = Markmap.create(
      svg,
      {
        autoFit: true,
        duration: 280,
        spacingHorizontal: 100,
        spacingVertical: 10,
        paddingX: 18,
        color: (node: { state: { depth: number } }) => INDIGO_PALETTE[node.state.depth % INDIGO_PALETTE.length],
      },
      root,
    );
    mmRef.current = mm;

    const safeFit = () => {
      try {
        syncSvgSize();
        if (svg.clientWidth > 0 && svg.clientHeight > 0) {
          mm.fit();
        }
      } catch {
        // Ignore transient SVG measurement error while unmounting
      }
    };

    const fitTimer = window.setTimeout(safeFit, 120);
    const ro = parent && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(safeFit) : null;
    if (ro && parent) ro.observe(parent);

    return () => {
      window.clearTimeout(fitTimer);
      ro?.disconnect();
      mm.destroy();
      mmRef.current = null;
    };
  }, [chapter.mindmapMarkdown]);

  useEffect(() => {
    if (!isFullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    const t = window.setTimeout(() => mmRef.current?.fit(), 120);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(t);
    };
  }, [isFullscreen]);

  const handleToggleAll = (collapse: boolean) => {
    const root = rootRef.current;
    const mm = mmRef.current;
    if (!root || !mm) return;
    if (Array.isArray(root.children)) {
      for (const child of root.children) {
        setFoldRecursive(child as { payload?: { fold?: number }; children?: unknown[] }, collapse ? 1 : 0);
      }
    }
    mm.setData(root as never).then(() => mm.fit());
  };

  const handleExportSvg = () => {
    const svg = svgRef.current;
    if (!svg) return;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.style.background = '#171329';
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(clone);
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${chapter.id}-mindmap.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mindmap-shell">
      <div className="mindmap-toolbar no-print">
        <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
          Click branch circles to expand/collapse · Drag to pan · Scroll to zoom.
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-sm btn-icon-sm"
            title="Zoom in"
            aria-label="Zoom in"
            onClick={() => mmRef.current?.rescale(1.25)}
          >
            <ZoomIn size={14} />
          </button>
          <button
            type="button"
            className="btn btn-sm btn-icon-sm"
            title="Zoom out"
            aria-label="Zoom out"
            onClick={() => mmRef.current?.rescale(0.8)}
          >
            <ZoomOut size={14} />
          </button>
          <button type="button" className="btn btn-sm" onClick={() => handleToggleAll(false)}>
            <UnfoldVertical size={13} />
            Expand
          </button>
          <button type="button" className="btn btn-sm" onClick={() => handleToggleAll(true)}>
            <FoldVertical size={13} />
            Collapse
          </button>
          <button type="button" className="btn btn-sm" onClick={() => mmRef.current?.fit()}>
            <Scan size={13} />
            Fit
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setIsFullscreen((v) => !v)}
          >
            {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            Fullscreen
          </button>
          <button type="button" className="btn btn-sm" onClick={handleExportSvg}>
            <Download size={13} />
            Export SVG
          </button>
          <button
            type="button"
            className={`btn btn-sm${isReviewed ? ' btn-success' : ' btn-primary'}`}
            onClick={onMarkReviewed}
          >
            <CheckCircle2 size={14} />
            {isReviewed ? 'Reviewed' : 'Mark Reviewed'}
          </button>
        </div>
      </div>

      <div className={`mindmap-canvas-wrap${isFullscreen ? ' is-fullscreen' : ''}`}>
        {isFullscreen && (
          <button
            type="button"
            className="btn btn-sm btn-primary mindmap-fs-close"
            onClick={() => setIsFullscreen(false)}
          >
            <X size={14} />
            Exit Fullscreen
          </button>
        )}
        <svg ref={svgRef} className="mindmap-svg" />
      </div>
    </div>
  );
}
