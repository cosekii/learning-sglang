## Step 1 · Ten new tokens, but only seven train

**One sentence.** A user asks for `2 + 2`, the assistant calls a calculator, the tool returns `4`, and the follow-up assistant answers; only the two assistant messages enter loss.

### On the stage

- One constructed rollout shows `user → assistant → tool → assistant`: `What is 2 + 2?`, `Think, then call calculator`, `calculator: 4`, and `The answer is 4.`
- `U0 U1` are the user's prompt IDs. Inside the first assistant, `R0 R1` mark reasoning, meaning the model's scratch work, and `A0 A1 A2` mark the calculator call.
- `T0 T1 T2` belong to the tool result. `B0 B1` belong to the follow-up assistant.
- The flattened response excludes the user's prompt IDs: `R0 R1 A0 A1 A2 T0 T1 T2 B0 B1`, ten IDs in total. Blue marks assistant IDs and orange marks tool IDs.
- The loss row contains seven 1s under assistant IDs and three 0s under tool IDs. Loss 1 means learn from that token; loss 0 means keep it as context without learning from it.

### Formula and symbols

$$N=N_A+N_T=7+3=10$$
$$m_j=\begin{cases}1&\text{token }j\text{ belongs to an assistant message}\\0&\text{token }j\text{ belongs to a tool message}\end{cases}$$

| Symbol | Meaning | Source |
|---|---|---|
| $N$ | New response tokens after the user prompt | Ten symbolic response IDs on stage |
| $N_A$ | Assistant tokens | $2+3+2=7$ |
| $N_T$ | Tool tokens | 3 |
| $m_j$ | Loss mask at response position $j$ | Assistant 1, tool 0 |

### The numbers on the stage

| Message | IDs | Count | Loss |
|---|---|---:|---:|
| First assistant | `R0 R1 A0 A1 A2` | 5 | `1 1 1 1 1` |
| Tool | `T0 T1 T2` | 3 | `0 0 0` |
| Follow-up assistant | `B0 B1` | 2 | `1 1` |
| Total response | Ten IDs | 10 | Seven 1s, three 0s |

The user's `U0 U1` stay in the prompt, so $N$ does not count them. The model learns from its seven assistant tokens. The three tool tokens remain in the input context with loss mask 0.

### Source boundary

The dialogue and IDs form one constructed example. The IDs are symbols, not output from a tokenizer run. Reasoning IDs remain visible because later steps examine templates that remove old reasoning. Padding and `position_ids` belong to Ch. 23 and are not repeated here.

### Next

Step 2 shows why tokenizing separate pieces can change the IDs at a text join, even when the decoded text is unchanged.

Sources: `verl-project/verl@16662ceff4c90c0893dd2d249965bed94f2a5e1a`, `docs/sglang_multiturn/multiturn.rst:43-53` for the missing role alignment; `verl/workers/rollout/schemas.py:134-141,153-171` for assistant and tool mask assignment; `Awesome-ML-SYS-Tutorial/rlhf/verl/multi-turn/fast_tokenization/multiturn_tokenization_and_masking_ZH.md:97-114` for learning only from assistant responses in a multi-turn rollout.

## Step 2 · One text join, two different ID lists

**One sentence.** One `encode` call produces 271 at the two-newline join, while two separate calls produce 198 on each side of their boundary.

### On the stage

- `prefix` is the text before the join, `1 + 1 = 2\n`. `suffix` is the text after it, `\n</tool_response>`. Together they form `1 + 1 = 2\n\n</tool_response>`, the documented newline pair after `2`.
- The one-call panel evaluates `encode(prefix + suffix)`. The tokenizer sees both newlines in one call and returns `271` at that join.
- The two-call panel evaluates `encode(prefix) ++ encode(suffix)`. Each call sees one newline and returns `198`, shown as `198 | 198` at the boundary.
- `++` concatenates the two ID lists. The vertical bar marks the call boundary and is not another token ID.
- Both routes decode to the same two newlines. The call boundary changes token identity, not the text.

