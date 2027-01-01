---
"@score-linter/plugin": patch
"@score-linter/cli": patch
"@score-linter/web": patch
---

テンポ表記が最上段以外の譜表に付いているときの検査を直しました。

- 冒頭のテンポ表記が 2 段目以降にあるとき、`opening-tempo` が「冒頭にテンポ表記がありません」と誤って指摘しなくなります
- `tempo-barline` と `duplicate-tempo` も、2 段目以降のテンポ表記を見るようになります。パートごとに同じ表記を書いた楽譜では、1 つの表記として扱います
