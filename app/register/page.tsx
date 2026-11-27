"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Loader2 } from "lucide-react";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "We couldn't create your account. Try again.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("We couldn't create your account. Try again.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <AuthScreen
      title="Create your account"
      description="Save drafts, preview them, and share the versions you choose."
      alternate={<>Have an account? <Link href="/login">Sign in</Link></>}
    >
      <form onSubmit={handleSubmit} className="auth-form" aria-busy={isLoading}>
        <div>
          <Label htmlFor="fullName">Full name</Label>
          <Input id="fullName" name="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" required />
        </div>
        <div>
          <Label htmlFor="username">Username</Label>
          <Input id="username" name="username" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" aria-describedby="username-hint" minLength={3} required />
          <p id="username-hint">At least 3 characters. Your username must be unique.</p>
        </div>
        <div>
          <Label htmlFor="password">Password</Label>
          <Input id="password" name="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" aria-describedby="password-hint" minLength={15} required />
          <p id="password-hint">Use at least 15 characters (up to 72 UTF-8 bytes).</p>
        </div>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <Button type="submit" disabled={isLoading} className="app-primary">
          {isLoading ? "Creating account…" : "Create account"}
          {isLoading ? <Loader2 className="motion-safe:animate-spin" aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}
        </Button>
      </form>
    </AuthScreen>
  );
}
