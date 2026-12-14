import User from '../models/User.js';

export const getUsers = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.activeOnly === 'true') {
      filter.isActive = true;
    }
    if (req.query.role) {
      filter.role = req.query.role;
    }
    const users = await User.find(filter).select('-passwordHash').sort({ name: 1 });
    res.json(users);
  } catch (err) {
    next(err);
  }
};

export const createUser = async (req, res, next) => {
  try {
    const { name, email, password, role, title, phone } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ message: 'A user with this email already exists.' });
    }

    const passwordHash = await User.hashPassword(password);
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      passwordHash,
      role: role || 'developer',
      title: title || '',
      phone: phone || ''
    });

    const sanitized = await User.findById(user._id).select('-passwordHash');
    res.status(201).json(sanitized);
  } catch (err) {
    next(err);
  }
};

export const updateUser = async (req, res, next) => {
  try {
    const { name, email, role, title, phone, isActive, password } = req.body;
    const user = await User.findById(req.params.id).select('+passwordHash');
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (email && email.toLowerCase().trim() !== user.email) {
      const duplicate = await User.findOne({ email: email.toLowerCase().trim() });
      if (duplicate) {
        return res.status(409).json({ message: 'Email is already in use by another user.' });
      }
      user.email = email.toLowerCase().trim();
    }

    if (name !== undefined) user.name = name.trim();
    if (role !== undefined) user.role = role;
    if (title !== undefined) user.title = title.trim();
    if (phone !== undefined) user.phone = phone.trim();
    if (isActive !== undefined) {
      if (String(user._id) === String(req.user._id) && isActive === false) {
        return res.status(400).json({ message: 'You cannot deactivate your own admin account.' });
      }
      user.isActive = isActive;
    }
    if (password) {
      if (password.length < 6) {
        return res.status(400).json({ message: 'Password must be at least 6 characters.' });
      }
      user.passwordHash = await User.hashPassword(password);
    }

    await user.save();
    const sanitized = await User.findById(user._id).select('-passwordHash');
    res.json(sanitized);
  } catch (err) {
    next(err);
  }
};
