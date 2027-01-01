import { useEffect, useRef } from 'react';
import { Transformer } from 'markmap-lib';
import { Markmap } from 'markmap-view';
import { CheckCircle2, Download, Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import type { ChapterContent } from '../../types';

interface MindmapViewProps {
  chapter: ChapterContent;
  theme: 'light' | 'dark';
  isReviewed: boolean;
  onMarkReviewed: () => void;
}

const transformer = new Transformer();

export function MindmapView({ chapter, theme, isReviewed, onMarkReviewed }: MindmapViewProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const mmRef = useRef<Markmap | null>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const palette =
      theme === 'dark'
        ? ['#68c195', '#4fd1c5', '#e6a95c', '#f08a99', '#94b8ff']
        : ['#2d6a4f', '#0f766e', '#b86a1f', '#b44353', '#3b5bdb'];

    const { root } = transformer.transform(chapter.mindmapMarkdown);
    svg.innerHTML = '';

    const mm = Markmap.create(
      svg,
      {
        autoFit: true,
        duration: 280,
        spacingHorizontal: 92,
        spacingVertical: 8,
        paddingX: 16,
        color: (node: { state: { depth: number } }) => palette[node.state.depth % palette.length],
      },
      root,
    );
    mmRef.current = mm;

    const fitTimer = window.setTimeout(() => {
      mm.fit();
    }, 80);

    return () => {
      window.clearTimeout(fitTimer);
      mm.destroy();
      mmRef.current = null;
    };
  }, [chapter.mindmapMarkdown, theme]);

  const handleExportSvg = () => {
    const svg = svgRef.current;
    if (!svg) return;
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.style.background = theme === 'dark' ? '#101613' : '#f6f7f3';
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
    <div>
      <div className="mindmap-toolbar">
        <div style={{ fontSize: 13, color: 'var(--muted)' }}>
          Click circles to expand/collapse branches · Scroll or drag to zoom &amp; pan.
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-icon"
            title="Zoom in"
            aria-label="Zoom in"
            onClick={() => mmRef.current?.rescale(1.25)}
          >
            <ZoomIn size={14} />
          </button>
          <button
            type="button"
            className="btn btn-icon"
            title="Zoom out"
            aria-label="Zoom out"
            onClick={() => mmRef.current?.rescale(0.8)}
          >
            <ZoomOut size={14} />
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => mmRef.current?.fit()}
          >
            <Maximize2 size={13} />
            Fit
          </button>
          <button type="button" className="btn" onClick={handleExportSvg}>
            <Download size={13} />
            Export SVG
          </button>
          <button
            type="button"
            className={`btn${isReviewed ? '' : ' btn-primary'}`}
            onClick={onMarkReviewed}
          >
            <CheckCircle2 size={14} />
            {isReviewed ? 'Mindmap done' : 'Mark reviewed'}
          </button>
        </div>
      </div>

      <div className="mindmap-canvas-wrap">
        <svg ref={svgRef} className="mindmap-svg" />
      </div>
    </div>
  );
}
