## Step 1 · Two answers a program cannot read

**One sentence.** A program that expects JSON cannot use two of these three model answers, so the next step constrains token choices before sampling.

### On the stage

- JSON is a text format with named fields such as `"ok"`. A parser is the program that reads that structure.
- The target `{"ok":true}` passes the parser. `{"ok":tru}` is not valid JSON. `{"ok":true} sure!` adds trailing non-JSON text.
- The three outputs are constructed teaching inputs. Two fail, but this is not a measured model failure rate.
- The phases check one output at a time, then count the two failures.

### Formula and symbols

$$N_{bad}=N_{malformed}+N_{trailing}=1+1=2$$

| Symbol | Meaning | Source |
|---|---|---|
| $N_{bad}$ | Outputs rejected by the strict JSON parser | The three constructed cards |
| $N_{malformed}$ | Output with invalid JSON syntax | `{"ok":tru}` |
| $N_{trailing}$ | Output with valid JSON followed by extra prose | `{"ok":true} sure!` |

### The numbers on the stage

| Output | Parser result | Reason |
|---|---|---|
| `{"ok":true}` | Accept | Matches the intended JSON value |
| `{"ok":tru}` | Reject | `tru` is not a JSON literal |
| `{"ok":true} sure!` | Reject | Extra text follows the JSON value |

Thus $N_{bad}=2$ out of $N_{total}=3$. The fraction $2/3$ describes only these constructed cards and is not a model benchmark.

### Scope

This step shows a parsing problem, not a semantic error. A valid JSON value can still contain a false fact. Grammar expressiveness, schema validation and application-level correctness are **not expanded in this deep dive**.

### Next

Step 2 masks invalid vocabulary entries before the sampler chooses the next token, and counts the naive full-vocabulary work.

Sources: `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/constraint-decoding/readme.md:6-20`; `mlc-ai/xgrammar@e8c7448bd3bec1286fce0a7085535f0e2d6c3e97`, `docs/start/constrained_decoding.md:5-9`.

## Step 2 · Mask first, then sample

**One sentence.** Setting invalid logits to $-\infty$ gives them zero probability after softmax, while the naive approach checks every vocabulary entry at every generated token.

### On the stage

- After the prefix `{"ok":`, the toy rule accepts `true` and `false`. The other four toy tokens are invalid.
- The finite logits are constructed. Invalid entries change to $-\infty$ before sampling; their probability becomes zero.
- The two valid logits are both zero, so each valid token has probability $1/2$ after masking.
- The next phase reveals one constructed sampling outcome: the sampler picks true. The mask does not choose for the sampler; it only leaves `true` and `false` available.
- The source article's Llama-3 example has 128,000 vocabulary entries. Four generated tokens require $4\times128,000=512,000$ naive checks.
- The phone layout keeps the six rows, the sampling result and the naive cost. It omits only the repeated next-step line.

### Formula and symbols

$$p_i=\frac{e^{z_i}}{\sum_j e^{z_j}},\qquad z_i=-\infty\implies p_i=0$$

$$C_{naive}=V\times T=128,000\times4=512,000$$

| Symbol | Meaning | Source |
|---|---|---|
| $z_i$ | The model's score for token $i$ after masking | Constructed toy values and `masked_fill_` |
| $p_i$ | Probability after softmax | Sampling stage, which picks one token |
| $V$ | Number of token choices in the vocabulary | Source article's 128,000-token example |
| $T$ | Generated token count | Four for this cost example |
| $C_{naive}$ | Full-vocabulary checks before optimization | $V\times T$ |

### The numbers on the stage

| Token | Logit before | Logit after | Probability after |
|---|---:|---:|---:|
| `true` | 0 | 0 | $1/2$ |
| `false` | 0 | 0 | $1/2$ |
| `tru`, `Paris`, `}`, `"` | 4, 3, 2, 1 | $-\infty$ | 0 |

The implementation applies a bit mask to the full logits with `masked_fill_(bit_masks == 0, float("-inf"))`. It does not first create a short candidate list and then edit those probabilities. Softmax and sampling happen after the grammar mask.

### Scope

The 512,000 count measures naive checks, not elapsed time or XGrammar's optimized work. Tokenization of a real JSON string and partial-token cases are **not expanded in this deep dive**.

### Next

Step 3 maps three optimizations: cache local decisions, retain parent parsing state, and overlap independent CPU and GPU work.

