const mongoose = require('mongoose');
const { DATABASE_URL } = require('./env');
const logger = require('../utils/logger');

let isMongoConnected = false;

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(DATABASE_URL, {
      serverSelectionTimeoutMS: 3000,
    });
    isMongoConnected = true;
    logger.info(`MongoDB Connected successfully to host: ${conn.connection.host}, database: ${conn.connection.name}`);
    return conn;
  } catch (err) {
    isMongoConnected = false;
    logger.warn(`MongoDB direct connection warning: ${err.message}. Retrying or using fallback.`);
  }
};

const getDBStatus = () => isMongoConnected;

module.exports = { connectDB, getDBStatus };
