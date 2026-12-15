import {
  CATEGORIES,
  DURATIONS,
  LEVELS,
  MAX_ACTIVE_BOOKINGS,
  MAX_CREDIT_COST,
  MIN_CREDIT_COST,
  SEVEN_DAYS_MS,
  TWO_HOURS_MS,
} from '../config';
import type {
  AppState,
  Booking,
  DurationMinutes,
  EngineResult,
  LedgerEntry,
  Level,
  Member,
  SkillOffer,
  TimeSlot,
} from '../types';

export function getMemberById(state: AppState, memberId: string): Member | undefined {
  return state.members.find((m) => m.id === memberId);
}

export function getMemberLedger(state: AppState, memberId: string): LedgerEntry[] {
  return state.ledger
    .filter((entry) => entry.memberId === memberId)
    .sort((a, b) => b.createdAt - a.createdAt || b.id.localeCompare(a.id));
}

export function getMemberLedgerSum(state: AppState, memberId: string): number {
  return state.ledger
    .filter((entry) => entry.memberId === memberId)
    .reduce((sum, entry) => sum + entry.amount, 0);
}

export function getMemberBalance(state: AppState, memberId: string): number {
  const member = getMemberById(state, memberId);
  if (!member) return 0;
  return member.startingCredits + getMemberLedgerSum(state, memberId);
}

export function getActiveBookingsForMember(state: AppState, memberId: string): Booking[] {
  return state.bookings.filter((b) => b.learnerId === memberId && b.status === 'Booked');
}

export function getOfferAverageRating(offer: SkillOffer): { average: number | null; count: number } {
  if (offer.ratings.length === 0) {
    return { average: null, count: 0 };
  }
  const sum = offer.ratings.reduce((acc, r) => acc + r.score, 0);
  return {
    average: Number((sum / offer.ratings.length).toFixed(2)),
    count: offer.ratings.length,
  };
}

export function getOpenSlots(offer: SkillOffer, now: number = Date.now()): TimeSlot[] {
  return offer.slots
    .filter((slot) => slot.bookingId === null && slot.startTime > now)
    .sort((a, b) => a.startTime - b.startTime);
}

export function isOfferFullyBooked(offer: SkillOffer, now: number = Date.now()): boolean {
  return getOpenSlots(offer, now).length === 0;
}

export function slotsOverlap(startA: number, endA: number, startB: number, endB: number): boolean {
  return startA < endB && startB < endA;
}

export function bookSlot(
  state: AppState,
  params: { offerId: string; slotId: string; learnerId: string },
  now: number = Date.now(),
): EngineResult<Booking> {
  const { offerId, slotId, learnerId } = params;

  const learner = getMemberById(state, learnerId);
  if (!learner) {
    return { ok: false, error: 'Selected member account was not found.' };
  }

  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer) {
    return { ok: false, error: 'Skill offer was not found.' };
  }

  if (offer.mentorId === learnerId) {
    return {
      ok: false,
      error: 'Self-booking blocked: You cannot book your own skill offer.',
    };
  }

  const slot = offer.slots.find((s) => s.id === slotId);
  if (!slot) {
    return { ok: false, error: 'Selected time slot was not found.' };
  }

  if (slot.startTime <= now) {
    return {
      ok: false,
      error: 'Slot in the past: You cannot book a time slot that has already started.',
    };
  }

  if (slot.bookingId !== null) {
    return {
      ok: false,
      error: 'Slot unavailable: This time slot is already booked by another learner.',
    };
  }

  const activeBookings = getActiveBookingsForMember(state, learnerId);
  if (activeBookings.length >= MAX_ACTIVE_BOOKINGS) {
    return {
      ok: false,
      error: `Booking limit reached: You already have ${MAX_ACTIVE_BOOKINGS} active bookings. Complete or cancel an existing booking first.`,
    };
  }

  const balance = getMemberBalance(state, learnerId);
  if (balance < offer.creditCost) {
    return {
      ok: false,
      error: `Not enough credits: "${offer.title}" costs ${offer.creditCost} credit${offer.creditCost === 1 ? '' : 's'}, but your balance is ${balance}.`,
    };
  }

  const overlapping = activeBookings.find((b) =>
    slotsOverlap(slot.startTime, slot.endTime, b.startTime, b.endTime),
  );
  if (overlapping) {
    return {
      ok: false,
      error: `Schedule overlap: This time slot overlaps with your existing booking ${overlapping.id} ("${overlapping.skillTitle}").`,
    };
  }

  const bookingId = `BK-${state.nextBookingSeq}`;
  const ledgerId = `LED-${state.nextLedgerSeq}`;
  const mentor = getMemberById(state, offer.mentorId);

  const newBooking: Booking = {
    id: bookingId,
    offerId: offer.id,
    slotId: slot.id,
    learnerId,
    mentorId: offer.mentorId,
    skillTitle: offer.title,
    category: offer.category,
    level: offer.level,
    duration: offer.duration,
    startTime: slot.startTime,
    endTime: slot.endTime,
    creditCost: offer.creditCost,
    status: 'Booked',
    bookedAt: now,
  };

  const newLedgerEntry: LedgerEntry = {
    id: ledgerId,
    memberId: learnerId,
    type: 'booking',
    amount: -offer.creditCost,
    bookingId,
    offerId: offer.id,
    skillTitle: offer.title,
    description: `Booked "${offer.title}" with ${mentor ? mentor.name : 'Mentor'}`,
    createdAt: now,
  };

  const nextState: AppState = {
    ...state,
    offers: state.offers.map((o) =>
      o.id === offer.id
        ? {
            ...o,
            slots: o.slots.map((s) => (s.id === slot.id ? { ...s, bookingId } : s)),
          }
        : o,
    ),
    bookings: [newBooking, ...state.bookings],
    ledger: [newLedgerEntry, ...state.ledger],
    nextBookingSeq: state.nextBookingSeq + 1,
    nextLedgerSeq: state.nextLedgerSeq + 1,
  };

  return {
    ok: true,
    state: nextState,
    data: newBooking,
    message: `Booking confirmed! ID ${bookingId} — ${offer.creditCost} credit${offer.creditCost === 1 ? '' : 's'} deducted.`,
  };
}

