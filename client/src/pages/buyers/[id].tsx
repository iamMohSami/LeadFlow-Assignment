import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRoute, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Edit, Calendar, Flag, MessageSquare, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import BuyerForm from "@/components/buyers/buyer-form";
import BuyerHistory from "@/components/buyers/buyer-history";
import { isUnauthorizedError } from "@/lib/authUtils";
import { useAuth } from "@/hooks/useAuth";

export default function BuyersDetail() {
  const [, params] = useRoute("/buyers/:id");
  const [, setLocation] = useLocation();
  const [isEditing, setIsEditing] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const buyerId = params?.id;

  // Validate that buyerId is actually a UUID, not "new" or other route segments
  const isValidUUID = buyerId && buyerId !== 'new' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(buyerId);

  // Don't render anything if invalid ID (let the route handle it)
  if (buyerId && !isValidUUID) {
    return (
      <div className="p-8 overflow-y-auto h-full">
        <div className="max-w-4xl mx-auto">
          <div className="text-center py-12">
            <p className="text-muted-foreground">Invalid buyer ID</p>
            <Button 
              onClick={() => setLocation('/buyers')}
              className="mt-4"
            >
              Back to Buyers List
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const { data: buyer, isLoading, error } = useQuery({
    queryKey: ["/api/buyers", buyerId],
    queryFn: async () => {
      const response = await fetch(`/api/buyers/${buyerId}`, { credentials: "include" });
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`${response.status}: ${errorText}`);
      }
      return response.json();
    },
    enabled: isValidUUID,
    retry: false,
  });

  const { data: history = [] } = useQuery({
    queryKey: ["/api/buyers", buyerId, "history"],
    queryFn: async () => {
      const response = await fetch(`/api/buyers/${buyerId}/history`, { credentials: "include" });
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`${response.status}: ${errorText}`);
      }
      return response.json();
    },
    enabled: isValidUUID,
    retry: false,
  });

  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("PUT", `/api/buyers/${buyerId}`, {
        ...data,
        updatedAt: buyer?.updatedAt,
      });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Lead updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/buyers"] });
      queryClient.invalidateQueries({ queryKey: ["/api/buyers", buyerId] });
      queryClient.invalidateQueries({ queryKey: ["/api/buyers", buyerId, "history"] });
      setIsEditing(false);
    },
    onError: (error) => {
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
      
      if (error.message.includes('modified by another user')) {
        toast({
          title: "Conflict",
          description: "This record has been modified by another user. Please refresh and try again.",
          variant: "destructive",
        });
        queryClient.invalidateQueries({ queryKey: ["/api/buyers", buyerId] });
        setIsEditing(false);
      } else {
        toast({
          title: "Error",
          description: error.message || "Failed to update lead",
          variant: "destructive",
        });
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", `/api/buyers/${buyerId}`);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Lead deleted successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/buyers"] });
      setLocation('/buyers');
    },
    onError: (error) => {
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
        description: error.message || "Failed to delete lead",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (data: any) => {
    updateMutation.mutate(data);
  };

  const handleDelete = () => {
    if (window.confirm('Are you sure you want to delete this lead? This action cannot be undone.')) {
      deleteMutation.mutate();
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'New': return 'bg-blue-100 text-blue-800';
      case 'Qualified': return 'bg-purple-100 text-purple-800';
      case 'Contacted': return 'bg-yellow-100 text-yellow-800';
      case 'Visited': return 'bg-orange-100 text-orange-800';
      case 'Negotiation': return 'bg-indigo-100 text-indigo-800';
      case 'Converted': return 'bg-green-100 text-green-800';
      case 'Dropped': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    if (diffDays > 0) {
      return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    } else if (diffHours > 0) {
      return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    } else {
      return 'Just now';
    }
  };

  const canEdit = buyer && user && buyer.ownerId === user.id;

  if (isLoading) {
    return (
      <div className="p-8 overflow-y-auto h-full">
        <div className="max-w-4xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-64 mb-8"></div>
            <div className="h-96 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !buyer) {
    return (
      <div className="p-8 overflow-y-auto h-full">
        <div className="max-w-4xl mx-auto">
          <div className="text-center py-12">
            <p className="text-destructive">
              {error ? `Error: ${(error as Error).message}` : 'Buyer not found'}
            </p>
            <Button 
              onClick={() => setLocation('/buyers')} 
              className="mt-4"
              data-testid="button-back-to-list"
            >
              Back to List
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 overflow-y-auto h-full" data-testid="page-buyer-detail">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <div className="flex items-center space-x-4 mb-4">
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setLocation('/buyers')}
                data-testid="button-back-to-list"
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to List
              </Button>
            </div>
            <h1 className="text-3xl font-bold text-foreground">Lead Details</h1>
            <p className="text-muted-foreground">View and manage lead information</p>
          </div>
          <div className="flex items-center space-x-3">
            {canEdit && !isEditing && (
              <Button 
                onClick={() => setIsEditing(true)}
                data-testid="button-edit-lead"
              >
                <Edit className="w-4 h-4 mr-2" />
                Edit
              </Button>
            )}
            {isEditing && (
              <Button 
                variant="outline"
                onClick={() => setIsEditing(false)}
                data-testid="button-cancel-edit"
              >
                Cancel
              </Button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            {isEditing ? (
              <BuyerForm
                buyer={buyer}
                onSubmit={handleSubmit}
                onCancel={() => setIsEditing(false)}
                isLoading={updateMutation.isPending}
              />
            ) : (
              <Card>
                <CardContent className="p-6">
                  <div className="space-y-6">
                    {/* Contact Information */}
                    <div>
                      <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center">
                        Contact Information
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm font-medium text-muted-foreground">Full Name</label>
                          <p className="text-foreground" data-testid="text-buyer-name">{buyer.fullName}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-muted-foreground">Email</label>
                          <p className="text-foreground" data-testid="text-buyer-email">{buyer.email || 'Not provided'}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-muted-foreground">Phone</label>
                          <p className="text-foreground" data-testid="text-buyer-phone">{buyer.phone}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-muted-foreground">City</label>
                          <p className="text-foreground" data-testid="text-buyer-city">{buyer.city}</p>
                        </div>
                      </div>
                    </div>

                    {/* Property Requirements */}
                    <div>
                      <h3 className="text-lg font-semibold text-foreground mb-4">Property Requirements</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm font-medium text-muted-foreground">Property Type</label>
                          <p className="text-foreground" data-testid="text-buyer-property-type">
                            {buyer.propertyType} {buyer.bhk ? `(${buyer.bhk} BHK)` : ''}
                          </p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-muted-foreground">Purpose</label>
                          <p className="text-foreground" data-testid="text-buyer-purpose">{buyer.purpose}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-muted-foreground">Budget</label>
                          <p className="text-foreground" data-testid="text-buyer-budget">
                            {buyer.budgetMin || buyer.budgetMax ? (
                              `₹${buyer.budgetMin ? (buyer.budgetMin / 100000).toFixed(0) + 'L' : '0'} - ₹${buyer.budgetMax ? (buyer.budgetMax / 100000).toFixed(0) + 'L' : '∞'}`
                            ) : 'Not specified'}
                          </p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-muted-foreground">Timeline</label>
                          <p className="text-foreground" data-testid="text-buyer-timeline">{buyer.timeline}</p>
                        </div>
                      </div>
                    </div>

                    {/* Lead Information */}
                    <div>
                      <h3 className="text-lg font-semibold text-foreground mb-4">Lead Information</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="text-sm font-medium text-muted-foreground">Source</label>
                          <p className="text-foreground" data-testid="text-buyer-source">{buyer.source}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium text-muted-foreground">Status</label>
                          <Badge className={getStatusBadgeClass(buyer.status)} data-testid="badge-buyer-status">
                            {buyer.status}
                          </Badge>
                        </div>
                      </div>
                    </div>

                    {/* Notes */}
                    {buyer.notes && (
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Notes</label>
                        <p className="text-foreground mt-1" data-testid="text-buyer-notes">{buyer.notes}</p>
                      </div>
                    )}

                    {/* Tags */}
                    {buyer.tags && buyer.tags.length > 0 && (
                      <div>
                        <label className="text-sm font-medium text-muted-foreground">Tags</label>
                        <div className="flex flex-wrap gap-2 mt-1" data-testid="tags-container">
                          {buyer.tags.map((tag: string, index: number) => (
                            <Badge key={index} variant="secondary" data-testid={`tag-${index}`}>
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Lead Summary */}
            <Card>
              <CardHeader>
                <CardTitle>Lead Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Status</span>
                    <Badge className={getStatusBadgeClass(buyer.status)} data-testid="sidebar-status">
                      {buyer.status}
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Created</span>
                    <span className="text-sm text-foreground" data-testid="sidebar-created">
                      {formatTimestamp(buyer.createdAt)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Last Updated</span>
                    <span className="text-sm text-foreground" data-testid="sidebar-updated">
                      {formatTimestamp(buyer.updatedAt)}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Change History */}
            <BuyerHistory history={history} />

            {/* Quick Actions */}
            {canEdit && (
              <Card>
                <CardHeader>
                  <CardTitle>Quick Actions</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <Button 
                      variant="ghost" 
                      className="w-full justify-start"
                      onClick={() => setIsEditing(true)}
                      data-testid="button-quick-edit"
                    >
                      <Edit className="w-4 h-4 mr-2" />
                      Edit Lead
                    </Button>
                    <Button 
                      variant="ghost" 
                      className="w-full justify-start text-destructive hover:text-destructive"
                      onClick={handleDelete}
                      disabled={deleteMutation.isPending}
                      data-testid="button-delete-lead"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete Lead
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
