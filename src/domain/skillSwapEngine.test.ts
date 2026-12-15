import { describe, expect, it } from 'vitest';
import { createSeedState } from '../data/seedData';
import {
  bookSlot,
  cancelBooking,
  completeBooking,
  createOffer,
  getMemberBalance,
  getMemberLedger,
  getMemberLedgerSum,
  getOfferAverageRating,
  getOpenSlots,
  isOfferFullyBooked,
  rateBooking,
} from './skillSwapEngine';

describe('SkillSwap Domain Engine', () => {
  const fixedNow = new Date('2026-12-15T12:00:00Z').getTime();

  it('reconciles every seeded member balance with startingCredits + ledger sum', () => {
    const state = createSeedState(fixedNow);
    expect(state.offers.length).toBeGreaterThanOrEqual(12);

    for (const member of state.members) {
      expect(member.startingCredits).toBe(10);
      const balance = getMemberBalance(state, member.id);
      const ledgerSum = getMemberLedgerSum(state, member.id);
      expect(balance).toBe(member.startingCredits + ledgerSum);
    }

    // Verify Fully Booked offer exists in seed
    const fullyBooked = state.offers.find((o) => o.id === 'OF-14')!;
    expect(isOfferFullyBooked(fullyBooked, fixedNow)).toBe(true);
  });

  it('Scenario 1: Book a 3-credit session with 10 credits -> balance becomes 7 and ledger records booking', () => {
    const state = createSeedState(fixedNow);
    // mem-1 (Aarav) has 10 credits; OF-2 (Ananya) costs 3 credits and has open slots
    const offer = state.offers.find((o) => o.id === 'OF-2')!;
    const openSlot = getOpenSlots(offer, fixedNow)[0];

    const res = bookSlot(
      state,
      { offerId: offer.id, slotId: openSlot.id, learnerId: 'mem-1' },
      fixedNow,
    );
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(getMemberBalance(res.state, 'mem-1')).toBe(7);
    const ledger = getMemberLedger(res.state, 'mem-1');
    expect(ledger[0].type).toBe('booking');
    expect(ledger[0].amount).toBe(-3);
    expect(ledger[0].bookingId).toBe(res.data.id);

    // Credits do NOT reach mentor yet
    expect(getMemberBalance(res.state, offer.mentorId)).toBe(
      getMemberBalance(state, offer.mentorId),
    );
  });

  it('Scenario 2: Book a 5-credit session with 4 credits -> blocked: not enough credits', () => {
    const state = createSeedState(fixedNow);
    // mem-2 (Priya) starts with 4 credits
    expect(getMemberBalance(state, 'mem-2')).toBe(4);
    const fiveCreditOffer = state.offers.find((o) => o.creditCost === 5)!;
    const openSlot = getOpenSlots(fiveCreditOffer, fixedNow)[0];

    const res = bookSlot(
      state,
      { offerId: fiveCreditOffer.id, slotId: openSlot.id, learnerId: 'mem-2' },
      fixedNow,
    );
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.error.toLowerCase()).toContain('not enough credits');
  });

  it('Scenario 3: Book your own offer -> blocked with clear message', () => {
    const state = createSeedState(fixedNow);
    const aaravOffer = state.offers.find((o) => o.mentorId === 'mem-1')!;
    const openSlot = getOpenSlots(aaravOffer, fixedNow)[0];

    const res = bookSlot(
      state,
      { offerId: aaravOffer.id, slotId: openSlot.id, learnerId: 'mem-1' },
      fixedNow,
    );
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.error.toLowerCase()).toContain('own skill offer');
  });

  it('Scenario 4: Book a slot already taken or in the past -> blocked', () => {
    const state = createSeedState(fixedNow);
    // OF-4 has slot SL-? booked by Rohan (BK-1004)
    const offer4 = state.offers.find((o) => o.id === 'OF-4')!;
    const takenSlot = offer4.slots.find((s) => s.bookingId !== null)!;
    const resTaken = bookSlot(
      state,
      { offerId: offer4.id, slotId: takenSlot.id, learnerId: 'mem-1' },
      fixedNow,
    );
    expect(resTaken.ok).toBe(false);
    if (!resTaken.ok) {
      expect(resTaken.error.toLowerCase()).toContain('already booked');
    }

    // OF-1 has an unbooked past slot
    const offer1 = state.offers.find((o) => o.id === 'OF-1')!;
    const pastSlot = offer1.slots.find((s) => s.startTime < fixedNow && s.bookingId === null)!;
    const resPast = bookSlot(
      state,
      { offerId: offer1.id, slotId: pastSlot.id, learnerId: 'mem-3' },
      fixedNow,
    );
    expect(resPast.ok).toBe(false);
    if (!resPast.ok) {
      expect(resPast.error.toLowerCase()).toContain('past');
    }
  });

  it('Scenario 5: Hold 3 active bookings and try a fourth -> blocked: booking limit reached', () => {
    const state = createSeedState(fixedNow);
    // mem-5 (Rohan) has 3 active bookings and 3 credits
    const oneCreditOffer = state.offers.find((o) => o.creditCost === 1)!;
    const openSlot = getOpenSlots(oneCreditOffer, fixedNow)[0];

    const res = bookSlot(
      state,
      { offerId: oneCreditOffer.id, slotId: openSlot.id, learnerId: 'mem-5' },
      fixedNow,
    );
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error.toLowerCase()).toContain('booking limit reached');
    }
  });

  it('Scenario 6: Book two sessions at overlapping times -> second booking blocked', () => {
    const state = createSeedState(fixedNow);
    // mem-3 (Kabir) books OF-2 at in5h, then tries OF-1 at in5h (overlapping!)
    const offer2 = state.offers.find((o) => o.id === 'OF-2')!;
    const offer1 = state.offers.find((o) => o.id === 'OF-1')!;

    const slot2 = getOpenSlots(offer2, fixedNow)[0]; // in5h
    const slot1 = getOpenSlots(offer1, fixedNow).find((s) => s.startTime === slot2.startTime)!;
    expect(slot1).toBeDefined();

    const first = bookSlot(
      state,
      { offerId: offer2.id, slotId: slot2.id, learnerId: 'mem-3' },
      fixedNow,
    );
    expect(first.ok).toBe(true);
    if (!first.ok) return;

    const second = bookSlot(
      first.state,
      { offerId: offer1.id, slotId: slot1.id, learnerId: 'mem-3' },
      fixedNow,
    );
    expect(second.ok).toBe(false);
    if (!second.ok) {
      expect(second.error.toLowerCase()).toContain('overlap');
    }
  });

  it('Scenario 7 & 8: Cancellation 2-hour rule (full refund >= 2h, 50% rounded down < 2h) and slot reopens', () => {
    const state = createSeedState(fixedNow);
    // Book a 3-credit session 5 hours in the future for mem-1
    const offer2 = state.offers.find((o) => o.id === 'OF-2')!;
    const slotIn5h = getOpenSlots(offer2, fixedNow)[0];
    const booked = bookSlot(
      state,
      { offerId: offer2.id, slotId: slotIn5h.id, learnerId: 'mem-1' },
      fixedNow,
    );
    expect(booked.ok).toBe(true);
    if (!booked.ok) return;
    expect(getMemberBalance(booked.state, 'mem-1')).toBe(7);

    // Cancel 5 hours before start -> full refund (3 credits) + slot reopens
    const fullCancel = cancelBooking(
      booked.state,
      { bookingId: booked.data.id, learnerId: 'mem-1' },
      fixedNow,
    );
    expect(fullCancel.ok).toBe(true);
    if (!fullCancel.ok) return;
    expect(fullCancel.data.refundAmount).toBe(3);
    expect(getMemberBalance(fullCancel.state, 'mem-1')).toBe(10);
    const updatedOffer2 = fullCancel.state.offers.find((o) => o.id === 'OF-2')!;
    expect(updatedOffer2.slots.find((s) => s.id === slotIn5h.id)?.bookingId).toBeNull();

    // Cancel < 2 hours before start (BK-1003 on mem-2 starts in 55 mins, cost 3) -> floor(3/2) = 1
    const halfCancel = cancelBooking(
      fullCancel.state,
      { bookingId: 'BK-1003', learnerId: 'mem-2' },
      fixedNow,
    );
    expect(halfCancel.ok).toBe(true);
    if (!halfCancel.ok) return;
    expect(halfCancel.data.refundAmount).toBe(1);
    expect(getMemberBalance(halfCancel.state, 'mem-2')).toBe(5);
  });

  it('Scenario 9, 10, 11, 12: Completion before/after start, cancel completed blocked, rate once only', () => {
    const state = createSeedState(fixedNow);

    // Cannot cancel already Completed session (BK-1001)
    const cancelCompleted = cancelBooking(
      state,
      { bookingId: 'BK-1001', learnerId: 'mem-5' },
      fixedNow,
    );
    expect(cancelCompleted.ok).toBe(false);

    // Cannot complete before start time (BK-1003 starts in 55 mins)
    const earlyComplete = completeBooking(
      state,
      { bookingId: 'BK-1003', mentorId: 'mem-4' },
      fixedNow,
    );
    expect(earlyComplete.ok).toBe(false);

    // Can complete after start time (BK-1002 started 35 mins ago, mentor mem-1, cost 3)
    const prevMentorBal = getMemberBalance(state, 'mem-1');
    const validComplete = completeBooking(
      state,
      { bookingId: 'BK-1002', mentorId: 'mem-1' },
      fixedNow,
    );
    expect(validComplete.ok).toBe(true);
    if (!validComplete.ok) return;
    expect(getMemberBalance(validComplete.state, 'mem-1')).toBe(prevMentorBal + 3);

    // Rate completed session once -> updates offer average rating
    const rate1 = rateBooking(
      validComplete.state,
      { bookingId: 'BK-1002', learnerId: 'mem-2', score: 4, comment: 'Great session!' },
      fixedNow,
    );
    expect(rate1.ok).toBe(true);
    if (!rate1.ok) return;
    const offer1 = rate1.state.offers.find((o) => o.id === 'OF-1')!;
    expect(getOfferAverageRating(offer1).average).toBe(4.5); // (5 + 4) / 2

    // Second rating is blocked
    const rate2 = rateBooking(
      rate1.state,
      { bookingId: 'BK-1002', learnerId: 'mem-2', score: 1 },
      fixedNow,
    );
    expect(rate2.ok).toBe(false);
  });

  it('Scenario 13: Create offer rejects missing slots and invalid fields, accepts valid offer', () => {
    const state = createSeedState(fixedNow);

    const noSlots = createOffer(
      state,
      {
        mentorId: 'mem-1',
        title: 'Docker Basics',
        description: 'Learn containers and compose workflows step by step.',
        category: 'Programming',
        level: 'Beginner',
        duration: 60,
        creditCost: 3,
        slotStarts: [],
      },
      fixedNow,
    );
    expect(noSlots.ok).toBe(false);

    const validOffer = createOffer(
      state,
      {
        mentorId: 'mem-1',
        title: 'Docker Basics',
        description: 'Learn containers and compose workflows step by step.',
        category: 'Programming',
        level: 'Beginner',
        duration: 60,
        creditCost: 3,
        slotStarts: [fixedNow + 3 * 60 * 60 * 1000],
      },
      fixedNow,
    );
    expect(validOffer.ok).toBe(true);
    if (validOffer.ok) {
      expect(validOffer.data.slots.length).toBe(1);
    }
  });
});
