import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar, Trophy, Users, Bell, ArrowRight } from "lucide-react";
import { Link } from "wouter";
import type { Hackathon, Registration, Notification } from "@shared/types";

export default function Dashboard() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading, user } = useAuth();

  // Redirect if not authenticated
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

  const { data: registrations, isLoading: regsLoading } = useQuery<(Registration & { hackathon: Hackathon })[]>({
    queryKey: ["/api/registrations/my"],
    enabled: isAuthenticated,
  });

  const { data: upcomingHackathons, isLoading: hackathonsLoading } = useQuery<Hackathon[]>({
    queryKey: ["/api/hackathons", "upcoming"],
    enabled: isAuthenticated,
  });

  const { data: notifications, isLoading: notificationsLoading } = useQuery<Notification[]>({
    queryKey: ["/api/notifications"],
    enabled: isAuthenticated,
  });

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Skeleton className="h-12 w-48 mx-auto mb-4" />
          <Skeleton className="h-4 w-32 mx-auto" />
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const unreadCount = notifications?.filter(n => !n.read).length || 0;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="font-heading text-4xl font-bold mb-2" data-testid="text-dashboard-title">
            Welcome back, {user?.firstName || "Hacker"}! 👋
          </h1>
          <p className="text-muted-foreground">
            Track your hackathons, manage teams, and submit projects
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card data-testid="card-registered">
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Registered Events
              </CardTitle>
              <Trophy className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-heading">
                {regsLoading ? <Skeleton className="h-8 w-12" /> : registrations?.length || 0}
              </div>
              <p className="text-xs text-muted-foreground">
                Active hackathons
              </p>
            </CardContent>
          </Card>

          <Card data-testid="card-upcoming">
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Upcoming Events
              </CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-heading">
                {hackathonsLoading ? <Skeleton className="h-8 w-12" /> : upcomingHackathons?.length || 0}
              </div>
              <p className="text-xs text-muted-foreground">
                Available to join
              </p>
            </CardContent>
          </Card>

          <Card data-testid="card-notifications">
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                Notifications
              </CardTitle>
              <Bell className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-heading">
                {notificationsLoading ? <Skeleton className="h-8 w-12" /> : unreadCount}
              </div>
              <p className="text-xs text-muted-foreground">
                Unread messages
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          {/* My Registrations */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle className="font-heading">My Hackathons</CardTitle>
              <Link href="/hackathons">
                <Button variant="ghost" size="sm" data-testid="button-view-all-hackathons">
                  View All
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {regsLoading ? (
                <div className="space-y-4">
                  {[1, 2].map(i => (
                    <Skeleton key={i} className="h-24 w-full" />
                  ))}
                </div>
              ) : registrations && registrations.length > 0 ? (
                <div className="space-y-4">
                  {registrations.slice(0, 3).map(reg => (
                    <div
                      key={reg.id}
                      className="p-4 rounded-lg border hover-elevate"
                      data-testid={`registration-${reg.id}`}
                    >
                      <div className="flex justify-between items-start gap-2 mb-2">
                        <h4 className="font-semibold">{reg.hackathon.title}</h4>
                        <Badge variant={reg.paymentStatus === "completed" ? "default" : "secondary"}>
                          {reg.paymentStatus}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
                        {reg.hackathon.description}
                      </p>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {new Date(reg.hackathon.startDate).toLocaleDateString()}
                        </span>
                        <Badge variant="outline" className="text-xs">
                          {reg.hackathon.status}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground mb-4">No hackathons yet</p>
                  <Link href="/hackathons">
                    <Button data-testid="button-browse-hackathons">
                      Browse Hackathons
                    </Button>
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Notifications */}
          <Card>
            <CardHeader>
              <CardTitle className="font-heading">Recent Notifications</CardTitle>
            </CardHeader>
            <CardContent>
              {notificationsLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map(i => (
                    <Skeleton key={i} className="h-16 w-full" />
                  ))}
                </div>
              ) : notifications && notifications.length > 0 ? (
                <div className="space-y-3">
                  {notifications.slice(0, 5).map(notif => (
                    <div
                      key={notif.id}
                      className={`p-3 rounded-lg border ${!notif.read ? "bg-accent/50" : ""}`}
                      data-testid={`notification-${notif.id}`}
                    >
                      <div className="flex justify-between items-start gap-2 mb-1">
                        <h5 className="font-medium text-sm">{notif.title}</h5>
                        {!notif.read && (
                          <Badge variant="default" className="text-xs">New</Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {notif.message}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date(notif.createdAt!).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Bell className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No notifications yet</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
