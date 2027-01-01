---
"@score-linter/plugin": patch
"@score-linter/cli": patch
"@score-linter/web": patch
---

ルールが見る楽譜の形を作り直しました。指摘の内容はほぼ変わりません。変わるのは次の 2 つです。

- 1 小節目の途中のテンポ変更に複縦線が無いという指摘が、存在しない 0 小節目ではなく 1 小節目に付きます
- スナップショットと `--dump-score` の注記は、`scope` の代わりに `staff`（譜表の番号。楽譜全体なら null）を持ちます