export function calculateCancellationRefund(
  creditCost: number,
  slotStartTime: number,
  now: number,
): { refundAmount: number; isFullRefund: boolean } {
  const timeUntilStart = slotStartTime - now;
  const isFullRefund = timeUntilStart >= TWO_HOURS_MS;
  const refundAmount = isFullRefund ? creditCost : Math.floor(creditCost / 2);
  return { refundAmount, isFullRefund };
}

export function cancelBooking(
  state: AppState,
  params: { bookingId: string; learnerId: string },
  now: number = Date.now(),
): EngineResult<{ booking: Booking; refundAmount: number; isFullRefund: boolean }> {
  const { bookingId, learnerId } = params;
  const booking = state.bookings.find((b) => b.id === bookingId);

  if (!booking) {
    return { ok: false, error: 'Booking was not found.' };
  }
  if (booking.learnerId !== learnerId) {
    return { ok: false, error: 'You can only cancel your own bookings.' };
  }
  if (booking.status === 'Completed') {
    return {
      ok: false,
      error: 'Cancellation blocked: Completed sessions cannot be cancelled.',
    };
  }
  if (booking.status === 'Cancelled') {
    return {
      ok: false,
      error: 'Cancellation blocked: This booking has already been cancelled.',
    };
  }

  const { refundAmount, isFullRefund } = calculateCancellationRefund(
    booking.creditCost,
    booking.startTime,
    now,
  );

  const updatedBooking: Booking = {
    ...booking,
    status: 'Cancelled',
    cancelledAt: now,
    refundAmount,
  };

  const ledgerId = `LED-${state.nextLedgerSeq}`;
  const refundRuleLabel = isFullRefund
    ? 'Full refund (>= 2 hrs before start)'
    : '50% refund rounded down (< 2 hrs before start)';

  const refundLedgerEntry: LedgerEntry = {
    id: ledgerId,
    memberId: learnerId,
    type: 'refund',
    amount: refundAmount,
    bookingId: booking.id,
    offerId: booking.offerId,
    skillTitle: booking.skillTitle,
    description: `Cancelled "${booking.skillTitle}" — ${refundRuleLabel}`,
    createdAt: now,
  };

  const nextState: AppState = {
    ...state,
    offers: state.offers.map((o) =>
      o.id === booking.offerId
        ? {
            ...o,
            slots: o.slots.map((s) =>
              s.id === booking.slotId && s.bookingId === booking.id ? { ...s, bookingId: null } : s,
            ),
          }
        : o,
    ),
    bookings: state.bookings.map((b) => (b.id === booking.id ? updatedBooking : b)),
    ledger: [refundLedgerEntry, ...state.ledger],
    nextLedgerSeq: state.nextLedgerSeq + 1,
  };

  return {
    ok: true,
    state: nextState,
    data: { booking: updatedBooking, refundAmount, isFullRefund },
    message: `Booking ${booking.id} cancelled. ${refundAmount} credit${refundAmount === 1 ? '' : 's'} refunded (${refundRuleLabel}) and slot reopened.`,
  };
}

