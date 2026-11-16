const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const dataDir = path.join(__dirname, '../data');
const dataFilePath = path.join(dataDir, 'db.json');

// Ensure directory exists
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Initial mock question bank for campus aptitude
const defaultQuestions = [
  {
    id: 'q-1',
    question: 'A train 240 m in length crosses a telegraph post in 16 seconds. What is the speed of the train in km/hr?',
    options: ['48 km/hr', '54 km/hr', '60 km/hr', '72 km/hr'],
    correctAnswer: 1, // index of '54 km/hr'
    category: 'quantitative',
    difficulty: 'Easy',
    topic: 'Speed, Time & Distance',
    explanation: 'Speed = Distance / Time = 240 / 16 = 15 m/sec. Convert to km/hr: 15 * (18 / 5) = 54 km/hr.',
    createdAt: new Date().toISOString()
  },
  {
    id: 'q-2',
    question: 'A and B can do a piece of work in 12 days, B and C in 15 days, and C and A in 20 days. How long will A alone take to finish the work?',
    options: ['20 days', '30 days', '40 days', '60 days'],
    correctAnswer: 1, // index of '30 days'
    category: 'quantitative',
    difficulty: 'Medium',
    topic: 'Time and Work',
    explanation: '2(A + B + C)\'s 1 day work = 1/12 + 1/15 + 1/20 = 12/60 = 1/5. (A + B + C)\'s 1 day work = 1/10. A\'s 1 day work = 1/10 - 1/15 = 1/30. A takes 30 days.',
    createdAt: new Date().toISOString()
  },
  {
    id: 'q-3',
    question: 'Statements: All mangoes are golden. No golden things are cheap. Conclusions: 1. All mangoes are cheap. 2. Golden things are not mangoes.',
    options: ['Only conclusion 1 follows', 'Only conclusion 2 follows', 'Neither 1 nor 2 follows', 'Both 1 and 2 follow'],
    correctAnswer: 2, // 'Neither 1 nor 2 follows'
    category: 'logical',
    difficulty: 'Medium',
    topic: 'Syllogisms',
    explanation: 'Since mangoes are golden and golden things are not cheap, mangoes cannot be cheap (negates 1). Golden things can include mangoes (negates 2). Hence neither follows.',
    createdAt: new Date().toISOString()
  },
  {
    id: 'q-4',
    question: 'Choose the word which is most nearly the OPPOSITE in meaning to the given word: CANDID',
    options: ['Frank', 'Devious', 'Direct', 'Blunt'],
    correctAnswer: 1, // 'Devious'
    category: 'verbal',
    difficulty: 'Easy',
    topic: 'Antonyms',
    explanation: 'Candid means truthful and straightforward. Devious means deceitful or underhanded, which is the exact antonym.',
    createdAt: new Date().toISOString()
  },
  {
    id: 'q-5',
    question: 'If "CLOUD" is coded as "ENQWF", how is "RAINY" coded in that language?',
    options: ['TCOPA', 'TCKPA', 'TCKPB', 'UBKPA'],
    correctAnswer: 1, // 'TCKPA'
    category: 'logical',
    difficulty: 'Medium',
    topic: 'Coding-Decoding',
    explanation: 'Pattern is +2 for each letter: R(+2)->T, A(+2)->C, I(+2)->K, N(+2)->P, Y(+2)->A. Hence, TCKPA.',
    createdAt: new Date().toISOString()
  }
];

const loadData = () => {
  try {
    if (fs.existsSync(dataFilePath)) {
      const raw = fs.readFileSync(dataFilePath, 'utf8');
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error('Error reading db.json, initializing fresh store:', err);
  }

  const initial = {
    users: [],
    questions: defaultQuestions,
    tests: [
      {
        id: 'test-default',
        title: 'TCS NQT Standard Aptitude Mock Test',
        category: 'mixed',
        duration: 45, // mins
        numberOfQuestions: 5,
        passingScore: 60,
        negativeMarking: 0.25,
        companyPattern: 'TCS NQT',
        questionIds: defaultQuestions.map(q => q.id),
        status: 'published',
        createdAt: new Date().toISOString()
      }
    ]
  };
  saveData(initial);
  return initial;
};

const saveData = (data) => {
  try {
    fs.writeFileSync(dataFilePath, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error('Error saving db.json:', err);
  }
};

const store = {
  // Users
  createUser: (userData) => {
    const data = loadData();
    const newUser = {
      id: 'usr_' + crypto.randomBytes(6).toString('hex'),
      createdAt: new Date().toISOString(),
      ...userData
    };
    data.users.push(newUser);
    saveData(data);
    return newUser;
  },

  findUserByEmail: (email) => {
    const data = loadData();
    return data.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  },

  findUserById: (id) => {
    const data = loadData();
    return data.users.find(u => u.id === id);
  },

  // Questions
  createQuestion: (qData) => {
    const data = loadData();
    const newQuestion = {
      id: 'q_' + crypto.randomBytes(6).toString('hex'),
      createdAt: new Date().toISOString(),
      ...qData
    };
    data.questions.unshift(newQuestion);
    saveData(data);
    return newQuestion;
  },

  createQuestionsBulk: (questionsList) => {
    const data = loadData();
    const created = questionsList.map(q => ({
      id: 'q_' + crypto.randomBytes(6).toString('hex'),
      createdAt: new Date().toISOString(),
      ...q
    }));
    data.questions.unshift(...created);
    saveData(data);
    return created;
  },

  getQuestions: (filter = {}) => {
    const data = loadData();
    let res = [...data.questions];
    if (filter.category && filter.category !== 'all') {
      res = res.filter(q => q.category.toLowerCase() === filter.category.toLowerCase());
    }
    if (filter.difficulty && filter.difficulty !== 'all') {
      res = res.filter(q => q.difficulty.toLowerCase() === filter.difficulty.toLowerCase());
    }
    return res;
  },

  deleteQuestion: (id) => {
    const data = loadData();
    const idx = data.questions.findIndex(q => q.id === id);
    if (idx !== -1) {
      data.questions.splice(idx, 1);
      saveData(data);
      return true;
    }
    return false;
  },

  // Tests
  createTest: (testData) => {
    const data = loadData();
    const newTest = {
      id: 'test_' + crypto.randomBytes(6).toString('hex'),
      createdAt: new Date().toISOString(),
      status: 'published',
      ...testData
    };
    data.tests.unshift(newTest);
    saveData(data);
    return newTest;
  },

  getTests: () => {
    const data = loadData();
    return data.tests;
  },

  getActiveTest: () => {
    const data = loadData();
    // Return the latest published test
    const activeTest = data.tests.find(t => t.status === 'published') || data.tests[0];
    if (!activeTest) return null;

    // Attach full question objects for the test questions
    const questionMap = new Map(data.questions.map(q => [q.id, q]));
    let attachedQuestions = (activeTest.questionIds || [])
      .map(id => questionMap.get(id))
      .filter(Boolean);

    // If active test needs N questions and questionIds has fewer or none, pick from question bank
    if (attachedQuestions.length < activeTest.numberOfQuestions) {
      const remaining = data.questions.filter(q => !activeTest.questionIds?.includes(q.id));
      const needed = activeTest.numberOfQuestions - attachedQuestions.length;
      attachedQuestions.push(...remaining.slice(0, needed));
    }

    return {
      ...activeTest,
      questions: attachedQuestions.slice(0, activeTest.numberOfQuestions)
    };
  }
};

module.exports = store;
