import Link from "next/link";
import { Button } from "@/components/ui/button";

export function PoolAccessDenied() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4 text-center">
      <h2 className="text-xl font-semibold">Access denied</h2>
      <p className="text-muted-foreground max-w-sm">
        You need to be invited to join this pool. Ask the pool creator to send
        you an invite link.
      </p>
      <Button asChild variant="outline">
        <Link href="/">Go home</Link>
      </Button>
    </div>
  );
}