Sources: `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/constraint-decoding/readme.md:12-22`; `mlc-ai/xgrammar@e8c7448bd3bec1286fce0a7085535f0e2d6c3e97`, `docs/start/constrained_decoding.md:5-9`, `python/xgrammar/kernels/apply_token_bitmask_inplace_torch.py:6-20`; `sgl-project/sglang@0dcc48f9fbba47e316cc5e78fe8847a039b87761`, `python/sglang/srt/layers/sampler.py:262-290`.

## Step 3 · A map of three optimizations

**One sentence.** Caching, parent-state matching and overlap address different costs, so the chapter presents them as complementary mechanisms rather than interchangeable backends.

### On the stage

- **Cache** precomputes token decisions that do not need parent context, moving work from decode time to grammar compilation.
- **Parent state** retains parsing history for tokens such as `)` whose validity depends on earlier input.
- **Overlap** schedules independent CPU mask generation beside GPU forward work.
- The first two mechanisms split kinds of token checks. The third changes when independent work runs.

### Formula and symbols

$$\mathcal O=\{C,P,V\}$$

| Symbol | Meaning | Source |
|---|---|---|
| $C$ | Adaptive token-mask cache | Steps 4–5 and XGrammar `CompiledGrammar` |
| $P$ | Parent parsing state | Step 6 and current Earley parser state |
| $V$ | CPU/GPU overlap | Step 7 and XGrammar engine integration |
| $\mathcal O$ | The three mechanisms covered in this chapter | The map on the stage |

### The numbers on the stage

| Place in map | Mechanism | Cost it addresses | Chapter step |
|---|---|---|---|
| 1 of 3 | Cache | Repeated local token decisions | Steps 4–5 |
| 2 of 3 | Parent state | Context-dependent validity | Step 6 |
| 3 of 3 | Overlap | Exposed independent waiting | Step 7 |

This is a mechanism map, not a performance ranking. No numeric speedup follows from having three entries.

### Scope

Grammar inlining, equivalent-state merging, persistent-stack history and speculative rollback are **not expanded in this deep dive**. Step 6 explicitly separates the current Earley-based matcher from the old persistent-stack description.

### Next

Step 4 opens 1 of 3: the adaptive token-mask cache and the decisions it can reuse.

