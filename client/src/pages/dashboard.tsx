import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, CheckCircle, Trophy, Percent, Plus, FolderInput, Search, Download } from "lucide-react";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";

export default function Dashboard() {
  const { data: buyers, isLoading } = useQuery({
    queryKey: ["/api/buyers"],
    retry: false,
  });

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["/api/buyers", { pageSize: 1000 }],
    select: (data: any) => {
      const allBuyers = data?.buyers || [];
      return {
        total: allBuyers.length,
        qualified: allBuyers.filter((b: any) => b.status === 'Qualified').length,
        converted: allBuyers.filter((b: any) => b.status === 'Converted').length,
        conversionRate: allBuyers.length > 0 
          ? ((allBuyers.filter((b: any) => b.status === 'Converted').length / allBuyers.length) * 100).toFixed(1)
          : '0.0'
      };
    },
    retry: false,
  });

  const recentBuyers = (buyers as any)?.buyers?.slice(0, 3) || [];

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

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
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

  if (isLoading || statsLoading) {
    return (
      <div className="p-8 overflow-y-auto h-full">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-64 mb-2"></div>
            <div className="h-4 bg-gray-200 rounded w-96 mb-8"></div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-32 bg-gray-200 rounded-lg"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 overflow-y-auto h-full" data-testid="page-dashboard">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground">Overview of your buyer leads and performance</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Leads</p>
                  <p className="text-3xl font-bold text-foreground" data-testid="stat-total-leads">
                    {stats?.total || 0}
                  </p>
                </div>
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Users className="text-blue-600 w-6 h-6" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Qualified</p>
                  <p className="text-3xl font-bold text-foreground" data-testid="stat-qualified">
                    {stats?.qualified || 0}
                  </p>
                </div>
                <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                  <CheckCircle className="text-purple-600 w-6 h-6" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Converted</p>
                  <p className="text-3xl font-bold text-foreground" data-testid="stat-converted">
                    {stats?.converted || 0}
                  </p>
                </div>
                <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                  <Trophy className="text-green-600 w-6 h-6" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Conversion Rate</p>
                  <p className="text-3xl font-bold text-foreground" data-testid="stat-conversion-rate">
                    {stats?.conversionRate || '0.0'}%
                  </p>
                </div>
                <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                  <Percent className="text-orange-600 w-6 h-6" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Card>
            <CardHeader>
              <CardTitle>Recent Leads</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentBuyers.length === 0 ? (
                  <div className="text-center py-8">
                    <Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No leads yet</p>
                    <Link href="/buyers/new">
                      <Button className="mt-4" data-testid="button-create-first-lead">
                        Create Your First Lead
                      </Button>
                    </Link>
                  </div>
                ) : (
                  recentBuyers.map((buyer: any) => (
                    <div key={buyer.id} className="flex items-center justify-between p-3 rounded-lg border border-border">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                          <span className="text-sm font-medium text-blue-800">
                            {getInitials(buyer.fullName)}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium text-foreground" data-testid={`text-buyer-name-${buyer.id}`}>
                            {buyer.fullName}
                          </p>
                          <p className="text-sm text-muted-foreground" data-testid={`text-buyer-phone-${buyer.id}`}>
                            {buyer.phone}
                          </p>
                        </div>
                      </div>
                      <Badge className={getStatusBadgeClass(buyer.status)} data-testid={`badge-status-${buyer.id}`}>
                        {buyer.status}
                      </Badge>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <Link href="/buyers/new">
                  <Button 
                    variant="outline" 
                    className="h-24 w-full flex flex-col items-center justify-center space-y-2 border-dashed border-2 hover:border-primary hover:bg-accent"
                    data-testid="button-quick-add-lead"
                  >
                    <Plus className="w-6 h-6 text-primary" />
                    <span className="font-medium text-foreground">Add New Lead</span>
                  </Button>
                </Link>
                
                <Link href="/import-export">
                  <Button 
                    variant="outline" 
                    className="h-24 w-full flex flex-col items-center justify-center space-y-2 border-dashed border-2 hover:border-primary hover:bg-accent"
                    data-testid="button-quick-import"
                  >
                    <FolderInput className="w-6 h-6 text-primary" />
                    <span className="font-medium text-foreground">Import CSV</span>
                  </Button>
                </Link>
                
                <Link href="/buyers">
                  <Button 
                    variant="outline" 
                    className="h-24 w-full flex flex-col items-center justify-center space-y-2 border-dashed border-2 hover:border-primary hover:bg-accent"
                    data-testid="button-quick-search"
                  >
                    <Search className="w-6 h-6 text-primary" />
                    <span className="font-medium text-foreground">Search Leads</span>
                  </Button>
                </Link>
                
                <Button 
                  variant="outline" 
                  className="h-24 w-full flex flex-col items-center justify-center space-y-2 border-dashed border-2 hover:border-primary hover:bg-accent"
                  onClick={() => window.open('/api/buyers/export', '_blank')}
                  data-testid="button-quick-export"
                >
                  <Download className="w-6 h-6 text-primary" />
                  <span className="font-medium text-foreground">Export Data</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
