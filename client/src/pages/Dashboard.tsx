import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Link, useLocation } from "wouter";

export const Dashboard = (): JSX.Element => {
  const [, setLocation] = useLocation();

  const handleLogout = () => {
    setLocation("/");
  };

  React.useEffect(() => {
    // Перенаправляем на страницу создания заказа
    setLocation("/create-order");
  }, [setLocation]);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-gray-600 [font-family:'Inter',sans-serif]">Загрузка...</p>
      </div>
    </div>
  );
};