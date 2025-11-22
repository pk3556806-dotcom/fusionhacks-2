import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trophy, Users, Rocket, Award, Code2, Zap, Target, TrendingUp } from "lucide-react";
import heroImage from "@assets/generated_images/hackathon_collaboration_hero_image.png";
import gradientBg from "@assets/generated_images/tech_gradient_background_pattern.png";

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section 
        className="relative h-screen flex items-center justify-center overflow-hidden"
        style={{
          backgroundImage: `url(${heroImage})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        {/* Dark overlay gradient */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/60 to-black/80" />
        
        <div className="relative z-10 max-w-6xl mx-auto px-6 text-center">
          <Badge className="mb-6 text-base px-6 py-2 flex items-center gap-2 w-fit mx-auto" data-testid="badge-beta">
            <Rocket className="w-4 h-4" />
            Welcome to FusionHackLabs
          </Badge>
          
          <h1 className="font-heading text-5xl md:text-7xl font-bold text-white mb-6" data-testid="text-hero-title">
            Your Gateway to Innovation
          </h1>
          
          <p className="text-xl md:text-2xl text-white/90 mb-8 max-w-3xl mx-auto" data-testid="text-hero-subtitle">
            Join developers, designers, and creators from around the world to build, compete, and innovate
          </p>
          
          <div className="flex gap-4 justify-center flex-wrap flex-col sm:flex-row">
            <Button 
              size="lg" 
              className="px-8 py-6 text-lg backdrop-blur-md bg-white/20 border border-white/30 text-white hover-elevate active-elevate-2"
              onClick={() => window.location.href = "/api/auth/google"}
              data-testid="button-register-hero"
            >
              Register with Google
            </Button>
            <Button 
              size="lg" 
              variant="outline" 
              className="px-8 py-6 text-lg backdrop-blur-md bg-black/20 border border-white/30 text-white hover-elevate active-elevate-2"
              onClick={() => window.location.href = "/api/login"}
              data-testid="button-login-hero"
            >
              Login with Replit
            </Button>
          </div>

          {/* Floating stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-16 max-w-4xl mx-auto">
            {[
              { label: "Participants", value: "10,000+", icon: Users },
              { label: "Hackathons", value: "500+", icon: Trophy },
              { label: "Projects", value: "5,000+", icon: Code2 },
              { label: "Prizes Won", value: "$2M+", icon: Award },
            ].map((stat, idx) => (
              <Card key={idx} className="p-6 backdrop-blur-md bg-white/10 border-white/20" data-testid={`card-stat-${idx}`}>
                <stat.icon className="w-8 h-8 text-white mb-2 mx-auto" />
                <p className="text-3xl font-bold text-white font-heading">{stat.value}</p>
                <p className="text-sm text-white/80">{stat.label}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Why Join Section */}
      <section className="py-20 px-6 bg-card">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="font-heading text-4xl md:text-5xl font-semibold mb-4" data-testid="text-why-join-title">
              Why Join Our Hackathons?
            </h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Experience innovation, collaboration, and career growth
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                icon: Target,
                title: "Real Challenges",
                description: "Solve real-world problems with cutting-edge technology and innovative solutions"
              },
              {
                icon: Users,
                title: "Expert Mentorship",
                description: "Learn from industry professionals and experienced mentors throughout the event"
              },
              {
                icon: Award,
                title: "Exciting Prizes",
                description: "Win cash prizes, certificates, internships, and recognition from top companies"
              },
              {
                icon: Rocket,
                title: "Skill Building",
                description: "Enhance your technical skills through workshops and hands-on project development"
              },
              {
                icon: TrendingUp,
                title: "Career Growth",
                description: "Network with professionals and showcase your talent to potential employers"
              },
              {
                icon: Zap,
                title: "Fast-Paced Fun",
                description: "Experience the thrill of building innovative projects in an energetic environment"
              },
            ].map((benefit, idx) => (
              <Card key={idx} className="p-6 hover-elevate" data-testid={`card-benefit-${idx}`}>
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                  <benefit.icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="text-xl font-semibold mb-2 font-heading">{benefit.title}</h3>
                <p className="text-muted-foreground">{benefit.description}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="font-heading text-4xl md:text-5xl font-semibold mb-4" data-testid="text-how-it-works-title">
              How It Works
            </h2>
            <p className="text-lg text-muted-foreground">
              Get started in 3 simple steps
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                step: "01",
                title: "Register & Join",
                description: "Create your account, browse upcoming hackathons, and register individually or form a team"
              },
              {
                step: "02",
                title: "Build & Create",
                description: "Attend workshops, collaborate with your team, and develop your innovative project"
              },
              {
                step: "03",
                title: "Submit & Win",
                description: "Submit your project, present to judges, and compete for exciting prizes and recognition"
              },
            ].map((step, idx) => (
              <Card key={idx} className="p-8 relative overflow-hidden" data-testid={`card-step-${idx}`}>
                <div className="text-8xl font-bold text-primary/5 absolute -top-4 -right-4 font-heading">
                  {step.step}
                </div>
                <div className="relative">
                  <div className="w-12 h-12 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold mb-4">
                    {step.step}
                  </div>
                  <h3 className="text-2xl font-semibold mb-3 font-heading">{step.title}</h3>
                  <p className="text-muted-foreground">{step.description}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section 
        className="py-24 px-6 relative overflow-hidden"
        style={{
          backgroundImage: `url(${gradientBg})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-primary/90 to-primary/70" />
        
        <div className="relative z-10 max-w-4xl mx-auto text-center">
          <h2 className="font-heading text-4xl md:text-5xl font-bold text-white mb-6" data-testid="text-cta-title">
            Ready to Start Your Journey?
          </h2>
          <p className="text-xl text-white/90 mb-8">
            Join thousands of innovators and start building the future today
          </p>
          <div className="flex gap-4 justify-center flex-wrap flex-col sm:flex-row">
            <Button 
              size="lg" 
              className="px-8 py-6 text-lg bg-white text-primary hover-elevate active-elevate-2"
              onClick={() => window.location.href = "/api/auth/google"}
              data-testid="button-register-cta"
            >
              Register with Google
            </Button>
            <Button 
              size="lg" 
              variant="outline"
              className="px-8 py-6 text-lg border-white text-white hover-elevate active-elevate-2"
              onClick={() => window.location.href = "/api/login"}
              data-testid="button-login-cta"
            >
              Login with Replit
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-card py-12 px-6">
        <div className="max-w-7xl mx-auto text-center">
          <h3 className="font-heading text-2xl font-bold mb-2">FusionHackLabs</h3>
          <p className="text-muted-foreground mb-4">
            Empowering innovation through hackathons
          </p>
          <p className="text-sm text-muted-foreground">
            © 2024 FusionHackLabs. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
