"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Loader2 } from "lucide-react";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "We couldn't sign you in. Try again.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("We couldn't sign you in. Try again.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <AuthScreen
      title="Welcome back"
      description="Sign in to pick up where you left off."
      alternate={<>New here? <Link href="/register">Create an account</Link></>}
    >
      <form onSubmit={handleSubmit} className="auth-form" aria-busy={isLoading}>
        <div>
          <Label htmlFor="username">Username</Label>
          <Input id="username" name="username" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" required />
        </div>
        <div>
          <Label htmlFor="password">Password</Label>
          <Input id="password" name="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        </div>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <Button type="submit" disabled={isLoading} className="app-primary">
          {isLoading ? "Signing in…" : "Sign in"}
          {isLoading ? <Loader2 className="motion-safe:animate-spin" aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}
        </Button>
      </form>
    </AuthScreen>
  );
}
