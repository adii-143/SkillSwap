import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Clock, Coins, X } from 'lucide-react';
import { MAX_ACTIVE_BOOKINGS } from '../config';
import { getOpenSlots } from '../domain/skillSwapEngine';
import type { Booking, Member, SkillOffer } from '../types';
import { formatRelativeTime, formatTimeRange } from '../utils/format';

interface BookingModalProps {
  offer: SkillOffer;
  mentor: Member | undefined;
  learnerBalance: number;
  learnerActiveCount: number;
  isOwnOffer: boolean;
  onClose: () => void;
  onConfirmBooking: (offerId: string, slotId: string) => { ok: true; booking: Booking; message: string } | { ok: false; error: string };
  onGoToSessions: () => void;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  offer,
  mentor,
  learnerBalance,
  learnerActiveCount,
  isOwnOffer,
  onClose,
  onConfirmBooking,
  onGoToSessions,
}) => {
  const now = Date.now();
  const sortedSlots = [...offer.slots].sort((a, b) => a.startTime - b.startTime);
  const openSlots = getOpenSlots(offer, now);

  const [selectedSlotId, setSelectedSlotId] = useState<string>(
    openSlots[0]?.id ?? sortedSlots[0]?.id ?? '',
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  const handleConfirm = () => {
    if (!selectedSlotId) {
      setErrorMsg('Please select a time slot first.');
      return;
    }
    const result = onConfirmBooking(offer.id, selectedSlotId);
    if (!result.ok) {
      setErrorMsg(result.error);
      return;
    }
    setErrorMsg(null);
    setConfirmedBooking(result.booking);
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="booking-modal-title">
      <div className="modal-panel">
        <div className="section-header" style={{ marginBottom: 10 }}>
          <div>
            <span className="badge badge-primary">{offer.category}</span>
            <h2 id="booking-modal-title" className="section-title" style={{ marginTop: 6 }}>
              {confirmedBooking ? 'Booking Confirmed!' : offer.title}
            </h2>
          </div>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        {confirmedBooking ? (
          <div>
            <div className="alert alert-success">
              <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <CheckCircle2 size={20} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>Session booked successfully!</strong>
                  <div style={{ marginTop: 4 }}>
                    Booking ID: <span className="mono"><strong>{confirmedBooking.id}</strong></span>
                  </div>
                  <div style={{ marginTop: 2 }}>
                    {formatTimeRange(confirmedBooking.startTime, confirmedBooking.endTime)}
                  </div>
                  <div style={{ marginTop: 4 }}>
                    {confirmedBooking.creditCost} credit{confirmedBooking.creditCost === 1 ? '' : 's'} deducted from your wallet.
                  </div>
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Keep Browsing
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  onClose();
                  onGoToSessions();
                }}
              >
                View in My Sessions
              </button>
            </div>
          </div>
        ) : (
          <div>
            <p className="offer-desc" style={{ marginBottom: 12 }}>
              {offer.description}
            </p>

            <div
              style={{
                display: 'flex',
                gap: 12,
                flexWrap: 'wrap',
                padding: '10px 12px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--surface-subtle)',
                fontSize: '0.83rem',
                marginBottom: 12,
              }}
            >
              <span>
                Mentor: <strong>{mentor?.name ?? 'Unknown'}</strong>
              </span>
              <span>
                Duration: <strong>{offer.duration} min</strong>
              </span>
              <span>
                Cost: <strong>{offer.creditCost} credits</strong>
              </span>
              <span>
                Your Balance: <strong>{learnerBalance} credits</strong>
              </span>
              <span>
                Active Bookings: <strong>{learnerActiveCount}/{MAX_ACTIVE_BOOKINGS}</strong>
              </span>
            </div>

            {isOwnOffer && (
              <div className="alert alert-warning" style={{ marginBottom: 10 }}>
                <span>This is your own skill offer. Self-booking is not allowed.</span>
              </div>
            )}

            {errorMsg && (
              <div className="alert alert-error" role="alert">
                <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                  <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{errorMsg}</span>
                </div>
              </div>
            )}

            <div className="field-label">Select a Time Slot (one learner per slot)</div>
            <div className="slot-option-list">
              {sortedSlots.length === 0 ? (
                <div className="empty-state" style={{ padding: 20 }}>
                  <p style={{ margin: 0 }}>No time slots have been scheduled for this offer.</p>
                </div>
              ) : (
                sortedSlots.map((slot) => {
                  const isPast = slot.startTime <= now;
                  const isTaken = slot.bookingId !== null;
                  const isSelected = selectedSlotId === slot.id;
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      className={`slot-option ${isSelected ? 'selected' : ''} ${
                        isPast || isTaken ? 'unavailable' : ''
                      }`}
                      onClick={() => {
                        setSelectedSlotId(slot.id);
                        setErrorMsg(null);
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>
                          {formatTimeRange(slot.startTime, slot.endTime)}
                        </div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-soft)', display: 'flex', alignItems: 'center', gap: 5, marginTop: 2 }}>
                          <Clock size={12} />
                          {formatRelativeTime(slot.startTime, now)}
                        </div>
                      </div>
                      {isPast ? (
                        <span className="badge badge-neutral">Past Slot</span>
                      ) : isTaken ? (
                        <span className="badge badge-danger">Already Taken</span>
                      ) : (
                        <span className="badge badge-success">Available</span>
                      )}
                    </button>
                  );
                })
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleConfirm}
                disabled={sortedSlots.length === 0}
              >
                <Coins size={15} />
                Confirm Booking ({offer.creditCost} cr)
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
