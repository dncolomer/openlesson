import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { mockConstructEvent, mockGrantCreditPack } = vi.hoisted(() => ({
  mockConstructEvent: vi.fn(),
  mockGrantCreditPack: vi.fn(),
}));

vi.mock("@/lib/stripe/client", () => ({
  getStripe: () => ({
    webhooks: { constructEvent: mockConstructEvent },
  }),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({ from: vi.fn() }),
}));

vi.mock("@/lib/credits/account", () => ({
  grantCreditPack: mockGrantCreditPack,
  creditStoreFromClient: () => ({}),
}));

import { POST } from "@/app/api/stripe/webhook/route";

describe("POST /api/stripe/webhook (credits-only)", () => {
  const prevSecret = process.env.STRIPE_WEBHOOK_SECRET;

  beforeEach(() => {
    mockConstructEvent.mockReset();
    mockGrantCreditPack.mockReset();
    process.env.STRIPE_WEBHOOK_SECRET = "whsec_test_123";
  });

  afterEach(() => {
    if (prevSecret === undefined) delete process.env.STRIPE_WEBHOOK_SECRET;
    else process.env.STRIPE_WEBHOOK_SECRET = prevSecret;
  });

  it("returns 400 when stripe-signature header is missing", async () => {
    const req = new NextRequest("http://localhost/api/stripe/webhook", {
      method: "POST",
      body: "{}",
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns 500 when STRIPE_WEBHOOK_SECRET is not configured", async () => {
    delete process.env.STRIPE_WEBHOOK_SECRET;
    const req = new NextRequest("http://localhost/api/stripe/webhook", {
      method: "POST",
      body: "{}",
      headers: { "stripe-signature": "t=1,v1=abc" },
    });
    const res = await POST(req);
    expect(res.status).toBe(500);
  });

  it("returns 400 when signature verification fails", async () => {
    mockConstructEvent.mockImplementation(() => {
      throw new Error("Invalid signature");
    });
    const req = new NextRequest("http://localhost/api/stripe/webhook", {
      method: "POST",
      body: "{}",
      headers: { "stripe-signature": "t=1,v1=bad" },
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("grants credit pack on checkout.session.completed for signed-in user", async () => {
    mockConstructEvent.mockReturnValue({
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_pack_1",
          metadata: { supabase_user_id: "user-42", price_type: "credits_100" },
        },
      },
    });
    const req = new NextRequest("http://localhost/api/stripe/webhook", {
      method: "POST",
      body: "{}",
      headers: { "stripe-signature": "t=1,v1=good" },
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ received: true });
    expect(mockGrantCreditPack).toHaveBeenCalledWith(expect.anything(), "user-42", "credits_100", "cs_pack_1");
  });

  it("ignores retired non-credit-pack subscription events cleanly", async () => {
    mockConstructEvent.mockReturnValue({
      type: "customer.subscription.deleted",
      data: { object: { id: "sub_legacy" } },
    });
    const req = new NextRequest("http://localhost/api/stripe/webhook", {
      method: "POST",
      body: "{}",
      headers: { "stripe-signature": "t=1,v1=good" },
    });
    const res = await POST(req);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ received: true });
    expect(mockGrantCreditPack).not.toHaveBeenCalled();
  });
});
