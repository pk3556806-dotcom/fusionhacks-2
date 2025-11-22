// Reference: javascript_database and javascript_log_in_with_replit blueprints
import {
  users,
  hackathons,
  teams,
  registrations,
  notifications,
  type User,
  type UpsertUser,
  type Hackathon,
  type InsertHackathon,
  type Team,
  type InsertTeam,
  type Registration,
  type InsertRegistration,
  type Notification,
  type InsertNotification,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, sql, or } from "drizzle-orm";

export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserProfile(userId: string, data: Partial<User>): Promise<User>;

  // Hackathon operations
  createHackathon(hackathon: InsertHackathon): Promise<Hackathon>;
  getHackathon(id: string): Promise<Hackathon | undefined>;
  getAllHackathons(): Promise<Hackathon[]>;
  getUpcomingHackathons(): Promise<Hackathon[]>;
  updateHackathon(id: string, data: Partial<Hackathon>): Promise<Hackathon>;

  // Team operations
  createTeam(team: InsertTeam): Promise<Team>;
  getTeam(id: string): Promise<Team | undefined>;
  getTeamsByUser(userId: string): Promise<Team[]>;
  getTeamsByHackathon(hackathonId: string): Promise<Team[]>;
  updateTeamSubmission(teamId: string, submission: {
    projectTitle: string;
    projectDescription: string;
    githubUrl?: string;
    demoUrl?: string;
    videoUrl?: string;
  }): Promise<Team>;
  updateTeamScore(teamId: string, score: number): Promise<Team>;

  // Registration operations
  createRegistration(registration: InsertRegistration): Promise<Registration>;
  getRegistration(id: string): Promise<Registration | undefined>;
  getRegistrationsByUser(userId: string): Promise<Registration[]>;
  getRegistrationsByHackathon(hackathonId: string): Promise<Registration[]>;
  getUserHackathonRegistration(userId: string, hackathonId: string): Promise<Registration | undefined>;
  updateRegistrationPayment(id: string, paymentStatus: string, stripePaymentIntentId?: string): Promise<Registration>;
  getAllRegistrations(): Promise<Registration[]>;

  // Notification operations
  createNotification(notification: InsertNotification): Promise<Notification>;
  getUserNotifications(userId: string): Promise<Notification[]>;
  markNotificationRead(id: string): Promise<Notification>;

  // Leaderboard
  getTopTeams(limit?: number): Promise<Team[]>;

  // Stripe integration
  getStripeProduct(productId: string): Promise<any>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async updateUserProfile(userId: string, data: Partial<User>): Promise<User> {
    const [user] = await db
      .update(users)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  // Hackathon operations
  async createHackathon(hackathonData: InsertHackathon): Promise<Hackathon> {
    const [hackathon] = await db
      .insert(hackathons)
      .values(hackathonData)
      .returning();
    return hackathon;
  }

  async getHackathon(id: string): Promise<Hackathon | undefined> {
    const [hackathon] = await db.select().from(hackathons).where(eq(hackathons.id, id));
    return hackathon;
  }

  async getAllHackathons(): Promise<Hackathon[]> {
    return await db.select().from(hackathons).orderBy(desc(hackathons.startDate));
  }

  async getUpcomingHackathons(): Promise<Hackathon[]> {
    return await db
      .select()
      .from(hackathons)
      .where(
        or(
          eq(hackathons.status, "upcoming"),
          eq(hackathons.status, "active")
        )
      )
      .orderBy(hackathons.startDate);
  }

  async updateHackathon(id: string, data: Partial<Hackathon>): Promise<Hackathon> {
    const [hackathon] = await db
      .update(hackathons)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(hackathons.id, id))
      .returning();
    return hackathon;
  }

  // Team operations
  async createTeam(teamData: InsertTeam): Promise<Team> {
    const [team] = await db.insert(teams).values(teamData).returning();
    return team;
  }

  async getTeam(id: string): Promise<Team | undefined> {
    const [team] = await db.select().from(teams).where(eq(teams.id, id));
    return team;
  }

  async getTeamsByUser(userId: string): Promise<Team[]> {
    return await db
      .select()
      .from(teams)
      .where(
        or(
          eq(teams.leaderId, userId),
          sql`${userId} = ANY(${teams.memberIds})`
        )
      )
      .orderBy(desc(teams.createdAt));
  }

  async getTeamsByHackathon(hackathonId: string): Promise<Team[]> {
    return await db
      .select()
      .from(teams)
      .where(eq(teams.hackathonId, hackathonId))
      .orderBy(desc(teams.score), desc(teams.createdAt));
  }

  async updateTeamSubmission(teamId: string, submission: {
    projectTitle: string;
    projectDescription: string;
    githubUrl?: string;
    demoUrl?: string;
    videoUrl?: string;
  }): Promise<Team> {
    const [team] = await db
      .update(teams)
      .set({
        projectTitle: submission.projectTitle,
        projectDescription: submission.projectDescription,
        githubUrl: submission.githubUrl,
        demoUrl: submission.demoUrl,
        videoUrl: submission.videoUrl,
        submittedAt: new Date(),
      })
      .where(eq(teams.id, teamId))
      .returning();
    return team;
  }

  async updateTeamScore(teamId: string, score: number): Promise<Team> {
    const [team] = await db
      .update(teams)
      .set({ score })
      .where(eq(teams.id, teamId))
      .returning();
    return team;
  }

  // Registration operations
  async createRegistration(registrationData: InsertRegistration): Promise<Registration> {
    const [registration] = await db
      .insert(registrations)
      .values(registrationData)
      .returning();
    return registration;
  }

  async getRegistration(id: string): Promise<Registration | undefined> {
    const [registration] = await db.select().from(registrations).where(eq(registrations.id, id));
    return registration;
  }

  async getRegistrationsByUser(userId: string): Promise<Registration[]> {
    return await db
      .select()
      .from(registrations)
      .where(eq(registrations.userId, userId))
      .orderBy(desc(registrations.registeredAt));
  }

  async getRegistrationsByHackathon(hackathonId: string): Promise<Registration[]> {
    return await db
      .select()
      .from(registrations)
      .where(eq(registrations.hackathonId, hackathonId))
      .orderBy(desc(registrations.registeredAt));
  }

  async getUserHackathonRegistration(userId: string, hackathonId: string): Promise<Registration | undefined> {
    const [registration] = await db
      .select()
      .from(registrations)
      .where(
        and(
          eq(registrations.userId, userId),
          eq(registrations.hackathonId, hackathonId)
        )
      );
    return registration;
  }

  async updateRegistrationPayment(
    id: string,
    paymentStatus: string,
    stripePaymentIntentId?: string
  ): Promise<Registration> {
    const [registration] = await db
      .update(registrations)
      .set({ paymentStatus, stripePaymentIntentId })
      .where(eq(registrations.id, id))
      .returning();
    return registration;
  }

  async getAllRegistrations(): Promise<Registration[]> {
    return await db
      .select()
      .from(registrations)
      .orderBy(desc(registrations.registeredAt));
  }

  // Notification operations
  async createNotification(notificationData: InsertNotification): Promise<Notification> {
    const [notification] = await db
      .insert(notifications)
      .values(notificationData)
      .returning();
    return notification;
  }

  async getUserNotifications(userId: string): Promise<Notification[]> {
    return await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt))
      .limit(50);
  }

  async markNotificationRead(id: string): Promise<Notification> {
    const [notification] = await db
      .update(notifications)
      .set({ read: true })
      .where(eq(notifications.id, id))
      .returning();
    return notification;
  }

  // Leaderboard
  async getTopTeams(limit: number = 50): Promise<Team[]> {
    return await db
      .select()
      .from(teams)
      .where(sql`${teams.score} > 0`)
      .orderBy(desc(teams.score), desc(teams.createdAt))
      .limit(limit);
  }

  // Stripe integration
  async getStripeProduct(productId: string): Promise<any> {
    const result = await db.execute(
      sql`SELECT * FROM stripe.products WHERE id = ${productId}`
    );
    return result.rows[0] || null;
  }
}

export const storage = new DatabaseStorage();
