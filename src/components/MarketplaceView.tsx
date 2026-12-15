import React, { useMemo, useState } from 'react';
import {
  Award,
  Calendar,
  Clock,
  Coins,
  FilterX,
  Search,
  Sparkles,
  Star,
  UserCheck,
} from 'lucide-react';
import { CATEGORIES, LEVELS, MAX_ACTIVE_BOOKINGS, ROLL_NUMBER, STARTING_CREDITS } from '../config';
import {
  getMemberById,
  getMentorLeaderboard,
  getOfferAverageRating,
  getOpenSlots,
  getRecommendedOffers,
  isOfferFullyBooked,
} from '../domain/skillSwapEngine';
import type { AppState, SkillOffer } from '../types';
import { getInitials } from '../utils/format';

type SortOption =
  | 'rating_desc'
  | 'rating_asc'
  | 'credits_asc'
  | 'credits_desc';

interface MarketplaceViewProps {
  state: AppState;
  onSelectOfferForBooking: (offer: SkillOffer) => void;
  onNotifyError: (msg: string) => void;
}

export const MarketplaceView: React.FC<MarketplaceViewProps> = ({
  state,
  onSelectOfferForBooking,
  onNotifyError,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [levelFilter, setLevelFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('rating_desc');

  const now = Date.now();
  const activeMember = getMemberById(state, state.activeMemberId);

  const recommendedOffers = useMemo(
    () => getRecommendedOffers(state, state.activeMemberId, now),
    [state, now],
  );

  const leaderboard = useMemo(() => getMentorLeaderboard(state), [state]);

  const filteredOffers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return state.offers
      .filter((offer) => {
        const mentor = getMemberById(state, offer.mentorId);
        const matchesSearch =
          !q ||
          offer.title.toLowerCase().includes(q) ||
          (mentor?.name.toLowerCase().includes(q) ?? false);
        const matchesCategory = categoryFilter === 'ALL' || offer.category === categoryFilter;
        const matchesLevel = levelFilter === 'ALL' || offer.level === levelFilter;
        return matchesSearch && matchesCategory && matchesLevel;
      })
      .sort((a, b) => {
        const ratingA = getOfferAverageRating(a).average ?? -1;
        const ratingB = getOfferAverageRating(b).average ?? -1;

        switch (sortBy) {
          case 'credits_asc':
            return a.creditCost - b.creditCost || ratingB - ratingA;
          case 'credits_desc':
            return b.creditCost - a.creditCost || ratingB - ratingA;
          case 'rating_asc': {
            const rA = getOfferAverageRating(a).average ?? 999;
            const rB = getOfferAverageRating(b).average ?? 999;
            return rA - rB || a.creditCost - b.creditCost;
          }
          case 'rating_desc':
          default:
            return ratingB - ratingA || a.creditCost - b.creditCost;
        }
      });
  }, [state.offers, state.members, searchQuery, categoryFilter, levelFilter, sortBy]);

  const clearFilters = () => {
    setSearchQuery('');
    setCategoryFilter('ALL');
    setLevelFilter('ALL');
    setSortBy('rating_desc');
  };

  const handleOfferClick = (offer: SkillOffer) => {
    if (offer.mentorId === state.activeMemberId) {
      onNotifyError('Self-booking blocked: You cannot book your own skill offer.');
      return;
    }
    if (isOfferFullyBooked(offer, now)) {
      onNotifyError(`"${offer.title}" is Fully Booked and has no open slots available.`);
      return;
    }
    onSelectOfferForBooking(offer);
  };

  return (
    <div>
      {/* Landing Hero Banner with Roll Number */}
      <section className="hero-banner" aria-label="SkillSwap overview">
        <div>
          <div className="hero-eyebrow">
            <Sparkles size={14} />
            <span>Peer Skill Exchange &amp; Time-Credit Platform</span>
            <span className="mono" style={{ borderLeft: '1px solid rgba(255,255,255,0.35)', paddingLeft: 8 }}>
              Roll No: {ROLL_NUMBER}
            </span>
          </div>
          <h2 className="hero-title">Teach what you know. Learn what you need.</h2>
          <p className="hero-desc">
            Every student starts with {STARTING_CREDITS} time credits. Book 1-on-1 peer sessions,
            earn credits by mentoring others, and manage bookings with transparent ledger integrity.
          </p>
        </div>

        <div className="hero-rules-grid">
          <div className="hero-stat">
            <div className="hero-stat-value">{STARTING_CREDITS} Credits</div>
            <div className="hero-stat-label">Starting balance per member</div>
          </div>
          <div className="hero-stat">
            <div className="hero-stat-value">Max {MAX_ACTIVE_BOOKINGS}</div>
            <div className="hero-stat-label">Active bookings at a time</div>
          </div>
          <div className="hero-stat">
            <div className="hero-stat-value">2-Hr Rule</div>
            <div className="hero-stat-label">100% refund &ge;2h, 50% &lt;2h</div>
          </div>
        </div>
      </section>

      {/* Recommended For You (Optional Enhancement) */}
      {recommendedOffers.length > 0 && (
        <section className="recommended-strip" aria-label="Recommended for you">
          <div className="section-header" style={{ marginBottom: 10 }}>
            <div>
              <h3 className="section-title" style={{ fontSize: '0.98rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Sparkles size={16} color="var(--primary)" />
                Recommended for {activeMember?.name}
              </h3>
              <p className="section-subtitle">
                Picked from categories you&apos;ve booked before or top-rated open sessions
              </p>
            </div>
          </div>
          <div className="recommended-grid">
            {recommendedOffers.map((offer) => {
              const mentor = getMemberById(state, offer.mentorId);
              const { average } = getOfferAverageRating(offer);
              const openCount = getOpenSlots(offer, now).length;
              return (
                <div key={offer.id} className="recommended-item">
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                      <span className="badge badge-primary">{offer.category}</span>
                      <span className="badge badge-neutral">{offer.creditCost} cr</span>
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem', marginTop: 6 }}>{offer.title}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-soft)', marginTop: 2 }}>
                      with {mentor?.name} &middot; {openCount} open {openCount === 1 ? 'slot' : 'slots'}
                      {average !== null ? ` · ★ ${average.toFixed(1)}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleOfferClick(offer)}
                  >
                    Quick Book
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Search, Filters & Sorting */}
      <div className="section-header">
        <div>
          <h2 className="section-title">Skill Marketplace</h2>
          <p className="section-subtitle">
            Showing {filteredOffers.length} of {state.offers.length} peer skill offers
          </p>
        </div>
      </div>

      <div className="filters-bar" role="search" aria-label="Filter skill offers">
        <div className="field-group">
          <label htmlFor="marketplace-search" className="field-label">
            Search by skill title or mentor
          </label>
          <div className="input-with-icon">
            <Search size={15} />
            <input
              id="marketplace-search"
              type="text"
              className="input"
              placeholder="e.g. React, Guitar, Aarav..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="field-group">
          <label htmlFor="category-filter" className="field-label">
            Category
          </label>
          <select
            id="category-filter"
            className="select"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="ALL">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="field-group">
          <label htmlFor="level-filter" className="field-label">
            Level
          </label>
          <select
            id="level-filter"
            className="select"
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
          >
            <option value="ALL">All Levels</option>
            {LEVELS.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl}
              </option>
            ))}
          </select>
        </div>

        <div className="field-group">
          <label htmlFor="sort-select" className="field-label">
            Sort By
          </label>
          <select
            id="sort-select"
            className="select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
          >
            <option value="rating_desc">Rating: Highest First</option>
            <option value="rating_asc">Rating: Lowest First</option>
            <option value="credits_asc">Credits: Low to High</option>
            <option value="credits_desc">Credits: High to Low</option>
          </select>
        </div>
      </div>

      {/* Offer Grid */}
      {filteredOffers.length === 0 ? (
        <div className="empty-state">
          <FilterX size={32} style={{ opacity: 0.6 }} />
          <h3>No matching skill offers</h3>
          <p>Try adjusting your search query, category, or level filters.</p>
          <button type="button" className="btn btn-primary btn-sm" onClick={clearFilters}>
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="offers-grid">
          {filteredOffers.map((offer) => {
            const mentor = getMemberById(state, offer.mentorId);
            const openSlots = getOpenSlots(offer, now);
            const fullyBooked = openSlots.length === 0;
            const isOwn = offer.mentorId === state.activeMemberId;
            const { average, count } = getOfferAverageRating(offer);

            return (
              <article
                key={offer.id}
                className={`card offer-card ${fullyBooked ? 'fully-booked' : ''}`}
              >
                <div>
                  <div className="offer-meta-row">
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <span className="badge badge-primary">{offer.category}</span>
                      <span className="badge badge-neutral">{offer.level}</span>
                    </div>
                    {fullyBooked ? (
                      <span className="badge badge-danger">Fully Booked</span>
                    ) : (
                      <span className="badge badge-success">
                        {openSlots.length} open {openSlots.length === 1 ? 'slot' : 'slots'}
                      </span>
                    )}
                  </div>

                  <h3 className="offer-title">{offer.title}</h3>
                  <p className="offer-desc">{offer.description}</p>
                </div>

                <div>
                  <div className="offer-details-row" style={{ marginBottom: 12 }}>
                    <span className="offer-detail-item">
                      <Clock size={14} />
                      {offer.duration} min
                    </span>
                    <span className="offer-detail-item">
                      <Coins size={14} />
                      <strong>{offer.creditCost}</strong> credit{offer.creditCost === 1 ? '' : 's'}
                    </span>
                    <span className="offer-detail-item">
                      <Star size={14} fill={average !== null ? '#f59e0b' : 'none'} color={average !== null ? '#f59e0b' : 'currentColor'} />
                      {average !== null ? (
                        <span>
                          <strong>{average.toFixed(1)}</strong> ({count})
                        </span>
                      ) : (
                        <span>No ratings yet</span>
                      )}
                    </span>
                  </div>

                  <div className="offer-footer">
                    <div className="mentor-line">
                      <span
                        className="member-avatar"
                        style={{
                          backgroundColor: mentor?.avatarColor ?? '#4f46e5',
                          width: 26,
                          height: 26,
                          fontSize: '0.7rem',
                        }}
                      >
                        {mentor ? getInitials(mentor.name) : '?'}
                      </span>
                      <span>
                        {mentor?.name ?? 'Unknown'}
                        {isOwn && (
                          <span className="badge badge-warning" style={{ marginLeft: 6 }}>
                            You
                          </span>
                        )}
                      </span>
                    </div>

                    {fullyBooked ? (
                      <button type="button" className="btn btn-secondary btn-sm" disabled>
                        Fully Booked
                      </button>
                    ) : isOwn ? (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleOfferClick(offer)}
                      >
                        <UserCheck size={14} />
                        Your Offer
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleOfferClick(offer)}
                      >
                        <Calendar size={14} />
                        Book Slot
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Top Mentors Leaderboard (Optional Enhancement) */}
      <section className="card" style={{ marginTop: 26 }} aria-label="Top mentors leaderboard">
        <div className="section-header">
          <div>
            <h3 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Award size={18} color="var(--warning)" />
              Top Mentors Leaderboard
            </h3>
            <p className="section-subtitle">
              Ranked by completed teaching sessions and average learner rating
            </p>
          </div>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Mentor</th>
                <th>Major</th>
                <th>Offers</th>
                <th>Completed Sessions</th>
                <th>Avg Rating</th>
              </tr>
            </thead>
            <tbody>
              {leaderboard.map((row, idx) => (
                <tr key={row.mentor.id}>
                  <td className="mono">#{idx + 1}</td>
                  <td>
                    <div className="mentor-line">
                      <span
                        className="member-avatar"
                        style={{ backgroundColor: row.mentor.avatarColor, width: 24, height: 24, fontSize: '0.68rem' }}
                      >
                        {getInitials(row.mentor.name)}
                      </span>
                      <span>{row.mentor.name}</span>
                    </div>
                  </td>
                  <td>{row.mentor.major}</td>
                  <td>{row.activeOffers}</td>
                  <td>
                    <strong>{row.completedSessions}</strong>
                  </td>
                  <td>
                    {row.averageRating !== null
                      ? `★ ${row.averageRating.toFixed(1)} (${row.ratingCount})`
                      : 'No ratings'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
