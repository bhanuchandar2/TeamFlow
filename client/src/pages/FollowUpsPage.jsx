import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, CheckCircle2, History, Plus } from 'lucide-react';
import api from '../services/api.js';
import Modal from '../components/common/Modal.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import FollowUpModal from '../components/followups/FollowUpModal.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import EmptyState from '../components/common/EmptyState.jsx';
import { formatKolkataDateTime } from '../utils/formatters.js';

const FILTER_TABS = [
  { key: 'pending', label: 'All Pending' },
  { key: 'due_soon', label: 'Due Soon (24h)' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'completed', label: 'Completed' },
  { key: 'all', label: 'All' }
];

export default function FollowUpsPage() {
  const [followUps, setFollowUps] = useState([]);
  const [filter, setFilter] = useState('pending');
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(null);
  const [outcome, setOutcome] = useState('');
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [editingFollowUp, setEditingFollowUp] = useState(null);
  const [historyTarget, setHistoryTarget] = useState(null);

  const loadFollowUps = async () => {
    setLoading(true);
    try {
      const res = await api.get('/interactions/follow-ups', { params: { status: filter } });
      setFollowUps(res.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFollowUps();
  }, [filter]);

  const handleComplete = async (e) => {
    e.preventDefault();
    await api.patch(`/interactions/${completing._id}/complete-followup`, { followUpOutcome: outcome });
    setCompleting(null);
    setOutcome('');
    loadFollowUps();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Follow-up Scheduling & Reminders</h1>
          <p className="text-xs text-slate-500">
            Schedule exact follow-up dates & times (Asia/Kolkata IST), reschedule, and track history
          </p>
        </div>
        <button
          onClick={() => {
            setEditingFollowUp(null);
            setScheduleOpen(true);
          }}
          className="btn-primary"
        >
          <Plus className="h-4 w-4" /> Schedule Follow-up
        </button>
      </div>

      <div className="flex flex-wrap rounded-lg border border-slate-200 bg-white p-1 text-xs font-medium w-fit">
        {FILTER_TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setFilter(t.key)}
            className={`rounded-md px-3 py-1.5 ${
              filter === t.key ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : followUps.length === 0 ? (
        <EmptyState title="No follow-ups" description="No follow-ups match the selected filter." />
      ) : (
        <div className="space-y-3">
          {followUps.map((f) => {
            const target = f.lead || f.customer;
            const isLate = f.followUpStatus === 'Overdue';
            const isDueSoon = f.followUpStatus === 'Due Soon';
            return (
              <div
                key={f._id}
                className={`card p-4 flex flex-wrap items-center justify-between gap-4 ${
                  isLate
                    ? 'border-rose-300 bg-rose-50/50'
                    : isDueSoon
                    ? 'border-amber-300 bg-amber-50/40'
                    : ''
                }`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {f.lead ? (
                      <Link to={`/leads/${f.lead._id}`} className="text-sm font-bold text-indigo-600 hover:underline">
                        {target?.contactName}
                      </Link>
                    ) : (
                      <span className="text-sm font-bold text-slate-900">{target?.contactName || 'Client'}</span>
                    )}
                    {target?.companyName && <span className="text-xs text-slate-500">{target.companyName}</span>}
                    <StatusBadge value={f.followUpType || 'Call'} />
                    <StatusBadge value={f.followUpStatus} />
                    {isLate && f.overdueLabel && (
                      <span className="text-xs font-semibold text-rose-700">({f.overdueLabel})</span>
                    )}
                  </div>
                  <p className="text-xs text-slate-700">{f.followUpNotes || f.summary}</p>
                  <p className="text-[11px] text-slate-500">
                    Scheduled: <strong className="text-slate-700">{formatKolkataDateTime(f.nextFollowUpDate)}</strong> · Assigned to:{' '}
                    {f.personResponsible?.name}
                  </p>
                  {f.followUpCompleted && f.followUpOutcome && (
                    <p className="text-xs text-emerald-700">Outcome: {f.followUpOutcome}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {f.followUpHistory?.length > 0 && (
                    <button
                      onClick={() => setHistoryTarget(f)}
                      className="btn-secondary text-xs px-3 py-1.5"
                    >
                      <History className="h-3.5 w-3.5" /> History ({f.followUpHistory.length})
                    </button>
                  )}
                  {!f.followUpCompleted && (
                    <>
                      <button
                        onClick={() => {
                          setEditingFollowUp(f);
                          setScheduleOpen(true);
                        }}
                        className="btn-secondary text-xs px-3 py-1.5"
                      >
                        <CalendarClock className="h-3.5 w-3.5" /> Reschedule
                      </button>
                      <button
                        onClick={() => {
                          setCompleting(f);
                          setOutcome('');
                        }}
                        className="btn-primary text-xs px-3 py-1.5"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Mark Complete
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <FollowUpModal
        open={scheduleOpen}
        onClose={() => {
          setScheduleOpen(false);
          setEditingFollowUp(null);
        }}
        existingFollowUp={editingFollowUp}
        onSaved={loadFollowUps}
      />

      <Modal open={Boolean(completing)} onClose={() => setCompleting(null)} title="Complete Follow-up">
        <form onSubmit={handleComplete} className="space-y-4">
          <p className="text-xs text-slate-600">
            Record the outcome of your follow-up with{' '}
            <strong>{completing?.lead?.contactName || completing?.customer?.contactName}</strong>.
          </p>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Outcome *</label>
            <textarea
              required
              rows={3}
              className="input-field"
              placeholder="e.g., Client confirmed scope, sending updated proposal..."
              value={outcome}
              onChange={(e) => setOutcome(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCompleting(null)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Outcome</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(historyTarget)} onClose={() => setHistoryTarget(null)} title="Follow-up History">
        <div className="space-y-2.5">
          {historyTarget?.followUpHistory?.map((h, i) => (
            <div key={i} className="rounded-lg border border-slate-200 p-3 text-xs space-y-1">
              <div className="flex items-center justify-between font-semibold text-slate-900">
                <span>{h.action} · {h.followUpType || 'Call'}</span>
                <span className="text-slate-400 font-normal">{formatKolkataDateTime(h.performedAt)}</span>
              </div>
              {h.scheduledAt && (
                <p className="text-indigo-600">Scheduled for: {formatKolkataDateTime(h.scheduledAt)}</p>
              )}
              {h.notes && <p className="text-slate-600">{h.notes}</p>}
              {h.performedBy?.name && <p className="text-slate-400">By {h.performedBy.name}</p>}
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
