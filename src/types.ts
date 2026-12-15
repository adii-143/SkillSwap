export type Level = 'Beginner' | 'Intermediate' | 'Advanced';
export type DurationMinutes = 30 | 60;
export type BookingStatus = 'Booked' | 'Completed' | 'Cancelled';
export type LedgerType = 'booking' | 'refund' | 'earning';

export interface Member {
  id: string;
  name: string;
  major: string;
  bio: string;
  avatarColor: string;
  startingCredits: number;
}

export interface TimeSlot {
  id: string;
  startTime: number;
  endTime: number;
  bookingId: string | null;
}

export interface OfferRating {
  bookingId: string;
  learnerId: string;
  score: number;
  comment?: string;
  createdAt: number;
}

export interface SkillOffer {
  id: string;
  title: string;
  description: string;
  mentorId: string;
  category: string;
  level: Level;
  duration: DurationMinutes;
  creditCost: number;
  slots: TimeSlot[];
  ratings: OfferRating[];
  createdAt: number;
}

export interface Booking {
  id: string;
  offerId: string;
  slotId: string;
  learnerId: string;
  mentorId: string;
  skillTitle: string;
  category: string;
  level: Level;
  duration: DurationMinutes;
  startTime: number;
  endTime: number;
  creditCost: number;
  status: BookingStatus;
  bookedAt: number;
  cancelledAt?: number;
  refundAmount?: number;
  completedAt?: number;
  rating?: number;
  ratingComment?: string;
  ratedAt?: number;
}

export interface LedgerEntry {
  id: string;
  memberId: string;
  type: LedgerType;
  amount: number;
  bookingId: string;
  offerId: string;
  skillTitle: string;
  description: string;
  createdAt: number;
}

export interface AppState {
  version: number;
  activeMemberId: string;
  members: Member[];
  offers: SkillOffer[];
  bookings: Booking[];
  ledger: LedgerEntry[];
  nextBookingSeq: number;
  nextOfferSeq: number;
  nextLedgerSeq: number;
  nextSlotSeq: number;
}

export type EngineResult<T> =
  | { ok: true; state: AppState; data: T; message: string }
  | { ok: false; error: string };
