import {
  BarChart3,
  BookOpen,
  Dna,
  PlaySquare,
  RefreshCw,
  Settings,
  User,
  X,
} from 'lucide-react';
import type { Route } from '../types';
import { getDaysUntil } from '../utils/subjects';

interface SidebarProps {
  route: Route;
  onNavigate: (route: Route) => void;
  totalSubjects: number;
  totalVideos: number;
  revisionCount: number;
  examDate: string;
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({
  route,
  onNavigate,
  totalSubjects,
  totalVideos,
  revisionCount,
  examDate,
  isOpen,
  onClose,
}: SidebarProps) {
  const daysLeft = getDaysUntil(examDate);

  const isActive = (target: string) => {
    if (target === 'subjects') {
      return route.page === 'subjects' || route.page === 'subject' || route.page === 'chapter';
    }
    if (target === 'videos') {
      return route.page === 'videos' || route.page === 'video-subject' || route.page === 'video-watch';
    }
    return route.page === target;
  };

  const go = (next: Route) => {
    onNavigate(next);
    onClose();
  };

  return (
    <>
      {isOpen && <div className="drawer-backdrop" onClick={onClose} aria-hidden="true" />}
      <aside className={`sidebar${isOpen ? ' is-open' : ''}`} aria-label="Main navigation">
        <div className="sidebar-brand">
          <button type="button" className="brand-mark-btn" onClick={() => go({ page: 'subjects' })}>
            <div className="brand-emblem">
              <Dna size={20} strokeWidth={1.8} />
            </div>
            <div>
              <div className="brand-title" style={{ fontSize: 15.5, letterSpacing: '0.015em', lineHeight: 1.18 }}>
                CSIR NET Preparation
              </div>
              <div className="brand-subtitle">Life Sciences &amp; Biotechnology</div>
            </div>
          </button>
          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <X size={16} />
          </button>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-section-label">Library</div>

          <button
            type="button"
            className={`nav-item${isActive('subjects') ? ' active' : ''}`}
            onClick={() => go({ page: 'subjects' })}
          >
            <BookOpen size={17} className="nav-icon" />
            <span>Subjects</span>
            <span className="nav-badge">{totalSubjects}</span>
          </button>

          <button
            type="button"
            className={`nav-item${isActive('videos') ? ' active' : ''}`}
            onClick={() => go({ page: 'videos' })}
          >
            <PlaySquare size={17} className="nav-icon" />
            <span>Videos</span>
            {totalVideos > 0 && <span className="nav-badge">{totalVideos}</span>}
          </button>

          <button
            type="button"
            className={`nav-item${isActive('revision') ? ' active' : ''}`}
            onClick={() => go({ page: 'revision' })}
          >
            <RefreshCw size={17} className="nav-icon" />
            <span>Revision</span>
            {revisionCount > 0 && <span className="nav-badge">{revisionCount}</span>}
          </button>

          <button
            type="button"
            className={`nav-item${isActive('progress') ? ' active' : ''}`}
            onClick={() => go({ page: 'progress' })}
          >
            <BarChart3 size={17} className="nav-icon" />
            <span>My Progress</span>
          </button>

          {daysLeft !== null && (
            <div className="sidebar-countdown" style={{ marginTop: 'auto' }}>
              <div className="sidebar-countdown-top">
                <span>Target Exam</span>
                <span>{examDate}</span>
              </div>
              <div className="sidebar-countdown-val">{daysLeft} days</div>
              <div className="sidebar-countdown-sub">Remaining until CSIR NET</div>
            </div>
          )}
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className={`nav-item${isActive('settings') ? ' active' : ''}`}
            onClick={() => go({ page: 'settings' })}
          >
            <Settings size={17} className="nav-icon" />
            <span>Settings</span>
          </button>

          <button
            type="button"
            className={`nav-item${isActive('profile') ? ' active' : ''}`}
            onClick={() => go({ page: 'profile' })}
          >
            <User size={17} className="nav-icon" />
            <span>Profile</span>
          </button>
        </div>
      </aside>
    </>
  );
}
