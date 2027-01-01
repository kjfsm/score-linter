---
"@score-linter/plugin": patch
"@score-linter/cli": patch
"@score-linter/web": patch
---

アーティキュレーションの種類を、MuseScore と MusicXML のどちらから読んでも同じ名前にしました。スナップショットと `--dump-score` の `articulations` の値が変わります。英語版の MuseScore で、スタッカートなどの上下の配置が違うだけで食い違いと指摘していたのも直ります。
