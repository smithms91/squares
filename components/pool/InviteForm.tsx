"use client";

import { useState } from "react";
import { inviteToPool } from "@/lib/actions/pools";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

interface InviteFormProps {
  poolId: string;
  slug: string;
}

export function InviteForm({ poolId, slug }: InviteFormProps) {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setIsLoading(true);
    const result = await inviteToPool(poolId, email, slug);
    setIsLoading(false);

    if (result.error) {
      toast.error(result.error);
    } else {
      toast.success("Invitation sent!");
      setEmail("");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <div className="flex-1 min-w-0">
        <Label htmlFor="invite-email" className="sr-only">
          Invite by email
        </Label>
        <Input
          id="invite-email"
          type="email"
          placeholder="friend@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="h-9"
        />
      </div>
      <Button type="submit" size="sm" disabled={isLoading}>
        {isLoading ? "Inviting…" : "Invite"}
      </Button>
    </form>
  );
}
