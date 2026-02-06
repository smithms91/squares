"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

const createPoolSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  description: z.string().max(500).optional(),
  event: z.string().min(1, "Event is required").max(200),
  buy_in_suggestion: z.coerce.number().min(0).default(0),
  payout_rules: z
    .object({
      q1: z.number().optional(),
      q2: z.number().optional(),
      q3: z.number().optional(),
      halftime: z.number().optional(),
      final: z.number().optional(),
    })
    .optional(),
});

const claimSquareSchema = z.object({
  pool_id: z.string().uuid(),
  position_x: z.number().min(0).max(9),
  position_y: z.number().min(0).max(9),
  display_name: z.string().min(1, "Display name is required").max(20),
});

function generateSlug(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let slug = "";
  for (let i = 0; i < 8; i++) {
    slug += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return slug;
}

export async function createPool(formData: FormData) {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { error: "You must be logged in to create a pool" };
  }

  const raw = {
    name: formData.get("name") as string,
    description: (formData.get("description") as string) || undefined,
    event: formData.get("event") as string,
    buy_in_suggestion: formData.get("buy_in_suggestion") as string,
    payout_rules: undefined,
  };

  const parsed = createPoolSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  let slug: string;
  let attempts = 0;
  const maxAttempts = 10;

  do {
    slug = generateSlug();
    const { data: existing } = await supabase
      .from("pools")
      .select("id")
      .eq("slug", slug)
      .single();
    if (!existing) break;
    attempts++;
  } while (attempts < maxAttempts);

  if (attempts >= maxAttempts) {
    return { error: "Could not generate unique slug. Please try again." };
  }

  const { data: newPool, error } = await supabase
    .from("pools")
    .insert({
      slug,
      creator_id: user.id,
      name: parsed.data.name,
      description: parsed.data.description ?? null,
      event: parsed.data.event,
      buy_in_suggestion: parsed.data.buy_in_suggestion,
      payout_rules: parsed.data.payout_rules ?? {
        q1: 20,
        q2: 20,
        q3: 20,
        halftime: 30,
        final: 10,
      },
    })
    .select("id")
    .single();

  if (error || !newPool) {
    return { error: "Failed to create pool. Please try again." };
  }

  revalidatePath("/");
  redirect(`/pool/${slug}`);
}

export async function inviteToPool(poolId: string, email: string, slug: string) {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { error: "You must be logged in" };
  }

  const { data: pool } = await supabase
    .from("pools")
    .select("creator_id")
    .eq("id", poolId)
    .single();

  if (!pool || pool.creator_id !== user.id) {
    return { error: "Only the pool creator can invite users" };
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !normalizedEmail.includes("@")) {
    return { error: "Please enter a valid email" };
  }

  const { error } = await supabase.from("pool_invitations").insert({
    pool_id: poolId,
    email: normalizedEmail,
  });

  if (error) {
    if (error.code === "23505") {
      return { error: "This email is already invited" };
    }
    return { error: "Failed to invite. Please try again." };
  }

  revalidatePath(`/pool/${slug}`);
  return { success: true };
}

export async function updateInitialsForPool(poolId: string, initials: string) {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { error: "You must be logged in" };
  }

  const trimmed = initials.trim().slice(0, 6).toUpperCase();
  if (!trimmed) {
    return { error: "Please enter your initials" };
  }

  const { data: pool } = await supabase
    .from("pools")
    .select("status, creator_id")
    .eq("id", poolId)
    .single();

  if (!pool || pool.status !== "open") {
    return { error: "Initials cannot be changed after the pool is locked" };
  }

  const isCreator = pool.creator_id === user.id;
  let hasAccess = isCreator;
  if (!isCreator && user.email) {
    const { data: inv } = await supabase
      .from("pool_invitations")
      .select("id")
      .eq("pool_id", poolId)
      .ilike("email", user.email)
      .maybeSingle();
    hasAccess = !!inv;
  }
  if (!hasAccess) {
    return { error: "You must be invited to join this pool" };
  }

  // Upsert: add user to pool_members if not there, set initials
  const { error: memberError } = await supabase
    .from("pool_members")
    .upsert(
      { pool_id: poolId, user_id: user.id, initials: trimmed },
      { onConflict: "pool_id,user_id" },
    );

  if (memberError) {
    return {
      error: memberError.message || "Failed to update initials. Please try again.",
    };
  }

  // Update all this user's claims in this pool to use the new initials
  await supabase
    .from("pool_claims")
    .update({ display_name: trimmed })
    .eq("pool_id", poolId)
    .eq("user_id", user.id);

  return { success: true, initials: trimmed };
}

