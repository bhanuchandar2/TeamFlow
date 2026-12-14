export const generateCode = async (Model, field, prefix, startAt = 1001) => {
  const latest = await Model.findOne({ [field]: new RegExp(`^${prefix}-\\d+$`) })
    .sort({ createdAt: -1 })
    .select(field)
    .lean();

  if (!latest || !latest[field]) {
    return `${prefix}-${startAt}`;
  }

  const numPart = parseInt(latest[field].split('-')[1], 10);
  const nextNum = Number.isNaN(numPart) ? startAt : numPart + 1;
  return `${prefix}-${nextNum}`;
};
