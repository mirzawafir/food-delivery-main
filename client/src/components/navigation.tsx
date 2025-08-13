import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ShoppingCart, Menu, X, User, LogOut, Settings } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface NavigationProps {
  onCartToggle?: () => void;
  isCartOpen?: boolean;
}

export default function Navigation({ onCartToggle, isCartOpen }: NavigationProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { user, logoutMutation } = useAuth();
  const [location] = useLocation();

  const { data: cartItems = [] } = useQuery({
    queryKey: ["/api/cart"],
    enabled: !!user,
  });

  const cartItemCount = Array.isArray(cartItems) ? cartItems.reduce((total: number, item: any) => total + item.quantity, 0) : 0;

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  return (
    <nav className="bg-white shadow-lg sticky top-0 z-50">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          <Link href="/" className="text-2xl font-bold text-primary flex items-center" data-testid="link-home">
            <i className="fas fa-utensils mr-2"></i>FoodDash
          </Link>
          
          <div className="hidden md:flex items-center space-x-8">
            <Link href="/" className={`transition-colors ${location === '/' ? 'text-primary' : 'text-secondary hover:text-primary'}`} data-testid="link-nav-home">
              Home
            </Link>
            {user && (
              <>
                <a href="#menu-section" className="text-secondary hover:text-primary transition-colors" data-testid="link-menu">
                  Menu
                </a>
                <a href="#order-section" className="text-secondary hover:text-primary transition-colors" data-testid="link-orders">
                  Orders
                </a>
              </>
            )}
          </div>

          <div className="flex items-center space-x-4">
            {user && (
              <button
                onClick={onCartToggle}
                className="relative p-2 text-secondary hover:text-primary transition-colors"
                data-testid="button-cart"
              >
                <ShoppingCart className="h-6 w-6" />
                {cartItemCount > 0 && (
                  <Badge className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center text-xs" data-testid="badge-cart-count">
                    {cartItemCount}
                  </Badge>
                )}
              </button>
            )}
            
            {user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="flex items-center space-x-2" data-testid="button-user-menu">
                    <User className="h-4 w-4" />
                    <span className="hidden sm:inline">{user.fullName}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuItem className="font-medium">
                    {user.fullName}
                    {user.role === "admin" && (
                      <Badge variant="secondary" className="ml-2">Admin</Badge>
                    )}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  {user.role === "admin" && (
                    <DropdownMenuItem asChild>
                      <Link href="/admin" className="flex items-center" data-testid="link-admin">
                        <Settings className="mr-2 h-4 w-4" />
                        Admin Dashboard
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem onClick={handleLogout} className="text-red-600" data-testid="button-logout">
                    <LogOut className="mr-2 h-4 w-4" />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Link href="/auth">
                <Button data-testid="button-signin">Sign In</Button>
              </Link>
            )}

            {/* Mobile menu button */}
            <div className="md:hidden">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                data-testid="button-mobile-menu"
              >
                {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </Button>
            </div>
          </div>
        </div>

        {/* Mobile menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden py-4 border-t">
            <div className="flex flex-col space-y-2">
              <Link href="/" className="block px-4 py-2 text-secondary hover:text-primary transition-colors" data-testid="link-mobile-home">
                Home
              </Link>
              {user && (
                <>
                  <a href="#menu-section" className="block px-4 py-2 text-secondary hover:text-primary transition-colors" data-testid="link-mobile-menu">
                    Menu
                  </a>
                  <a href="#order-section" className="block px-4 py-2 text-secondary hover:text-primary transition-colors" data-testid="link-mobile-orders">
                    Orders
                  </a>
                  {user.role === "admin" && (
                    <Link href="/admin" className="block px-4 py-2 text-secondary hover:text-primary transition-colors" data-testid="link-mobile-admin">
                      Admin Dashboard
                    </Link>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
