import {
  Activity,
  Compass,
  Dna,
  FlaskConical,
  GitFork,
  HeartPulse,
  Leaf,
  Microscope,
  Orbit,
  Radio,
  Sparkles,
  Sprout,
  Trees,
  type LucideIcon,
} from 'lucide-react';

export interface SubjectVisualMeta {
  icon: LucideIcon;
  unitLabel: string;
  orderNumber: string;
  accentHex: string;
}

const SUBJECT_VISUALS: Record<string, { icon: LucideIcon; unitLabel: string; orderNumber: string }> = {
  biochemistry: { icon: FlaskConical, unitLabel: 'Unit 01', orderNumber: '01' },
  'cell-biology': { icon: Orbit, unitLabel: 'Unit 02', orderNumber: '02' },
  'molecular-biology': { icon: Dna, unitLabel: 'Unit 03', orderNumber: '03' },
  'cell-communication-and-signalling': { icon: Radio, unitLabel: 'Unit 04', orderNumber: '04' },
  'inheritance-biology': { icon: GitFork, unitLabel: 'Unit 08', orderNumber: '05' },
  'development-biology': { icon: Sparkles, unitLabel: 'Unit 05', orderNumber: '06' },
  'plant-developmental-biology': { icon: Sprout, unitLabel: 'Unit 05', orderNumber: '07' },
  'plant-physiology': { icon: Leaf, unitLabel: 'Unit 06', orderNumber: '08' },
  'animal-physiology': { icon: HeartPulse, unitLabel: 'Unit 07', orderNumber: '09' },
  'diversity-of-life-forms': { icon: Compass, unitLabel: 'Unit 09', orderNumber: '10' },
  ecology: { icon: Trees, unitLabel: 'Unit 10', orderNumber: '11' },
  evolution: { icon: Activity, unitLabel: 'Unit 11', orderNumber: '12' },
  'methods-in-biology': { icon: Microscope, unitLabel: 'Unit 13', orderNumber: '13' },
};

export function getSubjectVisual(slug: string, fallbackIndex = 0): SubjectVisualMeta {
  const entry = SUBJECT_VISUALS[slug];
  return {
    icon: entry?.icon ?? FlaskConical,
    unitLabel: entry?.unitLabel ?? `Unit ${String(fallbackIndex + 1).padStart(2, '0')}`,
    orderNumber: entry?.orderNumber ?? String(fallbackIndex + 1).padStart(2, '0'),
    accentHex: 'var(--primary)',
  };
}

export function formatRelativeTime(isoDate?: string): string {
  if (!isoDate) return 'Just now';
  const dt = new Date(isoDate);
  if (Number.isNaN(dt.getTime())) return 'Recently';
  const diffSec = Math.max(0, Math.floor((Date.now() - dt.getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function getDaysUntil(dateStr?: string): number | null {
  if (!dateStr) return null;
  const target = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const diff = Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  return diff >= 0 ? diff : 0;
}

export function shortPhaseLabel(phase: string): string {
  return phase.replace(/^Phase \d+\s*[·-]\s*/, '');
}
