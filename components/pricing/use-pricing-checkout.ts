"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { CreditPackSkuId } from "@/lib/credits/constants";

export interface PricingUserState {
  authenticated: boolean;
  plan: string;
  isAdmin: boolean;
}

export function usePricingCheckout() {
  const [user, setUser] = useState<PricingUserState | null>(null);
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const supabase = createClient();
        const {
          data: { user: authUser },
        } = await supabase.auth.getUser();
        if (!authUser) {
          setUser({ authenticated: false, plan: "credits", isAdmin: false });
          return;
        }
        const { data: profile } = await supabase
          .from("profiles")
          .select("is_admin")
          .eq("id", authUser.id)
          .single();

        setUser({
          authenticated: true,
          plan: "credits",
          isAdmin: profile?.is_admin === true,
        });
      } catch {
        setUser({ authenticated: false, plan: "credits", isAdmin: false });
      }
    };
    load();
  }, []);

  const handleCheckout = async (priceType: CreditPackSkuId) => {
    setLoadingPlan(priceType);
    try {
      const res = await fetch("/api/stripe/create-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ priceType }),
      });
      const data = await res.json();
      if (data.url) window.location.href = data.url;
      else if (data.error) alert("Failed to create checkout: " + (typeof data.error === "string" ? data.error : data.error.message));
    } catch (err) {
      console.error("Checkout error:", err);
      alert("Failed to create checkout. Please try again.");
    } finally {
      setLoadingPlan(null);
    }
  };

  return {
    user,
    needsPlan: false,
    loadingPlan,
    handleCheckout,
    currentPlan: "credits" as const,
    isOnTrial: false,
  };
}
