import React, { useMemo, useState } from 'react';
import { Calendar, CalendarDays, List, Star, XCircle } from 'lucide-react';
import { MAX_ACTIVE_BOOKINGS } from '../config';
import {
  calculateCancellationRefund,
  getActiveBookingsForMember,
  getMemberById,
} from '../domain/skillSwapEngine';
import type { AppState, Booking, BookingStatus } from '../types';
import { formatRelativeTime, formatTimeRange } from '../utils/format';

interface MySessionsViewProps {
  state: AppState;
  onCancelBooking: (bookingId: string) => void;
  onRateBooking: (bookingId: string, score: number, comment?: string) => void;
}

export const MySessionsView: React.FC<MySessionsViewProps> = ({
  state,
  onCancelBooking,
  onRateBooking,
}) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | BookingStatus>('ALL');
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [draftRatings, setDraftRatings] = useState<Record<string, { score: number; comment: string }>>({});

  const now = Date.now();
  const member = getMemberById(state, state.activeMemberId);
  const activeCount = getActiveBookingsForMember(state, state.activeMemberId).length;

  const myBookings = useMemo(() => {
    return state.bookings
      .filter((b) => b.learnerId === state.activeMemberId)
      .filter((b) => statusFilter === 'ALL' || b.status === statusFilter)
      .sort((a, b) => a.startTime - b.startTime);
  }, [state.bookings, state.activeMemberId, statusFilter]);

  // Group bookings by calendar day for optional calendar view
  const groupedByDay = useMemo(() => {
    const groups = new Map<string, Booking[]>();
    for (const b of myBookings) {
      const dayKey = new Intl.DateTimeFormat(undefined, {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
      }).format(new Date(b.startTime));
      const existing = groups.get(dayKey) ?? [];
      existing.push(b);
      groups.set(dayKey, existing);
    }
    return Array.from(groups.entries());
  }, [myBookings]);

  const setDraftScore = (bookingId: string, score: number) => {
    setDraftRatings((prev) => ({
      ...prev,
      [bookingId]: { score, comment: prev[bookingId]?.comment ?? '' },
    }));
  };

  const setDraftComment = (bookingId: string, comment: string) => {
    setDraftRatings((prev) => ({
      ...prev,
      [bookingId]: { score: prev[bookingId]?.score ?? 0, comment },
    }));
  };

  return (
    <div>
      <div className="section-header">
        <div>
          <h2 className="section-title">My Sessions — {member?.name}</h2>
          <p className="section-subtitle">
            Active bookings: <strong>{activeCount} / {MAX_ACTIVE_BOOKINGS}</strong> &middot; Cancel at
            least 2 hours before start for a 100% refund, or 50% rounded down within 2 hours.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn btn-sm ${viewMode === 'list' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setViewMode('list')}
          >
            <List size={14} />
            List View
          </button>
          <button
            type="button"
            className={`btn btn-sm ${viewMode === 'calendar' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setViewMode('calendar')}
          >
            <CalendarDays size={14} />
            Schedule View
          </button>
        </div>
      </div>

      {/* Status Filter Pills */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
        {(['ALL', 'Booked', 'Completed', 'Cancelled'] as const).map((status) => (
          <button
            key={status}
            type="button"
            className={`btn btn-sm ${statusFilter === status ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setStatusFilter(status)}
          >
            {status === 'ALL' ? 'All Sessions' : status}
          </button>
        ))}
      </div>

      {myBookings.length === 0 ? (
        <div className="empty-state">
          <Calendar size={32} style={{ opacity: 0.6 }} />
          <h3>No sessions found</h3>
          <p>
            {statusFilter === 'ALL'
              ? 'You have not booked any skill sessions yet. Browse the Marketplace to book one!'
              : `No sessions with status "${statusFilter}".`}
          </p>
        </div>
      ) : viewMode === 'calendar' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {groupedByDay.map(([dayLabel, dayBookings]) => (
            <div key={dayLabel} className="card">
              <h3 className="section-title" style={{ fontSize: '0.98rem', marginBottom: 12 }}>
                {dayLabel}
              </h3>
              <div className="session-list">
                {dayBookings.map((b) => {
                  const mentor = getMemberById(state, b.mentorId);
                  return (
                    <div
                      key={b.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                        padding: '10px 12px',
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--surface-subtle)',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div>
                        <span className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-soft)' }}>
                          {b.id}
                        </span>{' '}
                        <strong>{b.skillTitle}</strong> with {mentor?.name}
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {formatTimeRange(b.startTime, b.endTime)} ({b.duration} min)
                        </div>
                      </div>
                      <span
                        className={`badge ${
                          b.status === 'Booked'
                            ? 'badge-primary'
                            : b.status === 'Completed'
                              ? 'badge-success'
                              : 'badge-danger'
                        }`}
                      >
                        {b.status}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="session-list">
          {myBookings.map((booking) => {
            const mentor = getMemberById(state, booking.mentorId);
            const refundPreview = calculateCancellationRefund(booking.creditCost, booking.startTime, now);
            const draft = draftRatings[booking.id] ?? { score: 0, comment: '' };

            const statusBadgeClass =
              booking.status === 'Booked'
                ? 'badge-primary'
                : booking.status === 'Completed'
                  ? 'badge-success'
                  : 'badge-danger';

            return (
              <article key={booking.id} className="session-card">
                <div style={{ flex: '1 1 320px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                    <span className="mono badge badge-neutral">{booking.id}</span>
                    <span className={`badge ${statusBadgeClass}`}>{booking.status}</span>
                    <span className="badge badge-neutral">{booking.category}</span>
                    <span className="badge badge-neutral">{booking.level}</span>
                  </div>

                  <h3 style={{ margin: '4px 0', fontSize: '1.04rem' }}>{booking.skillTitle}</h3>
                  <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                    Mentor: <strong>{mentor?.name ?? 'Unknown'}</strong> &middot; Duration:{' '}
                    <strong>{booking.duration} min</strong> &middot; Cost:{' '}
                    <strong>{booking.creditCost} credits</strong>
                  </div>
                  <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginTop: 4 }}>
                    Scheduled: <strong>{formatTimeRange(booking.startTime, booking.endTime)}</strong>{' '}
                    <span style={{ color: 'var(--text-soft)' }}>
                      ({formatRelativeTime(booking.startTime, now)})
                    </span>
                  </div>

                  {booking.status === 'Cancelled' && (
                    <div style={{ marginTop: 8, fontSize: '0.82rem', color: 'var(--warning)' }}>
                      Cancelled &middot; Refunded <strong>{booking.refundAmount ?? 0}</strong> credit
                      {(booking.refundAmount ?? 0) === 1 ? '' : 's'}
                    </div>
                  )}
                </div>

                <div className="session-actions">
                  {booking.status === 'Booked' && (
                    <>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-soft)', textAlign: 'right' }}>
                        {refundPreview.isFullRefund
                          ? `Cancel now: Full refund (${refundPreview.refundAmount} cr)`
                          : `Within 2h: 50% refund (${refundPreview.refundAmount} cr)`}
                      </div>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => onCancelBooking(booking.id)}
                      >
                        <XCircle size={14} />
                        Cancel Session
                      </button>
                    </>
                  )}

                  {booking.status === 'Completed' && booking.rating !== undefined && (
                    <div style={{ textAlign: 'right' }}>
                      <span className="badge badge-success">
                        Rated ★ {booking.rating}/5
                      </span>
                      {booking.ratingComment && (
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-soft)', marginTop: 4, maxWidth: 260 }}>
                          &ldquo;{booking.ratingComment}&rdquo;
                        </div>
                      )}
                    </div>
                  )}

                  {booking.status === 'Completed' && booking.rating === undefined && (
                    <div
                      style={{
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--radius-sm)',
                        padding: 10,
                        background: 'var(--surface-subtle)',
                        minWidth: 240,
                      }}
                    >
                      <div style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: 6 }}>
                        Rate this session (1–5 stars)
                      </div>
                      <div className="stars-row" role="group" aria-label={`Rate ${booking.skillTitle}`}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            className={`star-btn ${draft.score >= star ? 'filled' : ''}`}
                            onClick={() => setDraftScore(booking.id, star)}
                            aria-label={`${star} star${star === 1 ? '' : 's'}`}
                          >
                            <Star
                              size={20}
                              fill={draft.score >= star ? '#f59e0b' : 'none'}
                            />
                          </button>
                        ))}
                      </div>
                      <input
                        type="text"
                        className="input"
                        placeholder="Optional feedback..."
                        value={draft.comment}
                        onChange={(e) => setDraftComment(booking.id, e.target.value)}
                        style={{ marginTop: 8, padding: '6px 9px', fontSize: '0.8rem' }}
                      />
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        style={{ marginTop: 8, width: '100%' }}
                        onClick={() => onRateBooking(booking.id, draft.score, draft.comment)}
                      >
                        Submit Rating
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
