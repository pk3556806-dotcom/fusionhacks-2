import mongoose, { Schema, Document } from 'mongoose';

// User schema
export interface IUser extends Document {
  _id?: string;
  id: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  profileImageUrl?: string;
  bio?: string;
  github?: string;
  linkedin?: string;
  skills?: string[];
  isAdmin?: boolean;
  stripeCustomerId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>({
  id: { type: String, primary: true, required: true },
  email: { type: String, unique: true, sparse: true },
  firstName: String,
  lastName: String,
  profileImageUrl: String,
  bio: String,
  github: String,
  linkedin: String,
  skills: [String],
  isAdmin: { type: Boolean, default: false },
  stripeCustomerId: String,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

// Hackathon schema
export interface IHackathon extends Document {
  id: string;
  title: string;
  description: string;
  imageUrl?: string;
  startDate: Date;
  endDate: Date;
  registrationDeadline: Date;
  maxTeamSize: number;
  registrationFee: number;
  stripePriceId?: string;
  status: string;
  prizes?: string[];
  rules?: string;
  schedule?: any;
  createdAt: Date;
  updatedAt: Date;
}

const hackathonSchema = new Schema<IHackathon>({
  id: { type: String, required: true, unique: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  imageUrl: String,
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  registrationDeadline: { type: Date, required: true },
  maxTeamSize: { type: Number, default: 4 },
  registrationFee: { type: Number, default: 0 },
  stripePriceId: String,
  status: { type: String, default: 'upcoming' },
  prizes: [String],
  rules: String,
  schedule: Schema.Types.Mixed,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

// Team schema
export interface ITeam extends Document {
  id: string;
  hackathonId: string;
  name: string;
  leaderId: string;
  memberIds: string[];
  projectTitle?: string;
  projectDescription?: string;
  githubUrl?: string;
  demoUrl?: string;
  videoUrl?: string;
  submittedAt?: Date;
  score: number;
  createdAt: Date;
}

const teamSchema = new Schema<ITeam>({
  id: { type: String, required: true, unique: true },
  hackathonId: { type: String, required: true },
  name: { type: String, required: true },
  leaderId: { type: String, required: true },
  memberIds: [String],
  projectTitle: String,
  projectDescription: String,
  githubUrl: String,
  demoUrl: String,
  videoUrl: String,
  submittedAt: Date,
  score: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
});

// Registration schema
export interface IRegistration extends Document {
  id: string;
  userId: string;
  hackathonId: string;
  paymentStatus: string;
  stripePaymentIntentId?: string;
  registeredAt: Date;
}

const registrationSchema = new Schema<IRegistration>({
  id: { type: String, required: true, unique: true },
  userId: { type: String, required: true },
  hackathonId: { type: String, required: true },
  paymentStatus: { type: String, default: 'pending' },
  stripePaymentIntentId: String,
  registeredAt: { type: Date, default: Date.now },
});

// Notification schema
export interface INotification extends Document {
  id: string;
  userId: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: Date;
}

const notificationSchema = new Schema<INotification>({
  id: { type: String, required: true, unique: true },
  userId: { type: String, required: true },
  title: String,
  message: String,
  read: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

// Export models
export const User = mongoose.model<IUser>('User', userSchema);
export const Hackathon = mongoose.model<IHackathon>('Hackathon', hackathonSchema);
export const Team = mongoose.model<ITeam>('Team', teamSchema);
export const Registration = mongoose.model<IRegistration>('Registration', registrationSchema);
export const Notification = mongoose.model<INotification>('Notification', notificationSchema);
