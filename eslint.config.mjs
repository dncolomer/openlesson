import { defineConfig, globalIgnores } from "eslint/config";
import nextConfig from "eslint-config-next";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextConfig,
  ...nextTs,
  {
    rules: {
      // Pre-existing patterns across the codebase; keep lint usable after Next 16 removed `next lint`.
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/immutability": "off",
      "react-hooks/refs": "off",
      "react-hooks/purity": "off",
      "react-hooks/preserve-manual-memoization": "off",
      "react-hooks/use-memo": "off",
      "react-hooks/exhaustive-deps": "warn",
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
          ignoreRestSiblings: true,
        },
      ],
      "@typescript-eslint/no-require-imports": "off",
      "@typescript-eslint/prefer-as-const": "warn",
      "prefer-const": "warn",
      "@typescript-eslint/ban-ts-comment": [
        "error",
        {
          "ts-expect-error": "allow-with-description",
          "ts-ignore": true,
          "ts-nocheck": true,
        },
      ],
      "@next/next/no-img-element": "warn",
      "react/no-unescaped-entities": "warn",
      "import/no-anonymous-default-export": "off",
    },
  },
  {
    files: ["components/**/*.{ts,tsx}"],
    ignores: ["components/guest-session/private-tap-session-page.tsx"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@/lib/supabase/admin",
              allowTypeImports: true,
              message: "Client components must never import the server-only Supabase admin client.",
            },
            {
              name: "@/lib/env",
              allowTypeImports: true,
              message: "Client components must use '@/lib/env.public', never server-only '@/lib/env'.",
            },
            {
              name: "@/lib/flowcfg-simulate-api",
              allowTypeImports: true,
              message: "The simulation host client must only be imported in server routes/modules.",
            },
          ],
        },
      ],
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);

export default eslintConfig;
