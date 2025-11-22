import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Users, Plus, Trophy, ExternalLink, Github } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import type { Team, Hackathon } from "@shared/schema";

export default function Teams() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading, user } = useAuth();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isSubmitOpen, setIsSubmitOpen] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);

  const [createFormData, setCreateFormData] = useState({
    name: "",
    hackathonId: "",
  });

  const [submitFormData, setSubmitFormData] = useState({
    projectTitle: "",
    projectDescription: "",
    githubUrl: "",
    demoUrl: "",
    videoUrl: "",
  });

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

  const { data: teams, isLoading: teamsLoading } = useQuery<(Team & { hackathon: Hackathon })[]>({
    queryKey: ["/api/teams/my"],
    enabled: isAuthenticated,
  });

  const { data: hackathons } = useQuery<Hackathon[]>({
    queryKey: ["/api/hackathons"],
    enabled: isAuthenticated && isCreateOpen,
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/teams", createFormData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/teams/my"] });
      setIsCreateOpen(false);
      setCreateFormData({ name: "", hackathonId: "" });
      toast({
        title: "Success!",
        description: "Team created successfully",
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
        description: error.message || "Failed to create team",
        variant: "destructive",
      });
    },
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/teams/${selectedTeam?.id}/submit`, submitFormData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/teams/my"] });
      setIsSubmitOpen(false);
      setSelectedTeam(null);
      setSubmitFormData({
        projectTitle: "",
        projectDescription: "",
        githubUrl: "",
        demoUrl: "",
        videoUrl: "",
      });
      toast({
        title: "Success!",
        description: "Project submitted successfully",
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
        description: error.message || "Failed to submit project",
        variant: "destructive",
      });
    },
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

  const handleOpenSubmit = (team: Team) => {
    setSelectedTeam(team);
    setSubmitFormData({
      projectTitle: team.projectTitle || "",
      projectDescription: team.projectDescription || "",
      githubUrl: team.githubUrl || "",
      demoUrl: team.demoUrl || "",
      videoUrl: team.videoUrl || "",
    });
    setIsSubmitOpen(true);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="font-heading text-4xl font-bold mb-2" data-testid="text-teams-title">
              My Teams
            </h1>
            <p className="text-muted-foreground">
              Manage your teams and project submissions
            </p>
          </div>

          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-create-team">
                <Plus className="mr-2 h-4 w-4" />
                Create Team
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="font-heading">Create New Team</DialogTitle>
                <DialogDescription>
                  Form a team for an upcoming hackathon
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div>
                  <Label htmlFor="team-name">Team Name</Label>
                  <Input
                    id="team-name"
                    placeholder="Enter team name..."
                    value={createFormData.name}
                    onChange={(e) => setCreateFormData(prev => ({ ...prev, name: e.target.value }))}
                    data-testid="input-team-name"
                  />
                </div>
                <div>
                  <Label htmlFor="hackathon">Hackathon</Label>
                  <Select
                    value={createFormData.hackathonId}
                    onValueChange={(value) => setCreateFormData(prev => ({ ...prev, hackathonId: value }))}
                  >
                    <SelectTrigger data-testid="select-hackathon">
                      <SelectValue placeholder="Select hackathon" />
                    </SelectTrigger>
                    <SelectContent>
                      {hackathons?.map(h => (
                        <SelectItem key={h.id} value={h.id}>
                          {h.title}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button
                  onClick={() => createMutation.mutate()}
                  disabled={!createFormData.name || !createFormData.hackathonId || createMutation.isPending}
                  data-testid="button-submit-team"
                >
                  {createMutation.isPending ? "Creating..." : "Create Team"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {/* Teams List */}
        {teamsLoading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-6 w-3/4 mb-2" />
                  <Skeleton className="h-4 w-1/2" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-20 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : teams && teams.length > 0 ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {teams.map(team => (
              <Card key={team.id} className="hover-elevate" data-testid={`card-team-${team.id}`}>
                <CardHeader>
                  <div className="flex justify-between items-start gap-2 mb-2">
                    <CardTitle className="font-heading">{team.name}</CardTitle>
                    {team.score > 0 && (
                      <Badge variant="default">
                        <Trophy className="h-3 w-3 mr-1" />
                        {team.score}
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {team.hackathon.title}
                  </p>
                </CardHeader>

                <CardContent className="space-y-3">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Users className="h-4 w-4" />
                    <span>{(team.memberIds?.length || 0) + 1} members</span>
                  </div>

                  {team.projectTitle ? (
                    <div>
                      <p className="font-semibold text-sm mb-1">{team.projectTitle}</p>
                      <p className="text-xs text-muted-foreground line-clamp-2">
                        {team.projectDescription}
                      </p>
                      {team.githubUrl && (
                        <a
                          href={team.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-primary flex items-center gap-1 mt-2 hover-elevate"
                        >
                          <Github className="h-3 w-3" />
                          View on GitHub
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {team.submittedAt && (
                        <Badge variant="default" className="mt-2">
                          Submitted
                        </Badge>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground italic">
                      No project submitted yet
                    </p>
                  )}
                </CardContent>

                {team.leaderId === user?.id && (
                  <CardFooter>
                    <Button
                      className="w-full"
                      variant={team.projectTitle ? "outline" : "default"}
                      onClick={() => handleOpenSubmit(team)}
                      data-testid={`button-submit-project-${team.id}`}
                    >
                      {team.projectTitle ? "Update Submission" : "Submit Project"}
                    </Button>
                  </CardFooter>
                )}
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <Users className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="font-heading text-xl font-semibold mb-2">
              No teams yet
            </h3>
            <p className="text-muted-foreground mb-4">
              Create a team to start collaborating on hackathons
            </p>
            <Button onClick={() => setIsCreateOpen(true)} data-testid="button-create-first-team">
              <Plus className="mr-2 h-4 w-4" />
              Create Your First Team
            </Button>
          </div>
        )}

        {/* Submit Project Dialog */}
        <Dialog open={isSubmitOpen} onOpenChange={setIsSubmitOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="font-heading">Submit Project</DialogTitle>
              <DialogDescription>
                Submit your team's project for {selectedTeam?.name}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div>
                <Label htmlFor="project-title">Project Title</Label>
                <Input
                  id="project-title"
                  placeholder="Enter project title..."
                  value={submitFormData.projectTitle}
                  onChange={(e) => setSubmitFormData(prev => ({ ...prev, projectTitle: e.target.value }))}
                  data-testid="input-project-title"
                />
              </div>
              <div>
                <Label htmlFor="project-description">Description</Label>
                <Textarea
                  id="project-description"
                  placeholder="Describe your project..."
                  value={submitFormData.projectDescription}
                  onChange={(e) => setSubmitFormData(prev => ({ ...prev, projectDescription: e.target.value }))}
                  rows={4}
                  data-testid="input-project-description"
                />
              </div>
              <div>
                <Label htmlFor="github-url">GitHub URL</Label>
                <Input
                  id="github-url"
                  placeholder="https://github.com/..."
                  value={submitFormData.githubUrl}
                  onChange={(e) => setSubmitFormData(prev => ({ ...prev, githubUrl: e.target.value }))}
                  data-testid="input-github-url"
                />
              </div>
              <div>
                <Label htmlFor="demo-url">Demo URL (optional)</Label>
                <Input
                  id="demo-url"
                  placeholder="https://..."
                  value={submitFormData.demoUrl}
                  onChange={(e) => setSubmitFormData(prev => ({ ...prev, demoUrl: e.target.value }))}
                  data-testid="input-demo-url"
                />
              </div>
              <div>
                <Label htmlFor="video-url">Video URL (optional)</Label>
                <Input
                  id="video-url"
                  placeholder="https://youtube.com/..."
                  value={submitFormData.videoUrl}
                  onChange={(e) => setSubmitFormData(prev => ({ ...prev, videoUrl: e.target.value }))}
                  data-testid="input-video-url"
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                onClick={() => submitMutation.mutate()}
                disabled={!submitFormData.projectTitle || !submitFormData.projectDescription || submitMutation.isPending}
                data-testid="button-submit-project-final"
              >
                {submitMutation.isPending ? "Submitting..." : "Submit Project"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
