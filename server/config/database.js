const mongoose = require('mongoose');
require('dotenv').config();


const connectDB = async () => {
  try {
    console.log(process.env.PORT +"its port");
    const mongoURI = process.env.MONGODB_URI;
    
    if (!mongoURI) {
      throw new Error('MONGODB_URI is not defined in environment variables');
    }

    const conn = await mongoose.connect(mongoURI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`);
    console.error('Please check your MONGODB_URI in the .env file');
    process.exit(1);
  }
};

module.exports = connectDB;

