import { SignUpForm } from "@/components/sign-up-form";
import { Suspense } from "react";

interface PageProps {
  searchParams: Promise<{ redirect?: string }>;
}

async function SignUpPageContent({ searchParams }: PageProps) {
  const { redirect: redirectTo } = await searchParams;
  return (
    <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="w-full max-w-sm">
        <SignUpForm redirectTo={redirectTo} />
      </div>
    </div>
  );
}

export default function Page({ searchParams }: PageProps) {
  return (
    <Suspense fallback={<div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10"><div className="w-full max-w-sm h-96 bg-muted/50 rounded-lg animate-pulse" /></div>}>
      <SignUpPageContent searchParams={searchParams} />
    </Suspense>
  );
}
