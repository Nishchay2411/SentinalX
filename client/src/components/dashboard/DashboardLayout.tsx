import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { DashboardProviders } from "@/components/dashboard/DashboardProviders";

/**
 * Was DashboardShell, wrapping `{children}` in the Next.js App Router
 * version. Here it's a layout route — nested routes (the map page, the
 * history page) render through <Outlet /> instead of a children prop.
 */
export function DashboardLayout() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  return (
    <div className="flex h-dvh flex-col bg-gray-950 lg:flex-row">
      <DashboardProviders />

      {/* Mobile top bar — hidden at lg+, where the sidebar is always visible. */}
      <header className="flex shrink-0 items-center justify-between border-b border-gray-800 bg-gray-900 px-3 py-2.5 lg:hidden">
        <Logo />
        <Button variant="ghost" size="icon" onClick={() => setMobileNavOpen(true)}>
          <Menu className="h-5 w-5" />
        </Button>
      </header>

      {/* Desktop sidebar — fixed 220px column, always visible at lg+. */}
      <aside className="hidden w-[220px] shrink-0 border-r border-gray-800 bg-gray-900 lg:block">
        <Sidebar />
      </aside>

      {/* Mobile sidebar drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 w-[260px] border-r border-gray-800 bg-gray-900 shadow-xl">
            <div className="flex items-center justify-end px-3 pt-3">
              <Button variant="ghost" size="icon" onClick={() => setMobileNavOpen(false)}>
                <X className="h-5 w-5" />
              </Button>
            </div>
            <Sidebar />
          </div>
        </div>
      )}

      <main className="min-h-0 flex-1 overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
