const mongoose = require('mongoose');

const TestSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Test title is required'],
    trim: true,
  },
  category: {
    type: String,
    default: 'mixed'
  },
  duration: {
    type: Number,
    required: [true, 'Duration in minutes is required'],
    default: 45
  },
  numberOfQuestions: {
    type: Number,
    required: [true, 'Number of questions configured by admin is required'],
    min: 1,
    max: 100
  },
  passingScore: {
    type: Number,
    default: 60
  },
  negativeMarking: {
    type: Number,
    default: 0.25
  },
  companyPattern: {
    type: String,
    default: 'General'
  },
  status: {
    type: String,
    enum: ['draft', 'published', 'archived'],
    default: 'published'
  },
  questions: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Question'
  }],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Test', TestSchema);
