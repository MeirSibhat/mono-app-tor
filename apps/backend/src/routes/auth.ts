import { Router, Response } from 'express';
import { User } from '../models/User';
import { Business } from '../models/Business';
import { generateToken, AuthRequest, authMiddleware } from '../middleware/auth';

const router = Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_-]+$/;

// Register
router.post('/register', async (req, res) => {
  try {
    const { username, email, password, role = 'user' } = req.body;

    // Presence check
    if (!username || !email || !password) {
      res.status(400).json({ error: 'Missing required fields: username, email, password' });
      return;
    }

    // Type check
    if (typeof username !== 'string' || typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Fields must be strings' });
      return;
    }

    // Username validation
    const trimmedUsername = username.trim();
    if (trimmedUsername.length < 3 || trimmedUsername.length > 30) {
      res.status(400).json({ error: 'Username must be between 3 and 30 characters' });
      return;
    }
    if (!USERNAME_REGEX.test(trimmedUsername)) {
      res.status(400).json({ error: 'Username may only contain letters, numbers, underscores, and hyphens' });
      return;
    }

    // Email validation
    const trimmedEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      res.status(400).json({ error: 'Invalid email address' });
      return;
    }

    // Password validation
    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters' });
      return;
    }
    if (password.length > 128) {
      res.status(400).json({ error: 'Password must not exceed 128 characters' });
      return;
    }

    // Role guard — only allow valid roles (prevent privilege escalation via API)
    const allowedRoles = ['user'];
    const assignedRole = allowedRoles.includes(role) ? role : 'user';

    const existingUser = await User.findOne({
      $or: [{ email: trimmedEmail }, { username: trimmedUsername }],
    });

    if (existingUser) {
      res.status(409).json({ error: 'User already exists' });
      return;
    }

    const user = new User({ username: trimmedUsername, email: trimmedEmail, password, role: assignedRole });
    await user.save();

    const token = generateToken(user._id.toString(), user);

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        isPremium: user.isPremium,
      },
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password required' });
      return;
    }

    if (typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Fields must be strings' });
      return;
    }

    const trimmedEmail = email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      res.status(400).json({ error: 'Invalid email address' });
      return;
    }

    const user = await User.findOne({ email: trimmedEmail });

    if (!user || !(await user.comparePassword(password))) {
      res.status(401).json({ error: 'Invalid credentials' });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({ error: 'Account is inactive' });
      return;
    }

    const token = generateToken(user._id.toString(), user);

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        isPremium: user.isPremium,
        firstName: user.firstName || '',
        lastName:  user.lastName  || '',
        businessId: user.businessId?.toString() || null,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// POST /api/auth/customer-register — customer registers through a business's booking page
router.post('/customer-register', async (req, res) => {
  try {
    const { firstName, lastName, email, password, businessSlug } = req.body;
    if (!firstName || !lastName || !email || !password || !businessSlug) {
      res.status(400).json({ error: 'כל השדות נדרשים' }); return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'הסיסמה חייבת להכיל לפחות 6 תווים' }); return;
    }

    const business = await Business.findOne({ slug: businessSlug.trim().toLowerCase(), isActive: true });
    if (!business) { res.status(404).json({ error: 'עסק לא נמצא' }); return; }

    const existing = await User.findOne({ email: email.trim().toLowerCase() });
    if (existing) { res.status(409).json({ error: 'כתובת אימייל כבר רשומה במערכת' }); return; }

    const username = email.split('@')[0].replace(/[^a-zA-Z0-9_-]/g, '_') + '_' + Date.now();
    const user = new User({
      username,
      email: email.trim().toLowerCase(),
      password,
      role: 'customer',
      firstName: firstName.trim(),
      lastName:  lastName.trim(),
      businessId: business._id,
      isActive: true,
    });
    await user.save();

    const token = generateToken(user._id.toString(), user);
    res.status(201).json({
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        firstName: user.firstName,
        lastName:  user.lastName,
        businessId: business._id.toString(),
        isPremium: false,
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Get current user
router.get('/me', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const user = await User.findById(req.user?.id);

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.json({
      id: user._id,
      username: user.username,
      email: user.email,
      role: user.role,
      isPremium: user.isPremium,
      isActive: user.isActive,
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to get user' });
  }
});

export default router;
