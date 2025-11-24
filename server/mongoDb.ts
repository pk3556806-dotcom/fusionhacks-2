import mongoose from 'mongoose';

let isConnected = false;

export async function connectToMongo() {
  if (isConnected) {
    return;
  }

  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/fusionhacklabs';
    
    await mongoose.connect(mongoUri, {
      retryWrites: true,
      w: 'majority',
    });

    isConnected = true;
    console.log('MongoDB connected successfully');
  } catch (error) {
    console.error('MongoDB connection failed:', error);
    throw error;
  }
}

export async function disconnectFromMongo() {
  if (isConnected) {
    await mongoose.disconnect();
    isConnected = false;
    console.log('MongoDB disconnected');
  }
}

export default mongoose;
