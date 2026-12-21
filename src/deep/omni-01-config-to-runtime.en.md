## Step 1 · Five GPU stages, one memory budget

> **In one sentence:** The configuration assigns 94% of one GPU's declared memory budget to five stages, leaving 6% unassigned.

### What the picture shows

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

This step reviews the stage names from the first book's Ch.17 and the five memory shares from Ch.19 Step 3; it does not introduce their model roles again.

- The left box copies the five `gpu_memory_fraction` fields from the YAML file.
- On the right, each of the 100 squares is 1% of one GPU's declared budget. The grid starts unassigned. Each phase adds one YAML row and turns that stage's share blue in the same grid.
- `preprocessing` and `decode` are CPU stages in the same seven-stage topology. They are not missing from the GPU budget; they do not declare a GPU fraction here.

### The arithmetic

| Stage | YAML fraction | Percentage |
|---|---:|---:|
| `image_encoder` | 0.02 | 2% |
| `audio_encoder` | 0.02 | 2% |
| `thinker` | 0.78 | 78% |
| `talker_ar` | 0.10 | 10% |
| `code2wav` | 0.02 | 2% |

Multiply a fraction by 100 to read it as a percentage: `0.02 × 100 = 2%`. Then `2 + 2 + 78 + 10 + 2 = 94%`, so `100 - 94 = 6%` remains unassigned. Placement checks these fractions per GPU rather than treating them as measured allocations.

### What the configuration does next

`serve --config` loads the YAML into patches, resolves a validated pipeline configuration, and hands it to the multi-process runner. The runner builds the process plan; each child process creates its scheduler with `gpu_id` and `total_gpu_memory_fraction`.

### Scope and sources

This is a static reading of one colocated worker, not an H100 measurement. The CI can start two independent workers behind an external router; this picture shows only one worker's visible GPU 0. It also omits the two CPU stages to keep this step about one GPU budget.

Sources on <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>:

- Fractions: <code>examples/<wbr>configs/<wbr>qwen3_<wbr>omni_<wbr>colocated_<wbr>h100_<wbr>bf16.yaml:7-20</code>.
- Default GPU placement and the seven-stage topology: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:192-199</code>, <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:268-318</code>, <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:499-521</code>.
- Shared-card placement and per-GPU budget checks: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>placement.py:122-144</code>, <code>sglang_omni/<wbr>config/<wbr>placement.py:252-285</code>.
- YAML loading and runtime construction: <code>sglang_omni/<wbr>config/<wbr>sources.py:407-460</code>, <code>sglang_omni/<wbr>config/<wbr>resolver.py:54-91</code>, <code>sglang_omni/<wbr>pipeline/<wbr>runtime_<wbr>config.py:123-172</code>, <code>sglang_omni/<wbr>pipeline/<wbr>stage_<wbr>workers.py:1298-1326</code>.

### Next

The next step shows how the model class supplies a seven-stage baseline before the file changes one field.

## Step 2 · Model defaults, then one file change

> **In one line:** `config_cls` selects the model's seven-stage starting configuration; the resolver applies the file's thinker-budget patch and rebuilds without losing the route or process assignments.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- A **pipeline class** is the model's package of starting settings. `config_cls` names that package, and the registry is the code's list of class names.
- Phase 0 reads `Qwen3OmniSpeechColocatedPipelineConfig` from the file. Phase 1 finds that class. Phase 2 constructs its defaults: seven stages, `thinker.next = decode`, `code2wav.process = talker_ar`, and no thinker memory fraction yet. `None` means that no fraction is set.
- Phase 3 reads one file setting, `stages.thinker.gpu_memory_fraction: 0.78`. A **patch** is one `path = value` change from the file. This step traces that one patch; it does not claim that the file has no other patches.
- Phase 4 applies the patch to a dump of the defaults. The resolved card keeps all seven stages and the two preserved fields while thinker's budget changes `None → 0.78`.
- Phase 5 constructs the configuration class again and checks the result. The question asks whether the file can add a stage. Step 3 answers with a separate public Qwen test.
- Blue marks the object changing in the current phase. The dashed gray card is the resolved configuration that has not formed yet.

### Formula and symbols

$$R = C(A(D, P))$$

| Symbol | Meaning | Source |
|---|---|---|
| $D$ | The class defaults dumped to data | `ConfigResolver.base.model_dump()` |
| $P$ | The ordered file patches | `sources_from_config_file()` |
| $A$ | Apply each patch to that data | `apply()` in `resolver.py` |
| $C$ | Construct and validate the configuration class again | `self.config_cls(**data)` |
| $R$ | The resolved configuration handed to the runner | `ConfigManager.from_file()` |

### The numbers on the stage

The class default has seven names: `preprocessing`, `image_encoder`, `audio_encoder`, `thinker`, `decode`, `talker_ar`, and `code2wav`.

| Field | Class default | After this traced patch |
|---|---:|---:|
| `stages.thinker.gpu_memory_fraction` | `None` | `0.78 = 78%` |
| `thinker.next` | `decode` | `decode` |
| `code2wav.process` | `talker_ar` | `talker_ar` |

The `0.78` is Step 1's `78 ÷ 100`. The seven-stage count comes from the class default, not from counting entries in the YAML `stages:` mapping.

### Implementation boundaries

**Off-stage construction inputs and other patches.** The file also supplies the required `model_path` and other settings. Construction receives only required inputs before the resolver applies every file patch once. This step follows the thinker fraction and does not redraw those other values or model loading. Step 4 isolates the typed `--model-path` merge; dotted CLI flags and other patches stay off that step's stage too.

A YAML `stages:` key must name a stage already in the class default. The file can change settings on the topology, but it cannot add an unknown stage through this mapping. Rebuilding runs model validation; the three displayed fields resolve to the values shown here.

### Sources

Sources on <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>:

- The shipped class name, model path and thinker patch: <code>examples/<wbr>configs/<wbr>qwen3_<wbr>omni_<wbr>colocated_<wbr>h100_<wbr>bf16.yaml:3-20</code>.
- Required `config_cls`, registry selection, baseline construction and patch collection: <code>sglang_omni/<wbr>config/<wbr>sources.py:407-460</code>, <code>sglang_omni/<wbr>config/<wbr>sources.py:475-515</code>, <code>sglang_omni/<wbr>models/<wbr>registry.py:161-180</code>.
- Existing-stage check and leaf patches: <code>sglang_omni/<wbr>config/<wbr>sources.py:341-404</code>.
- The seven-stage class default and shared-process assignment: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:268-318</code>, <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:499-521</code>.
- Dump, apply and rebuild: <code>sglang_omni/<wbr>config/<wbr>resolver.py:54-91</code>, <code>sglang_omni/<wbr>config/<wbr>resolver.py:99-111</code>. The file-loading path is <code>sglang_omni/<wbr>config/<wbr>manager.py:191-203</code>.

### Next

Step 3 uses a separate public Qwen test to show that `stages:` cannot add a name absent from the model class. Step 4 then returns to the typed `--model-path` merge.

## Step 3 · A file cannot add a stage

> **In one line:** The Qwen configuration example writes `missing_stage` under `stages:`, but that name is absent from the model class, so the program raises before this entry becomes a patch.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- This is a **separate Qwen configuration example from the public code tests**, not another state of Step 2's successful file load. A public code test is a small example checked by code; this one does not run a model.
- The left card lists the seven stages made by `Qwen3OmniSpeechColocatedPipelineConfig`. The right card shows that full class name on two lines, `model_path: dummy`, and `stages.missing_stage.gpu_memory_fraction: 0.05`. `dummy` is a test path, not a model this step loads.
- Phase 0 shows both inputs before the name check. Phase 1 compares `missing_stage` with the class list and finds `0 / 7` matches. The blue cards mark the current check.
- Phase 2 stops with `no stage named 'missing_stage'`. The red cards mark the refused entry and error. `flatten` means splitting a nested entry into `path = value` leaves, and `ConfigPatch.create` means turning one leaf into a patch object. Neither runs for this entry, so it contributes `0` patches.
- Phase 3 keeps the refusal visible and adds that startup is not reached. This file call cannot add an eighth stage or produce a running request route.

### Formula and symbols

$$m(n)=\begin{cases}1 & n\in S\\0 & n\notin S\end{cases}$$

| Symbol | Meaning | Source |
|---|---|---|
| $S$ | The seven stage names constructed by the model class | `config.stages` |
| $n$ | One key under the YAML `stages:` mapping | `stage_name` in `patches_from_stages_mapping()` |
| $m(n)$ | Whether the class list contains that key | `stage_name not in known` |

The program requires $m(n)=1$ before it flattens the entry. Here $n=\text{missing\_stage}$ and $m(n)=0$, so the guard raises instead.

### The numbers on the stage

| Value | Meaning |
|---|---|
| `7` | Names constructed by `Qwen3OmniSpeechColocatedPipelineConfig` |
| `0 / 7` | Names matching `missing_stage` |
| `0.05` | The YAML value below the refused name; it never becomes a patch in this example |
| `0` | Patches contributed by this refused entry |

The `0.05` would mean `0.05 × 100 = 5%` if it were an accepted memory fraction. The name check runs first, so the stage does not claim that a 5% budget was applied.

### Implementation boundaries

The zero patch count is scoped to this `missing_stage` entry. It does not claim that every possible YAML file has no other patches. This file makes `ConfigManager.from_file()` raise, so this call returns no resolved configuration and never reaches startup.

Step 2's `thinker` entry is a separate valid input because `thinker` belongs to the same class list. Later steps check unknown leaves, value types, placement-owned names and factory parameters after a known stage has been selected. Those guards are not repeated here.

The public test asserts an exception matching `no stage named`. The exact placement of that check before `flatten` and `ConfigPatch.create` comes from the implementation. The public test was read, not run locally.

### Sources

Sources on <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>:

- The public Qwen fixture, `missing_stage`, `0.05` and exception assertion: <code>tests/<wbr>unit_test/<wbr>qwen3_<wbr>omni/<wbr>test_<wbr>config_<wbr>manager.py:149-164</code>.
- The stage-membership contract and error: <code>sglang_omni/<wbr>config/<wbr>sources.py:341-354</code>, <code>sglang_omni/<wbr>config/<wbr>sources.py:367-395</code>.
- The check before `flatten` and `ConfigPatch.create`: <code>sglang_omni/<wbr>config/<wbr>sources.py:398-402</code>.
- The known names supplied by the constructed baseline: <code>sglang_omni/<wbr>config/<wbr>sources.py:475-493</code>.

### Next

Step 4 uses a separate public test to show what happens when both the file and `--model-path` supply a model path.

## Step 4 · The command's model path wins

> **In one line:** The file writes `model_path: dummy`, but `--model-path local/checkout` has the higher layer, so resolution changes both `model_path` and the derived `name` to `local/checkout`.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- This is a **separate public configuration test** for `MossTTSPipelineConfig`, another model's configuration class. It is not Step 2's Qwen configuration, and it does not run a model. The file has no `stages:` entries.
- Phase 0 shows the two inputs. The YAML file says `model_path: dummy`; the command says `--model-path local/checkout`.
- Phase 1 turns the file value into a `YAML_FILE` patch at layer 10. Phase 2 turns the typed flag into a `CLI_FLAG` patch at layer 20. A **layer** is a source's rank; the higher number wins.
- Phase 3 orders the patches weakest first: `10 YAML → 20 CLI`. The resolver applies the CLI patch last because `20 > 10`.
- Phase 4 resolves `model_path: dummy → local/checkout` and marks the YAML patch superseded.
- Phase 5 shows the public `config resolve --show diff` output. It compares both fields against the YAML path: `model_path: dummy → local/checkout` and `name: dummy → local/checkout`. Here, `name` is the configuration's display name, derived from the model path when no explicit name is set.
- Blue marks the object changing in the current phase.

### Formula and symbols

$$L_{cli}=20>L_{yaml}=10\quad\Rightarrow\quad P_{yaml}\rightarrow P_{cli}$$

| Symbol | Meaning | Source |
|---|---|---|
| $L_{yaml}$ | YAML file layer, 10 | `Layer.USER_FILE` |
| $L_{cli}$ | Command-line layer, 20 | `Layer.CLI` |
| $P_{yaml}$ | `model_path = dummy` from the file | `sources_from_config_file()` |
| $P_{cli}$ | `model_path = local/checkout` from the flag | `patches_from_model_path_flag()` |
| $\rightarrow$ | Application order, weakest first | `ConfigPatchSet.ordered()` |

The public diff uses the YAML value as its comparison baseline. This presentation compares the file-to-flag change without claiming that the resolver's baseline `name` was `dummy`.

### The numbers on the stage

| Field or patch | Layer | Before | After |
|---|---:|---|---|
| YAML `model_path` patch | 10 | `dummy` | Superseded |
| CLI `model_path` patch | 20 | `local/checkout` | Winner |
| Public-diff `model_path` | n/a | `dummy` | `local/checkout` |
| Public-diff `name` | No patch | `dummy` | `local/checkout` |

Both public-diff rows use the YAML path as the comparison baseline and the flag path as the result. The display name follows the model path because this fixture does not set `name` explicitly.

### Implementation boundaries

**Derived · not drawn.** The flag also supplies the required path for baseline construction, so the baseline `name` is already `local/checkout`. The resolver clears `name` only when a patch touches `model_path`, no patch touches `name`, and the dumped `name` still equals the baseline `model_path`. Its actual intermediate sequence is `name: local/checkout → None → local/checkout`. The `dummy → local/checkout` name row belongs to the public diff, whose command separately rewrites the comparison baseline to the YAML path.

**Derived · not drawn.** The public `config explain model_path` test lists zero model-default entries for that field. This count belongs to the field's source list, not to the resolved configuration card on the stage.

**Not expanded in this deep dive.** This step follows the public `config resolve` and `config explain` tests. Dotted flags, broadcast flags, other file patches, post-merge derivations and model loading stay off the stage. `serve` passes the same override into file loading and CLI merging; this picture does not claim to show every serve call.

The public tests were read, not run locally. The off-stage `local/checkout → None → local/checkout` clearing sequence follows the pinned implementation. Public assertions cover the diff values and the absence of a model-default entry.

### Sources

Sources on <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>:

- The MOSS fixture, file without stage entries, flag input, final values and source-list assertions: <code>tests/<wbr>unit_test/<wbr>config/<wbr>test_<wbr>cli_<wbr>config.py:150-190</code>, <code>tests/<wbr>unit_test/<wbr>config/<wbr>test_<wbr>cli_<wbr>config.py:460-509</code>.
- Baseline construction, YAML patches and the typed model-path patch: <code>sglang_omni/<wbr>config/<wbr>sources.py:177-194</code>, <code>sglang_omni/<wbr>config/<wbr>sources.py:407-460</code>, <code>sglang_omni/<wbr>config/<wbr>sources.py:475-515</code>.
- Layer values and weakest-first ordering: <code>sglang_omni/<wbr>config/<wbr>patch.py:51-61</code>, <code>sglang_omni/<wbr>config/<wbr>patch.py:213-228</code>.
- Baseline name derivation, patch application, stale-name clearing and rebuilding: <code>sglang_omni/<wbr>config/<wbr>schema.py:876-878</code>, <code>sglang_omni/<wbr>config/<wbr>resolver.py:54-81</code>.
- `config resolve` merging, model-path baseline provenance and the separate diff-baseline rewrite: <code>sglang_omni/<wbr>cli/<wbr>config.py:155-180</code>, <code>sglang_omni/<wbr>cli/<wbr>config.py:300-315</code>.

### Next

Step 5 merges two different-layer patches in opposite input orders and checks whether the winner changes.

## Step 5 · Input order does not change the layer winner

> **In one line:** Sorting puts the layer-10 YAML patch before the layer-20 CLI patch in both input orders, so both resolve `model_path` to `/models/flag`.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- This is a **separate public resolver fixture**, not Step 4's `MossTTSPipelineConfig` example. It uses the public test's generic `pipeline_config`; no model runs.
- Phase 0 shows both merge inputs before sorting. The left panel merges `10 YAML /models/file → 20 CLI /models/flag`; the right reverses the inputs.
- Phase 1 sorts the left panel, and phase 2 sorts the right. Sorting moves the cards without changing their input labels. Both panels apply `10 YAML → 20 CLI`.
- Phases 3 and 4 show the same resolved value, `/models/flag`. The layer-20 CLI patch applies last in both panels, so reversing the inputs does not change the winner.

### Formula and symbols

$$L_y=10<L_c=20\quad\Rightarrow\quad O([P_y,P_c])=O([P_c,P_y])=[P_y,P_c]$$

$$R=\operatorname{last}_{model\_path}(O(P))=\texttt{/models/flag}$$

| Symbol | Meaning | Source |
|---|---|---|
| $P_y$ | YAML `model_path = /models/file`, layer 10 | `ConfigPatch.create()` |
| $P_c$ | CLI `model_path = /models/flag`, layer 20 | `patches_from_model_path_flag()` |
| $P$ | Either merge input list, $[P_y,P_c]$ or $[P_c,P_y]$ | The two `resolve()` calls |
| $O(P)$ | Weakest-first application order | `ConfigPatchSet.ordered()` |
| $R$ | Final `model_path` after the ordered patches apply | `ConfigResolver.resolve()` |
| $L_y,L_c$ | YAML and CLI layer ranks | `Layer.USER_FILE`, `Layer.CLI` |

### The numbers on the stage

| Merge input | Weakest-first application | Resolved `model_path` |
|---|---|---|
| `10 YAML /models/file → 20 CLI /models/flag` | `10 YAML → 20 CLI` | `/models/flag` |
| `20 CLI /models/flag → 10 YAML /models/file` | `10 YAML → 20 CLI` | `/models/flag` |

`ConfigPatchSet.merge()` concatenates the inputs, while `ordered()` sorts by `(layer, specificity, path depth, insertion order)`. These patches differ at layer, so `20 > 10` decides their order before insertion order can matter.

### Implementation boundaries

Insertion order remains the final tie-break for accepted patches, but it cannot reverse the layer ordering in this fixture. Derived-name handling and model loading stay off the stage. The public test was read, not run locally.

### Sources

Sources on <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>:

- The public YAML patch, CLI flag, both merge orders and both `/models/flag` assertions: <code>tests/<wbr>unit_test/<wbr>config/<wbr>test_<wbr>config_<wbr>set.py:312-327</code>.
- Layer values, merging and ordering: <code>sglang_omni/<wbr>config/<wbr>patch.py:51-60</code>, <code>sglang_omni/<wbr>config/<wbr>patch.py:170-172</code>, <code>sglang_omni/<wbr>config/<wbr>patch.py:213-276</code>.
- Ordered resolution: <code>sglang_omni/<wbr>config/<wbr>resolver.py:54-65</code>.

### Next

Step 6 holds both patches at CLI layer 20 and lets specificity order a broadcast patch before an explicit dotted patch.

## Step 6 · Explicit specificity beats broadcast

