import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ShoppingCart, User, LogOut, Plus, Minus } from "lucide-react";
import { useLocation } from "wouter";

interface MenuItem {
  id: number;
  name: string;
  description: string;
  price: number;
  category: string;
  available: boolean;
}

const menuItems: MenuItem[] = [
  {
    id: 1,
    name: "Борщ с мясом",
    description: "Традиционный украинский борщ с говядиной и сметаной",
    price: 180,
    category: "Первые блюда",
    available: true
  },
  {
    id: 2,
    name: "Куриная грудка гриль",
    description: "Сочная куриная грудка с овощным гарниром",
    price: 220,
    category: "Вторые блюда",
    available: true
  },
  {
    id: 3,
    name: "Салат Цезарь",
    description: "Классический салат с курицей, сыром пармезан и соусом",
    price: 160,
    category: "Салаты",
    available: true
  },
  {
    id: 4,
    name: "Рыба запеченная",
    description: "Филе судака с картофельным пюре",
    price: 250,
    category: "Вторые блюда",
    available: false
  },
  {
    id: 5,
    name: "Компот из сухофруктов",
    description: "Домашний компот из сухофруктов",
    price: 40,
    category: "Напитки",
    available: true
  }
];

export const Dashboard = (): JSX.Element => {
  const [cart, setCart] = React.useState<{[key: number]: number}>({});
  const [user] = React.useState({ username: "РосПром-1234" });
  const [, setLocation] = useLocation();

  const handleLogout = () => {
    setLocation("/");
  };

  const addToCart = (itemId: number) => {
    setCart(prev => ({
      ...prev,
      [itemId]: (prev[itemId] || 0) + 1
    }));
  };

  const removeFromCart = (itemId: number) => {
    setCart(prev => {
      const newCart = { ...prev };
      if (newCart[itemId] > 1) {
        newCart[itemId]--;
      } else {
        delete newCart[itemId];
      }
      return newCart;
    });
  };

  const getTotalPrice = () => {
    return Object.entries(cart).reduce((total, [itemId, quantity]) => {
      const item = menuItems.find(item => item.id === parseInt(itemId));
      return total + (item ? item.price * quantity : 0);
    }, 0);
  };

  const getTotalItems = () => {
    return Object.values(cart).reduce((total, quantity) => total + quantity, 0);
  };

  const categories = Array.from(new Set(menuItems.map(item => item.category)));

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <div className="flex items-center justify-center w-10 h-10 bg-blue-600 rounded-full">
                <img
                  className="w-5 h-6"
                  alt="Logo"
                  src="/figmaAssets/frame.svg"
                />
              </div>
              <h1 className="text-xl font-bold text-gray-900">Система заказа питания</h1>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <User className="w-5 h-5 text-gray-600" />
                <span className="text-sm text-gray-700">{user.username}</span>
              </div>
              
              <div className="relative">
                <Button variant="outline" className="relative">
                  <ShoppingCart className="w-5 h-5" />
                  {getTotalItems() > 0 && (
                    <Badge className="absolute -top-2 -right-2 h-5 w-5 flex items-center justify-center p-0 text-xs">
                      {getTotalItems()}
                    </Badge>
                  )}
                </Button>
              </div>
              
              <Button variant="ghost" size="sm" onClick={handleLogout}>
                <LogOut className="w-4 h-4 mr-2" />
                Выйти
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Menu */}
          <div className="lg:col-span-3">
            <div className="space-y-8">
              {categories.map(category => (
                <div key={category}>
                  <h2 className="text-2xl font-bold text-gray-900 mb-4">{category}</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {menuItems
                      .filter(item => item.category === category)
                      .map(item => (
                        <Card key={item.id} className={`${!item.available ? 'opacity-50' : ''}`}>
                          <CardHeader className="pb-3">
                            <div className="flex justify-between items-start">
                              <CardTitle className="text-lg">{item.name}</CardTitle>
                              <Badge variant={item.available ? "default" : "secondary"}>
                                {item.available ? "В наличии" : "Нет в наличии"}
                              </Badge>
                            </div>
                            <p className="text-sm text-gray-600">{item.description}</p>
                          </CardHeader>
                          <CardContent>
                            <div className="flex justify-between items-center">
                              <span className="text-xl font-bold text-blue-600">{item.price} ₽</span>
                              
                              {item.available && (
                                <div className="flex items-center space-x-2">
                                  {cart[item.id] ? (
                                    <div className="flex items-center space-x-2">
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => removeFromCart(item.id)}
                                      >
                                        <Minus className="w-4 h-4" />
                                      </Button>
                                      <span className="w-8 text-center font-medium">
                                        {cart[item.id]}
                                      </span>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => addToCart(item.id)}
                                      >
                                        <Plus className="w-4 h-4" />
                                      </Button>
                                    </div>
                                  ) : (
                                    <Button
                                      size="sm"
                                      onClick={() => addToCart(item.id)}
                                    >
                                      <Plus className="w-4 h-4 mr-2" />
                                      Добавить
                                    </Button>
                                  )}
                                </div>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Cart */}
          <div className="lg:col-span-1">
            <Card className="sticky top-8">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <ShoppingCart className="w-5 h-5 mr-2" />
                  Корзина
                </CardTitle>
              </CardHeader>
              <CardContent>
                {Object.keys(cart).length === 0 ? (
                  <p className="text-gray-500 text-center py-4">Корзина пуста</p>
                ) : (
                  <div className="space-y-4">
                    {Object.entries(cart).map(([itemId, quantity]) => {
                      const item = menuItems.find(item => item.id === parseInt(itemId));
                      if (!item) return null;
                      
                      return (
                        <div key={itemId} className="flex justify-between items-center">
                          <div className="flex-1">
                            <h4 className="font-medium text-sm">{item.name}</h4>
                            <p className="text-xs text-gray-500">
                              {quantity} × {item.price} ₽
                            </p>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => removeFromCart(item.id)}
                              className="h-6 w-6 p-0"
                            >
                              <Minus className="w-3 h-3" />
                            </Button>
                            <span className="w-6 text-center text-sm">{quantity}</span>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => addToCart(item.id)}
                              className="h-6 w-6 p-0"
                            >
                              <Plus className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                    
                    <Separator />
                    
                    <div className="flex justify-between items-center font-bold">
                      <span>Итого:</span>
                      <span>{getTotalPrice()} ₽</span>
                    </div>
                    
                    <Button className="w-full" size="lg">
                      Оформить заказ
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};