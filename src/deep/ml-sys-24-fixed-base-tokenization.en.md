## Step 1 · Ten new tokens, but only seven train

**One sentence.** Two assistant messages contribute seven tokens and one tool message contributes three, but only the seven assistant tokens receive loss mask 1.

### On the stage

- The first assistant message has five symbolic IDs: two reasoning IDs `R0 R1` and three answer IDs `A0 A1 A2`.
- The tool message has `T0 T1 T2`. The second assistant message has `B0 B1`.
- Flattening preserves that order: `R0 R1 A0 A1 A2 T0 T1 T2 B0 B1`, ten IDs in total.
- The loss row contains seven 1s under assistant IDs and three 0s under tool IDs. Blue marks tokens that train the model; orange marks tool tokens excluded from its loss.

### Formula and symbols

$$N=N_A+N_T=7+3=10$$
$$m_j=\begin{cases}1&\text{token }j\text{ belongs to an assistant message}\\0&\text{token }j\text{ belongs to a tool message}\end{cases}$$

| Symbol | Meaning | Source |
|---|---|---|
| $N$ | New response tokens in this constructed rollout | Ten symbolic IDs on stage |
| $N_A$ | Assistant tokens | $2+3+2=7$ |
| $N_T$ | Tool tokens | 3 |
| $m_j$ | Loss mask at response position $j$ | Assistant 1, tool 0 |

### The numbers on the stage

| Message | IDs | Count | Loss |
|---|---|---:|---:|
| First assistant | `R0 R1 A0 A1 A2` | 5 | `1 1 1 1 1` |
| Tool | `T0 T1 T2` | 3 | `0 0 0` |
| Second assistant | `B0 B1` | 2 | `1 1` |
| Total | Ten IDs | 10 | Seven 1s, three 0s |

The model learns from its own seven outputs here. The tool's three tokens remain in the input context, but their loss mask is 0.

### Source boundary

The IDs are constructed symbols, not a claim about how a real tokenizer spells these messages. Reasoning IDs remain visible because later steps examine templates that remove old reasoning. Padding and `position_ids` belong to Ch. 23 and are not repeated here.

### Next

Step 2 shows why tokenizing separate pieces can change the IDs at a text join, even when the decoded text is unchanged.

Sources: `verl-project/verl@16662ceff4c90c0893dd2d249965bed94f2a5e1a`, `docs/sglang_multiturn/multiturn.rst:43-53` for the missing role alignment; `verl/workers/rollout/schemas.py:134-141,153-170` for assistant and tool mask assignment.

## Step 2 · One text join, two different ID lists

**One sentence.** Tokenizing two newlines inside one string yields ID 271, while encoding them as separate pieces yields IDs 198 and 198, even though the decoded text is identical.

### On the stage

- The input contains `<tool_response>` followed by two newline characters and `1 + 1 = 2`.
- The together panel encodes the string as one piece and shows `271` at the newline join.
- The separate-pieces panel encodes one newline at a time and shows `198 198`.
- Both panels decode back to the same two newlines. The warning is about token identity, not changed text.

### Formula and symbols

$$\operatorname{encode}(\text{"\\n\\n"})=[271]$$
$$\operatorname{encode}(\text{"\\n"})\mathbin{+\!\!\!+}\operatorname{encode}(\text{"\\n"})=[198,198]$$

| Symbol | Meaning | Source |
|---|---|---|
| $\operatorname{encode}$ | Turn text into token IDs | The tokenizer in the documented example |
| $\mathbin{+\!\!\!+}$ | Concatenate two ID lists | Separate tokenization calls |
| 271 | One ID for the two-newline sequence in this example | Source article |
| 198 | ID for one newline in this example | Source article |

### The numbers on the stage

| Route | IDs at the join | Decoded text |
|---|---|---|
| Together | `271` | Two newlines |
| Separate pieces | `198 198` | The same two newlines |

The two ID lists cannot be treated as interchangeable training input. A role mask must describe the IDs produced by the route actually used.

### Source boundary

This is the article's Qwen example, not a tokenizer run performed for this chapter. The stage isolates its newline case; it does not claim that every model assigns these IDs or that separate tokenization always changes the result.

### Next

