import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { ROLL_NUMBER } from './config';
import {
  bookSlot,
  cancelBooking,
  completeBooking,
  createOffer,
  getActiveBookingsForMember,
  getMemberBalance,
  getMemberById,
  rateBooking,
} from './domain/skillSwapEngine';
import type { AppState, DurationMinutes, Level, SkillOffer } from './types';
import { loadAppState, loadTheme, resetAppState, saveAppState, saveTheme } from './utils/storage';
import { Navbar, type ActiveTab } from './components/Navbar';
import { MarketplaceView } from './components/MarketplaceView';
import { WalletView } from './components/WalletView';
import { MySessionsView } from './components/MySessionsView';
import { MentorDeskView } from './components/MentorDeskView';
import { BookingModal } from './components/BookingModal';

interface BannerNotification {
  type: 'success' | 'error' | 'info';
  message: string;
}

export function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<ActiveTab>('marketplace');
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null);
  const [banner, setBanner] = useState<BannerNotification | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    saveTheme(theme);
  }, [theme]);

  const activeMember =
    getMemberById(state, state.activeMemberId) ?? state.members[0];
  const activeBalance = getMemberBalance(state, activeMember.id);
  const activeBookingsCount = getActiveBookingsForMember(state, activeMember.id).length;
  const pendingMentorSessionsCount = state.bookings.filter(
    (b) => b.mentorId === activeMember.id && b.status === 'Booked',
  ).length;

  const selectedOffer = selectedOfferId
    ? state.offers.find((o) => o.id === selectedOfferId) ?? null
    : null;

  const handleSwitchMember = (memberId: string) => {
    const target = getMemberById(state, memberId);
    setState((prev) => ({ ...prev, activeMemberId: memberId }));
    setSelectedOfferId(null);
    if (target) {
      setBanner({
        type: 'info',
        message: `Switched active member to ${target.name} (Balance: ${getMemberBalance(state, target.id)} credits).`,
      });
    }
  };

  const handleResetDemo = () => {
    const fresh = resetAppState();
    setState(fresh);
    setSelectedOfferId(null);
    setBanner({
      type: 'success',
      message: 'Demo data restored! All members, offers, bookings, and ledgers reset.',
    });
  };

  const handleConfirmBooking = (offerId: string, slotId: string) => {
    const res = bookSlot(state, {
      offerId,
      slotId,
      learnerId: activeMember.id,
    });
    if (!res.ok) {
      return { ok: false as const, error: res.error };
    }
    setState(res.state);
    setBanner({ type: 'success', message: res.message });
    return { ok: true as const, booking: res.data, message: res.message };
  };

  const handleCancelBooking = (bookingId: string) => {
    const res = cancelBooking(state, {
      bookingId,
      learnerId: activeMember.id,
    });
    if (!res.ok) {
      setBanner({ type: 'error', message: res.error });
      return;
    }
    setState(res.state);
    setBanner({ type: 'success', message: res.message });
  };

  const handleCompleteBooking = (bookingId: string) => {
    const res = completeBooking(state, {
      bookingId,
      mentorId: activeMember.id,
    });
    if (!res.ok) {
      setBanner({ type: 'error', message: res.error });
      return;
    }
    setState(res.state);
    setBanner({ type: 'success', message: res.message });
  };

  const handleRateBooking = (bookingId: string, score: number, comment?: string) => {
    const res = rateBooking(state, {
      bookingId,
      learnerId: activeMember.id,
      score,
      comment,
    });
    if (!res.ok) {
      setBanner({ type: 'error', message: res.error });
      return;
    }
    setState(res.state);
    setBanner({ type: 'success', message: res.message });
  };

  const handleCreateOffer = (input: {
    title: string;
    description: string;
    category: string;
    level: Level;
    duration: DurationMinutes;
    creditCost: number;
    slotStarts: number[];
  }): boolean => {
    const res = createOffer(state, {
      ...input,
      mentorId: activeMember.id,
    });
    if (!res.ok) {
      setBanner({ type: 'error', message: res.error });
      return false;
    }
    setState(res.state);
    setBanner({ type: 'success', message: res.message });
    return true;
  };

  return (
    <div className="app-shell">
      <Navbar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          setBanner(null);
        }}
        members={state.members}
        activeMember={activeMember}
        activeBalance={activeBalance}
        activeBookingsCount={activeBookingsCount}
        pendingMentorSessionsCount={pendingMentorSessionsCount}
        onSwitchMember={handleSwitchMember}
        onResetDemo={handleResetDemo}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
      />

      <main className="main-content">
        <div className="container">
          {banner && (
            <div
              className={`alert alert-toast ${
                banner.type === 'success'
                  ? 'alert-success'
                  : banner.type === 'error'
                    ? 'alert-error'
                    : 'alert-info'
              }`}
              role={banner.type === 'error' ? 'alert' : 'status'}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                {banner.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
                <span>{banner.message}</span>
              </div>
              <button
                type="button"
                className="alert-close"
                onClick={() => setBanner(null)}
                aria-label="Dismiss notification"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {activeTab === 'marketplace' && (
            <MarketplaceView
              state={state}
              onSelectOfferForBooking={(offer: SkillOffer) => setSelectedOfferId(offer.id)}
              onNotifyError={(msg) => setBanner({ type: 'error', message: msg })}
            />
          )}

          {activeTab === 'wallet' && <WalletView state={state} />}

          {activeTab === 'sessions' && (
            <MySessionsView
              state={state}
              onCancelBooking={handleCancelBooking}
              onRateBooking={handleRateBooking}
            />
          )}

          {activeTab === 'mentor' && (
            <MentorDeskView
              state={state}
              onCreateOffer={handleCreateOffer}
              onCompleteBooking={handleCompleteBooking}
            />
          )}
        </div>
      </main>

      <footer className="app-footer">
        <div className="container footer-inner">
          <span>
            <strong>SkillSwap</strong> &mdash; Peer Skill Exchange &amp; Time-Credit Platform (All data persisted in localStorage)
          </span>
          <span className="mono">Roll No: {ROLL_NUMBER}</span>
        </div>
      </footer>

      {selectedOffer && (
        <BookingModal
          offer={selectedOffer}
          mentor={getMemberById(state, selectedOffer.mentorId)}
          learnerBalance={activeBalance}
          learnerActiveCount={activeBookingsCount}
          isOwnOffer={selectedOffer.mentorId === activeMember.id}
          onClose={() => setSelectedOfferId(null)}
          onConfirmBooking={handleConfirmBooking}
          onGoToSessions={() => setActiveTab('sessions')}
        />
      )}
    </div>
  );
}

export default App;
