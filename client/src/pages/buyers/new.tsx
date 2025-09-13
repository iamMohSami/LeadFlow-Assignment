import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import BuyerForm from "@/components/buyers/buyer-form";
import { isUnauthorizedError } from "@/lib/authUtils";

export default function BuyersNew() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/buyers", data);
      return response.json();
    },
    onSuccess: (buyer) => {
      toast({
        title: "Success",
        description: "Lead created successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/buyers"] });
      setLocation(`/buyers/${buyer.id}`);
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
        description: error.message || "Failed to create lead",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (data: any) => {
    createMutation.mutate(data);
  };

  return (
    <div className="p-8 overflow-y-auto h-full" data-testid="page-create-lead">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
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
          <h1 className="text-3xl font-bold text-foreground">Create New Lead</h1>
          <p className="text-muted-foreground">Add a new buyer lead to your database</p>
        </div>

        <BuyerForm
          onSubmit={handleSubmit}
          onCancel={() => setLocation('/buyers')}
          isLoading={createMutation.isPending}
        />
      </div>
    </div>
  );
}
