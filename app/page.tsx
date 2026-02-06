import { EnvVarWarning } from "@/components/env-var-warning";
import { AuthButton } from "@/components/auth-button";
import { NavBar } from "@/components/nav-bar";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { hasEnvVars } from "@/lib/utils";
import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";

async function MyPoolsNavLink() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  return (
    <Link
      href="/my-pools"
      className="text-muted-foreground hover:text-foreground transition-colors"
    >
      My pools
    </Link>
  );
}

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center">
      <div className="flex-1 w-full flex flex-col gap-20 items-center">
        <NavBar
          leftContent={
            <>
              <Suspense fallback={null}>
                <MyPoolsNavLink />
              </Suspense>
              <Link
                href="/create"
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                Create pool
              </Link>
            </>
          }
          rightContent={
            !hasEnvVars ? (
              <EnvVarWarning />
            ) : (
              <>
                <Suspense>
                  <AuthButton />
                </Suspense>
                <ThemeSwitcher />
              </>
            )
          }
        />
        <div className="flex-1 flex flex-col gap-16 max-w-5xl p-5 items-center justify-center text-center">
          <div className="space-y-6">
            <h1 className="text-4xl font-bold tracking-tight">
              Football Squares
            </h1>
            <p className="text-xl text-muted-foreground max-w-lg mx-auto">
              Create a pool, share the link, and let friends claim squares. Perfect
              for Super Bowl, playoffs, or any game.
            </p>
            <div className="flex flex-wrap gap-4 justify-center pt-4">
              <Button asChild size="lg">
                <Link href="/create">Create a pool</Link>
              </Button>
            </div>
          </div>
        </div>

        <footer className="w-full flex justify-center border-t py-8 text-xs text-muted-foreground">
          <ThemeSwitcher />
        </footer>
      </div>
    </main>
  );
}
