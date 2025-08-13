import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface HeroSectionProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

export default function HeroSection({ searchQuery, onSearchChange }: HeroSectionProps) {
  return (
    <section className="bg-gradient-to-r from-primary to-orange-600 text-white py-20">
      <div className="container mx-auto px-4 text-center">
        <h1 className="text-5xl font-bold mb-6">Delicious Food Delivered</h1>
        <p className="text-xl mb-8 opacity-90">
          Order from your favorite restaurants and get it delivered fresh to your door
        </p>
        
        {/* Search Bar */}
        <div className="max-w-2xl mx-auto bg-white rounded-full p-2 flex items-center shadow-lg">
          <div className="flex-1 flex items-center px-4">
            <Search className="text-gray-400 mr-3 h-5 w-5" />
            <Input
              type="text"
              placeholder="Search for food, restaurants..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full border-0 outline-none focus:ring-0 text-secondary"
              data-testid="input-search"
            />
          </div>
          <Button className="rounded-full px-8 py-3 hover:bg-opacity-90" data-testid="button-search">
            Search
          </Button>
        </div>
      </div>
    </section>
  );
}
