import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Target,
  FolderKanban,
  CheckSquare,
  DollarSign,
  AlertTriangle,
  Clock,
  PhoneCall,
  CalendarClock,
  CheckCircle2,
  Plus
} from 'lucide-react';
import api from '../services/api.js';
import StatCard from '../components/common/StatCard.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import Modal from '../components/common/Modal.jsx';
import FollowUpModal from '../components/followups/FollowUpModal.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import {
  formatCurrency,
  formatDate,
  formatKolkataDate,
  formatKolkataTime
} from '../utils/formatters.js';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [completing, setCompleting] = useState(null);
  const [outcome, setOutcome] = useState('');

  const loadDashboard = async () => {
    try {
      const res = await api.get('/dashboard');
      setData(res.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleComplete = async (e) => {
    e.preventDefault();
    await api.patch(`/interactions/${completing._id}/complete-followup`, { followUpOutcome: outcome });
    setCompleting(null);
    setOutcome('');
    loadDashboard();
  };

  if (loading) return <LoadingSpinner text="Loading dashboard..." />;
  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-xs text-slate-500">Live summary calculated from stored TeamFlow records (IST / Asia/Kolkata)</p>
        </div>
        <button
          onClick={() => {
            setRescheduleTarget(null);
            setScheduleOpen(true);
          }}
          className="btn-primary text-xs"
        >
          <Plus className="h-4 w-4" /> Schedule Follow-up
        </button>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Active Leads"
          value={data.leads.total}
          subtitle={`${data.leads.convertedCount ?? data.leads.byStatus['Converted'] ?? 0} converted · ${data.leads.byStatus['New Lead'] || 0} new`}
          icon={Target}
          color="indigo"
        />
        <StatCard
          title="Active Projects"
          value={data.projects.activeCount}
          subtitle={`${data.projects.total} total · ${data.customersCount} customers`}
          icon={FolderKanban}
          color="sky"
        />
        <StatCard
          title="Tasks"
          value={data.tasks.total}
          subtitle={`${data.tasks.overdueCount} overdue · ${data.tasks.byStatus['Blocked'] || 0} blocked`}
          icon={CheckSquare}
          color={data.tasks.overdueCount > 0 ? 'rose' : 'emerald'}
        />
        {data.financials ? (
          <StatCard
            title="Recorded Revenue"
            value={formatCurrency(data.financials.totalRecordedRevenue)}
            subtitle={`Received ${formatCurrency(data.financials.receivedPayments)} · Due ${formatCurrency(
              data.financials.outstandingBalance
            )}`}
            icon={DollarSign}
            color="emerald"
          />
        ) : (
          <StatCard
            title="Follow-ups"
            value={data.followUps.upcomingCount + data.followUps.overdueCount}
            subtitle={`${data.followUps.overdueCount} overdue · ${data.followUps.dueSoonCount || 0} due in 24h`}
            icon={PhoneCall}
            color={data.followUps.overdueCount > 0 ? 'rose' : 'indigo'}
          />
        )}
      </div>

      {/* Dedicated Follow-up Sections: Upcoming & Overdue */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Upcoming Follow-ups */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <PhoneCall className="h-4 w-4 text-indigo-600" />
              <h2 className="text-sm font-semibold text-slate-900">
                Upcoming Follow-ups ({data.followUps.upcoming.length})
              </h2>
            </div>
            <Link to="/follow-ups" className="text-xs font-medium text-indigo-600 hover:underline">
              Manage all
            </Link>
          </div>
          <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
            {data.followUps.upcoming.map((f) => {
              const name = f.lead?.contactName || f.customer?.contactName || 'Client';
              const company = f.lead?.companyName || f.customer?.companyName;
              const fType = f.followUpType || 'Call';
              return (
                <div
                  key={f._id}
                  className={`rounded-lg border p-3 transition ${
                    f.isDueSoon
                      ? 'border-amber-300 bg-amber-50/70'
                      : 'border-slate-200 bg-slate-50/60'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        {f.lead ? (
                          <Link to={`/leads/${f.lead._id}`} className="text-sm font-semibold text-indigo-600 hover:underline">
                            {name}
                          </Link>
                        ) : (
                          <span className="text-sm font-semibold text-slate-900">{name}</span>
                        )}
                        {company && <span className="text-xs text-slate-500">· {company}</span>}
                        <StatusBadge value={fType} />
                        {f.isDueSoon && (
                          <span className="rounded-full bg-amber-200/80 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                            Due within 24h
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-600 line-clamp-2">{f.followUpNotes || f.summary}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-semibold text-slate-900">{formatKolkataDate(f.nextFollowUpDate)}</p>
                      <p className="text-[11px] font-medium text-indigo-600">{formatKolkataTime(f.nextFollowUpDate)} IST</p>
                    </div>
                  </div>
                </div>
              );
            })}
            {data.followUps.upcoming.length === 0 && (
              <p className="text-xs text-slate-500 py-6 text-center">No pending upcoming follow-ups.</p>
            )}
          </div>
        </div>

        {/* Overdue Follow-ups */}
        <div className="card border-rose-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-rose-600" />
              <h2 className="text-sm font-semibold text-rose-900">
                Overdue Follow-ups ({data.followUps.overdue.length})
              </h2>
            </div>
            <Link to="/follow-ups" className="text-xs font-medium text-rose-600 hover:underline">
              View all
            </Link>
          </div>
          <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
            {data.followUps.overdue.map((f) => {
              const name = f.lead?.contactName || f.customer?.contactName || 'Client';
              const fType = f.followUpType || 'Call';
              return (
                <div
                  key={f._id}
                  className="rounded-lg border border-rose-200 bg-rose-50/60 p-3 space-y-2"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        {f.lead ? (
                          <Link to={`/leads/${f.lead._id}`} className="text-sm font-semibold text-slate-900 hover:text-indigo-600 hover:underline">
                            {name}
                          </Link>
                        ) : (
                          <span className="text-sm font-semibold text-slate-900">{name}</span>
                        )}
                        <StatusBadge value={fType} />
                        <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                          {f.overdueLabel || 'Overdue'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-700 line-clamp-2">{f.followUpNotes || f.summary}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-semibold text-rose-700">{formatKolkataDate(f.nextFollowUpDate)}</p>
                      <p className="text-[11px] font-medium text-rose-600">{formatKolkataTime(f.nextFollowUpDate)} IST</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1 border-t border-rose-200/60">
                    <button
                      type="button"
                      onClick={() => {
                        setRescheduleTarget(f);
                        setScheduleOpen(true);
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <CalendarClock className="h-3.5 w-3.5" /> Reschedule
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCompleting(f);
                        setOutcome('');
                      }}
                      className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Mark as Completed
                    </button>
                  </div>
                </div>
              );
            })}
            {data.followUps.overdue.length === 0 && (
              <p className="text-xs text-slate-500 py-6 text-center">No overdue follow-ups. Great job!</p>
            )}
          </div>
        </div>
      </div>

      {/* Overdue Tasks, Approaching Project Deadlines & Recent Work Logs */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-rose-600" />
              <h2 className="text-sm font-semibold text-slate-900">Overdue Tasks</h2>
            </div>
            <Link to="/tasks" className="text-xs font-medium text-indigo-600 hover:underline">
              View all
            </Link>
          </div>
          <div className="space-y-2.5">
            {data.tasks.overdueList.map((t) => (
              <div key={t._id} className="flex items-center justify-between rounded-lg border border-rose-200 bg-rose-50/40 p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">
                    {t.taskId} · {t.title}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {t.project?.name} · {t.assignee?.name || 'Unassigned'}
                  </p>
                </div>
                <div className="ml-3 flex items-center gap-2 shrink-0">
                  <StatusBadge value={t.priority} />
                  <span className="text-xs font-medium text-rose-700">{formatDate(t.dueDate)}</span>
                </div>
              </div>
            ))}
            {data.tasks.overdueList.length === 0 && (
              <p className="text-xs text-slate-500 py-4 text-center">No overdue tasks right now.</p>
            )}
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-900">Approaching Project Deadlines</h2>
            <Link to="/projects" className="text-xs font-medium text-indigo-600 hover:underline">
              All projects
            </Link>
          </div>
          <div className="space-y-3">
            {data.projects.approachingDeadlines.map((p) => (
              <Link
                key={p._id}
                to={`/projects/${p._id}`}
                className="block rounded-lg border border-slate-100 p-3 hover:bg-slate-50 transition"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-900">
                    {p.projectId} · {p.name}
                  </p>
                  <StatusBadge value={p.status} />
                </div>
                <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                  <span>Progress: {p.progress}%</span>
                  <span>Due {formatDate(p.deadline)}</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-100">
                  <div className="h-1.5 rounded-full bg-indigo-600" style={{ width: `${p.progress}%` }} />
                </div>
              </Link>
            ))}
            {data.projects.approachingDeadlines.length === 0 && (
              <p className="text-xs text-slate-500 py-4 text-center">No project deadlines in the next 7 days.</p>
            )}
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-slate-600" />
              <h2 className="text-sm font-semibold text-slate-900">Recent Work Logs</h2>
            </div>
            <Link to="/work-logs" className="text-xs font-medium text-indigo-600 hover:underline">
              Log work
            </Link>
          </div>
          <div className="space-y-2.5">
            {data.recentWorkLogs.map((w) => (
              <div key={w._id} className="flex items-start justify-between rounded-lg border border-slate-100 p-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900">
                    {w.user?.name} · <span className="font-normal text-slate-500">{w.project?.name}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600 line-clamp-1">{w.workDescription}</p>
                </div>
                <div className="ml-3 text-right shrink-0">
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                    {w.hoursSpent}h
                  </span>
                  <p className="mt-1 text-[10px] text-slate-400">{formatDate(w.date)}</p>
                </div>
              </div>
            ))}
            {data.recentWorkLogs.length === 0 && (
              <p className="text-xs text-slate-500 py-4 text-center">No work logs submitted yet.</p>
            )}
          </div>
        </div>
      </div>

      {/* Schedule / Reschedule Follow-up Modal */}
      <FollowUpModal
        open={scheduleOpen}
        onClose={() => {
          setScheduleOpen(false);
          setRescheduleTarget(null);
        }}
        existingFollowUp={rescheduleTarget}
        onSaved={loadDashboard}
      />

      {/* Complete Follow-up Modal */}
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
              placeholder="e.g., Spoke with client, agreed to next steps..."
              value={outcome}
              onChange={(e) => setOutcome(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCompleting(null)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Mark as Completed
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
