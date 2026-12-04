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
