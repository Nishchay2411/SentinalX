import { Navigate, Outlet } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

/**
 * Stands in for middleware.ts. Next.js could block a request server-side
 * before any HTML was sent; a client-side SPA can't do that, so instead
 * we render a brief loading state while we ask the server "is my cookie
 * still valid?" and redirect to /auth/login if not.
 */
export function ProtectedRoute() {
  const { status } = useAuth();

  if (status === "loading") {
    return (
      <div className="flex h-dvh items-center justify-center bg-gray-950">
        <Loader2 className="h-6 w-6 animate-spin text-gray-600" />
      </div>
    );
  }

  if (status === "unauthenticated") {
    return <Navigate to="/auth/login" replace />;
  }

  return <Outlet />;
}
