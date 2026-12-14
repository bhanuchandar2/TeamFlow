import Interaction, { FOLLOW_UP_TYPES } from '../models/Interaction.js';
import Lead from '../models/Lead.js';
import { createNotification } from '../utils/notify.js';
import {
  enrichFollowUp,
  formatKolkataDateTime,
  mapFollowUpTypeToInteractionType,
  parseKolkataDateTime
} from '../utils/followUpUtils.js';

export const getInteractions = async (req, res, next) => {
  try {
    const { leadId, customerId } = req.query;
    const filter = {};
    if (leadId) filter.lead = leadId;
    if (customerId) filter.customer = customerId;

    const interactions = await Interaction.find(filter)
      .populate('personResponsible', 'name role')
      .populate('lead', 'leadId contactName companyName')
      .populate('customer', 'customerId contactName companyName')
      .populate('followUpCompletedBy', 'name')
      .populate('followUpHistory.performedBy', 'name')
      .sort({ interactionDate: -1 });

    const now = new Date();
    res.json(interactions.map((item) => enrichFollowUp(item, now)));
  } catch (err) {
    next(err);
  }
};

export const createInteraction = async (req, res, next) => {
  try {
    const {
      lead,
      customer,
      type,
      interactionDate,
      summary,
      outcome,
      personResponsible,
      nextFollowUpDate,
      followUpDate,
      followUpTime,
      followUpType,
      followUpNotes
    } = req.body;

    if (!lead && !customer) {
      return res.status(400).json({ message: 'Interaction must be linked to a lead or a customer.' });
    }

    const scheduledAt = parseKolkataDateTime({ followUpDate, followUpTime, nextFollowUpDate });
    const responsibleId = personResponsible || req.user._id;
    const resolvedFollowUpType = FOLLOW_UP_TYPES.includes(followUpType) ? followUpType : 'Call';

    const history = scheduledAt
      ? [
          {
            action: 'Scheduled',
            scheduledAt,
            followUpType: resolvedFollowUpType,
            notes: followUpNotes || summary || '',
            performedBy: req.user._id,
            performedAt: new Date()
          }
        ]
      : [];

    const interaction = await Interaction.create({
      lead: lead || null,
      customer: customer || null,
      type: type || mapFollowUpTypeToInteractionType(resolvedFollowUpType),
      interactionDate: interactionDate || new Date(),
      summary,
      outcome: outcome || '',
      personResponsible: responsibleId,
      nextFollowUpDate: scheduledAt,
      followUpType: resolvedFollowUpType,
      followUpNotes: followUpNotes || '',
      followUpHistory: history,
      createdBy: req.user._id
    });

    if (lead && scheduledAt) {
      await Lead.findByIdAndUpdate(lead, {
        nextFollowUpDate: scheduledAt,
        updatedBy: req.user._id
      });
    }

    if (scheduledAt && String(responsibleId) !== String(req.user._id)) {
      await createNotification({
        recipient: responsibleId,
        eventType: 'follow_up_reminder',
        title: 'Follow-up Scheduled',
        message: `A ${resolvedFollowUpType} follow-up was scheduled for ${formatKolkataDateTime(scheduledAt)} IST.`,
        relatedModel: 'Interaction',
        relatedId: interaction._id,
        link: '/follow-ups'
      });
    }

    const populated = await Interaction.findById(interaction._id)
      .populate('personResponsible', 'name role')
      .populate('lead', 'leadId contactName companyName')
      .populate('customer', 'customerId contactName companyName');

    res.status(201).json(enrichFollowUp(populated));
  } catch (err) {
    next(err);
  }
};

export const scheduleFollowUp = async (req, res, next) => {
  try {
    const {
      lead,
      customer,
      followUpDate,
      followUpTime,
      nextFollowUpDate,
      followUpType,
      notes,
      personResponsible
    } = req.body;

    if (!lead && !customer) {
      return res.status(400).json({ message: 'Follow-up must be linked to a lead or customer.' });
    }

    const scheduledAt = parseKolkataDateTime({ followUpDate, followUpTime, nextFollowUpDate });
    if (!scheduledAt) {
      return res.status(400).json({ message: 'Valid follow-up date and time are required.' });
    }

    const resolvedType = FOLLOW_UP_TYPES.includes(followUpType) ? followUpType : 'Call';
    const responsibleId = personResponsible || req.user._id;
    const cleanNotes = (notes || '').trim() || `${resolvedType} follow-up scheduled`;

    const interaction = await Interaction.create({
      lead: lead || null,
      customer: customer || null,
      type: mapFollowUpTypeToInteractionType(resolvedType),
      interactionDate: new Date(),
      summary: cleanNotes,
      personResponsible: responsibleId,
      nextFollowUpDate: scheduledAt,
      followUpType: resolvedType,
      followUpNotes: cleanNotes,
      followUpHistory: [
        {
          action: 'Scheduled',
          scheduledAt,
          followUpType: resolvedType,
          notes: cleanNotes,
          performedBy: req.user._id,
          performedAt: new Date()
        }
      ],
      createdBy: req.user._id
    });

    if (lead) {
      await Lead.findByIdAndUpdate(lead, {
        nextFollowUpDate: scheduledAt,
        updatedBy: req.user._id
      });
    }

    if (String(responsibleId) !== String(req.user._id)) {
      await createNotification({
        recipient: responsibleId,
        eventType: 'follow_up_reminder',
        title: 'Follow-up Assigned',
        message: `${resolvedType} follow-up scheduled for ${formatKolkataDateTime(scheduledAt)} IST.`,
        relatedModel: 'Interaction',
        relatedId: interaction._id,
        link: '/follow-ups'
      });
    }

    const populated = await Interaction.findById(interaction._id)
      .populate('lead', 'leadId contactName companyName status phone email')
      .populate('customer', 'customerId contactName companyName phone email')
      .populate('personResponsible', 'name role')
      .populate('followUpHistory.performedBy', 'name');

    res.status(201).json(enrichFollowUp(populated));
  } catch (err) {
    next(err);
  }
};

