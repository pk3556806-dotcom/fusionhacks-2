import { v4 as uuidv4 } from 'uuid';
import {
  User,
  Hackathon,
  Team,
  Registration,
  Notification,
  type IUser,
  type IHackathon,
  type ITeam,
  type IRegistration,
  type INotification,
} from './mongoModels';

export interface IStorage {
  getUser(id: string): Promise<IUser | undefined>;
  upsertUser(user: Partial<IUser>): Promise<IUser>;
  updateUserProfile(userId: string, data: Partial<IUser>): Promise<IUser>;

  createHackathon(hackathon: Partial<IHackathon>): Promise<IHackathon>;
  getHackathon(id: string): Promise<IHackathon | undefined>;
  getAllHackathons(): Promise<IHackathon[]>;
  getUpcomingHackathons(): Promise<IHackathon[]>;
  updateHackathon(id: string, data: Partial<IHackathon>): Promise<IHackathon>;

  createTeam(team: Partial<ITeam>): Promise<ITeam>;
  getTeam(id: string): Promise<ITeam | undefined>;
  getTeamsByUser(userId: string): Promise<ITeam[]>;
  getTeamsByHackathon(hackathonId: string): Promise<ITeam[]>;
  updateTeamSubmission(teamId: string, submission: Partial<ITeam>): Promise<ITeam>;
  updateTeamScore(teamId: string, score: number): Promise<ITeam>;

  createRegistration(registration: Partial<IRegistration>): Promise<IRegistration>;
  getRegistration(id: string): Promise<IRegistration | undefined>;
  getRegistrationsByUser(userId: string): Promise<IRegistration[]>;
  getRegistrationsByHackathon(hackathonId: string): Promise<IRegistration[]>;
  getUserHackathonRegistration(userId: string, hackathonId: string): Promise<IRegistration | undefined>;
  updateRegistrationPayment(id: string, paymentStatus: string, stripePaymentIntentId?: string): Promise<IRegistration>;
  getAllRegistrations(): Promise<IRegistration[]>;

  createNotification(notification: Partial<INotification>): Promise<INotification>;
  getUserNotifications(userId: string): Promise<INotification[]>;
  markNotificationRead(id: string): Promise<INotification>;

  getTopTeams(limit?: number): Promise<ITeam[]>;
}

export class MongoStorage implements IStorage {
  async getUser(id: string): Promise<IUser | undefined> {
    return User.findOne({ id }).lean();
  }

  async upsertUser(userData: Partial<IUser>): Promise<IUser> {
    const id = userData.id || uuidv4();
    return User.findOneAndUpdate(
      { id },
      { ...userData, id, updatedAt: new Date() },
      { upsert: true, new: true }
    );
  }

  async updateUserProfile(userId: string, data: Partial<IUser>): Promise<IUser> {
    return User.findOneAndUpdate(
      { id: userId },
      { ...data, updatedAt: new Date() },
      { new: true }
    );
  }

  async createHackathon(hackathonData: Partial<IHackathon>): Promise<IHackathon> {
    const id = hackathonData.id || uuidv4();
    return Hackathon.create({ ...hackathonData, id });
  }

  async getHackathon(id: string): Promise<IHackathon | undefined> {
    return Hackathon.findOne({ id }).lean();
  }

  async getAllHackathons(): Promise<IHackathon[]> {
    return Hackathon.find().sort({ startDate: -1 }).lean();
  }

  async getUpcomingHackathons(): Promise<IHackathon[]> {
    return Hackathon.find({ status: { $in: ['upcoming', 'active'] } })
      .sort({ startDate: 1 })
      .lean();
  }

  async updateHackathon(id: string, data: Partial<IHackathon>): Promise<IHackathon> {
    return Hackathon.findOneAndUpdate(
      { id },
      { ...data, updatedAt: new Date() },
      { new: true }
    );
  }

  async createTeam(teamData: Partial<ITeam>): Promise<ITeam> {
    const id = teamData.id || uuidv4();
    return Team.create({ ...teamData, id });
  }

  async getTeam(id: string): Promise<ITeam | undefined> {
    return Team.findOne({ id }).lean();
  }

  async getTeamsByUser(userId: string): Promise<ITeam[]> {
    return Team.find({
      $or: [{ leaderId: userId }, { memberIds: userId }],
    })
      .sort({ createdAt: -1 })
      .lean();
  }

  async getTeamsByHackathon(hackathonId: string): Promise<ITeam[]> {
    return Team.find({ hackathonId })
      .sort({ score: -1, createdAt: -1 })
      .lean();
  }

  async updateTeamSubmission(teamId: string, submission: Partial<ITeam>): Promise<ITeam> {
    return Team.findOneAndUpdate(
      { id: teamId },
      { ...submission, submittedAt: new Date() },
      { new: true }
    );
  }

  async updateTeamScore(teamId: string, score: number): Promise<ITeam> {
    return Team.findOneAndUpdate(
      { id: teamId },
      { score },
      { new: true }
    );
  }

  async createRegistration(registrationData: Partial<IRegistration>): Promise<IRegistration> {
    const id = registrationData.id || uuidv4();
    return Registration.create({ ...registrationData, id });
  }

  async getRegistration(id: string): Promise<IRegistration | undefined> {
    return Registration.findOne({ id }).lean();
  }

  async getRegistrationsByUser(userId: string): Promise<IRegistration[]> {
    return Registration.find({ userId }).sort({ registeredAt: -1 }).lean();
  }

  async getRegistrationsByHackathon(hackathonId: string): Promise<IRegistration[]> {
    return Registration.find({ hackathonId }).sort({ registeredAt: -1 }).lean();
  }

  async getUserHackathonRegistration(userId: string, hackathonId: string): Promise<IRegistration | undefined> {
    return Registration.findOne({ userId, hackathonId }).lean();
  }

  async updateRegistrationPayment(
    id: string,
    paymentStatus: string,
    stripePaymentIntentId?: string
  ): Promise<IRegistration> {
    return Registration.findOneAndUpdate(
      { id },
      { paymentStatus, stripePaymentIntentId },
      { new: true }
    );
  }

  async getAllRegistrations(): Promise<IRegistration[]> {
    return Registration.find().sort({ registeredAt: -1 }).lean();
  }

  async createNotification(notificationData: Partial<INotification>): Promise<INotification> {
    const id = notificationData.id || uuidv4();
    return Notification.create({ ...notificationData, id });
  }

  async getUserNotifications(userId: string): Promise<INotification[]> {
    return Notification.find({ userId }).sort({ createdAt: -1 }).limit(50).lean();
  }

  async markNotificationRead(id: string): Promise<INotification> {
    return Notification.findOneAndUpdate(
      { id },
      { read: true },
      { new: true }
    );
  }

  async getTopTeams(limit: number = 50): Promise<ITeam[]> {
    return Team.find({ score: { $gt: 0 } })
      .sort({ score: -1, createdAt: -1 })
      .limit(limit)
      .lean();
  }
}

export const mongoStorage = new MongoStorage();
