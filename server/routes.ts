import type { Express } from "express";
import { createServer, type Server } from "http";
import express from "express";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { stripeService } from "./stripeService";
import { WebhookHandlers } from "./webhookHandlers";
import { runMigrations } from 'stripe-replit-sync';
import { getStripeSync } from "./stripeClient";

export async function registerRoutes(app: Express): Promise<Server> {
  // Initialize Stripe
  const databaseUrl = process.env.DATABASE_URL;
  if (databaseUrl) {
    try {
      console.log('Initializing Stripe schema...');
      await runMigrations({ databaseUrl, schema: 'stripe' });
      console.log('Stripe schema ready');

      const stripeSync = await getStripeSync();
      console.log('Setting up managed webhook...');
      const webhookBaseUrl = `https://${process.env.REPLIT_DOMAINS?.split(',')[0]}`;
      const { webhook, uuid } = await stripeSync.findOrCreateManagedWebhook(
        `${webhookBaseUrl}/api/stripe/webhook`,
        { enabled_events: ['*'], description: 'Managed webhook for Stripe sync' }
      );
      console.log(`Webhook configured: ${webhook.url} (UUID: ${uuid})`);

      // Start syncing backfill in the background
      stripeSync.syncBackfill()
        .then(() => console.log('Stripe data synced'))
        .catch((err: Error) => console.error('Error syncing Stripe data:', err));
    } catch (error) {
      console.error('Failed to initialize Stripe:', error);
    }
  }

  // Register Stripe webhook route BEFORE express.json()
  app.post(
    '/api/stripe/webhook/:uuid',
    express.raw({ type: 'application/json' }),
    async (req, res) => {
      const signature = req.headers['stripe-signature'];
      if (!signature) {
        return res.status(400).json({ error: 'Missing stripe-signature' });
      }

      try {
        const sig = Array.isArray(signature) ? signature[0] : signature;
        if (!Buffer.isBuffer(req.body)) {
          console.error('STRIPE WEBHOOK ERROR: req.body is not a Buffer');
          return res.status(500).json({ error: 'Webhook processing error' });
        }

        const { uuid } = req.params;
        await WebhookHandlers.processWebhook(req.body as Buffer, sig, uuid);
        res.status(200).json({ received: true });
      } catch (error: any) {
        console.error('Webhook error:', error.message);
        res.status(400).json({ error: 'Webhook processing error' });
      }
    }
  );

  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Profile routes
  app.put('/api/profile', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { bio, github, linkedin, skills } = req.body;
      
      const user = await storage.updateUserProfile(userId, {
        bio,
        github,
        linkedin,
        skills,
      });
      
      res.json(user);
    } catch (error) {
      console.error("Error updating profile:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  // Hackathon routes
  app.get('/api/hackathons', isAuthenticated, async (req, res) => {
    try {
      const { status } = req.query;
      
      if (status === 'upcoming') {
        const hackathons = await storage.getUpcomingHackathons();
        return res.json(hackathons);
      }
      
      const hackathons = await storage.getAllHackathons();
      res.json(hackathons);
    } catch (error) {
      console.error("Error fetching hackathons:", error);
      res.status(500).json({ message: "Failed to fetch hackathons" });
    }
  });

  app.get('/api/hackathons/:id', isAuthenticated, async (req, res) => {
    try {
      const { id } = req.params;
      const hackathon = await storage.getHackathon(id);
      
      if (!hackathon) {
        return res.status(404).json({ message: "Hackathon not found" });
      }
      
      res.json(hackathon);
    } catch (error) {
      console.error("Error fetching hackathon:", error);
      res.status(500).json({ message: "Failed to fetch hackathon" });
    }
  });

  app.get('/api/hackathons/:id/registered', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user.claims.sub;
      
      const registration = await storage.getUserHackathonRegistration(userId, id);
      res.json({ registered: !!registration });
    } catch (error) {
      console.error("Error checking registration:", error);
      res.status(500).json({ message: "Failed to check registration" });
    }
  });

  // Registration routes
  app.post('/api/registrations', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { hackathonId } = req.body;
      
      if (!hackathonId) {
        return res.status(400).json({ message: "Hackathon ID required" });
      }
      
      // Check if already registered
      const existing = await storage.getUserHackathonRegistration(userId, hackathonId);
      if (existing) {
        return res.status(400).json({ message: "Already registered for this hackathon" });
      }
      
      const hackathon = await storage.getHackathon(hackathonId);
      if (!hackathon) {
        return res.status(404).json({ message: "Hackathon not found" });
      }
      
      // Free registration
      const registration = await storage.createRegistration({
        userId,
        hackathonId,
        paymentStatus: hackathon.registrationFee > 0 ? "pending" : "completed",
      });
      
      res.json(registration);
    } catch (error) {
      console.error("Error creating registration:", error);
      res.status(500).json({ message: "Failed to create registration" });
    }
  });

  app.get('/api/registrations/my', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const registrations = await storage.getRegistrationsByUser(userId);
      
      // Fetch hackathon details for each registration
      const withHackathons = await Promise.all(
        registrations.map(async (reg) => {
          const hackathon = await storage.getHackathon(reg.hackathonId);
          return { ...reg, hackathon };
        })
      );
      
      res.json(withHackathons);
    } catch (error) {
      console.error("Error fetching registrations:", error);
      res.status(500).json({ message: "Failed to fetch registrations" });
    }
  });

  // Team routes
  app.post('/api/teams', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { name, hackathonId } = req.body;
      
      if (!name || !hackathonId) {
        return res.status(400).json({ message: "Name and hackathon ID required" });
      }
      
      const team = await storage.createTeam({
        name,
        hackathonId,
        leaderId: userId,
        memberIds: [],
      });
      
      res.json(team);
    } catch (error) {
      console.error("Error creating team:", error);
      res.status(500).json({ message: "Failed to create team" });
    }
  });

  app.get('/api/teams/my', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const teams = await storage.getTeamsByUser(userId);
      
      // Fetch hackathon details for each team
      const withHackathons = await Promise.all(
        teams.map(async (team) => {
          const hackathon = await storage.getHackathon(team.hackathonId);
          return { ...team, hackathon };
        })
      );
      
      res.json(withHackathons);
    } catch (error) {
      console.error("Error fetching teams:", error);
      res.status(500).json({ message: "Failed to fetch teams" });
    }
  });

  app.post('/api/teams/:id/submit', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { id } = req.params;
      const { projectTitle, projectDescription, githubUrl, demoUrl, videoUrl } = req.body;
      
      if (!projectTitle || !projectDescription) {
        return res.status(400).json({ message: "Project title and description required" });
      }
      
      const team = await storage.getTeam(id);
      if (!team) {
        return res.status(404).json({ message: "Team not found" });
      }
      
      // Check if user is team leader
      if (team.leaderId !== userId) {
        return res.status(403).json({ message: "Only team leader can submit project" });
      }
      
      const updatedTeam = await storage.updateTeamSubmission(id, {
        projectTitle,
        projectDescription,
        githubUrl,
        demoUrl,
        videoUrl,
      });
      
      res.json(updatedTeam);
    } catch (error) {
      console.error("Error submitting project:", error);
      res.status(500).json({ message: "Failed to submit project" });
    }
  });

  // Notification routes
  app.get('/api/notifications', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const notifications = await storage.getUserNotifications(userId);
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ message: "Failed to fetch notifications" });
    }
  });

  app.post('/api/notifications/:id/read', isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const notification = await storage.markNotificationRead(id);
      res.json(notification);
    } catch (error) {
      console.error("Error marking notification read:", error);
      res.status(500).json({ message: "Failed to mark notification read" });
    }
  });

  // Leaderboard routes
  app.get('/api/leaderboard', isAuthenticated, async (req, res) => {
    try {
      const teams = await storage.getTopTeams(50);
      
      // Fetch hackathon and leader details for each team
      const withDetails = await Promise.all(
        teams.map(async (team) => {
          const hackathon = await storage.getHackathon(team.hackathonId);
          const leader = await storage.getUser(team.leaderId);
          return { ...team, hackathon, leader };
        })
      );
      
      res.json(withDetails);
    } catch (error) {
      console.error("Error fetching leaderboard:", error);
      res.status(500).json({ message: "Failed to fetch leaderboard" });
    }
  });

  // Payment routes
  app.post('/api/checkout', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { hackathonId } = req.body;
      
      if (!hackathonId) {
        return res.status(400).json({ message: "Hackathon ID required" });
      }
      
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const hackathon = await storage.getHackathon(hackathonId);
      if (!hackathon) {
        return res.status(404).json({ message: "Hackathon not found" });
      }
      
      if (!hackathon.stripePriceId) {
        return res.status(400).json({ message: "This hackathon does not have a price configured" });
      }
      
      // Create or get customer
      let customerId = user.stripeCustomerId;
      if (!customerId) {
        const customer = await stripeService.createCustomer(user.email!, userId);
        await storage.updateUserProfile(userId, { stripeCustomerId: customer.id });
        customerId = customer.id;
      }
      
      // Create checkout session
      const session = await stripeService.createCheckoutSession(
        customerId,
        hackathonId,
        hackathon.stripePriceId,
        `${req.protocol}://${req.get('host')}/hackathons/${hackathonId}`,
        `${req.protocol}://${req.get('host')}/hackathons/${hackathonId}`
      );
      
      // Create pending registration
      await storage.createRegistration({
        userId,
        hackathonId,
        paymentStatus: "pending",
      });
      
      res.json({ url: session.url });
    } catch (error) {
      console.error("Error creating checkout:", error);
      res.status(500).json({ message: "Failed to create checkout" });
    }
  });

  // Admin routes
  app.post('/api/admin/hackathons', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }
      
      const {
        title,
        description,
        startDate,
        endDate,
        registrationDeadline,
        maxTeamSize,
        registrationFee,
        prizes,
        rules,
      } = req.body;
      
      if (!title || !description || !startDate || !endDate || !registrationDeadline) {
        return res.status(400).json({ message: "Missing required fields" });
      }
      
      const hackathon = await storage.createHackathon({
        title,
        description,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        registrationDeadline: new Date(registrationDeadline),
        maxTeamSize: maxTeamSize || 4,
        registrationFee: registrationFee || 0,
        prizes: prizes || [],
        rules: rules || "",
        status: "upcoming",
      });
      
      res.json(hackathon);
    } catch (error) {
      console.error("Error creating hackathon:", error);
      res.status(500).json({ message: "Failed to create hackathon" });
    }
  });

  app.get('/api/admin/hackathons', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }
      
      const hackathons = await storage.getAllHackathons();
      res.json(hackathons);
    } catch (error) {
      console.error("Error fetching hackathons:", error);
      res.status(500).json({ message: "Failed to fetch hackathons" });
    }
  });

  app.get('/api/admin/registrations', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }
      
      const registrations = await storage.getAllRegistrations();
      
      // Fetch user and hackathon details
      const withDetails = await Promise.all(
        registrations.map(async (reg) => {
          const user = await storage.getUser(reg.userId);
          const hackathon = await storage.getHackathon(reg.hackathonId);
          return { ...reg, user, hackathon };
        })
      );
      
      res.json(withDetails);
    } catch (error) {
      console.error("Error fetching registrations:", error);
      res.status(500).json({ message: "Failed to fetch registrations" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
