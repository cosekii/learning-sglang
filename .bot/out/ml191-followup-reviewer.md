# ML-191 follow-up reviewer archive · author material, not coordinator verdict

- Scope: the follow-up fixes for distinct cached/current labels, visible cache reads, jargon and report accuracy.
- Reviewer: `general` subagent, resumed task `ses_d84cb3baeffeWv5jALzggo0fMY`.
- Result: **GO for the follow-up package; ML-191 stays open**. No remaining scoped blockers.
- Stage scores: readability **12/12**; original twelve items **24/24**; content holes **0**; final display holes **0 in saved DOM text and geometry**.
- Label fix: Step 2 phone and Step 3 use cached `p0,p1` and current-block `b0,b1,b2,b3`, with exact DOM assertions.
- Cache-read fix: every direct entry shows two cache highlights and one marker at forward starts `[1,1]/[1]` and `[2,2]/[2]`. The rectangle clears and rebuilds through 6, 12, 18 and 24 cells. The reviewer judged **M=1 justified**.
- Jargon fix: `paged pool` became `KV cache`; schedule names moved into the deep dive, which also glosses the cache's pages.
- Transcript fix: `walk()` now calls `shown(el)`, and `shown()` checks the SVG root. `READ CACHED KV` is absent from the final transcript but present in 24 phase states. Two runs produced SHA-256 `2a58effac63466fd10d9361106bd49ce45e6b016a65f7837f55676297868d1ef`.
- Evidence: 21 unique entries, 117 states including 3 reduced states, 8 deep states, 96/96 visible transitions, `failures=[]`.
- Provenance: the earlier 115-state GO is marked pre-follow-up and does not support this follow-up.
- Limits: the reviewer used current files and read-only hash/JSON checks. It did not rerun the write-producing audit or transcript runs, inspect PNGs, or perform real-child cold reads.

This file records author-side review material. It does not close ML-191 and does not replace coordinator review.
