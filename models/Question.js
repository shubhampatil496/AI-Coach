const mongoose = require('mongoose');

const QuestionSchema = new mongoose.Schema({
  question: {
    type: String,
    required: [true, 'Question statement is required'],
    trim: true,
  },
  options: {
    type: [String],
    required: [true, 'At least 2 choices required'],
    validate: [arr => arr.length >= 2, 'Options must have at least 2 items']
  },
  correctAnswer: {
    type: Number,
    required: [true, 'Index of the correct answer is required'],
    min: 0,
    max: 3
  },
  category: {
    type: String,
    enum: ['quantitative', 'logical', 'verbal'],
    default: 'quantitative'
  },
  difficulty: {
    type: String,
    enum: ['Easy', 'Medium', 'Hard'],
    default: 'Medium'
  },
  topic: {
    type: String,
    default: 'General Aptitude'
  },
  explanation: {
    type: String,
    default: 'Standard logical and mathematical derivation.'
  },
  aiGenerated: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Question', QuestionSchema);