export function completeBooking(
  state: AppState,
  params: { bookingId: string; mentorId: string },
  now: number = Date.now(),
): EngineResult<Booking> {
  const { bookingId, mentorId } = params;
  const booking = state.bookings.find((b) => b.id === bookingId);

  if (!booking) {
    return { ok: false, error: 'Booking was not found.' };
  }
  if (booking.mentorId !== mentorId) {
    return { ok: false, error: 'Only the mentor of this offer can mark it completed.' };
  }
  if (booking.status === 'Cancelled') {
    return {
      ok: false,
      error: 'Completion blocked: A cancelled session cannot be marked as Completed.',
    };
  }
  if (booking.status === 'Completed') {
    return {
      ok: false,
      error: 'Completion blocked: This session is already marked as Completed.',
    };
  }
  if (now < booking.startTime) {
    return {
      ok: false,
      error: 'Too early to complete: You can only mark a session Completed after its scheduled start time.',
    };
  }

  const updatedBooking: Booking = {
    ...booking,
    status: 'Completed',
    completedAt: now,
  };

  const learner = getMemberById(state, booking.learnerId);
  const ledgerId = `LED-${state.nextLedgerSeq}`;
  const earningEntry: LedgerEntry = {
    id: ledgerId,
    memberId: mentorId,
    type: 'earning',
    amount: booking.creditCost,
    bookingId: booking.id,
    offerId: booking.offerId,
    skillTitle: booking.skillTitle,
    description: `Taught "${booking.skillTitle}" to ${learner ? learner.name : 'Learner'}`,
    createdAt: now,
  };

  const nextState: AppState = {
    ...state,
    bookings: state.bookings.map((b) => (b.id === booking.id ? updatedBooking : b)),
    ledger: [earningEntry, ...state.ledger],
    nextLedgerSeq: state.nextLedgerSeq + 1,
  };

  return {
    ok: true,
    state: nextState,
    data: updatedBooking,
    message: `Session ${booking.id} marked Completed! +${booking.creditCost} credit${booking.creditCost === 1 ? '' : 's'} added to your wallet.`,
  };
}

export function rateBooking(
  state: AppState,
  params: { bookingId: string; learnerId: string; score: number; comment?: string },
  now: number = Date.now(),
): EngineResult<Booking> {
  const { bookingId, learnerId, score, comment } = params;
  const booking = state.bookings.find((b) => b.id === bookingId);

  if (!booking) {
    return { ok: false, error: 'Booking was not found.' };
  }
  if (booking.learnerId !== learnerId) {
    return { ok: false, error: 'You can only rate your own sessions.' };
  }
  if (booking.status !== 'Completed') {
    return {
      ok: false,
      error: 'Rating blocked: You can only rate a session after it has been Completed.',
    };
  }
  if (booking.rating !== undefined) {
    return {
      ok: false,
      error: 'Already rated: Each completed session can only be rated once.',
    };
  }
  if (!Number.isInteger(score) || score < 1 || score > 5) {
    return {
      ok: false,
      error: 'Invalid rating: Rating must be a whole number between 1 and 5.',
    };
  }

  const trimmedComment = comment?.trim() || undefined;
  const updatedBooking: Booking = {
    ...booking,
    rating: score,
    ratingComment: trimmedComment,
    ratedAt: now,
  };

  const nextState: AppState = {
    ...state,
    bookings: state.bookings.map((b) => (b.id === booking.id ? updatedBooking : b)),
    offers: state.offers.map((o) =>
      o.id === booking.offerId
        ? {
            ...o,
            ratings: [
              ...o.ratings,
              {
                bookingId: booking.id,
                learnerId,
                score,
                comment: trimmedComment,
                createdAt: now,
              },
            ],
          }
        : o,
    ),
  };

  return {
    ok: true,
    state: nextState,
    data: updatedBooking,
    message: `Thank you! Rated ${score}/5 for "${booking.skillTitle}".`,
  };
}

