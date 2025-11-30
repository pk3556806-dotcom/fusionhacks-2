export type User = {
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
  createdAt?: string;
  updatedAt?: string;
};

export type Hackathon = {
  id: string;
  title: string;
  description: string;
  imageUrl?: string;
  startDate: string;
  endDate: string;
  registrationDeadline: string;
  maxTeamSize?: number;
  registrationFee?: number;
  stripePriceId?: string;
  status: string;
  prizes?: string[];
  rules?: string;
  schedule?: any;
  createdAt?: string;
  updatedAt?: string;
};

export type Team = {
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
  submittedAt?: string;
  score?: number;
  createdAt?: string;
};

export type Registration = {
  id: string;
  userId: string;
  hackathonId: string;
  teamId?: string;
  paymentStatus?: string;
  stripePaymentIntentId?: string;
  registeredAt?: string;
};

export type Notification = {
  id: string;
  userId: string;
  title?: string;
  message: string;
  type?: string;
  read?: boolean;
  hackathonId?: string;
  createdAt?: string;
};
