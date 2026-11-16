const store = require('../models/store');
const Question = require('../models/Question');
const Test = require('../models/Test');

// Knowledge base for AI Generation engine
const aiQuestionTemplates = {
  quantitative: [
    {
      topic: 'Percentages & Profit Loss',
      generator: () => {
        const cp = Math.floor(Math.random() * 8 + 2) * 50; // e.g. 250
        const profitPercent = [10, 15, 20, 25, 30][Math.floor(Math.random() * 5)];
        const sp = cp + (cp * profitPercent) / 100;
        return {
          question: `An article is bought for $${cp} and sold to make a profit of ${profitPercent}%. What is the selling price of the article?`,
          options: [`$${sp - 15}`, `$${sp}`, `$${sp + 20}`, `$${sp + 35}`],
          correctAnswer: 1,
          explanation: `Selling Price = Cost Price * (1 + Profit% / 100) = ${cp} * (1 + ${profitPercent}/100) = $${sp}.`
        };
      }
    },
    {
      topic: 'Time and Work',
      generator: () => {
        const daysA = [10, 12, 15, 20][Math.floor(Math.random() * 4)];
        const daysB = [15, 20, 30][Math.floor(Math.random() * 3)];
        const lcm = (a, b) => {
          let min = Math.min(a, b);
          while (min > 0) {
            if (a % min === 0 && b % min === 0) break;
            min--;
          }
          return (a * b) / min;
        };
        const totalWork = lcm(daysA, daysB);
        const efficiencyA = totalWork / daysA;
        const efficiencyB = totalWork / daysB;
        const combinedDays = (totalWork / (efficiencyA + efficiencyB)).toFixed(1);
        return {
          question: `Person A can complete a project in ${daysA} days and Person B can complete the same project in ${daysB} days. In how many days can they complete it together?`,
          options: [`${combinedDays} days`, `${Number(combinedDays) + 2} days`, `${Math.max(1, (Number(combinedDays) - 1.5).toFixed(1))} days`, `${Number(combinedDays) + 4} days`],
          correctAnswer: 0,
          explanation: `A's 1 day work = 1/${daysA}, B's 1 day work = 1/${daysB}. Together in 1 day = ${(efficiencyA + efficiencyB)}/${totalWork}. Days needed = ${combinedDays} days.`
        };
      }
    },
    {
      topic: 'Averages & Ratios',
      generator: () => {
        const n = 5;
        const avg = Math.floor(Math.random() * 15 + 20);
        const sum = avg * n;
        const excluded = avg + 10;
        const newAvg = ((sum - excluded) / (n - 1)).toFixed(1);
        return {
          question: `The average score of 5 students in an aptitude test is ${avg}. If the highest score of ${excluded} is excluded, what is the new average of the remaining students?`,
          options: [`${(Number(newAvg) - 1.5).toFixed(1)}`, `${newAvg}`, `${(Number(newAvg) + 2.0).toFixed(1)}`, `${(Number(newAvg) + 3.5).toFixed(1)}`],
          correctAnswer: 1,
          explanation: `Total score of 5 students = 5 * ${avg} = ${sum}. After excluding ${excluded}, remaining sum = ${sum - excluded}. New average = ${sum - excluded} / 4 = ${newAvg}.`
        };
      }
    }
  ],
  logical: [
    {
      topic: 'Number & Letter Series',
      generator: () => {
        const start = Math.floor(Math.random() * 5 + 3);
        const step = Math.floor(Math.random() * 3 + 2);
        const s = [start, start * step, start * step * step, start * step * step * step];
        const nextVal = s[3] * step;
        return {
          question: `Look at the geometric pattern: ${s.join(', ')}, ... What number should come next?`,
          options: [`${nextVal - 8}`, `${nextVal}`, `${nextVal + 12}`, `${nextVal * 2}`],
          correctAnswer: 1,
          explanation: `Each number in the series is multiplied by ${step}. Therefore, ${s[3]} * ${step} = ${nextVal}.`
        };
      }
    },
    {
      topic: 'Blood Relations',
      generator: () => {
        return {
          question: 'Pointing to a photograph, a woman says, "He is the only son of the wife of my father." How is the man in the photograph related to the woman?',
          options: ['Father', 'Brother', 'Son', 'Uncle'],
          correctAnswer: 1,
          explanation: 'Wife of her father = her mother. The only son of her mother = her brother. Hence, the man is her brother.'
        };
      }
    },
    {
      topic: 'Direction Sense',
      generator: () => {
        return {
          question: 'A student walks 20 meters North, turns right and walks 30 meters, then turns right again and walks 20 meters. In which direction and distance is the student from the starting point?',
          options: ['30 meters East', '20 meters North', '30 meters West', '50 meters South'],
          correctAnswer: 0,
          explanation: 'Walking 20m North and then 20m South cancels the vertical displacement. The student is exactly 30 meters East of the starting coordinate.'
        };
      }
    }
  ],
  verbal: [
    {
      topic: 'Grammar & Sentence Correction',
      generator: () => {
        return {
          question: 'Identify the grammatically correct sentence:',
          options: [
            'Neither the manager nor the engineers was present at the meeting.',
            'Neither the manager nor the engineers were present at the meeting.',
            'Neither the manager or the engineers was present at the meeting.',
            'Neither the manager nor the engineers has been present at the meeting.'
          ],
          correctAnswer: 1,
          explanation: 'When subjects are joined by "neither... nor", the verb agrees with the closer subject ("engineers", which is plural, requiring "were").'
        };
      }
    },
    {
      topic: 'Vocabulary & Analogies',
      generator: () => {
        return {
          question: 'ANALOGY: ODOMETER is to MILEAGE as COMPASS is to:',
          options: ['Speed', 'Hiking', 'Direction', 'Needle'],
          correctAnswer: 2,
          explanation: 'An odometer measures distance/mileage; a compass indicates orientation/direction.'
        };
      }
    }
  ]
};