Step 3 renders the conversation before and after one new message, then takes only the added suffix and its role mask.

Sources: `Awesome-ML-SYS-Tutorial@d1f309b46f81a23e8b6ca0718c05bc897fafacf7`, `rlhf/verl/multi-turn/fast_tokenization/multiturn_tokenization_and_masking_ZH.md:189-205`.

## Step 3 · Delta means only the new suffix

**One sentence.** Delta tokenization renders the messages before and after one addition, then encodes only the suffix and assigns that message's loss mask.

### On the stage

- `prev = template(messages[:i])` produces the schematic formatted string `U | A`.
- `curr = template(messages[:i+1])` produces `U | A | T` after one tool message arrives.
- Slicing `curr` at `len(prev)` leaves the tool delta `T0 T1 T2`, whose mask is `0 0 0`.
- Repeating the same construction for the next assistant message leaves `B0 B1`, whose mask is `1 1`.

### Formula and symbols

$$C_{i-1}=\operatorname{template}(messages[:i]),\qquad C_i=\operatorname{template}(messages[:i+1])$$
$$\Delta_i=C_i[\lvert C_{i-1}\rvert:],\qquad ids_i=\operatorname{encode}(\Delta_i)$$

| Symbol | Meaning | Source |
|---|---|---|
| $C_{i-1}$ | Formatted text before message $i$ | `prev` on stage |
| $C_i$ | Formatted text after message $i$ | `curr` on stage |
| $\Delta_i$ | New formatted suffix | `curr[len(prev):]` |
| $ids_i$ | Token IDs for that suffix | `encode(delta)` |
| $\lvert C_{i-1}\rvert$ | Character offset into the formatted string | Length of `prev`; not a token count |

### The numbers on the stage

| New message | Delta IDs | Loss mask |
|---|---|---|
| Tool | `T0 T1 T2` | `0 0 0` |
| Assistant | `B0 B1` | `1 1` |

The slice uses a character offset in the rendered string. Tokenization happens after slicing, so the offset is not an ID count.

### Source boundary

The formatted strings are schematic. This is the first delta idea, not a claim that it handles every template. The newline case still requires the final full-tokenization comparison. Assistant rendering also controls whether the generation prompt belongs to the delta; the fixed-base implementation separates that anchor in Step 5.

### Next

Step 4 adds a user message and watches a reasoning-aware template delete reasoning from an older assistant message, breaking the assumption that the old prefix stays fixed.

Sources: `verl-project/verl@16662ceff4c90c0893dd2d249965bed94f2a5e1a`, `docs/sglang_multiturn/multiturn.rst:54-77`; `Awesome-ML-SYS-Tutorial/rlhf/verl/multi-turn/fast_tokenization/multiturn_tokenization_and_masking_ZH.md:208-235`.

## Step 4 · When the old prefix moves

**One sentence.** A reasoning-aware template can delete an older assistant message's reasoning when a new user message arrives, so the current text no longer starts with the old text plus a suffix.

### On the stage

- In `prev`, the assistant is last. The formatted sequence contains `R0 R1` inside `<think>` and the answer IDs `A0 A1 A2`.
- In `curr`, a new user message `U2` follows that assistant. `A0 A1 A2` remains, but `R0 R1` has disappeared.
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

This is a content-change example, not a claim that all models or all chat templates delete reasoning. The named case is QwQ-32B; the source also describes a related Qwen3 variant.

### Not expanded in this deep dive

Automatic template replacement is omitted. The source's model-type, template-hash and model-name detectors each need model-specific assumptions, which would add a second mechanism to this step. Qwen3's exact deletion boundary and the proposed QwQ template revision are also outside this picture.

### Next

Step 5 removes old assistant messages from the rendering base. A fixed system+user base supplies stable assistant and tool offsets, so each new message can be sliced without asking the template to preserve old reasoning.

Sources: `verl-project/verl@16662ceff4c90c0893dd2d249965bed94f2a5e1a`, `docs/sglang_multiturn/multiturn.rst:92-147`; `Awesome-ML-SYS-Tutorial/rlhf/verl/multi-turn/fast_tokenization/multiturn_tokenization_and_masking_ZH.md:236-313`.
