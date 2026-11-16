const express = require('express');
const router = express.Router();

const authRoutes = require('./authRoutes');
const adminRoutes = require('./adminRoutes');
const aptitudeRoutes = require('./aptitudeRoutes');

router.use('/auth', authRoutes);
router.use('/admin', adminRoutes);
router.use('/aptitude', aptitudeRoutes);

module.exports = router;
