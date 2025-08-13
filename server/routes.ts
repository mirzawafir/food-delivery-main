import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import Stripe from "stripe";
import { insertCategorySchema, insertFoodItemSchema, insertOrderSchema, insertCartItemSchema, insertOrderItemSchema } from "@shared/schema";

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('Missing required Stripe secret: STRIPE_SECRET_KEY');
}
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

function requireAuth(req: any, res: any, next: any) {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ message: "Authentication required" });
  }
  next();
}

function requireAdmin(req: any, res: any, next: any) {
  if (!req.isAuthenticated() || req.user.role !== "admin") {
    return res.status(403).json({ message: "Admin access required" });
  }
  next();
}

export async function registerRoutes(app: Express): Promise<Server> {
  setupAuth(app);

  // Categories
  app.get("/api/categories", async (req, res, next) => {
    try {
      const categories = await storage.getCategories();
      res.json(categories);
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/categories", requireAdmin, async (req, res, next) => {
    try {
      const result = insertCategorySchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: "Invalid category data" });
      }

      const category = await storage.createCategory(result.data);
      res.status(201).json(category);
    } catch (error) {
      next(error);
    }
  });

  app.put("/api/categories/:id", requireAdmin, async (req, res, next) => {
    try {
      const result = insertCategorySchema.partial().safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: "Invalid category data" });
      }

      const category = await storage.updateCategory(req.params.id, result.data);
      if (!category) {
        return res.status(404).json({ message: "Category not found" });
      }
      res.json(category);
    } catch (error) {
      next(error);
    }
  });

  app.delete("/api/categories/:id", requireAdmin, async (req, res, next) => {
    try {
      const success = await storage.deleteCategory(req.params.id);
      if (!success) {
        return res.status(404).json({ message: "Category not found" });
      }
      res.sendStatus(204);
    } catch (error) {
      next(error);
    }
  });

  // Food items
  app.get("/api/food-items", async (req, res, next) => {
    try {
      const { category, search } = req.query;
      let foodItems;

      if (search) {
        foodItems = await storage.searchFoodItems(search as string);
      } else if (category) {
        foodItems = await storage.getFoodItemsByCategory(category as string);
      } else {
        foodItems = await storage.getFoodItems();
      }

      res.json(foodItems);
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/food-items", requireAdmin, async (req, res, next) => {
    try {
      const result = insertFoodItemSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: "Invalid food item data" });
      }

      const foodItem = await storage.createFoodItem(result.data);
      res.status(201).json(foodItem);
    } catch (error) {
      next(error);
    }
  });

  app.put("/api/food-items/:id", requireAdmin, async (req, res, next) => {
    try {
      const result = insertFoodItemSchema.partial().safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: "Invalid food item data" });
      }

      const foodItem = await storage.updateFoodItem(req.params.id, result.data);
      if (!foodItem) {
        return res.status(404).json({ message: "Food item not found" });
      }
      res.json(foodItem);
    } catch (error) {
      next(error);
    }
  });

  app.delete("/api/food-items/:id", requireAdmin, async (req, res, next) => {
    try {
      const success = await storage.deleteFoodItem(req.params.id);
      if (!success) {
        return res.status(404).json({ message: "Food item not found" });
      }
      res.sendStatus(204);
    } catch (error) {
      next(error);
    }
  });

  // Cart
  app.get("/api/cart", requireAuth, async (req, res, next) => {
    try {
      const cartItems = await storage.getCartItems(req.user!.id);
      res.json(cartItems);
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/cart", requireAuth, async (req, res, next) => {
    try {
      const result = insertCartItemSchema.safeParse({
        ...req.body,
        userId: req.user!.id,
      });
      if (!result.success) {
        return res.status(400).json({ message: "Invalid cart item data" });
      }

      const cartItem = await storage.addToCart(result.data);
      res.status(201).json(cartItem);
    } catch (error) {
      next(error);
    }
  });

  app.put("/api/cart/:foodItemId", requireAuth, async (req, res, next) => {
    try {
      const { quantity } = req.body;
      if (typeof quantity !== "number" || quantity < 1) {
        return res.status(400).json({ message: "Invalid quantity" });
      }

      const cartItem = await storage.updateCartItemQuantity(
        req.user!.id,
        req.params.foodItemId,
        quantity
      );
      if (!cartItem) {
        return res.status(404).json({ message: "Cart item not found" });
      }
      res.json(cartItem);
    } catch (error) {
      next(error);
    }
  });

  app.delete("/api/cart/:foodItemId", requireAuth, async (req, res, next) => {
    try {
      const success = await storage.removeFromCart(req.user!.id, req.params.foodItemId);
      if (!success) {
        return res.status(404).json({ message: "Cart item not found" });
      }
      res.sendStatus(204);
    } catch (error) {
      next(error);
    }
  });

  app.delete("/api/cart", requireAuth, async (req, res, next) => {
    try {
      await storage.clearCart(req.user!.id);
      res.sendStatus(204);
    } catch (error) {
      next(error);
    }
  });

  // Stripe payment routes
  app.post("/api/create-payment-intent", requireAuth, async (req, res, next) => {
    try {
      const cartItems = await storage.getCartItems(req.user!.id);
      
      if (!cartItems || cartItems.length === 0) {
        return res.status(400).json({ message: "Cart is empty" });
      }

      // Calculate total from cart items
      let total = 0;
      for (const cartItem of cartItems) {
        total += parseFloat(cartItem.foodItem.price) * cartItem.quantity;
      }

      // Create payment intent with calculated amount
      const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(total * 100), // Convert to cents
        currency: "usd",
        metadata: {
          userId: req.user!.id,
          cartItems: JSON.stringify(cartItems.map(item => ({
            foodItemId: item.foodItemId,
            quantity: item.quantity,
            price: item.foodItem.price
          })))
        }
      });

      res.json({ clientSecret: paymentIntent.client_secret });
    } catch (error: any) {
      res.status(500).json({ message: "Error creating payment intent: " + error.message });
    }
  });

  app.post("/api/confirm-payment", requireAuth, async (req, res, next) => {
    try {
      const { paymentIntentId } = req.body;
      
      if (!paymentIntentId) {
        return res.status(400).json({ message: "Payment intent ID is required" });
      }

      // Retrieve the payment intent from Stripe
      const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
      
      if (paymentIntent.status !== 'succeeded') {
        return res.status(400).json({ message: "Payment not completed" });
      }

      // Parse cart items from metadata
      const cartItems = JSON.parse(paymentIntent.metadata.cartItems || '[]');
      
      if (cartItems.length === 0) {
        return res.status(400).json({ message: "No items found in payment" });
      }

      // Create order after successful payment
      const total = (paymentIntent.amount / 100).toFixed(2); // Convert from cents
      
      const orderData = {
        userId: req.user!.id,
        status: "pending" as const,
        total: total,
        stripePaymentIntentId: paymentIntentId
      };

      const order = await storage.createOrder(orderData, cartItems);
      
      // Clear the user's cart after successful order
      await storage.clearCart(req.user!.id);

      res.status(201).json(order);
    } catch (error: any) {
      console.error('Payment confirmation error:', error);
      res.status(500).json({ message: "Error confirming payment: " + error.message });
    }
  });

  // Orders
  app.get("/api/orders", requireAuth, async (req, res, next) => {
    try {
      const orders = await storage.getOrders(
        req.user!.role === "admin" ? undefined : req.user!.id
      );
      res.json(orders);
    } catch (error) {
      next(error);
    }
  });

  app.get("/api/orders/:id", requireAuth, async (req, res, next) => {
    try {
      const order = await storage.getOrder(req.params.id);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }

      // Users can only view their own orders unless they're admin
      if (req.user!.role !== "admin" && order.userId !== req.user!.id) {
        return res.status(403).json({ message: "Access denied" });
      }

      res.json(order);
    } catch (error) {
      next(error);
    }
  });

  app.post("/api/orders", requireAuth, async (req, res, next) => {
    try {
      const { orderItems: orderItemsData } = req.body;
      
      if (!orderItemsData || !Array.isArray(orderItemsData) || orderItemsData.length === 0) {
        return res.status(400).json({ message: "Order items are required" });
      }

      // Calculate total from order items
      const total = orderItemsData.reduce((sum: number, item: any) => {
        return sum + (parseFloat(item.price) * item.quantity);
      }, 0);

      const orderResult = insertOrderSchema.safeParse({
        userId: req.user!.id,
        total: total.toString(),
        status: "pending",
      });

      if (!orderResult.success) {
        return res.status(400).json({ message: "Invalid order data" });
      }

      const orderItemsResult = orderItemsData.map((item: any) =>
        insertOrderItemSchema.safeParse(item)
      );

      if (orderItemsResult.some((result) => !result.success)) {
        return res.status(400).json({ message: "Invalid order items data" });
      }

      const order = await storage.createOrder(
        orderResult.data,
        orderItemsResult.map((result) => result.data!)
      );

      // Clear user's cart after successful order
      await storage.clearCart(req.user!.id);

      res.status(201).json(order);
    } catch (error) {
      next(error);
    }
  });

  app.put("/api/orders/:id/status", requireAdmin, async (req, res, next) => {
    try {
      const { status } = req.body;
      
      if (!["pending", "preparing", "delivered"].includes(status)) {
        return res.status(400).json({ message: "Invalid status" });
      }

      const order = await storage.updateOrderStatus(req.params.id, status);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }
      res.json(order);
    } catch (error) {
      next(error);
    }
  });

  app.delete("/api/orders/:id", requireAdmin, async (req, res, next) => {
    try {
      const success = await storage.deleteOrder(req.params.id);
      if (!success) {
        return res.status(404).json({ message: "Order not found" });
      }
      res.sendStatus(204);
    } catch (error) {
      next(error);
    }
  });

  // Make user admin (temporary endpoint for development)
  app.put("/api/users/:id/make-admin", requireAuth, async (req, res, next) => {
    try {
      const user = await storage.updateUserRole(req.params.id, "admin");
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user);
    } catch (error) {
      next(error);
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
