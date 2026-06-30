import React from "react";
import { render, screen, waitFor } from "@/test/test-utils";
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import TransactionDetailPage from "./page";
import { useParams } from "next/navigation";

const mockUseParams = vi.fn();

vi.mock("next/navigation", () => ({
  useParams: () => mockUseParams(),
}));

vi.mock("@/components", () => ({
  DashboardLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock("@/components/shared/common", () => ({
  PageHeader: ({ title, description }: { title: string; description: string }) => (
    <div>
      <h1>{title}</h1>
      <p>{description}</p>
    </div>
  ),
}));

vi.mock("@/components/shared/common/Toast", () => ({
  default: ({ title, description }: { title?: string; description?: string }) => (
    <div>
      <span>{title}</span>
      <span>{description}</span>
    </div>
  ),
}));

vi.mock("next/image", () => ({
  default: (props: React.ImgHTMLAttributes<HTMLImageElement>) => <img {...props} />,
}));

describe("Transaction detail page", () => {
  beforeEach(() => {
    mockUseParams.mockReturnValue({ id: "TXN12345" });
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("shows a loading state while fetching transaction details", () => {
    vi.mocked(fetch).mockImplementationOnce(() => new Promise(() => undefined));

    render(<TransactionDetailPage />);

    expect(screen.getByText(/loading transaction details/i)).toBeInTheDocument();
  });

  it("renders a not-found state for unknown transaction ids", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(JSON.stringify({ error: "Transaction not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      }),
    );

    render(<TransactionDetailPage />);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Transaction not found");
    });
  });

  it("renders an error state when the request fails", async () => {
    vi.mocked(fetch).mockRejectedValueOnce(new Error("Request failed"));

    render(<TransactionDetailPage />);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Request failed");
    });
  });

  it("renders the transaction operations list for a valid response", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          transaction: {
            id: "TXN12345",
            type: "Deposit",
            amount: 2000,
            asset: "XLM",
            date: "2025-04-12",
            time: "09:32AM",
            status: "Completed",
            memo: "Welcome",
            fee: "0.0001000 XLM",
            explorerUrl: "https://stellar.expert/explorer/testnet/tx/TXN12345",
            operations: [
              {
                id: "op_1",
                type: "payment",
                source: "G123",
                destination: "G456",
                amount: "2000.0000000",
                asset: "XLM",
              },
            ],
          },
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        },
      ),
    );

    render(<TransactionDetailPage />);

    expect(await screen.findByText("Operations")).toBeInTheDocument();
    expect(screen.getByText("payment")).toBeInTheDocument();
    expect(screen.getByText("G123")).toBeInTheDocument();
  });
});