> **In one line:** At CLI layer 20, the explicit dotted patch has specificity 20 and the broadcast patch has specificity 0, so broadcast `0.3` applies first and dotted `0.6` wins without a conflict.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- This is an independent public resolver fixture, not a continuation of Step 5's `model_path` merge or Step 4's `MossTTSPipelineConfig` example. It uses the public test's generic `pipeline_config`; no model runs.
- Phase 0 parses the two test inputs into patch fields. Input A attaches `--mem-fraction-static = 0.3` to the complete path `stages.thinker.engine.mem_fraction_static`, with `CLI_FLAG`, layer 20, `BROADCAST = 0` and depth 4. Input B keeps dotted value `0.6` on that same complete path, with `CLI_DOTTED`, layer 20, `EXPLICIT = 20` and depth 4. **Specificity** tells whether a flag names one path or fans out: broadcast reaches every engine stage, while the explicit dotted patch names thinker only.
- Phase 1 defines `rank = (layer,specificity,depth)` and `depth = path segment count`, then compares specificity `20 > 0`. The ranks differ, so `conflicts() = 0` and `require_no_conflicts()` passes. Phase 2 shows `ordered()` applying broadcast `0.3` before explicit `0.6`, then the complete path's winner `mem_fraction_static = 0.6`. The green swatch labels input and check text; the blue swatch labels the ordered outcome.

### Formula and symbols

$$L=20,\qquad s_{broadcast}=0<s_{dotted}=20\quad\Rightarrow\quad 0.3\rightarrow0.6$$

| Symbol | Meaning | Source |
|---|---|---|
| $L$ | Shared CLI source layer, 20 | `Layer.CLI = 20` |
| $s_{broadcast}$ | Broadcast specificity, 0 | `BROADCAST = 0` |
| $s_{dotted}$ | Explicit dotted specificity, 20 | `EXPLICIT = 20` |

### The numbers on the stage

| Patch | Layer | Specificity | Application order | Outcome |
|---|---:|---:|---|---|
| Broadcast `--mem-fraction-static = 0.3` → `stages.thinker.engine.mem_fraction_static` | 20 | 0 | First | Superseded |
| Explicit dotted value `0.6` → `stages.thinker.engine.mem_fraction_static` | 20 | 20 | Last | Winner `0.6`; no conflict |

The layer tie leaves specificity to order the pair. `ConfigResolver.resolve()` calls `require_no_conflicts()` before `ordered()`; this pair passes because their ranks differ. Insertion order does not decide the result.

### Implementation boundaries

Derived-name handling and model loading stay off the stage. The public test was read, not run locally.

### Sources

Sources on <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>:

- The explicit dotted `0.6` beating broadcast `0.3` without a conflict: <code>tests/<wbr>unit_test/<wbr>config/<wbr>test_<wbr>config_<wbr>patch.py:47-56</code>.
- Specificity values, rank construction, ordering and the winner: <code>sglang_omni/<wbr>config/<wbr>patch.py:51-60</code>, <code>sglang_omni/<wbr>config/<wbr>patch.py:82-99</code>, <code>sglang_omni/<wbr>config/<wbr>patch.py:197-199</code>, <code>sglang_omni/<wbr>config/<wbr>patch.py:213-276</code>.
- `require_no_conflicts()` before ordered application: <code>sglang_omni/<wbr>config/<wbr>resolver.py:54-65</code>.

### Next

Step 7 removes the specificity difference. Two explicit patches write different values to `model_path` at the same layer and path depth.

## Step 7 · Equal-rank disagreement raises `DuplicatePatchError`

> **In one line:** Two explicit CLI patches at layer 20 write different values to `model_path` at the same path depth, so `require_no_conflicts()` raises before either value applies.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- This is an independent public resolver fixture, not a continuation of Step 6's memory-fraction pair. It uses the public test's generic `pipeline_config`; no model runs.
- Phase 0 shows dotted CLI writing `model_path = /models/a` and typed `--model-path` writing `/models/b`. Both are explicit at layer 20 and write the same path.
- Phase 1 shows the tie: layer, specificity and path match, but the values disagree.
- Phase 2 raises `DuplicatePatchError` before ordered application.

### Formula and symbols

$$L_a=L_b=20,\quad s_a=s_b=20,\quad d_a=d_b=1,\quad /models/a\ne/models/b\quad\Rightarrow\quad \texttt{DuplicatePatchError}$$

| Symbol | Meaning | Source |
|---|---|---|
| $L_a,L_b$ | Both patches' CLI layer, 20 | `Layer.CLI = 20` |
| $s_a,s_b$ | Both patches' explicit specificity, 20 | `EXPLICIT = 20` |
| $d_a,d_b$ | Both patches' `model_path` depth, 1 | `model_path = 1` |

### The numbers on the stage

| Patch | Layer | Specificity | Path depth | Value |
|---|---:|---:|---:|---|
| Explicit dotted CLI | 20 | 20 | 1 | `/models/a` |
| Typed `--model-path` | 20 | 20 | 1 | `/models/b` |

The identical layer, specificity and path depth cannot choose a winner, and the values disagree. `ConfigResolver.resolve()` calls `require_no_conflicts()` before `ordered()`, so the error stops the merge before either value applies.

### Implementation boundaries

Insertion order remains the final tie-break for accepted patches, but it does not resolve this rejected disagreement. Derived-name handling and model loading stay off the stage. The public test was read, not run locally.

### Sources

Sources on <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>:

- The equal-rank `/models/a` versus `/models/b` conflict and its error: <code>tests/<wbr>unit_test/<wbr>config/<wbr>test_<wbr>config_<wbr>patch.py:79-96</code>.
- Rank construction and the conflict check: <code>sglang_omni/<wbr>config/<wbr>patch.py:82-99</code>, <code>sglang_omni/<wbr>config/<wbr>patch.py:197-199</code>, <code>sglang_omni/<wbr>config/<wbr>patch.py:213-276</code>.
- `require_no_conflicts()` before ordered application: <code>sglang_omni/<wbr>config/<wbr>resolver.py:54-65</code>.

### Next

Step 8 keeps the layer and specificity equal but gives the patches different path depths, so the container applies before its nested key.

## Step 8 · Path depth applies the container first

> **In one line:** Both environment patches are explicit YAML at layer 10; the depth-3 container applies before the depth-4 nested `env.OMP_NUM_THREADS` patch.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- This is an independent public path-depth fixture, not a continuation of Step 7's conflict. It uses the public test's generic `pipeline_config`; no model runs.
- Phase 0 shows nested `env.OMP_NUM_THREADS = 8` at depth 4 and container `env = { EXTRA_FLAG: 1 }` at depth 3. Both are explicit YAML at layer 10.
- Phase 1 compares `3 < 4`. With layer and specificity equal, the smaller path depth applies first.
- Phase 2 applies `env` before `env.OMP_NUM_THREADS`.

### Formula and symbols

$$L=10,\quad s=20,\quad d_{container}=3<d_{nested}=4\quad\Rightarrow\quad env\rightarrow env.OMP\_NUM\_THREADS$$

| Symbol | Meaning | Source |
|---|---|---|
| $L$ | Shared YAML source layer, 10 | `Layer.USER_FILE = 10` |
| $s$ | Shared explicit specificity, 20 | `EXPLICIT = 20` |
| $d$ | Path segment count | `stages.preprocessing.env = 3`; `stages.preprocessing.env.OMP_NUM_THREADS = 4` |

### The numbers on the stage

| Patch | Layer | Specificity | Path depth | Application order |
|---|---:|---:|---:|---|
| Container `env = { EXTRA_FLAG: 1 }` | 10 | 20 | 3 | First |
| Nested `env.OMP_NUM_THREADS = 8` | 10 | 20 | 4 | Last |

`ConfigPatchSet.merge()` concatenates the inputs. `ordered()` compares path depth after the equal layer and specificity, so the result is `env → env.OMP_NUM_THREADS`.

### Implementation boundaries

Other path-depth cases are not expanded. Derived-name handling and model loading stay off the stage. The public test was read, not run locally.

### Sources

Sources on <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>:

- The container `env` patch applying before nested `env.OMP_NUM_THREADS`: <code>tests/<wbr>unit_test/<wbr>config/<wbr>test_<wbr>config_<wbr>patch.py:58-67</code>.
- Explicit layer and specificity values, rank construction, merging and ordering: <code>sglang_omni/<wbr>config/<wbr>patch.py:51-60</code>, <code>sglang_omni/<wbr>config/<wbr>patch.py:82-99</code>, <code>sglang_omni/<wbr>config/<wbr>patch.py:170-172</code>, <code>sglang_omni/<wbr>config/<wbr>patch.py:213-276</code>.

### Next

Step 9 returns to Step 2's Qwen configuration and explains why its seven stages use six processes.

## Step 9 · Seven stages, six processes

> **In one line:** This configuration places `talker_ar` and `code2wav` in one process, so seven stages start six stage processes.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- The left side lists the model topology's seven stages in their source construction order.
- Each phase forms one process box on the right. The first five hold one stage each. The blue `talker_ar` box forms with `talker_ar`, then `code2wav` joins that same box in the last phase.
- `CPU` means no stage in that process has a GPU assignment. `GPU 0` means every stage in the box uses the same GPU as Step 1.
- The count covers stage processes only, not their parent launcher. This reading did not start the model locally.

### The numbers on the stage

The first five processes hold one stage each, and the last holds two:

$$1 + 1 + 1 + 1 + 1 + 2 = 7\ \text{stages}$$

$$5 + 1 = 6\ \text{stage processes}$$

The process count falls because two stages share, not because a stage disappears. All five GPU memory budgets from Step 1 remain: `code2wav` still uses GPU 0 but shares the `talker_ar` process.

### How the configuration becomes processes

`COLOCATED_SPEECH_PROCESSES` assigns a `process` name to each stage. Both `code2wav` and `talker_ar` receive the name `talker_ar`. Topology groups stages by that name, and each group becomes one `StageWorkerProcessSpec`; the runner creates one stage process per group.

### Scope and sources

Sources on <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>:

- The seven stages and their construction order: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:268-302</code>.
- The default process names and `code2wav` joining `talker_ar`: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:305-318</code>.
- The colocated configuration sets both `thinker_gpu` and `talker_gpu` to 0: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:499-521</code>. The `preprocessing` and `decode` constructors have no `gpu` argument: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:57-87</code>, <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:192-199</code>.
- Process groups form by `process` name: <code>sglang_omni/<wbr>config/<wbr>topology.py:365-382</code>.
- Each group produces one process specification: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:244-260</code>; each specification starts one child process: <code>sglang_omni/<wbr>pipeline/<wbr>stage_<wbr>workers.py:422-456</code>.

### Next

The next diagram groups Step 9's six processes into GPU and CPU-only groups. Step 11 then checks when those processes become a started runner.

## Step 10 · Four processes use GPU, two use only CPU

> **In one line:** Step 9's six processes split by device: four use GPU 0 and two use only CPU, still six in total.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- Here, a device means a GPU or CPU; this step groups Step 9's six processes by that one distinction.
- Each phase adds one of Step 9's process cards to its device group, and the group counters rise with the cards. The blue group ends with four processes using the same GPU 0 as Step 1. `GPU 0` identifies that one card; it does not mean four cards.
- `preprocessing` and `decode` in the gray group have no GPU setting and run only on CPU.
- One box still represents one process. The `talker_ar` box lists both `talker_ar` and `code2wav`, but counts once.
- Blue marks the group and processes using GPU 0; gray marks the CPU-only group and processes.

### The numbers on the stage

| Device | Processes | Count |
|---|---|---:|
| GPU 0 | `image_encoder`, `audio_encoder`, `thinker`, `talker_ar` | 4 |
| CPU only | `preprocessing`, `decode` | 2 |

$$4 + 2 = 6\ \text{processes}$$

This counts processes, not stages. The four GPU processes hold five GPU stages because `talker_ar` holds two; each CPU process holds one stage.

### How the configuration chooses devices

The colocated configuration sets both `thinker_gpu` and `talker_gpu` to 0. `image_encoder`, `audio_encoder`, `thinker` and `code2wav` use `thinker_gpu`; `talker_ar` uses `talker_gpu`. All five stages therefore land on GPU 0. The `preprocessing` and `decode` constructors have no `gpu` parameter. Topology then resolves a device for each process group from Step 9.

### Scope and sources

This step reads one colocated configuration; it does not start the model locally or measure CPU and GPU use. Sources on <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>:

- Device arguments for all seven stages: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:268-302</code>.
- Both GPU arguments set to 0: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:499-521</code>.
- The two CPU-stage constructors have no `gpu` parameter: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:57-87</code>, <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:192-199</code>.
- Process grouping and per-group GPU resolution: <code>sglang_omni/<wbr>config/<wbr>topology.py:365-382</code>.

### Next

The next step starts these processes. A request route opens only after the runner finishes its readiness checks.

## Step 11 · Ready processes before a started runner

> **In one line:** The runner spawns six processes, waits for them to become ready, registers their stages and sets `started = true`; a process death during startup leaves the request route closed.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- A **wave** is a set of processes spawned together. **Ready** means a process has finished starting.
- The left panel follows the same `thinker` process as Step 10 through a successful start. `spawn` starts all six processes. `wait_wave_ready` finishes after all six report ready. `register_stage` gives the request coordinator their stage addresses. Only then does `started = true` open the request route.
- The right panel is a separate start, not another state of the successful runner. This time `thinker` dies while the runner waits. `start()` raises an error, registration is not reached, `started` stays false and the request route stays blocked.
- Blue marks finished actions, orange marks an action still running, red marks the failure and gray marks actions not reached. The two panels compare code order; neither panel is a local model launch.

### The numbers on the stage

The six processes come from Step 9 and keep Step 10's device assignments. The figure uses one constructed startup wave containing those six processes.

| Startup fact | Successful run | Separate failed run |
|---|---|---|
| Processes spawned | 6 | 6 |
| Ready processes | 6 | Not all six; `thinker` died |
| Stage registration | After the wave is ready | Not reached |
| `started` | `true` | `false` |
| Request route | Open | Blocked |

### How `start()` enforces the order

For each wave, `start()` calls `group.spawn(ctx)` and awaits `wait_wave_ready`. The wait also checks groups that already became ready, so a later death cannot pass unnoticed while another group starts. After every wave finishes, the runner registers every stage endpoint and sets `started = true`.

A startup death raises `RuntimeError`. The exception path cleans up the failed start and rethrows, so the serving path never reaches a runner marked started. The coordinator object starts before the child processes; **blocked** here means that no successfully started runner accepts the request route, not that the coordinator object never existed.

**Elsewhere, not this step.** Step 12 shows a ready group's later death. Step 18 constructs a two-wave weight-sharing start, Step 20 adds the MPS startup gate, and Step 24 checks the timeout argument each wave receives. This step's example leaves MPS off. Step 14 covers failure cleanup without MPS.

### Scope and sources

Sources on <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>:

- Wave spawn, readiness wait, stage registration and `started = true`: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:792-828</code>.
- Startup death checks while waiting and after each wave: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:809-813</code>, <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:879-916</code>.

### Next

Step 12 animates the ready-group check. Step 14 returns to this step's failed run and follows it into `cleanup_on_failure()`. Step 18 constructs a two-wave weight-sharing start, Step 20 adds its MPS startup gate, and Step 28 returns to the successful run's request route.

## Step 12 · A ready group still gets checked

> **In one line:** `gen@r0` becomes ready and then dies while `gen@r1` is still starting; `wait_wave_ready()` raises, its `finally` cancels the remaining wait, and this failed start never reaches registration.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- This uses the public test's two constructed groups, `gen@r0` and `gen@r1`, with `weight_share="off"` and no reported failure. Each test group holds one process, and both groups belong to one startup wave. The stage draws those two processes and their code names. This is a code fixture, not a model launch.
- The **ready list** is the implementation's `ready_groups`. It contains a group only after `wait_ready()` has returned and the runner has appended the completed wait task. It is a memory, not a count of live processes. The runner keeps checking these groups while other groups start. `wait_wave_ready()` is the readiness check named on the stage.
- First `gen@r0.wait_ready()` returns. Then `gen@r1.wait_ready()` marks `gen@r0` dead before the runner appends it to the ready list. Phase 1 therefore shows the exit with `0 / 2`; phase 2 shows `1 / 2` with the exit already set. The runner's next check finds `gen@r0.any_dead()` even though `gen@r1` has not finished starting.
- `wait_wave_ready()` then raises `RuntimeError`. The card calls this a startup error and shows `gen@r0 exited` from the source message. In the `finally` block, the runner cancels and gathers the remaining wait for `gen@r1`. Only after that `finally` does the error reach `start()`; its cleanup and outward rethrow are not drawn.
- Orange marks a process still starting, red marks the ready group's exit and startup error, and gray marks inactive or unreached work. The second process stays orange because it is still starting; only its wait turns gray when cancelled. The cancellation does not terminate that process. `started` stays false and the request route stays closed.

### The numbers on the stage

The ready-list counter records list membership, not how many groups are still alive:

$$R=1,\quad G=2,\quad R<G$$

| Symbol | Meaning | Value on this stage |
|---|---|---|
| $R$ | Groups that entered `ready_groups` | 1 after phase 2, with `gen@r0` already marked dead |
| $G$ | Groups in this startup wave | 2 |

The sequence is `0 / 2` through phase 1, then `1 / 2` at phase 2. The exit is already set when the runner appends the group, and the list retains that group. One listed group plus one group still starting is not a ready wave. Registration remains unreached in every phase; `started = false` never changes.

### How supervision reaches the error

`wait_wave_ready()` creates one wait task per group. `gen@r0.wait_ready()` returns, then `gen@r1.wait_ready()` sets `gen@r0.dead = true` before waiting forever. When the runner handles the completed `gen@r0` task, it appends that group to `ready_groups` with the death already set. The next check finds `gen@r0.any_dead()` and raises `Stage process(es) died during startup: gen@r0 exited`.

The `finally` block cancels all wait tasks still in the mapping and gathers them with `return_exceptions=True`. Only after this block finishes can the exception propagate to `start()`. Registration happens only after every wave returns from this wait and passes the later death check. The error therefore prevents both registration and `started = true`.

**Not expanded in this deep dive.** Step 13 draws the public test's separate reported-failure branch, also with `weight_share="off"`. Its weight-sharing variants stay off the stage. The test asserts the final `RuntimeError`; the ready-list states and pending-wait cancellation above come from the implementation. Child termination, channel closing and coordinator cleanup are not drawn. The public test was read, not run locally.

### Scope and sources

Sources on <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>:

- Wave startup, registration and `started = true`: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:792-828</code>.
- Wait-task creation, the persistent `ready_groups` checks, the exact startup error and pending-wait cancellation: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:879-916</code>.
- `StillStartingGroup` and the public ready-then-dead test: <code>tests/<wbr>unit_test/<wbr>pipeline/<wbr>test_<wbr>weight_<wbr>share_<wbr>runner_<wbr>wiring.py:235-255</code>, <code>tests/<wbr>unit_test/<wbr>pipeline/<wbr>test_<wbr>weight_<wbr>share_<wbr>runner_<wbr>wiring.py:258-275</code>.

