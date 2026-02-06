import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";
import { Grid } from "@/components/pool/Grid";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { CopyLinkButton } from "@/components/pool/CopyLinkButton";
import { LockPoolButton } from "@/components/pool/LockPoolButton";
import { InviteForm } from "@/components/pool/InviteForm";
import { UserList, type PoolUser } from "@/components/pool/UserList";
import { PoolAccessDenied } from "@/components/pool/PoolAccessDenied";

interface PoolContentProps {
  slug: string;
}

export async function PoolContent({ slug }: PoolContentProps) {
  const supabase = await createClient();

  const { data: pool, error } = await supabase
    .from("pools")
    .select("*")
    .eq("slug", slug)
    .single();

  if (error || !pool) {
    notFound();
  }

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/auth/login?redirect=${encodeURIComponent(`/pool/${slug}`)}`);
  }

  const isCreator = user.id === pool.creator_id;
  let hasAccess = isCreator;

  if (!isCreator) {
    const { data: invitation } = await supabase
      .from("pool_invitations")
      .select("id")
      .eq("pool_id", pool.id)
      .ilike("email", user.email ?? "")
      .maybeSingle();
    hasAccess = !!invitation;
  }

  if (!hasAccess) {
    return <PoolAccessDenied />;
  }

  // Ensure the current user is a pool member (invited users get added when they view)
  await supabase.from("pool_members").upsert(
    { pool_id: pool.id, user_id: user.id },
    { onConflict: "pool_id,user_id" },
  );

  const { data: claims } = await supabase
    .from("pool_claims")
    .select("*")
    .eq("pool_id", pool.id);

  const { data: members } = await supabase
    .from("pool_members")
    .select("user_id, initials")
    .eq("pool_id", pool.id);

  let poolUsers: PoolUser[] = [];
  if ((members ?? []).length > 0) {
    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, email")
      .in("id", (members ?? []).map((m) => m.user_id));

    const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));
    poolUsers = (members ?? []).map((m) => ({
      user_id: m.user_id,
      email: profileMap.get(m.user_id)?.email ?? null,
      initials: m.initials ?? null,
    }));
  }

  const { data: myMembership } = await supabase
    .from("pool_members")
    .select("initials")
    .eq("pool_id", pool.id)
    .eq("user_id", user.id)
    .single();

  let invitedEmails: string[] = [];
  const { data: invitations } = await supabase
    .from("pool_invitations")
    .select("email")
    .eq("pool_id", pool.id);
  invitedEmails = (invitations ?? []).map((i) => i.email);

  return (
    <div className="flex flex-col lg:flex-row gap-8">
      <div className="flex-1 min-w-0 space-y-8">
        <header className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold">{pool.name}</h1>
            <Badge
              variant={
                pool.status === "open"
                  ? "default"
                  : pool.status === "locked"
                    ? "secondary"
                    : "outline"
              }
            >
              {pool.status}
            </Badge>
          </div>
          <p className="text-muted-foreground">{pool.event}</p>
          {pool.description && (
            <p className="text-sm text-muted-foreground">{pool.description}</p>
          )}
          {pool.buy_in_suggestion > 0 && (
            <p className="text-sm">
              Suggested buy-in: ${Number(pool.buy_in_suggestion).toFixed(2)}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <CopyLinkButton slug={slug} />
            {isCreator && pool.status === "open" && (
              <LockPoolButton
                poolId={pool.id}
                slug={slug}
                claimCount={claims?.length ?? 0}
              />
            )}
          </div>
          {isCreator && (
            <div className="pt-4">
              <p className="text-sm font-medium mb-2">Invite participants</p>
              <InviteForm poolId={pool.id} slug={slug} />
            </div>
          )}
        </header>

        <Card>
          <CardHeader>
            <CardTitle>Squares grid</CardTitle>
            <CardDescription>
              {pool.status === "open"
                ? "Click an empty square to claim it. Set your initials for this pool first—they lock when the pool is locked."
                : "This pool is locked. Numbers have been assigned."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Grid
              pool={pool}
              claims={claims ?? []}
              userId={user.id}
              isCreator={isCreator}
              slug={slug}
              userInitials={myMembership?.initials ?? null}
              poolStatus={pool.status}
            />
          </CardContent>
        </Card>

        <footer>
          <Link
            href="/"
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            ← Back to home
          </Link>
        </footer>
      </div>

      <UserList
        poolId={pool.id}
        initialUsers={poolUsers}
        invitedEmails={invitedEmails}
        showInvited
        className="lg:order-first lg:w-56 shrink-0"
      />
    </div>
  );
}
