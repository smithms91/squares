import { createClient } from "@/lib/supabase/server";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import { CreatePoolForm } from "@/components/pool/CreatePoolForm";

async function CreatePoolContent() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  return (
    <div className="w-full max-w-xl mx-auto space-y-8">
      <header>
        <Link
          href="/"
          className="text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          ← Back to home
        </Link>
        <h1 className="text-2xl font-bold mt-2">Create a Squares Pool</h1>
        <p className="text-muted-foreground mt-1">
          Set up your pool and share the link with friends.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Pool details</CardTitle>
          <CardDescription>
            Fill in the event and optional settings. You can customize payout
            rules later.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CreatePoolForm />
        </CardContent>
      </Card>
    </div>
  );
}

function CreatePoolFallback() {
  return (
    <div className="w-full max-w-xl mx-auto space-y-8 animate-pulse">
      <header className="space-y-2">
        <div className="h-4 w-24 bg-muted rounded" />
        <div className="h-8 w-64 bg-muted rounded" />
        <div className="h-4 w-96 bg-muted rounded" />
      </header>
      <div className="h-64 bg-muted rounded-lg" />
    </div>
  );
}

export default function CreatePoolPage() {
  return (
    <Suspense fallback={<CreatePoolFallback />}>
      <CreatePoolContent />
    </Suspense>
  );
}
