import Notification from '../models/Notification.js';

export const createNotification = async ({
  recipient,
  eventType,
  title,
  message,
  relatedModel,
  relatedId,
  link
}) => {
  if (!recipient) return null;
  try {
    return await Notification.create({
      recipient,
      eventType,
      title,
      message,
      relatedModel,
      relatedId,
      link
    });
  } catch (err) {
    console.error('Notification creation failed:', err.message);
    return null;
  }
};
