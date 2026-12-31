"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Camera } from "lucide-react";

function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedPath = searchParams.get("redirect");
  const destination = requestedPath && /^\/admin(?:\/[a-zA-Z0-9_-]+)*$/.test(requestedPath)
    ? requestedPath
    : "/admin/dashboard";
  const isNewEvent = destination === "/admin/events/new";
  const [creatingAccount, setCreatingAccount] = useState(isNewEvent);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);

    const supabase = createClient();
    if (creatingAccount) {
      const callback = new URL("/api/auth/callback", window.location.origin);
      callback.searchParams.set("next", destination);
      const { data, error } = await supabase.auth.signUp({
        email, password, options: { emailRedirectTo: callback.toString() },
      });
      setLoading(false);
      if (error) return setError(error.message);
      if (!data.session) return setNotice("Check your email to confirm your account, then open the link on this device.");
      router.push(destination);
      router.refresh();
      return;
    }
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    router.push(destination);
    router.refresh();
  }

  async function handleGoogleLogin() {
    const supabase = createClient();
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${origin}/api/auth/callback?next=${encodeURIComponent(destination)}`,
      },
    });

    if (error) {
      setError(error.message);
    }
  }

  return (
    <div className="space-y-4">
      {searchParams.get("password") === "updated" && (
        <p role="status" className="rounded-md bg-muted p-3 text-sm">
          Password updated. Sign in with your new password.
        </p>
      )}
      {notice && <p role="status" className="text-sm">{notice}</p>}
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </div>
        )}
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            placeholder="admin@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="password">Password</Label>
            {!creatingAccount && (
              <Link href="/reset-password" className="text-sm text-primary underline">
                Forgot password?
              </Link>
            )}
          </div>
          <Input
            id="password"
            type="password"
            autoComplete={creatingAccount ? "new-password" : "current-password"}
            minLength={creatingAccount ? 8 : undefined}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? "Please wait…" : creatingAccount ? "Create host account" : "Sign in"}
        </Button>
      </form>

      {isNewEvent && (
        <button type="button" className="text-sm text-primary underline" disabled={loading} onClick={() => {
          setCreatingAccount(!creatingAccount);
          setError(null);
          setNotice(null);
        }}>
          {creatingAccount ? "Already have an account? Sign in" : "New to QRPhoto? Create a host account"}
        </button>
      )}
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-background px-2 text-muted-foreground">
            Or continue with
          </span>
        </div>
      </div>

      <Button
        type="button"
        variant="outline"
        className="w-full"
        onClick={handleGoogleLogin}
      >
        <svg className="mr-2 h-4 w-4" aria-hidden="true" focusable="false" data-prefix="fab" data-icon="google" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 488 512">
          <path fill="currentColor" d="M488 261.8C488 403.3 391.1 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 123 24.5 166.3 64.9l-67.5 64.9C258.5 52.6 94.3 116.6 94.3 256c0 86.5 69.1 156.6 153.7 156.6 98.2 0 135-70.4 140.8-106.9H248v-85.3h236.1c2.3 12.7 3.9 24.9 3.9 41.4z"></path>
        </svg>
        Google
      </Button>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 px-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-2">
            <div className="rounded-full bg-primary/10 p-3">
              <Camera className="h-6 w-6 text-primary" />
            </div>
          </div>
          <CardTitle className="text-2xl">QRPhoto Admin</CardTitle>
          <CardDescription>Sign in to manage your events</CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<div className="h-48" />}>
            <LoginForm />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}
