# Voxt Ch.17 Step 6 — human visual review and real child cold read (UNRUN)

Status: **UNRUN**. This lane has no image input and no real child reader. The
`qwen2.5vl:7b` answers in `voxt17-step6-visual/read.json` are a proxy only; they
supplied no visual pass. Do not mark Step 6 complete or report 12/12 until a
human fills this sheet.

## Images (current wording)

- `.bot/out/voxt17-step6-visual/en-1440-p2.png` / `-p4.png`
- `.bot/out/voxt17-step6-visual/zh-1440-p2.png` / `-p4.png`
- `.bot/out/voxt17-step6-visual/zh-390-p2.png` / `-p4.png`

Phase 2 = the answer is rejected; phase 4 = after the Strict retry. The six
PNGs are committed here. To regenerate them after a wording change, run a dev
server and `BASE=http://localhost:4329/learning-sglang node scripts/voxt17-step6-visual.mjs`
(the screenshots and `read.json` land under `.bot/out/voxt17-step6-visual/`). Each phase
lasts 900 ms, then a 2200 ms rest and restart.

## R6 / visual items #4 and #5

For each viewport, compare p2 and p4 and answer:

- [ ] R6: only the mechanism object changes per phase; the red focus frame
      (`--eos`) sits on the answer card at p2 and on the retry strip at p4; the
      change is slow enough to follow; nothing clips.
- [ ] #4: with the caption covered, the picture alone says (a) the answer came
      back equal to the source, (b) that is rejected, (c) Strict asks again,
      (d) the retry answer is `明天见` and is accepted.
- [ ] #4 signs: the second sign says the whole source beside the translation,
      with a bracketed name like 谷歌（Google） exempt.
- [ ] #4 tags: the third area says tags are not a sign; a normal translation
      inside is accepted, while an echo inside still retries.
- [ ] #5: at p2 the rejected answer/status and the moving focus both use red
      (`--eos`); the retry strip at p4 uses blue (`--accent`); grey stays
      footnote. Because red carries two meanings at p2, #5 is at most 1 until
      the focus colour is separated from rejection.

Record per viewport: `R6 / #4 / #5` = 0, 1, 2, or unrun, with the reason.

## Real child cold read (EVAL §0/§3)

Show only Step 6 (caption plus the two phase states) to a child who has read the
earlier chapters and no code. Ask, and record the answer verbatim:

1. "用一句话说这一步在做什么。" Expected: Translate uses the same route with a
   target language; an answer that looks untranslated is asked again more
   firmly.
2. "哪些情况算看着没译？" Expected: same as the source; whole source beside the
   translation without brackets; mostly the wrong script. A bracketed kept name
   does not count. Tags alone are not a sign.
3. "答案外面有〈指令〉标签，里面是正常译文，要再问吗？" Expected: no.
4. "标签里又是原文又是译文（see you tomorrow 明天见），要再问吗？" Expected:
   yes.
5. "从 PHASE 2 到 PHASE 4 变了什么？" Expected: answer `see you tomorrow`
   (rejected, red) -> `明天见` (translated, not red); then Strict and keep-first
   on failure.
6. "哪个词、框或数字还不懂？" Every answer must point to this step or an
   earlier one.

Result: **UNRUN**. Holes: **unknown until run**.

## Fill-in

| Check | en 1440 | zh 1440 | zh 390 | Notes |
|---|---|---|---|---|
| R6 | unrun | unrun | unrun | |
| #4 | unrun | unrun | unrun | |
| #5 | unrun | unrun | unrun | |
| child Q1–Q6 | unrun | — | — | |

Reviewer/date:
