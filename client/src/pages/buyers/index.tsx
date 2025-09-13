import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { Link } from "wouter";
import BuyerFilters from "@/components/buyers/buyer-filters";
import BuyerTable from "@/components/buyers/buyer-table";
import { useLocation } from "wouter";

export default function BuyersIndex() {
  const [location, setLocation] = useLocation();
  
  // Parse URL search params for filters
  const [filters, setFilters] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return {
      search: params.get('search') || '',
      city: params.get('city') || '',
      propertyType: params.get('propertyType') || '',
      status: params.get('status') || '',
      timeline: params.get('timeline') || '',
      page: parseInt(params.get('page') || '1'),
      pageSize: parseInt(params.get('pageSize') || '10'),
      sortBy: params.get('sortBy') || 'updatedAt',
      sortOrder: params.get('sortOrder') || 'desc',
    };
  });

  // Update URL when filters change
  useEffect(() => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value && value !== '' && value !== 1 && value !== 10 && value !== 'updatedAt' && value !== 'desc') {
        params.set(key, value.toString());
      }
    });
    
    const newSearch = params.toString();
    const newPath = `/buyers${newSearch ? `?${newSearch}` : ''}`;
    
    if (window.location.pathname + window.location.search !== newPath) {
      setLocation(newPath);
    }
  }, [filters, setLocation]);

  const { data, isLoading, error } = useQuery({
    queryKey: ["/api/buyers", filters],
    queryFn: async () => {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value && value !== '' && value !== 1 && value !== 10 && value !== 'updatedAt' && value !== 'desc') {
          params.set(key, value.toString());
        }
      });
      
      const url = `/api/buyers${params.toString() ? `?${params.toString()}` : ''}`;
      const response = await fetch(url, { credentials: "include" });
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`${response.status}: ${errorText}`);
      }
      
      return response.json();
    },
    retry: false,
  });

  const handleFilterChange = (newFilters: any) => {
    setFilters(prev => ({ ...prev, ...newFilters, page: 1 }));
  };

  const handlePageChange = (page: number) => {
    setFilters(prev => ({ ...prev, page }));
  };

  const handleSort = (sortBy: string, sortOrder: string) => {
    setFilters(prev => ({ ...prev, sortBy, sortOrder }));
  };

  const handleExport = () => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value && value !== '' && key !== 'page' && key !== 'pageSize') {
        params.set(key, value.toString());
      }
    });
    
    window.open(`/api/buyers/export?${params.toString()}`, '_blank');
  };

  if (error) {
    return (
      <div className="p-8 overflow-y-auto h-full">
        <div className="max-w-7xl mx-auto">
          <div className="text-center py-12">
            <p className="text-destructive">Error loading buyers: {(error as Error).message}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 overflow-y-auto h-full" data-testid="page-buyers-list">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-foreground">All Leads</h1>
              <p className="text-muted-foreground">Manage and track your buyer leads</p>
            </div>
            <Link href="/buyers/new">
              <Button data-testid="button-add-lead">
                <Plus className="w-4 h-4 mr-2" />
                Add New Lead
              </Button>
            </Link>
          </div>
        </div>

        <BuyerFilters 
          filters={filters}
          onFilterChange={handleFilterChange}
          onExport={handleExport}
          totalResults={(data as any)?.total || 0}
        />

        <BuyerTable
          buyers={(data as any)?.buyers || []}
          total={(data as any)?.total || 0}
          filters={filters}
          isLoading={isLoading}
          onPageChange={handlePageChange}
          onSort={handleSort}
        />
      </div>
    </div>
  );
}
