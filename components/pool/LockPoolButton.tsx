"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { lockAndRandomize } from "@/lib/actions/pools";
import { Button } from "@/components/ui/button";
import { Lock } from "lucide-react";
import { toast } from "sonner";

interface LockPoolButtonProps {
  poolId: string;
  slug: string;
  claimCount: number;
}

export function LockPoolButton({ poolId, slug, claimCount }: LockPoolButtonProps) {
  const [isLocking, setIsLocking] = useState(false);
  const router = useRouter();

  const handleLock = async () => {
    if (claimCount < 100) {
      toast.error("All 100 squares must be claimed before locking");
      return;
    }

    setIsLocking(true);
    const result = await lockAndRandomize(poolId, slug);
    setIsLocking(false);

    if (result.error) {
      toast.error(result.error);
    } else {
      toast.success("Pool locked! Numbers have been randomized.");
      router.refresh();
    }
  };

  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={() => queueMicrotask(() => handleLock())}
      disabled={isLocking || claimCount < 100}
      className="gap-2"
    >
      <Lock className="h-4 w-4" />
      {isLocking ? "Locking…" : "Lock & randomize"}
    </Button>
  );
}
