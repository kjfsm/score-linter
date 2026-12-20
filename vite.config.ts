import { defineConfig } from "vite-plus";

export default defineConfig({
  test: {
    // パッケージごとの vitest.config.ts は置かない。各パッケージの exports が src を指すので alias が要らず、
    // turbo 側も //#test（ルートタスク 1 本）でこの設定を使う。
    projects: [
      {
        test: {
          name: "packages",
          include: ["packages/*/tests/**/*.test.ts", "tools/*/tests/**/*.test.ts"],
        },
      },
      {
        test: {
          name: "apps",
          include: ["apps/*/tests/**/*.test.ts"],
        },
      },
    ],
    coverage: {
      provider: "v8",
      reporter: ["text"],
      // apps 側は React 非依存のロジック層（lib/）だけを見る。components/ は
      // jsdom のテスト基盤が無く描画テストを書けないので対象外。
      include: [
        "packages/*/src/**/*.ts",
        "apps/cli/src/**/*.ts",
        "apps/*/src/lib/**/*.ts",
        "apps/plugin/src/session.ts",
      ],
      thresholds: {
        lines: 85,
        functions: 85,
        branches: 60,
      },
    },
  },
  fmt: {
    singleQuote: false,
    jsxSingleQuote: false,
    quoteProps: "as-needed",
    trailingComma: "all",
    semi: true,
    arrowParens: "always",
    bracketSameLine: false,
    bracketSpacing: true,
    // biome の assist.actions.source.organizeImports: "on" 相当。
    // oxfmt の既定は off なので明示的に有効化する（--migrate biome は移行しない）。
    sortImports: true,
    ignorePatterns: [
      ".agents/**",
      ".claude/**",
      "**/CHANGELOG.md",
      "packages/musescore-api-types/src/generated/**",
    ],
  },
  lint: {
    plugins: ["unicorn", "typescript", "oxc", "react", "jsx-a11y"],
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    categories: {
      correctness: "error",
      suspicious: "warn",
    },
    rules: {
      "vite-plus/prefer-vite-plus-imports": "error",
      // `.sort()` を `.toSorted()` に置き換えろというルール。`toSorted` は ES2023 で、
      // QML 向けバンドル（scripts/build.ts）は target es2017。--fix が走ると
      // MuseScore 上で動かないコードになるため無効化する。
      "unicorn/no-array-sort": "off",
      // `__dirname`（Node 組み込み）・`__CLI_VERSION__`（esbuild define）は意図的な命名。
      "eslint/no-underscore-dangle": "off",
      // テストヘルパを describe 内に置くのは意図的なスコープ分け。
      "unicorn/consistent-function-scoping": "off",
      // React 19 + automatic JSX runtime（tsconfig の "jsx": "react-jsx"）を使っており
      // `import React` は書かない方針。このルールは classic runtime 前提で誤検知するため無効化する。
      "react/react-in-jsx-scope": "off",
      // react-hooks の本体ルール。oxlint では pedantic カテゴリ扱いで
      // correctness/suspicious のみを有効にしている本設定ではデフォルト無効になるため、
      // Hooks のルール違反を確実に検出できるよう明示的に有効化する。
      "react/rules-of-hooks": "error",
    },
    ignorePatterns: [
      "**/dist/**",
      "coverage/**",
      "out/**",
      // tools/musescore-api-types-generator の生成物。手で直さず生成元を直す
      "packages/musescore-api-types/src/generated/**",
    ],
    overrides: [
      {
        files: ["apps/**"],
        rules: {
          "eslint/no-restricted-imports": [
            "error",
            {
              paths: [
                {
                  name: "@score-linter/linter",
                  importNames: ["createLinter", "isRuleEnabled"],
                  message: "ホストは lint-app の createLintApp を通して lint する。",
                },
              ],
            },
          ],
        },
      },
    ],
  },
});
