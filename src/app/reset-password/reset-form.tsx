"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requestReset, updatePassword } from "./actions";

export function ResetForm({ token }: { token?: string }) {
  const [state, action, pending] = useActionState(token ? updatePassword : requestReset, null);

  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/30 px-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="text-2xl">{token ? "Choose a new password" : "Reset your password"}</CardTitle>
          <CardDescription>
            {token ? "Use at least 8 characters." : "Enter the email address you use to sign in to QRPhoto."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {state && <p role={state.success ? "status" : "alert"} className={state.success ? "text-sm" : "text-sm text-destructive"}>{state.message}</p>}
          {state?.requestNewLink ? (
            <Link href="/reset-password" className="block text-sm text-primary underline">Request a new link</Link>
          ) : !state?.success && (
            <form action={action} className="space-y-4">
              {token ? (
                <>
                  <input type="hidden" name="token" value={token} />
                  <div className="space-y-2">
                    <Label htmlFor="new-password">New password</Label>
                    <Input id="new-password" name="password" type="password" autoComplete="new-password" minLength={8} required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirmation">Confirm password</Label>
                    <Input id="confirmation" name="confirmation" type="password" autoComplete="new-password" minLength={8} required />
                  </div>
                </>
              ) : (
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" name="email" type="email" autoComplete="email" required />
                </div>
              )}
              <Button type="submit" className="w-full" disabled={pending}>
                {pending ? "Working…" : token ? "Update password" : "Email me a reset link"}
              </Button>
            </form>
          )}
          <Link href="/login" className="block text-sm text-primary underline">Back to sign in</Link>
        </CardContent>
      </Card>
    </main>
  );
}
