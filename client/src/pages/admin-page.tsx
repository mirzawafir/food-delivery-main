import { useState } from "react";
import Navigation from "@/components/navigation";
import CategoryManagement from "@/components/admin/category-management";
import FoodManagement from "@/components/admin/food-management";
import OrderManagement from "@/components/admin/order-management";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function AdminPage() {
  return (
    <div className="min-h-screen bg-neutral">
      <Navigation />
      
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-secondary mb-4">Admin Dashboard</h1>
          <p className="text-gray-600">Manage your food delivery application</p>
        </div>

        <Tabs defaultValue="categories" className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-8">
            <TabsTrigger value="categories" data-testid="tab-categories">Categories</TabsTrigger>
            <TabsTrigger value="foods" data-testid="tab-foods">Food Items</TabsTrigger>
            <TabsTrigger value="orders" data-testid="tab-orders">Orders</TabsTrigger>
          </TabsList>

          <TabsContent value="categories">
            <CategoryManagement />
          </TabsContent>

          <TabsContent value="foods">
            <FoodManagement />
          </TabsContent>

          <TabsContent value="orders">
            <OrderManagement />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
