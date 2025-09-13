import { useState } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Eye, Edit, ChevronLeft, ChevronRight, ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/hooks/useAuth";

interface Buyer {
  id: string;
  fullName: string;
  email?: string;
  phone: string;
  city: string;
  propertyType: string;
  bhk?: string;
  purpose: string;
  budgetMin?: number;
  budgetMax?: number;
  timeline: string;
  status: string;
  updatedAt: string;
  ownerId: string;
}

interface BuyerTableProps {
  buyers: Buyer[];
  total: number;
  filters: any;
  isLoading: boolean;
  onPageChange: (page: number) => void;
  onSort: (sortBy: string, sortOrder: string) => void;
}

export default function BuyerTable({ 
  buyers, 
  total, 
  filters, 
  isLoading,
  onPageChange,
  onSort 
}: BuyerTableProps) {
  const { user } = useAuth();
  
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

  const formatBudget = (min?: number, max?: number) => {
    if (!min && !max) return 'Not specified';
    
    const formatAmount = (amount: number) => {
      if (amount >= 10000000) {
        return `₹${(amount / 10000000).toFixed(1)}Cr`;
      } else if (amount >= 100000) {
        return `₹${(amount / 100000).toFixed(0)}L`;
      } else {
        return `₹${amount.toLocaleString()}`;
      }
    };

    if (min && max) {
      return `${formatAmount(min)} - ${formatAmount(max)}`;
    } else if (min) {
      return `₹${formatAmount(min)}+`;
    } else {
      return `Up to ${formatAmount(max!)}`;
    }
  };

  const handleSort = (field: string) => {
    const newOrder = filters.sortBy === field && filters.sortOrder === 'desc' ? 'asc' : 'desc';
    onSort(field, newOrder);
  };

  const getSortIcon = (field: string) => {
    if (filters.sortBy !== field) {
      return <ArrowUpDown className="w-4 h-4" />;
    }
    return filters.sortOrder === 'desc' ? <ArrowDown className="w-4 h-4" /> : <ArrowUp className="w-4 h-4" />;
  };

  const totalPages = Math.ceil(total / filters.pageSize);
  const startItem = (filters.page - 1) * filters.pageSize + 1;
  const endItem = Math.min(filters.page * filters.pageSize, total);

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-8">
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-16 bg-gray-200 rounded animate-pulse"></div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (buyers.length === 0) {
    return (
      <Card>
        <CardContent className="p-12 text-center">
          <div className="text-muted-foreground">
            <p className="text-lg font-medium mb-2">No leads found</p>
            <p>Try adjusting your filters or create a new lead</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card data-testid="buyer-table">
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>
                  <Button 
                    variant="ghost" 
                    className="h-auto p-0 font-medium"
                    onClick={() => handleSort('fullName')}
                    data-testid="sort-name"
                  >
                    Name
                    {getSortIcon('fullName')}
                  </Button>
                </TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>City</TableHead>
                <TableHead>Property Type</TableHead>
                <TableHead>Budget</TableHead>
                <TableHead>Timeline</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>
                  <Button 
                    variant="ghost" 
                    className="h-auto p-0 font-medium"
                    onClick={() => handleSort('updatedAt')}
                    data-testid="sort-updated"
                  >
                    Updated
                    {getSortIcon('updatedAt')}
                  </Button>
                </TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {buyers.map((buyer) => (
                <TableRow key={buyer.id} className="hover:bg-accent" data-testid={`row-buyer-${buyer.id}`}>
                  <TableCell>
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <span className="text-sm font-medium text-blue-800">
                          {getInitials(buyer.fullName)}
                        </span>
                      </div>
                      <div>
                        <div className="text-sm font-medium text-foreground" data-testid={`text-name-${buyer.id}`}>
                          {buyer.fullName}
                        </div>
                        {buyer.email && (
                          <div className="text-sm text-muted-foreground" data-testid={`text-email-${buyer.id}`}>
                            {buyer.email}
                          </div>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-sm text-foreground" data-testid={`text-phone-${buyer.id}`}>
                    {buyer.phone}
                  </TableCell>
                  <TableCell className="text-sm text-foreground" data-testid={`text-city-${buyer.id}`}>
                    {buyer.city}
                  </TableCell>
                  <TableCell className="text-sm text-foreground" data-testid={`text-property-${buyer.id}`}>
                    {buyer.propertyType} {buyer.bhk ? `(${buyer.bhk} BHK)` : ''}
                  </TableCell>
                  <TableCell className="text-sm text-foreground" data-testid={`text-budget-${buyer.id}`}>
                    {formatBudget(buyer.budgetMin, buyer.budgetMax)}
                  </TableCell>
                  <TableCell className="text-sm text-foreground" data-testid={`text-timeline-${buyer.id}`}>
                    {buyer.timeline}
                  </TableCell>
                  <TableCell>
                    <Badge className={getStatusBadgeClass(buyer.status)} data-testid={`badge-status-${buyer.id}`}>
                      {buyer.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground" data-testid={`text-updated-${buyer.id}`}>
                    {formatTimestamp(buyer.updatedAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end space-x-2">
                      <Link href={`/buyers/${buyer.id}`}>
                        <Button size="sm" variant="ghost" data-testid={`button-view-${buyer.id}`}>
                          <Eye className="w-4 h-4" />
                        </Button>
                      </Link>
                      {user && buyer.ownerId === (user as any).id && (
                        <Link href={`/buyers/${buyer.id}`} key="edit-link">
                          <Button size="sm" variant="ghost" data-testid={`button-edit-${buyer.id}`}>
                            <Edit className="w-4 h-4" />
                          </Button>
                        </Link>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        <div className="bg-muted px-6 py-3 flex items-center justify-between border-t border-border">
          <div className="flex-1 flex justify-between sm:hidden">
            <Button 
              variant="outline" 
              onClick={() => onPageChange(filters.page - 1)}
              disabled={filters.page <= 1}
              data-testid="pagination-prev-mobile"
            >
              Previous
            </Button>
            <Button 
              variant="outline"
              onClick={() => onPageChange(filters.page + 1)}
              disabled={filters.page >= totalPages}
              data-testid="pagination-next-mobile"
            >
              Next
            </Button>
          </div>
          <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-muted-foreground" data-testid="pagination-info">
                Showing <span className="font-medium">{startItem}</span> to{' '}
                <span className="font-medium">{endItem}</span> of{' '}
                <span className="font-medium">{total}</span> results
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(filters.page - 1)}
                disabled={filters.page <= 1}
                data-testid="pagination-prev"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              
              {/* Page Numbers */}
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pageNum;
                if (totalPages <= 5) {
                  pageNum = i + 1;
                } else {
                  if (filters.page <= 3) {
                    pageNum = i + 1;
                  } else if (filters.page >= totalPages - 2) {
                    pageNum = totalPages - 4 + i;
                  } else {
                    pageNum = filters.page - 2 + i;
                  }
                }
                
                return (
                  <Button
                    key={pageNum}
                    variant={pageNum === filters.page ? "default" : "outline"}
                    size="sm"
                    onClick={() => onPageChange(pageNum)}
                    data-testid={`pagination-page-${pageNum}`}
                  >
                    {pageNum}
                  </Button>
                );
              })}
              
              <Button
                variant="outline"
                size="sm"
                onClick={() => onPageChange(filters.page + 1)}
                disabled={filters.page >= totalPages}
                data-testid="pagination-next"
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
