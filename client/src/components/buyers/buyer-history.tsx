import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";

interface BuyerHistoryProps {
  history: Array<{
    id: string;
    changedAt: string;
    diff: {
      action?: string;
      changes?: Record<string, { from: any; to: any }>;
    };
  }>;
}

export default function BuyerHistory({ history }: BuyerHistoryProps) {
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

  const formatFieldName = (field: string) => {
    const fieldNames: Record<string, string> = {
      fullName: 'Full Name',
      email: 'Email',
      phone: 'Phone',
      city: 'City',
      propertyType: 'Property Type',
      bhk: 'BHK',
      purpose: 'Purpose',
      budgetMin: 'Budget Min',
      budgetMax: 'Budget Max',
      timeline: 'Timeline',
      source: 'Source',
      status: 'Status',
      notes: 'Notes',
      tags: 'Tags',
    };
    return fieldNames[field] || field;
  };

  const formatValue = (value: any) => {
    if (value === null || value === undefined) {
      return 'Not set';
    }
    if (Array.isArray(value)) {
      return value.join(', ');
    }
    if (typeof value === 'number' && (value > 100000)) {
      // Format currency
      return `₹${(value / 100000).toFixed(0)}L`;
    }
    return String(value);
  };

  const getActionColor = (action: string) => {
    switch (action) {
      case 'created':
      case 'created_bulk':
        return 'border-green-400';
      case 'updated':
        return 'border-blue-400';
      case 'deleted':
        return 'border-red-400';
      default:
        return 'border-primary';
    }
  };

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'created':
      case 'created_bulk':
        return '✓';
      case 'updated':
        return '✏️';
      case 'deleted':
        return '🗑️';
      default:
        return '•';
    }
  };

  const getActionLabel = (action: string) => {
    switch (action) {
      case 'created':
        return 'Lead created';
      case 'created_bulk':
        return 'Lead imported';
      case 'updated':
        return 'Lead updated';
      case 'deleted':
        return 'Lead deleted';
      default:
        return 'Action performed';
    }
  };

  if (history.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Change History</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground text-center py-4">
            No change history available
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card data-testid="buyer-history">
      <CardHeader>
        <CardTitle>Recent Changes</CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-80">
          <div className="space-y-4">
            {history.map((entry, index) => {
              const action = entry.diff.action || 'updated';
              const changes = entry.diff.changes || {};
              
              return (
                <div 
                  key={entry.id} 
                  className={`border-l-4 pl-4 ${getActionColor(action)}`}
                  data-testid={`history-entry-${index}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-foreground">
                        {getActionIcon(action)} {getActionLabel(action)}
                      </p>
                      
                      {Object.keys(changes).length > 0 && (
                        <div className="mt-2 space-y-1">
                          {Object.entries(changes).map(([field, change]) => (
                            <div key={field} className="text-xs">
                              <span className="font-medium text-muted-foreground">
                                {formatFieldName(field)}:
                              </span>
                              <div className="ml-2">
                                {change.from !== undefined && (
                                  <span className="text-red-600 line-through">
                                    {formatValue(change.from)}
                                  </span>
                                )}
                                {change.from !== undefined && change.to !== undefined && (
                                  <span className="mx-1 text-muted-foreground">→</span>
                                )}
                                {change.to !== undefined && (
                                  <span className="text-green-600">
                                    {formatValue(change.to)}
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                      
                      <p className="text-xs text-muted-foreground mt-1" data-testid={`history-timestamp-${index}`}>
                        {formatTimestamp(entry.changedAt)}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
