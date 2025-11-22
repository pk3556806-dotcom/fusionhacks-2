import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Calendar, DollarSign, Users, Search, Trophy } from "lucide-react";
import { Link } from "wouter";
import type { Hackathon } from "@shared/schema";
import { useState } from "react";

export default function Hackathons() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
    }
  }, [isAuthenticated, authLoading, toast]);

  const { data: hackathons, isLoading } = useQuery<Hackathon[]>({
    queryKey: ["/api/hackathons"],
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

  const filteredHackathons = hackathons?.filter(h =>
    h.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    h.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="font-heading text-4xl font-bold mb-2" data-testid="text-hackathons-title">
            Explore Hackathons
          </h1>
          <p className="text-muted-foreground mb-6">
            Find the perfect hackathon to showcase your skills
          </p>

          {/* Search */}
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search hackathons..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
              data-testid="input-search-hackathons"
            />
          </div>
        </div>

        {/* Hackathons Grid */}
        {isLoading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-40 w-full mb-4" />
                  <Skeleton className="h-6 w-3/4 mb-2" />
                  <Skeleton className="h-4 w-full" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-4 w-full mb-2" />
                  <Skeleton className="h-4 w-2/3" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredHackathons && filteredHackathons.length > 0 ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredHackathons.map(hackathon => (
              <Card key={hackathon.id} className="overflow-hidden hover-elevate" data-testid={`card-hackathon-${hackathon.id}`}>
                {/* Image */}
                {hackathon.imageUrl && (
                  <div className="h-40 bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                    <Trophy className="h-16 w-16 text-primary/30" />
                  </div>
                )}

                <CardHeader>
                  <div className="flex justify-between items-start gap-2 mb-2">
                    <h3 className="font-heading text-xl font-semibold line-clamp-1">
                      {hackathon.title}
                    </h3>
                    <Badge
                      variant={
                        hackathon.status === "active" ? "default" :
                        hackathon.status === "upcoming" ? "secondary" :
                        "outline"
                      }
                    >
                      {hackathon.status}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {hackathon.description}
                  </p>
                </CardHeader>

                <CardContent className="space-y-2">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    <span>
                      {new Date(hackathon.startDate).toLocaleDateString()} - {new Date(hackathon.endDate).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Users className="h-4 w-4" />
                    <span>Max team size: {hackathon.maxTeamSize}</span>
                  </div>
                  {hackathon.registrationFee > 0 && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <DollarSign className="h-4 w-4" />
                      <span>${(hackathon.registrationFee / 100).toFixed(2)} registration fee</span>
                    </div>
                  )}
                </CardContent>

                <CardFooter>
                  <Link href={`/hackathons/${hackathon.id}`} className="w-full">
                    <Button className="w-full" data-testid={`button-view-${hackathon.id}`}>
                      View Details
                    </Button>
                  </Link>
                </CardFooter>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <Trophy className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="font-heading text-xl font-semibold mb-2">
              No hackathons found
            </h3>
            <p className="text-muted-foreground">
              {searchQuery ? "Try adjusting your search" : "Check back soon for upcoming events"}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
