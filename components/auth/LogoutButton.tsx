"use client";

import { LogOut } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function LogoutButton() {
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) throw new Error("Logout failed");
      window.location.assign("/dashboard");
    } catch {
      toast.error("Couldn't log out. Try again.");
      setLoggingOut(false);
    }
  }

  return (
    <Button
      onClick={handleLogout}
      aria-label="Log out"
      title="Log out"
      disabled={loggingOut}
      variant="ghost"
      className="h-10 rounded-lg px-2.5 text-[var(--c-muted)] hover:bg-[var(--c-surface-2)] hover:text-[var(--c-ink)]"
    >
      <LogOut aria-hidden="true" className="h-4 w-4" />
      <span className="hidden md:inline">{loggingOut ? "Logging out…" : "Log out"}</span>
    </Button>
  );
}
