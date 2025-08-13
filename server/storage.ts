import { users, categories, foodItems, orders, orderItems, cartItems, type User, type InsertUser, type Category, type InsertCategory, type FoodItem, type InsertFoodItem, type Order, type InsertOrder, type OrderItem, type InsertOrderItem, type CartItem, type InsertCartItem } from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, sql } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { pool } from "./db";

const PostgresSessionStore = connectPg(session);

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUserRole(id: string, role: "customer" | "admin"): Promise<User | undefined>;

  // Category methods
  getCategories(): Promise<Category[]>;
  createCategory(category: InsertCategory): Promise<Category>;
  updateCategory(id: string, category: Partial<InsertCategory>): Promise<Category | undefined>;
  deleteCategory(id: string): Promise<boolean>;

  // Food item methods
  getFoodItems(): Promise<(FoodItem & { category: Category })[]>;
  getFoodItemsByCategory(categoryId: string): Promise<(FoodItem & { category: Category })[]>;
  searchFoodItems(query: string): Promise<(FoodItem & { category: Category })[]>;
  createFoodItem(foodItem: InsertFoodItem): Promise<FoodItem>;
  updateFoodItem(id: string, foodItem: Partial<InsertFoodItem>): Promise<FoodItem | undefined>;
  deleteFoodItem(id: string): Promise<boolean>;

  // Cart methods
  getCartItems(userId: string): Promise<(CartItem & { foodItem: FoodItem & { category: Category } })[]>;
  addToCart(cartItem: InsertCartItem): Promise<CartItem>;
  updateCartItemQuantity(userId: string, foodItemId: string, quantity: number): Promise<CartItem | undefined>;
  removeFromCart(userId: string, foodItemId: string): Promise<boolean>;
  clearCart(userId: string): Promise<boolean>;

  // Order methods
  getOrders(userId?: string): Promise<(Order & { user: User; orderItems: (OrderItem & { foodItem: FoodItem })[] })[]>;
  getOrder(id: string): Promise<(Order & { user: User; orderItems: (OrderItem & { foodItem: FoodItem })[] }) | undefined>;
  createOrder(order: InsertOrder, orderItems: InsertOrderItem[]): Promise<Order>;
  updateOrderStatus(id: string, status: "pending" | "preparing" | "delivered"): Promise<Order | undefined>;
  deleteOrder(id: string): Promise<boolean>;

  sessionStore: any;
}

export class DatabaseStorage implements IStorage {
  sessionStore: any;

  constructor() {
    this.sessionStore = new PostgresSessionStore({ 
      pool, 
      createTableIfMissing: true 
    });
  }

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUserRole(id: string, role: "customer" | "admin"): Promise<User | undefined> {
    const [user] = await db.update(users).set({ role }).where(eq(users.id, id)).returning();
    return user || undefined;
  }

  async getCategories(): Promise<Category[]> {
    return await db.select().from(categories).orderBy(categories.name);
  }

  async createCategory(category: InsertCategory): Promise<Category> {
    const [newCategory] = await db.insert(categories).values(category).returning();
    return newCategory;
  }

  async updateCategory(id: string, category: Partial<InsertCategory>): Promise<Category | undefined> {
    const [updated] = await db.update(categories).set(category).where(eq(categories.id, id)).returning();
    return updated || undefined;
  }

  async deleteCategory(id: string): Promise<boolean> {
    const result = await db.delete(categories).where(eq(categories.id, id));
    return result.rowCount! > 0;
  }

  async getFoodItems(): Promise<(FoodItem & { category: Category })[]> {
    return await db.query.foodItems.findMany({
      with: {
        category: true,
      },
      orderBy: [foodItems.createdAt],
    });
  }

  async getFoodItemsByCategory(categoryId: string): Promise<(FoodItem & { category: Category })[]> {
    return await db.query.foodItems.findMany({
      where: eq(foodItems.categoryId, categoryId),
      with: {
        category: true,
      },
      orderBy: [foodItems.createdAt],
    });
  }

  async searchFoodItems(query: string): Promise<(FoodItem & { category: Category })[]> {
    return await db.query.foodItems.findMany({
      where: sql`${foodItems.name} ILIKE ${`%${query}%`} OR ${foodItems.description} ILIKE ${`%${query}%`}`,
      with: {
        category: true,
      },
      orderBy: [foodItems.createdAt],
    });
  }

