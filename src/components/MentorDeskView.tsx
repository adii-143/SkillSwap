import React, { useMemo, useState } from 'react';
import { CalendarPlus, CheckCircle, ClipboardList, Plus, Trash2 } from 'lucide-react';
import { CATEGORIES, DURATIONS, LEVELS, MAX_CREDIT_COST, MIN_CREDIT_COST } from '../config';
import {
  getMemberById,
  getOfferAverageRating,
  getOpenSlots,
} from '../domain/skillSwapEngine';
import type { AppState, DurationMinutes, Level } from '../types';
import { formatDateTime, formatRelativeTime, formatTimeRange, toLocalDateTimeInputValue } from '../utils/format';

interface MentorDeskViewProps {
  state: AppState;
  onCreateOffer: (input: {
    title: string;
    description: string;
    category: string;
    level: Level;
    duration: DurationMinutes;
    creditCost: number;
    slotStarts: number[];
  }) => boolean;
  onCompleteBooking: (bookingId: string) => void;
}

export const MentorDeskView: React.FC<MentorDeskViewProps> = ({
  state,
  onCreateOffer,
  onCompleteBooking,
}) => {
  const now = Date.now();
  const mentor = getMemberById(state, state.activeMemberId);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [level, setLevel] = useState<Level>('Beginner');
  const [duration, setDuration] = useState<DurationMinutes>(60);
  const [creditCost, setCreditCost] = useState<number>(2);
  const [slotInput, setSlotInput] = useState<string>(
    toLocalDateTimeInputValue(now + 4 * 60 * 60 * 1000),
  );
  const [slotStarts, setSlotStarts] = useState<number[]>([]);

  const mentorOffers = useMemo(
    () => state.offers.filter((o) => o.mentorId === state.activeMemberId),
    [state.offers, state.activeMemberId],
  );

  // Mentor bookings sorted by start time ascending
  const mentorBookings = useMemo(
    () =>
      state.bookings
        .filter((b) => b.mentorId === state.activeMemberId)
        .sort((a, b) => a.startTime - b.startTime),
    [state.bookings, state.activeMemberId],
  );

  const handleAddSlotFromInput = () => {
    if (!slotInput) return;
    const ms = new Date(slotInput).getTime();
    if (!Number.isFinite(ms)) return;
    if (slotStarts.includes(ms)) return;
    setSlotStarts((prev) => [...prev, ms].sort((a, b) => a - b));
  };

  const handleAddPresetSlot = (offsetHours: number) => {
    const ms = Math.round((Date.now() + offsetHours * 60 * 60 * 1000) / (5 * 60 * 1000)) * (5 * 60 * 1000);
    if (slotStarts.includes(ms)) return;
    setSlotStarts((prev) => [...prev, ms].sort((a, b) => a - b));
  };

  const handleRemoveSlot = (ms: number) => {
    setSlotStarts((prev) => prev.filter((s) => s !== ms));
  };

  const handleSubmitOffer = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = onCreateOffer({
      title,
      description,
      category,
      level,
      duration,
      creditCost,
      slotStarts,
    });
    if (ok) {
      setTitle('');
      setDescription('');
      setSlotStarts([]);
    }
  };

  return (
    <div>
      <div className="section-header">
        <div>
          <h2 className="section-title">Mentor Desk — {mentor?.name}</h2>
          <p className="section-subtitle">
            Publish skill offers, track learner bookings, and mark started sessions Completed to earn credits.
          </p>
        </div>
      </div>

      <div className="two-col">
        {/* Create New Offer Form */}
        <section className="card" aria-label="Create new skill offer">
          <h3 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <CalendarPlus size={18} color="var(--primary)" />
            Create Skill Offer
          </h3>

          <form onSubmit={handleSubmitOffer} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="field-group">
              <label htmlFor="offer-title" className="field-label">
                Skill Title *
              </label>
              <input
                id="offer-title"
                type="text"
                className="input"
                placeholder="e.g. Docker & Compose for Student Projects"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="field-group">
              <label htmlFor="offer-desc" className="field-label">
                Description *
              </label>
              <textarea
                id="offer-desc"
                rows={3}
                className="textarea"
                placeholder="What will the learner practice or build during this session?"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div className="field-group">
                <label htmlFor="offer-category" className="field-label">
                  Category
                </label>
                <select
                  id="offer-category"
                  className="select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field-group">
                <label htmlFor="offer-level" className="field-label">
                  Level
                </label>
                <select
                  id="offer-level"
                  className="select"
                  value={level}
                  onChange={(e) => setLevel(e.target.value as Level)}
                >
                  {LEVELS.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div className="field-group">
                <label htmlFor="offer-duration" className="field-label">
                  Duration
                </label>
                <select
                  id="offer-duration"
                  className="select"
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value) as DurationMinutes)}
                >
                  {DURATIONS.map((d) => (
                    <option key={d} value={d}>
                      {d} minutes
                    </option>
                  ))}
                </select>
              </div>

              <div className="field-group">
                <label htmlFor="offer-cost" className="field-label">
                  Credit Cost ({MIN_CREDIT_COST}–{MAX_CREDIT_COST})
                </label>
                <input
                  id="offer-cost"
                  type="number"
                  min={MIN_CREDIT_COST}
                  max={MAX_CREDIT_COST}
                  className="input"
                  value={creditCost}
                  onChange={(e) => setCreditCost(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="field-group">
              <label htmlFor="offer-slot-picker" className="field-label">
                Time Slots (next 7 days) *
              </label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  id="offer-slot-picker"
                  type="datetime-local"
                  className="input"
                  value={slotInput}
                  onChange={(e) => setSlotInput(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={handleAddSlotFromInput}
                  style={{ whiteSpace: 'nowrap' }}
                >
                  <Plus size={15} />
                  Add Slot
                </button>
              </div>

              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleAddPresetSlot(3)}
                >
                  + In 3 hrs
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleAddPresetSlot(24)}
                >
                  + Tomorrow
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleAddPresetSlot(48)}
                >
                  + In 2 days
                </button>
              </div>

              {slotStarts.length > 0 ? (
                <div className="slot-chips">
                  {slotStarts.map((ms) => (
                    <span key={ms} className="slot-chip">
                      {formatDateTime(ms)}
                      <button
                        type="button"
                        onClick={() => handleRemoveSlot(ms)}
                        aria-label={`Remove slot ${formatDateTime(ms)}`}
                      >
                        <Trash2 size={13} />
                      </button>
                    </span>
                  ))}
                </div>
              ) : (
                <div style={{ fontSize: '0.78rem', color: 'var(--text-soft)', marginTop: 4 }}>
                  No slots added yet. Add at least one future time slot.
                </div>
              )}
            </div>

            <button type="submit" className="btn btn-primary" style={{ marginTop: 4 }}>
              Publish Skill Offer
            </button>
          </form>
        </section>

        {/* Bookings on Mentor's Offers */}
        <section className="card" aria-label="Bookings on your offers">
          <div className="section-header">
            <div>
              <h3 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ClipboardList size={18} color="var(--primary)" />
                Incoming Bookings ({mentorBookings.length})
              </h3>
              <p className="section-subtitle">
                Sorted by start time. Credits transfer only when you mark a session Completed after its start time.
              </p>
            </div>
          </div>

          {mentorBookings.length === 0 ? (
            <div className="empty-state">
              <p>No learners have booked your skill offers yet.</p>
            </div>
          ) : (
            <div className="session-list">
              {mentorBookings.map((booking) => {
                const learner = getMemberById(state, booking.learnerId);
                const hasStarted = now >= booking.startTime;
                const badgeClass =
                  booking.status === 'Booked'
                    ? 'badge-primary'
                    : booking.status === 'Completed'
                      ? 'badge-success'
                      : 'badge-danger';

                return (
                  <div
                    key={booking.id}
                    style={{
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-md)',
                      padding: 14,
                      background: 'var(--surface-subtle)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 12,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', marginBottom: 4 }}>
                        <span className="mono badge badge-neutral">{booking.id}</span>
                        <span className={`badge ${badgeClass}`}>{booking.status}</span>
                        <span className="badge badge-neutral">+{booking.creditCost} cr</span>
                      </div>
                      <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{booking.skillTitle}</div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        Learner: <strong>{learner?.name ?? 'Unknown'}</strong>
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-soft)', marginTop: 2 }}>
                        {formatTimeRange(booking.startTime, booking.endTime)} ({formatRelativeTime(booking.startTime, now)})
                      </div>
                    </div>

                    <div>
                      {booking.status === 'Booked' && (
                        <button
                          type="button"
                          className={`btn btn-sm ${hasStarted ? 'btn-success' : 'btn-secondary'}`}
                          onClick={() => onCompleteBooking(booking.id)}
                          title={
                            hasStarted
                              ? 'Mark session completed and receive credits'
                              : 'Session has not started yet'
                          }
                        >
                          <CheckCircle size={14} />
                          Mark Completed
                        </button>
                      )}
                      {booking.status === 'Completed' && (
                        <span className="badge badge-success">
                          +{booking.creditCost} cr Earned
                        </span>
                      )}
                      {booking.status === 'Cancelled' && (
                        <span className="badge badge-danger">Cancelled by Learner</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Mentor's Published Offers */}
      <section className="card" style={{ marginTop: 20 }}>
        <div className="section-header">
          <div>
            <h3 className="section-title">Your Published Offers ({mentorOffers.length})</h3>
            <p className="section-subtitle">Offers currently listed under {mentor?.name}</p>
          </div>
        </div>
        {mentorOffers.length === 0 ? (
          <div className="empty-state">
            <p>You haven&apos;t published any skill offers yet. Use the form above to add one!</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Offer</th>
                  <th>Category / Level</th>
                  <th>Duration &amp; Cost</th>
                  <th>Open Slots</th>
                  <th>Rating</th>
                </tr>
              </thead>
              <tbody>
                {mentorOffers.map((offer) => {
                  const openCount = getOpenSlots(offer, now).length;
                  const { average, count } = getOfferAverageRating(offer);
                  return (
                    <tr key={offer.id}>
                      <td>
                        <strong>{offer.title}</strong>
                      </td>
                      <td>
                        {offer.category} &middot; {offer.level}
                      </td>
                      <td>
                        {offer.duration} min &middot; {offer.creditCost} cr
                      </td>
                      <td>
                        {openCount === 0 ? (
                          <span className="badge badge-danger">Fully Booked</span>
                        ) : (
                          <span className="badge badge-success">{openCount} open</span>
                        )}
                      </td>
                      <td>{average !== null ? `★ ${average.toFixed(1)} (${count})` : 'No ratings'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
