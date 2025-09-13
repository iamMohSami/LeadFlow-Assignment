import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { BarChart3, Users, Plus, FolderInput, LogOut } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

export default function Sidebar() {
  const [location] = useLocation();
  const { user } = useAuth();

  const handleLogout = () => {
    window.location.href = "/api/logout";
  };

  const getInitials = (firstName?: string, lastName?: string) => {
    const first = firstName?.[0] || '';
    const last = lastName?.[0] || '';
    return (first + last).toUpperCase() || 'U';
  };

  const navigation = [
    { name: 'Dashboard', href: '/', icon: BarChart3 },
    { name: 'All Leads', href: '/buyers', icon: Users },
    { name: 'Create Lead', href: '/buyers/new', icon: Plus },
    { name: 'Import/Export', href: '/import-export', icon: FolderInput },
  ];

  return (
    <div className="w-64 bg-card border-r border-border" data-testid="sidebar">
      <div className="p-6">
        <h1 className="text-xl font-bold text-foreground">LeadManager</h1>
        <p className="text-sm text-muted-foreground">Property Lead CRM</p>
      </div>
      
      <nav className="px-4 space-y-2">
        {navigation.map((item) => {
          const isActive = location === item.href || 
            (item.href === '/buyers' && location.startsWith('/buyers') && location !== '/buyers/new');
          
          return (
            <Link key={item.name} href={item.href}>
              <Button
                variant={isActive ? "default" : "ghost"}
                className={`w-full justify-start ${
                  isActive 
                    ? "bg-primary text-primary-foreground" 
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                }`}
                data-testid={`nav-${item.name.toLowerCase().replace(' ', '-')}`}
              >
                <item.icon className="w-4 h-4 mr-3" />
                {item.name}
              </Button>
            </Link>
          );
        })}
      </nav>
      
      <div className="absolute bottom-0 w-64 p-4 border-t border-border">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
            <span className="text-sm font-medium text-primary-foreground" data-testid="user-initials">
              {getInitials((user as any)?.firstName, (user as any)?.lastName)}
            </span>
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-foreground" data-testid="user-name">
              {(user as any)?.firstName && (user as any)?.lastName 
                ? `${(user as any).firstName} ${(user as any).lastName}` 
                : (user as any)?.email || 'User'}
            </p>
            <p className="text-xs text-muted-foreground" data-testid="user-email">
              {(user as any)?.email || 'No email'}
            </p>
          </div>
          <Button 
            variant="ghost" 
            size="sm"
            onClick={handleLogout}
            data-testid="button-logout"
          >
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