### Next

Step 13 keeps these two groups but selects the reported-failure branch instead of process death. Step 14 returns to Step 11's separate `thinker` failure and cleans up that failed runner's resources. Step 18 constructs a two-wave weight-sharing start.

## Step 13 · A ready group can report failure

> **In one line:** `gen@r0` reports failure after becoming ready, while `any_dead()` stays false; `wait_wave_ready()` raises, cancels the other wait and skips registration.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- This keeps Step 12's two public test groups and `weight_share="off"`, meaning that these test processes do not share model weights. It changes `reported_failure` to `true`. Each group holds one test process in the same startup wave. This is a code fixture, not a model launch.
- The **ready list** still contains a group only after `wait_ready()` has returned and the runner has appended the completed wait task. `failure_summary()` is a group's own error message. A non-empty message means failure even when the separate exit check, `any_dead()`, is false.
- First `gen@r0.wait_ready()` returns. Before the runner appends that group to the ready list, `gen@r1.wait_ready()` has already set its failure message to `gen@r0 failed` without setting the exit flag. Phase 1 therefore shows `ready ✓` with `0 / 2`; phase 2 shows `1 / 2` with the failure already present.
- `wait_wave_ready()` reads that failure message and raises. Its `finally` cancels and gathers the remaining wait for `gen@r1`. Registration stays unreached, `started = false`, and the request route stays closed.
- Blue marks the group that reported ready, orange marks a process still starting, and red marks the reported failure and startup error. Gray marks the cancelled wait and the inactive registration and runner-start panels. Red does not mean a process exited in this step. Cancelling the second wait does not terminate its process.

### The numbers on the stage

$$R=1,\quad G=2,\quad D=\mathrm{false},\quad F\neq""$$

| Symbol | Meaning | Value on this stage |
|---|---|---|
| $R$ | Groups that entered `ready_groups` | 1 after phase 2 |
| $G$ | Groups in this startup wave | 2 |
| $D$ | `gen@r0.any_dead()` after the reported failure | `false` |
| $F$ | `gen@r0.failure_summary()` after the reported failure | `gen@r0 failed`, not the empty string `""` |

The ready-list sequence is `0 / 2` through phase 1, then `1 / 2` at phase 2. The failure is already present when the runner appends the group. The stage shows $D=\mathrm{false}$ as `any_dead() = false · no exit seen`; it does not claim to measure the real process's health.

### How a failure message stops startup

`StillStartingGroup.wait_ready()` sets the ready group's `failure` field to `gen@r0 failed`. It leaves that group's `dead` field false, then keeps waiting. The fake group's `failure_summary()` returns the new message, while `any_dead()` continues to return false.

The runner creates both wait tasks before it awaits `asyncio.wait()`. When the first task completes, `gen@r1` has already set the failure. The runner appends `gen@r0` to `ready_groups`, then checks `failure_summary()` before `any_dead()`. The non-empty message is enough to raise `RuntimeError: Stage process failure during startup: gen@r0 failed`. No process-death flag is required.

The `finally` block cancels every wait still in the mapping and gathers those tasks with `return_exceptions=True`. Registration runs only after every wave passes this wait and the later death check, so this error prevents registration and `started = true`.

**Not expanded in this deep dive.** The public test asserts the final error matching `gen@r0 failed`; the intermediate list states and wait cancellation come from the implementation. The test's weight-sharing variants and all later cleanup stay off this stage. The public test was read, not run locally.

### Scope and sources

Sources on <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>:

- Wave startup, registration and `started = true`: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:792-828</code>.
- The failure-before-death checks, exact startup error and pending-wait cancellation: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:879-916</code>.
- `StillStartingGroup`, the `reported_failure` parameter and the public expected error: <code>tests/<wbr>unit_test/<wbr>pipeline/<wbr>test_<wbr>weight_<wbr>share_<wbr>runner_<wbr>wiring.py:235-255</code>, <code>tests/<wbr>unit_test/<wbr>pipeline/<wbr>test_<wbr>weight_<wbr>share_<wbr>runner_<wbr>wiring.py:258-275</code>.

### Next

Step 14 returns to Step 11's separate `thinker` failure and follows that failed runner into resource cleanup. It does not continue this two-group fixture.

## Step 14 · A failed start returns its resources

> **In one line:** In this constructed example, all five remaining children exit and the runner closes its parent resources before rethrowing the original error; no request route opens.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- This continues Step 11's separate failed start. Six children spawned, but `thinker` is already dead, so five live children remain to reap.
- `cleanup_on_failure()` is the runner's failed-start cleanup routine. **Cleanup** means returning the resources that `start()` already created.
- The phases group work by resource type and change one resource at a time. The runner terminates the five children and waits for them to exit, closes the control channels, empties the process list, cancels the completion task, stops the request coordinator and closes the runtime directory. In code, each group finishes its own child and channel cleanup before the next group; Step 15 expands that per-group interleaving with the same five children. The process list is `self.groups` in the implementation.
- **Control channels** are the paths that carry process messages. The **completion task** is the background job that collects results. The **runtime directory** is the shared folder used for process communication.
- Blue marks a state that has changed; gray marks a state not yet changed. The blue legend appears only after the first change, and the gray legend disappears after the last one. `stop() returned` and `close() returned` describe calls that completed in this constructed example, not a guarantee for every failure path.
- Only the last phase gives the original `RuntimeError` to the code that called `start()`. **Rethrow** means passing on that same error rather than replacing it. `started` remains false and the request route remains blocked throughout.

### The numbers on the stage

The process count comes from Step 9, and `thinker`'s death comes from Step 11:

$$6 - 1 = 5$$

Six spawned children minus the one dead `thinker` leaves five live children to reap.

| Resource | Before cleanup | After its phase |
|---|---|---|
| Other child processes | 5 alive | 0 alive; each exit awaited |
| Control channels | Open | Closed |
| Process list | 6 listed | Empty list |
| Completion task | Running | Cancelled |
| Request coordinator | Running | `stop()` returned |
| Runtime directory | Open | `close()` returned |

These are source-derived state changes, not timings or resource measurements.

### How the cleanup sequence works

`start()` catches `BaseException`, awaits `finish_despite_cancellation(self.cleanup_on_failure())` and then uses a bare `raise` to preserve the original error. The coordinator and completion task start before the child processes, so they also need cleanup after a partial start.

For each process group, cleanup terminates every live child and joins every child. A child still alive after `join(timeout=5)` is killed and joined again with `join(timeout=2)`. Those two values are timeout arguments, not measured startup durations. Cleanup then closes that group's control channels. After all groups, it clears the group list, cancels and awaits the completion task, stops the coordinator and closes the runtime directory.

**Failure boundaries, not drawn.** This stage constructs the no-MPS path with every cleanup call returning normally and all five children exiting. The second timed `join()` can return while a child remains alive; the implementation does not check `is_alive()` afterward, so a returning cleanup call does not prove zero survivors. MPS client retirement and `close_mps()` are outside this no-MPS step; Step 22 covers them in a separate failed start. The implementation suppresses an exception from `coordinator.stop()`; Step 17 draws that branch and the later directory close. It logs an `OSError` if directory removal fails, and only suppresses `asyncio.CancelledError` while awaiting the completion task. It also sets the completion-task, coordinator and runtime-directory references to `None`; those assignments are not drawn. The picture does not claim that cleanup always finishes or that the directory always disappears.

### Scope and sources

Sources on <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>:

- Coordinator and completion-task creation before child spawn: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:708-751</code>.
- Original-error capture, cleanup and rethrow: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:841-862</code>.
- Child reaping, channel closing, group clearing and parent-resource cleanup: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:1120-1155</code>; control-channel contents: <code>sglang_omni/<wbr>pipeline/<wbr>stage_<wbr>workers.py:609-618</code>.
- Completion-task cancellation and runtime-directory reference clearing: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:1025-1043</code>; directory close and removal errors: <code>sglang_omni/<wbr>pipeline/<wbr>runtime_<wbr>config.py:50-77</code>.
- The public `test_cancelling_startup_without_mps_still_reaps_the_children` test independently proves that a cancelled no-MPS start closes control channels and stops the coordinator: <code>tests/<wbr>unit_test/<wbr>pipeline/<wbr>test_<wbr>weight_<wbr>share_<wbr>runner_<wbr>wiring.py:303-318</code>. It uses a different fixture, not this `thinker` example.
- The launcher does not call `stop()` a second time after a failed `start()`: <code>tests/<wbr>unit_test/<wbr>pipeline/<wbr>test_<wbr>ipc.py:1525-1549</code>.

### Next

Step 15 expands the same five children into the code's per-group order. Step 16 then isolates the branch where a child remains alive after the first timed join. Step 18 constructs a two-wave weight-sharing start, and Step 28 returns to Step 11's successful request route.

## Step 15 · Each group finishes before the next

> **In one line:** Group 0 finishes two children and its own channels before group 1 starts three children; parent resources close only after both groups.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- This is the same no-MPS failed start as Step 14, with five live children remaining. The **2 + 3 partition** is constructed for this closer view: group 0 has two children and group 1 has three. The pinned implementation supplies their cleanup order, not this exact partition or a public test fixture.
- Event numbers 1–7 show the order. `terminate()` asks a child to exit. `join(timeout=5)` waits up to five seconds for each child's exit. `close_control_channels()` closes the paths that carry this group's process messages.
- Events 1–3 finish group 0's terminate, join and channel close. Only then do events 4–6 start group 1's same three operations. Group 1 stays gray while group 0 is unfinished.
- Every child exits after the first join in this constructed example, so neither `kill()` nor the second timed join runs. Event 7 then clears the process list, cancels the completion task, stops the coordinator and closes the runtime directory. These are the same parent resources as Step 14.
- Blue marks a finished call, orange marks the call running now, and gray marks work not reached. The phases advance one numbered event at a time; the final phase leaves every event blue.

### The numbers on the stage

$$C_0=2,\qquad C_1=3,\qquad C=C_0+C_1=2+3=5,\qquad T=5\ \text{s}$$

| Symbol | Meaning | Source |
|---|---|---|
| $C_0$ | Children assigned to group 0 in this view | Constructed partition: 2 |
| $C_1$ | Children assigned to group 1 in this view | Constructed partition: 3 |
| $C$ | Live children remaining from Step 14 | $C_0+C_1=5$ |
| $T$ | Timeout argument for each first `join()` | `mp_runner.py:1133` |

The two group counts sum to Step 14's five remaining children. The timeout is a wait limit, not a measured duration. The animation's 1.4-second phase spacing is only a reading pace.

### Why the next group waits

`cleanup_on_failure()` loops over process groups. Within one iteration, it terminates every live child, joins the children, handles any child still alive, and closes that group's control channels. The loop does not start the next group before those channel closes finish. After the loop, the runner clears the group list and handles the completion task, coordinator and runtime directory.

**Not expanded in this deep dive.** Step 16 draws the branch that uses `kill()` and `join(timeout=2)`. Step 17 draws a cleanup exception. Step 22 covers MPS cleanup in a separate failed start; the original-error rethrow stays off this stage. No public test specific to this constructed 2 + 3 partition is claimed; the phases derive from the pinned implementation, not a recorded model or process run.

### Scope and sources

Sources on <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>:

- The per-group loop, child reaping, first timeout and channel closing, followed by parent-resource cleanup: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:1120-1155</code>.
- Control-channel contents: <code>sglang_omni/<wbr>pipeline/<wbr>stage_<wbr>workers.py:609-618</code>.
- The public no-MPS cancellation test supports the broader cleanup path but uses a different fixture and does not assert this 2 + 3 sequence: <code>tests/<wbr>unit_test/<wbr>pipeline/<wbr>test_<wbr>weight_<wbr>share_<wbr>runner_<wbr>wiring.py:303-318</code>. It was read, not run locally.

### Next

Step 16 starts a separate one-group example where a child is still alive after the first timed join.

## Step 16 · A child still alive after the first wait

> **In one line:** In a separate source-derived failed start, one child is still alive after `join(timeout=5)`, so the runner calls `kill()`, waits again and then closes that group's control channels.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- This is a new constructed run with one process group and one live child. It is not Step 14's run where all five children exited.
- `terminate()` asks a child to exit. `kill()` forces it to stop. `join(timeout=N)` waits up to `N` seconds for an exit; the timeout does not prove that an exit happened.
- The phases show one call or check at a time: `terminate()`, the first timed `join()`, the liveness check, `kill()`, the second timed `join()`'s return, then `close_control_channels()`.
- The red state records the result of the check after the first join: the child was alive at that check. Orange marks work in progress: a running call or the child's stop after a signal. Blue means a call returned. Gray marks a call not reached. Each colored swatch sits beside the state it explains.
- The child card has no status color before cleanup or after the second join. Its final `exit NOT PROVED` state is deliberate: the implementation makes no later `is_alive()` call. A returned second join does not prove that the child exited.

### The numbers on the stage

$$T_1=5\ \text{s},\qquad T_2=2\ \text{s}$$

| Symbol | Meaning | Source |
|---|---|---|
| $T_1$ | Timeout argument to the first `join()` | `mp_runner.py:1133` |
| $T_2$ | Timeout argument to the second `join()` after `kill()` | `mp_runner.py:1136` |
| $C$ | Live children in this constructed group | $C=1$ |

These are source timeout arguments and one constructed child count, not measured durations. The animation's 1.4-second phase spacing is only a reading pace.

### Why `kill()` follows the first timed join

For each group, `cleanup_on_failure()` first calls `terminate()` on each live child. It then joins every child with `join(timeout=5)`. If `is_alive()` is still true, the implementation calls `kill()` and `join(timeout=2)`, then closes that group's control channels. It does not call `is_alive()` again after the second join.

**Not expanded in this deep dive.** Step 14 covers the process list, completion task, coordinator, runtime directory and original-error rethrow. Step 22 covers MPS client retirement in a separate failed start; other groups stay off this stage. No public unit test specific to this escalation branch was found; the phases above derive from the pinned implementation, not a recorded process run.

### Scope and sources

Sources on <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>:

- Live-child termination, the first timed join, the liveness check, `kill()`, the second timed join and channel closing: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:1120-1139</code>.
- Failed-start cleanup followed by the original-error rethrow: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:841-862</code>. Step 14 draws that later parent-level sequence.

### Next

Step 17 follows another failed start whose `coordinator.stop()` raises during cleanup.

## Step 17 · Cleanup ignores its own error

> **In one line:** `coordinator.stop()` raises a second error, but the runner ignores it, closes the runtime directory in this example, and gives the caller the original startup error.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- This is a new source-derived failed start, not Step 14's run where every cleanup call returned. The original startup error is the constructed shorthand `thinker exited`. The completion task was cancelled before this step begins.
- A **cleanup error** is a second error raised while returning resources. Here `coordinator.stop()` raises the constructed message `coordinator.stop() failed`. It is not the error that made startup fail.
- The phases show `coordinator.stop()` waiting, then raising. The runner ignores that exception and clears its saved way to reach the coordinator; this does not prove the coordinator stopped. Cleanup then reaches the runtime directory, whose `close()` returns in this constructed example.
- Only the last phase gives an error to the caller of `start()`. It receives the original `thinker exited` error, not the cleanup error. `started` stays false and the request route stays blocked.
- Orange marks the stop call in progress, red marks its failure, blue marks a finished handling step, and gray marks work not reached. Before phase 2, the second slot says `not raised yet`; after the cleanup error appears, both error names remain visible beside their different roles.

### The numbers on the stage

The run has two errors. One is delivered and one is ignored:

$$E=2,\qquad D=1,\qquad S=E-D=1$$

| Symbol | Meaning | Value on this stage |
|---|---|---|
| $E$ | Errors raised in this constructed run | 2: the original startup error and the cleanup error |
| $D$ | Errors delivered to the caller | 1: `thinker exited` |
| $S$ | Cleanup errors suppressed by the runner | 1: `coordinator.stop() failed` |

The two errors have different jobs. The cleanup error does not replace the original error, and the count of delivered errors stays one.

### How the original error survives cleanup

`cleanup_on_failure()` cancels and awaits the completion task before this step. It then calls `await self._coordinator.stop()` inside `try / except Exception`. The empty `except` body suppresses that cleanup exception. Here the **coordinator reference** is the runner's saved way to reach the coordinator. The next statements clear that saved reference to `None` and call `self.close_runtime_dir()`. Clearing the saved reference does not prove the coordinator stopped.

`start()` caught the earlier failure as `startup_error`. After `finish_despite_cancellation(self.cleanup_on_failure())` finishes, its bare `raise` rethrows that saved startup error. This is why the caller does not receive the later `coordinator.stop()` exception.

**Not expanded in this deep dive.** The original message and the cleanup message are constructed labels, not a recorded process run or exact public-test fixture. This example makes directory closing return normally; `IpcRuntimeDir.close()` separately logs an `OSError` if removal fails. Completion-task errors other than `asyncio.CancelledError` and the other reference assignments stay off the stage. Step 22 covers MPS cleanup in a separate failed start.

### Scope and sources

Sources on <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>:

- Original-error capture, cleanup, and the bare rethrow: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:841-862</code>.
- Completion-task cancellation and reference clearing: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:1025-1043</code>.
- `coordinator.stop()` exception suppression, clearing the saved coordinator reference, and the later runtime-directory call: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:1120-1155</code>.
- Runtime-directory closing and its separate `OSError` logging boundary: <code>sglang_omni/<wbr>pipeline/<wbr>runtime_<wbr>config.py:50-77</code>.

No public test specific to this cleanup-error branch was found or run.

### Next

Step 18 leaves this failed start and constructs a successful two-wave weight-sharing start.

## Step 18 · Two startup waves before registration

> **In one line:** In this constructed weight-sharing start, the first process finishes its wave before the second process starts, and the runner registers stages only after both waves are ready.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- **Weight sharing** means that processes use the same model weights. The first process loads those weights. The second process uses the first process's weights. This example has one process in each role on one GPU, which the heading names.
- A **wave** is a set of processes spawned together, as in Step 11. Wave 1 contains only the first process. Its card moves from `spawn → wait_wave_ready` to `ready ✓`, and the counter becomes `waves ready = 1 / 2`.
- Wave 2 cannot spawn before wave 1 is ready. The second process then repeats the same states, bringing the counter to `2 / 2`.
- `register_stage` stays unreached through both startup waves. After both are ready, the coordinator stores all stage addresses. Only then does `started = true` open the request route.
- Blue marks a finished wave or action, orange marks the wave currently starting, and gray marks work not reached. The cards show code order in a constructed example, not a model launch.

### The numbers on the stage

The plan has one first process and one second process:

$$W=P_1+P_2=1+1=2\ \text{processes}$$

| Symbol | Meaning | Source |
|---|---|---|
| $P_1$ | Processes in wave 1 | The constructed first process |
| $P_2$ | Processes in wave 2 | The constructed second process |
| $W$ | Total startup processes | $P_1+P_2$ |

