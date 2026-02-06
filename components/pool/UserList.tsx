"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export interface PoolUser {
  user_id: string;
  email: string | null;
  initials: string | null;
}

interface UserListProps {
  poolId: string;
  initialUsers: PoolUser[];
  invitedEmails?: string[];
  showInvited?: boolean;
  className?: string;
}

async function fetchPoolMembers(
  poolId: string
): Promise<PoolUser[]> {
  const supabase = createClient();

  const { data: members } = await supabase
    .from("pool_members")
    .select("user_id, initials")
    .eq("pool_id", poolId);

  if (!members?.length) return [];

  const userIds = members.map((m) => m.user_id);
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, email")
    .in("id", userIds);

  const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));
  const memberMap = new Map(members.map((m) => [m.user_id, m]));

  return userIds.map((id) => {
    const profile = profileMap.get(id);
    const member = memberMap.get(id);
    return {
      user_id: id,
      email: profile?.email ?? null,
      initials: member?.initials ?? null,
    };
  });
}

export function UserList({
  poolId,
  initialUsers,
  invitedEmails = [],
  showInvited = false,
  className,
}: UserListProps) {
  const [users, setUsers] = useState<PoolUser[]>(initialUsers);

  useEffect(() => {
    setUsers(initialUsers);
  }, [poolId]);

  const refetch = useCallback(() => {
    fetchPoolMembers(poolId).then(setUsers);
  }, [poolId]);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`pool-members:${poolId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "pool_members",
          filter: `pool_id=eq.${poolId}`,
        },
        () => refetch()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [poolId, refetch]);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ poolId: string }>).detail;
      if (detail?.poolId === poolId) refetch();
    };
    window.addEventListener("pool-members-updated", handler);
    return () => window.removeEventListener("pool-members-updated", handler);
  }, [poolId, refetch]);

  const participantEmails = new Set(
    users.map((u) => (u.email ?? "").toLowerCase())
  );
  const pendingInvites = invitedEmails.filter(
    (e) => !participantEmails.has(e.toLowerCase())
  );

  if (users.length === 0 && (!showInvited || pendingInvites.length === 0)) {
    return null;
  }

  return (
    <aside
      className={cn(
        "rounded-lg border bg-card p-4 min-w-[200px]",
        className
      )}
    >
      <h3 className="text-sm font-medium mb-3">Participants</h3>
      <ul className="space-y-2">
        {users.map((u) => (
          <li
            key={u.user_id}
            className="flex items-center gap-2 text-sm"
          >
            <span
              className="flex-shrink-0 w-6 h-6 rounded bg-primary/20 flex items-center justify-center text-xs font-medium"
              aria-hidden
            >
              {u.initials || "?"}
            </span>
            <span className="truncate text-muted-foreground">
              {u.email || "Unknown"}
            </span>
          </li>
        ))}
      </ul>

      {showInvited && pendingInvites.length > 0 && (
        <>
          <h3 className="text-sm font-medium mb-2 mt-4">Invited</h3>
          <ul className="space-y-2">
            {pendingInvites.map((email) => (
              <li
                key={email}
                className="flex items-center gap-2 text-sm text-muted-foreground"
              >
                <span
                  className="flex-shrink-0 w-6 h-6 rounded bg-muted flex items-center justify-center text-xs"
                  aria-hidden
                >
                  —
                </span>
                <span className="truncate">{email}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </aside>
  );
}
