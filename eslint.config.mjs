import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "@next/next/no-img-element": "off",
      "@typescript-eslint/no-explicit-any": "off",
      "@typescript-eslint/no-unsafe-function-type": "off",
      "@typescript-eslint/prefer-namespace-keyword": "off",
      "react-hooks/refs": "off",
      "react-hooks/set-state-in-effect": "off",
      // ES2023 is the floor: Safari 16.4 to 17.3 lack Promise.withResolvers, and a send
      // that throws after going out leaves its hash pending.
      "no-restricted-properties": [
        "error",
        {
          object: "Promise",
          property: "withResolvers",
          message:
            "ES2024; use new Promise so Safari 16.4 to 17.3 keeps working.",
        },
      ],
    },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);
