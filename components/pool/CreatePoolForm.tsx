"use client";

import { useActionState } from "react";
import { createPool } from "@/lib/actions/pools";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useEffect } from "react";

function formAction(_prev: { error?: string } | null, formData: FormData) {
  return createPool(formData);
}

export function CreatePoolForm() {
  const [state, action] = useActionState(formAction, null);

  useEffect(() => {
    if (state?.error) {
      toast.error(state.error);
    }
  }, [state?.error]);

  return (
    <form action={action} className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="name">Pool name</Label>
        <Input
          id="name"
          name="name"
          placeholder="e.g. Super Bowl Squares"
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="event">Event</Label>
        <Input
          id="event"
          name="event"
          placeholder="e.g. Super Bowl LX - Seahawks vs Patriots"
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Description (optional)</Label>
        <Input
          id="description"
          name="description"
          placeholder="Rules, notes, or instructions"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="buy_in_suggestion">Suggested buy-in ($)</Label>
        <Input
          id="buy_in_suggestion"
          name="buy_in_suggestion"
          type="number"
          min="0"
          step="0.01"
          placeholder="0"
          defaultValue="0"
        />
      </div>
      <Button type="submit" className="w-full">
        Create pool
      </Button>
    </form>
  );
}
