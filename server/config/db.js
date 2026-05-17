const mongoose = require('mongoose');

const connectDB = async () => {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/smart_panchayat';
  try {
    const conn = await mongoose.connect(uri);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    // Don't kill the whole process — let the HTTP server keep serving public
    // endpoints (e.g. /, /api/auth/login validation) so the operator can see
    // what's wrong without the whole server going down. Endpoints that need
    // Mongo will fail individually with a clear error.
    console.error(`Error connecting to MongoDB: ${error.message}`);
    console.error('Server is staying up; Mongo-backed endpoints will fail until the database is reachable.');
  }

  // Surface later disconnects/errors instead of letting them go silent.
  mongoose.connection.on('error', (err) => console.error('MongoDB connection error:', err.message));
  mongoose.connection.on('disconnected', () => console.warn('MongoDB disconnected'));
};

module.exports = connectDB;
