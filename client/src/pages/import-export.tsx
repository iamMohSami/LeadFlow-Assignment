import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FolderInput, FolderOutput } from "lucide-react";
import CsvImport from "@/components/import/csv-import";
import CsvExport from "@/components/export/csv-export";

export default function ImportExport() {
  return (
    <div className="p-8 overflow-y-auto h-full" data-testid="page-import-export">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground">Import & Export</h1>
          <p className="text-muted-foreground">Bulk import leads from CSV or export your data</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Import Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <FolderInput className="w-5 h-5 mr-2 text-primary" />
                Import Leads
              </CardTitle>
              <CardDescription>
                Upload a CSV file to bulk import leads. Maximum 200 rows allowed.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <CsvImport />
            </CardContent>
          </Card>

          {/* Export Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <FolderOutput className="w-5 h-5 mr-2 text-primary" />
                Export Leads
              </CardTitle>
              <CardDescription>
                Export your leads data to CSV format with custom filtering options.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <CsvExport />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
