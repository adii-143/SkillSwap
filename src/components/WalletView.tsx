import React from 'react';
import { CheckCircle2, Download, Receipt, Wallet as WalletIcon } from 'lucide-react';
import {
  getMemberBalance,
  getMemberById,
  getMemberLedger,
  getMemberLedgerSum,
} from '../domain/skillSwapEngine';
import type { AppState } from '../types';
import { formatDateTime } from '../utils/format';

interface WalletViewProps {
  state: AppState;
}

export const WalletView: React.FC<WalletViewProps> = ({ state }) => {
  const member = getMemberById(state, state.activeMemberId);
  const ledger = getMemberLedger(state, state.activeMemberId);
  const ledgerSum = getMemberLedgerSum(state, state.activeMemberId);
  const balance = getMemberBalance(state, state.activeMemberId);

  const totalEarned = ledger
    .filter((e) => e.type === 'earning')
    .reduce((sum, e) => sum + e.amount, 0);
  const totalSpent = ledger
    .filter((e) => e.type === 'booking')
    .reduce((sum, e) => sum + Math.abs(e.amount), 0);
  const totalRefunded = ledger
    .filter((e) => e.type === 'refund')
    .reduce((sum, e) => sum + e.amount, 0);

  const startingCredits = member?.startingCredits ?? 10;
  const isReconciled = startingCredits + ledgerSum === balance;

  const handleExportCsv = () => {
    const header = ['Ledger ID', 'Date', 'Type', 'Amount', 'Booking ID', 'Skill', 'Description'];
    const rows = ledger.map((entry) => [
      entry.id,
      new Date(entry.createdAt).toISOString(),
      entry.type,
      String(entry.amount),
      entry.bookingId,
      `"${entry.skillTitle.replace(/"/g, '""')}"`,
      `"${entry.description.replace(/"/g, '""')}"`,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `skillswap-ledger-${(member?.name ?? 'member').toLowerCase().replace(/\s+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="section-header">
        <div>
          <h2 className="section-title">Credit Wallet — {member?.name}</h2>
          <p className="section-subtitle">
            Every time-credit earned, spent, or refunded is recorded in your immutable ledger.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={handleExportCsv}
          disabled={ledger.length === 0}
        >
          <Download size={14} />
          Export Ledger CSV
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Current Balance</div>
          <div className="stat-value" style={{ color: 'var(--primary)' }}>
            {balance} credits
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Starting Credits</div>
          <div className="stat-value">{startingCredits}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Earned Teaching</div>
          <div className="stat-value" style={{ color: 'var(--success)' }}>
            +{totalEarned}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Spent / Refunded</div>
          <div className="stat-value">
            -{totalSpent} / +{totalRefunded}
          </div>
        </div>
      </div>

      <div className={`alert ${isReconciled ? 'alert-success' : 'alert-error'}`}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <CheckCircle2 size={18} />
          <span>
            <strong>Ledger Reconciliation:</strong> Starting Credits ({startingCredits}) + Net Ledger (
            {ledgerSum >= 0 ? `+${ledgerSum}` : ledgerSum}) = <strong>{balance} credits</strong>{' '}
            {isReconciled ? '(Verified)' : '(Mismatch)'}
          </span>
        </div>
      </div>

      <div className="card">
        <div className="section-header">
          <h3 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Receipt size={18} />
            Transaction Ledger ({ledger.length})
          </h3>
        </div>

        {ledger.length === 0 ? (
          <div className="empty-state">
            <WalletIcon size={32} style={{ opacity: 0.6 }} />
            <h3>No transactions yet</h3>
            <p>
              You currently have all {startingCredits} starting credits. Book a skill or teach a
              session to see ledger entries appear here.
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date &amp; Time</th>
                  <th>Type</th>
                  <th>Session ID</th>
                  <th>Details</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {ledger.map((entry) => {
                  const badgeClass =
                    entry.type === 'earning'
                      ? 'badge-success'
                      : entry.type === 'refund'
                        ? 'badge-warning'
                        : 'badge-primary';
                  const typeLabel =
                    entry.type === 'earning'
                      ? 'Earning'
                      : entry.type === 'refund'
                        ? 'Refund'
                        : 'Booking';

                  return (
                    <tr key={entry.id}>
                      <td style={{ whiteSpace: 'nowrap' }}>{formatDateTime(entry.createdAt)}</td>
                      <td>
                        <span className={`badge ${badgeClass}`}>{typeLabel}</span>
                      </td>
                      <td className="mono">{entry.bookingId}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{entry.skillTitle}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-soft)' }}>
                          {entry.description}
                        </div>
                      </td>
                      <td
                        className="mono"
                        style={{
                          textAlign: 'right',
                          fontWeight: 700,
                          color:
                            entry.amount > 0
                              ? 'var(--success)'
                              : entry.amount < 0
                                ? 'var(--danger)'
                                : 'var(--text-muted)',
                        }}
                      >
                        {entry.amount > 0 ? `+${entry.amount}` : entry.amount} cr
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
