import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, CalendarClock, CheckCircle2, MessageSquarePlus } from 'lucide-react';
import api from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import Modal from '../components/common/Modal.jsx';
import FollowUpModal from '../components/followups/FollowUpModal.jsx';
import LoadingSpinner from '../components/common/LoadingSpinner.jsx';
import {
  formatCurrency,
  formatDate,
  formatKolkataDateTime,
  LEAD_STATUSES
} from '../utils/formatters.js';

const INTERACTION_TYPES = ['Phone Call', 'WhatsApp', 'Email', 'Online Meeting', 'In-Person Meeting', 'Other'];

export default function LeadDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const canConvert = user?.role === 'admin' || user?.role === 'team_leader';

  const [lead, setLead] = useState(null);
  const [interactions, setInteractions] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [intModal, setIntModal] = useState(false);
  const [followUpModal, setFollowUpModal] = useState(false);
  const [editingFollowUp, setEditingFollowUp] = useState(null);
  const [intForm, setIntForm] = useState({
    type: 'Phone Call',
    interactionDate: new Date().toISOString().split('T')[0],
    summary: '',
    outcome: '',
    personResponsible: '',
    nextFollowUpDate: ''
  });

  const [convertModal, setConvertModal] = useState(false);
  const [convertForm, setConvertForm] = useState({
    createProject: true,
    projectName: '',
    budget: '',
    deadline: ''
  });

  const loadLead = async () => {
    setLoading(true);
    try {
      const [leadRes, usersRes] = await Promise.all([
        api.get(`/leads/${id}`),
        api.get('/users', { params: { activeOnly: true } })
      ]);
      setLead(leadRes.data.lead);
      setInteractions(leadRes.data.interactions || []);
      setUsers(usersRes.data || []);
      setIntForm((f) => ({ ...f, personResponsible: user._id }));
      setConvertForm({
        createProject: true,
        projectName: `${leadRes.data.lead.companyName || leadRes.data.lead.contactName} - ${
          leadRes.data.lead.serviceRequested || 'Project'
        }`,
        budget: leadRes.data.lead.estimatedBudget || '',
        deadline: ''
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLead();
  }, [id]);

  const handleStatusChange = async (newStatus) => {
    await api.put(`/leads/${id}`, { status: newStatus });
    loadLead();
  };

  const handleAddInteraction = async (e) => {
    e.preventDefault();
    await api.post('/interactions', {
      ...intForm,
      lead: id,
      nextFollowUpDate: intForm.nextFollowUpDate || null
    });
    setIntModal(false);
    setIntForm({
      type: 'Phone Call',
      interactionDate: new Date().toISOString().split('T')[0],
      summary: '',
      outcome: '',
      personResponsible: user._id,
      nextFollowUpDate: ''
    });
    loadLead();
  };

  const handleConvert = async (e) => {
    e.preventDefault();
    const res = await api.post(`/leads/${id}/convert`, convertForm);
    setConvertModal(false);
    if (res.data.project) {
      navigate(`/projects/${res.data.project._id}`);
    } else {
      loadLead();
    }
  };

  if (loading) return <LoadingSpinner />;
  if (!lead) return <div className="p-6 text-sm text-slate-500">Lead not found.</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link to="/leads" className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-bold text-slate-900">{lead.contactName}</h1>
              <StatusBadge value={lead.status} />
            </div>
            <p className="text-xs text-slate-500">
              {lead.leadId} · {lead.companyName || 'Individual'} · Source: {lead.source}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            className="input-field w-auto"
            value={lead.status}
            onChange={(e) => handleStatusChange(e.target.value)}
          >
            {LEAD_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <button onClick={() => setIntModal(true)} className="btn-secondary">
            <MessageSquarePlus className="h-4 w-4" /> Log Interaction
          </button>
          <button
            onClick={() => {
              setEditingFollowUp(null);
              setFollowUpModal(true);
            }}
            className="btn-secondary"
          >
            <CalendarClock className="h-4 w-4" /> Schedule Follow-up
          </button>
          {canConvert && !lead.convertedCustomer && (
            <button onClick={() => setConvertModal(true)} className="btn-primary">
              <CheckCircle2 className="h-4 w-4" /> Convert to Customer / Project
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Profile Details */}
        <div className="card p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">Lead Profile</h2>
          <dl className="space-y-2.5 text-xs">
            <div className="flex justify-between">
              <dt className="text-slate-500">Email</dt>
              <dd className="font-medium text-slate-900">{lead.email || '—'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Phone</dt>
              <dd className="font-medium text-slate-900">{lead.phone || '—'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Business Type</dt>
              <dd className="font-medium text-slate-900">{lead.businessType || '—'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Service Requested</dt>
              <dd className="font-medium text-slate-900">{lead.serviceRequested || '—'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Estimated Budget</dt>
              <dd className="font-semibold text-slate-900">{formatCurrency(lead.estimatedBudget)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Owner</dt>
              <dd className="font-medium text-slate-900">{lead.assignedTo?.name || 'Unassigned'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Next Follow-up</dt>
              <dd className="font-medium text-indigo-600">{formatDate(lead.nextFollowUpDate)}</dd>
            </div>
          </dl>
          {lead.notes && (
            <div className="border-t border-slate-100 pt-3">
              <p className="text-xs font-medium text-slate-500 mb-1">Notes</p>
              <p className="text-xs text-slate-700 whitespace-pre-line">{lead.notes}</p>
            </div>
          )}

          <div className="border-t border-slate-100 pt-3">
            <p className="text-xs font-semibold text-slate-900 mb-2">Status History</p>
            <div className="space-y-2">
              {lead.statusHistory?.map((h, i) => (
                <div key={i} className="text-xs text-slate-600">
                  <span className="font-medium text-slate-900">{h.status}</span> · {formatDate(h.changedAt)}
                  {h.changedBy?.name && <span className="text-slate-400"> by {h.changedBy.name}</span>}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Chronological Interactions */}
        <div className="lg:col-span-2 card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-slate-900">Interaction & Follow-up History</h2>
            <button onClick={() => setIntModal(true)} className="text-xs font-medium text-indigo-600 hover:underline">
              + Add Interaction
            </button>
          </div>
          <div className="space-y-3">
            {interactions.map((item) => (
              <div key={item._id} className="rounded-lg border border-slate-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                      {item.type}
                    </span>
                    <span className="text-xs text-slate-500">{formatDate(item.interactionDate)}</span>
                  </div>
                  <span className="text-xs text-slate-500">By {item.personResponsible?.name}</span>
                </div>
                <p className="mt-2 text-sm text-slate-800">{item.summary}</p>
                {item.outcome && <p className="mt-1 text-xs text-slate-600">Outcome: {item.outcome}</p>}
                {item.nextFollowUpDate && (
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-md bg-slate-50 px-3 py-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge value={item.followUpType || 'Call'} />
                      <StatusBadge value={item.followUpStatus || (item.followUpCompleted ? 'Completed' : 'Upcoming')} />
                      <span className="font-medium text-slate-700">
                        {formatKolkataDateTime(item.nextFollowUpDate)}
                      </span>
                      {item.overdueLabel && (
                        <span className="font-semibold text-rose-600">({item.overdueLabel})</span>
                      )}
                    </div>
                    {!item.followUpCompleted && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingFollowUp(item);
                          setFollowUpModal(true);
                        }}
                        className="font-medium text-indigo-600 hover:underline"
                      >
                        Reschedule
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
            {interactions.length === 0 && (
              <p className="py-8 text-center text-xs text-slate-500">No interactions recorded yet.</p>
            )}
          </div>
        </div>
      </div>

      {/* Log Interaction Modal */}
      <Modal open={intModal} onClose={() => setIntModal(false)} title="Record Customer Interaction">
        <form onSubmit={handleAddInteraction} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Type</label>
              <select className="input-field" value={intForm.type} onChange={(e) => setIntForm({ ...intForm, type: e.target.value })}>
                {INTERACTION_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Date</label>
              <input
                type="date"
                required
                className="input-field"
                value={intForm.interactionDate}
                onChange={(e) => setIntForm({ ...intForm, interactionDate: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Summary *</label>
            <textarea
              required
              rows={3}
              className="input-field"
              value={intForm.summary}
              onChange={(e) => setIntForm({ ...intForm, summary: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Outcome</label>
            <input
              className="input-field"
              value={intForm.outcome}
              onChange={(e) => setIntForm({ ...intForm, outcome: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Person Responsible</label>
              <select
                className="input-field"
                value={intForm.personResponsible}
                onChange={(e) => setIntForm({ ...intForm, personResponsible: e.target.value })}
              >
                {users.map((u) => <option key={u._id} value={u._id}>{u.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Next Follow-up Date</label>
              <input
                type="date"
                className="input-field"
                value={intForm.nextFollowUpDate}
                onChange={(e) => setIntForm({ ...intForm, nextFollowUpDate: e.target.value })}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setIntModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Interaction</button>
          </div>
        </form>
      </Modal>

      {/* Schedule / Reschedule Follow-up Modal (supports multiple follow-ups per lead) */}
      <FollowUpModal
        open={followUpModal}
        onClose={() => {
          setFollowUpModal(false);
          setEditingFollowUp(null);
        }}
        existingFollowUp={editingFollowUp}
        defaultLeadId={id}
        onSaved={loadLead}
      />

      {/* Convert Lead Modal */}
      <Modal open={convertModal} onClose={() => setConvertModal(false)} title="Convert Lead to Customer & Project">
        <form onSubmit={handleConvert} className="space-y-4">
          <p className="text-xs text-slate-600">
            This will mark <strong>{lead.contactName}</strong> as <strong>Converted</strong> and create a Customer record.
          </p>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={convertForm.createProject}
              onChange={(e) => setConvertForm({ ...convertForm, createProject: e.target.checked })}
            />
            Also create a linked Project immediately
          </label>
          {convertForm.createProject && (
            <div className="space-y-3 rounded-lg bg-slate-50 p-3 border border-slate-200">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Project Name</label>
                <input
                  required
                  className="input-field"
                  value={convertForm.projectName}
                  onChange={(e) => setConvertForm({ ...convertForm, projectName: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Agreed Budget (USD)</label>
                  <input
                    type="number"
                    min="0"
                    className="input-field"
                    value={convertForm.budget}
                    onChange={(e) => setConvertForm({ ...convertForm, budget: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Deadline</label>
                  <input
                    type="date"
                    className="input-field"
                    value={convertForm.deadline}
                    onChange={(e) => setConvertForm({ ...convertForm, deadline: e.target.value })}
                  />
                </div>
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setConvertModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Confirm Conversion</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
