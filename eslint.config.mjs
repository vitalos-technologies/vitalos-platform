import base from "@vitalos/eslint-config/base";
export default [
  ...base,
  {
    ignores: [
      "**/node_modules/**",
      "**/.next/**",
      "**/.open-next/**",
      "**/.wrangler/**",
      "**/dist/**",
      "**/storybook-static/**",
      "tooling/scripts/*.mjs",
      "packages/cms/src/generated/**",
    ],
  },
];
