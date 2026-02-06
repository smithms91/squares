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
import { CreatePoolForm } from "@/components/pool/CreatePoolForm";

export default async function CreatePoolPage() {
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
