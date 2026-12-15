import { STARTING_CREDITS } from '../config';
import type { AppState, Booking, LedgerEntry, Member, SkillOffer } from '../types';

const MIN_MS = 60 * 1000;
const HOUR_MS = 60 * MIN_MS;
const DAY_MS = 24 * HOUR_MS;

function roundToQuarterHour(ms: number): number {
  const quarter = 15 * MIN_MS;
  return Math.round(ms / quarter) * quarter;
}

export function createSeedState(now: number = Date.now()): AppState {
  const members: Member[] = [
    {
      id: 'mem-1',
      name: 'Aarav Mehta',
      major: 'B.Tech Computer Science',
      bio: 'Frontend lead & Python tutor. Loves clean architecture and live debugging.',
      avatarColor: '#4f46e5',
      startingCredits: STARTING_CREDITS,
    },
    {
      id: 'mem-2',
      name: 'Priya Nair',
      major: 'B.Des Interaction Design',
      bio: 'UI/UX designer exploring React animations and French conversation.',
      avatarColor: '#0d9488',
      startingCredits: STARTING_CREDITS,
    },
    {
      id: 'mem-3',
      name: 'Kabir Sharma',
      major: 'B.Sc Data Science',
      bio: 'ML enthusiast, acoustic guitarist, and competitive SQL nerd.',
      avatarColor: '#d97706',
      startingCredits: STARTING_CREDITS,
    },
    {
      id: 'mem-4',
      name: 'Ananya Verma',
      major: 'M.Des Visual Communication',
      bio: 'Design systems specialist and technical writer.',
      avatarColor: '#db2777',
      startingCredits: STARTING_CREDITS,
    },
    {
      id: 'mem-5',
      name: 'Rohan Das',
      major: 'B.Tech Electronics',
      bio: 'Embedded systems builder sharpening full-stack and interview skills.',
      avatarColor: '#2563eb',
      startingCredits: STARTING_CREDITS,
    },
    {
      id: 'mem-6',
      name: 'Meera Iyer',
      major: 'B.A. Economics & Math',
      bio: 'Statistics mentor, public speaking coach, and classical vocalist.',
      avatarColor: '#7c3aed',
      startingCredits: STARTING_CREDITS,
    },
  ];

  // Key relative timestamps for instant testing of every rule
  const started35mAgo = now - 35 * MIN_MS; // Allows mentor completion immediately
  const in55m = now + 55 * MIN_MS; // < 2 hours: allows 50% refund test immediately
  const past2hAgo = now - 2 * HOUR_MS; // Unbooked past slot for testing past-slot block
  const in5h = roundToQuarterHour(now + 5 * HOUR_MS); // >= 2 hours: full refund test
  const in1d10h = roundToQuarterHour(now + 1 * DAY_MS + 2 * HOUR_MS);
  const in1d12h = roundToQuarterHour(now + 1 * DAY_MS + 4 * HOUR_MS);
  const in2d = roundToQuarterHour(now + 2 * DAY_MS);
  const in2d3h = roundToQuarterHour(now + 2 * DAY_MS + 3 * HOUR_MS);
  const in3d = roundToQuarterHour(now + 3 * DAY_MS);
  const in3d4h = roundToQuarterHour(now + 3 * DAY_MS + 4 * HOUR_MS);
  const in4d = roundToQuarterHour(now + 4 * DAY_MS);
  const in5d = roundToQuarterHour(now + 5 * DAY_MS);
  const in6d = roundToQuarterHour(now + 6 * DAY_MS);
  const completed2dAgo = now - 2 * DAY_MS;

  let slotSeq = 1;
  const makeSlot = (
    startTime: number,
    durationMin: 30 | 60,
    bookingId: string | null = null,
  ) => {
    const id = `SL-${slotSeq++}`;
    return {
      id,
      startTime,
      endTime: startTime + durationMin * MIN_MS,
      bookingId,
    };
  };

  const offers: SkillOffer[] = [
    {
      id: 'OF-1',
      title: 'React Hooks & State Architecture',
      description:
        'Hands-on walkthrough of custom hooks, reducer patterns, and avoiding stale closures in React apps.',
      mentorId: 'mem-1',
      category: 'Programming',
      level: 'Intermediate',
      duration: 60,
      creditCost: 3,
      slots: [
        makeSlot(past2hAgo, 60, null), // Past unbooked slot to test past-slot validation
        makeSlot(started35mAgo, 60, 'BK-1002'), // Booked by Priya, already started!
        makeSlot(in5h, 60, null),
        makeSlot(in1d10h, 60, null),
        makeSlot(in3d, 60, null),
      ],
      ratings: [
        {
          bookingId: 'BK-SEED-R1',
          learnerId: 'mem-3',
          score: 5,
          comment: 'Super clear explanation of useEffect cleanup.',
          createdAt: now - 3 * DAY_MS,
        },
      ],
      createdAt: now - 5 * DAY_MS,
    },
    {
      id: 'OF-2',
      title: 'Figma Auto-Layout & Design Systems',
      description:
        'Learn responsive component tokens, variants, and auto-layout constraints from scratch.',
      mentorId: 'mem-4',
      category: 'Design',
      level: 'Beginner',
      duration: 60,
      creditCost: 3,
      slots: [
        makeSlot(in55m, 60, 'BK-1003'), // Booked by Priya (< 2h from now)
        makeSlot(in5h, 60, null), // Same time as OF-1 for overlap testing!
        makeSlot(in2d, 60, null),
        makeSlot(in4d, 60, null),
      ],
      ratings: [
        {
          bookingId: 'BK-SEED-R2',
          learnerId: 'mem-1',
          score: 5,
          createdAt: now - 4 * DAY_MS,
        },
      ],
      createdAt: now - 6 * DAY_MS,
    },
    {
      id: 'OF-3',
      title: 'Python Pandas & Exploratory Data Analysis',
      description:
        'Clean messy CSV datasets, handle missing values, and build fast summary tables in Pandas.',
      mentorId: 'mem-3',
      category: 'Data & AI',
      level: 'Intermediate',
      duration: 60,
      creditCost: 4,
      slots: [
        makeSlot(in1d10h, 60, null), // Overlaps OF-1 in1d10h
        makeSlot(in2d3h, 60, null),
        makeSlot(in5d, 60, null),
      ],
      ratings: [
        {
          bookingId: 'BK-SEED-R3',
          learnerId: 'mem-6',
          score: 4,
          createdAt: now - 2 * DAY_MS,
        },
      ],
      createdAt: now - 5 * DAY_MS,
    },
    {
      id: 'OF-4',
      title: 'Acoustic Guitar Fingerpicking Essentials',
      description:
        'Master steady thumb basslines and basic Travis picking patterns on acoustic guitar.',
      mentorId: 'mem-3',
      category: 'Music',
      level: 'Beginner',
      duration: 30,
      creditCost: 2,
      slots: [
        makeSlot(in5h, 30, null),
        makeSlot(in1d12h, 30, 'BK-1004'), // Taken by Rohan
        makeSlot(in3d4h, 30, null),
      ],
      ratings: [],
      createdAt: now - 4 * DAY_MS,
    },
    {
      id: 'OF-5',
      title: 'Applied Probability & Bayes Theorem Clinic',
      description:
        'Work through conditional probability, Bayesian updating, and exam-style problem sets.',
      mentorId: 'mem-6',
      category: 'Math & Science',
      level: 'Intermediate',
      duration: 60,
      creditCost: 2,
      slots: [
        makeSlot(completed2dAgo, 60, 'BK-1001'), // Completed by Rohan 2 days ago
        makeSlot(in2d, 60, null),
        makeSlot(in4d, 60, null),
        makeSlot(in6d, 60, null),
      ],
      ratings: [
        {
          bookingId: 'BK-1001',
          learnerId: 'mem-5',
          score: 5,
          comment: 'Made Bayes theorem click immediately!',
          createdAt: now - 1 * DAY_MS,
        },
      ],
      createdAt: now - 6 * DAY_MS,
    },
    {
      id: 'OF-6',
      title: 'TypeScript Generics & Type Narrowing',
      description:
        'Level up from basic interfaces to discriminated unions, mapped types, and strict inference.',
      mentorId: 'mem-1',
      category: 'Programming',
      level: 'Advanced',
      duration: 60,
      creditCost: 5,
      slots: [
        makeSlot(in1d12h, 60, null),
        makeSlot(in2d3h, 60, null),
        makeSlot(in5d, 60, null),
      ],
      ratings: [
        {
          bookingId: 'BK-SEED-R4',
          learnerId: 'mem-5',
          score: 5,
          createdAt: now - 3 * DAY_MS,
        },
      ],
      createdAt: now - 5 * DAY_MS,
    },
    {
      id: 'OF-7',
      title: 'Conversational Spanish for Travel & Campus',
      description:
        'Practice everyday introductions, ordering food, and asking directions with live feedback.',
      mentorId: 'mem-2',
      category: 'Languages',
      level: 'Beginner',
      duration: 30,
      creditCost: 1,
      slots: [
        makeSlot(in5h, 30, null),
        makeSlot(in2d, 30, 'BK-1005'), // Taken by Rohan
        makeSlot(in3d, 30, null),
        makeSlot(in6d, 30, null),
      ],
      ratings: [
        {
          bookingId: 'BK-SEED-R5',
          learnerId: 'mem-4',
          score: 4,
          createdAt: now - 2 * DAY_MS,
        },
      ],
      createdAt: now - 4 * DAY_MS,
    },
    {
      id: 'OF-8',
      title: 'Technical Pitch & Slide Storytelling',
      description:
        'Structure hackathon demos and capstone presentations so judges remember your core insight.',
      mentorId: 'mem-6',
      category: 'Communication',
      level: 'Intermediate',
      duration: 30,
      creditCost: 2,
      slots: [
        makeSlot(in1d10h, 30, null),
        makeSlot(in3d4h, 30, null),
        makeSlot(in5d, 30, null),
      ],
      ratings: [
        {
          bookingId: 'BK-SEED-R6',
          learnerId: 'mem-2',
          score: 5,
          createdAt: now - 3 * DAY_MS,
        },
      ],
      createdAt: now - 4 * DAY_MS,
    },
    {
      id: 'OF-9',
      title: 'Embedded C & Microcontroller Interrupts',
      description:
        'Debug timer interrupts, UART buffers, and volatile memory pitfalls on ARM Cortex-M.',
      mentorId: 'mem-5',
      category: 'Programming',
      level: 'Advanced',
      duration: 60,
      creditCost: 5,
      slots: [
        makeSlot(in2d, 60, null),
        makeSlot(in4d, 60, null),
      ],
      ratings: [],
      createdAt: now - 3 * DAY_MS,
    },
    {
      id: 'OF-10',
      title: 'SQL Window Functions & Query Tuning',
      description:
        'Write RANK, LAG, and running totals cleanly and inspect query plans for bottlenecks.',
      mentorId: 'mem-3',
      category: 'Data & AI',
      level: 'Intermediate',
      duration: 30,
      creditCost: 3,
      slots: [
        makeSlot(in5h, 30, null),
        makeSlot(in2d3h, 30, null),
        makeSlot(in4d, 30, null),
      ],
      ratings: [
        {
          bookingId: 'BK-SEED-R7',
          learnerId: 'mem-1',
          score: 5,
          createdAt: now - 2 * DAY_MS,
        },
      ],
      createdAt: now - 4 * DAY_MS,
    },
    {
      id: 'OF-11',
      title: 'UI Micro-Interactions & Motion Principles',
      description:
        'Design purposeful transitions, easing curves, and hover states without hurting usability.',
      mentorId: 'mem-2',
      category: 'Design',
      level: 'Intermediate',
      duration: 30,
      creditCost: 2,
      slots: [
        makeSlot(in1d10h, 30, null),
        makeSlot(in3d, 30, null),
      ],
      ratings: [
        {
          bookingId: 'BK-SEED-R8',
          learnerId: 'mem-3',
          score: 4,
          createdAt: now - 2 * DAY_MS,
        },
      ],
      createdAt: now - 3 * DAY_MS,
    },
    {
      id: 'OF-12',
      title: 'Linear Algebra: Eigenvalues Visualized',
      description:
        'Build intuition for transformations, eigenvectors, and SVD with geometric examples.',
      mentorId: 'mem-6',
      category: 'Math & Science',
      level: 'Beginner',
      duration: 60,
      creditCost: 3,
      slots: [
        makeSlot(in1d12h, 60, null),
        makeSlot(in3d4h, 60, null),
        makeSlot(in6d, 60, null),
      ],
      ratings: [],
      createdAt: now - 3 * DAY_MS,
    },
    {
      id: 'OF-13',
      title: 'Portfolio Critique & Case Study Writing',
      description:
        'Turn raw project screenshots into crisp problem-process-outcome narratives for recruiters.',
      mentorId: 'mem-4',
      category: 'Communication',
      level: 'Beginner',
      duration: 30,
      creditCost: 2,
      slots: [
        makeSlot(in5h, 30, null),
        makeSlot(in2d, 30, null),
        makeSlot(in5d, 30, null),
      ],
      ratings: [
        {
          bookingId: 'BK-SEED-R9',
          learnerId: 'mem-5',
          score: 5,
          createdAt: now - 1 * DAY_MS,
        },
      ],
      createdAt: now - 2 * DAY_MS,
    },
    {
      id: 'OF-14',
      title: 'Mock Technical & DSA Interviews',
      description:
        'Timed 30-minute coding interview simulation with structured feedback on communication.',
      mentorId: 'mem-1',
      category: 'Programming',
      level: 'Advanced',
      duration: 30,
      creditCost: 2,
      slots: [
        // Only one future slot, already booked -> Fully Booked offer!
        makeSlot(in3d, 30, 'BK-1006'),
      ],
      ratings: [
        {
          bookingId: 'BK-SEED-R10',
          learnerId: 'mem-4',
          score: 5,
          createdAt: now - 1 * DAY_MS,
        },
      ],
      createdAt: now - 2 * DAY_MS,
    },
  ];

  // Seed bookings that reconcile 100% with every ledger entry and slot
  const bookings: Booking[] = [
    {
      id: 'BK-1006',
      offerId: 'OF-14',
      slotId: offers[13].slots[0].id,
      learnerId: 'mem-5',
      mentorId: 'mem-1',
      skillTitle: offers[13].title,
      category: offers[13].category,
      level: offers[13].level,
      duration: offers[13].duration,
      startTime: offers[13].slots[0].startTime,
      endTime: offers[13].slots[0].endTime,
      creditCost: 2,
      status: 'Booked',
      bookedAt: now - 4 * HOUR_MS,
    },
    {
      id: 'BK-1005',
      offerId: 'OF-7',
      slotId: offers[6].slots[1].id,
      learnerId: 'mem-5',
      mentorId: 'mem-2',
      skillTitle: offers[6].title,
      category: offers[6].category,
      level: offers[6].level,
      duration: offers[6].duration,
      startTime: offers[6].slots[1].startTime,
      endTime: offers[6].slots[1].endTime,
      creditCost: 1,
      status: 'Booked',
      bookedAt: now - 6 * HOUR_MS,
    },
    {
      id: 'BK-1004',
      offerId: 'OF-4',
      slotId: offers[3].slots[1].id,
      learnerId: 'mem-5',
      mentorId: 'mem-3',
      skillTitle: offers[3].title,
      category: offers[3].category,
      level: offers[3].level,
      duration: offers[3].duration,
      startTime: offers[3].slots[1].startTime,
      endTime: offers[3].slots[1].endTime,
      creditCost: 2,
      status: 'Booked',
      bookedAt: now - 8 * HOUR_MS,
    },
    {
      id: 'BK-1003',
      offerId: 'OF-2',
      slotId: offers[1].slots[0].id,
      learnerId: 'mem-2',
      mentorId: 'mem-4',
      skillTitle: offers[1].title,
      category: offers[1].category,
      level: offers[1].level,
      duration: offers[1].duration,
      startTime: offers[1].slots[0].startTime,
      endTime: offers[1].slots[0].endTime,
      creditCost: 3,
      status: 'Booked',
      bookedAt: now - 10 * HOUR_MS,
    },
    {
      id: 'BK-1002',
      offerId: 'OF-1',
      slotId: offers[0].slots[1].id,
      learnerId: 'mem-2',
      mentorId: 'mem-1',
      skillTitle: offers[0].title,
      category: offers[0].category,
      level: offers[0].level,
      duration: offers[0].duration,
      startTime: offers[0].slots[1].startTime,
      endTime: offers[0].slots[1].endTime,
      creditCost: 3,
      status: 'Booked',
      bookedAt: now - 12 * HOUR_MS,
    },
    {
      id: 'BK-1001',
      offerId: 'OF-5',
      slotId: offers[4].slots[0].id,
      learnerId: 'mem-5',
      mentorId: 'mem-6',
      skillTitle: offers[4].title,
      category: offers[4].category,
      level: offers[4].level,
      duration: offers[4].duration,
      startTime: offers[4].slots[0].startTime,
      endTime: offers[4].slots[0].endTime,
      creditCost: 2,
      status: 'Completed',
      bookedAt: now - 3 * DAY_MS,
      completedAt: completed2dAgo + HOUR_MS,
      rating: 5,
      ratingComment: 'Made Bayes theorem click immediately!',
      ratedAt: now - 1 * DAY_MS,
    },
  ];

  const ledger: LedgerEntry[] = [
    {
      id: 'LED-1007',
      memberId: 'mem-5',
      type: 'booking',
      amount: -2,
      bookingId: 'BK-1006',
      offerId: 'OF-14',
      skillTitle: offers[13].title,
      description: 'Booked "Mock Technical & DSA Interviews" with Aarav Mehta',
      createdAt: now - 4 * HOUR_MS,
    },
    {
      id: 'LED-1006',
      memberId: 'mem-5',
      type: 'booking',
      amount: -1,
      bookingId: 'BK-1005',
      offerId: 'OF-7',
      skillTitle: offers[6].title,
      description: 'Booked "Conversational Spanish for Travel & Campus" with Priya Nair',
      createdAt: now - 6 * HOUR_MS,
    },
    {
      id: 'LED-1005',
      memberId: 'mem-5',
      type: 'booking',
      amount: -2,
      bookingId: 'BK-1004',
      offerId: 'OF-4',
      skillTitle: offers[3].title,
      description: 'Booked "Acoustic Guitar Fingerpicking Essentials" with Kabir Sharma',
      createdAt: now - 8 * HOUR_MS,
    },
    {
      id: 'LED-1004',
      memberId: 'mem-2',
      type: 'booking',
      amount: -3,
      bookingId: 'BK-1003',
      offerId: 'OF-2',
      skillTitle: offers[1].title,
      description: 'Booked "Figma Auto-Layout & Design Systems" with Ananya Verma',
      createdAt: now - 10 * HOUR_MS,
    },
    {
      id: 'LED-1003',
      memberId: 'mem-2',
      type: 'booking',
      amount: -3,
      bookingId: 'BK-1002',
      offerId: 'OF-1',
      skillTitle: offers[0].title,
      description: 'Booked "React Hooks & State Architecture" with Aarav Mehta',
      createdAt: now - 12 * HOUR_MS,
    },
    {
      id: 'LED-1002',
      memberId: 'mem-6',
      type: 'earning',
      amount: 2,
      bookingId: 'BK-1001',
      offerId: 'OF-5',
      skillTitle: offers[4].title,
      description: 'Taught "Applied Probability & Bayes Theorem Clinic" to Rohan Das',
      createdAt: completed2dAgo + HOUR_MS,
    },
    {
      id: 'LED-1001',
      memberId: 'mem-5',
      type: 'booking',
      amount: -2,
      bookingId: 'BK-1001',
      offerId: 'OF-5',
      skillTitle: offers[4].title,
      description: 'Booked "Applied Probability & Bayes Theorem Clinic" with Meera Iyer',
      createdAt: now - 3 * DAY_MS,
    },
  ];

  return {
    version: 1,
    activeMemberId: 'mem-1', // Aarav Mehta starts with 10 credits and 0 bookings
    members,
    offers,
    bookings,
    ledger,
    nextBookingSeq: 1007,
    nextOfferSeq: 15,
    nextLedgerSeq: 1008,
    nextSlotSeq: slotSeq,
  };
}
