import {
  BarChart3,
  Bookmark,
  BookOpen,
  CalendarClock,
  Dna,
  LayoutDashboard,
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
  bookmarkCount: number;
  examDate: string;
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({
  route,
  onNavigate,
  totalSubjects,
  bookmarkCount,
  examDate,
  isOpen,
  onClose,
}: SidebarProps) {
  const daysLeft = getDaysUntil(examDate);

  const isActive = (target: string) => {
    if (target === 'dashboard') return route.page === 'dashboard';
    if (target === 'subjects')
      return route.page === 'subjects' || route.page === 'subject' || route.page === 'chapter';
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
          <button type="button" className="brand-mark-btn" onClick={() => go({ page: 'dashboard' })}>
            <div className="brand-emblem">
              <Dna size={20} strokeWidth={1.8} />
            </div>
            <div>
              <div className="brand-title">BIOPREP</div>
              <div className="brand-subtitle">CSIR NET LS-BT Preparation</div>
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
            className={`nav-item${isActive('dashboard') ? ' active' : ''}`}
            onClick={() => go({ page: 'dashboard' })}
          >
            <LayoutDashboard size={17} className="nav-icon" />
            <span>Dashboard</span>
          </button>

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
            className={`nav-item${isActive('bookmarks') ? ' active' : ''}`}
            onClick={() => go({ page: 'bookmarks' })}
          >
            <Bookmark size={17} className="nav-icon" />
            <span>Bookmarks</span>
            {bookmarkCount > 0 && <span className="nav-badge">{bookmarkCount}</span>}
          </button>

          <button
            type="button"
            className={`nav-item${isActive('planner') ? ' active' : ''}`}
            onClick={() => go({ page: 'planner' })}
          >
            <CalendarClock size={17} className="nav-icon" />
            <span>Study Planner</span>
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
