"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export type SettingsState = { error?: string; success?: string } | null;

function clean(value: FormDataEntryValue | null): string {
  return typeof value === "string" ? value.trim() : "";
}

export async function updateProfileAction(
  _previous: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  const fullName = clean(formData.get("fullName"));
  if (fullName.length < 2 || fullName.length > 120) {
    return { error: "Enter your full name (2 to 120 characters)." };
  }
  if (!isSupabaseConfigured()) {
    return { error: "Supabase is not configured." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({
    data: { full_name: fullName },
  });
  if (error) {
    console.error("[settings:profile]", error.message);
    return { error: "Your profile could not be updated. Please try again." };
  }
  revalidatePath("/", "layout");
  return { success: "Profile updated." };
}

export async function updatePasswordAction(
  _previous: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  const currentPassword = clean(formData.get("currentPassword"));
  const password = clean(formData.get("password"));
  const confirmPassword = clean(formData.get("confirmPassword"));

  if (!currentPassword) return { error: "Enter your current password." };
  if (password.length < 8) {
    return { error: "The new password must have at least 8 characters." };
  }
  if (password !== confirmPassword) {
    return { error: "The two new passwords do not match." };
  }
  if (password === currentPassword) {
    return { error: "Choose a new password that is different from the current one." };
  }
  if (!isSupabaseConfigured()) {
    return { error: "Supabase is not configured." };
  }

  const supabase = await createClient();
  const { data, error: userError } = await supabase.auth.getUser();
  if (userError || !data.user?.email) {
    return { error: "Your session has expired. Please sign in again." };
  }

  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: data.user.email,
    password: currentPassword,
  });
  if (signInError) {
    return { error: "Your current password is incorrect." };
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    console.error("[settings:password]", error.message);
    return { error: "Your password could not be updated. Please try again." };
  }

  revalidatePath("/", "layout");
  return { success: "Password updated. Use the new password next time you sign in." };
}