The wave-ready counter moves from `0 / 2` to `1 / 2` and then `2 / 2`. These counts describe this minimal example. They are not a rule that every weight-sharing deployment has two processes or one process per wave.

### How `spawn_waves()` enforces the order

With weight sharing off, `spawn_waves()` returns one wave containing every group. With sharing on, it partitions the groups into `leaders_and_rest` and `followers`. The implementation calls the first weight-loading process the **leader** and each later process a **follower**. `start()` awaits `spawn` and `wait_wave_ready` for the first partition before spawning the second. A follower therefore cannot win the startup lock before the leader publishes its weight handles.

Only after every wave finishes does the runner verify MPS when configured, register every stage endpoint, and set `started = true`. This example leaves MPS off, so no MPS card appears. Other non-follower groups would join the leader's first wave; this minimal example has none.

**Not expanded in this deep dive.** Weight-handle export and attachment appear in Ch. 7 Step 5. Step 20 adds MPS verification in a separate constructed start, and Step 24 covers the per-wave startup-timeout argument. Failure cleanup and reverse-order shutdown stay off this stage. Step 14 covers the separate failure-cleanup path.

### Scope and sources

This is a source-derived two-process construction, not a recorded MOSS or Qwen startup trace. Sources on <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>:

- Per-wave spawn and readiness, followed by registration and `started = true`: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:792-828</code>.
- Follower classification, the `leaders_and_rest` then `followers` partitions, and the follower-lock reason: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:871-877</code>, <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:918-933</code>.
- The lowest replica index becomes the leader and later replicas become followers: <code>sglang_omni/<wbr>pipeline/<wbr>weight_<wbr>share.py:112-133</code>. Same-GPU replica grouping and lowest-index selection: <code>sglang_omni/<wbr>pipeline/<wbr>weight_<wbr>share.py:182-230</code>.

### Next

Step 19 keeps the same two-wave layout, but the public test's leader dies while the follower is still starting.

## Step 19 · The ready list continues into wave 2

> **In one line:** With `weight_share="on"`, `gen@r0` enters the ready list in wave 1; wave 2 checks that same entry after the leader dies, raises before registration and cancels the other wait.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- This selects the public ready-then-dead test's `weight_share="on"`, `reported_failure=false` branch. The two fake groups are `gen@r0`, the weight-loading leader, and `gen@r1`, the follower that uses those weights. Each holds one test process. No model runs.
- Step 18 established that **weight sharing** puts the leader and follower in separate **waves**, sets of processes spawned together. The **ready list** from Step 12 is the runner's `ready_groups` memory. It is not a count of live processes.
- Phase 0 starts wave 1 with `0 / 2` groups listed; wave 2 has not spawned. Phase 1 appends the ready leader, changing the counter to `1 / 2`; wave 2 still waits. The same list remains available to the next wave's check.
- Phase 2 spawns the follower and starts its wait. In phase 3, `gen@r1.wait_ready()` sets `gen@r0.dead = true` and keeps waiting. The leader's entry stays in the list with `ready ✓ → exited`. One listed group plus one group still starting is not a ready wave.
- Phase 4 finds `gen@r0.any_dead()` during wave 2's `wait_wave_ready()` and raises the startup error `gen@r0 exited`. Phase 5 runs the `finally` block: it cancels and gathers the remaining wait for `gen@r1`. Cancelling that wait does not terminate the still-starting process.
- Blue marks the leader's completed readiness, orange marks a process still starting, and red marks the leader's exit and the startup error. Solid gray marks unreached work; dashed gray marks a cancelled wait. Registration stays unreached, `started = false`, and the request route stays closed.

### The numbers on the stage

$$G=2,\qquad R=1<G,\qquad D_3=\mathrm{true}$$

| Symbol | Meaning | Value on this stage |
|---|---|---|
| $G$ | Fake groups in the public fixture | 2: `gen@r0` and `gen@r1` |
| $R$ | Entries in `ready_groups` after wave 1 | 1: the leader remains listed |
| $D_3$ | `gen@r0.any_dead()` in phase 3 during wave 2 | `true` |

The counter moves from `0 / 2` to `1 / 2` and never reaches `2 / 2`. It records list membership, not living processes. The leader's exit does not remove its entry, so the wave-2 check can find it.

| Phase | Ready-list entries | Leader | Follower's wait |
|---|---|---|---|
| 0 | `0 / 2` | Starting | Not spawned |
| 1 | `1 / 2` | Ready and listed | Not spawned |
| 2 | `1 / 2` | Ready and listed | Running |
| 3 | `1 / 2` | Exited but still listed | Running; leader already dead |
| 4 | `1 / 2` | Error found | `wait_wave_ready(): ERROR` |
| 5 | `1 / 2` | Error retained | Wait cancelled; process keeps starting |

### How the check crosses the wave boundary

`start()` creates `ready_groups` before iterating over `spawn_waves()`. With sharing enabled, `spawn_waves()` returns `leaders_and_rest` followed by `followers`. This fixture has one group in each partition, so the leader finishes wave 1 before the follower spawns in wave 2.

`wait_wave_ready()` receives the same `ready_groups` list each time. After the leader's completed task is appended in wave 1, the wave-2 loop still checks that entry. `StillStartingGroup.wait_ready()` sets the leader's `dead` field before blocking. The next supervision pass finds `any_dead()` and raises `RuntimeError: Stage process(es) died during startup: gen@r0 exited`.

The `finally` block cancels every wait still in the wave-2 mapping and gathers it with `return_exceptions=True`. Only after that block does the error reach `start()`. Registration happens only after every wave returns and passes the later death check, so this error prevents registration and `started = true`.

**Evidence boundary and not expanded.** The public test parametrizes both `weight_share` settings and both `reported_failure` settings. It asserts the final `RuntimeError` matching `gen@r0 exited` for this selected branch. The two-wave assignment, intermediate ready-list states and pending-wait cancellation come from the pinned implementation. The public test was read, not run locally. The enabled-weight-sharing `reported_failure=true` alternative and all later cleanup stay off this stage. Steps 14–17 cover separate failure-cleanup paths.

### Scope and sources

Sources on <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>:

- Persistent `ready_groups`, per-wave startup, registration and `started = true`: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:791-828</code>.
- Wait-task creation, checks over earlier ready groups, the exact death error and pending-wait cancellation: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:879-916</code>.
- `leaders_and_rest` followed by `followers`: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:918-933</code>.
- `StillStartingGroup`, both parameter lists and the public expected error: <code>tests/<wbr>unit_test/<wbr>pipeline/<wbr>test_<wbr>weight_<wbr>share_<wbr>runner_<wbr>wiring.py:235-275</code>.

### Next

Step 20 starts a separate constructed run with MPS enabled. It does not continue this failed start.

## Step 20 · MPS verifies both processes before registration

> **In one line:** MPS starts before the two weight-sharing waves, each process receives its MPS contact folder and weight-sharing role, and a constructed `2 / 2 present` check passes before registration and `started = true`.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- The header reads `RUNNER CODE + PUBLIC TESTS · mps=on`. Above the cards, `MPS = NVIDIA's shared-GPU service` defines MPS, and `MPS check = both processes are present` defines the check in this two-process example. Blue marks finished work, and gray marks work not reached.
- This separate constructed start uses Step 18's two-wave layout and Step 19's `gen@r0` leader and `gen@r1` follower, but turns MPS on. Its `2 / 2 present` result is constructed for the stage, not asserted by the public tests.
- **Phase 0:** all seven cards are pending: `1 · START MPS`, `2 · MPS CONTACT FOLDER + ROLE`, `3 wave 1 · gen@r0 leader`, `4 wave 2 · gen@r1 follower`, `5 · MPS CHECK`, `6 register_stage`, and `7 started = false · request route closed`.
- **Phase 1:** card 1, `1 · START MPS`, finishes with `mps.start()` and `MPS ready · before either wave`. MPS starts before either wave.
- **Phase 2:** card 2, `2 · MPS CONTACT FOLDER + ROLE`, shows `gen@r0: MPS folder + leader` and `gen@r1: MPS folder + follower`. The contact folder is how a process contacts the MPS service.
- **Phase 3:** card 3 shows `gen@r0 · leader · 1 process` and `spawn → ready ✓`. Wave 2 has not started.
- **Phase 4:** card 4 shows `gen@r1 · follower · 1 process` and `spawn → ready ✓`. Both waves are now ready.
- **Phase 5:** card 5, `5 · MPS CHECK`, shows `2 / 2 present` and `constructed success`.
- **Phase 6:** card 6 shows `stage addresses` and `stored`. Registration follows the completed check.
- **Phase 7:** card 7 shows `started = true` and `request route OPEN`.
- The footnotes read `Runner code + public tests · 2 / 2 is an example.` and `No model or GPU run · next: the real current snapshots.`

### The numbers on the stage

The constructed example manages one leader and one follower:

$$E=1+1=2,\qquad P=2,\qquad \text{stage result}=P/E=2/2$$

| Symbol | Meaning | Value on this stage |
|---|---|---|
| $E$ | Managed processes expected in this constructed example | 2: `gen@r0` and `gen@r1` |
| $P$ | Processes marked present in the constructed success | 2 |
| $P/E$ | The stage's verification summary | `2 / 2 present` |

These symbols transcribe the constructed stage counter. They do not define the real manager's token-based algorithm below, and the public tests do not produce this `2 / 2` result.

### How the startup gate works

The runner source orders `acquire < environment merge < wave 1 < wave 2 < verify < register < started`. MPS acquisition therefore precedes both waves. The two-process environment map comes from `mp_runner.py:773-783`, with the role merge at `mp_runner.py:780-783`, and from `weight_share.env_by_process`, whose role entries are created at `weight_share.py:119-146`.

The MPS contact folder is how a process contacts the MPS service. `runtime.py:479-489` constructs the MPS environment, the named settings passed to a process, including `CUDA_MPS_PIPE_DIRECTORY`, the setting that names this folder. `runtime.py:334-336` creates each process token, and `runtime.py:492-500` performs runtime verification. After both waves become ready, `mp_runner.py:817-826` places verification before `register_stage` and `started = true`. If verification raises, source order prevents registration and `started = true`.

**What the public tests assert.** Public test doubles are small stand-ins used by code tests. The two-wave public test `test_mps_environment_survives_the_weight_share_merge` configures `mps=on` and uses `FakeMps`, one such double. It asserts only `gen@r0`'s `CUDA_MPS_PIPE_DIRECTORY` and leader-role entries after the merge. It does not assert `gen@r1`'s `CUDA_MPS_PIPE_DIRECTORY` or every process's environment. The full two-process environment map comes from the runner and `weight_share.env_by_process` sources above, not from this test's assertions. Its `FakeMps.verify()` only records an event; it does not attach real clients or prove a real `2 / 2` attachment.

The independent `test_mps_hooks_follow_resolved_spawn_lifecycle` asserts `acquire < spawn < ready < verify`, the spawn environment, `fake_mps.verified`, and the final registration mapping. It has no explicit `verify < register` event assertion. That ordering comes from `mp_runner.py:817-826`.

**What the real manager checks.** The runtime creates one unique token per process. Each CURRENT snapshot lists client IDs. The manager looks up each client's token, builds an `observed_tokens` set, subtracts it from the expected tokens, and converts any remainder to missing process names. Step 21 draws that client-ID → observed-token → missing-process chain with the public example and its formula. Snapshots do not accumulate.

`manager.verify()` polls independent CURRENT snapshots until `verify_timeout`. `attachment_verified` succeeds only when one current snapshot contains every expected token. One incomplete snapshot does not immediately raise; the manager raises `MpsError` only if no current snapshot contains every expected token by the deadline. The public manager-level test sets `verify_timeout=0.02` and covers this current-snapshot failure; no runner-level public missing-client test is claimed.

**Derived · not drawn.** The shipped `MpsManager` default is `verify_timeout=30.0`. The public test's `0.02` shortens that deadline for the test. The polling deadline, rather than one incomplete snapshot, determines when the missing-client check raises. This manager timeout is separate from Step 24's public `start(timeout=37.0)` per-wave startup-timeout argument. These timeout arguments are not measured durations.

**Next step.** Step 21 draws the client-ID-to-token lookup, current snapshots and missing-client failure. This step still shows only the constructed `2 / 2 present` success and does not claim either mechanism. The public tests were read, not run locally.

### Scope and sources

This step combines runner source order and public test doubles with a constructed verification success. It does not run a real model or GPU. Sources on <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>:

- Runner acquisition, environment merge, both waves, verification, registration and `started = true`: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:761-828</code>. The two-process environment map and role merge: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:773-783</code>, especially lines 780-783. Verification before registration: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:817-826</code>.
- Token creation: <code>sglang_omni/<wbr>mps/<wbr>runtime.py:334-336</code>. MPS environment construction: <code>sglang_omni/<wbr>mps/<wbr>runtime.py:479-489</code>. Runtime verification: <code>sglang_omni/<wbr>mps/<wbr>runtime.py:492-500</code>.
- Weight-share role creation in `weight_share.env_by_process`: <code>sglang_omni/<wbr>pipeline/<wbr>weight_<wbr>share.py:119-146</code>.
- Manager default `verify_timeout=30.0`: <code>sglang_omni/<wbr>mps/<wbr>manager.py:115-118</code>. Polling independent current snapshots and `attachment_verified`: <code>sglang_omni/<wbr>mps/<wbr>manager.py:433-478</code>. Missing-client `MpsError`: <code>sglang_omni/<wbr>mps/<wbr>manager.py:469-475</code>.
- The two-wave environment-merge test, its limited `gen@r0` assertions and its event-recording `FakeMps.verify()`: <code>tests/<wbr>unit_test/<wbr>pipeline/<wbr>test_<wbr>weight_<wbr>share_<wbr>runner_<wbr>wiring.py:344-387</code>.
- The independent lifecycle test's acquire/spawn/ready/verify order, spawn-environment, `fake_mps.verified` and final-registration-mapping assertions: <code>tests/<wbr>unit_test/<wbr>mps/<wbr>test_<wbr>mps_<wbr>runner_<wbr>wiring.py:362-382</code>.
- The manager-level current-snapshot missing-client test and its `verify_timeout=0.02`: <code>tests/<wbr>unit_test/<wbr>mps/<wbr>test_<wbr>mps_<wbr>manager.py:140-150,364-381</code>.

### Next

Step 21 opens the real manager's current snapshots and its missing-client failure.

## Step 21 · One current snapshot must contain every token

> **In one line:** The public manager test maps client `101` to `owner-a`, then client `202` to `owner-b`; those snapshots never combine, so the test deadline raises `MpsError` for process `a`.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- A **token** is the name tag the runtime gives one process. The expected list maps process `a` to `owner-a` and process `b` to `owner-b`.
- A **CURRENT snapshot** lists the clients, meaning connected programs, right now. The **manager** maps each client ID to its token before comparing the observed tokens with the expected list.
- **Phase 0:** the expected list is ready, but the manager has not read a snapshot.
- **Phases 1–2:** snapshot 1 maps client `101` to `owner-a`, so process `a` is present and process `b` is missing. One incomplete snapshot does not raise yet; the manager keeps checking.
- **Phases 3–4:** snapshot 2 replaces snapshot 1. It maps client `202` to `owner-b`; `owner-a` is gone, so process `a` is now missing.
- **Phase 5:** the comparison shows `{owner-a} + {owner-b} ≠ success`. Later snapshots still contain only `owner-b`; two partial reads never merge into one complete snapshot.
- **Phase 6:** the final comparison keeps `snapshot 1 {owner-a} → snapshot 2 {owner-b}` visible. `MpsError = verification failed · process a missing at deadline` reports the result without denying that `a` appeared in snapshot 1.
- The public test calls `manager.verify()` directly. A separate result row says **Step 20 runner order: `start()` raises · no `register_stage`**. That runner consequence comes from Step 20's source order, not from this unit test calling `start()`.
- Orange marks the current read, red marks the final verification failure, and blue marks the success rule. The client-to-token mapping, missing process and final error are the mechanism.

### The numbers on the stage

The public test expects two process-token pairs:

$$T_{\mathrm{expected}}=\{\texttt{owner-a},\texttt{owner-b}\}$$

$$C_1=\{101\mapsto\texttt{owner-a}\},\qquad C_2=\{202\mapsto\texttt{owner-b}\}$$

$$S_1=\{\texttt{owner-a}\},\qquad S_2=\{\texttt{owner-b}\},\qquad M_1=\{b\},\qquad M_2=\{a\}$$

| Symbol | Meaning | Value on this stage |
|---|---|---|
| $T_{\mathrm{expected}}$ | Tokens expected from processes `a` and `b` | `{owner-a, owner-b}` |
| $C_k$ | One CURRENT snapshot of client-ID → token mappings | `{101 → owner-a}`, then `{202 → owner-b}` |
| $S_k$ | Expected tokens observed after that snapshot's lookup | `{owner-a}`, then `{owner-b}` |
| $M_k$ | Expected process names still missing | `{b}`, then `{a}` |

Verification succeeds only when some current snapshot has $S_k=T_{\mathrm{expected}}$, leaving no missing process. Neither public snapshot satisfies that rule. Their union contains both tokens, but the manager never computes success from that union.

### Why the error waits for the deadline

`classify_clients()` calls `client_token(client.client_pid)` for each client. It adds a token to `observed_tokens` only when that token belongs to the expected set. `manager.verify()` subtracts the observed tokens from the expected tokens and converts the remainder to missing process names. The public fixture maps client `101` to `owner-a` and client `202` to `owner-b`; the numbers are client IDs, not the expected tokens.

The manager sets `attachment_verified = true` only when one current snapshot contains every expected token. Otherwise it keeps checking until `verify_timeout`; only then does it raise `MpsError` naming the processes missing at that deadline. The public test uses `verify_timeout=0.02` and repeats the last `{202 → owner-b}` snapshot after its first two reads.

**Derived · not drawn.** The shipped `MpsManager` default is `verify_timeout=30.0`; the public test shortens it to `0.02`. These are timeout arguments, not measured durations. This manager deadline differs from Step 24's public `start(timeout=37.0)` argument for each startup wave. A successful snapshot containing both tokens is not part of this failure test; Step 20 separately labels its `2 / 2` result as constructed.

### Scope and sources

This is the public manager-level missing-client test, not a model, GPU, `start()` or `register_stage` run. Sources on <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>:

- Client-ID lookup and the `observed_tokens` set: <code>sglang_omni/<wbr>mps/<wbr>manager.py:784-802</code>.
- Expected-token comparison against one current snapshot, polling, `attachment_verified`, and the missing-client `MpsError`: <code>sglang_omni/<wbr>mps/<wbr>manager.py:433-478</code>.
- The shipped default `verify_timeout=30.0`: <code>sglang_omni/<wbr>mps/<wbr>manager.py:115-118</code>.
- The test deadline `verify_timeout=0.02`: <code>tests/<wbr>unit_test/<wbr>mps/<wbr>test_<wbr>mps_<wbr>manager.py:140-150</code>.
- The exact client `101 → owner-a` then client `202 → owner-b` snapshots, the repeated last snapshot, and the assertion that the error names process `a`: <code>tests/<wbr>unit_test/<wbr>mps/<wbr>test_<wbr>mps_<wbr>manager.py:364-381</code>.

