import React from 'react';

const COLOR_MAP = {
  // Lead statuses
  'New Lead': 'bg-slate-100 text-slate-700',
  Contacted: 'bg-sky-100 text-sky-700',
  Interested: 'bg-indigo-100 text-indigo-700',
  'Follow Up': 'bg-amber-100 text-amber-800',
  Negotiation: 'bg-emerald-100 text-emerald-800',
  // Project statuses
  'Not Started': 'bg-slate-100 text-slate-700',
  Planning: 'bg-sky-100 text-sky-700',
  'In Progress': 'bg-indigo-100 text-indigo-700',
  'On Hold': 'bg-amber-100 text-amber-800',
  'Under Review': 'bg-purple-100 text-purple-700',
  Completed: 'bg-emerald-100 text-emerald-800',
  Cancelled: 'bg-rose-100 text-rose-700',
  // Task statuses
  'To Do': 'bg-slate-100 text-slate-700',
  'In Review': 'bg-purple-100 text-purple-700',
  Blocked: 'bg-rose-100 text-rose-700 font-semibold',
  // Priorities
  Low: 'bg-slate-100 text-slate-600',
  Medium: 'bg-sky-100 text-sky-700',
  High: 'bg-orange-100 text-orange-700',
  Urgent: 'bg-rose-100 text-rose-700 font-semibold',
  // Proposals
  Draft: 'bg-slate-100 text-slate-700',
  Sent: 'bg-sky-100 text-sky-700',
  Accepted: 'bg-emerald-100 text-emerald-800',
  Rejected: 'bg-rose-100 text-rose-700',
  Expired: 'bg-amber-100 text-amber-800',
  // Payments
  Pending: 'bg-amber-100 text-amber-800',
  'Partially Paid': 'bg-sky-100 text-sky-700',
  Paid: 'bg-emerald-100 text-emerald-800',
  // Follow-up statuses & types
  Upcoming: 'bg-indigo-100 text-indigo-700',
  'Due Soon': 'bg-amber-100 text-amber-800 font-semibold',
  Overdue: 'bg-rose-100 text-rose-700 font-semibold',
  Call: 'bg-sky-100 text-sky-700',
  WhatsApp: 'bg-emerald-100 text-emerald-700',
  Email: 'bg-indigo-100 text-indigo-700',
  Meeting: 'bg-violet-100 text-violet-700'
};

export default function StatusBadge({ value }) {
  const cls = COLOR_MAP[value] || 'bg-slate-100 text-slate-700';
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${cls}`}>
      {value}
    </span>
  );
}
