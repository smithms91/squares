"use client";

import { useState } from "react";
import { updateInitialsForPool } from "@/lib/actions/pools";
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
import { toast } from "sonner";

interface SetInitialsModalProps {
  poolId: string;
  poolStatus: string;
  onComplete: (initials: string) => void;
}

export function SetInitialsModal({
  poolId,
  poolStatus,
  onComplete,
}: SetInitialsModalProps) {
  const [initials, setInitials] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = initials.trim().slice(0, 6).toUpperCase();
    if (!trimmed) {
      toast.error("Please enter your initials");
      return;
    }

    if (poolStatus !== "open") {
      toast.error("Initials cannot be changed after the pool is locked");
      return;
    }

    setIsLoading(true);
    const result = await updateInitialsForPool(poolId, trimmed);
    setIsLoading(false);

    if (result.error) {
      toast.error(result.error);
    } else {
      onComplete(result.initials ?? trimmed);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Set your initials for this pool</CardTitle>
          <CardDescription>
            Your initials will appear on squares you claim. They lock when the
            pool is locked.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="initials">Initials</Label>
              <Input
                id="initials"
                placeholder="e.g. JD"
                value={initials}
                onChange={(e) => setInitials(e.target.value.toUpperCase())}
                maxLength={6}
                className="uppercase"
              />
            </div>
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? "Saving…" : "Save"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
