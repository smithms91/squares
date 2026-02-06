import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Pool } from "@/types/supabase";

async function MyPoolsContent() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login?redirect=/my-pools");
  }

  // Pools I created
  const { data: createdPools } = await supabase
    .from("pools")
    .select("*")
    .eq("creator_id", user.id)
    .order("created_at", { ascending: false });

  // Pools I have claimed in
  const { data: myClaims } = await supabase
    .from("pool_claims")
    .select("pool_id")
    .eq("user_id", user.id);

  const claimedPoolIds = [...new Set((myClaims ?? []).map((c) => c.pool_id))];

  // Pools I'm a member of (visited / joined)
  const { data: myMemberships } = await supabase
    .from("pool_members")
    .select("pool_id")
    .eq("user_id", user.id);

  const memberPoolIds = [...new Set((myMemberships ?? []).map((m) => m.pool_id))];

  // Pools I’m invited to (by email); RLS will only return my invites
  const { data: myInvites } = await supabase
    .from("pool_invitations")
    .select("pool_id");

  const invitedPoolIds = [...new Set((myInvites ?? []).map((i) => i.pool_id))];

  const otherPoolIds = [...new Set([...claimedPoolIds, ...memberPoolIds, ...invitedPoolIds])]
    .filter((id) => !(createdPools ?? []).some((p) => p.id === id));

  let otherPools: Pool[] = [];
  if (otherPoolIds.length) {
    const { data } = await supabase
      .from("pools")
      .select("*")
      .in("id", otherPoolIds)
      .order("created_at", { ascending: false });
    otherPools = (data ?? []) as Pool[];
  }

  const pools = [...((createdPools ?? []) as Pool[]), ...otherPools];

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold">My pools</h1>
        <p className="text-muted-foreground">
          Pools you’ve created, joined, or been invited to.
        </p>
      </header>

      {pools.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>No pools yet</CardTitle>
            <CardDescription>Create a pool or ask for an invite link.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link href="/create">Create a pool</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {pools.map((pool) => (
            <Card key={pool.id} className="h-full">
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-base leading-tight">{pool.name}</CardTitle>
                  <Badge variant={pool.status === "open" ? "default" : "secondary"}>
                    {pool.status}
                  </Badge>
                </div>
                <CardDescription className="line-clamp-2">
                  {pool.event}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {pool.description ? (
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {pool.description}
                  </p>
                ) : null}
                <Button asChild variant="outline" className="w-full">
                  <Link href={`/pool/${pool.slug}`}>Open pool</Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </section>
      )}
    </div>
  );
}

function MyPoolsFallback() {
  return (
    <div className="space-y-8 animate-pulse">
      <header className="space-y-2">
        <div className="h-8 w-48 bg-muted rounded" />
        <div className="h-4 w-72 bg-muted rounded" />
      </header>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-40 bg-muted rounded-lg" />
        ))}
      </div>
    </div>
  );
}

export default function MyPoolsPage() {
  return (
    <Suspense fallback={<MyPoolsFallback />}>
      <MyPoolsContent />
    </Suspense>
  );
}

