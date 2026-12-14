"use client";

import { createContext, useContext, type ReactNode } from "react";
import {
  parseProductAudience,
  termsFor,
  type ProductAudience,
  type ProductTerms,
} from "@/lib/audience/terminology";

const AudienceContext = createContext<ProductAudience>("lti");

export function AudienceProvider({
  audience = "lti",
  children,
}: {
  audience?: ProductAudience | null;
  children?: ReactNode;
}) {
  return (
    <AudienceContext.Provider value={parseProductAudience(audience)}>
      {children}
    </AudienceContext.Provider>
  );
}

export function useAudience(): ProductAudience {
  return useContext(AudienceContext);
}

export function useTerms(): ProductTerms {
  return termsFor(useAudience());
}
