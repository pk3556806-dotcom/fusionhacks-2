import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Trophy, Medal, Award, Users } from "lucide-react";
import type { Team, Hackathon, User } from "@shared/types";

export default function Leaderboard() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();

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

  const { data: topTeams, isLoading } = useQuery<(Team & { hackathon: Hackathon; leader: User })[]>({
    queryKey: ["/api/leaderboard"],
    enabled: isAuthenticated,
  });

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Skeleton className="h-12 w-48" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Trophy className="h-6 w-6 text-yellow-500" />;
    if (rank === 2) return <Medal className="h-6 w-6 text-gray-400" />;
    if (rank === 3) return <Award className="h-6 w-6 text-amber-600" />;
    return null;
  };

  const getRankBadge = (rank: number) => {
    if (rank === 1) return "bg-gradient-to-r from-yellow-400 to-yellow-600 text-white";
    if (rank === 2) return "bg-gradient-to-r from-gray-300 to-gray-500 text-white";
    if (rank === 3) return "bg-gradient-to-r from-amber-400 to-amber-600 text-white";
    return "";
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex justify-center mb-4">
            <div className="p-4 rounded-full bg-primary/10">
              <Trophy className="h-12 w-12 text-primary" />
            </div>
          </div>
          <h1 className="font-heading text-4xl font-bold mb-2" data-testid="text-leaderboard-title">
            Leaderboard
          </h1>
          <p className="text-muted-foreground">
            Top performing teams across all hackathons
          </p>
        </div>

        {/* Leaderboard */}
        {isLoading ? (
          <Card>
            <CardContent className="p-6">
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map(i => (
                  <div key={i} className="flex items-center gap-4">
                    <Skeleton className="h-12 w-12 rounded-full" />
                    <div className="flex-1">
                      <Skeleton className="h-5 w-48 mb-2" />
                      <Skeleton className="h-4 w-32" />
                    </div>
                    <Skeleton className="h-8 w-16" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ) : topTeams && topTeams.length > 0 ? (
          <div className="space-y-4">
            {topTeams.map((team, index) => {
              const rank = index + 1;
              const icon = getRankIcon(rank);
              const badgeClass = getRankBadge(rank);
              const leaderInitials = `${team.leader.firstName?.[0] || ""}${team.leader.lastName?.[0] || ""}`.toUpperCase() || "T";

              return (
                <Card
                  key={team.id}
                  className={`overflow-hidden ${rank <= 3 ? "border-2" : ""} ${
                    rank === 1 ? "border-yellow-500" :
                    rank === 2 ? "border-gray-400" :
                    rank === 3 ? "border-amber-600" : ""
                  } hover-elevate`}
                  data-testid={`leaderboard-rank-${rank}`}
                >
                  <CardContent className="p-6">
                    <div className="flex items-center gap-4">
                      {/* Rank */}
                      <div className={`flex items-center justify-center w-12 h-12 rounded-full font-bold text-xl font-heading ${badgeClass || "bg-muted"}`}>
                        {icon || rank}
                      </div>

                      {/* Team Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-heading text-xl font-semibold truncate">
                            {team.name}
                          </h3>
                          {rank <= 3 && (
                            <Badge variant="default">Top {rank}</Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground truncate mb-2">
                          {team.hackathon.title}
                        </p>
                        <div className="flex items-center gap-2">
                          <Avatar className="h-6 w-6">
                            <AvatarImage src={team.leader.profileImageUrl || undefined} className="object-cover" />
                            <AvatarFallback className="text-xs">{leaderInitials}</AvatarFallback>
                          </Avatar>
                          <span className="text-sm text-muted-foreground">
                            {team.leader.firstName} {team.leader.lastName}
                          </span>
                          {team.memberIds && team.memberIds.length > 0 && (
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                              <Users className="h-3 w-3" />
                              +{team.memberIds.length}
                            </span>
                          )}
                        </div>
                        {team.projectTitle && (
                          <p className="text-sm mt-2 line-clamp-1">
                            <span className="font-medium">Project:</span> {team.projectTitle}
                          </p>
                        )}
                      </div>

                      {/* Score */}
                      <div className="text-right">
                        <p className="text-3xl font-bold font-heading text-primary">
                          {team.score}
                        </p>
                        <p className="text-xs text-muted-foreground">points</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card>
            <CardContent className="py-16 text-center">
              <Trophy className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-heading text-xl font-semibold mb-2">
                No rankings yet
              </h3>
              <p className="text-muted-foreground">
                Complete hackathons and submit projects to appear on the leaderboard
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
