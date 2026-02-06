import { LoginForm } from "@/components/login-form";
import { Suspense } from "react";

interface PageProps {
  searchParams: Promise<{ redirect?: string }>;
}

async function LoginPageContent({ searchParams }: PageProps) {
  const { redirect: redirectTo } = await searchParams;
  return (
    <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm">
        <LoginForm redirectTo={redirectTo} />
      </div>
    </div>
  );
}

export default function Page({ searchParams }: PageProps) {
  return (
    <Suspense fallback={<div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10"><div className="w-full max-w-sm h-80 bg-muted/50 rounded-lg animate-pulse" /></div>}>
      <LoginPageContent searchParams={searchParams} />
    </Suspense>
  );
}