export const updateFollowUp = async (req, res, next) => {
  try {
    const interaction = await Interaction.findById(req.params.id);
    if (!interaction) return res.status(404).json({ message: 'Follow-up record not found.' });

    const { followUpDate, followUpTime, nextFollowUpDate, followUpType, notes, personResponsible } = req.body;
    const scheduledAt = parseKolkataDateTime({ followUpDate, followUpTime, nextFollowUpDate });

    const prevTime = interaction.nextFollowUpDate ? new Date(interaction.nextFollowUpDate).getTime() : null;
    const newTime = scheduledAt ? scheduledAt.getTime() : prevTime;
    const isRescheduled = Boolean(scheduledAt && newTime !== prevTime);

    if (scheduledAt) {
      interaction.nextFollowUpDate = scheduledAt;
      interaction.followUpCompleted = false;
      interaction.lastReminderStage = '';
      interaction.lastReminderScheduledFor = null;
    }

    if (followUpType && FOLLOW_UP_TYPES.includes(followUpType)) {
      interaction.followUpType = followUpType;
      interaction.type = mapFollowUpTypeToInteractionType(followUpType);
    }

    if (notes !== undefined) {
      interaction.followUpNotes = notes.trim();
      interaction.summary = notes.trim() || interaction.summary;
    }

    if (personResponsible) {
      interaction.personResponsible = personResponsible;
    }

    interaction.followUpHistory.push({
      action: isRescheduled ? 'Rescheduled' : 'Edited',
      scheduledAt: interaction.nextFollowUpDate,
      followUpType: interaction.followUpType,
      notes: interaction.followUpNotes || interaction.summary,
      performedBy: req.user._id,
      performedAt: new Date()
    });

    await interaction.save();

    if (interaction.lead && interaction.nextFollowUpDate) {
      await Lead.findByIdAndUpdate(interaction.lead, {
        nextFollowUpDate: interaction.nextFollowUpDate,
        updatedBy: req.user._id
      });
    }

    const populated = await Interaction.findById(interaction._id)
      .populate('lead', 'leadId contactName companyName status phone email')
      .populate('customer', 'customerId contactName companyName phone email')
      .populate('personResponsible', 'name role')
      .populate('followUpCompletedBy', 'name')
      .populate('followUpHistory.performedBy', 'name');

    res.json(enrichFollowUp(populated));
  } catch (err) {
    next(err);
  }
};

export const getFollowUps = async (req, res, next) => {
  try {
    const { status, leadId } = req.query; // 'pending' | 'completed' | 'all' | 'upcoming' | 'due_soon' | 'overdue'
    const filter = { nextFollowUpDate: { $ne: null } };

    if (status === 'completed') filter.followUpCompleted = true;
    else if (['pending', 'upcoming', 'due_soon', 'overdue'].includes(status)) filter.followUpCompleted = false;

    if (leadId) filter.lead = leadId;

    if (req.user.role === 'developer') {
      filter.personResponsible = req.user._id;
    }

    const followUps = await Interaction.find(filter)
      .populate('lead', 'leadId contactName companyName status phone email')
      .populate('customer', 'customerId contactName companyName phone email')
      .populate('personResponsible', 'name role')
      .populate('followUpCompletedBy', 'name')
      .populate('followUpHistory.performedBy', 'name')
      .sort({ nextFollowUpDate: 1 });

    const now = new Date();
    let enriched = followUps.map((f) => enrichFollowUp(f, now));

    if (status === 'upcoming') enriched = enriched.filter((f) => f.followUpStatus === 'Upcoming');
    else if (status === 'due_soon') enriched = enriched.filter((f) => f.followUpStatus === 'Due Soon');
    else if (status === 'overdue') enriched = enriched.filter((f) => f.followUpStatus === 'Overdue');

    res.json(enriched);
  } catch (err) {
    next(err);
  }
};

export const completeFollowUp = async (req, res, next) => {
  try {
    const interaction = await Interaction.findById(req.params.id);
    if (!interaction) return res.status(404).json({ message: 'Follow-up record not found.' });

    const outcomeText = (req.body.followUpOutcome || 'Completed').trim();
    interaction.followUpCompleted = true;
    interaction.followUpOutcome = outcomeText;
    interaction.followUpCompletedAt = new Date();
    interaction.followUpCompletedBy = req.user._id;
    interaction.followUpHistory.push({
      action: 'Completed',
      scheduledAt: interaction.nextFollowUpDate,
      followUpType: interaction.followUpType,
      notes: outcomeText,
      performedBy: req.user._id,
      performedAt: new Date()
    });
    await interaction.save();

    const populated = await Interaction.findById(interaction._id)
      .populate('lead', 'leadId contactName companyName')
      .populate('customer', 'customerId contactName companyName')
      .populate('personResponsible', 'name role')
      .populate('followUpCompletedBy', 'name')
      .populate('followUpHistory.performedBy', 'name');

    res.json(enrichFollowUp(populated));
  } catch (err) {
    next(err);
  }
};
