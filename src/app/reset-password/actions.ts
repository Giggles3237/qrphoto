"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { SITE_URL } from "@/lib/site";
import { createClient } from "@/lib/supabase/server";

type ResetState = { message: string; success?: boolean; requestNewLink?: boolean } | null;

export async function requestReset(_state: ResetState, formData: FormData): Promise<ResetState> {
  const email = z.email().safeParse(String(formData.get("email") ?? "").trim());
  if (!email.success) return { message: "Enter a valid email address." };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email.data, {
    redirectTo: `${SITE_URL}/reset-password`,
  });

  if (error && (error.status === 0 || (error.status ?? 0) >= 500)) {
    return { message: "Password reset is temporarily unavailable. Please try again shortly." };
  }

  return {
    success: true,
    message: "If an account exists for that email, you’ll receive a reset link. Check your spam folder if it doesn’t arrive.",
  };
}

export async function updatePassword(_state: ResetState, formData: FormData): Promise<ResetState> {
  const password = String(formData.get("password") ?? "");
  const token = z.string().regex(/^[a-zA-Z0-9_-]{20,256}$/).safeParse(formData.get("token"));
  if (password.length < 8) return { message: "Use at least 8 characters." };
  if (password !== formData.get("confirmation")) return { message: "The passwords don’t match." };

  const invalidLink = { message: "This reset link is invalid or has expired.", requestNewLink: true };
  if (!token.success) return invalidLink;

  const supabase = await createClient();
  const { error: verifyError } = await supabase.auth.verifyOtp({
    token_hash: token.data,
    type: "recovery",
  });

  if (verifyError) {
    if (verifyError.status === 0 || (verifyError.status ?? 0) >= 500) {
      return { message: "Password reset is temporarily unavailable. Please try again shortly." };
    }
    return invalidLink;
  }

  const { error } = await supabase.auth.updateUser({ password });
  await supabase.auth.signOut({ scope: "local" });
  if (error) {
    return {
      message: error.code === "same_password"
        ? "Choose a password different from your current password."
        : "Your password could not be updated. Request a new link and try again.",
      requestNewLink: true,
    };
  }

  redirect("/login?password=updated");
}
