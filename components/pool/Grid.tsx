"use client";

import { useCallback, useEffect, useState, Fragment } from "react";
import { createClient } from "@/lib/supabase/client";
import { claimSquare, togglePaid } from "@/lib/actions/pools";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { Pool, PoolClaim } from "@/types/supabase";
import { SetInitialsModal } from "./SetInitialsModal";

interface GridProps {
  pool: Pool;
  claims: PoolClaim[];
  userId: string | null;
  isCreator: boolean;
  slug: string;
  userInitials: string | null;
  poolStatus?: string;
}

export function Grid({ pool, claims: initialClaims, userId, isCreator, slug, userInitials, poolStatus = "open" }: GridProps) {
  const [claims, setClaims] = useState<PoolClaim[]>(initialClaims);
  const [poolState, setPoolState] = useState<Pool>(pool);
  const [claiming, setClaiming] = useState<{ x: number; y: number } | null>(null);
  const [togglingPaid, setTogglingPaid] = useState<string | null>(null);
  const [initials, setInitials] = useState<string | null>(userInitials);
  const [showInitialsModal, setShowInitialsModal] = useState(false);

  const showInitialsControl = !!userId;
  const canEditInitials = poolStatus === "open";
  const hasInitials = !!initials?.trim();

  const getClaimAt = useCallback(
    (x: number, y: number) =>
      claims.find((c) => c.position_x === x && c.position_y === y),
    [claims]
  );

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`pool:${pool.slug}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "pool_claims",
          filter: `pool_id=eq.${pool.id}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            setClaims((prev) => [...prev, payload.new as PoolClaim]);
          } else if (payload.eventType === "UPDATE") {
            setClaims((prev) =>
              prev.map((c) =>
                c.id === (payload.new as PoolClaim).id ? (payload.new as PoolClaim) : c
              )
            );
          } else if (payload.eventType === "DELETE") {
            setClaims((prev) =>
              prev.filter((c) => c.id !== (payload.old as { id: string }).id)
            );
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "pools",
          filter: `id=eq.${pool.id}`,
        },
        (payload) => {
          setPoolState(payload.new as Pool);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [pool.id, pool.slug]);

  const handleSquareClick = async (x: number, y: number) => {
    const existing = getClaimAt(x, y);

    if (existing) {
      if (isCreator) {
        setTogglingPaid(existing.id);
        const result = await togglePaid(existing.id, slug);
        setTogglingPaid(null);
        if (result.error) {
          toast.error(result.error);
        } else {
          toast.success(existing.is_paid ? "Marked as unpaid" : "Marked as paid");
        }
      }
      return;
    }

    if (!userId) {
      toast.error("Sign in to claim a square");
      return;
    }
    if (poolState.status !== "open") {
      toast.error("This pool is locked");
      return;
    }

    if (!initials?.trim()) {
      toast.error("You must set your initials first");
      return;
    }

    setClaiming({ x, y });
    const result = await claimSquare(pool.id, x, y, initials.trim());
    setClaiming(null);

    if (result.error) {
      toast.error(result.error);
    } else {
      toast.success("Square claimed!");
    }
  };

  const handleInitialsComplete = (newInitials: string) => {
    setInitials(newInitials);
    setShowInitialsModal(false);
    window.dispatchEvent(
      new CustomEvent("pool-members-updated", { detail: { poolId: pool.id } })
    );
  };

  const isLocked = poolState.status === "locked";
  const rowNums = isLocked ? (poolState.numbers_row ?? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]) : Array(10).fill("X");
  const colNums = isLocked ? (poolState.numbers_col ?? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]) : Array(10).fill("X");

  return (
    <>
      {showInitialsControl && (
        <p className="text-sm text-muted-foreground mb-3">
          <button
            type="button"
            onClick={() => canEditInitials && setShowInitialsModal(true)}
            disabled={!canEditInitials}
            className={cn(
              "underline transition-colors",
              canEditInitials
                ? "hover:text-foreground cursor-pointer"
                : "cursor-not-allowed opacity-60"
            )}
          >
            {hasInitials ? "Update" : "Set"} your initials for this pool
          </button>
          {!hasInitials && canEditInitials && " before claiming a square."}
        </p>
      )}
      {showInitialsModal && (
        <SetInitialsModal
          poolId={pool.id}
          poolStatus={poolStatus}
          onComplete={handleInitialsComplete}
        />
      )}
    <div className="overflow-x-auto">
      <div
        className="inline-grid gap-px bg-border rounded-lg overflow-hidden border border-border"
        style={{
          gridTemplateColumns: `auto repeat(10, minmax(2.5rem, 1fr))`,
          gridTemplateRows: `auto repeat(10, minmax(2.5rem, 1fr))`,
        }}
      >
        {/* Top-left corner */}
        <div className="bg-muted w-8 h-8 min-w-[2rem] min-h-[2rem]" />

        {/* Column headers (top numbers) */}
        {colNums.map((n, i) => (
          <div
            key={`col-${i}`}
            className="bg-muted flex items-center justify-center text-xs font-medium w-8 min-w-[2rem] h-8 min-h-[2rem]"
          >
            {n}
          </div>
        ))}

        {/* Rows */}
        {Array.from({ length: 10 }, (_, rowIdx) => (
          <Fragment key={rowIdx}>
            {/* Row header (left numbers) */}
            <div
              className="bg-muted flex items-center justify-center text-xs font-medium w-8 min-w-[2rem] h-8 min-h-[2rem]"
            >
              {rowNums[rowIdx]}
            </div>
            {/* Cells */}
            {Array.from({ length: 10 }, (_, colIdx) => {
              const claim = getClaimAt(colIdx, rowIdx);
              const isClaiming = claiming?.x === colIdx && claiming?.y === rowIdx;
              const isTogglingPaid = claim && togglingPaid === claim.id;
              const isClaimable = !claim && poolState.status === "open";
              const isCreatorClickable = claim && isCreator;
              const isClickable = isClaimable || isCreatorClickable;

              return (
                <button
                  key={`${rowIdx}-${colIdx}`}
                  type="button"
                  onClick={() => {
                    queueMicrotask(() => handleSquareClick(colIdx, rowIdx));
                  }}
                  disabled={!isClickable || !!claiming || !!togglingPaid}
                  className={cn(
                    "w-8 h-8 min-w-[2rem] min-h-[2rem] flex items-center justify-center text-xs font-medium transition-colors",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
                    claim
                      ? "bg-primary/20 text-primary-foreground"
                      : "bg-card hover:bg-accent",
                    isClickable && "cursor-pointer",
                    !isClickable && !claim && "cursor-default",
                    claim?.is_paid && "bg-chart-2/30 text-chart-2-foreground",
                    (isClaiming || isTogglingPaid) && "animate-pulse motion-reduce:animate-none"
                  )}
                >
                  {claim ? (
                    <span
                      className="truncate max-w-full px-0.5"
                      title={
                        isCreator
                          ? `${claim.display_name}${claim.is_paid ? " (paid)" : ""} - Click to toggle paid`
                          : claim.display_name
                      }
                    >
                      {claim.display_name}
                    </span>
                  ) : (
                    ""
                  )}
                </button>
              );
            })}
          </Fragment>
        ))}
      </div>
    </div>
    </>
  );
}
