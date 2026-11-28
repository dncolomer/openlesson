import { describe, expect, it } from "vitest";
import {
  checkoutModeForPriceType,
  extraLessonsForCheckout,
  isGuestCheckoutPriceType,
  planIdFromPriceType,
  profileUpdateFromCheckout,
} from "@/lib/stripe-checkout";
import { TRIAL_ACCESS_DAYS } from "@/lib/plans";
import {
  harnessMonthlyCheckoutPriceData,
  harnessTrialCheckoutPriceData,
} from "@/lib/pricing/harness-checkout";

describe("stripe checkout helpers", () => {
  it("maps price types to plan ids (credits-only: retired module SKUs return inactive)", () => {
    expect(planIdFromPriceType("api_metered")).toBe("api_metered");
    expect(planIdFromPriceType("trial_3day")).toBe("inactive");
    expect(planIdFromPriceType("module_learn")).toBe("inactive");
    expect(planIdFromPriceType("regular_2026")).toBe("inactive");
    expect(planIdFromPriceType("pro_teams")).toBe("inactive");
    expect(planIdFromPriceType("regular")).toBe("inactive");
    expect(planIdFromPriceType("pro")).toBe("inactive");
  });

  it("uses payment mode for credit packs", () => {
    expect(checkoutModeForPriceType("credits_100")).toBe("payment");
    expect(checkoutModeForPriceType("credits_500")).toBe("payment");
    expect(checkoutModeForPriceType("api_metered")).toBe("subscription");
  });

  it("allows guest checkout for public credit packs", () => {
    expect(isGuestCheckoutPriceType("credits_100")).toBe(true);
    expect(isGuestCheckoutPriceType("credits_500")).toBe(true);
    expect(isGuestCheckoutPriceType("credits_2000")).toBe(true);
    expect(isGuestCheckoutPriceType("api_metered")).toBe(false);
    expect(isGuestCheckoutPriceType("regular_2026")).toBe(false);
    expect(isGuestCheckoutPriceType("pro_teams")).toBe(false);
  });

  it("public checkout price_data is one-time credit packs", () => {
    expect(harnessMonthlyCheckoutPriceData().unit_amount).toBeGreaterThan(0);
    expect(harnessMonthlyCheckoutPriceData()).not.toHaveProperty("recurring");
    expect(harnessTrialCheckoutPriceData().unit_amount).toBeGreaterThan(0);
  });

  it("treats retired trial_3day checkout as inactive (credits-only)", () => {
    const patch = profileUpdateFromCheckout({
      priceType: "trial_3day",
      monthlyVolume: 0,
      stripeCustomerId: "cus_123",
      stripeSubscriptionId: null,
      currentPeriodEnd: new Date(Date.now() + TRIAL_ACCESS_DAYS * 86400000).toISOString(),
    });
    expect(patch.plan).toBe("inactive");
    expect(patch.subscription_status).toBe("inactive");
    expect(patch.extra_lessons).toBe(0);
    expect(patch.stripe_customer_id).toBe("cus_123");
  });

  it("builds api_metered patch with zero volume overage", () => {
    const patch = profileUpdateFromCheckout({
      priceType: "api_metered",
      monthlyVolume: 999,
      stripeCustomerId: "cus_m",
      stripeSubscriptionId: "sub_m",
      currentPeriodEnd: "2099-01-01T00:00:00.000Z",
    });
    expect(patch.plan).toBe("api_metered");
    expect(patch.extra_lessons).toBe(0);
    expect(patch.subscription_status).toBe("active");
  });

  it("never computes volume-tier extra lessons for current checkouts", () => {
    expect(extraLessonsForCheckout("api_metered", 250, "api_metered")).toBe(0);
    expect(extraLessonsForCheckout("trial_3day", 0, "trial")).toBe(0);
  });
});
