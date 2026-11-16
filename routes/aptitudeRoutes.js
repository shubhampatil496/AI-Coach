const express = require('express');
const router = express.Router();
const { getActiveTest } = require('../controllers/aptitudeAdminController');

router.get('/tests/active', getActiveTest);

module.exports = router;
