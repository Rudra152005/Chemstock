"use client";

import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { deleteProduct } from "@/actions/products";
import { Edit, Trash2, Plus } from "lucide-react";

interface ProductActionsProps {
  productId: string;
  isActive: boolean;
}

export function ProductActions({ productId, isActive }: ProductActionsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleDelete = () => {
    if (!confirm("Deactivate this product? It will be hidden from sellers.")) return;
    startTransition(async () => {
      await deleteProduct(productId);
      router.push("/dashboard/products");
    });
  };

  return (
    <div className="flex flex-col gap-2">
      <Link
        href={`/dashboard/products/${productId}/edit`}
        className="flex items-center justify-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.03] px-4 py-2.5 text-sm font-medium text-zinc-300 transition hover:bg-white/[0.06] hover:text-white"
      >
        <Edit className="h-4 w-4" />
        Edit Product
      </Link>
      {isActive && (
        <button
          onClick={handleDelete}
          disabled={isPending}
          className="flex items-center justify-center gap-2 rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-2.5 text-sm font-medium text-rose-400 transition hover:bg-rose-500/20 disabled:opacity-50"
        >
          <Trash2 className="h-4 w-4" />
          {isPending ? "Deactivating…" : "Deactivate"}
        </button>
      )}
    </div>
  );
}
