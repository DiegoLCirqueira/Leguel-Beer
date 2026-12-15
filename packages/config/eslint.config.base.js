import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [
      "**/dist/**",
      "**/.next/**",
      "**/.turbo/**",
      "**/coverage/**",
      "**/generated/**",
      "**/api/_bundle.mjs",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
);
