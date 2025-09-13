import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Building2, FileSpreadsheet, Shield } from "lucide-react";

export default function Landing() {
  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
            LeadManager
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
            Professional Property Lead CRM - Capture, manage, and convert your buyer leads with ease
          </p>
          
          <Button 
            onClick={handleLogin}
            className="bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-3 text-lg font-medium"
            data-testid="button-login"
          >
            Get Started
          </Button>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mt-16 max-w-6xl mx-auto">
          <Card>
            <CardHeader className="text-center">
              <Users className="w-12 h-12 text-primary mx-auto mb-4" />
              <CardTitle>Lead Management</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Capture and organize buyer leads with comprehensive property requirements and contact details
              </CardDescription>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="text-center">
              <Building2 className="w-12 h-12 text-primary mx-auto mb-4" />
              <CardTitle>Property Tracking</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Track property types, budgets, timelines, and buyer preferences with detailed categorization
              </CardDescription>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="text-center">
              <FileSpreadsheet className="w-12 h-12 text-primary mx-auto mb-4" />
              <CardTitle>Import & Export</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Bulk import leads from CSV files and export filtered data for analysis and reporting
              </CardDescription>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="text-center">
              <Shield className="w-12 h-12 text-primary mx-auto mb-4" />
              <CardTitle>Secure Access</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Role-based access control ensures users can only manage their own leads with full audit trails
              </CardDescription>
            </CardContent>
          </Card>
        </div>

        <div className="mt-16 text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Ready to streamline your lead management?
          </h2>
          <p className="text-gray-600 mb-6">
            Join property professionals who trust LeadManager for their lead conversion success
          </p>
          <Button 
            onClick={handleLogin}
            variant="outline"
            className="border-primary text-primary hover:bg-primary hover:text-primary-foreground"
            data-testid="button-login-secondary"
          >
            Sign In to Continue
          </Button>
        </div>
      </div>
    </div>
  );
}
