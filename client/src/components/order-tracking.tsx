import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, CheckCircle, Truck, Home } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import type { Order, User, OrderItem, FoodItem } from "@shared/schema";

type OrderWithDetails = Order & {
  user: User;
  orderItems: (OrderItem & { foodItem: FoodItem })[];
};

export default function OrderTracking() {
  const { user } = useAuth();

  const { data: orders = [] } = useQuery<OrderWithDetails[]>({
    queryKey: ["/api/orders"],
    enabled: !!user,
  });

  const activeOrders = orders.filter(order => order.status !== "delivered");

  if (!user || activeOrders.length === 0) {
    return null;
  }

  const getStatusIcon = (status: string, isActive: boolean) => {
    const className = `h-5 w-5 ${isActive ? "text-white" : "text-gray-400"}`;
    
    switch (status) {
      case "pending":
        return <Clock className={className} />;
      case "preparing":
        return <CheckCircle className={className} />;
      case "delivered":
        return <Home className={className} />;
      default:
        return <Clock className={className} />;
    }
  };

  const getStatusColor = (status: string, isActive: boolean) => {
    if (!isActive) return "bg-gray-300";
    
    switch (status) {
      case "pending":
        return "bg-yellow-500";
      case "preparing":
        return "bg-primary";
      case "delivered":
        return "bg-accent";
      default:
        return "bg-gray-300";
    }
  };

  return (
    <section className="py-16 bg-gray-50" id="order-tracking">
      <div className="container mx-auto px-4">
        <h2 className="text-3xl font-bold text-center text-secondary mb-12">Track Your Orders</h2>
        
        <div className="max-w-4xl mx-auto space-y-6">
          {activeOrders.map((order) => (
            <Card key={order.id} className="shadow-lg" data-testid={`order-${order.id}`}>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle className="text-xl" data-testid={`order-title-${order.id}`}>
                      Order #{order.id.slice(-8)}
                    </CardTitle>
                    <p className="text-gray-600 mt-1" data-testid={`order-date-${order.id}`}>
                      {new Date(order.createdAt).toLocaleDateString()} at {new Date(order.createdAt).toLocaleTimeString()}
                    </p>
                  </div>
                  <Badge variant="secondary" data-testid={`order-status-${order.id}`}>
                    {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="mb-6">
                  <h4 className="font-semibold mb-2">Order Items:</h4>
                  <div className="space-y-2">
                    {order.orderItems.map((item) => (
                      <div key={item.id} className="flex justify-between text-sm">
                        <span>{item.quantity}x {item.foodItem.name}</span>
                        <span>${(parseFloat(item.price) * item.quantity).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-between font-semibold mt-2 pt-2 border-t">
                    <span>Total:</span>
                    <span>${order.total}</span>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="font-semibold">Order Status:</h4>
                  <div className="flex items-center justify-between">
                    {/* Order Confirmed */}
                    <div className="flex flex-col items-center">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${getStatusColor("pending", true)}`}>
                        {getStatusIcon("pending", true)}
                      </div>
                      <span className="text-sm mt-2 font-medium">Confirmed</span>
                    </div>
                    
                    <div className="flex-1 h-0.5 bg-gray-300 mx-4"></div>
                    
                    {/* Preparing */}
                    <div className="flex flex-col items-center">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${getStatusColor("preparing", order.status === "preparing" || order.status === "delivered")}`}>
                        {getStatusIcon("preparing", order.status === "preparing" || order.status === "delivered")}
                      </div>
                      <span className="text-sm mt-2 font-medium">Preparing</span>
                    </div>
                    
                    <div className="flex-1 h-0.5 bg-gray-300 mx-4"></div>
                    
                    {/* Out for Delivery */}
                    <div className="flex flex-col items-center">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${getStatusColor("preparing", false)}`}>
                        <Truck className="h-5 w-5 text-gray-400" />
                      </div>
                      <span className="text-sm mt-2 font-medium">Out for Delivery</span>
                    </div>
                    
                    <div className="flex-1 h-0.5 bg-gray-300 mx-4"></div>
                    
                    {/* Delivered */}
                    <div className="flex flex-col items-center">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${getStatusColor("delivered", order.status === "delivered")}`}>
                        {getStatusIcon("delivered", order.status === "delivered")}
                      </div>
                      <span className="text-sm mt-2 font-medium">Delivered</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
