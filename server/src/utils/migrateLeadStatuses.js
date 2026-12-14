import Lead, { LEAD_STATUSES } from '../models/Lead.js';

const LEGACY_STATUS_MAP = {
  'Meeting Scheduled': 'Follow Up',
  'Proposal Sent': 'Follow Up',
  Converted: 'Negotiation',
  Lost: 'Follow Up'
};

export const migrateLegacyLeadStatuses = async () => {
  const legacyLeads = await Lead.find({ status: { $nin: LEAD_STATUSES } });
  if (legacyLeads.length === 0) return 0;

  let updated = 0;
  for (const lead of legacyLeads) {
    const oldStatus = lead.status;
    const mappedStatus = LEGACY_STATUS_MAP[oldStatus] || 'New Lead';

    // Clean any legacy statusHistory entries so Mongoose validation succeeds on save
    if (Array.isArray(lead.statusHistory)) {
      lead.statusHistory = lead.statusHistory.map((entry) => ({
        ...entry.toObject(),
        status: LEAD_STATUSES.includes(entry.status)
          ? entry.status
          : LEGACY_STATUS_MAP[entry.status] || mappedStatus
      }));
    }

    lead.status = mappedStatus;
    lead.statusHistory.push({
      status: mappedStatus,
      note: `Migrated from legacy status "${oldStatus}"`
    });
    await lead.save();
    updated += 1;
  }

  console.log(`Migrated ${updated} lead(s) from legacy pipeline statuses.`);
  return updated;
};
