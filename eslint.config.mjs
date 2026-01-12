import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const appRules = {
  quotes: [
    "error",
    "double",
    {
      allowTemplateLiterals: true,
      avoidEscape: true,
    },
  ],
  // "no-console": "error",
  "react-hooks/set-state-in-effect": "off",
  "max-lines": ["warn", { max: 500, skipBlankLines: true, skipComments: true }],
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
  { rules: appRules },
]);

export default eslintConfig;