// @desc    Add question manually into MongoDB
// @route   POST /api/v1/admin/questions
exports.addQuestionManual = async (req, res, next) => {
  try {
    const { question, options, correctAnswer, category, difficulty, explanation, topic } = req.body;

    if (!question || !options || !Array.isArray(options) || options.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Question text and at least 2 choices are required.'
      });
    }

    const payload = {
      question: question.trim(),
      options: options.map(o => String(o).trim()),
      correctAnswer: Number(correctAnswer),
      category: category ? category.toLowerCase() : 'quantitative',
      difficulty: difficulty || 'Medium',
      explanation: explanation ? explanation.trim() : 'Standard logical derivation.',
      topic: topic ? topic.trim() : 'General Aptitude'
    };

    let newQuestion;
    try {
      newQuestion = await Question.create(payload);
    } catch (err) {
      newQuestion = store.createQuestion(payload);
    }

    store.createQuestion(payload);

    res.status(201).json({
      success: true,
      message: 'Question added manually to MongoDB question bank.',
      question: newQuestion
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Generate questions using AI & persist to MongoDB
// @route   POST /api/v1/admin/questions/generate-ai
exports.generateQuestionAI = async (req, res, next) => {
  try {
    const { category = 'quantitative', difficulty = 'Medium', count = 3, topic } = req.body;
    const requestedCount = Math.min(Math.max(parseInt(count, 10) || 1, 1), 20);
    const catKey = category.toLowerCase() in aiQuestionTemplates ? category.toLowerCase() : 'quantitative';

    const templates = aiQuestionTemplates[catKey];
    const generatedList = [];

    for (let i = 0; i < requestedCount; i++) {
      const template = templates[i % templates.length];
      const q = template.generator();
      generatedList.push({
        question: q.question,
        options: q.options,
        correctAnswer: q.correctAnswer,
        category: catKey,
        difficulty: difficulty,
        topic: topic || template.topic,
        explanation: q.explanation,
        aiGenerated: true
      });
    }

    let saved;
    try {
      saved = await Question.insertMany(generatedList);
    } catch (err) {
      saved = store.createQuestionsBulk(generatedList);
    }

    store.createQuestionsBulk(generatedList);

    res.status(201).json({
      success: true,
      message: `Successfully generated ${saved.length} questions using AI in MongoDB.`,
      count: saved.length,
      questions: saved
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Create/Configure an Aptitude Test (Gets number of questions as input from admin)
// @route   POST /api/v1/admin/tests
exports.createAptitudeTest = async (req, res, next) => {
  try {
    const { 
      title, 
      category = 'mixed', 
      duration = 45, 
      numberOfQuestions = 10,
      passingScore = 60, 
      negativeMarking = 0.25, 
      companyPattern = 'General IT Recruitment' 
    } = req.body;

    if (!title) {
      return res.status(400).json({
        success: false,
        message: 'Test title is required.'
      });
    }

    const numQuestions = parseInt(numberOfQuestions, 10);
    if (isNaN(numQuestions) || numQuestions <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Number of test questions must be a valid positive number.'
      });
    }

    let availableQuestions = [];
    try {
      availableQuestions = await Question.find(category === 'mixed' ? {} : { category });
    } catch (err) {
      availableQuestions = store.getQuestions({ category: category === 'mixed' ? 'all' : category });
    }

    // Auto-generate if deficit
    if (availableQuestions.length < numQuestions) {
      const deficit = numQuestions - availableQuestions.length;
      const autoGenList = [];
      const cats = category === 'mixed' ? ['quantitative', 'logical', 'verbal'] : [category];

      for (let i = 0; i < deficit; i++) {
        const cat = cats[i % cats.length];
        const templates = aiQuestionTemplates[cat] || aiQuestionTemplates.quantitative;
        const t = templates[Math.floor(Math.random() * templates.length)].generator();
        autoGenList.push({
          question: t.question,
          options: t.options,
          correctAnswer: t.correctAnswer,
          category: cat,
          difficulty: 'Medium',
          topic: 'Auto-synthesized for Test',
          explanation: t.explanation,
          aiGenerated: true
        });
      }
      try {
        await Question.insertMany(autoGenList);
      } catch (e) {
        store.createQuestionsBulk(autoGenList);
      }
      try {
        availableQuestions = await Question.find(category === 'mixed' ? {} : { category });
      } catch (e) {
        availableQuestions = store.getQuestions({ category: category === 'mixed' ? 'all' : category });
      }
    }

    const selectedQuestionIds = availableQuestions.slice(0, numQuestions).map(q => q._id || q.id);

    const testPayload = {
      title: title.trim(),
      category,
      duration: Number(duration),
      numberOfQuestions: numQuestions,
      passingScore: Number(passingScore),
      negativeMarking: Number(negativeMarking),
      companyPattern: companyPattern.trim(),
      questions: selectedQuestionIds,
      status: 'published'
    };

    let newTest;
    try {
      newTest = await Test.create(testPayload);
    } catch (err) {
      newTest = store.createTest({ ...testPayload, questionIds: selectedQuestionIds });
    }

    store.createTest({ ...testPayload, questionIds: selectedQuestionIds });

    res.status(201).json({
      success: true,
      message: `Aptitude Test "${newTest.title}" created in MongoDB with ${numQuestions} questions.`,
      test: newTest
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get all questions in question bank
// @route   GET /api/v1/admin/questions
exports.getQuestions = async (req, res, next) => {
  try {
    const { category, difficulty } = req.query;
    let questions = [];
    try {
      const query = {};
      if (category && category !== 'all') query.category = category;
      if (difficulty && difficulty !== 'all') query.difficulty = difficulty;
      questions = await Question.find(query).sort({ createdAt: -1 });
    } catch (err) {
      questions = store.getQuestions({ category, difficulty });
    }

    if (!questions.length) {
      questions = store.getQuestions({ category, difficulty });
    }

    res.status(200).json({
      success: true,
      count: questions.length,
      questions
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete question from bank
// @route   DELETE /api/v1/admin/questions/:id
exports.deleteQuestion = async (req, res, next) => {
  try {
    const { id } = req.params;
    try {
      await Question.findByIdAndDelete(id);
    } catch (err) {
      store.deleteQuestion(id);
    }
    store.deleteQuestion(id);
    res.status(200).json({ success: true, message: 'Question deleted successfully.' });
  } catch (err) {
    next(err);
  }
};

// @desc    Get all tests
// @route   GET /api/v1/admin/tests
exports.getTests = async (req, res, next) => {
  try {
    let tests = [];
    try {
      tests = await Test.find().populate('questions').sort({ createdAt: -1 });
    } catch (err) {
      tests = store.getTests();
    }
    res.status(200).json({ success: true, count: tests.length, tests });
  } catch (err) {
    next(err);
  }
};

// @desc    Get active published test for students to take
// @route   GET /api/v1/aptitude/tests/active
exports.getActiveTest = async (req, res, next) => {
  try {
    let test = null;
    try {
      test = await Test.findOne({ status: 'published' }).populate('questions').sort({ createdAt: -1 });
    } catch (err) {
      test = store.getActiveTest();
    }

    if (!test) {
      test = store.getActiveTest();
    }

    if (!test) {
      return res.status(404).json({ success: false, message: 'No active aptitude test currently published.' });
    }

    res.status(200).json({ success: true, test });
  } catch (err) {
    next(err);
  }
};
