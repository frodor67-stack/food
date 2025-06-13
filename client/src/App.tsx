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
import { AdminOrders } from "@/pages/AdminOrders";

function AppContent() {
  const { isAuthenticated, user } = useAuth();
  
  return (
    <Switch>
      {!isAuthenticated ? (
        <Route path="/" component={Screen} />
      ) : user?.role === 'admin' ? (
        <>
          <Route path="/" component={AdminOrders} />
          <Route path="/admin/orders" component={AdminOrders} />
          <Route path="/admin/users" component={AdminOrders} />
          <Route path="/admin/organizations" component={AdminOrders} />
          <Route path="/admin/reports" component={AdminOrders} />
          <Route path="/admin/pickup" component={AdminOrders} />
        </>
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