The public test was read, not run locally. No runner-level public missing-client test is claimed. Step 20 supplies the separate runner-order consequence shown on this stage.

### Next

Step 22 continues the failed start into MPS cleanup: retire clients before terminating the child, close MPS after the other resources, and preserve the original error.

## Step 22 · Failed starts retire MPS clients before terminate

> **In one line:** The public failed-start tests record `process_start_attempts = {"pipeline"}`, retire the child's MPS clients before `terminate()`, close MPS after the other cleanup, and keep the original `CancelledError` primary even when MPS closing fails.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- Three public tests share a one-process base fixture: MPS enabled and one live child named `pipeline`. The successful and failed-close runs start with `CancelledError`. A separate run starts with `RuntimeError("ready failed")`, then cancels `start()` during retirement; its delivered error is `CancelledError`. These are different runs.
- The stage defines **retire** in plain words: clear the child's GPU state before `terminate()`. Its code card names `retire_mps_clients`. **Attempts** means the processes the runner tried to start; the exact field is `process_start_attempts`.
- Seven cards show the order: record `process_start_attempts`; call `retire_mps_clients`; call `terminate()`; join the child and close its channels; clean the completion task, coordinator and runtime directory; call `close_mps` with the same attempts; rethrow the original error.
- One card finishes per phase. Blue marks finished work, and gray marks work not reached. No next card turns orange or blue at the same time. The retire card must finish before terminate turns blue, and the MPS-close card stays pending until parent cleanup finishes.
- After `close_mps`, two later phases reveal one outcome at a time. A successful close leaves `0` MPS leases, written on the stage as `0 MPS resources held`, and keeps the original error. A failed close shows `MpsDirtyStateError` beside `attached reason`. The deep dive's exact exception is `MpsDirtyStateError: dirty state persisted`, attached as `__cause__`; the original `CancelledError` remains primary.
- The footnotes distinguish the separate public runs and state that no model or GPU ran. The next step makes retirement fail instead.

### The numbers on the stage

The attempted-process set and cleanup order are:

$$A=\{\texttt{pipeline}\}$$

$$\operatorname{retire}(A)\prec\operatorname{terminate}(A)\prec\operatorname{join+channels}\prec\operatorname{parent\ cleanup}\prec\operatorname{close\_mps}(A)$$

| Symbol | Meaning | Value on this stage |
|---|---|---|
| $A$ | Processes whose start was attempted, recorded before cleanup | `{pipeline}` |
| $\prec$ | The call on the left finishes before the call on the right starts | Retire precedes terminate; MPS close follows parent cleanup |
| $L$ | MPS leases left after a successful close | $L=0$ |
| $E$ | Original startup error delivered to the caller | `CancelledError` |
| $C$ | Exception attached as the original error's `__cause__` when MPS closing fails | `MpsDirtyStateError: dirty state persisted` |

The successful path gives $L=0$ and raises $E$. The dirty-close path raises the same $E$ with $C$ as its cause; it does not replace $E$ with $C$.

### Why the two MPS actions sit at different ends

`start()` catches the original exception and records `process_start_attempts()` before generic cleanup. During `cleanup_on_failure()`, every live child first has its MPS clients retired, then receives `terminate()`. Retirement can destroy CUDA contexts that would otherwise keep a stuck child alive. The runner then joins children, closes control channels, clears the group list, cancels the completion task, stops the coordinator and closes the runtime directory.

**Failure boundary expanded in Step 23.** `retire_mps_clients()` is best-effort. If retirement raises, it logs the exception and returns, and `terminate()` still follows. The public tests on this stage cover successful retirement, so their order holds; the stage does not claim that context destruction always succeeds.

Only after that generic cleanup does `start()` call `close_mps(process_start_attempts=A)`. If closing raises, `start()` uses `raise startup_error from cleanup_error`, so the original startup exception remains primary and the MPS-close exception becomes its cause. Steps 14–17 cover the generic failed-start cleanup without MPS. Step 25 covers normal reverse-wave shutdown, which is a different path.

### Scope and sources

This stage combines three public tests that use the same one-process base fixture. The successful and failed-close runs start with `CancelledError`; the cancellation-during-retirement run starts with `RuntimeError("ready failed")` and is cancelled during cleanup. Their outcomes belong to separate runs. Sources on <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>:

- Original-error capture, attempted-process recording, generic cleanup, MPS close and `raise startup_error from cleanup_error`: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:841-869</code>.
- Per-child retirement before `terminate()`, joins, channel closing and parent-resource cleanup: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:1120-1155</code>. Retirement and MPS closing: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:1157-1197</code>.
- Successful startup cancellation, `stage terminate < MPS close`, zero leases and `close_process_start_attempts == {"pipeline"}`: <code>tests/<wbr>unit_test/<wbr>mps/<wbr>test_<wbr>mps_<wbr>runner_<wbr>wiring.py:405-425</code>.
- Cancellation during retirement, `MPS retire pipeline < stage terminate`, `coordinator stop < MPS close`, runtime-directory cleanup and zero leases: <code>tests/<wbr>unit_test/<wbr>mps/<wbr>test_<wbr>mps_<wbr>runner_<wbr>wiring.py:428-458</code>.
- The original `CancelledError` remaining primary with the dirty MPS-close exception as `__cause__`: <code>tests/<wbr>unit_test/<wbr>mps/<wbr>test_<wbr>mps_<wbr>runner_<wbr>wiring.py:461-481</code>.

The public tests were read, not run locally. No model, GPU, real MPS daemon or wall-clock measurement is claimed.

### Next

Step 23 keeps the same kind of live child but makes retirement fail. The runner logs that failure and still calls `terminate()`.

## Step 23 · A failed retirement still leads to terminate

> **In one line:** When `retire_mps_clients()` raises an ordinary exception, it logs the error and returns, so the runner can still terminate the same live child.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- This is a source-derived failure branch with one live `pipeline` child. It is not a public-test fixture, a model run or a GPU measurement.
- **Retire** means try to clear the child's GPU state before an OS signal. **Return** means end only the `retire_mps_clients()` helper, not the whole runner.
- The first card calls `retire_mps_clients`. It turns orange while the attempt is running, then red when the constructed `RuntimeError("retire failed")` replaces the attempt's pending state.
- The second card then turns blue: `logger.error(...)` records the failure and the helper returns. The third card turns blue last: the same child still receives `terminate()`.
- Each state has its own adjacent swatch. Orange means the current attempt, red means the failed retirement, blue means a call that returned, and gray means work not reached.
- The final cards preserve the chain `retirement failed → logged and returned → terminate called`. The stage does not claim that CUDA contexts were destroyed. Joins, channel closing, parent cleanup and MPS closing stay off this slide.

### The numbers on the stage

The attempted-process set and the failure-path order are:

$$A=\{\texttt{pipeline}\}$$

$$F\prec L\prec T$$

| Symbol | Meaning | Value on this stage |
|---|---|---|
| $A$ | The live child followed through the three cards | `{pipeline}` |
| $F$ | The constructed ordinary exception from retirement | `RuntimeError("retire failed")` |
| $L$ | The error log and return from `retire_mps_clients()` | Happens after $F$ |
| $T$ | The OS termination call on the same child | Happens after $L$ |
| $\prec$ | The event on the left finishes before the event on the right starts | $F\prec L\prec T$ |

The order does not prove successful GPU cleanup. It proves only that this ordinary retirement exception does not skip `terminate()`.

### Why terminate still runs

`cleanup_on_failure()` awaits `retire_mps_clients(spec.process_name)` before `p.terminate()`. Inside the helper, `except Exception` catches this constructed `RuntimeError`, calls `logger.error(...)`, and returns. The awaited helper therefore finishes without rethrowing this error, and the caller reaches `p.terminate()`.

This slide uses an ordinary exception deliberately. It does not claim that `asyncio.CancelledError` follows the same branch. The implementation's `except Exception` is the boundary shown here.

### Scope and sources

The branch comes from <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>:

- Per-child `await self.retire_mps_clients(...)` before `p.terminate()`: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:1120-1155</code>.
- The helper's `except Exception`, error log and return: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:1157-1178</code>.

No specific public test covers this exact constructed failure. The public tests in Step 22 cover successful retirement and were read, not run. No model, GPU, real MPS daemon or wall-clock measurement is claimed here either.

### Next

Step 24 returns to the two-wave layout and checks the timeout argument each wave receives.

## Step 24 · Each wave gets the whole timeout argument

> **In one line:** The public test passes `37.0` to `start()`, and both the leader's and the follower's `wait_ready()` receive `37.0` rather than a remainder.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- This public test uses the same two-wave layout as Step 18: one weight-loading leader, then one follower. A **timeout** is the limit on how long a starting process may make no startup progress. It is not a total startup-time measurement.
- The top card shows the single input `runner.start(timeout=37.0)`. Wave 1 first changes from `spawn: not reached` to `spawn → wait_ready`, and its wait receives `timeout=37.0`.
- The leader then becomes ready while the follower still shows `spawn: not reached`. Only after that leader-ready point does wave 2 spawn and call `wait_ready(timeout=37.0)` too.
- The test's fake groups record their arguments in `ready_timeout`. The final panel summarizes the two public checks by placing `37.0 s` beside each role. In the test, those checks are `leader.ready_timeout == 37.0` and `follower.ready_timeout == 37.0`.
- Orange marks the wave currently starting, blue marks a ready and recorded wave, and gray marks work not reached. The changing wait calls and recorded values are the mechanism; the 1.4-second phase spacing is only a reading pace.

### The numbers on the stage

Let $T_0$ be the argument given to `start()`, and let $T_1$ and $T_2$ be the arguments received by the two waves:

$$T_0=37.0\ \text{s}$$

$$T_1=T_2=T_0=37.0\ \text{s}$$

| Symbol | Meaning | Source |
|---|---|---|
| $T_0$ | Timeout argument supplied to `start()` | The public test call |
| $T_1$ | Timeout argument recorded for the leader | `leader.ready_timeout` |
| $T_2$ | Timeout argument recorded for the follower | `follower.ready_timeout` |

This is argument equality, not elapsed-time addition. The two values do not make a 74-second startup measurement. The first wave's wait does not appear in the second call, so nothing is subtracted from the second argument.

### How the argument reaches both waves

Inside `start()`, each iteration of the wave loop calls `wait_wave_ready(wave, ready_groups, timeout)` with the same local `timeout` variable. `wait_wave_ready()` then constructs one `group.wait_ready(timeout)` call per group in that wave. No elapsed duration from an earlier wave enters either call.

The concrete `StageGroup.wait_ready()` keeps a separate progress deadline for each rank. A new startup-progress signal resets that rank's `last_progress`. The no-progress `TimeoutError` fires after the configured interval without progress; a process death has a separate check and its own `RuntimeError`. The test's `FakeGroup.wait_ready()` instead records the argument and returns immediately. The public test therefore proves argument forwarding, not wall-clock behavior or a model launch.

**Not expanded in this deep dive.** The `37.0` value belongs to this test and is not presented as a shipped default. Steps 12–19 cover startup failure and registration. Step 20 covers the MPS startup gate, while this step isolates timeout forwarding. Step 25 covers reverse-order shutdown.

### Scope and sources

Sources on <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>:

- The two-replica, same-GPU, weight-sharing fixture: <code>tests/<wbr>unit_test/<wbr>pipeline/<wbr>test_<wbr>weight_<wbr>share_<wbr>runner_<wbr>wiring.py:42-62</code>.
- `FakeGroup.wait_ready()` recording `ready_timeout`, and the public `start(timeout=37.0)` call with both exact assertions: <code>tests/<wbr>unit_test/<wbr>pipeline/<wbr>test_<wbr>weight_<wbr>share_<wbr>runner_<wbr>wiring.py:152-156,201-214</code>.
- The same `timeout` argument passed into every wave and then into `group.wait_ready(timeout)`: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:787-806,879-889</code>.
- Per-rank progress deadlines and the no-progress timeout: <code>sglang_omni/<wbr>pipeline/<wbr>stage_<wbr>workers.py:479-491,515-576</code>.

The public test was read, not run locally.

### Next

Step 25 keeps the same leader and follower, but plays the public shutdown test in reverse order.

## Step 25 · Shutdown reverses the two waves

> **In one line:** The public test starts the leader before the follower, then shuts down the follower before the leader whose weights it uses.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- The top card keeps the startup order from Step 18: `leader gen@r0 → follower gen@r1`. The second line gives the shutdown order: `follower gen@r1 → leader gen@r0`. `shutdown_waves()` computes that second order with `reverse(spawn_waves())`.
- The follower uses the leader's weights. The stage therefore retires the weight user before the weight source. **Coordinator** means the object that sends each stage its shutdown call.
- The follower card first records `stage_names = ['engine@r1']`, then `shutdown gen@r1 ✓`. Only after that group shutdown returns does the leader card record `['engine@r0']` and `shutdown gen@r0 ✓`.
- The bottom counters separate two events: coordinator calls rise from 0 to 2, and completed group shutdowns rise from 0 to 2. The final record gives the coordinator call order as `['engine@r1'] → ['engine@r0']`.
- Orange marks the wave whose call or shutdown is in progress, blue marks a returned group shutdown, and gray marks a wave not reached. One event changes at a time.

### The numbers on the stage

Let $S$ be the startup sequence and $C$ be the coordinator's stage-name calls:

$$S=(\text{gen@r0},\text{gen@r1})$$

$$\operatorname{reverse}(S)=(\text{gen@r1},\text{gen@r0})$$

$$C=([\text{engine@r1}],[\text{engine@r0}])$$

| Symbol | Meaning | Source |
|---|---|---|
| $S$ | The two startup waves, leader first | `spawn_waves()` |
| $\operatorname{reverse}(S)$ | The two shutdown waves, follower first | `shutdown_waves()` |
| $C$ | The two recorded `shutdown_stages` calls | The fake coordinator in the public test |

The public test also checks `events.index("shutdown gen@r1") < events.index("shutdown gen@r0")`. These are event positions, not durations.

### Why the follower leaves first

A follower's aliased weights depend on the leader process. If the leader exits first, an ordinary follower shutdown can instead become the follower's liveness-monitor abort. `shutdown_waves()` prevents that ordering by reversing the startup waves.

During teardown, each partitioned wave first calls `coordinator.shutdown_stages(stage_names=...)` with that wave's stages. The runner then awaits that wave's `group.shutdown()` calls before moving to the next wave. The fake coordinator and fake groups in the public test record these calls without launching a model.

**Not expanded in this deep dive.** The stage stops after the two group shutdowns. Step 26 draws the later teardown after a second interrupt. Steps 14–17 cover generic failed-start cleanup, and Step 22 covers MPS failed-start cleanup; those are different paths.

### Scope and sources

Sources on <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>:

- `shutdown_waves()` reversing `spawn_waves()`, and the follower-weight dependency: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:918-946</code>.
- Per-wave coordinator calls followed by that wave's group shutdowns: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:1067-1109</code>.
- The public shutdown-order assertion and the two exact coordinator calls: <code>tests/<wbr>unit_test/<wbr>pipeline/<wbr>test_<wbr>weight_<wbr>share_<wbr>runner_<wbr>wiring.py:410-421</code>. The same fixture defines `gen@r0`, `gen@r1` and their `engine@r0`, `engine@r1` stage names at <code>tests/<wbr>unit_test/<wbr>pipeline/<wbr>test_<wbr>weight_<wbr>share_<wbr>runner_<wbr>wiring.py:42-62,112-156</code>.

The public test was read, not run locally.

### Next

Step 26 keeps MPS on and asks what happens when another interrupt cancels `stop()` during this teardown.

## Step 26 · A cancelled stop still releases MPS

> **In one line:** Another interrupt cancels `stop()` while it waits, but `finish_despite_cancellation()` lets teardown close MPS and the parent resources before delivering `CancelledError`.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- This is the public **normal-stop cancellation test**, not Step 22's failed start. A **second interrupt** is another cancel request while `stop()` is already running. The test starts with `started = true` and one MPS resource held.
- `stop()` first sets `started = false` and cancels the monitor task. **Monitor task** means the runner's background health-check loop. `finish_despite_cancellation()` means letting the cleanup finish before the caller receives the cancel.
- The shutdown card turns orange while `shutdown_stages` waits. The next phase marks `stop() cancelled` in red without turning the shutdown card grey. That card then completes, proving that the interrupt did not skip the wave shutdown.
- Only afterward do the cards complete `close_mps()`, `cancel_completion_task()`, `coordinator.stop()`, and finally `groups.clear()` plus `close_runtime_dir()`. Blue marks completed work, orange marks the wait, red marks the interrupt, and grey marks unreached work.
- The final card gives the caller `CancelledError` and shows `0 MPS resources held`. The interrupt reaches the caller after cleanup, not before it.

### Formula and symbols

$$W \prec M \prec T \prec S \prec R \prec X$$

| Symbol | Meaning | Value on this stage |
|---|---|---|
| $W$ | Finish `shutdown_stages` and the wave's `group.shutdown()` | Completes even after the cancel request |
| $M$ | `close_mps()` | `has_leases = false` |
| $T$ | `cancel_completion_task()` | `completion_task = None` |
| $S$ | `coordinator.stop()` | Called after MPS closes |
| $R$ | `groups.clear()` and `close_runtime_dir()` | `groups = []`, directory closed |
| $X$ | Deliver the stop cancellation to its caller | `CancelledError` |
| $\prec$ | The left action finishes before the right action starts | Five cleanup cards, then the outcome |

The stop-entry and interrupt cards define the starting state and the cancellation request, so they are not extra nodes in this chain. The request arrives during $W$ and does not become a new branch that skips $M$, $T$, $S$ or $R$. The public test checks the final `CancelledError`, the MPS close event and `fake.has_leases == false`; the full parent-resource order comes from the pinned implementation.

### Why the resource count reaches zero

The initial MPS resource count is $L_0=1$. Closing MPS changes it to $L_1=0$:

$$L_0=1,\qquad L_1=0$$

A lease is an MPS resource claim. The stage writes the result in plain language as `0 MPS resources held`, while the code assertion is `not fake.has_leases`. Releasing this claim does not prove that a real model or GPU stopped; the public test uses fake objects.

### Implementation boundaries

`stop()` returns immediately when `started` is already false; Step 27 draws that second-stop guard. The normal teardown also handles MPS close errors and an existing fatal error. Those alternatives differ from Step 22's failed-start error chaining and are not expanded here.

The public test cancels the stop task while the fake coordinator's `shutdown_stages` is blocked. It then releases that block and asserts `CancelledError`, an MPS close event and no remaining leases. The test does not assert every parent-resource transition; those transitions above come from `teardown()`. The test was read, not run.

