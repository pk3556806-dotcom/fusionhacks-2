import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Calendar, DollarSign, Users, Trophy, Clock, FileText, ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import type { Hackathon } from "@shared/types";

export default function HackathonDetail() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [, params] = useRoute("/hackathons/:id");
  const hackathonId = params?.id;

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/auth/google";
      }, 500);
    }
  }, [isAuthenticated, authLoading, toast]);

  const { data: hackathon, isLoading } = useQuery<Hackathon>({
    queryKey: ["/api/hackathons", hackathonId],
    enabled: isAuthenticated && !!hackathonId,
  });

  const { data: isRegistered } = useQuery<{ registered: boolean }>({
    queryKey: ["/api/hackathons", hackathonId, "registered"],
    enabled: isAuthenticated && !!hackathonId,
  });

  const registerMutation = useMutation({
    mutationFn: async () => {
      if (hackathon?.registrationFee && hackathon.registrationFee > 0) {
        // Create order and open Razorpay checkout
        const response = await apiRequest("POST", "/api/checkout", {
          hackathonId: hackathon.id,
        });
        const data = await response.json();
        
        // Load Razorpay script
        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        document.body.appendChild(script);
        
        script.onload = () => {
          const options = {
            key: data.keyId,
            amount: Math.round(data.amount * 100),
            currency: 'INR',
            name: 'FusionHackLabs',
            description: `${hackathon.title} Registration`,
            order_id: data.orderId,
            handler: async (response: any) => {
              try {
                // Send webhook callback
                await apiRequest("POST", "/api/razorpay/webhook", {
                  orderId: data.orderId,
                  paymentId: response.razorpay_payment_id,
                  signature: response.razorpay_signature,
                });
                
                queryClient.invalidateQueries({ queryKey: ["/api/hackathons", hackathonId, "registered"] });
                queryClient.invalidateQueries({ queryKey: ["/api/registrations/my"] });
                toast({
                  title: "Success!",
                  description: "Payment successful! You're registered for this hackathon",
                });
              } catch (error) {
                toast({
                  title: "Error",
                  description: "Payment verified but registration failed",
                  variant: "destructive",
                });
              }
            },
            prefill: {
              name: '',
              email: '',
            },
            theme: {
              color: '#3b82f6',
            },
          };
          
          const rzp = new (window as any).Razorpay(options);
          rzp.open();
        };
      } else {
        // Free registration
        await apiRequest("POST", "/api/registrations", {
          hackathonId: hackathon?.id,
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/hackathons", hackathonId, "registered"] });
      queryClient.invalidateQueries({ queryKey: ["/api/registrations/my"] });
      toast({
        title: "Success!",
        description: "You've been registered for this hackathon",
      });
    },
    onError: (error: Error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: error.message || "Failed to register",
        variant: "destructive",
      });
    },
  });

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-5xl mx-auto px-6 py-8">
          <Skeleton className="h-8 w-32 mb-6" />
          <Skeleton className="h-12 w-3/4 mb-4" />
          <Skeleton className="h-24 w-full mb-6" />
          <div className="grid md:grid-cols-3 gap-4">
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated || !hackathon) {
    return null;
  }

  const isDeadlinePassed = new Date(hackathon.registrationDeadline) < new Date();
  const canRegister = !isRegistered?.registered && !isDeadlinePassed && hackathon.status !== "completed";

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-5xl mx-auto px-6 py-8">
        {/* Back button */}
        <Link href="/hackathons">
          <Button variant="ghost" className="mb-6" data-testid="button-back">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Hackathons
          </Button>
        </Link>

        {/* Hero Section */}
        <div className="mb-8">
          <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
            <div className="flex-1">
              <h1 className="font-heading text-4xl font-bold mb-2" data-testid="text-hackathon-title">
                {hackathon.title}
              </h1>
              <p className="text-lg text-muted-foreground">
                {hackathon.description}
              </p>
            </div>
            <Badge
              variant={
                hackathon.status === "active" ? "default" :
                hackathon.status === "upcoming" ? "secondary" :
                "outline"
              }
              className="text-base px-4 py-2"
            >
              {hackathon.status}
            </Badge>
          </div>

          {canRegister && (
            <Button
              size="lg"
              onClick={() => registerMutation.mutate()}
              disabled={registerMutation.isPending}
              data-testid="button-register"
            >
              {registerMutation.isPending ? "Registering..." : 
               hackathon.registrationFee > 0 ? `Register - ₹${hackathon.registrationFee}` : "Register Free"}
            </Button>
          )}

          {isRegistered?.registered && (
            <Badge variant="default" className="text-base px-4 py-2" data-testid="badge-registered">
              Registered
            </Badge>
          )}

          {isDeadlinePassed && !isRegistered?.registered && (
            <Badge variant="outline" className="text-base px-4 py-2">
              Registration Closed
            </Badge>
          )}
        </div>

        {/* Info Grid */}
        <div className="grid md:grid-cols-3 gap-4 mb-8">
          <Card data-testid="card-dates">
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Event Dates</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <p className="text-sm font-medium">
                {new Date(hackathon.startDate).toLocaleDateString()}
              </p>
              <p className="text-xs text-muted-foreground">to</p>
              <p className="text-sm font-medium">
                {new Date(hackathon.endDate).toLocaleDateString()}
              </p>
            </CardContent>
          </Card>

          <Card data-testid="card-deadline">
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Registration Deadline</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <p className="text-sm font-medium">
                {new Date(hackathon.registrationDeadline).toLocaleDateString()}
              </p>
              <p className="text-xs text-muted-foreground">
                {new Date(hackathon.registrationDeadline).toLocaleTimeString()}
              </p>
            </CardContent>
          </Card>

          <Card data-testid="card-team-size">
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Team Size</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold font-heading">
                1-{hackathon.maxTeamSize}
              </p>
              <p className="text-xs text-muted-foreground">members per team</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* Prizes */}
          {hackathon.prizes && hackathon.prizes.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="font-heading flex items-center gap-2">
                  <Trophy className="h-5 w-5" />
                  Prizes
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {hackathon.prizes.map((prize, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <Badge variant="outline" className="mt-0.5">{idx + 1}</Badge>
                      <span>{prize}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Rules */}
          {hackathon.rules && (
            <Card>
              <CardHeader>
                <CardTitle className="font-heading flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Rules
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                  {hackathon.rules}
                </p>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Schedule */}
        {hackathon.schedule && (
          <Card className="mt-6">
            <CardHeader>
              <CardTitle className="font-heading">Event Schedule</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <pre className="text-sm text-muted-foreground whitespace-pre-wrap">
                  {JSON.stringify(hackathon.schedule, null, 2)}
                </pre>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