Sources: `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `sglang/constraint-decoding/readme.md:24-74`; `mlc-ai/xgrammar@e8c7448bd3bec1286fce0a7085535f0e2d6c3e97`, `docs/start/workflow_of_xgrammar.md:65-87`, `docs/using_xgrammar/engine_integration.md:28-50`.

## Step 4 · 1 of 3: Reuse local token decisions

**One sentence.** The adaptive token-mask cache stores accepted and rejected entries for a parser state, leaving only uncertain entries for runtime matching.

### On the stage

- This is a new toy rule at `ParserState = bool_value`, not the same six-row picture as Step 2.
- The cache accepts `true` and `false`, and rejects `tru`, `Paris`, `}` and `)`. Those six decisions need no parent history in this constructed state.
- `true}` can finish `true` and leave `}` for a parent rule, so it is uncertain and goes to the runtime matcher. `)` has no accepted prefix in `bool_value`, so this state rejects it.
- The phases reveal accepted, rejected and uncertain entries before counting six cached decisions and one runtime check.

### Formula and symbols

$$V=A\cup R\cup U,\qquad |A|+|R|+|U|=2+4+1=7$$

| Symbol | Meaning | Source |
|---|---|---|
| $A$ | Accepted tokenizer entries | `adaptive_token_mask_cache` |
| $R$ | Rejected tokenizer entries | `adaptive_token_mask_cache` |
| $U$ | Uncertain entries requiring parent information | Runtime matcher |
| $V$ | This step's seven toy vocabulary entries | Constructed example |

### The numbers on the stage

| Class | Toy entries | Where the decision happens |
|---|---|---|
| Accepted | `true`, `false` | Cache |
| Rejected | `tru`, `Paris`, `}`, `)` | Cache |
| Uncertain | `true}` | Runtime matcher with parent state |

Current XGrammar classifies whole tokenizer tokens, not only canonical strings. An uncertain token has a non-rejected prefix that reaches the end of the current rule and leaves a suffix for a parent rule. `true}` fits that boundary; `)` does not. `CompiledGrammar` owns the cache by parser state. Accepted entries can be copied directly into the result bitset; uncertain entries still go through matching.

### Scope

The stage shows an eager-cache example, and Step 5 shows the optional on-demand path. Cache size, real tokenizer coverage and any speedup are not measured.

### Next

Step 5 stays with 1 of 3: dynamic compilation builds a missing mask once, and a second matcher waits for it.

Sources: `mlc-ai/xgrammar@e8c7448bd3bec1286fce0a7085535f0e2d6c3e97`, `cpp/compiled_grammar_impl.h:37-47,146-162`, `cpp/grammar_compiler.cc:1263-1273,1285-1335`, `cpp/grammar_matcher.cc:371-402,1988-2005,2060-2075`.

## Step 5 · 1 of 3: Build a missing mask once

**One sentence.** The default reports an error for the same missing mask that optional dynamic compilation builds once and shares with two matchers.

### On the stage

- The first phase keeps the XGrammar default, `enable_dynamic_compilation = false`. Both matchers look up the same empty `bool_value` cache and get an error; no mask is built.
- The next phase changes only the option to `true`. The layout, parser state and two callers stay the same, but now a missing entry can be constructed on first use.
- A publishes one pending record and constructs the mask. B finds that pending record and waits instead of starting a second build.
- The stored mask keeps Step 4's classification: two accepted, four rejected and one uncertain entry, seven entries in total.
- A reuses the mask it built, then B wakes and reuses it. These events complete the first build; neither is a later cache hit.
- Both matchers then make a second lookup. The existing entry produces a HIT and the same mask without another build. A cache hit supplies a mask; it does not select a token. Step 2 shows the sampler making that separate choice.
- Red marks the default lookup error. Orange marks the enabled build, and blue marks the stored mask.

### Formula and symbols

$$N_{build}^{false}=0,\qquad N_{build}^{true}=1,\qquad N_{hit}^{true}=2,\qquad |E|=|A|+|R|+|U|=2+4+1=7$$

| Symbol | Meaning | Source |
|---|---|---|
| $N_{build}^{false}$ | Constructions before the default lookup error | Phase 0, with no pending record |
| $N_{build}^{true}$ | Constructions shared by the two enabled callers | The pending record and final counter |
| $N_{hit}^{true}$ | Later lookups that find the existing entry | One second lookup by each matcher |
| $E$ | The seven toy vocabulary entries in the stored mask | Step 4's constructed `bool_value` example |
| $A$ | Two accepted entries | Step 4's `true` and `false` |
| $R$ | Four rejected entries | Step 4's `tru`, `Paris`, `}` and `)` |
| $U$ | One uncertain entry | Step 4's `true}` |

### The numbers on the stage

| Phase | Matcher A | Matcher B | Option, cache and build count |
|---|---|---|---|
| 0 | `MISS → ERROR` | `MISS → ERROR` | Default `false` · 0 builds |
| 1 | `MISS → BUILD` | Needs the same mask | Enabled `true` · pending build 1 |
| 2 | Building | `PENDING → WAIT` | Pending · build 1 |
| 3 | Building | Waiting | Stored · $2+4+1=7$ |
| 4 | Reusing the stored mask | Waiting | Stored · no rebuild |
| 5 | Reusing the stored mask | `WAKE → REUSE` | Stored · no rebuild |
| 6 | `CALL 2 · LOOKUP → HIT` | `CALL 2 · LOOKUP → HIT` | Existing entry · no rebuild |
| 7 | Reusing the stored mask | Reusing the stored mask | $N_{build}^{true}=1$, $N_{hit}^{true}=2$ |

The default and enabled runs use the same two callers and the same empty cache. Only the option changes. Both enabled callers receive the stored mask, and the uncertain `true}` entry remains uncertain. The second lookup is the cache hit; building and waiting are earlier events. No phase selects a token.

### Source boundary · not drawn on the stage

With dynamic compilation disabled, `GetAdaptiveTokenMask` requires an existing entry and fails its check on a miss at `grammar_compiler.cc:1033-1037`. With it enabled, the same function delegates a miss at `:1044`. The first caller publishes `PendingMask` at `:1055-1077`, and a later caller waits on it at `:1060-1073`. The builder inserts the mask, marks the pending record done and notifies waiters at `:1097-1129`. The compiler's early return at `:1263-1267` skips eager adaptive-mask construction. `include/xgrammar/compiler.h:66-74` defines the option and its `false` default.

### Scope

The stage shows the default lookup error and a successful enabled build. Failures after an enabled build starts, their propagation, cache-key normalization, the cross-grammar rule-level cache and queue timings are **not expanded in this deep dive**. The stage makes no SGLang-default or speedup claim.

### Next

Step 6 opens 2 of 3 with a separate balanced-parentheses rule, showing why uncertain entries need parent state.

Sources: `mlc-ai/xgrammar@e8c7448bd3bec1286fce0a7085535f0e2d6c3e97`, `include/xgrammar/compiler.h:66-74`, `cpp/compiled_grammar_impl.h:157-177`, `cpp/grammar_compiler.cc:1032-1044,1055-1129,1243-1269`.

## Step 6 · 2 of 3: Parent state decides `)`

**One sentence.** A closing parenthesis is valid only when the retained parsing history contains an unmatched opener.

### On the stage

- The toy rule balances parentheses. The prefix contains the characters accepted so far, and $u$ counts the `(` characters still waiting for a partner.
- Record A follows nested input. Record B is an independent record for `()`; it does not share A's history.
- Each phase accepts one character and updates the same record in place. Phases 1–4 update only A, then phases 5–6 update only B.
- A blue border accepts `)` as the next token. A red border rejects it. The two swatches above the records state the same rule.
- The path inside each record remains visible at the end, including A's `empty → ( → (( → (() → (())` and B's `empty → ( → ()`.

### Formula and symbols

$$u=\text{number of unmatched `(`},\qquad \operatorname{valid}())\iff u>0$$

$$\text{accept `(`}\implies u\leftarrow u+1,\qquad \text{accept `)`}\implies u\leftarrow u-1$$

| Symbol | Meaning | Source |
|---|---|---|
| $u$ | Unmatched opening-parenthesis count in this record | Constructed view of parent parsing history |
| $\operatorname{valid}())$ | Whether `)` may be the next token | Parent-state check |
| `(`, `)` | Opening and closing delimiter tokens | Toy balanced-parentheses rule |

### The numbers on the stage

| Record and phase | Last character | Accepted prefix | $u$ after the update | Next `)` |
|---|---|---|---:|---|
| A, phase 0 | start | empty | 0 | Reject |
| A, phase 1 | `(` | `(` | 1 | Accept |
| A, phase 2 | `(` | `((` | 2 | Accept |
| A, phase 3 | `)` | `(()` | 1 | Accept |
| A, phase 4 | `)` | `(())` | 0 | Reject |
| B, phases 0–4 | start | empty | 0 | Reject |
| B, phase 5 | `(` | `(` | 1 | Accept |
| B, phase 6 | `)` | `()` | 0 | Reject |

Thus A follows `empty,u=0,reject → (,u=1,accept → ((,u=2,accept → ((),u=1,accept → (()),u=0,reject`. B reaches the same $u=0$ through a different, independent path.

Accepting `)` means it is legal as the next token, not that the whole string is complete. Current XGrammar's uncertain entries require parent `ParserState` information. Parsing equality retains rule-start history even though the adaptive cache key can reuse local mask decisions across parent contexts.

### Current-implementation boundary

The current matcher is Earley-based. The source file labels the persistent-stack tree as an old description, so this chapter does not present `PersistentExecutionStack` as the current mechanism. Rollback, fork and draft-tree traversal are **not expanded in this deep dive**.

### Next

Step 7 opens 3 of 3: generating the next CPU mask beside GPU forward work, then meeting again before apply and sampling.

Sources: `mlc-ai/xgrammar@e8c7448bd3bec1286fce0a7085535f0e2d6c3e97`, `cpp/compiled_grammar_impl.h:37-47`, `cpp/earley_parser.h:177-217,310-349`, `cpp/grammar_matcher.cc:371-402,466-478`, `tests/python/test_grammar_matcher_ebnf.py:473-484`.

## Step 7 · 3 of 3: Overlap independent work

**One sentence.** Once the previous token is accepted, the next grammar mask can be computed beside the GPU forward pass because it does not need that pass's logits.

### On the stage

- The previous accepted token advances the retained parser state. That state determines the next mask; the current logits do not.
- $G$ is GPU forward, $M$ is CPU mask generation, $A$ is transfer/apply, and $S$ is sample/accept.
- The serial timeline waits for $G$, then runs $M$, $A$ and $S$: $8+5+1+1=15$ constructed milliseconds.
- One red playhead marks the constructed time on the overlapped timeline. $G$ and $M$ start together; $M$ finishes at 5 ms while $G$ continues to 8 ms.
- Apply waits for both inputs, runs from 8 to 9 ms, and then sampling and matcher acceptance run from 9 to 10 ms. The final phase retains this causal chain for reduced motion.
- Both timelines use the same millisecond scale and the same four operations. The phone layout keeps those records and timings but omits the repeated parser-state arrow and next-step prompt.

### Formula and symbols

$$T_{serial}=G+M+A+S=8+5+1+1=15\ \mathrm{ms}$$

$$T_{overlap}=\max(G,M)+A+S=\max(8,5)+1+1=10\ \mathrm{ms}$$

| Symbol | Meaning | Source |
|---|---|---|
| $G$ | GPU forward producing current logits | XGrammar integration guide |
| $M$ | CPU generation of the next token mask | Matcher state after previous acceptance |
| $A$ | Transfer and apply mask to logits | Integration dependency |
| $S$ | Sample and accept a token | Advances matcher state |

### The numbers on the stage

| Timeline | Computation | Constructed total |
|---|---|---:|
| Serial | $8+5+1+1$ | 15 ms |
| Overlap | $\max(8,5)+1+1$ | 10 ms |

The overlap hides five milliseconds of CPU mask work in this idealized example. It does not remove $M$, $A$ or $S$, and apply cannot start until both inputs are ready.

### Scope

These are constructed durations using XGrammar's integration pattern, not measured SGLang timings. The figure does not claim that every ordinary SGLang decode overlaps this work in the same way. Compilation/prefill overlap and speculative-verify scheduling are **not expanded in this deep dive**.

### Next

Step 8 increases the mask duration beyond GPU forward to show which waiting overlap cannot remove.

Sources: `mlc-ai/xgrammar@e8c7448bd3bec1286fce0a7085535f0e2d6c3e97`, `docs/using_xgrammar/engine_integration.md:28-67`.

## Step 8 · Overlap cannot hide the excess

**One sentence.** When CPU mask generation takes longer than GPU forward, the excess CPU time remains exposed before apply can start.

### On the stage

- The four operations stay in place, but $M$ increases from 5 to 12 constructed milliseconds while $G=8$, $A=1$ and $S=1$ stay fixed.
- Serial time is now $8+12+1+1=22$ ms. Overlap time is $\max(8,12)+1+1=14$ ms.
- One red playhead drives the same operation records. $G$ finishes at 8 ms while $M$ continues to 12 ms. Apply shows `mask not ready` from 8–12 ms, runs from 12–13 ms, and then $S$ runs from 13–14 ms.
- The exposed region grows with the playhead: $8-8=0$, $10-8=2$, then $12-8=4$ ms. The final and reduced-motion views retain the waiting reason and full causal chain.
- The phone layout keeps the same states, timings and formulas. It omits the repeated source footnote and closing statement; the serial and overlap totals remain in their section headers.

### Formula and symbols

$$T_{serial}=8+12+1+1=22\ \mathrm{ms}$$

$$T_{overlap}=\max(8,12)+1+1=14\ \mathrm{ms}$$

$$T_{exposed}=M-G=12-8=4\ \mathrm{ms},\qquad M>G$$

| Symbol | Meaning | Source |
|---|---|---|
| $M$ | Longer CPU mask generation | Constructed as 12 ms for this boundary case |
| $G$ | GPU forward | Held at 8 ms from Step 7 |
| $T_{exposed}$ | Mask time left after GPU forward ends | $M-G$ when $M>G$ |
| $A,S$ | Apply, then sample and accept | Still wait for the mask endpoint |

### The numbers on the stage

| Quantity | Computation | Result |
|---|---|---:|
| Serial total | $8+12+1+1$ | 22 ms |
| Overlap total | $\max(8,12)+1+1$ | 14 ms |
| Overlapped mask work | $\min(8,12)$ | 8 ms |
| Exposed mask work | $12-8$ | 4 ms |

Overlap hides eight milliseconds of mask work, not all twelve. It preserves the dependency that apply needs both inputs. Different $G$ and $M$ values change the exposed amount, so the 14 ms total is not a general speedup.

### Scope

This is a constructed boundary example, not a benchmark or production recommendation. Compilation queues, asynchronous GPU timing and speculative-verify scheduling are **not expanded in this deep dive**.

### Next

The chapter closes on the dependency map: cache local decisions, retain parent state, overlap independent work, and still wait at apply. No next chapter question is introduced.

Sources: `mlc-ai/xgrammar@e8c7448bd3bec1286fce0a7085535f0e2d6c3e97`, `docs/using_xgrammar/engine_integration.md:44-67`.