### Sources

Sources on <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>:

- Completion-task and runtime-directory cleanup: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:1025-1043</code>.
- `started = false`, monitor cancellation and `finish_despite_cancellation(self.teardown())`: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:1045-1065</code>.
- Wave shutdown, MPS close, completion-task cancellation, coordinator stop, group clearing and runtime-directory close: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:1067-1116</code>.
- The public second-interrupt fixture, `CancelledError`, MPS close and final `not fake.has_leases`: <code>tests/<wbr>unit_test/<wbr>mps/<wbr>test_<wbr>mps_<wbr>runner_<wbr>wiring.py:648-684</code>.

### Next

Step 27 calls `stop()` again after that cleanup and follows the guard that returns without repeating it.

## Step 27 · A second stop returns at the guard

> **In one line:** After successful cleanup leaves `started = false`, another `stop()` returns at its first guard and runs no teardown or resource-close call.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- This is a source-derived call after Step 26's successful cleanup, not another public-test fixture. The top record shows `started = false`, zero MPS resources held, an empty process-group list and a closed runtime directory.
- **Phase 0:** the second `stop()` call arrives. Its card is orange, while the guard and return cards are grey.
- **Phase 1:** the call card turns blue. The guard card turns orange and evaluates `not started = true` because the first stop already set `started = false`.
- **Phase 2:** the guard and return cards turn blue. The second call leaves `stop()` immediately. Its summary records zero teardown calls, zero resource-close calls and an unchanged cleaned-up state.
- Orange marks the current action, blue marks an action that returned, and grey marks work not reached. Each card carries its own swatch. The resource record does not change.

### The numbers on the stage

$$S=\mathrm{false},\qquad T=0,\qquad C=0$$

| Symbol | Meaning | Value on this stage |
|---|---|---|
| $S$ | The runner's `started` flag after the first stop | `false` |
| $T$ | Teardown calls made by the second `stop()` | 0 |
| $C$ | Resource-close calls made by the second `stop()` | 0 |

The zeros belong only to this second call. The first stop has already completed its cleanup; this example does not erase or repeat that history.

### Why the guard returns immediately

The first line of `stop()` is `if not self.started: return`. The first call sets `self.started = false` before it awaits `finish_despite_cancellation(self.teardown())`. After that teardown returns, another call reaches the same guard with `not self.started = true`, so it returns before monitor cancellation and before another teardown.

The stage therefore shows no second `shutdown_stages`, `close_mps`, `cancel_completion_task`, `coordinator.stop` or `close_runtime_dir` call. Normal-stop MPS-close errors and fatal-error chaining remain outside this example. No specific public test covers this exact second-call construction.

### Scope and sources

Sources on <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>:

- The early `not self.started` guard, setting `started = false`, monitor cancellation and the first call's protected teardown: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:1045-1065</code>.
- The first teardown whose successful end state this example reuses: <code>sglang_omni/<wbr>pipeline/<wbr>mp_<wbr>runner.py:1067-1116</code>.

The source was read at the pinned revision. No model, GPU, real MPS daemon or wall-clock measurement is claimed.

### Next

Step 28 returns to Step 11's separate successful start and draws the request route that opens after `started = true`.

## Step 28 · Eleven hand-offs, one inside a shared process

> **In one line:** For a request with image and audio input and text and sound output, eleven stage hand-offs connect seven stages in six processes; only `talker_ar → code2wav` stays inside one process.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- This is request R. Step 18 showed another constructed start reaching `started = true` after two waves. This panel returns to Step 11's separate successful start, where the same flag opens R's request route.
- The example has both image and audio input and asks for sound output. That choice activates all eleven stage connections shown or listed here.
- A solid box is a stage; a dashed box is one of Step 9's six processes. The shared `talker_ar` process contains both `talker_ar` and `code2wav`.
- The request route forms one arrow at a time, and its counter rises from 0 to 8 main hand-offs. The footnote then adds three more input hand-offs into `talker_ar`: one each from `preprocessing`, `image_encoder` and `audio_encoder`. This formation order explains the diagram; it is not an execution order.
- Ten gray hand-offs cross a process boundary: seven in the main drawing and the three listed below it. The orange `talker_ar → code2wav` hand-off stays inside their shared process.
- An arrow is a data dependency, not a promise about strict timing. One arrow can cover both final data and pieces sent while a stage is still generating; this step does not count messages.

### The numbers on the stage

| Hand-offs | Count |
|---|---:|
| Main drawing | 8 |
| Additional input hand-offs listed below | 3 |
| Total | 11 |
| Cross-process: 7 shown + 3 below | 10 |
| Inside `talker_ar`: `talker_ar → code2wav` | 1 |

$$8 + 3 = 11\ \text{hand-offs}$$

$$10 + 1 = 11\ \text{hand-offs}$$

The process count is still six, and the stage count is still seven. The single internal hand-off does not remove the logical `code2wav` stage.

### How the request selects these routes

`preprocessing` can send inputs to both encoders, `thinker` and `talker_ar`. Each active encoder can send its result to both `thinker` and `talker_ar`. `thinker` sends final data to `decode`; when sound is requested, its generating text stream also goes to `talker_ar`. `talker_ar` then feeds `code2wav`.

The pictured example uses every branch. Requests without an image, without audio input, or without audio output omit the corresponding branches. There is no `decode → talker_ar` edge. `decode` produces text and `code2wav` produces sound; the coordinator merges the completed results, which this diagram does not draw.

### Scope and sources

This step reads static configuration and request-building code; it does not run the model or claim a global execution order. Sources on <code>sglang-omni origin/main@<wbr>5b00b296<wbr>8cfa19cb<wbr>d04b7305<wbr>d18f5bb8<wbr>cc557de2</code>:

- The YAML selects the colocated speech pipeline: <code>examples/<wbr>configs/<wbr>qwen3_<wbr>omni_<wbr>colocated_<wbr>h100_<wbr>bf16.yaml:3-20</code>; the seven stages are constructed at <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:268-302</code>, with the colocated process assignment at <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:305-318</code>, <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:499-520</code>.
- Preprocessing candidates and request-dependent pruning: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:57-87</code>, <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:248-261</code>, <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:556-606</code>.
- Encoder outputs to `thinker` and `talker_ar`: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:90-99</code>, <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:157-164</code>, <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:218-224</code>, <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:207-215</code>, <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:264-275</code>.
- Thinker outputs to `decode` and `talker_ar`: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:167-188</code>, <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:200-204</code>, <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:1162-1204</code>.
- `talker_ar → code2wav`: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:236-253</code>; output-modality selection: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:138-171</code>, <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:229-261</code>.

### Next

The next step compares two independent variants of R: R-A without image input and R-B without image or audio input. It shows which hand-offs disappear while the deployment stays unchanged.

## Step 29 · Requests prune unused hand-offs

> **In one line:** R-A removes image input and keeps eight hand-offs; R-B independently removes both encoder inputs and keeps five. All seven stages and six processes stay deployed.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- Every phase uses Step 28's deployment and keeps text and sound output enabled. R-A removes image input; R-B removes both image and audio input. They are independent variants of R, not successive states of one request. A dimmed encoder is unused for that variant; its stage box and dashed process outline remain visible. On phones, the dimmed encoder itself is labelled `unused here`.
- The first phase repeats the full example with image and audio input: eight main hand-offs plus three input hand-offs into `talker_ar`, giving 11.
- The second phase removes image input for R-A. `preprocessing → image_encoder`, `image_encoder → thinker`, and `image_encoder → talker_ar` disappear, giving $11-3=8$. The image-encoder stage and process do not disappear.
- The third phase starts R-B from R's full 11-hand-off route, restoring the image branch instead of continuing from R-A. The fourth phase removes both input branches for R-B: the three image hand-offs and the three audio hand-offs disappear, giving $11-3-3=5$.
- The final phase keeps separate recap cards for R-A (`11 − 3 = 8`) and R-B (`11 − 3 − 3 = 5`), so a direct or reduced-motion reader can still distinguish the two conditions. The graph draws all five surviving arrows, including `preprocessing → talker_ar`: `preprocessing → thinker`, `preprocessing → talker_ar`, `thinker → decode`, `thinker → talker_ar`, and `talker_ar → code2wav`. All seven stages and six processes are unchanged.
- Arrows show request dependencies, not strict timing. Their disappearance changes the request's route, not the configuration's process list.

### Formula

$$E_0=11$$

$$E_1=E_0-I=11-3=8$$

$$E_2=E_0-I-A=11-3-3=5$$

| Symbol | Meaning | Source |
|---|---|---|
| $E_0$ | Hand-offs with image and audio input | Step 28's full request |
| $I$ | Image-dependent hand-offs removed without image input | `preprocessing → image_encoder`, `image_encoder → thinker`, `image_encoder → talker_ar` |
| $E_1$ | Hand-offs without image input | Eight visible connections in the second phase |
| $A$ | Audio-dependent hand-offs removed without audio input | `preprocessing → audio_encoder`, `audio_encoder → thinker`, `audio_encoder → talker_ar` |
| $E_2$ | Hand-offs without either encoder input | Five visible connections in the last two phases |

### The numbers on the stage

The image branch contributes three hand-offs, and the audio branch contributes another three. The last count is:

$$11-3-3=5$$

The five survivors produce text and sound: preprocessing feeds `thinker` and `talker_ar`; `thinker` feeds `decode` and `talker_ar`; `talker_ar` feeds `code2wav`. The deployment counters stay at seven stages and six processes throughout.

### How request building prunes the route

`resolve_preprocessing_next_stages_speech` calls `encoder_stages_with_model_inputs`, adds `thinker`, and appends `talker_ar` when audio output is requested. An image branch needs `pixel_values` or `pixel_values_videos`; an audio branch needs `input_features`. Missing inputs remove the corresponding encoder from the active list. Step 30 draws the separate `_active = false` veto, and Step 31 draws `_skip = true`.

Each active encoder's `resolve_encoder_next_stages` sends its output to both `thinker` and `talker_ar` when sound is requested. With neither encoder active, those six encoder-related hand-offs vanish. `should_generate_audio_output` remains true in this example, so preprocessing still feeds `talker_ar`, `thinker` still streams to `talker_ar`, and the terminal stages remain `decode` and `code2wav`.

The wait-list resolver applies the related active-branch rule to choose source results. Step 32 draws that separate list; this slide counts hand-offs only. Output-modality selection belongs to Ch. 13 Step 2 and is not reopened here.

### Scope and sources

This is a source-derived set of constructed requests over one static deployment, not a model run or a claim that the process list is edited. Sources on <code>sglang-omni origin/main@<wbr>5b00b296<wbr>8cfa19cb<wbr>d04b7305<wbr>d18f5bb8<wbr>cc557de2</code>:

- Candidate fan-out and stage declarations: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:57-99,157-188,218-253</code>.
- Preprocessing's request-dependent targets and encoder destinations: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:207-215,248-275</code>.
- Active-encoder predicates and exact image/audio input checks: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:556-606</code>.
- Audio-output selection and the fixed speech-output branches: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:138-171,229-261,1162-1204</code>.

### Next

Step 30 keeps `input_features` present but sets `audio_encoder._active = false`, isolating the explicit marker from Step 29's missing-input cases. Step 31 keeps that input and `_active = true`, then adds `_skip = true`.

## Step 30 · A false marker blocks a present input

> **In one line:** `audio_encoder._active = false` removes the audio branch's three hand-offs even though `input_features` is present, leaving eight hand-offs while all seven stages and six processes stay deployed.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- R-C is an independent variant of R, not Step 29's R-A or R-B. It starts with Step 28's full image + audio + sound request and changes only the audio encoder's marker.
- `_active = false` is an explicit off switch for this encoder branch. `input_features` is audio data stored in a tensor, a block of numbers. The tensor stays present in every phase.
- The first phase has `_active = true` and all eleven hand-offs. The second changes only the marker to false. The third removes `preprocessing → audio_encoder`, `audio_encoder → thinker`, and `audio_encoder → talker_ar`, giving $11-3=8$. The final phase repeats that all seven stages and six processes remain.
- The audio stage box and its dashed process outline do not disappear or dim. Only the three request-dependent edges disappear. The visible `input_features` label says that the audio data stays present, so this is not another missing-input case.

### The numbers on the stage

$$E_1=E_0-A=11-3=8$$

| Symbol | Meaning | Source |
|---|---|---|
| $E_0$ | Hand-offs in the full request | Step 28: $11$ |
| $A$ | Audio-dependent hand-offs vetoed by `_active = false` | The three named edges |
| $E_1$ | Hand-offs after the veto | $11-3=8$ |

The eight survivors are `preprocessing → image_encoder`, `preprocessing → thinker`, `preprocessing → talker_ar`, `image_encoder → thinker`, `image_encoder → talker_ar`, `thinker → decode`, `thinker → talker_ar`, and `talker_ar → code2wav`.

### Why the present tensor does not reopen the branch

`has_encoder_model_input()` first refuses `_skip` and then returns false when `_active is False`. Only afterward would it test whether `input_features` is present. The explicit false marker therefore wins over the tensor. `encoder_stages_with_model_inputs()` excludes the audio encoder, so preprocessing loses its audio target and the encoder produces no destinations to `thinker` or `talker_ar`.

The public test includes `_active: false` together with a real `input_features` tensor and expects the audio branch to be excluded. It proves that route exclusion. The $11\to8$ count is derived from this chapter's hand-off map, not asserted by that test. Step 31 draws `_skip`, and Step 32 draws the corresponding public wait-list cases. The public test was read, not run locally.

### Scope and sources

Sources on <code>sglang-omni origin/main@<wbr>5b00b296<wbr>8cfa19cb<wbr>d04b7305<wbr>d18f5bb8<wbr>cc557de2</code>:

- Preprocessing targets and encoder destinations: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:207-215,248-275</code>.
- Active-encoder filtering and the `_active is False` check before `input_features`: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:556-606</code>.
- Public fixture with `_active: false` and `input_features`: <code>tests/<wbr>unit_test/<wbr>qwen3_omni/<wbr>test_<wbr>pipeline.py:963-970</code>; its route assertions: <code>tests/<wbr>unit_test/<wbr>qwen3_omni/<wbr>test_<wbr>pipeline.py:1002-1012</code>.

### Next

Step 31 keeps `_active = true` and `input_features` present, then sets `_skip = true`. Step 32 draws the wait lists selected by these request choices. Step 33 executes a saved `_result` in a separate direct call. Step 34 isolates the model-owned `next` path; Step 35 returns to the three configuration checks.

## Step 31 · `_skip` wins over active input

> **In one line:** `audio_encoder._skip = true` removes the audio branch's three hand-offs even with `_active = true` and `input_features` present, leaving eight hand-offs while all seven stages and six processes stay deployed.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- R-D is another independent variant of R. It starts with Step 28's full image + audio + sound request and changes only `_skip`. The audio data and the explicit `_active = true` marker stay visible throughout.
- An encoder turns audio into numbers the model can read. `_skip = true` is a marker that says not to run this encoder. The first phase has `_skip = false` and all eleven hand-offs. The second changes only that marker to true. The third removes `preprocessing → audio_encoder`, `audio_encoder → thinker`, and `audio_encoder → talker_ar`, giving $11-3=8$. The final phase repeats that all seven stages and six processes remain.
- The audio stage box and its dashed process outline do not disappear or dim. Only the three request-dependent edges disappear. The visible `_active = true` and `input_features = audio data` labels distinguish this case from Steps 29 and 30.

### The numbers on the stage

$$E_1=E_0-A=11-3=8$$

| Symbol | Meaning | Source |
|---|---|---|
| $E_0$ | Hand-offs in the full request | Step 28: $11$ |
| $A$ | Audio-dependent hand-offs refused by `_skip = true` | The three named edges |
| $E_1$ | Hand-offs after the refusal | $11-3=8$ |

The eight survivors are `preprocessing → image_encoder`, `preprocessing → thinker`, `preprocessing → talker_ar`, `image_encoder → thinker`, `image_encoder → talker_ar`, `thinker → decode`, `thinker → talker_ar`, and `talker_ar → code2wav`.

### Why `_skip` wins

`has_encoder_model_input()` first tests `_skip` and returns false when it is set. Only afterward would it test `_active is False` and then whether `input_features` is present. `_skip = true` therefore wins over both `_active = true` and the present tensor. `encoder_stages_with_model_inputs()` excludes the audio encoder, so preprocessing loses its audio target and the encoder produces no destinations to `thinker` or `talker_ar`.

The public test gives both encoders `_skip: true` with `_result: {}` and expects their branches to be excluded. It proves `_skip` route exclusion, but it does not contain this slide's combined `_active = true` and `input_features` fixture. That combination is source-derived from the guard order. The $11\to8$ count comes from this chapter's hand-off map. Step 32 draws wait-source selection. Step 33 draws `_result` execution in a separate direct-call example. The public test was read, not run locally.

### Scope and sources

Sources on <code>sglang-omni origin/main@<wbr>5b00b296<wbr>8cfa19cb<wbr>d04b7305<wbr>d18f5bb8<wbr>cc557de2</code>:

- Preprocessing targets and encoder destinations: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:207-215,248-275</code>.
- Active-encoder filtering and the `_skip` guard before `_active` and `input_features`: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:556-606</code>.
- Public `_skip` fixtures: <code>tests/<wbr>unit_test/<wbr>qwen3_omni/<wbr>test_<wbr>pipeline.py:943-951</code>; the shared route assertions: <code>tests/<wbr>unit_test/<wbr>qwen3_omni/<wbr>test_<wbr>pipeline.py:1002-1012</code>.

### Next

Step 32 uses four public cases to show how these request choices change thinker's wait list. Step 33 follows the fixture's `_result` through a separate direct encoder call. Step 34 isolates `next`, a real field that user-facing YAML still cannot write. Step 35 returns to the three configuration checks.

## Step 32 · Thinker's wait list follows the request

> **In one line:** With `_active` unset, missing audio input removes `audio_encoder` from thinker's required sources; `_active = false` and `_skip = true` also leave only `preprocessing`.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- The **wait list** names the source results `thinker` needs before it can combine and use the request. This step selects that list; it does not show results arriving or a request starting.
- Four independent public cases appear one at a time. They are not states of R. Each fresh case has its own fixture, so the phases are not four edits to one request.
- With audio input only and no image input, the list contains `preprocessing` and `audio_encoder`: two required results. In a fresh fixture with `_active` unset, removing that audio input leaves only `preprocessing`: one required result.
- A fresh case keeps `input_features` present but sets `_active = false`. The audio source still leaves the list. Another fresh case marks both encoders `_skip = true`, and only `preprocessing` remains again.
- Blue rows are the source names returned for `thinker`. The shrinking list is the mechanism. It does not count arrived results, and the arrow between the panels means fixture-to-list selection, not a data hand-off. The final phase keeps all four cases together, including the baseline's two required sources and each exclusion's input.

