import { Suspense } from "react";
import { PoolContent } from "@/components/pool/PoolContent";
import { PoolPageSkeleton } from "@/components/pool/PoolPageSkeleton";

interface PageProps {
  params: Promise<{ slug: string }>;
}

async function PoolPageInner({ params }: PageProps) {
  const { slug } = await params;
  return <PoolContent slug={slug} />;
}

export default function PoolPage({ params }: PageProps) {
  return (
    <Suspense fallback={<PoolPageSkeleton />}>
      <PoolPageInner params={params} />
    </Suspense>
  );
}
