import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Category, FoodItem, InsertFoodItem } from "@shared/schema";

type FoodItemWithCategory = FoodItem & { category: Category };

export default function FoodManagement() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingFood, setEditingFood] = useState<FoodItemWithCategory | null>(null);
  const [formData, setFormData] = useState<InsertFoodItem>({
    name: "",
    description: "",
    price: "",
    imageUrl: "",
    categoryId: "",
    isAvailable: 1,
  });
  const { toast } = useToast();

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
  });

  const { data: foodItems = [], isLoading } = useQuery<FoodItemWithCategory[]>({
    queryKey: ["/api/food-items"],
  });

  const createFoodMutation = useMutation({
    mutationFn: async (data: InsertFoodItem) => {
      const res = await apiRequest("POST", "/api/food-items", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/food-items"] });
      setIsDialogOpen(false);
      resetForm();
      toast({
        title: "Food item created",
        description: "The food item has been created successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to create food item",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateFoodMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: InsertFoodItem }) => {
      const res = await apiRequest("PUT", `/api/food-items/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/food-items"] });
      setIsDialogOpen(false);
      resetForm();
      toast({
        title: "Food item updated",
        description: "The food item has been updated successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to update food item",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteFoodMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/food-items/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/food-items"] });
      toast({
        title: "Food item deleted",
        description: "The food item has been deleted successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to delete food item",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      price: "",
      imageUrl: "",
      categoryId: "",
      isAvailable: 1,
    });
    setEditingFood(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingFood) {
      updateFoodMutation.mutate({ id: editingFood.id, data: formData });
    } else {
      createFoodMutation.mutate(formData);
    }
  };

  const handleEdit = (food: FoodItemWithCategory) => {
    setEditingFood(food);
    setFormData({
      name: food.name,
      description: food.description,
      price: food.price,
      imageUrl: food.imageUrl,
      categoryId: food.categoryId,
      isAvailable: food.isAvailable,
    });
    setIsDialogOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this food item?")) {
      deleteFoodMutation.mutate(id);
    }
  };

  const handleDialogOpenChange = (open: boolean) => {
    setIsDialogOpen(open);
    if (!open) {
      resetForm();
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <CardTitle>Food Items Management</CardTitle>
          <Dialog open={isDialogOpen} onOpenChange={handleDialogOpenChange}>
            <DialogTrigger asChild>
              <Button data-testid="button-add-food">
                <Plus className="mr-2 h-4 w-4" />
                Add Food Item
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>
                  {editingFood ? "Edit Food Item" : "Add New Food Item"}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="name">Name</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Enter food name"
                      required
                      data-testid="input-food-name"
                    />
                  </div>
                  <div>
                    <Label htmlFor="price">Price</Label>
                    <Input
                      id="price"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                      placeholder="0.00"
                      required
                      data-testid="input-food-price"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Enter food description"
                    required
                    data-testid="input-food-description"
                  />
                </div>
                <div>
                  <Label htmlFor="imageUrl">Image URL</Label>
                  <Input
                    id="imageUrl"
                    type="url"
                    value={formData.imageUrl}
                    onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                    placeholder="https://example.com/image.jpg"
                    required
                    data-testid="input-food-image"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="category">Category</Label>
                    <Select
                      value={formData.categoryId}
                      onValueChange={(value) => setFormData({ ...formData, categoryId: value })}
                      required
                    >
                      <SelectTrigger data-testid="select-food-category">
                        <SelectValue placeholder="Select a category" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.map((category) => (
                          <SelectItem key={category.id} value={category.id}>
                            {category.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="availability">Availability</Label>
                    <Select
                      value={formData.isAvailable?.toString() || "1"}
                      onValueChange={(value) => setFormData({ ...formData, isAvailable: parseInt(value) })}
                    >
                      <SelectTrigger data-testid="select-food-availability">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">Available</SelectItem>
                        <SelectItem value="0">Unavailable</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex justify-end space-x-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleDialogOpenChange(false)}
                    data-testid="button-cancel-food"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={createFoodMutation.isPending || updateFoodMutation.isPending}
                    data-testid="button-save-food"
                  >
                    {editingFood ? "Update" : "Create"}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="text-center py-8">Loading food items...</div>
        ) : foodItems.length === 0 ? (
          <div className="text-center py-8">
            No food items found. Create your first food item!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {foodItems.map((food) => (
              <Card key={food.id} className="overflow-hidden" data-testid={`food-card-${food.id}`}>
                <img
                  src={food.imageUrl}
                  alt={food.name}
                  className="w-full h-48 object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1546833999-b9f581a1996d?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=300";
                  }}
                />
                <CardContent className="p-4">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-semibold text-lg" data-testid={`food-name-${food.id}`}>
                      {food.name}
                    </h3>
                    <Badge variant={food.isAvailable ? "default" : "secondary"}>
                      {food.isAvailable ? "Available" : "Unavailable"}
                    </Badge>
                  </div>
                  <p className="text-gray-600 text-sm mb-2" data-testid={`food-description-${food.id}`}>
                    {food.description}
                  </p>
                  <p className="text-sm text-gray-500 mb-3">
                    Category: {food.category.name}
                  </p>
                  <div className="flex justify-between items-center">
                    <span className="text-xl font-bold text-primary" data-testid={`food-price-${food.id}`}>
                      ${food.price}
                    </span>
                    <div className="flex space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(food)}
                        data-testid={`button-edit-food-${food.id}`}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDelete(food.id)}
                        disabled={deleteFoodMutation.isPending}
                        className="text-red-600 hover:text-red-700"
                        data-testid={`button-delete-food-${food.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
