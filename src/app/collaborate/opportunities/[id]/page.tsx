import { Suspense } from "react";
import OpportunityDetail from "./OpportunityDetail.client";

export const instant = false;

export default async function OpportunityDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center bg-[#050506]">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#E53945]/30 border-t-[#E53945]" />
        </div>
      }
    >
      <OpportunityDetail id={id} />
    </Suspense>
  );
}