export function createOffer(
  state: AppState,
  params: {
    mentorId: string;
    title: string;
    description: string;
    category: string;
    level: Level;
    duration: DurationMinutes;
    creditCost: number;
    slotStarts: number[];
  },
  now: number = Date.now(),
): EngineResult<SkillOffer> {
  const { mentorId, title, description, category, level, duration, creditCost, slotStarts } = params;

  const mentor = getMemberById(state, mentorId);
  if (!mentor) {
    return { ok: false, error: 'Mentor account not found.' };
  }

  const trimmedTitle = title.trim();
  if (trimmedTitle.length < 3) {
    return { ok: false, error: 'Invalid title: Please enter a skill title (at least 3 characters).' };
  }

  const trimmedDesc = description.trim();
  if (trimmedDesc.length < 10) {
    return {
      ok: false,
      error: 'Invalid description: Please describe what learners will gain (at least 10 characters).',
    };
  }

  if (!CATEGORIES.includes(category as (typeof CATEGORIES)[number])) {
    return { ok: false, error: 'Invalid category: Please choose a valid category.' };
  }

  if (!LEVELS.includes(level)) {
    return { ok: false, error: 'Invalid level: Must be Beginner, Intermediate, or Advanced.' };
  }

  if (!DURATIONS.includes(duration)) {
    return { ok: false, error: 'Invalid duration: Must be 30 or 60 minutes.' };
  }

  if (!Number.isInteger(creditCost) || creditCost < MIN_CREDIT_COST || creditCost > MAX_CREDIT_COST) {
    return {
      ok: false,
      error: `Invalid credit cost: Must be a whole number from ${MIN_CREDIT_COST} to ${MAX_CREDIT_COST}.`,
    };
  }

  if (!slotStarts || slotStarts.length === 0) {
    return {
      ok: false,
      error: 'Time slot required: Please add at least one time slot in the next 7 days.',
    };
  }

  const sortedStarts = [...slotStarts].sort((a, b) => a - b);
  const durationMs = duration * 60 * 1000;

  for (let i = 0; i < sortedStarts.length; i += 1) {
    const start = sortedStarts[i];
    if (!Number.isFinite(start)) {
      return { ok: false, error: 'Invalid time slot: One of the selected dates is invalid.' };
    }
    if (start <= now) {
      return { ok: false, error: 'Invalid time slot: All time slots must be in the future.' };
    }
    if (start > now + SEVEN_DAYS_MS) {
      return {
        ok: false,
        error: 'Invalid time slot: Time slots must be scheduled within the next 7 days.',
      };
    }
    if (i > 0 && start < sortedStarts[i - 1] + durationMs) {
      return {
        ok: false,
        error: 'Overlapping slots: Two time slots on the same offer cannot overlap.',
      };
    }
  }

  const offerId = `OF-${state.nextOfferSeq}`;
  let slotSeq = state.nextSlotSeq;
  const slots: TimeSlot[] = sortedStarts.map((startTime) => {
    const slot: TimeSlot = {
      id: `SL-${slotSeq}`,
      startTime,
      endTime: startTime + durationMs,
      bookingId: null,
    };
    slotSeq += 1;
    return slot;
  });

  const newOffer: SkillOffer = {
    id: offerId,
    title: trimmedTitle,
    description: trimmedDesc,
    mentorId,
    category,
    level,
    duration,
    creditCost,
    slots,
    ratings: [],
    createdAt: now,
  };

  const nextState: AppState = {
    ...state,
    offers: [newOffer, ...state.offers],
    nextOfferSeq: state.nextOfferSeq + 1,
    nextSlotSeq: slotSeq,
  };

  return {
    ok: true,
    state: nextState,
    data: newOffer,
    message: `Offer "${trimmedTitle}" published with ${slots.length} open slot${slots.length === 1 ? '' : 's'}!`,
  };
}

export function getRecommendedOffers(state: AppState, memberId: string, now: number = Date.now()): SkillOffer[] {
  const memberBookings = state.bookings.filter((b) => b.learnerId === memberId);
  const bookedCategories = new Set(memberBookings.map((b) => b.category));

  const available = state.offers.filter(
    (offer) => offer.mentorId !== memberId && !isOfferFullyBooked(offer, now),
  );

  if (bookedCategories.size === 0) {
    return available
      .slice()
      .sort((a, b) => (getOfferAverageRating(b).average ?? 0) - (getOfferAverageRating(a).average ?? 0))
      .slice(0, 3);
  }

  const matching = available.filter((offer) => bookedCategories.has(offer.category));
  if (matching.length > 0) {
    return matching
      .slice()
      .sort((a, b) => (getOfferAverageRating(b).average ?? 0) - (getOfferAverageRating(a).average ?? 0))
      .slice(0, 3);
  }

  return available.slice(0, 3);
}

export interface MentorStat {
  mentor: Member;
  completedSessions: number;
  averageRating: number | null;
  ratingCount: number;
  activeOffers: number;
}

export function getMentorLeaderboard(state: AppState): MentorStat[] {
  return state.members
    .map((mentor) => {
      const completedSessions = state.bookings.filter(
        (b) => b.mentorId === mentor.id && b.status === 'Completed',
      ).length;
      const mentorOffers = state.offers.filter((o) => o.mentorId === mentor.id);
      const allRatings = mentorOffers.flatMap((o) => o.ratings.map((r) => r.score));
      const averageRating =
        allRatings.length > 0
          ? Number((allRatings.reduce((a, b) => a + b, 0) / allRatings.length).toFixed(2))
          : null;
      return {
        mentor,
        completedSessions,
        averageRating,
        ratingCount: allRatings.length,
        activeOffers: mentorOffers.length,
      };
    })
    .sort((a, b) => {
      if (b.completedSessions !== a.completedSessions) {
        return b.completedSessions - a.completedSessions;
      }
      return (b.averageRating ?? 0) - (a.averageRating ?? 0);
    });
}
