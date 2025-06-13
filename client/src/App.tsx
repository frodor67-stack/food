import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { AuthProvider, useAuth } from "@/context/AuthContext";

import { Screen } from "@/pages/Screen";
import { Dashboard } from "@/pages/Dashboard";
import { CreateOrder } from "@/pages/CreateOrder";
import { MyOrders } from "@/pages/MyOrders";
import { PickupOrder } from "@/pages/PickupOrder";

function AppContent() {
  const { isAuthenticated } = useAuth();
  
  return (
    <Switch>
      {!isAuthenticated ? (
        <Route path="/" component={Screen} />
      ) : (
        <>
          <Route path="/" component={CreateOrder} />
          <Route path="/create-order" component={CreateOrder} />
          <Route path="/my-orders" component={MyOrders} />
          <Route path="/pickup" component={PickupOrder} />
          <Route path="/dashboard" component={Dashboard} />
        </>
      )}
      {/* Fallback to 404 */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <AppContent />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
