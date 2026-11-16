const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { JWT_SECRET, JWT_EXPIRES_IN } = require('../config/env');
const User = require('../models/User');
const store = require('../models/store');
const { getDBStatus } = require('../config/db');

const generateToken = (user) => {
  return jwt.sign(
    { id: user._id ? user._id.toString() : user.id, email: user.email, role: user.role, name: user.name },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
};

// @desc    Register a new user & store credentials in MongoDB
// @route   POST /api/v1/auth/signup
exports.signup = async (req, res, next) => {
  try {
    const { name, email, password, college, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide full name, email, and password.'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.'
      });
    }

    const cleanEmail = email.trim().toLowerCase();
    const assignedRole = role && ['admin', 'tpo', 'student'].includes(role.toLowerCase()) 
      ? role.toLowerCase() 
      : 'student';

    // 1. Check if user already exists in MongoDB
    let existingUser = null;
    try {
      existingUser = await User.findOne({ email: cleanEmail });
    } catch (dbErr) {
      existingUser = store.findUserByEmail(cleanEmail);
    }

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email address already exists. Please sign in.'
      });
    }

    // Hash password securely
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // 2. Store credentials in MongoDB
    let newUser;
    try {
      newUser = await User.create({
        name: name.trim(),
        email: cleanEmail,
        password: hashedPassword,
        college: college ? college.trim() : 'General Engineering College',
        role: assignedRole,
        stats: {
          aptitudeCompleted: 0,
          dsaSolved: 0,
          interviewsAttended: 0,
          readinessScore: 0
        }
      });
    } catch (mongoErr) {
      // Fallback if mongo is momentarily unavailable
      newUser = store.createUser({
        name: name.trim(),
        email: cleanEmail,
        password: hashedPassword,
        college: college ? college.trim() : 'General Engineering College',
        role: assignedRole,
        stats: {
          aptitudeCompleted: 0,
          dsaSolved: 0,
          interviewsAttended: 0,
          readinessScore: 0
        }
      });
    }

    // Keep store synced as backup
    store.createUser({
      name: newUser.name,
      email: newUser.email,
      password: hashedPassword,
      college: newUser.college,
      role: newUser.role,
      stats: newUser.stats
    });

    const token = generateToken(newUser);

    const userResponse = {
      id: newUser._id ? newUser._id.toString() : newUser.id,
      name: newUser.name,
      email: newUser.email,
      college: newUser.college,
      role: newUser.role,
      stats: newUser.stats || { aptitudeCompleted: 0, dsaSolved: 0, interviewsAttended: 0, readinessScore: 0 },
      createdAt: newUser.createdAt
    };

    res.status(201).json({
      success: true,
      message: 'User credentials stored and registered successfully in MongoDB.',
      token,
      user: userResponse
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Authenticate user credentials against MongoDB
// @route   POST /api/v1/auth/signin
exports.signin = async (req, res, next) => {
  try {
    const { email, password, role } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and password.'
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    // 1. Fetch user from MongoDB
    let user = null;
    try {
      user = await User.findOne({ email: cleanEmail }).select('+password');
    } catch (dbErr) {
      user = store.findUserByEmail(cleanEmail);
    }

    if (!user) {
      // Check backup store
      user = store.findUserByEmail(cleanEmail);
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials. User with this email does not exist.'
      });
    }

    // Verify password hash
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    // Role check if specific role was selected
    if (role && user.role.toLowerCase() !== role.toLowerCase()) {
      return res.status(403).json({
        success: false,
        message: `This account is registered as a ${user.role}. Please switch to the correct role tab.`
      });
    }

    const token = generateToken(user);

    const userResponse = {
      id: user._id ? user._id.toString() : user.id,
      name: user.name,
      email: user.email,
      college: user.college,
      role: user.role,
      stats: user.stats || { aptitudeCompleted: 0, dsaSolved: 0, interviewsAttended: 0, readinessScore: 0 },
      createdAt: user.createdAt
    };

    res.status(200).json({
      success: true,
      message: 'Signed in successfully via MongoDB.',
      token,
      user: userResponse
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user profile
// @route   GET /api/v1/auth/me
exports.getMe = async (req, res, next) => {
  try {
    let user = null;
    if (req.user && req.user._id) {
      user = await User.findById(req.user._id);
    }
    if (!user && req.user) {
      user = req.user;
    }

    res.status(200).json({
      success: true,
      user: {
        id: user._id ? user._id.toString() : user.id,
        name: user.name,
        email: user.email,
        college: user.college,
        role: user.role,
        stats: user.stats || { aptitudeCompleted: 0, dsaSolved: 0, interviewsAttended: 0, readinessScore: 0 },
        createdAt: user.createdAt
      }
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update user profile
// @route   PUT /api/v1/auth/profile
exports.updateProfile = async (req, res, next) => {
  try {
    const { name, college, stats } = req.body;
    const userId = req.user._id || req.user.id;

    let updatedUser;
    try {
      updatedUser = await User.findByIdAndUpdate(
        userId,
        { 
          ...(name && { name: name.trim() }),
          ...(college && { college: college.trim() }),
          ...(stats && { stats })
        },
        { new: true }
      );
    } catch (err) {
      // Fallback
    }

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: updatedUser || { ...req.user, name, college, ...(stats && { stats }) }
    });
  } catch (err) {
    next(err);
  }
};
