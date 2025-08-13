import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useState, useEffect } from "react";
import type { FoodItem, Category } from "@shared/schema";

interface FoodGridProps {
  searchQuery: string;
  selectedCategory: string | null;
}

type FoodItemWithCategory = FoodItem & { category: Category };

export default function FoodGrid({ searchQuery, selectedCategory }: FoodGridProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState(searchQuery);

  // Debounce search query to avoid too many API calls
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const { data: foodItems = [], isLoading } = useQuery<FoodItemWithCategory[]>({
    queryKey: ["/api/food-items", { search: debouncedSearchQuery, category: selectedCategory }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (debouncedSearchQuery) params.set('search', debouncedSearchQuery);
      if (selectedCategory) params.set('category', selectedCategory);
      
      const url = `/api/food-items${params.toString() ? '?' + params.toString() : ''}`;
      const response = await fetch(url);
      if (!response.ok) throw new Error('Failed to fetch food items');
      return response.json();
    },
  });

  const addToCartMutation = useMutation({
    mutationFn: async (foodItemId: string) => {
      const res = await apiRequest("POST", "/api/cart", {
        foodItemId,
        quantity: 1,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
      toast({
        title: "Added to cart!",
        description: "Item has been added to your cart.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to add to cart",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleAddToCart = (foodItem: FoodItemWithCategory) => {
    if (!user) {
      toast({
        title: "Please sign in",
        description: "You need to sign in to add items to cart.",
        variant: "destructive",
      });
      return;
    }
    addToCartMutation.mutate(foodItem.id);
  };

  if (isLoading) {
    return (
      <section className="py-16">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold text-center text-secondary mb-12">Popular Dishes</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {[...Array(8)].map((_, i) => (
              <Card key={i} className="overflow-hidden">
                <Skeleton className="w-full h-48" />
                <CardContent className="p-6">
                  <Skeleton className="h-6 w-3/4 mb-2" />
                  <Skeleton className="h-4 w-full mb-4" />
                  <div className="flex justify-between items-center">
                    <Skeleton className="h-6 w-16" />
                    <Skeleton className="h-10 w-20" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (foodItems.length === 0) {
    return (
      <section className="py-16">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold text-center text-secondary mb-12">
            {searchQuery || selectedCategory ? "Search Results" : "Popular Dishes"}
          </h2>
          <div className="text-center py-12">
            <p className="text-gray-600 text-lg">No food items found.</p>
            {(searchQuery || selectedCategory) && (
              <p className="text-gray-500 mt-2">Try adjusting your search or filter criteria.</p>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-16">
      <div className="container mx-auto px-4">
        <h2 className="text-3xl font-bold text-center text-secondary mb-12">
          {searchQuery || selectedCategory ? "Search Results" : "Popular Dishes"}
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
          {foodItems.map((foodItem) => (
            <Card
              key={foodItem.id}
              className="overflow-hidden hover:shadow-xl transition-shadow cursor-pointer group"
              data-testid={`card-food-${foodItem.id}`}
            >
              <img
                src={foodItem.imageUrl}
                alt={foodItem.name}
                className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1546833999-b9f581a1996d?ixlib=rb-4.0.3&auto=format&fit=crop&w=400&h=300";
                }}
              />
              <CardContent className="p-6">
                <h3 className="text-xl font-semibold text-secondary mb-2" data-testid={`text-name-${foodItem.id}`}>
                  {foodItem.name}
                </h3>
                <p className="text-gray-600 mb-4" data-testid={`text-description-${foodItem.id}`}>
                  {foodItem.description}
                </p>
                <div className="flex justify-between items-center">
                  <span className="text-2xl font-bold text-primary" data-testid={`text-price-${foodItem.id}`}>
                    ${foodItem.price}
                  </span>
                  <Button
                    onClick={() => handleAddToCart(foodItem)}
                    disabled={addToCartMutation.isPending || !foodItem.isAvailable}
                    data-testid={`button-add-${foodItem.id}`}
                  >
                    <Plus className="mr-1 h-4 w-4" />
                    Add
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