### Formula and symbols

$$\operatorname{encode}(p+s)\rightarrow\ldots,271,\ldots$$
$$\operatorname{encode}(p)\mathbin{+\!\!\!+}\operatorname{encode}(s)\rightarrow\ldots,198\mid198,\ldots$$

| Symbol | Meaning | Source |
|---|---|---|
| $p$ | Prefix, the text before the join | First line on stage |
| $s$ | Suffix, the text after the join | Second line on stage |
| $\operatorname{encode}$ | Turn text into token IDs | The tokenizer in the documented example |
| $\mathbin{+\!\!\!+}$ | Concatenate two ID lists after separate calls | Two-call panel |
| $\mid$ | Mark the call boundary between the two 198 IDs | Two-call panel; not a token ID |
| 271 | One ID for the two-newline sequence in this example | Source article |
| 198 | ID for one newline in this example | Source article |

### The numbers on the stage

| Route | Where the calls split | IDs at the join | Decoded text |
|---|---|---|---|
| `encode(prefix + suffix)` | No call splits the two newlines | `271` | Two newlines |
| `encode(prefix) ++ encode(suffix)` | One newline in each call | `198, 198` | The same two newlines |

The prefix ends with one newline and the suffix starts with another. Separate calls preserve those as two 198 entries. Joining the ID lists does not run the tokenizer again across their shared text.

### Source boundary

This is the article's Qwen example, not a tokenizer run performed for this chapter. The stage isolates its newline case. It does not claim that every model assigns these IDs or that separate tokenization always changes the result. The number 271 is another token ID, not a merge rank or the sum of 198 and 198.

### Next

Step 3 renders the conversation before and after one new message, then takes only the added suffix and its role mask.

