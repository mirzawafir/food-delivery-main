import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { X, Plus, Minus, Trash2, CreditCard } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import Checkout from "@/components/checkout";
import type { CartItem, FoodItem, Category } from "@shared/schema";

interface ShoppingCartProps {
  isOpen: boolean;
  onClose: () => void;
}

type CartItemWithFood = CartItem & {
  foodItem: FoodItem & { category: Category };
};

export default function ShoppingCart({ isOpen, onClose }: ShoppingCartProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [showCheckout, setShowCheckout] = useState(false);

  const { data: cartItems = [], isLoading } = useQuery<CartItemWithFood[]>({
    queryKey: ["/api/cart"],
    enabled: !!user,
  });

  const updateQuantityMutation = useMutation({
    mutationFn: async ({ foodItemId, quantity }: { foodItemId: string; quantity: number }) => {
      const res = await apiRequest("PUT", `/api/cart/${foodItemId}`, { quantity });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to update quantity",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const removeItemMutation = useMutation({
    mutationFn: async (foodItemId: string) => {
      await apiRequest("DELETE", `/api/cart/${foodItemId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
      toast({
        title: "Item removed",
        description: "Item has been removed from your cart.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to remove item",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateQuantity = (foodItemId: string, newQuantity: number) => {
    if (newQuantity < 1) return;
    updateQuantityMutation.mutate({ foodItemId, quantity: newQuantity });
  };

  const removeItem = (foodItemId: string) => {
    removeItemMutation.mutate(foodItemId);
  };

  const total = cartItems.reduce((sum, item) => {
    return sum + (parseFloat(item.foodItem.price) * item.quantity);
  }, 0);

  const handleCheckout = () => {
    if (cartItems.length === 0) {
      toast({
        title: "Cart is empty",
        description: "Add some items to your cart before checking out.",
        variant: "destructive",
      });
      return;
    }
    setShowCheckout(true);
  };

  const handlePaymentSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/cart"] });
    queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
    setShowCheckout(false);
    onClose();
    toast({
      title: "Order placed successfully!",
      description: "Your order has been confirmed and is being prepared.",
    });
  };

  const handlePaymentCancel = () => {
    setShowCheckout(false);
  };

  return (
    <>
    <div
      className={`fixed right-0 top-0 h-full w-96 bg-white shadow-2xl transform transition-transform duration-300 z-50 ${
        isOpen ? "translate-x-0" : "translate-x-full"
      }`}
      data-testid="cart-sidebar"
    >
      <div className="p-6 border-b">
        <div className="flex justify-between items-center">
          <h3 className="text-xl font-semibold text-secondary">Your Cart</h3>
          <Button variant="ghost" size="sm" onClick={onClose} data-testid="button-close-cart">
            <X className="h-5 w-5" />
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 h-[calc(100vh-200px)]">
        {isLoading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="flex items-center space-x-4 p-4 border rounded-lg animate-pulse">
                <div className="w-16 h-16 bg-gray-200 rounded-lg"></div>
                <div className="flex-1">
                  <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                </div>
              </div>
            ))}
          </div>
        ) : cartItems.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-600 text-lg">Your cart is empty</p>
            <p className="text-gray-500 mt-2">Add some delicious items to get started!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {cartItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center space-x-4 p-4 border rounded-lg"
                data-testid={`cart-item-${item.foodItem.id}`}
              >
                <img
                  src={item.foodItem.imageUrl}
                  alt={item.foodItem.name}
                  className="w-16 h-16 object-cover rounded-lg"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1546833999-b9f581a1996d?ixlib=rb-4.0.3&auto=format&fit=crop&w=80&h=80";
                  }}
                />
                <div className="flex-1">
                  <h4 className="font-semibold text-secondary" data-testid={`cart-item-name-${item.foodItem.id}`}>
                    {item.foodItem.name}
                  </h4>
                  <p className="text-primary font-bold" data-testid={`cart-item-price-${item.foodItem.id}`}>
                    ${item.foodItem.price}
                  </p>
                  <div className="flex items-center space-x-2 mt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => updateQuantity(item.foodItemId, item.quantity - 1)}
                      disabled={updateQuantityMutation.isPending}
                      data-testid={`button-decrease-${item.foodItem.id}`}
                    >
                      <Minus className="h-3 w-3" />
                    </Button>
                    <span className="text-sm font-medium px-2" data-testid={`cart-item-quantity-${item.foodItem.id}`}>
                      {item.quantity}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => updateQuantity(item.foodItemId, item.quantity + 1)}
                      disabled={updateQuantityMutation.isPending}
                      data-testid={`button-increase-${item.foodItem.id}`}
                    >
                      <Plus className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => removeItem(item.foodItemId)}
                  disabled={removeItemMutation.isPending}
                  className="text-red-500 hover:text-red-700"
                  data-testid={`button-remove-${item.foodItem.id}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      {cartItems.length > 0 && (
        <div className="p-6 border-t bg-gray-50">
          <div className="flex justify-between items-center mb-4">
            <span className="text-lg font-semibold text-secondary">Total:</span>
            <span className="text-2xl font-bold text-primary" data-testid="cart-total">
              ${total.toFixed(2)}
            </span>
          </div>
          <Button
            onClick={handleCheckout}
            className="w-full"
            data-testid="button-checkout"
          >
            <CreditCard className="mr-2 h-4 w-4" />
            Proceed to Checkout
          </Button>
        </div>
      )}
    </div>
    
    {/* Checkout Modal */}
    {showCheckout && (
      <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg max-w-4xl max-h-[90vh] overflow-auto w-full">
          <div className="p-6 border-b">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">Checkout</h2>
              <Button variant="ghost" onClick={handlePaymentCancel}>
                <X className="h-6 w-6" />
              </Button>
            </div>
          </div>
          <Checkout
            cartItems={cartItems}
            onSuccess={handlePaymentSuccess}
            onCancel={handlePaymentCancel}
          />
        </div>
      </div>
    )}
  </>
  );
}
