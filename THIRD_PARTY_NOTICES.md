# Third-party notices

## Obsidian Lexis (Heptazero)

- Upstream repository: https://github.com/Heptazero/obsidian-lexis
- Upstream revision audited for selective reuse: `cccb232827b42340fa00ada846e2e0c89d27b40a`
- License: MIT; see `LICENSE-Obsidian-Lexis.txt` for the full upstream license text.
- Any copied or substantially derived files must retain the copyright and license notice. Each such file should include a short provenance header and a record in this document describing the upstream path and local changes.

No upstream code is considered incorporated until its provenance is listed here.

## Selectively ported code

- `src/ui/reading/reader-hover.ts` and `src/ui/reading/reader-frame-geometry.ts` are adapted from upstream `src/reader-hover.ts` and `src/reader-frame-geometry.ts` at `cccb232827b42340fa00ada846e2e0c89d27b40a`.
- Adaptation: renamed Lexis-specific DOM data keys to Moûsa keys; retained the small timer/iframe geometry utilities for use by the future hover-card adapter. Greek matching and entry data are not included.

- `styles.css`：波浪线由上述版本的 `styles.css` 和 `src/highlight-engine.ts` 移植，使用当前主题强调色。

- `src/ui/reading/selection-position.ts`：从同一版本 `src/selection-pill-position.ts` 选取浮动栏居中、视口限制和翻转定位算法，省略配置项解析。
