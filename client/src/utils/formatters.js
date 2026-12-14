export const formatCurrency = (amount) => {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0
  }).format(num);
};

export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

export const toInputDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().split('T')[0];
};

export const isOverdue = (dateStr, status) => {
  if (!dateStr || status === 'Completed' || status === 'Cancelled') return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(dateStr) < today;
};

export const LEAD_STATUSES = [
  'New Lead',
  'Contacted',
  'Interested',
  'Follow Up',
  'Negotiation'
];

export const FOLLOW_UP_TYPES = ['Call', 'WhatsApp', 'Email', 'Meeting'];

export const KOLKATA_TZ = 'Asia/Kolkata';

export const formatKolkataDate = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    timeZone: KOLKATA_TZ,
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

export const formatKolkataTime = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString('en-IN', {
    timeZone: KOLKATA_TZ,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
};

export const formatKolkataDateTime = (dateStr) => {
  if (!dateStr) return '—';
  return `${formatKolkataDate(dateStr)} · ${formatKolkataTime(dateStr)} IST`;
};

export const toKolkataInputDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-CA', { timeZone: KOLKATA_TZ });
};

export const toKolkataInputTime = (dateStr) => {
  if (!dateStr) return '10:30';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '10:30';
  return d.toLocaleTimeString('en-GB', {
    timeZone: KOLKATA_TZ,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });
};

export const roleLabel = (role) => {
  if (role === 'admin') return 'Admin';
  if (role === 'team_leader') return 'Team Leader';
  return 'Developer';
};
