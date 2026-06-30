"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Copy, ExternalLink, Printer } from "lucide-react";
import Image from "next/image";
import { DashboardLayout } from "@/components";
import { PageHeader } from "@/components/shared/common";
import Toast from "@/components/shared/common/Toast";
import { copyToClipboard } from "@/lib/utils/clipboard";
import { sanitiseString } from "@/lib/security/input-sanitizer";
import type { DetailedTransaction } from "@/lib/transactions/repository";

interface TransactionDetailPageState {
  transaction: DetailedTransaction | null;
  loading: boolean;
  error: string | null;
}

export default function TransactionDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const [state, setState] = useState<TransactionDetailPageState>({
    transaction: null,
    loading: true,
    error: null,
  });
  const [toast, setToast] = useState<{ title?: string; description?: string; variant?: "success" | "error" } | null>(null);

  useEffect(() => {
    if (!id) {
      setState({ transaction: null, loading: false, error: "Transaction not found" });
      return;
    }

    let mounted = true;
    setState({ transaction: null, loading: true, error: null });

    async function loadTransaction() {
      try {
        const response = await fetch(`/api/transactions/${id}`);
        if (!response.ok) {
          if (response.status === 404) {
            throw new Error("Transaction not found");
          }
          throw new Error("Unable to load transaction details");
        }

        const payload = (await response.json()) as { transaction?: DetailedTransaction };
        if (!mounted) return;
        setState({ transaction: payload.transaction ?? null, loading: false, error: null });
      } catch (error) {
        if (!mounted) return;
        setState({
          transaction: null,
          loading: false,
          error: error instanceof Error ? error.message : "Unable to load transaction details",
        });
      }
    }

    void loadTransaction();

    return () => {
      mounted = false;
    };
  }, [id]);

  const signedAmount = useMemo(() => {
    if (!state.transaction) return null;
    return state.transaction.amount > 0 ? `+$${state.transaction.amount}` : `-$${Math.abs(state.transaction.amount)}`;
  }, [state.transaction]);

  const handleCopyId = async () => {
    if (!state.transaction?.id) return;
    const result = await copyToClipboard(state.transaction.id);
    if (result.success) {
      setToast({ title: "Copied", description: "Transaction ID copied to clipboard", variant: "success" });
    } else {
      setToast({ title: "Copy failed", description: "Failed to copy transaction ID", variant: "error" });
    }
    window.setTimeout(() => setToast(null), 3000);
  };

  return (
    <DashboardLayout>
      <div className="px-6 py-8 md:px-12">
        <div className="mb-6">
          <Link href="/dashboard/transactions" className="inline-flex items-center gap-2 text-sm text-blue-600 hover:underline">
            <ArrowLeft size={16} />
            Back to transactions
          </Link>
        </div>

        <PageHeader
          title="Transaction details"
          description="Review a single transaction, its metadata, and the operations that make it up."
        />

        {toast && <Toast title={toast.title} description={toast.description} variant={toast.variant} />}

        {state.loading && (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500" aria-live="polite">
            Loading transaction details...
          </div>
        )}

        {!state.loading && state.error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700" role="alert">
            {state.error}
          </div>
        )}

        {!state.loading && !state.error && state.transaction && (
          <div className="space-y-6">
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">Transaction</p>
                  <h2 className="mt-1 text-2xl font-semibold text-slate-900">{state.transaction.id}</h2>
                </div>
                <div className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-700">
                  {state.transaction.status}
                </div>
              </div>

              <dl className="mt-6 grid gap-4 md:grid-cols-2">
                <div>
                  <dt className="text-sm font-medium text-slate-500">Type</dt>
                  <dd className="mt-1 text-sm text-slate-900">{state.transaction.type}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-slate-500">Amount</dt>
                  <dd className="mt-1 text-sm text-slate-900">{signedAmount}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-slate-500">Asset</dt>
                  <dd className="mt-1 flex items-center gap-2 text-sm text-slate-900">
                    <Image src={`/icons/${state.transaction.asset.toLowerCase()}.svg`} alt={state.transaction.asset} width={20} height={20} />
                    {state.transaction.asset}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-slate-500">Date & Time</dt>
                  <dd className="mt-1 text-sm text-slate-900">{state.transaction.date} {state.transaction.time}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-slate-500">Fee</dt>
                  <dd className="mt-1 text-sm text-slate-900">{state.transaction.fee}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-slate-500">Explorer</dt>
                  <dd className="mt-1 text-sm text-slate-900">
                    <a href={state.transaction.explorerUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-600 hover:underline">
                      View on Stellar Expert <ExternalLink size={14} />
                    </a>
                  </dd>
                </div>
              </dl>

              <div className="mt-6 flex flex-wrap gap-3">
                <button type="button" onClick={handleCopyId} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                  <Copy size={16} />
                  Copy ID
                </button>
                <button type="button" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                  <Printer size={16} />
                  Print receipt
                </button>
              </div>

              {state.transaction.memo && (
                <div className="mt-6 rounded-lg bg-slate-50 p-4">
                  <p className="text-sm font-semibold text-slate-500">Memo</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{sanitiseString(state.transaction.memo)}</p>
                </div>
              )}
            </section>

            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-slate-900">Operations</h3>
                <span className="text-sm text-slate-500">{state.transaction.operations.length} item(s)</span>
              </div>
              <div className="mt-4 space-y-3">
                {state.transaction.operations.map((operation) => (
                  <div key={operation.id} className="rounded-lg border border-slate-200 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-medium text-slate-900">{operation.type}</p>
                      <p className="text-xs uppercase tracking-wide text-slate-500">{operation.asset}</p>
                    </div>
                    <dl className="mt-3 grid gap-3 text-sm text-slate-700 sm:grid-cols-2">
                      <div>
                        <dt className="font-medium text-slate-500">Source</dt>
                        <dd className="mt-1 font-mono">{operation.source}</dd>
                      </div>
                      <div>
                        <dt className="font-medium text-slate-500">Destination</dt>
                        <dd className="mt-1 font-mono">{operation.destination}</dd>
                      </div>
                      <div>
                        <dt className="font-medium text-slate-500">Amount</dt>
                        <dd className="mt-1">{operation.amount}</dd>
                      </div>
                      <div>
                        <dt className="font-medium text-slate-500">Asset</dt>
                        <dd className="mt-1">{operation.asset}</dd>
                      </div>
                    </dl>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
