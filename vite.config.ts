import cloudflareLint from "@cloudflare/oxlint-config/vite-plus";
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
      "packages/musescore-plugin-kit/src/api/generated/**",
    ],
  },
  lint: {
    env: cloudflareLint.env,
    extends: [cloudflareLint],
    plugins: ["unicorn", "typescript", "oxc", "react", "jsx-a11y"],
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    categories: {
      correctness: "error",
      suspicious: "warn",
    },
    rules: {
      // ルールの `run` と設定の口は、オプションの型が違うものを1つに並べるためのメソッド記法で、`this` は使わない。
      "typescript/unbound-method": "off",
      // オプションを持たないルールの型を `Record<never, never>` で書く。
      "typescript/no-generated-empty-object-type": "off",
      // 列挙型の番人は、呼び出し元が渡した名前をそのまま読む Proxy。
      "quality/no-reflect-get": "off",
      "import/no-unassigned-import": ["error", { allow: ["**/*.css"] }],
      // 次の空行までは、@cloudflare/oxlint-config のうち、このリポジトリでは得るものが無いので外すか緩めるルール。
      // `x != null` は null と undefined をまとめて見る決まった書き方なので許す。
      eqeqeq: ["error", "always", { null: "ignore" }],
      // JSON や DB の行を型へ寄せる境界と、絞り込みの `as` を残らず弾く。
      "typescript/no-unsafe-type-assertion": "off",
      "quality/no-chained-type-assertions": "off",
      "quality/no-unsafe-dictionary-type": "off",
      "quality/no-unknown-returns": "off",
      // 書き方の好みだけで、直しても読みやすくならない。
      "quality/no-array-filter-map": "off",
      "quality/no-conditional-empty-object-spread": "off",
      "unicorn/prefer-single-call": "off",
      // `0x80_00` のように、値で検索しても当たらなくなる。
      "unicorn/numeric-separators-style": "off",
      "no-promise-executor-return": "off",
      // vitest の expect は第2引数に落ちたときの説明を取る。
      "vitest/valid-expect": ["error", { maxArgs: 2 }],
      "vitest/require-mock-type-parameters": "off",
      // 添字や Map の取り出しで、直前に在ることを確かめた値に使う。
      "typescript/no-non-null-assertion": "off",
      // `<Button onClick={async () => …}>` は React の普通の書き方。
      "@typescript-eslint/no-misused-promises": [
        "error",
        { checksVoidReturn: { attributes: false } },
      ],
      // MuseScore の QML エンジンで動く束は ES2017 まで。ES2020 以降の書き方へ直させない。
      "unicorn/prefer-string-replace-all": "off",
      "unicorn/prefer-at": "off",
      "unicorn/prefer-structured-clone": "off",
      "prefer-object-has-own": "off",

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
      ...cloudflareLint.ignorePatterns,
      "**/dist/**",
      "coverage/**",
      "out/**",
      // tools/musescore-api-types-generator の生成物。手で直さず生成元を直す
      "packages/musescore-plugin-kit/src/api/generated/**",
    ],
    overrides: [
      {
        // 生成した列挙型の名前を、手で書いた厳しい型で上書きして出している。
        files: ["packages/musescore-plugin-kit/src/api/index.ts"],
        rules: { "import/export": "off" },
      },
      {
        // 端末で走らせる道具は、標準出力が利用者への口。
        files: ["**/scripts/**", "scripts/**", "tools/**", "apps/cli/**", "apps/plugin/qjs/**"],
        rules: { "no-console": "off" },
      },
      {
        // 使う所だけを持つ偽物は型が緩い。検証を包んだ関数の中の expect も許す。
        files: ["**/tests/**", "tools/bench/**"],
        rules: {
          "typescript/no-non-null-assertion": "off",
          "typescript/no-unsafe-argument": "off",
          "typescript/no-unsafe-assignment": "off",
          "typescript/no-unsafe-call": "off",
          "typescript/no-unsafe-member-access": "off",
          "typescript/no-unsafe-return": "off",
          "vitest/no-conditional-expect": "off",
          "vitest/no-standalone-expect": "off",
          "vitest/valid-title": "off",
          "react-hooks/rules-of-hooks": "off",
        },
      },
      {
        // cf が型を読む entrypoint、shadcn の生成物、drizzle のスキーマは名前空間で渡す形が決まっている。
        files: [
          "**/cloudflare.config.ts",
          "apps/web/src/components/ui/**",
          "**/scripts/**",
          "scripts/**",
          "apps/plugin/qjs/**",
        ],
        rules: { "import/no-namespace": "off" },
      },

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
