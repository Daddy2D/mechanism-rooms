import js from "@eslint/js";
import globals from "globals";

export default [
  {
    ignores: ["dist/**", "dist-offline/**", "node_modules/**", "coverage/**"]
  },
  js.configs.recommended,
  {
    files: ["**/*.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: {
        ...globals.browser
      }
    },
    rules: {
      eqeqeq: ["error", "smart"],
      "no-var": "error",
      "no-unused-vars": ["error", { args: "none" }]
    }
  },
  {
    files: ["vite.config.js", "eslint.config.js", "scripts/**/*.mjs", "tests/**/*.js"],
    languageOptions: {
      globals: {
        ...globals.node
      }
    }
  }
];
