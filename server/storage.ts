import {
  users,
  buyers,
  buyerHistory,
  type User,
  type UpsertUser,
  type Buyer,
  type InsertBuyer,
  type UpdateBuyer,
  type BuyerFilters,
  type BuyerHistory,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, or, ilike, desc, asc, count, sql } from "drizzle-orm";

// Interface for storage operations
export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Buyer operations
  getBuyers(filters: BuyerFilters, userId?: string): Promise<{ buyers: Buyer[]; total: number }>;
  getBuyer(id: string): Promise<Buyer | undefined>;
  createBuyer(buyer: InsertBuyer): Promise<Buyer>;
  updateBuyer(id: string, buyer: UpdateBuyer, userId: string): Promise<Buyer>;
  deleteBuyer(id: string, userId: string): Promise<void>;
  
  // Buyer history operations
  getBuyerHistory(buyerId: string, limit?: number): Promise<BuyerHistory[]>;
  createBuyerHistory(buyerId: string, changedBy: string, diff: Record<string, any>): Promise<void>;
  
  // Bulk operations
  createBuyersBulk(buyers: InsertBuyer[]): Promise<Buyer[]>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Buyer operations
  async getBuyers(filters: BuyerFilters, userId?: string): Promise<{ buyers: Buyer[]; total: number }> {
    const { search, city, propertyType, status, timeline, page, pageSize, sortBy, sortOrder } = filters;
    
    // Build where conditions
    const conditions = [];
    
    if (search) {
      conditions.push(
        or(
          ilike(buyers.fullName, `%${search}%`),
          ilike(buyers.phone, `%${search}%`),
          ilike(buyers.email, `%${search}%`)
        )
      );
    }
    
    if (city) {
      conditions.push(eq(buyers.city, city));
    }
    
    if (propertyType) {
      conditions.push(eq(buyers.propertyType, propertyType));
    }
    
    if (status) {
      conditions.push(eq(buyers.status, status));
    }
    
    if (timeline) {
      conditions.push(eq(buyers.timeline, timeline));
    }
    
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
    
    // Get total count
    const [{ count: total }] = await db
      .select({ count: count() })
      .from(buyers)
      .where(whereClause);
    
    // Get paginated results
    const orderBy = sortOrder === 'desc' 
      ? desc(buyers[sortBy]) 
      : asc(buyers[sortBy]);
    
    const buyerResults = await db
      .select()
      .from(buyers)
      .where(whereClause)
      .orderBy(orderBy)
      .limit(pageSize)
      .offset((page - 1) * pageSize);
    
    return { buyers: buyerResults, total };
  }

  async getBuyer(id: string): Promise<Buyer | undefined> {
    const [buyer] = await db.select().from(buyers).where(eq(buyers.id, id));
    return buyer;
  }

  async createBuyer(buyerData: InsertBuyer): Promise<Buyer> {
    const [buyer] = await db
      .insert(buyers)
      .values({
        ...buyerData,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();
    
    // Create history record
    await this.createBuyerHistory(buyer.id, buyer.ownerId, {
      action: 'created',
      newValues: buyer,
    });
    
    return buyer;
  }

  async updateBuyer(id: string, buyerData: UpdateBuyer, userId: string): Promise<Buyer> {
    // First get the current buyer for concurrency check and history
    const currentBuyer = await this.getBuyer(id);
    if (!currentBuyer) {
      throw new Error('Buyer not found');
    }
    
    // Check ownership
    if (currentBuyer.ownerId !== userId) {
      throw new Error('Unauthorized to edit this buyer');
    }
    
    // Check concurrency control if updatedAt is provided
    if (buyerData.updatedAt && currentBuyer.updatedAt) {
      const providedTime = new Date(buyerData.updatedAt);
      const currentTime = new Date(currentBuyer.updatedAt);
      
      if (providedTime.getTime() !== currentTime.getTime()) {
        throw new Error('Record has been modified by another user. Please refresh and try again.');
      }
    }
    
    // Update the buyer
    const { updatedAt, ...updateData } = buyerData;
    const [updatedBuyer] = await db
      .update(buyers)
      .set({
        ...updateData,
        updatedAt: new Date(),
      })
      .where(eq(buyers.id, id))
      .returning();
    
    // Create history record with diff
    const diff = this.createDiff(currentBuyer, updatedBuyer);
    if (Object.keys(diff).length > 0) {
      await this.createBuyerHistory(id, userId, {
        action: 'updated',
        changes: diff,
      });
    }
    
    return updatedBuyer;
  }

  async deleteBuyer(id: string, userId: string): Promise<void> {
    const buyer = await this.getBuyer(id);
    if (!buyer) {
      throw new Error('Buyer not found');
    }
    
    if (buyer.ownerId !== userId) {
      throw new Error('Unauthorized to delete this buyer');
    }
    
    await db.delete(buyers).where(eq(buyers.id, id));
    
    await this.createBuyerHistory(id, userId, {
      action: 'deleted',
      deletedValues: buyer,
    });
  }

  // Buyer history operations
  async getBuyerHistory(buyerId: string, limit = 5): Promise<BuyerHistory[]> {
    return await db
      .select()
      .from(buyerHistory)
      .where(eq(buyerHistory.buyerId, buyerId))
      .orderBy(desc(buyerHistory.changedAt))
      .limit(limit);
  }

  async createBuyerHistory(buyerId: string, changedBy: string, diff: Record<string, any>): Promise<void> {
    await db.insert(buyerHistory).values({
      buyerId,
      changedBy,
      diff,
      changedAt: new Date(),
    });
  }

  // Bulk operations
  async createBuyersBulk(buyersData: InsertBuyer[]): Promise<Buyer[]> {
    return await db.transaction(async (tx) => {
      const createdBuyers: Buyer[] = [];
      
      for (const buyerData of buyersData) {
        const [buyer] = await tx
          .insert(buyers)
          .values({
            ...buyerData,
            createdAt: new Date(),
            updatedAt: new Date(),
          })
          .returning();
        
        await tx.insert(buyerHistory).values({
          buyerId: buyer.id,
          changedBy: buyer.ownerId,
          diff: {
            action: 'created_bulk',
            newValues: buyer,
          },
          changedAt: new Date(),
        });
        
        createdBuyers.push(buyer);
      }
      
      return createdBuyers;
    });
  }

  // Helper method to create diff between old and new values
  private createDiff(oldBuyer: Buyer, newBuyer: Buyer): Record<string, { from: any; to: any }> {
    const diff: Record<string, { from: any; to: any }> = {};
    
    const fields = [
      'fullName', 'email', 'phone', 'city', 'propertyType', 'bhk', 
      'purpose', 'budgetMin', 'budgetMax', 'timeline', 'source', 
      'status', 'notes', 'tags'
    ] as const;
    
    for (const field of fields) {
      const oldValue = oldBuyer[field];
      const newValue = newBuyer[field];
      
      // Deep compare for arrays
      if (Array.isArray(oldValue) && Array.isArray(newValue)) {
        if (JSON.stringify(oldValue) !== JSON.stringify(newValue)) {
          diff[field] = { from: oldValue, to: newValue };
        }
      } else if (oldValue !== newValue) {
        diff[field] = { from: oldValue, to: newValue };
      }
    }
    
    return diff;
  }
}

export const storage = new DatabaseStorage();