### Formula

Let $p$ name `preprocessing`, $a$ name `audio_encoder`, and $W$ name the selected wait list:

$$W_0=\{p,a\},\qquad |W_0|=2$$

$$W_1=W_0\setminus\{a\}=\{p\},\qquad |W_1|=1$$

| Symbol | Meaning | Source |
|---|---|---|
| $p$ | The preprocessing source, always required in these cases | The public resolver's fixed first list entry |
| $a$ | The audio-encoder source, present only when its branch is active | The request fixture and `active_encoder_stages()` |
| $W_0$ | The wait list with audio input present and no exclusion marker | The audio-only public case |
| $W_1$ | The wait list after any of the three audio exclusions | The missing-input, `_active = false`, and `_skip = true` cases |

### The numbers on the stage

- Audio input only: $W=\{\texttt{preprocessing},\texttt{audio\_encoder}\}$, so $|W|=2$.
- Audio input removed with `_active` unset: $W=\{\texttt{preprocessing}\}$, so $|W|=1$.
- Fresh `_active = false` case with `input_features` still present: $W=\{\texttt{preprocessing}\}$, so $|W|=1$.
- Fresh case with both encoders `_skip = true`: $W=\{\texttt{preprocessing}\}$, so $|W|=1$.

The three exclusion cases share a result, not a fixture. The stage labels the fresh cases to keep those inputs distinct.

### How the resolver selects the list

The speech `thinker` configuration supplies `wait_for` and `wait_for_fn`. When the payload comes from `preprocessing`, `resolve_mm_aggregate_wait_sources()` returns `["preprocessing", *active_encoder_stages(...)]`. With `_active` unset, the active-branch rule rejects missing inputs; it also rejects `_skip` and `_active = false`. The public test checks the exact expected wait list for each fixture. A call from another source returns `None`; that separate branch is **not drawn**.

**Implementation boundary, not drawn.** The missing-input fixture leaves `_active` unset, so evaluation reaches the input check. With `_skip` unset, explicit `_active = true` selects the branch even without `input_features`; that different fixture is not drawn.

The public `_skip` fixture also stores `_result: {}` for the skipped encoders. This stage omits that field because it selects wait sources only. Step 33 executes the stored result in a separate direct-call example. Result arrivals and starting thinker's work belong to Ch. 4 Step 1, not this step. The tests were read, not run locally.

### Scope and sources

Sources on <code>sglang-omni origin/main@<wbr>5b00b296<wbr>8cfa19cb<wbr>d04b7305<wbr>d18f5bb8<wbr>cc557de2</code>:

- Speech `thinker` declares the dynamic wait-list resolver: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:150-175</code>.
- For a preprocessing payload, the resolver returns `preprocessing` followed by active encoders: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:264-275</code>.
- Active-branch selection and the three exclusions: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:556-606</code>.
- Public fixtures and exact wait-list assertions: <code>tests/<wbr>unit_test/<wbr>qwen3_omni/<wbr>test_<wbr>pipeline.py:939-1029</code>. Result arrivals and starting work are covered separately in Ch. 4 Step 1.

### Next

Step 33 follows `_result` through a separate direct encoder call. Step 34 leaves request execution and isolates `next`, a real field that user-facing YAML still cannot write. Step 35 returns to the three configuration checks.

## Step 33 · A skipped encoder can supply a saved result

> **In one line:** In a separate direct-payload example, `_skip: true` and `_result: {}` become `skip_result = {}`, so the function stores that saved result in `encoder_outs` and `engine_outputs` without a cache lookup or model call.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- This is a fresh direct call to `run_single_encoder_payload()`, not another state of R or of Step 31's pruned request route. The public fixture supplies `audio_encoder._skip = true` and `_result = {}`; the direct execution sequence comes from the implementation, not from that route test.
- `_result` is a result saved in the request. Here it is `{}`, an empty dictionary with no entries. An empty dictionary is still a present value, so it is different from `None`.
- The four panels reveal one operation each. The fixture becomes `model_inputs = {}`, the values the model would read, and `skip_result = {}`, the saved result to use. The function selects `result = skip_result`, leaving cache lookup and `model(...)` uncalled.
- It then writes `[audio_encoder] = {}` under `encoder_outs`, the encoder results for thinker, and `engine_outputs`, results for a later stage. The final summary reports zero model calls and two result lists. It also marks `store_state`, which saves the updated request by writing its state back into the payload. Blue marks the saved-result path; gray marks work not called.

### Formula and symbols

$$r=\{\},\qquad M=\{\},\qquad N_{\mathrm{model}}=0$$

$$E[a]=G[a]=r$$

| Symbol | Meaning | Source |
|---|---|---|
| $r$ | Saved result selected for this direct call | `_result = {}` in the public fixture |
| $M$ | `model_inputs` constructed for the encoder | Empty because `_skip` is true |
| $N_{\mathrm{model}}$ | Model invocations in this example | Zero; the `skip_result` branch wins |
| $a$ | Encoder stage name | `audio_encoder` |
| $E,G$ | `encoder_outs` and `engine_outputs` in the pipeline state | Each receives the same saved result under $a$ |

### The numbers on the stage

- Input: `_skip = true`, `_result = {}`.
- Request: `model_inputs = {}`, `skip_result = {}`.
- Branch: `result = {}`, cache lookup not called, model calls $N_{\mathrm{model}}=0$.
- State: `encoder_outs[audio_encoder] = {}` and `engine_outputs[audio_encoder] = {}`, two output stores receiving one entry each.

These counts describe this direct call, not a batch or a normal request route.

### Why the saved result wins

`build_encoder_request()` checks `_skip` before constructing ordinary model inputs. It returns an empty `model_inputs` dictionary and copies a dictionary `_result` into `skip_result`; a missing or non-dictionary result would also become `{}` on this branch.

`run_single_encoder_payload()` then tests `request.skip_result is not None`. Because `{}` is not `None`, it assigns that object to `result`. The alternative branch, which looks in the cache and may call `model(**request.model_inputs)`, does not run.

`apply_encoder_result()` writes the selected dictionary to both state mappings under the stage name. `store_state()` serializes the updated state into the payload. A non-empty saved result, cache hits and misses, and ordinary model execution are **not expanded on this stage**. The public route test was read, not run; it proves route exclusion, not this direct execution branch.

### Scope and sources

Sources on <code>sglang-omni origin/main@<wbr>5b00b296<wbr>8cfa19cb<wbr>d04b7305<wbr>d18f5bb8<wbr>cc557de2</code>:

- `EncoderRequestData` and `_skip` becoming `model_inputs = {}` plus `skip_result`: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:324-356</code>.
- Writing the selected result into both output stores: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>request_<wbr>builders.py:359-371</code>.
- Direct payload execution, the `skip_result is not None` branch, bypassed cache and model path, and `store_state`: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>stages.py:246-286</code>.
- Public `_skip` and `_result` fixture: <code>tests/<wbr>unit_test/<wbr>qwen3_omni/<wbr>test_<wbr>pipeline.py:943-951</code>; its route-only assertions: <code>tests/<wbr>unit_test/<wbr>qwen3_omni/<wbr>test_<wbr>pipeline.py:1002-1012</code>.

### Next

Step 34 leaves request execution and isolates `next`, a real field that user-facing YAML still cannot write. Step 35 returns to the three configuration checks.

## Step 34 · The model owns `next`

> **In one line:** `next` exists, but the model's code owns the route; YAML cannot set it even to the existing value `decode`, so gate 1 refuses it and no patch forms.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- `next` names the stage a request goes to next. The model's configuration class already declares `thinker → decode`; **model-owned** means the route belongs to that code, not to user-facing YAML.
- The first phase shows the existing route and the YAML line `next: decode`. The second finds the declared field type `str | list[str] | None`: one stage name, a list of names, or no route. The third refuses the path as internal. The fourth marks gates 2 and 3 not reached and shows zero patches.
- The fifth phase changes only the spelling to `nexxt`. This unknown field also stops at gate 1, but with `no field 'nexxt'` and the suggestion `stages.thinker.next`, a different reason from the known-but-internal `next`.
- The final phase uses the writable `gpu_memory_fraction: 0.78` control. Gates 1 and 2 pass and one patch forms. The next step takes a writable value through the remaining checks.

### The numbers on the stage

$$P_{\mathrm{internal}}=0$$

$$P_{\mathrm{writable}}=1$$

| Symbol | Meaning | Source |
|---|---|---|
| $P_{\mathrm{internal}}$ | Patches returned for `next: decode` | Gate 1 raises before coercion or patch construction |
| $P_{\mathrm{writable}}$ | Patches returned for `gpu_memory_fraction: 0.78` | Field lookup, writability and native-float coercion pass |

A patch is one accepted `path = value` change returned by the loader. The zero does not mean that `decode` is wrong. It is already the model-owned route. The refusal records that a user-facing source cannot write this path, so no patch is returned.

### Why a real field can still be unwritable

`ConfigPath.parse` accepts `next` because `StageConfig.next` is declared as `str | list[str] | None`. A separate visibility rule marks `stages.*.next` internal. `require_writable()` runs before `compiled.coerce(value)`, so gate 1 raises before gate 2 can convert the value or return a patch:

> `ConfigPathError: Config path 'stages.thinker.next' is internal and cannot be set directly: stage routing is part of the stage topology and is declared by the model's config class, not set from a user-facing source`

There is no `did you mean:` suffix for this internal-path error. By contrast, `nexxt` fails field lookup with `EngineStageConfig has no field 'nexxt' at 'stages.thinker'`, followed by `did you mean: stages.thinker.next`.

The nearest public visibility test writes `stages.thinker.name`, another internal path, not `next`. The `next` and `nexxt` examples on this slide are source-derived. The writable fraction appears in the shipped colocated config; its native-float patch formation has a public analogue. These tests were read, not run locally, and no model launch is claimed.

### Scope and sources

Sources on <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>:

- YAML entries become patches: `sglang_omni/config/sources.py:398-402,543-560`.
- Declared `StageConfig.next` type: `sglang_omni/config/schema.py:427-437`; the model-owned `thinker → decode` route: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:167-175</code>.
- Internal visibility rule: `sglang_omni/config/path.py:112-117`; writability before coercion: `sglang_omni/config/patch.py:153-160` and `sglang_omni/config/path.py:359-369`; the error has no suggestion: `sglang_omni/config/path.py:200-218,365-369`.
- Unknown-field lookup and suggestions: `sglang_omni/config/path.py:503-578`; thinker resolves to `EngineStageConfig`: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:425-431</code>.
- Public internal-path test using `stages.thinker.name`: <code>tests/<wbr>unit_test/<wbr>config/<wbr>test_<wbr>config_<wbr>path.py:99-116</code>. Public unknown-field suggestion analogue: <code>tests/<wbr>unit_test/<wbr>config/<wbr>test_<wbr>config_<wbr>path.py:75-81</code>.
- Shipped writable fraction: `examples/configs/qwen3_omni_colocated_h100_bf16.yaml:12-13`; its declaration: `sglang_omni/config/schema.py:443-448`; native-float patch analogue: <code>tests/<wbr>unit_test/<wbr>config/<wbr>test_<wbr>config_<wbr>set.py:127-134</code>.

### Next

Step 35 returns to the configuration file and follows writable values through the three checks before they take effect.

## Step 35 · Three checks before a line takes effect

> **In one sentence:** Constructed example A expects a wrong-name error at gate 1; separate constructed example B expects `0.78` to pass all three gates and reach the factory.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- Examples A and B are independent source-derived fixtures, not two lines in one file run. Example A contains only `gpu_memory_fractions: 0.78` under `stages.thinker`, with one `s` too many, and expects `ConfigPathError`. Example B contains only `gpu_memory_fraction: 0.78` and expects that value to reach the factory.
- The three gates are the three checks. Gates 1 and 2 run when the file loads; gate 3 runs in the stage worker just before the stage starts.
- Example A stops at gate 1. Its red panel shows the expected error, including the suggested nearby field. Gates 2 and 3 do not run for A.
- Example B repeats Step 34's writable control in a separate run. Its `0.78` moves through gates 1, 2 and 3 in order. The blue panel shows that same value arriving in the `thinker` factory call as `total_gpu_memory_fraction = 0.78`, injected because the factory declares that parameter.
- The final state places A's expected failure beside B's expected success. A does not recover and continue into B. An explicit factory kwarg the factory does not declare is refused at gate 3. Optional placement defaults are injected only when declared and otherwise omitted. A GPU-placed factory without a `gpu_id` parameter raises instead. The stage shows only B's passing `total_gpu_memory_fraction` case.

### The three checks

1. **Real and user-writable field, at file load.** Each YAML entry under `stages.<name>` becomes one `path = value` patch. The path compiles against the stage's config type; `StageConfig` forbids extra fields, so `stages.thinker.gpu_memory_fractions` raises `ConfigPathError: EngineStageConfig has no field 'gpu_memory_fractions' at 'stages.thinker'`, followed by `did you mean:` suggestions from nearby legal fields. (`EngineStageConfig` is the thinker stage's config type.) Step 34 showed the separate internal-path refusal: user-facing sources may not write paths such as `stages.*.next` at all.
2. **Value fits, at file load.** The patch value is coerced to the field's declared type, losslessly only: a float is refused for an int field (`tp_size: 32.0` raises `expects an integer, got a float`), and a boolean is refused for a numeric field. `0.78` fits `float | None`, so it passes unchanged.
3. **Factory accepts, at stage start.** In the stage worker, `construct_scheduler` overlays the stage's typed `factory.*` values (and the set `engine.*` keys as one `server_args_overrides` mapping) onto the pipeline author's kwargs, checking each name against the factory's signature: a name the factory does not declare raises `ValueError` instead of being dropped. Placement-owned values follow a different rule. Optional defaults such as `total_gpu_memory_fraction` are injected only when declared, which is how `0.78` reaches the call, and are otherwise omitted. A GPU-placed factory without `gpu_id` raises instead. Writing any of these owned names under `factory.*` is rejected earlier, at configuration validation.

### The numbers on the stage

`0.78` is the `thinker` share from Step 1 (`78 ÷ 100`), reused here as the travelling value. A's expected outcome is `ConfigPathError`; B's expected outcome is `total_gpu_memory_fraction = 0.78`. Neither expectation belongs to the other fixture. The stage, process and hand-off counts are unchanged from Steps 9–11 and Step 28; it adds nothing to the topology, only load-time checks and the separate factory-kwarg check.

### Scope and sources

The error text on the stage is shortened: the full message names the config class (`EngineStageConfig has no field … at 'stages.thinker'`), and `did you mean:` can list up to three nearby paths. These two fixtures are source-derived constructions; no public test asserts these exact input-and-outcome pairs. This step reads the loading and worker code; it did not run the public tests or start the model. Sources on <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>:

- YAML stage entries become patches: `sglang_omni/config/sources.py:380-404`.
- Each patch compiles its path, requires writability and coerces the value: `sglang_omni/config/patch.py:137-163`; writability check: `sglang_omni/config/path.py:359-373`; internal paths: `sglang_omni/config/path.py:78-170`.
- Extra fields forbidden, the unknown-field error and its suggestions: `sglang_omni/config/schema.py:427`, `sglang_omni/config/path.py:503-578`, `sglang_omni/config/path.py:200-217`, `sglang_omni/config/path.py:888-898`. The thinker stage compiles against `EngineStageConfig`: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>config.py:428-431</code>, `sglang_omni/config/schema.py:594`.
- Lossless coercion and the refused cases: `sglang_omni/config/path.py:375-436`, `sglang_omni/config/path.py:438-452`; the `tp_size: 32.0` example: `sglang_omni/config/sources.py:399-403`.
- Typed `factory.*` and `engine.*` kwargs: `sglang_omni/config/runtime.py:64-90`; the signature overlay and its refusal: `sglang_omni/config/runtime.py:103-146`; placement defaults injected by signature: `sglang_omni/config/runtime.py:149-212`; the worker call site: <code>sglang_omni/<wbr>pipeline/<wbr>stage_<wbr>workers.py:1309-1322</code>; placement-owned names refused under `factory.*`: `sglang_omni/config/schema.py:1156-1166`.

### Next

The next step tests the placement-ownership rule named above. `factory.gpu_id: 4` passes the two file checks, then configuration validation refuses it before the worker.

## Step 36 · Placement owns `gpu_id`

> **In one line:** `factory.gpu_id: 4` passes two file checks but fails configuration validation because placement owns that name; after the line is removed, placement injects `gpu_id = 0` into the declared factory parameter.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- The constructed stage has `model_path: dummy-model`, `gpu: 0` and `process: pipeline`; a non-TP stage must declare a process before the valid branch can proceed. `runtime_factory` declares a `gpu_id` parameter. **Placement** is the code that chooses each stage's GPU. `factory.*` names values intended for that stage's factory.
- The first added line is `factory.gpu_id: 4`. It conflicts with the orange `gpu: 0` chosen by placement. Orange marks placement's value, blue marks accepted file checks, and red marks refusal.
- Gates 1 and 2 pass: the key is a free-form path with type `Any`, and integer 4 remains 4. These checks do not decide who owns the name.
- `PipelineConfig` validation then finds one reserved name, `gpu_id`, and raises `ValueError: owned by placement`. The worker and factory body are not reached.
- The next phase removes only `factory.gpu_id`. The checks card now reports `validation passes` with zero reserved names, and the signature card changes from `worker not reached` to `validation passed`.
- The left card explicitly labels the earlier branch `WITH factory.gpu_id · ValueError` and stays onscreen for comparison. The final right card is `WITHOUT factory.gpu_id · VALID`: placement injects `gpu_id = 0` because the factory declares that parameter. The injected value count is one, and the value is 0, not 4.

### Formula

$$K=\{\texttt{gpu\_id}\}$$

$$K\cap R=\{\texttt{gpu\_id}\}\neq\varnothing\implies E=1$$

$$K_{\mathrm{removed}}=\varnothing$$

$$g=\texttt{stage.gpu}=0$$

| Symbol | Meaning | Source |
|---|---|---|
| $K$ | Names written under `factory.*` in this example | Initially only `gpu_id`; empty after removal |
| $R$ | Placement-owned factory-kwarg names | `gpu_id`, `total_gpu_memory_fraction`, `process_total_gpu_memory_fraction` |
| $E$ | Configuration-validation errors in the refusal branch | One `ValueError` on the stage |
| $g$ | GPU id injected into the declared factory parameter | `stage.gpu = 0` in the constructed valid branch |

### The numbers on the stage

| Branch | Validation and worker | Injected `gpu_id` |
|---|---|---:|
| `factory.gpu_id = 4` present | 1 reserved name; worker not reached | None |
| Line removed | 0 reserved names; continues | 0 |

The factory signature declares `gpu_id` in both branches. The refusal therefore does not come from gate 3 rejecting an unknown parameter. It happens earlier, during configuration validation.

### Why the checks differ

