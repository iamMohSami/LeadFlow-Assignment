import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Search, X, Download } from "lucide-react";
import { useDebounce } from "@/hooks/use-debounce";

interface BuyerFiltersProps {
  filters: {
    search: string;
    city: string;
    propertyType: string;
    status: string;
    timeline: string;
    page: number;
    pageSize: number;
  };
  onFilterChange: (filters: any) => void;
  onExport: () => void;
  totalResults: number;
}

export default function BuyerFilters({ 
  filters, 
  onFilterChange, 
  onExport, 
  totalResults 
}: BuyerFiltersProps) {
  const [searchInput, setSearchInput] = useState(filters.search);
  const debouncedSearch = useDebounce(searchInput, 300);

  useEffect(() => {
    if (debouncedSearch !== filters.search) {
      onFilterChange({ search: debouncedSearch });
    }
  }, [debouncedSearch, filters.search, onFilterChange]);

  const handleClearFilters = () => {
    setSearchInput("");
    onFilterChange({
      search: "",
      city: "",
      propertyType: "",
      status: "",
      timeline: "",
    });
  };

  const hasActiveFilters = 
    filters.search || 
    filters.city || 
    filters.propertyType || 
    filters.status || 
    filters.timeline;

  return (
    <Card className="mb-6" data-testid="buyer-filters">
      <CardContent className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4 mb-4">
          {/* Search */}
          <div className="lg:col-span-2">
            <Label htmlFor="search" className="text-sm font-medium text-foreground mb-2 block">
              Search
            </Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                id="search"
                type="text"
                placeholder="Name, phone, or email..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pl-10"
                data-testid="input-search"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput("")}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  data-testid="button-clear-search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* City Filter */}
          <div>
            <Label className="text-sm font-medium text-foreground mb-2 block">City</Label>
            <Select 
              value={filters.city} 
              onValueChange={(value) => onFilterChange({ city: value === "all" ? "" : value })}
            >
              <SelectTrigger data-testid="select-city-filter">
                <SelectValue placeholder="All Cities" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Cities</SelectItem>
                <SelectItem value="Chandigarh">Chandigarh</SelectItem>
                <SelectItem value="Mohali">Mohali</SelectItem>
                <SelectItem value="Zirakpur">Zirakpur</SelectItem>
                <SelectItem value="Panchkula">Panchkula</SelectItem>
                <SelectItem value="Other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Property Type Filter */}
          <div>
            <Label className="text-sm font-medium text-foreground mb-2 block">Property Type</Label>
            <Select 
              value={filters.propertyType} 
              onValueChange={(value) => onFilterChange({ propertyType: value === "all" ? "" : value })}
            >
              <SelectTrigger data-testid="select-property-type-filter">
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="Apartment">Apartment</SelectItem>
                <SelectItem value="Villa">Villa</SelectItem>
                <SelectItem value="Plot">Plot</SelectItem>
                <SelectItem value="Office">Office</SelectItem>
                <SelectItem value="Retail">Retail</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Status Filter */}
          <div>
            <Label className="text-sm font-medium text-foreground mb-2 block">Status</Label>
            <Select 
              value={filters.status} 
              onValueChange={(value) => onFilterChange({ status: value === "all" ? "" : value })}
            >
              <SelectTrigger data-testid="select-status-filter">
                <SelectValue placeholder="All Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="New">New</SelectItem>
                <SelectItem value="Qualified">Qualified</SelectItem>
                <SelectItem value="Contacted">Contacted</SelectItem>
                <SelectItem value="Visited">Visited</SelectItem>
                <SelectItem value="Negotiation">Negotiation</SelectItem>
                <SelectItem value="Converted">Converted</SelectItem>
                <SelectItem value="Dropped">Dropped</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Timeline Filter */}
          <div>
            <Label className="text-sm font-medium text-foreground mb-2 block">Timeline</Label>
            <Select 
              value={filters.timeline} 
              onValueChange={(value) => onFilterChange({ timeline: value === "all" ? "" : value })}
            >
              <SelectTrigger data-testid="select-timeline-filter">
                <SelectValue placeholder="All Timelines" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Timelines</SelectItem>
                <SelectItem value="0-3m">0-3 months</SelectItem>
                <SelectItem value="3-6m">3-6 months</SelectItem>
                <SelectItem value=">6m">{">"} 6 months</SelectItem>
                <SelectItem value="Exploring">Exploring</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            {hasActiveFilters && (
              <Button 
                variant="outline" 
                size="sm"
                onClick={handleClearFilters}
                data-testid="button-clear-filters"
              >
                <X className="w-4 h-4 mr-1" />
                Clear Filters
              </Button>
            )}
            <span className="text-sm text-muted-foreground" data-testid="results-count">
              Showing {totalResults} result{totalResults !== 1 ? 's' : ''}
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <Button 
              variant="outline" 
              size="sm"
              onClick={onExport}
              data-testid="button-export-filtered"
            >
              <Download className="w-4 h-4 mr-1" />
              Export
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
