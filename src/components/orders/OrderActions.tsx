"use client";

import { useTransition, useState } from "react";
import { useRouter } from "next/navigation";
import { updateOrderStatus } from "@/actions/orders";
import { Loader2, CheckCircle2, XCircle, PackageCheck, Ban } from "lucide-react";
import { OrderStatus } from "@prisma/client";

interface OrderActionsProps {
  orderId: string;
  currentStatus: OrderStatus;
}

export function OrderActions({ orderId, currentStatus }: OrderActionsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [activeAction, setActiveAction] = useState<OrderStatus | null>(null);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAction) return;
    setError(null);

    startTransition(async () => {
      const res = await updateOrderStatus({
        orderId,
        action: activeAction,
        notes: notes || undefined,
      });

      if (!res.success) {
        setError(res.error ?? "Failed to update order status");
      } else {
        setActiveAction(null);
        setNotes("");
        router.refresh();
      }
    });
  };

  // Determine allowed actions based on current status
  const canApproveOrReject = currentStatus === "PENDING";
  const canFulfill = currentStatus === "APPROVED";
  const canCancel = currentStatus === "PENDING" || currentStatus === "APPROVED";

  if (currentStatus === "FULFILLED" || currentStatus === "REJECTED" || currentStatus === "CANCELLED") {
    return null;
  }

  return (
    <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-5 space-y-4">
      <h3 className="text-sm font-semibold text-white">Order Status Controls</h3>
      <p className="text-xs text-zinc-500">Update order stage. Fulfilling will deduct stock levels.</p>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-400">
          {error}
        </div>
      )}

      {!activeAction ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {canApproveOrReject && (
            <>
              <button
                onClick={() => setActiveAction("APPROVED")}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-400 hover:bg-emerald-500/20 transition"
              >
                <CheckCircle2 className="h-4 w-4" />
                Approve Order
              </button>
              <button
                onClick={() => setActiveAction("REJECTED")}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-rose-500/20 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-400 hover:bg-rose-500/20 transition"
              >
                <XCircle className="h-4 w-4" />
                Reject Order
              </button>
            </>
          )}

          {canFulfill && (
            <button
              onClick={() => setActiveAction("FULFILLED")}
              className="flex sm:col-span-2 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500 transition shadow-lg shadow-indigo-600/20"
            >
              <PackageCheck className="h-4 w-4" />
              Fulfill &amp; Ship Order
            </button>
          )}

          {canCancel && (
            <button
              onClick={() => setActiveAction("CANCELLED")}
              className={`flex items-center justify-center gap-1.5 rounded-lg border border-zinc-500/20 bg-zinc-500/10 px-4 py-2.5 text-xs font-semibold text-zinc-400 hover:bg-zinc-500/20 transition ${
                !canApproveOrReject ? "sm:col-span-2 mt-1" : ""
              }`}
            >
              <Ban className="h-4 w-4" />
              Cancel Order
            </button>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-300">
              Confirm action: <span className="text-indigo-400">{activeAction}</span>
            </span>
            <button
              type="button"
              onClick={() => {
                setActiveAction(null);
                setNotes("");
              }}
              className="text-[10px] text-zinc-500 hover:text-zinc-300 transition"
            >
              Change action
            </button>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] text-zinc-500 font-medium">Notes / Reason (Optional)</label>
            <input
              type="text"
              placeholder="e.g. Approved per negotiation, stock items confirmed"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg border border-white/[0.08] bg-white/[0.04] px-3 py-2 text-xs text-white placeholder:text-zinc-600 outline-none focus:border-indigo-500/60 transition"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setActiveAction(null);
                setNotes("");
              }}
              className="rounded-lg border border-white/[0.08] bg-white/[0.02] px-3.5 py-1.5 text-xs font-semibold text-zinc-400 hover:text-white transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 transition"
            >
              {isPending && <Loader2 className="h-3 w-3 animate-spin" />}
              Confirm Action
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