`FactoryArgs` permits extra keys. The free-form `gpu_id` path therefore passes field lookup, and native integer 4 passes coercion unchanged under `Any`. A separate `PipelineConfig.model_post_init()` validation intersects the supplied factory keys with `PLACEMENT_OWNED_FACTORY_KWARGS`. Any non-empty intersection raises `ValueError` before a worker can start.

The public refusal fixture omits `process`, so deleting only its factory line would hit the later `Non-TP stages must declare process` error. This constructed example adds `process: pipeline` to both branches. Validation can then pass after the factory line is removed.

After removal, `resolve_stage_factory_arg_defaults()` derives `gpu_id` from stage placement. `resolve_factory_signature_args()` injects it when the signature declares it. A GPU-placed factory that does not declare `gpu_id` raises instead; omission is not harmless here. The other two reserved names are **not expanded on this stage**. The next step shows the missing-signature failure and its CPU control.

### Scope and sources

The refusal reuses the public test's `gpu=0` and `factory={"gpu_id": 4}` conflict. This example adds `process: pipeline` so the same constructed stage also has a valid positive control after removal. That control is source-derived, not a second public test or a model launch. Sources on <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>:

- Reserved names: `sglang_omni/config/schema.py:85-87`. Free-form factory keys: `:250-260`. Validation and exact ownership error: `:1154-1161`.
- Free-form path and unchanged native scalar under `Any`: `sglang_omni/config/path.py:375-391,549-558`.
- Placement default and signature-based injection: `sglang_omni/config/runtime.py:149-171,174-211`, including the missing-`gpu_id` failure at `:196-201`.
- Public refusal test with `gpu=0` and `factory={"gpu_id": 4}`: `tests/unit_test/config/test_config_set.py:429-448`. Later process requirement: `sglang_omni/config/schema.py:1267-1273`; a complete fixture declares `process: pipeline`: `tests/unit_test/pipeline/test_runtime_adapter.py:32-41`.
- Fixture factory declares `gpu_id`: `tests/unit_test/fixtures/pipeline_fakes.py:234-243`.

### Next

Step 37 uses the public GPU/CPU test pair with a factory that declares only `model_path`. GPU placement has a `gpu_id` it cannot deliver; CPU resolution leaves `gpu_id` absent.

## Step 37 · GPU placement needs a `gpu_id` destination

> **In one line:** A factory that declares only `model_path` raises on GPU placement because `gpu_id` has no destination, while the same factory resolves on CPU with `model_path` alone and no `gpu_id` key.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- The public test pair shares `model_path: dummy-model`, `process: pipeline`, `terminal: true`, and no `factory.*` or `engine.*` entries. The fixture factory is `runtime_factory_without_gpu_id`, whose signature contains only `model_path`.
- Two panels change only placement. The GPU panel has `gpu = 1`; the CPU panel has `gpu = None`. Placement offers `model_path + gpu_id = 1` on the left and `model_path` only on the right.
- Both panels then inspect the same signature: `model_path only`. On GPU, the red line says `gpu_id has no destination`. The next phase shows `ValueError · no gpu_id parameter` and `_invoke() not reached`.
- The CPU panel resolves arguments instead: `model_path = dummy-model`, with `gpu_id ABSENT`. The key is absent, not present with value `None`.
- Red marks the impossible GPU delivery; blue marks the resolved CPU arguments. The six phases reveal the shared fixture, the two placements, offered values, signature inspection, GPU refusal and CPU resolution.

### Formula

$$P=\{\texttt{model\_path}\}$$

$$g=1,\quad \texttt{gpu\_id}\notin P\implies E=1$$

$$g=\mathrm{None}\implies \texttt{gpu\_id}\notin A$$

| Symbol | Meaning | Source |
|---|---|---|
| $P$ | Parameters declared by the fixture factory | Only `model_path` in `runtime_factory_without_gpu_id` |
| $g$ | Primary GPU chosen by placement | 1 in the GPU branch, `None` in the CPU branch |
| $E$ | Signature-resolution errors | One `ValueError` in the GPU branch |
| $A$ | Final factory arguments returned by the CPU branch | Contains `model_path`, not `gpu_id` |

### The numbers on the stage

| Placement | Values relevant to this signature | Result |
|---|---|---|
| `gpu = 1` | `model_path` and `gpu_id = 1` | `ValueError`; `_invoke()` not reached |
| `gpu = None` | `model_path` only | Arguments contain `model_path`; `gpu_id` absent |

These are the values relevant to the one-parameter signature, not a count of every default in the resolver. `max_audio_clip_s` is also present in the defaults but is not accepted by this factory and is **not drawn**.

### Why GPU fails but CPU resolves

`resolve_stage_factory_arg_defaults()` starts with `model_path`, resolves the primary GPU id, and stores that id under `gpu_id`. `resolve_factory_signature_args()` inspects the factory signature before injecting defaults. A non-null GPU id with no `gpu_id` parameter raises `ValueError`, so argument resolution stops before `_invoke()` can call the factory.

With `gpu = None`, that GPU-specific raise does not run. The signature accepts `model_path`, so the returned arguments contain `dummy-model`. No `gpu_id` key is added. This example has no `replica_devices`; the separate guard for that configuration is not drawn.

The public tests call `resolve_stage_factory_args()` directly. They do not invoke this factory, construct a scheduler, or launch a model. This is distinct from Step 36's user-written `factory.gpu_id` reservation and Step 40's unknown `lookahead` key.

### Scope and sources

Sources on <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>:

- Common fixture fields: `tests/unit_test/pipeline/test_runtime_adapter.py:32-41`. GPU refusal and CPU success assertions: `:141-155`.
- Exact one-parameter fixture factory: `tests/unit_test/fixtures/pipeline_fakes.py:268-269`.
- Placement defaults and signature checks: `sglang_omni/config/runtime.py:149-171,174-211`; argument resolution and primary-GPU derivation: `:229-275`.
- Worker resolves signature arguments before `_invoke()`: <code>sglang_omni/<wbr>pipeline/<wbr>stage_<wbr>workers.py:1308-1333</code>.

### Next

Step 38 follows one `engine.*` setting into `server_args_overrides` and shows how it joins the pipeline author's mapping.

## Step 38 · Code and file share one engine-settings mapping

> **In one line:** The author supplies `disable_cuda_graph: true`, the file adds `mem_fraction_static: 0.72`, and the factory receives both entries in one `server_args_overrides` mapping.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- The orange card is the pipeline author's `base_factory_kwargs`. Its `server_args_overrides` mapping already contains `disable_cuda_graph: true`. Orange marks that code entry and its path.
- The blue YAML card contains `thinker.engine.mem_fraction_static: 0.72`. After gates 1 and 2 accept it, the typed-kwargs card packs it under the single outer name `server_args_overrides`. Blue marks the file entry and its path.
- `server_args_overrides` is one mapping: a bag of named engine settings, not one factory argument per setting. `base_factory_kwargs` and `typed_kwargs` remain separate until the worker combines them.
- Gate 3 accepts the outer factory-kwarg name. The final factory card first retains the author's entry, then adds the file entry, ending with `1 kept + 1 added = 2 entries`.
- The six phases reveal the sources, packing, separate delivery, retained entry, added entry and final count. This example has no duplicate key.

### Formula

$$A\cap F=\varnothing$$

$$M=A\cup F,\qquad |M|=|A|+|F|=1+1=2$$

| Symbol | Meaning | Source |
|---|---|---|
| $A$ | Entries in the author's `server_args_overrides` mapping | `disable_cuda_graph: true` in the pipeline hook |
| $F$ | Entries packed from this file's `engine.*` settings | `mem_fraction_static: 0.72` in the edited YAML |
| $M$ | Entries in the factory's final mapping | The merged card on the stage |
| $A\cap F$ | Names present in both input mappings | Empty in this constructed example |

### The numbers on the stage

| Input | Entries | Visible values |
|---|---:|---|
| Author mapping $A$ | 1 | `disable_cuda_graph: true` |
| File mapping $F$ | 1 | `mem_fraction_static: 0.72` |
| Final mapping $M$ | 2 | Both rows above |

The input names are disjoint, so no entry replaces another. The final count is $1+1=2$, not a count of two factory arguments: there is still one outer factory argument, `server_args_overrides`.

### How packing and merging work

`EngineArgs.overrides()` returns the set engine entries. `resolve_stage_typed_kwargs()` puts a non-empty result under `server_args_overrides` in `typed_kwargs`. The parent keeps these typed kwargs separate from the pipeline author's `base_factory_kwargs`.

In the worker, `apply_typed_stage_kwargs()` first checks the outer name against the factory signature. When both values under that name are mappings, it copies the author's mapping and applies `merged.update(value)` with the file mapping. This is a shallow, per-key merge. A duplicate name would take the file value; duplicate names, empty mappings, declared `None` fields and non-server engine keys are **not expanded on this stage**.

The real thinker factory declares `server_args_overrides`. Gate 3 does not validate each inner name against SGLang `ServerArgs`, and this example does not prove downstream engine acceptance or behavior.

### Scope and sources

This is the public test's constructed transformation, not a shipped Qwen YAML launch or an end-to-end test run. Sources on <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>:

- Declared `mem_fraction_static` field and `EngineArgs.overrides()`: `sglang_omni/config/schema.py:153-170,209-229`.
- Packing into one typed kwarg: `sglang_omni/config/runtime.py:64-90`.
- Outer-name signature check and shallow mapping merge: `sglang_omni/config/runtime.py:103-146`, especially `:117-145`.
- Author hook and the public assertion containing both entries: `tests/unit_test/pipeline/test_runtime_adapter.py:44-53,111-121`.
- Worker merge before `_invoke()`: <code>sglang_omni/<wbr>pipeline/<wbr>stage_<wbr>workers.py:1298-1339</code>.
- Thinker factory accepts `server_args_overrides`: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>stages.py:1230-1242</code>.

### Next

Step 39 isolates gate 2 with `tp_size: 32.0`. The field exists, but its YAML float type prevents a patch from forming.

## Step 39 · Gate 2 refuses a float on an integer field

> **In one line:** `tp_size: 32.0` passes field lookup, but gate 2 raises `ConfigPathError` because the YAML value is a float, so no coerced value reaches gate 3 or the factory.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- `YAML` names the configuration file's format. **Int** is the whole-number type, **float** is the decimal type, and **bool** is the true/false type. `tp_size` is a real integer field, so gate 1 accepts the name and reports `declared int` before the value travels to gate 2.
- Gate 2 compares `32.0 = float` with `tp_size = int`. The value is mathematically integral, but its YAML type is still float. The implementation does not call `float.is_integer()` or turn it into `32`.
- The red panel shows `ConfigPathError`, the full path `stages.thinker.tp_size`, and `expects an integer, got a float (32.0)`. No coerced value returns and no patch forms. Gate 3 and the factory stay unreached.
- The final comparison uses the same field with two other YAML types. Integer `32` passes gate 2 unchanged. Boolean `true` is refused on this integer field. The integer result proves gate 2 only; later configuration and placement validation still apply.
- The value chip appears at gate 1, moves to gate 2, and turns red when gate 2 refuses the float. Blue marks an accepted value, red marks a refused value, and gray marks work not reached.

### Formula

$$v=32.0,\qquad \operatorname{type}(v)=\mathrm{float}$$

$$\operatorname{declared}(\texttt{tp\_size})=\mathrm{int}\neq\operatorname{type}(v)$$

$$\text{coerced patches returned}=0$$

| Symbol | Meaning | Source |
|---|---|---|
| $v$ | The YAML scalar in this example | `tp_size: 32.0` in the edited file |
| $\operatorname{type}(v)$ | The scalar's YAML type | `float`, not `int` |
| $\operatorname{declared}(\texttt{tp\_size})$ | The field's declared type | `tp_size: int = Field(default=1, ge=1)` |

### The numbers on the stage

| YAML value | YAML type | Gate 2 result on `tp_size` |
|---|---|---|
| `32.0` | float | Refused; no conversion to `32` |
| `32` | int | Accepted unchanged as `32` |
| `true` | bool | Refused as a boolean |

The float and the integer have the same mathematical value. They still have different YAML types and different gate-2 outcomes. A passing integer does not prove that the complete deployment is valid.

### How lossless coercion rejects the float

`StageConfig` declares `tp_size` as `int` with a minimum of 1. YAML flattening creates a `ConfigPatch`; patch creation compiles the path, checks writability, and calls `compiled.coerce(value)`. A native YAML scalar takes the non-string branch, which calls `refuse_lossy_scalar` before returning a value.

On an int-only path, a float raises `ConfigPathError` even when it is `32.0`. The boolean check runs first on numeric fields that do not admit `bool`, so `true` has its own refusal. A field that admits `bool` returns early instead. Other fields can accept integer-to-float coercion or `0` and `1` as booleans; those cases explain the implementation's directional policy and are not drawn here.

**Scope, not drawn.** This step does not run a model or a full YAML startup. It demonstrates gate 2 only. Later configuration validation, TP placement, gate 3 and the factory do not run in this example. The public test calls `path.coerce(32.0)` directly; it is not an end-to-end file-loading test.

### Scope and sources

Sources on <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>:

- Integer declaration for `tp_size`: <code>sglang_omni/<wbr>config/<wbr>schema.py:437</code>.
- YAML flattening and the adjacent `tp_size: 32.0` refusal comment: <code>sglang_omni/<wbr>config/<wbr>sources.py:399-402</code>.
- Path compilation, writability and the coercion call: <code>sglang_omni/<wbr>config/<wbr>patch.py:153-160</code>.
- Native-scalar handling and the complete float-on-int raise: <code>sglang_omni/<wbr>config/<wbr>path.py:375-391</code>, <code>sglang_omni/<wbr>config/<wbr>path.py:438-455</code>.
- Public `path.coerce(32.0)` rejection case: <code>tests/<wbr>unit_test/<wbr>config/<wbr>test_<wbr>config_<wbr>path.py:218-235</code>. Related boolean and accepted-value boundaries: <code>tests/<wbr>unit_test/<wbr>config/<wbr>test_<wbr>config_<wbr>path.py:237-253</code>.

### Next

Step 40 follows `factory.lookahead: 9` through the same gates. It reaches gate 3, then fails before the factory body can run.

## Step 40 · Gate 3 rejects before the factory runs

> **In one line:** `factory.lookahead: 9` passes the file-loading checks, but the thinker factory does not declare `lookahead`, so gate 3 raises `ValueError` before `_invoke()` can call the factory.

### On the stage

The guide above the stage keeps one main example, request R (image + audio + question → text + speech), beside four regions: config (Steps 1–8), processes (9–27), request route (28–33), and field gates (34–40). The blue NOW card marks this step's region. Public side examples keep their own inputs and do not become earlier states of R.

- The edited file contains `stages.thinker.factory.lookahead: 9`. This is the public test's unknown-key example, not a supported thinker setting.
- Gate 1 passes: `FactoryArgs` permits a free-form path and gives it the `Any` annotation. Gate 2 passes: `ConfigPath.coerce` returns integer 9 unchanged under `Any`. The stage labels these as `free-form path · Any` and `int 9 stays 9`.
- Gate 3 rejects the key. The worker checks the thinker factory's signature and finds no `lookahead` parameter and no catch-all `**kwargs`. The red panel shows `ValueError` and `does not accept a 'lookahead' parameter`.
- The last phase says `factory body NOT INVOKED`: `_invoke() not reached`, `factory(**factory_args) not called`, and the stage start stops. The factory never receives the 9.
- Five held phases reveal the file, gate 1, gate 2, the refusal, and the unreached invocation. This is a source-derived failure path, not a model run or another startup-cleanup example.

### Formula

$$\operatorname{reject}(n)\iff n\notin P\land\neg K$$

$$P\not\ni\texttt{lookahead},\qquad K=\mathrm{false}\implies\operatorname{reject}(\texttt{lookahead})=\mathrm{true}$$

| Symbol | Meaning | Source |
|---|---|---|
| $n$ | One typed factory-kwarg name | This example uses `lookahead` |
| $P$ | Parameters declared by the thinker factory | `create_sglang_thinker_executor_from_config` in `stages.py` |
| $K$ | Whether the factory accepts arbitrary keyword arguments | No `**kwargs` in that signature, so false |
| $\operatorname{reject}(n)$ | Gate 3 refuses this name before invocation | `apply_typed_stage_kwargs` in `runtime.py` |

### The numbers on the stage

There is one unknown key, `lookahead`, with value 9. Gates 1 and 2 pass it forward unchanged. Gate 3 finds $9$'s name absent from $P$, so the call count is zero:

$$\text{factory invocations}=0$$

The public test uses the same `factory={"lookahead": 9}` and expects `ValueError` matching `does not accept a 'lookahead'`.

### Why the first two checks pass

`FactoryArgs` sets `extra="allow"`, so this free-form path is legal and receives the `Any` annotation. `ConfigPatch.create` calls `ConfigPath.coerce` at load. Because the YAML value is already integer 9 and its annotation is `Any`, coercion returns 9 unchanged. Validation then stores the key in `model_extra`.

Later, while preparing the worker, `resolve_stage_typed_kwargs` merges `model_extra` into typed factory kwargs. This is after the file checks, not gate 2 itself. `apply_typed_stage_kwargs` reads `inspect.signature(factory).parameters` and checks for `inspect.Parameter.VAR_KEYWORD`. If the name is absent and the factory has no catch-all, it raises before returning merged arguments. `construct_scheduler` calls this check before defining or entering `_invoke()`, so neither `factory(**factory_args)` branch can run.

### Scope and sources

The stage shortens the error but preserves the stage, key and missing-parameter reason. It does not claim that `lookahead` is meaningful for Qwen or that gate 3 rejects every free-form key; a factory with a matching name or `**kwargs` could accept one. Sources on <code>sglang-omni origin/main@<wbr>34961b7d<wbr>f8fbd050<wbr>d8e1e1bc<wbr>9d82fbd1<wbr>65eb8566</code>:

- Free-form factory keys: `sglang_omni/config/schema.py:250-260`; load-time coercion and the `Any` case: `sglang_omni/config/patch.py:137-163`, `sglang_omni/config/path.py:375-391`; `model_extra` later becomes typed factory kwargs: `sglang_omni/config/runtime.py:64-90`.
- Signature check and exact refusal: `sglang_omni/config/runtime.py:103-146`, especially `:117-131`.
- Thinker declares no `lookahead` or `**kwargs`: <code>sglang_omni/<wbr>models/<wbr>qwen3_omni/<wbr>stages.py:1230-1250</code>.
- The worker check precedes `_invoke()` and factory invocation: <code>sglang_omni/<wbr>pipeline/<wbr>stage_<wbr>workers.py:1298-1339</code>.
- Public behavioral example and expected refusal: `tests/unit_test/pipeline/test_runtime_adapter.py:132-138`.

### Next

Chapter 2 edits this file on purpose: it first gives `talker_ar` and `code2wav` separate processes, then adds one copy of each. Those process and replica edits have their own load-time validation. Explicit factory kwargs also get this signature check; placement values are injected only when the factory declares them.