Sources: `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `rlhf/verl/multi-turn/fast_tokenization/multiturn_tokenization_and_masking_ZH.md:189-205`.

## Step 3 · Slice text first, then encode the delta

**One sentence.** Delta tokenization renders the messages before and after one addition, slices out the new characters, then encodes that suffix and assigns its role mask.

### On the stage

- `template` turns a message list into text. The constructed text labels each role directly as `user:`, `assistant:`, or `tool:`. The schematic uses `⏎` to show one newline. Step 2's `|` still marks an encode-call boundary.
- `prev = template(messages[:i])` produces the concrete schematic text `user:2+2?⏎assistant:Call calc` before the tool message arrives.
- `curr = template(messages[:i+1])` produces `user:2+2?⏎assistant:Call calc⏎tool:4`. The old text stays unchanged and the tool suffix is appended.
- `len(prev) = 29` counts characters, not tokens. Therefore `curr[29:]` is the text suffix `⏎tool:4`, not a token-ID slice.
- Only after that text slice does `encode(delta)` map the suffix to the chapter's symbolic IDs `T0 T1 T2`, with tool loss mask `0 0 0`.
- Repeating the same steps for the next assistant suffix `⏎assistant:The answer is 4.` gives symbolic IDs `B0 B1` and loss mask `1 1`.

### Formula and symbols

$$C_{i-1}=\operatorname{template}(messages[:i]),\qquad C_i=\operatorname{template}(messages[:i+1])$$
$$\Delta_i=C_i[\lvert C_{i-1}\rvert:],\qquad ids_i=\operatorname{encode}(\Delta_i)$$

| Symbol | Meaning | Source |
|---|---|---|
| $C_{i-1}$ | Formatted text before message $i$ | Concrete `prev` string on stage |
| $C_i$ | Formatted text after message $i$ | Concrete `curr` string on stage |
| $\Delta_i$ | New formatted text suffix | `curr[len(prev):]` |
| $ids_i$ | Token IDs produced after slicing | `encode(delta)` |
| $\lvert C_{i-1}\rvert$ | Character offset into the formatted string | `len(prev) = 29`; not a token count |

### The numbers on the stage

| Operation | Concrete result | Consumer |
|---|---|---|
| Measure `prev` | `len(prev) = 29` characters | Start of the text slice |
| Slice `curr` | `curr[29:] = "⏎tool:4"` | Input to `encode` |
| Encode the tool delta | `T0 T1 T2` | Training record; all three have loss 0 |
| Encode the next assistant delta | `B0 B1` | Training record; both have loss 1 |

The number 29 comes from the visible `prev` string's character length. It cannot be used as an index into `T0 T1 T2` or any other ID list. The two ID rows are symbolic labels for the role-alignment mechanism, not numeric output from a tokenizer run.

### Source boundary

The formatted strings and symbolic IDs are constructed. The source performs `encode(curr[len(prev):])`; this slide separates that expression into its text slice and subsequent encode call so the two index types cannot be confused. This is the first delta idea, not a claim that it handles every template. The newline case still requires the final full-tokenization comparison. Assistant rendering also controls whether the generation prompt belongs to the delta; the fixed-base implementation separates that anchor in Step 5.

### Next

Step 4 adds a user message and watches a reasoning-aware template delete reasoning from an older assistant message, breaking the assumption that the old prefix stays fixed.

Sources: `verl-project/verl@16662ceff4c90c0893dd2d249965bed94f2a5e1a`, `docs/sglang_multiturn/multiturn.rst:54-77`; `Awesome-ML-SYS-Tutorial/rlhf/verl/multi-turn/fast_tokenization/multiturn_tokenization_and_masking_ZH.md:208-235`.

## Step 4 · When the old prefix moves

**One sentence.** In a new constructed QwQ-32B example, a later user message makes the template delete old reasoning while keeping the old answer, so suffix extraction breaks.

### On the stage

- This is a new constructed example, separate from Step 3's tool-delta strings. `U` is the old user and `U2` is the new user.
- This example locally defines `R0 R1` as the old assistant's reasoning IDs and `A0 A1 A2` as its answer IDs. `A` does not keep Step 1's calculator-call meaning.
- `→` means "next message". The arrow is schematic order notation, not template text or Step 2's `|` call boundary.
- In `prev`, the old assistant is last. The formatted sequence contains `R0 R1` inside `<think>` and the answer IDs `A0 A1 A2`.
- In `curr`, `U2` follows that assistant. `A0 A1 A2` remains, but `R0 R1` has disappeared.
- The dashed `R0 R1` box marks deleted content; it is not another token appended to the sequence.
- Therefore `curr ≠ prev + new suffix`. A slice measured from the old prefix cannot isolate only the new message.

### Formula and symbols

$$C_i\neq C_{i-1}\mathbin{+\!\!\!+}\Delta_i\quad\text{when the template rewrites old content}$$

| Symbol | Meaning | Source |
|---|---|---|
| $C_{i-1}$ | Rendering with the old assistant last | Contains `R0 R1` and `A0 A1 A2` |
| $C_i$ | Rendering after user message $i$ | Contains `A0 A1 A2` and `U2`, loses `R0 R1` |
| $\Delta_i$ | Intended new-message suffix | Not recoverable by the old-prefix slice here |
| $U2$ | Constructed newer user message | Added between the two renders |

### The numbers on the stage

The old assistant has two reasoning IDs and three answer IDs in this schematic. The first render shows all five. The second keeps only `A0 A1 A2`, so two old IDs vanish before the new user content is even considered.

This is a content-change example, not a claim that all models or all chat templates delete reasoning. The named case is QwQ-32B; the source also describes a related Qwen3 variant. The source supports the delete-and-keep behavior. `U`, `U2`, the symbolic IDs and arrows are chapter notation, not tokenizer output or exact template text.

### Not expanded in this deep dive

Automatic template replacement is omitted. The source's model-type, template-hash and model-name detectors each need model-specific assumptions, which would add a second mechanism to this step. Qwen3's exact deletion boundary and the proposed QwQ template revision are also outside this picture.

### Next

Step 5 removes old assistant messages from the rendering base. A fixed system+user base supplies stable assistant and tool offsets, so each new message can be sliced without asking the template to preserve old reasoning.

Sources: `verl-project/verl@16662ceff4c90c0893dd2d249965bed94f2a5e1a`, `docs/sglang_multiturn/multiturn.rst:92-147`; `Awesome-ML-SYS-Tutorial/rlhf/verl/multi-turn/fast_tokenization/multiturn_tokenization_and_masking_ZH.md:236-313`.

## Step 5 · Use a base that never changes

**One sentence.** Step 1's rollout returns with a constructed 22-character fixed base, so each new message can be sliced at a precomputed character offset, encoded, and appended with its role mask.

### On the stage

- This step returns to Step 1's rollout and its original meanings: `R/A` is the first assistant's reasoning and calculator call, `T` is the tool result, and `B` is the follow-up assistant. Step 4's local QwQ meanings do not carry over.
- `BASE_CHAT_HISTORY` contains one system and one user message, with no old assistant content. The constructed serialization is `BASE = "system:Rules→user:2+2?"`, and `len(BASE) = 22` characters.
- `→` counts as one character in this constructed serialization and means "next message". It is not presented as literal verl or QwQ template output.
- The assistant offset uses the base rendered with `add_generation_prompt=True` and the constructed generation prompt `<assistant>`, which adds 11 characters. A generation prompt is the template's marker that asks for an assistant reply. The offset is `22 + 11 = 33`. The new assistant message uses `add_generation_prompt=False`, but its constructed assistant role prefix is still `<assistant>`. The flag does not remove that role prefix, so the full render is `BASE + "<assistant>" + "Think;Call calc"`. Slicing at 33 yields `Think;Call calc`; only then does `encode` produce symbolic IDs `R0 R1 A0 A1 A2` with mask `1 1 1 1 1`.
- The tool offset uses the base with `add_generation_prompt=False`, so it is 22. The new tool message uses `False` too. Its sliced text is `tool:4`, which `encode` maps to `T0 T1 T2` with mask `0 0 0`.
- The next assistant reuses offset 33 and the same assistant role prefix. Its sliced text is `The answer is 4.`, which becomes `B0 B1` with mask `1 1`.
- The slice removes the fixed prefix from each current render. Earlier assistant deltas are not rendered again and remain in the joined training IDs, reconstructing all ten response IDs and the seven-1, three-0 mask.

### Formula and symbols

$$b_{\mathrm{assistant}}=22+11=33,\qquad b_{\mathrm{tool}}=22$$
$$\Delta_i=\operatorname{render}(B+m_i,\mathrm{False})[b_{r_i}:],\qquad I\leftarrow I\mathbin{+\!\!\!+}\operatorname{encode}(\Delta_i)$$
$$\ell_i=\begin{cases}1&r_i=\mathrm{assistant}\\0&r_i=\mathrm{tool}\end{cases}$$

| Symbol | Meaning | Source |
|---|---|---|
| $B$ | Fixed system+user base conversation | Constructed `BASE` on stage; implementation's `BASE_CHAT_HISTORY` |
| $m_i$ | New assistant or tool message | This step's constructed messages |
| $r_i$ | Role of message $i$ | Assistant or tool |
| $b_{r_i}$ | Character offset measured from the base with or without a generation prompt | 33 for assistant, 22 for tool |
| $\Delta_i$ | Sliced text for this message, before `encode` | `render(..., False)[b_{r_i}:]` |
| $I$ | Joined training `input_ids` | Earlier IDs plus `encode(delta)` |
| $\ell_i$ | Loss mask for this delta | Assistant 1, tool 0 |

### The numbers on the stage

- The base length is `7 + 5 + 1 + 5 + 4 = 22`: `system:`, `Rules`, `→`, `user:`, and `2+2?`.
- The first assistant's offset prefix is `BASE + "<assistant>"`, so `22 + 11 = 33`. The render is `BASE + "<assistant>" + "Think;Call calc"`, and `render[33:] = "Think;Call calc"`. `encode` then returns the symbolic `R0 R1 A0 A1 A2` with five 1s.
- The tool's offset prefix is `BASE`, so the offset is 22. The render is `BASE + "tool:4"`, and `render[22:] = "tool:4"`. `encode` then returns `T0 T1 T2` with three 0s.
- The next assistant uses the same 33-character prefix. Its slice is `The answer is 4.`, which becomes `B0 B1` with two 1s.
- Joining the new deltas gives ten IDs with seven 1s and three 0s. The fixed base contributes no IDs to that training sequence, and earlier assistant deltas remain present.

### Source boundary

The source measures the assistant offset from the fixed base rendered with `add_generation_prompt=True`. It renders the new assistant and tool messages with `False`, then slices, encodes, and appends them. `False` does not remove the assistant role header emitted for an assistant message. The constructed strings are not verl's literal `BASE_CHAT_HISTORY` (`You are a helpful assistant.` and `I am a user.`), and `<assistant>` is not a universal generation prompt. Actual strings and offsets depend on the template and supplied tool schemas.

Every character in this constructed example is in the Basic Multilingual Plane, so Python's code-point `len` and JavaScript's UTF-16 `.length` both produce 22 and 33. The fixed base assumes that the template does not conditionally rewrite its system or user content. Step 6 checks the joined IDs against full tokenization instead of treating that assumption as proof. The proposed QwQ-32B template revision and model-specific replacement templates are **not expanded in this deep dive**.

### Next

Step 6 compares the joined deltas with full tokenization. Matching IDs pass silently; different IDs produce a warning without rewriting the recorded IDs.

Sources: `verl-project/verl@16662ceff4c90c0893dd2d249965bed94f2a5e1a`, `verl/workers/rollout/schemas.py:31,102-127,134-141,153-170`; `docs/sglang_multiturn/multiturn.rst:148-187`.

## Step 6 · Compare two ID lists at the end

**One sentence.** Finalization compares the joined delta IDs with full-chat tokenization, warns when the lists differ, and lets the downstream rollout caller carry the unchanged joined response IDs into the training batch.

### On the stage

- Both constructed cases start with `training · waiting for check`. Their training status changes only after that case's comparison finishes.
- On phones, the two cases use the same card in sequence. A final `match · 10 = 10 ✓` recap sits below the mismatch card, which already keeps `10 − 2 = 8`, the warning, and training with ten joined IDs.
- In the matching case, `chat template → 10 IDs` is the full-tokenization result, identical to the joined deltas. The equality check passes without a warning or an exception, and the status changes to `training uses joined response_ids · 10 IDs`.
- In the constructed mismatch, `inference template → 8 IDs` is the full-tokenization result after the template removes the old reasoning IDs `R0 R1`. The full list therefore has `10 − 2 = 8` IDs, while the joined deltas still have ten.
- The mismatch panel says `Step 2 call seam: 271 vs 198 | 198`. Step 2 compared one call returning 271 with two calls returning `198 | 198` at a local newline boundary. This step instead renders the full message list with a reasoning-aware template that deletes old reasoning.
- That inequality produces only `logger.warning`. The recorded `input_ids` remain unchanged and no exception is thrown. The training status also changes to `training uses joined response_ids · 10 IDs`; the check does not replace or repair the IDs.
- `enable_tokenization_sanity_check = True` enables the comparison. The check finds unequal lists, but it cannot decide which list is correct. The footnote also states that warning frequency was not measured.

### Formula and symbols

$$same=(I_{\Delta}=I_{full})$$
$$same=\mathrm{false}\Longrightarrow \operatorname{logger.warning}(\text{tokenization mismatch})$$
$$|I_{full}|=|I_{\Delta}|-|R|=10-2=8\quad\text{for the constructed mismatch}$$

| Symbol | Meaning | Source |
|---|---|---|
| $I_{\Delta}$ | IDs accumulated from fixed-base deltas | Step 5 |
| $I_{full}$ | IDs from rendering the full message list | `finalize` |
| $R$ | Old reasoning IDs `R0 R1` removed by this inference-aware template | Step 4 and the mismatch panel |
| $same$ | Exact list equality, including order | `finalize` uses `!=` |
| $\operatorname{logger.warning}$ | Warning issued on inequality | `schemas.py:190-192` |

### The numbers on the stage

| Case | Joined deltas | Full template render | Result and training consumer |
|---|---:|---:|---|
| Match | 10 IDs | 10 IDs | No warning or throw; training uses the same 10 unpadded response IDs from this request |
| Constructed mismatch | 10 IDs | `10 − 2 = 8` IDs | Warning only; `input_ids` stays unchanged and training still uses those 10 unpadded response IDs |

The mismatch removes exactly the two old reasoning IDs shown in Step 4. The first assistant is no longer the last message after the tool and follow-up assistant arrive, so this reasoning-aware template drops that assistant's `R0 R1`. It is a whole-render content change, not Step 2's local encode-call boundary changing 271 into two 198 entries. The comparison catches the list difference rather than proving which list is correct for training or production. The ten IDs are this request's unpadded response IDs before batch padding, below the pinned 512-response cap; they are not the final tensor width. This chapter did not measure how often the warning occurs.

### Source boundary

`finalize` calls `apply_chat_template` on the full message list with `add_generation_prompt=False` and `tokenize=True`. The matching and mismatch cases construct different template behavior for that same full-render operation. The implementation logs a warning and decoded outputs at INFO level. It does not throw or rewrite IDs inside this check. Finalize derives `response_ids` from `input_ids[len(prompt_ids):]` at `schemas.py:202`, then derives it again after truncation at `:218`. The downstream rollout caller reads `req.response_ids` at `sglang_rollout.py:944-945`, pads responses at `:968-971`, and places them in the training batch at `:996-1006`. The stage's ten IDs describe one request before that padding. Setting `enable_tokenization_sanity_check = False` disables the check for a discrepancy the user has already reviewed; that is not a fix.

### Next

Step 7 compares the two rollout template choices. Keeping full reasoning can intentionally produce different rollout and production-inference histories, so the check and the template choice must be read together.

Sources: `verl-project/verl@16662ceff4c90c0893dd2d249965bed94f2a5e1a`, `verl/workers/rollout/schemas.py:180-221`; `verl/workers/rollout/sglang_rollout/sglang_rollout.py:944-945,968-971,996-1006,1059`; `verl/trainer/config/ppo_trainer.yaml:36,329,450`; `docs/sglang_multiturn/multiturn.rst:64-77`; Step 2's call-boundary example comes from `Awesome-ML-SYS-Tutorial/rlhf/verl/multi-turn/fast_tokenization/multiturn_tokenization_and_masking_ZH.md:189-205`.

## Step 7 · Choose which history rollout sees

**One sentence.** After the tool, the next rollout prompt reads either the recorded IDs or an inference-template render; the follow-up assistant then joins the training record, which keeps all ten response IDs.

### On the stage

- The timeline follows one constructed request: first generation records `R0 R1 A0 A1 A2`, the tool appends `T0 T1 T2`, the next rollout prompt chooses an input, and training receives the final joined record.
- Immediately after the tool, the record has eight response IDs. `use_inference_chat_template = False`, the default in `ppo_trainer.yaml`, reads those recorded IDs and keeps `R0 R1`.
- `True` renders the current messages with the model's inference template. In this constructed reasoning-aware case, it drops `R0 R1`, leaving six response IDs. This can match the production-inference template and history.
- The next generation produces `B0 B1` afterward. Appending those two IDs gives training ten response IDs. Neither template choice rewrites that joined training record.
- These counts cover response IDs only. They exclude the original user prompt and generation-prompt IDs, so they are not raw lengths returned by `get_generation_prompt_ids`.
- The final phase recaps the fixed base, loss mask and warning-only check. A separate next-chapter batch names `A B C D` as the four-result target and `E F` as still running, then asks what stops them and where their cancelled work goes. On phones, this handoff replaces the option detail in the final phase; the bottom line still shows `False 8` and `True 6`, and the training record keeps ten IDs.

### Formula and symbols

$$\begin{gathered}P_{false}=I_8\\P_{true}=\operatorname{template}_{inference}(M)\\I_{10}=\operatorname{append}(I_8,B)\end{gathered}$$

| Symbol | Meaning | Source |
|---|---|---|
| $P_{false}$ | Next-prompt response IDs with the option `False` | `self.input_ids` |
| $P_{true}$ | Rendered response IDs with the option `True` | Current messages |
| $I_8$ | Joined record immediately after the tool | 5 assistant + 3 tool IDs |
| $M$ | Current messages immediately after the tool | The same constructed request |
| $\operatorname{template}_{inference}$ | Production-inference template | May drop R0 R1 |
| $B$ | Follow-up assistant IDs `B0 B1` | Generated after the next prompt |
| $I_{10}$ | Final joined training record | B0 B1 appended |

### The numbers on the stage

| When | IDs used | Count | R0 R1 |
|---|---|---:|---|
| First generation | `R0 R1 A0 A1 A2` | 5 | Kept |
| After the tool | R/A + `T0 T1 T2` | 5+3=8 | Kept |
| Next prompt, `False` | Recorded IDs so far | 8 | Kept |
| Next prompt, `True` | Inference render | 8−2=6 | Dropped in this case |
| Final training record | $I_8$ + `B0 B1` | 8+2=10 | Kept |

The two prompt options differ by $8-6=2$ response positions. This is a context-length example, not a latency or quality measurement. Step 6's later full-render comparison still has ten joined IDs and eight full-inference IDs because `B0 B1` exists by then.

### Source boundary and version scope

The rollout loop appends the tool response at `sglang_rollout.py:738-766`, then calls `get_generation_prompt_ids`. It generates and appends the follow-up assistant at `:767-811`. `schemas.py:143-163` shows the two prompt branches and the later assistant append. The `True` branch returns a separate render; it does not replace the recorded `input_ids`.

The default statement names `ppo_trainer.yaml` deliberately. At the same commit, `ppo_megatron_trainer.yaml` sets `use_inference_chat_template: True`. There is no single default across those two files. The source documents a trade-off between training/rollout consistency, context use and production-inference consistency; it does not report a universal winner or a unified training/rollout/production-inference solution.

### End

Fixed-base deltas reconstruct role-labelled training IDs, finalization checks them against full tokenization, and the named config keeps full reasoning for rollout and training. The closing question belongs to a separate six-request batch: when only four results are needed, what stops the other two requests, and where does their cancelled work go? Chapter 25 Step 1 answers with the same `A` through `F` requests on one time scale, then follows cancellation into padding and the reward denominator.

Sources: `verl-project/verl@16662ceff4c90c0893dd2d249965bed94f2a5e1a`, `verl/workers/rollout/schemas.py:143-163`; `verl/workers/rollout/sglang_rollout/sglang_rollout.py:738-811`; `verl/trainer/config/ppo_trainer.yaml:449-452` and `ppo_megatron_trainer.yaml:181-190`; `docs/sglang_multiturn/multiturn.rst:188-209`; `zhaochenyang20/verl@b979a73e358313afafab5db512cd5ae0009ccac0`, `verl/workers/rollout/sglang_rollout/sglang_rollout.py:1127-1213`; `Awesome-ML-SYS-Tutorial/rlhf/verl/multi-turn/release_log/over_sample.md:89-91,114-140,201-238`.
