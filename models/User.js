const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide full name'],
    trim: true,
  },
  email: {
    type: String,
    required: [true, 'Please provide email address'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [
      /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
      'Please provide a valid email address'
    ]
  },
  password: {
    type: String,
    required: [true, 'Please provide password'],
    minlength: 6,
    select: false // Avoid returning password by default
  },
  college: {
    type: String,
    required: [true, 'Please provide college or university name'],
    trim: true,
    default: 'General Engineering College'
  },
  role: {
    type: String,
    enum: ['student', 'admin', 'tpo'],
    default: 'student'
  },
  stats: {
    aptitudeCompleted: { type: Number, default: 0 },
    dsaSolved: { type: Number, default: 0 },
    interviewsAttended: { type: Number, default: 0 },
    readinessScore: { type: Number, default: 0 }
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('User', UserSchema);