export async function claimSquare(
  poolId: string,
  positionX: number,
  positionY: number,
  displayName: string
) {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { error: "You must be logged in to claim a square" };
  }

  const { data: pool } = await supabase
    .from("pools")
    .select("creator_id")
    .eq("id", poolId)
    .single();

  if (!pool) {
    return { error: "Pool not found" };
  }

  const isCreator = pool.creator_id === user.id;
  let isInvited = false;
  if (!isCreator && user.email) {
    const { data } = await supabase
      .from("pool_invitations")
      .select("id")
      .eq("pool_id", poolId)
      .ilike("email", user.email)
      .maybeSingle();
    isInvited = !!data;
  }

  if (!isCreator && !isInvited) {
    return { error: "You must be invited to join this pool" };
  }

  const parsed = claimSquareSchema.safeParse({
    pool_id: poolId,
    position_x: positionX,
    position_y: positionY,
    display_name: displayName,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { error } = await supabase.from("pool_claims").insert({
    pool_id: parsed.data.pool_id,
    user_id: user.id,
    position_x: parsed.data.position_x,
    position_y: parsed.data.position_y,
    display_name: parsed.data.display_name.trim(),
  });

  if (error) {
    if (error.code === "23505") {
      return { error: "This square was already claimed" };
    }
    return { error: "Failed to claim square. Please try again." };
  }

  return { success: true };
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export async function lockAndRandomize(poolId: string, slug: string) {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { error: "You must be logged in" };
  }

  const { data: pool } = await supabase
    .from("pools")
    .select("id, creator_id, status")
    .eq("id", poolId)
    .single();

  if (!pool || pool.creator_id !== user.id) {
    return { error: "Only the pool creator can lock the pool" };
  }

  if (pool.status !== "open") {
    return { error: "Pool is already locked" };
  }

  const numbersRow = shuffleArray([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const numbersCol = shuffleArray([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);

  const { error } = await supabase
    .from("pools")
    .update({
      status: "locked",
      numbers_row: numbersRow,
      numbers_col: numbersCol,
    })
    .eq("id", poolId);

  if (error) {
    return { error: "Failed to lock pool. Please try again." };
  }

  revalidatePath(`/pool/${slug}`);
  return { success: true };
}

export async function togglePaid(claimId: string, slug: string) {
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return { error: "You must be logged in" };
  }

  const { data: claim } = await supabase
    .from("pool_claims")
    .select("id, pool_id")
    .eq("id", claimId)
    .single();

  if (!claim) {
    return { error: "Claim not found" };
  }

  const { data: pool } = await supabase
    .from("pools")
    .select("creator_id")
    .eq("id", claim.pool_id)
    .single();

  if (!pool || pool.creator_id !== user.id) {
    return { error: "Only the pool creator can mark squares as paid" };
  }

  const { data: current } = await supabase
    .from("pool_claims")
    .select("is_paid")
    .eq("id", claimId)
    .single();

  const { error } = await supabase
    .from("pool_claims")
    .update({ is_paid: !current?.is_paid })
    .eq("id", claimId);

  if (error) {
    return { error: "Failed to update paid status" };
  }

  revalidatePath(`/pool/${slug}`);
  return { success: true };
}
