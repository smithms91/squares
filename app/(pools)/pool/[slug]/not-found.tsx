import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function PoolNotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4 text-center">
      <h2 className="text-xl font-semibold">Pool not found</h2>
      <p className="text-muted-foreground">
        This pool doesn&apos;t exist or the link may be incorrect.
      </p>
      <Button asChild variant="outline">
        <Link href="/">Go home</Link>
      </Button>
    </div>
  );
}
