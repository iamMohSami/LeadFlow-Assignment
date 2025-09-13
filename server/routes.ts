import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { 
  insertBuyerSchema, 
  updateBuyerSchema, 
  buyerFiltersSchema,
  csvImportSchema,
  type CsvImportRow 
} from "@shared/schema";
import { z } from "zod";
import { fromZodError } from "zod-validation-error";
import { parse } from "csv-parse/sync";

// Rate limiting store (simple in-memory for demo)
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minute
const RATE_LIMIT_MAX = 10; // 10 requests per minute

function rateLimit(req: any, res: any, next: any) {
  const key = `${req.ip}_${req.user?.claims?.sub || 'anonymous'}`;
  const now = Date.now();
  
  const entry = rateLimitStore.get(key);
  if (!entry || now > entry.resetTime) {
    rateLimitStore.set(key, { count: 1, resetTime: now + RATE_LIMIT_WINDOW });
    return next();
  }
  
  if (entry.count >= RATE_LIMIT_MAX) {
    return res.status(429).json({ message: "Too many requests. Please try again later." });
  }
  
  entry.count++;
  next();
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Buyer routes
  
  // GET /api/buyers - List buyers with filters and pagination
  app.get('/api/buyers', isAuthenticated, async (req: any, res) => {
    try {
      const validatedFilters = buyerFiltersSchema.parse(req.query);
      const result = await storage.getBuyers(validatedFilters);
      res.json(result);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Invalid filters", 
          errors: fromZodError(error).toString() 
        });
      }
      console.error("Error fetching buyers:", error);
      res.status(500).json({ message: "Failed to fetch buyers" });
    }
  });

  // GET /api/buyers/:id - Get single buyer
  app.get('/api/buyers/:id', isAuthenticated, async (req: any, res) => {
    try {
      const buyer = await storage.getBuyer(req.params.id);
      if (!buyer) {
        return res.status(404).json({ message: "Buyer not found" });
      }
      res.json(buyer);
    } catch (error) {
      console.error("Error fetching buyer:", error);
      res.status(500).json({ message: "Failed to fetch buyer" });
    }
  });

  // POST /api/buyers - Create new buyer
  app.post('/api/buyers', isAuthenticated, rateLimit, async (req: any, res) => {
    try {
      const validatedData = insertBuyerSchema.parse(req.body);
      const userId = req.user.claims.sub;
      
      const buyer = await storage.createBuyer({
        ...validatedData,
        ownerId: userId,
      });
      
      res.status(201).json(buyer);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation failed", 
          errors: fromZodError(error).toString() 
        });
      }
      console.error("Error creating buyer:", error);
      res.status(500).json({ message: "Failed to create buyer" });
    }
  });

  // PUT /api/buyers/:id - Update buyer
  app.put('/api/buyers/:id', isAuthenticated, rateLimit, async (req: any, res) => {
    try {
      const validatedData = updateBuyerSchema.parse(req.body);
      const userId = req.user.claims.sub;
      
      const buyer = await storage.updateBuyer(req.params.id, validatedData, userId);
      res.json(buyer);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          message: "Validation failed", 
          errors: fromZodError(error).toString() 
        });
      }
      if (error instanceof Error) {
        if (error.message.includes('Unauthorized')) {
          return res.status(403).json({ message: error.message });
        }
        if (error.message.includes('modified by another user')) {
          return res.status(409).json({ message: error.message });
        }
        if (error.message.includes('not found')) {
          return res.status(404).json({ message: error.message });
        }
      }
      console.error("Error updating buyer:", error);
      res.status(500).json({ message: "Failed to update buyer" });
    }
  });

  // DELETE /api/buyers/:id - Delete buyer
  app.delete('/api/buyers/:id', isAuthenticated, rateLimit, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      await storage.deleteBuyer(req.params.id, userId);
      res.status(204).send();
    } catch (error) {
      if (error instanceof Error) {
        if (error.message.includes('Unauthorized')) {
          return res.status(403).json({ message: error.message });
        }
        if (error.message.includes('not found')) {
          return res.status(404).json({ message: error.message });
        }
      }
      console.error("Error deleting buyer:", error);
      res.status(500).json({ message: "Failed to delete buyer" });
    }
  });

  // GET /api/buyers/:id/history - Get buyer change history
  app.get('/api/buyers/:id/history', isAuthenticated, async (req: any, res) => {
    try {
      const history = await storage.getBuyerHistory(req.params.id);
      res.json(history);
    } catch (error) {
      console.error("Error fetching buyer history:", error);
      res.status(500).json({ message: "Failed to fetch buyer history" });
    }
  });

  // POST /api/buyers/import - CSV import
  app.post('/api/buyers/import', isAuthenticated, rateLimit, async (req: any, res) => {
    try {
      const { csvData } = req.body;
      
      if (!csvData || typeof csvData !== 'string') {
        return res.status(400).json({ message: "CSV data is required" });
      }
      
      // Parse CSV
      let rows: any[];
      try {
        rows = parse(csvData, {
          columns: true,
          skip_empty_lines: true,
          trim: true,
        });
      } catch (error) {
        return res.status(400).json({ message: "Invalid CSV format" });
      }
      
      if (rows.length > 200) {
        return res.status(400).json({ message: "Maximum 200 rows allowed" });
      }
      
      // Validate and process rows
      const validRows: any[] = [];
      const errors: { row: number; message: string }[] = [];
      const userId = req.user.claims.sub;
      
      for (let i = 0; i < rows.length; i++) {
        try {
          const row = rows[i];
          
          // Process tags from comma-separated string to array
          if (row.tags && typeof row.tags === 'string') {
            row.tags = row.tags.split(',').map((tag: string) => tag.trim()).filter(Boolean);
          }
          
          // Convert empty strings to undefined for optional fields
          Object.keys(row).forEach(key => {
            if (row[key] === '') {
              row[key] = undefined;
            }
          });
          
          const validatedRow = csvImportSchema.parse(row);
          validRows.push({
            ...validatedRow,
            ownerId: userId,
          });
        } catch (error) {
          if (error instanceof z.ZodError) {
            errors.push({
              row: i + 1,
              message: fromZodError(error).toString(),
            });
          } else {
            errors.push({
              row: i + 1,
              message: "Invalid data format",
            });
          }
        }
      }
      
      // Import valid rows in transaction
      let importedBuyers: any[] = [];
      if (validRows.length > 0) {
        try {
          importedBuyers = await storage.createBuyersBulk(validRows);
        } catch (error) {
          console.error("Error during bulk import:", error);
          return res.status(500).json({ message: "Failed to import buyers" });
        }
      }
      
      res.json({
        imported: importedBuyers.length,
        total: rows.length,
        errors,
        buyers: importedBuyers,
      });
    } catch (error) {
      console.error("Error importing CSV:", error);
      res.status(500).json({ message: "Failed to import CSV" });
    }
  });

  // GET /api/buyers/export - CSV export
  app.get('/api/buyers/export', isAuthenticated, async (req: any, res) => {
    try {
      const validatedFilters = buyerFiltersSchema.parse({
        ...req.query,
        page: 1,
        pageSize: 10000, // Export all matching records
      });
      
      const result = await storage.getBuyers(validatedFilters);
      
      // Convert to CSV format
      const csvHeaders = [
        'fullName', 'email', 'phone', 'city', 'propertyType', 'bhk', 'purpose',
        'budgetMin', 'budgetMax', 'timeline', 'source', 'notes', 'tags', 'status',
        'createdAt', 'updatedAt'
      ];
      
      const csvRows = result.buyers.map(buyer => {
        return csvHeaders.map(header => {
          let value = buyer[header as keyof typeof buyer];
          
          // Handle arrays (tags)
          if (Array.isArray(value)) {
            value = value.join(', ');
          }
          
          // Handle dates
          if (value instanceof Date) {
            value = value.toISOString();
          }
          
          // Escape quotes and wrap in quotes if contains comma
          if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
            value = `"${value.replace(/"/g, '""')}"`;
          }
          
          return value || '';
        });
      });
      
      const csvContent = [csvHeaders.join(','), ...csvRows.map(row => row.join(','))].join('\n');
      
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="buyers_export_${new Date().toISOString().split('T')[0]}.csv"`);
      res.send(csvContent);
    } catch (error) {
      console.error("Error exporting CSV:", error);
      res.status(500).json({ message: "Failed to export CSV" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
