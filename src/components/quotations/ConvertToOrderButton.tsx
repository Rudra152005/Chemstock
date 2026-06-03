"use client";

import { useTransition, useState } from "react";
import { useRouter } from "next/navigation";
import { convertToOrder } from "@/actions/quotations";
import { Loader2, ShoppingBag } from "lucide-react";

interface ConvertToOrderButtonProps {
  quotationId: string;
}

export function ConvertToOrderButton({ quotationId }: ConvertToOrderButtonProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleConvert = () => {
    if (!confirm("Are you sure you want to convert this quotation into an official order?")) {
      return;
    }
    setError(null);

    startTransition(async () => {
      const res = await convertToOrder(quotationId);
      if (!res.success) {
        setError(res.error ?? "Failed to convert quotation to order");
      } else {
        router.push(`/dashboard/orders/${res.data?.id}`);
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-2">
      {error && (
        <p className="text-xs text-rose-400 text-right">{error}</p>
      )}
      <button
        onClick={handleConvert}
        disabled={isPending}
        className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60 shadow-lg shadow-indigo-600/20"
      >
        {isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <ShoppingBag className="h-4 w-4" />
        )}
        {isPending ? "Converting…" : "Convert to Order"}
      </button>
    </div>
  );
}
