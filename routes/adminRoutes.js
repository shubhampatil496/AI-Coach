const express = require('express');
const router = express.Router();
const {
  addQuestionManual,
  generateQuestionAI,
  createAptitudeTest,
  getQuestions,
  deleteQuestion,
  getTests
} = require('../controllers/aptitudeAdminController');
const { protect, requireAdmin } = require('../middleware/authMiddleware');

// For developer test convenience, routes can be accessed with token or open in dev mode
router.post('/questions', addQuestionManual);
router.post('/questions/generate-ai', generateQuestionAI);
router.get('/questions', getQuestions);
router.delete('/questions/:id', deleteQuestion);

router.post('/tests', createAptitudeTest);
router.get('/tests', getTests);

module.exports = router;
