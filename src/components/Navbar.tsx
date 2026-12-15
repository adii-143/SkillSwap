import React from 'react';
import {
  CalendarCheck,
  Coins,
  GraduationCap,
  Moon,
  RotateCcw,
  Store,
  Sun,
  Wallet,
} from 'lucide-react';
import { APP_NAME, ROLL_NUMBER } from '../config';
import type { Member } from '../types';
import { getInitials } from '../utils/format';

export type ActiveTab = 'marketplace' | 'wallet' | 'sessions' | 'mentor';

interface NavbarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  members: Member[];
  activeMember: Member;
  activeBalance: number;
  activeBookingsCount: number;
  pendingMentorSessionsCount: number;
  onSwitchMember: (memberId: string) => void;
  onResetDemo: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onSelectTab,
  members,
  activeMember,
  activeBalance,
  activeBookingsCount,
  pendingMentorSessionsCount,
  onSwitchMember,
  onResetDemo,
  theme,
  onToggleTheme,
}) => {
  return (
    <header className="topbar">
      <div className="container">
        <div className="topbar-inner">
          <div className="brand-group">
            <div className="brand-logo" aria-hidden="true">
              SS
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h1 className="brand-title">{APP_NAME}</h1>
                <span className="roll-pill mono" title="Student Roll Number">
                  Roll No: {ROLL_NUMBER}
                </span>
              </div>
              <div className="brand-sub">Peer Skill Exchange &amp; Time-Credit Platform</div>
            </div>
          </div>

          <div className="topbar-controls">
            <div className="member-switcher">
              <span
                className="member-avatar"
                style={{ backgroundColor: activeMember.avatarColor }}
                aria-hidden="true"
              >
                {getInitials(activeMember.name)}
              </span>
              <label htmlFor="member-select" className="sr-only" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0,0,0,0)' }}>
                Switch demo member
              </label>
              <select
                id="member-select"
                className="member-select"
                value={activeMember.id}
                onChange={(e) => onSwitchMember(e.target.value)}
                aria-label="Active demo member"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
              <span className="credit-chip" title="Current Credit Balance">
                <Coins size={14} />
                {activeBalance} cr
              </span>
            </div>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onResetDemo}
              title="Restore initial demo members, offers, and balances"
            >
              <RotateCcw size={14} />
              Reset Demo
            </button>

            <button
              type="button"
              className="btn-icon"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            >
              {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
            </button>
          </div>
        </div>

        <nav className="nav-tabs" aria-label="Main modules">
          <button
            type="button"
            className={`nav-tab ${activeTab === 'marketplace' ? 'active' : ''}`}
            onClick={() => onSelectTab('marketplace')}
          >
            <Store size={16} />
            Marketplace
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'wallet' ? 'active' : ''}`}
            onClick={() => onSelectTab('wallet')}
          >
            <Wallet size={16} />
            Credit Wallet
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'sessions' ? 'active' : ''}`}
            onClick={() => onSelectTab('sessions')}
          >
            <CalendarCheck size={16} />
            My Sessions
            {activeBookingsCount > 0 && <span className="nav-badge">{activeBookingsCount}</span>}
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'mentor' ? 'active' : ''}`}
            onClick={() => onSelectTab('mentor')}
          >
            <GraduationCap size={16} />
            Mentor Desk
            {pendingMentorSessionsCount > 0 && (
              <span className="nav-badge">{pendingMentorSessionsCount}</span>
            )}
          </button>
        </nav>
      </div>
    </header>
  );
};
