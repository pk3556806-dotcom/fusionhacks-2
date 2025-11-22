import type { Express } from "express";
import { createServer, type Server } from "http";
import express from "express";
import passport from "passport";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { razorpayService } from "./razorpayService";
import { setupGoogleAuth, isGoogleAuthenticated } from "./googleAuth";

export async function registerRoutes(app: Express): Promise<Server> {
  // Session configuration
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  const pgStore = connectPg(session);
  const sessionStore = new pgStore({
    conString: process.env.DATABASE_URL,
    createTableIfMissing: false,
    ttl: sessionTtl,
    tableName: "sessions",
  });

  app.set("trust proxy", 1);
  app.use(session({
    secret: process.env.SESSION_SECRET!,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: true,
      maxAge: sessionTtl,
    },
  }));

  app.use(passport.initialize());
  app.use(passport.session());

  // Razorpay webhook route
  app.post('/api/razorpay/webhook', express.json(), async (req, res) => {
    try {
      const { orderId, paymentId, signature } = req.body;

      if (!orderId || !paymentId || !signature) {
        return res.status(400).json({ error: 'Missing required fields' });
      }

      // Verify payment signature
      const isValid = await razorpayService.verifyPayment(orderId, paymentId, signature);

      if (!isValid) {
        console.error('Invalid payment signature');
        return res.status(400).json({ error: 'Invalid signature' });
      }

      // Fetch payment details to get userId and hackathonId
      const payment = await razorpayService.fetchPayment(paymentId);
      const { hackathonId, userId } = payment.notes || {};

      if (!hackathonId || !userId) {
        return res.status(400).json({ error: 'Missing hackathon or user ID' });
      }

      // Update registration to completed
      const registration = await storage.getUserHackathonRegistration(userId, hackathonId);
      if (registration) {
        await storage.updateRegistrationPayment(
          registration.id,
          'completed',
          paymentId
        );
      }

      res.status(200).json({ received: true });
    } catch (error: any) {
      console.error('Webhook error:', error.message);
      res.status(400).json({ error: 'Webhook processing error' });
    }
  });

  // Auth middleware
  await setupAuth(app);

  // Setup Google OAuth
  try {
    await setupGoogleAuth(app);
  } catch (error) {
    console.error("Google OAuth not configured:", error);
  }

  // Combined auth check - works with both Replit Auth and Google Auth
  const isAuthenticatedCombined = (req: any, res: any, next: any) => {
    if (req.isAuthenticated()) {
      return next();
    }
    if (req.user?.claims?.sub) {
      return next();
    }
    return res.status(401).json({ message: "Unauthorized" });
  };

  // Auth routes
  app.get('/api/auth/user', isAuthenticatedCombined, async (req: any, res) => {
    try {
      const userId = req.user?.id || req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "User not found" });
      }
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Profile routes
  app.put('/api/profile', isAuthenticatedCombined, async (req: any, res) => {
    try {
      const userId = req.user?.id || req.user?.claims?.sub;
      if (!userId) {
        return res.status(401).json({ message: "User not found" });
      }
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
  app.get('/api/hackathons', isAuthenticatedCombined, async (req, res) => {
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

  app.get('/api/hackathons/:id', isAuthenticatedCombined, async (req, res) => {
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

  app.get('/api/hackathons/:id/registered', isAuthenticatedCombined, async (req: any, res) => {
    try {
      const { id } = req.params;
      const userId = req.user?.id || req.user?.claims?.sub;
      
      const registration = await storage.getUserHackathonRegistration(userId, id);
      res.json({ registered: !!registration });
    } catch (error) {
      console.error("Error checking registration:", error);
      res.status(500).json({ message: "Failed to check registration" });
    }
  });

  // Registration routes
  app.post('/api/registrations', isAuthenticatedCombined, async (req: any, res) => {
    try {
      const userId = req.user?.id || req.user?.claims?.sub;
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

  app.get('/api/registrations/my', isAuthenticatedCombined, async (req: any, res) => {
    try {
      const userId = req.user?.id || req.user?.claims?.sub;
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
  app.post('/api/teams', isAuthenticatedCombined, async (req: any, res) => {
    try {
      const userId = req.user?.id || req.user?.claims?.sub;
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

  app.get('/api/teams/my', isAuthenticatedCombined, async (req: any, res) => {
    try {
      const userId = req.user?.id || req.user?.claims?.sub;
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

  app.post('/api/teams/:id/submit', isAuthenticatedCombined, async (req: any, res) => {
    try {
      const userId = req.user?.id || req.user?.claims?.sub;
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
  app.get('/api/notifications', isAuthenticatedCombined, async (req: any, res) => {
    try {
      const userId = req.user?.id || req.user?.claims?.sub;
      const notifications = await storage.getUserNotifications(userId);
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ message: "Failed to fetch notifications" });
    }
  });

  app.post('/api/notifications/:id/read', isAuthenticatedCombined, async (req: any, res) => {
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
  app.get('/api/leaderboard', isAuthenticatedCombined, async (req, res) => {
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
  app.post('/api/checkout', isAuthenticatedCombined, async (req: any, res) => {
    try {
      const userId = req.user?.id || req.user?.claims?.sub;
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
      
      if (hackathon.registrationFee <= 0) {
        // Free hackathon - directly create completed registration
        await storage.createRegistration({
          userId,
          hackathonId,
          paymentStatus: "completed",
        });
        return res.json({ free: true });
      }
      
      // Create Razorpay order
      const order = await razorpayService.createOrder(
        hackathon.registrationFee,
        hackathonId,
        userId,
        user.email!
      );
      
      // Create pending registration
      await storage.createRegistration({
        userId,
        hackathonId,
        paymentStatus: "pending",
      });
      
      res.json({ 
        orderId: order.id,
        amount: hackathon.registrationFee,
        keyId: process.env.RAZORPAY_KEY_ID
      });
    } catch (error) {
      console.error("Error creating order:", error);
      res.status(500).json({ message: "Failed to create order" });
    }
  });

  // Admin routes
  app.post('/api/admin/hackathons', isAuthenticatedCombined, async (req: any, res) => {
    try {
      const userId = req.user?.id || req.user?.claims?.sub;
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

  app.get('/api/admin/hackathons', isAuthenticatedCombined, async (req: any, res) => {
    try {
      const userId = req.user?.id || req.user?.claims?.sub;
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

  app.get('/api/admin/registrations', isAuthenticatedCombined, async (req: any, res) => {
    try {
      const userId = req.user?.id || req.user?.claims?.sub;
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
