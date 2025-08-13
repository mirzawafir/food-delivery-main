import { useState } from "react";
import Navigation from "@/components/navigation";
import HeroSection from "@/components/hero-section";
import CategoryFilter from "@/components/category-filter";
import FoodGrid from "@/components/food-grid";
import ShoppingCart from "@/components/shopping-cart";
import OrderTracking from "@/components/order-tracking";

export default function HomePage() {
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-neutral">
      <Navigation 
        onCartToggle={() => setIsCartOpen(!isCartOpen)}
        isCartOpen={isCartOpen}
      />
      
      <HeroSection 
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
      />
      
      <section id="menu-section">
        <CategoryFilter 
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
        />
        
        <FoodGrid 
          searchQuery={searchQuery}
          selectedCategory={selectedCategory}
        />
      </section>
      
      <section id="order-section">
        <OrderTracking />
      </section>
      
      <ShoppingCart 
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
      />

      {/* Footer */}
      <footer className="bg-secondary text-white py-12">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <div className="text-2xl font-bold text-primary mb-4">
                <i className="fas fa-utensils mr-2"></i>FoodDash
              </div>
              <p className="text-gray-300">Delicious food delivered fresh to your door in minutes.</p>
            </div>
            
            <div>
              <h4 className="font-semibold mb-4">Quick Links</h4>
              <ul className="space-y-2 text-gray-300">
                <li><a href="#" className="hover:text-white transition-colors">About Us</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Contact</a></li>
                <li><a href="#" className="hover:text-white transition-colors">FAQ</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Privacy Policy</a></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold mb-4">Categories</h4>
              <ul className="space-y-2 text-gray-300">
                <li><a href="#" className="hover:text-white transition-colors">Pizza</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Burgers</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Sushi</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Desserts</a></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold mb-4">Contact Info</h4>
              <ul className="space-y-2 text-gray-300">
                <li><i className="fas fa-phone mr-2"></i>(555) 123-4567</li>
                <li><i className="fas fa-envelope mr-2"></i>support@fooddash.com</li>
                <li><i className="fas fa-map-marker-alt mr-2"></i>123 Food Street, City</li>
              </ul>
            </div>
          </div>
          
          <div className="border-t border-gray-600 mt-8 pt-8 text-center text-gray-300">
            <p>&copy; 2024 FoodDash. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
