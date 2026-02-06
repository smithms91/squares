import { AuthButton } from "@/components/auth-button";
import { EnvVarWarning } from "@/components/env-var-warning";
import { NavBar } from "@/components/nav-bar";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { hasEnvVars } from "@/lib/utils";
import Link from "next/link";
import { Suspense } from "react";

export default function PoolsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col">
      <NavBar
        leftContent={
          <>
            <Link
              href="/my-pools"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              My pools
            </Link>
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
      <main className="flex-1 w-full max-w-5xl mx-auto p-5">{children}</main>
    </div>
  );
}
