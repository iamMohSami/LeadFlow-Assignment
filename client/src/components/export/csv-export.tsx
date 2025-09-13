import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Download, Calendar } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

interface ExportOptions {
  type: 'all' | 'filtered' | 'custom';
  dateRange?: {
    start: string;
    end: string;
  };
  fields: {
    contact: boolean;
    property: boolean;
    budget: boolean;
    leadInfo: boolean;
    notesAndTags: boolean;
  };
}

export default function CsvExport() {
  const [exportOptions, setExportOptions] = useState<ExportOptions>({
    type: 'all',
    fields: {
      contact: true,
      property: true,
      budget: true,
      leadInfo: true,
      notesAndTags: false,
    },
  });
  const [dateRange, setDateRange] = useState({ start: '', end: '' });
  const { toast } = useToast();

  // Get current filter state from URL or default filters
  const currentFilters = new URLSearchParams(window.location.search);

  const { data: stats } = useQuery({
    queryKey: ["/api/buyers", { page: 1, pageSize: 1 }],
    select: (data: any) => ({
      total: data?.total || 0,
      filtered: exportOptions.type === 'filtered' ? data?.total || 0 : data?.total || 0,
    }),
    retry: false,
  });

  const handleExportTypeChange = (type: 'all' | 'filtered' | 'custom') => {
    setExportOptions(prev => ({ ...prev, type }));
  };

  const handleFieldChange = (field: keyof ExportOptions['fields'], checked: boolean) => {
    setExportOptions(prev => ({
      ...prev,
      fields: { ...prev.fields, [field]: checked },
    }));
  };

  const handleExport = () => {
    try {
      const params = new URLSearchParams();
      
      // Add current filters if filtered export is selected
      if (exportOptions.type === 'filtered') {
        // Copy current page filters
        currentFilters.forEach((value, key) => {
          if (key !== 'page' && key !== 'pageSize' && value) {
            params.set(key, value);
          }
        });
      }
      
      // Add date range for custom export
      if (exportOptions.type === 'custom' && dateRange.start && dateRange.end) {
        params.set('startDate', dateRange.start);
        params.set('endDate', dateRange.end);
      }
      
      // Add field selections
      if (!exportOptions.fields.contact) params.set('excludeContact', 'true');
      if (!exportOptions.fields.property) params.set('excludeProperty', 'true');
      if (!exportOptions.fields.budget) params.set('excludeBudget', 'true');
      if (!exportOptions.fields.leadInfo) params.set('excludeLeadInfo', 'true');
      if (!exportOptions.fields.notesAndTags) params.set('excludeNotesAndTags', 'true');
      
      const exportUrl = `/api/buyers/export?${params.toString()}`;
      window.open(exportUrl, '_blank');
      
      toast({
        title: "Export Started",
        description: "Your CSV export is being downloaded",
      });
    } catch (error) {
      toast({
        title: "Export Failed",
        description: "Failed to export data",
        variant: "destructive",
      });
    }
  };

  const getExportCount = () => {
    switch (exportOptions.type) {
      case 'all':
        return stats?.total || 0;
      case 'filtered':
        return stats?.filtered || 0;
      case 'custom':
        return 'Custom range';
      default:
        return 0;
    }
  };

  const getEstimatedSize = () => {
    const baseSize = 1.5; // KB per lead
    const count = typeof getExportCount() === 'number' ? getExportCount() as number : 100;
    const fieldMultiplier = Object.values(exportOptions.fields).filter(Boolean).length / 5;
    return Math.round(count * baseSize * fieldMultiplier);
  };

  return (
    <div className="space-y-6" data-testid="csv-export">
      {/* Export Type Selection */}
      <div>
        <Label className="text-sm font-medium text-foreground mb-3 block">Export Options</Label>
        <RadioGroup 
          value={exportOptions.type} 
          onValueChange={handleExportTypeChange}
          className="space-y-3"
        >
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="all" id="export-all" data-testid="radio-export-all" />
            <Label htmlFor="export-all" className="text-sm cursor-pointer">
              All leads
            </Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="filtered" id="export-filtered" data-testid="radio-export-filtered" />
            <Label htmlFor="export-filtered" className="text-sm cursor-pointer">
              Current filtered results
            </Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="custom" id="export-custom" data-testid="radio-export-custom" />
            <Label htmlFor="export-custom" className="text-sm cursor-pointer">
              Custom date range
            </Label>
          </div>
        </RadioGroup>
      </div>

      {/* Custom Date Range */}
      {exportOptions.type === 'custom' && (
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="startDate" className="text-sm font-medium text-foreground mb-1 block">
              Start Date
            </Label>
            <Input
              id="startDate"
              type="date"
              value={dateRange.start}
              onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
              data-testid="input-start-date"
            />
          </div>
          <div>
            <Label htmlFor="endDate" className="text-sm font-medium text-foreground mb-1 block">
              End Date
            </Label>
            <Input
              id="endDate"
              type="date"
              value={dateRange.end}
              onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
              data-testid="input-end-date"
            />
          </div>
        </div>
      )}

      {/* Field Selection */}
      <div>
        <Label className="text-sm font-medium text-foreground mb-3 block">Include Fields</Label>
        <div className="space-y-3">
          <div className="flex items-center space-x-2">
            <Checkbox
              id="field-contact"
              checked={exportOptions.fields.contact}
              onCheckedChange={(checked) => handleFieldChange('contact', checked as boolean)}
              data-testid="checkbox-contact"
            />
            <Label htmlFor="field-contact" className="text-sm cursor-pointer">
              Contact Information
            </Label>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="field-property"
              checked={exportOptions.fields.property}
              onCheckedChange={(checked) => handleFieldChange('property', checked as boolean)}
              data-testid="checkbox-property"
            />
            <Label htmlFor="field-property" className="text-sm cursor-pointer">
              Property Details
            </Label>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="field-budget"
              checked={exportOptions.fields.budget}
              onCheckedChange={(checked) => handleFieldChange('budget', checked as boolean)}
              data-testid="checkbox-budget"
            />
            <Label htmlFor="field-budget" className="text-sm cursor-pointer">
              Budget Information
            </Label>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="field-leadInfo"
              checked={exportOptions.fields.leadInfo}
              onCheckedChange={(checked) => handleFieldChange('leadInfo', checked as boolean)}
              data-testid="checkbox-lead-info"
            />
            <Label htmlFor="field-leadInfo" className="text-sm cursor-pointer">
              Lead Status & Source
            </Label>
          </div>
          <div className="flex items-center space-x-2">
            <Checkbox
              id="field-notesAndTags"
              checked={exportOptions.fields.notesAndTags}
              onCheckedChange={(checked) => handleFieldChange('notesAndTags', checked as boolean)}
              data-testid="checkbox-notes-tags"
            />
            <Label htmlFor="field-notesAndTags" className="text-sm cursor-pointer">
              Notes & Tags
            </Label>
          </div>
        </div>
      </div>

      {/* Export Summary */}
      <Card className="bg-muted">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-foreground">Export Summary</p>
              <p className="text-xs text-muted-foreground" data-testid="export-count">
                {getExportCount()} leads will be exported
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground">Estimated size</p>
              <p className="text-sm font-medium text-foreground" data-testid="export-size">
                ~{getEstimatedSize()} KB
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Export Button */}
      <Button
        onClick={handleExport}
        className="w-full"
        disabled={
          exportOptions.type === 'custom' && (!dateRange.start || !dateRange.end)
        }
        data-testid="button-export"
      >
        <Download className="w-4 h-4 mr-2" />
        Export to CSV
      </Button>

      {/* Recent Exports Info */}
      <Card>
        <CardContent className="p-4">
          <h4 className="text-sm font-medium text-foreground mb-3">Export Tips</h4>
          <ul className="text-xs text-muted-foreground space-y-1">
            <li>• Filtered exports respect your current search and filter settings</li>
            <li>• Custom date range filters by lead creation date</li>
            <li>• All exports include timestamps for audit purposes</li>
            <li>• Contact information includes full name, email, and phone</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
