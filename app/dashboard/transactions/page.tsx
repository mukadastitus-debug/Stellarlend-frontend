"use client";

import React, { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { DashboardLayout } from "@/components";
import { Transactions } from "@/components/shared/common/Transaction";
import { PageHeader } from "@/components/shared/common";
import TransactionFilters from "@/components/features/dashboard/components/TransactionFilters";
import { TransactionsSummaryHeader } from "@/components/features/dashboard/components";
import { TransactionExportButton } from "@/components/features/dashboard/components/TransactionExportButton";
import { useTransactionSummary } from "@/hooks/useTransactionSummary";
import type { TransactionFilters as TransactionFiltersType } from "@/lib/transactions/types";

export default function TransactionsPage() {
  const [totalCount, setTotalCount] = useState(0);
  const { inflow, outflow, net, isLoading } = useTransactionSummary();
  const searchParams = useSearchParams();

  const filters = useMemo<TransactionFiltersType>(() => ({
    search: searchParams.get("search") ?? "",
    status: (searchParams.get("status") as TransactionFiltersType["status"]) ?? "All",
    type: searchParams.get("type") ?? "",
    asset: searchParams.get("asset") ?? "",
    dateFrom: searchParams.get("fromDate") ?? "",
    dateTo: searchParams.get("toDate") ?? "",
  }), [searchParams]);

  return (
    <DashboardLayout>
      <div className="pt-10 border-t px-6 md:px-12 ">
        <PageHeader
          title="Transactions"
          description="Review every lend, borrow, repay, and withdrawal tied to your account."
          actions={<TransactionExportButton filters={filters} />}
        />
      </div>
      <div className="px-6 md:px-12 mt-4">
        <TransactionFilters totalCount={totalCount} />
      </div>
      <TransactionsSummaryHeader inflow={inflow} outflow={outflow} net={net} isLoading={isLoading} />
      <Transactions infiniteScroll hideToolbar onDataLoad={setTotalCount} />
    </DashboardLayout>
  );
}