  async createFoodItem(foodItem: InsertFoodItem): Promise<FoodItem> {
    const [newFoodItem] = await db.insert(foodItems).values(foodItem).returning();
    return newFoodItem;
  }

  async updateFoodItem(id: string, foodItem: Partial<InsertFoodItem>): Promise<FoodItem | undefined> {
    const [updated] = await db.update(foodItems).set(foodItem).where(eq(foodItems.id, id)).returning();
    return updated || undefined;
  }

  async deleteFoodItem(id: string): Promise<boolean> {
    const result = await db.delete(foodItems).where(eq(foodItems.id, id));
    return result.rowCount! > 0;
  }

  async getCartItems(userId: string): Promise<(CartItem & { foodItem: FoodItem & { category: Category } })[]> {
    return await db.query.cartItems.findMany({
      where: eq(cartItems.userId, userId),
      with: {
        foodItem: {
          with: {
            category: true,
          },
        },
      },
      orderBy: [cartItems.createdAt],
    });
  }

  async addToCart(cartItem: InsertCartItem): Promise<CartItem> {
    // Check if item already exists in cart
    const existing = await db.query.cartItems.findFirst({
      where: and(
        eq(cartItems.userId, cartItem.userId),
        eq(cartItems.foodItemId, cartItem.foodItemId)
      ),
    });

    if (existing) {
      // Update quantity if item exists
      const [updated] = await db
        .update(cartItems)
        .set({ quantity: existing.quantity + cartItem.quantity })
        .where(eq(cartItems.id, existing.id))
        .returning();
      return updated;
    } else {
      // Insert new item
      const [newCartItem] = await db.insert(cartItems).values(cartItem).returning();
      return newCartItem;
    }
  }

  async updateCartItemQuantity(userId: string, foodItemId: string, quantity: number): Promise<CartItem | undefined> {
    const [updated] = await db
      .update(cartItems)
      .set({ quantity })
      .where(and(
        eq(cartItems.userId, userId),
        eq(cartItems.foodItemId, foodItemId)
      ))
      .returning();
    return updated || undefined;
  }

  async removeFromCart(userId: string, foodItemId: string): Promise<boolean> {
    const result = await db
      .delete(cartItems)
      .where(and(
        eq(cartItems.userId, userId),
        eq(cartItems.foodItemId, foodItemId)
      ));
    return result.rowCount! > 0;
  }

  async clearCart(userId: string): Promise<boolean> {
    const result = await db.delete(cartItems).where(eq(cartItems.userId, userId));
    return result.rowCount! >= 0;
  }

  async getOrders(userId?: string): Promise<(Order & { user: User; orderItems: (OrderItem & { foodItem: FoodItem })[] })[]> {
    return await db.query.orders.findMany({
      where: userId ? eq(orders.userId, userId) : undefined,
      with: {
        user: true,
        orderItems: {
          with: {
            foodItem: true,
          },
        },
      },
      orderBy: [desc(orders.createdAt)],
    });
  }

  async getOrder(id: string): Promise<(Order & { user: User; orderItems: (OrderItem & { foodItem: FoodItem })[] }) | undefined> {
    const order = await db.query.orders.findFirst({
      where: eq(orders.id, id),
      with: {
        user: true,
        orderItems: {
          with: {
            foodItem: true,
          },
        },
      },
    });
    return order || undefined;
  }

  async createOrder(order: InsertOrder, orderItemsData: InsertOrderItem[]): Promise<Order> {
    return await db.transaction(async (tx) => {
      const [newOrder] = await tx.insert(orders).values(order).returning();
      
      if (orderItemsData.length > 0) {
        await tx.insert(orderItems).values(
          orderItemsData.map(item => ({ ...item, orderId: newOrder.id }))
        );
      }

      return newOrder;
    });
  }

  async updateOrderStatus(id: string, status: "pending" | "preparing" | "delivered"): Promise<Order | undefined> {
    const [updated] = await db
      .update(orders)
      .set({ status, updatedAt: new Date() })
      .where(eq(orders.id, id))
      .returning();
    return updated || undefined;
  }

  async deleteOrder(id: string): Promise<boolean> {
    const result = await db.delete(orders).where(eq(orders.id, id));
    return result.rowCount! > 0;
  }
}

export const storage = new DatabaseStorage();
