import Interaction from '../models/Interaction.js';
import Notification from '../models/Notification.js';

export const KOLKATA_TZ = 'Asia/Kolkata';

const TYPE_TO_INTERACTION = {
  Call: 'Phone Call',
  WhatsApp: 'WhatsApp',
  Email: 'Email',
  Meeting: 'Online Meeting'
};

export const mapFollowUpTypeToInteractionType = (followUpType) =>
  TYPE_TO_INTERACTION[followUpType] || 'Phone Call';

/**
 * Parse date (YYYY-MM-DD) and time (HH:mm) in Asia/Kolkata (+05:30) into a UTC Date.
 * Falls back to direct ISO parsing if dateTimeIso is already provided.
 */
export const parseKolkataDateTime = ({ followUpDate, followUpTime, nextFollowUpDate }) => {
  if (followUpDate) {
    const cleanTime = followUpTime && /^\d{2}:\d{2}$/.test(followUpTime) ? followUpTime : '09:00';
    const parsed = new Date(`${followUpDate}T${cleanTime}:00+05:30`);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  if (nextFollowUpDate) {
    const parsed = new Date(nextFollowUpDate);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return null;
};

export const formatKolkataDateTime = (date) => {
  if (!date) return '';
  return new Date(date).toLocaleString('en-IN', {
    timeZone: KOLKATA_TZ,
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
};

export const formatOverdueDuration = (msOverdue) => {
  const totalMinutes = Math.max(1, Math.floor(msOverdue / 60000));
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const mins = totalMinutes % 60;

  if (days > 0) return `${days}d ${hours}h overdue`;
  if (hours > 0) return `${hours}h ${mins}m overdue`;
  return `${mins}m overdue`;
};

export const enrichFollowUp = (item, now = new Date()) => {
  const obj = typeof item.toObject === 'function' ? item.toObject() : { ...item };
  const scheduled = obj.nextFollowUpDate ? new Date(obj.nextFollowUpDate) : null;

  if (obj.followUpCompleted) {
    return {
      ...obj,
      followUpStatus: 'Completed',
      isOverdue: false,
      isDueSoon: false,
      overdueLabel: ''
    };
  }

  if (!scheduled) {
    return {
      ...obj,
      followUpStatus: 'Upcoming',
      isOverdue: false,
      isDueSoon: false,
      overdueLabel: ''
    };
  }

  const diffMs = scheduled.getTime() - now.getTime();
  const oneDayMs = 24 * 60 * 60 * 1000;

  if (diffMs < 0) {
    return {
      ...obj,
      followUpStatus: 'Overdue',
      isOverdue: true,
      isDueSoon: false,
      overdueMinutes: Math.floor(Math.abs(diffMs) / 60000),
      overdueLabel: formatOverdueDuration(Math.abs(diffMs))
    };
  }

  if (diffMs <= oneDayMs) {
    return {
      ...obj,
      followUpStatus: 'Due Soon',
      isOverdue: false,
      isDueSoon: true,
      overdueLabel: ''
    };
  }

  return {
    ...obj,
    followUpStatus: 'Upcoming',
    isOverdue: false,
    isDueSoon: false,
    overdueLabel: ''
  };
};

/**
 * Create in-app reminder notifications for Due Soon (<= 24h) and Overdue follow-ups,
 * avoiding duplicates for the same follow-up, scheduled timestamp, and stage.
 */
export const syncFollowUpReminders = async (userId) => {
  if (!userId) return;
  const now = new Date();
  const next24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const dueFollowUps = await Interaction.find({
    personResponsible: userId,
    followUpCompleted: false,
    nextFollowUpDate: { $ne: null, $lte: next24Hours }
  })
    .populate('lead', 'contactName companyName')
    .populate('customer', 'contactName companyName');

  for (const item of dueFollowUps) {
    const scheduled = new Date(item.nextFollowUpDate);
    const stage = scheduled.getTime() < now.getTime() ? 'overdue' : 'due_soon';

    const alreadySentForSameSchedule =
      item.lastReminderStage === stage &&
      item.lastReminderScheduledFor &&
      new Date(item.lastReminderScheduledFor).getTime() === scheduled.getTime();

    if (alreadySentForSameSchedule) continue;

    const clientName = item.lead?.contactName || item.customer?.contactName || 'Client';
    const title = stage === 'overdue' ? 'Overdue Follow-up Reminder' : 'Upcoming Follow-up (Within 24h)';
    const message =
      stage === 'overdue'
        ? `${item.followUpType || 'Call'} follow-up with ${clientName} was due ${formatKolkataDateTime(scheduled)} IST.`
        : `${item.followUpType || 'Call'} follow-up with ${clientName} is scheduled for ${formatKolkataDateTime(scheduled)} IST.`;

    // Double-check Notification collection to avoid duplicates
    const existing = await Notification.findOne({
      recipient: userId,
      relatedModel: 'Interaction',
      relatedId: item._id,
      eventType: 'follow_up_reminder',
      title,
      message
    }).lean();

    if (!existing) {
      await Notification.create({
        recipient: userId,
        eventType: 'follow_up_reminder',
        title,
        message,
        relatedModel: 'Interaction',
        relatedId: item._id,
        link: '/follow-ups'
      });
    }

    item.lastReminderStage = stage;
    item.lastReminderScheduledFor = scheduled;
    await item.save();
  }
};
