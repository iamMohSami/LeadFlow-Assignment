import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Upload, Download, AlertCircle, CheckCircle, FileText } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { parseCsv, generateCsvTemplate } from "@/lib/csv";

interface ImportResult {
  imported: number;
  total: number;
  errors: Array<{ row: number; message: string }>;
  buyers: any[];
}

export default function CsvImport() {
  const [file, setFile] = useState<File | null>(null);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const importMutation = useMutation({
    mutationFn: async (csvData: string) => {
      const response = await apiRequest("POST", "/api/buyers/import", { csvData });
      return response.json();
    },
    onSuccess: (result: ImportResult) => {
      setImportResult(result);
      queryClient.invalidateQueries({ queryKey: ["/api/buyers"] });
      
      if (result.errors.length === 0) {
        toast({
          title: "Import Successful",
          description: `Successfully imported ${result.imported} leads`,
        });
      } else {
        toast({
          title: "Import Completed with Errors",
          description: `Imported ${result.imported} out of ${result.total} leads`,
          variant: "destructive",
        });
      }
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
        title: "Import Failed",
        description: error.message || "Failed to import CSV",
        variant: "destructive",
      });
    },
  });

  const handleFileSelect = (selectedFile: File) => {
    if (selectedFile.type !== 'text/csv' && !selectedFile.name.endsWith('.csv')) {
      toast({
        title: "Invalid File Type",
        description: "Please select a CSV file",
        variant: "destructive",
      });
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) { // 5MB limit
      toast({
        title: "File Too Large",
        description: "File size must be less than 5MB",
        variant: "destructive",
      });
      return;
    }

    setFile(selectedFile);
    setImportResult(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      handleFileSelect(selectedFile);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      handleFileSelect(droppedFile);
    }
  };

  const handleImport = async () => {
    if (!file) return;

    try {
      const csvData = await parseCsv(file);
      importMutation.mutate(csvData);
    } catch (error) {
      toast({
        title: "File Parse Error",
        description: error instanceof Error ? error.message : "Failed to parse CSV file",
        variant: "destructive",
      });
    }
  };

  const handleDownloadTemplate = () => {
    const csvContent = generateCsvTemplate();
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'buyer_leads_template.csv';
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  return (
    <div className="space-y-4" data-testid="csv-import">
      {/* File Upload Area */}
      <div>
        <Label htmlFor="csvFile" className="text-sm font-medium text-foreground mb-2 block">
          Select CSV File <span className="text-destructive">*</span>
        </Label>
        <div
          className={`flex items-center justify-center w-full border-2 border-dashed rounded-lg cursor-pointer transition-colors ${
            isDragOver
              ? 'border-primary bg-primary/5'
              : file
              ? 'border-green-300 bg-green-50'
              : 'border-border bg-muted hover:bg-accent'
          }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => document.getElementById('csvFileInput')?.click()}
          data-testid="file-upload-area"
        >
          <div className="flex flex-col items-center justify-center py-8 px-4">
            {file ? (
              <>
                <FileText className="w-8 h-8 text-green-600 mb-2" />
                <p className="text-sm font-medium text-foreground">{file.name}</p>
                <p className="text-xs text-muted-foreground">
                  {(file.size / 1024).toFixed(1)} KB
                </p>
              </>
            ) : (
              <>
                <Upload className="w-8 h-8 text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground">
                  <span className="font-semibold">Click to upload</span> or drag and drop
                </p>
                <p className="text-xs text-muted-foreground">CSV files only (MAX 200 rows)</p>
              </>
            )}
          </div>
        </div>
        <input
          id="csvFileInput"
          type="file"
          accept=".csv"
          onChange={handleFileChange}
          className="hidden"
          data-testid="file-input"
        />
      </div>

      {/* Required Format */}
      <Card className="bg-muted">
        <CardContent className="p-4">
          <h4 className="text-sm font-medium text-foreground mb-2">Required CSV Format:</h4>
          <ScrollArea className="h-20">
            <pre className="text-xs text-muted-foreground whitespace-nowrap">
              fullName,email,phone,city,propertyType,bhk,purpose,budgetMin,budgetMax,timeline,source,notes,tags,status
            </pre>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Action Buttons */}
      <div className="flex items-center space-x-4">
        <Button
          onClick={handleImport}
          disabled={!file || importMutation.isPending}
          data-testid="button-import"
        >
          <Upload className="w-4 h-4 mr-2" />
          {importMutation.isPending ? "Importing..." : "Import CSV"}
        </Button>
        <Button 
          variant="outline" 
          onClick={handleDownloadTemplate}
          data-testid="button-download-template"
        >
          <Download className="w-4 h-4 mr-2" />
          Download Template
        </Button>
      </div>

      {/* Import Results */}
      {importResult && (
        <div className="space-y-4" data-testid="import-results">
          {/* Success Summary */}
          <Alert className="border-green-200 bg-green-50">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription>
              <div className="font-medium text-green-800">Import Completed</div>
              <div className="text-green-700 mt-1">
                Successfully imported {importResult.imported} out of {importResult.total} leads.
              </div>
            </AlertDescription>
          </Alert>

          {/* Error Details */}
          {importResult.errors.length > 0 && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <div className="font-medium">Import Errors ({importResult.errors.length} rows)</div>
                <div className="mt-2">
                  <ScrollArea className="h-40">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-xs">Row</TableHead>
                          <TableHead className="text-xs">Error</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {importResult.errors.map((error, index) => (
                          <TableRow key={index} data-testid={`error-row-${index}`}>
                            <TableCell className="text-xs">{error.row}</TableCell>
                            <TableCell className="text-xs">{error.message}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </ScrollArea>
                </div>
              </AlertDescription>
            </Alert>
          )}

          {/* Imported Leads Summary */}
          {importResult.buyers.length > 0 && (
            <Card>
              <CardContent className="p-4">
                <h4 className="text-sm font-medium text-foreground mb-2">
                  Imported Leads ({importResult.buyers.length})
                </h4>
                <div className="flex flex-wrap gap-1">
                  {importResult.buyers.slice(0, 10).map((buyer, index) => (
                    <Badge key={buyer.id} variant="secondary" data-testid={`imported-buyer-${index}`}>
                      {buyer.fullName}
                    </Badge>
                  ))}
                  {importResult.buyers.length > 10 && (
                    <Badge variant="outline">
                      +{importResult.buyers.length - 10} more
                    </Badge>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
