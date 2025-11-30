import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Users, Trophy, DollarSign, Calendar } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import type { Hackathon, Registration, User } from "@shared/types";

export default function Admin() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading, user } = useAuth();
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    startDate: "",
    endDate: "",
    registrationDeadline: "",
    maxTeamSize: 4,
    registrationFee: 0,
    prizes: [] as string[],
    rules: "",
  });

  const [prizeInput, setPrizeInput] = useState("");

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

  useEffect(() => {
    if (!authLoading && isAuthenticated && !user?.isAdmin) {
      toast({
        title: "Access Denied",
        description: "You don't have permission to access this page",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/";
      }, 1000);
    }
  }, [isAuthenticated, authLoading, user, toast]);

  const { data: hackathons, isLoading: hackathonsLoading } = useQuery<Hackathon[]>({
    queryKey: ["/api/admin/hackathons"],
    enabled: isAuthenticated && user?.isAdmin,
  });

  const { data: registrations, isLoading: registrationsLoading } = useQuery<(Registration & { user: User; hackathon: Hackathon })[]>({
    queryKey: ["/api/admin/registrations"],
    enabled: isAuthenticated && user?.isAdmin,
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", "/api/admin/hackathons", formData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/hackathons"] });
      queryClient.invalidateQueries({ queryKey: ["/api/hackathons"] });
      setIsCreateOpen(false);
      setFormData({
        title: "",
        description: "",
        startDate: "",
        endDate: "",
        registrationDeadline: "",
        maxTeamSize: 4,
        registrationFee: 0,
        prizes: [],
        rules: "",
      });
      setPrizeInput("");
      toast({
        title: "Success!",
        description: "Hackathon created successfully",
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
          window.location.href = "/api/auth/google";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: error.message || "Failed to create hackathon",
        variant: "destructive",
      });
    },
  });

  if (authLoading || !user?.isAdmin) {
    return null;
  }

  const handleAddPrize = () => {
    if (prizeInput.trim() && !formData.prizes.includes(prizeInput.trim())) {
      setFormData(prev => ({
        ...prev,
        prizes: [...prev.prizes, prizeInput.trim()],
      }));
      setPrizeInput("");
    }
  };

  const handleRemovePrize = (prize: string) => {
    setFormData(prev => ({
      ...prev,
      prizes: prev.prizes.filter(p => p !== prize),
    }));
  };

  const totalRevenue = registrations?.reduce((sum, reg) => {
    if (reg.paymentStatus === "completed" && reg.hackathon.registrationFee) {
      return sum + reg.hackathon.registrationFee;
    }
    return sum;
  }, 0) || 0;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="font-heading text-4xl font-bold mb-2" data-testid="text-admin-title">
              Admin Panel
            </h1>
            <p className="text-muted-foreground">
              Manage hackathons, registrations, and users
            </p>
          </div>

          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-create-hackathon">
                <Plus className="mr-2 h-4 w-4" />
                Create Hackathon
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="font-heading">Create New Hackathon</DialogTitle>
                <DialogDescription>
                  Add a new hackathon event
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div>
                  <Label htmlFor="title">Title</Label>
                  <Input
                    id="title"
                    placeholder="Hackathon title..."
                    value={formData.title}
                    onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                    data-testid="input-hackathon-title"
                  />
                </div>
                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    placeholder="Describe the hackathon..."
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    rows={3}
                    data-testid="input-hackathon-description"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="start-date">Start Date</Label>
                    <Input
                      id="start-date"
                      type="datetime-local"
                      value={formData.startDate}
                      onChange={(e) => setFormData(prev => ({ ...prev, startDate: e.target.value }))}
                      data-testid="input-start-date"
                    />
                  </div>
                  <div>
                    <Label htmlFor="end-date">End Date</Label>
                    <Input
                      id="end-date"
                      type="datetime-local"
                      value={formData.endDate}
                      onChange={(e) => setFormData(prev => ({ ...prev, endDate: e.target.value }))}
                      data-testid="input-end-date"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="deadline">Registration Deadline</Label>
                  <Input
                    id="deadline"
                    type="datetime-local"
                    value={formData.registrationDeadline}
                    onChange={(e) => setFormData(prev => ({ ...prev, registrationDeadline: e.target.value }))}
                    data-testid="input-deadline"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="team-size">Max Team Size</Label>
                    <Input
                      id="team-size"
                      type="number"
                      min="1"
                      max="10"
                      value={formData.maxTeamSize}
                      onChange={(e) => setFormData(prev => ({ ...prev, maxTeamSize: parseInt(e.target.value) || 4 }))}
                      data-testid="input-team-size"
                    />
                  </div>
                  <div>
                    <Label htmlFor="fee">Registration Fee ($)</Label>
                    <Input
                      id="fee"
                      type="number"
                      min="0"
                      step="0.01"
                      value={formData.registrationFee / 100}
                      onChange={(e) => setFormData(prev => ({ ...prev, registrationFee: Math.round(parseFloat(e.target.value || "0") * 100) }))}
                      data-testid="input-fee"
                    />
                  </div>
                </div>
                <div>
                  <Label>Prizes</Label>
                  <div className="flex gap-2 mb-2">
                    <Input
                      placeholder="Add a prize..."
                      value={prizeInput}
                      onChange={(e) => setPrizeInput(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), handleAddPrize())}
                      data-testid="input-prize"
                    />
                    <Button type="button" onClick={handleAddPrize} data-testid="button-add-prize">
                      Add
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {formData.prizes.map((prize, idx) => (
                      <Badge
                        key={idx}
                        variant="secondary"
                        className="cursor-pointer"
                        onClick={() => handleRemovePrize(prize)}
                      >
                        {prize} ×
                      </Badge>
                    ))}
                  </div>
                </div>
                <div>
                  <Label htmlFor="rules">Rules</Label>
                  <Textarea
                    id="rules"
                    placeholder="Competition rules..."
                    value={formData.rules}
                    onChange={(e) => setFormData(prev => ({ ...prev, rules: e.target.value }))}
                    rows={4}
                    data-testid="input-rules"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button
                  onClick={() => createMutation.mutate()}
                  disabled={!formData.title || !formData.description || createMutation.isPending}
                  data-testid="button-submit-hackathon"
                >
                  {createMutation.isPending ? "Creating..." : "Create Hackathon"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {/* Stats */}
        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Hackathons</CardTitle>
              <Trophy className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-heading">
                {hackathons?.length || 0}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Registrations</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-heading">
                {registrations?.length || 0}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Revenue</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-heading">
                ${(totalRevenue / 100).toFixed(2)}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Events</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold font-heading">
                {hackathons?.filter(h => h.status === "active").length || 0}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="hackathons" className="space-y-4">
          <TabsList>
            <TabsTrigger value="hackathons" data-testid="tab-hackathons">Hackathons</TabsTrigger>
            <TabsTrigger value="registrations" data-testid="tab-registrations">Registrations</TabsTrigger>
          </TabsList>

          <TabsContent value="hackathons">
            <Card>
              <CardHeader>
                <CardTitle className="font-heading">All Hackathons</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Title</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Start Date</TableHead>
                      <TableHead>Fee</TableHead>
                      <TableHead>Registrations</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {hackathons?.map(hackathon => (
                      <TableRow key={hackathon.id}>
                        <TableCell className="font-medium">{hackathon.title}</TableCell>
                        <TableCell>
                          <Badge variant={
                            hackathon.status === "active" ? "default" :
                            hackathon.status === "upcoming" ? "secondary" :
                            "outline"
                          }>
                            {hackathon.status}
                          </Badge>
                        </TableCell>
                        <TableCell>{new Date(hackathon.startDate).toLocaleDateString()}</TableCell>
                        <TableCell>${(hackathon.registrationFee / 100).toFixed(2)}</TableCell>
                        <TableCell>
                          {registrations?.filter(r => r.hackathonId === hackathon.id).length || 0}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="registrations">
            <Card>
              <CardHeader>
                <CardTitle className="font-heading">All Registrations</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead>Hackathon</TableHead>
                      <TableHead>Payment Status</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {registrations?.map(reg => (
                      <TableRow key={reg.id}>
                        <TableCell className="font-medium">
                          {reg.user.firstName} {reg.user.lastName}
                        </TableCell>
                        <TableCell>{reg.hackathon.title}</TableCell>
                        <TableCell>
                          <Badge variant={
                            reg.paymentStatus === "completed" ? "default" :
                            reg.paymentStatus === "pending" ? "secondary" :
                            "destructive"
                          }>
                            {reg.paymentStatus}
                          </Badge>
                        </TableCell>
                        <TableCell>{new Date(reg.registeredAt!).toLocaleDateString()}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
