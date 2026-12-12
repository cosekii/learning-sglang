## Step 1 · Requests end; one number does not come back

**One sentence.** After five hundred image requests finish, allocated memory returns to the 145 GB baseline, but without periodic reclaim the reserved total keeps growing.

### On the stage

- The dashed horizontal line is the rank's 145 GB baseline before the burst, on one B200.
- The blue line is allocated memory: bytes live tensors are using right now. The orange line is reserved memory: the total the caching allocator's pool holds from the driver. Reserved is always at least allocated; the pool keeps freed bytes for reuse instead of returning them.
- Both lines spike by 30 GB when 500 image requests arrive at once, because the image processor turns pictures into tensors outside any KV budget.
- After every request ends, allocated returns to the baseline in both runs. With a one-second reclaim, reserved returns too. Without it, the dashed orange line keeps climbing; this B200 curve records no process kill.
- In the separate multi-turn business case, fragments left no large continuous piece. An allocation then failed with OOM (out of memory). That outcome belongs to the labelled case, not to the end of this curve.

### Formula and symbols

$$\Delta M_{\text{alloc}}=0,\quad \Delta M_{\text{res}}>0 \;\Rightarrow\; \text{something holds pool memory}$$

| Symbol | Meaning | Source |
|---|---|---|
| $M_{\text{alloc}}$ | Allocated memory: bytes held by live tensors | The blue line |
| $M_{\text{res}}$ | Reserved memory: the pool's total from the driver | The orange line |
| $\Delta$ | Change after the burst ends, per run | This step |

### The numbers on the stage

The burst is 500 requests, each with 3 images at 720p, sent together: $+30$ GB at the peak. The baseline is about 145 GB on a B200. These are reported values from one public experiment; the curves summarize them and are not replotted measurements.

### Next

The totals can say that memory is missing, never which tensor holds it. The next step picks the tool that can name tensors — and shows why it watches only one process.

Sources: <code>cosekii/<wbr>Awesome-ML-SYS-Tutorial@<wbr>d1f309b46f81a23e8b6ca0718c05bc897fafacf7</code>, `torch/mem-snapshot/readme.md:466-493`; pool behaviour at lines 22-31.

## Step 2 · One process, or the whole rank

**One sentence.** `memory_summary` and `_dump_snapshot` each see only the calling process; `list_gpu_processes` lists the processes using the whole GPU.

### On the stage

- The large box is one GPU rank. Inside it are four processes: verl's FSDP worker and the three processes started by an SGLang engine: scheduler, tokenizer manager and detokenizer manager. The scheduler holds most of the GPU memory.
- The orange dashed ring is `torch.cuda.memory_summary` called in the scheduler. It reports the scheduler process's caching-allocator totals, not another process's totals and not tensor names.
- The blue ring is `torch.cuda.memory._dump_snapshot` called in the worker. It records the worker process's tensor births, sizes, frees and creation stacks. A worker snapshot contains no scheduler tensor.
- The dark dashed ring is `torch.cuda.list_gpu_processes`. It asks NVML, the GPU driver's process monitor, for the processes using this GPU and their memory use. It lists processes, not tensor stacks.

### Formula and symbols

$$S_{\text{summary}}=\{\text{scheduler}\},\quad S_{\text{snap}}=\{\text{worker}\},\quad S_{\text{list}}=\{\text{processes using this GPU}\}$$

| Symbol | Meaning | Source |
|---|---|---|
| $S_{\text{summary}}$ | What `memory_summary` observes | The orange ring around the scheduler |
| $S_{\text{snap}}$ | What `_dump_snapshot` observes | The blue ring around the worker |
| $S_{\text{list}}$ | What `list_gpu_processes` observes | The dark ring around the rank |

### The numbers on the stage

One SGLang engine means three processes: the main process with the tokenizer manager, the scheduler, and the detokenizer manager. verl's FSDP worker starts that engine, so worker and scheduler live in different processes. The stage uses those four process cards; it does not assign a made-up byte total to any of them.

### Next

Choosing the snapshot tool is not enough: it records nothing until told to start. The next step turns the recorder on, runs, and dumps files a viewer can draw.

Sources: <code>cosekii/<wbr>Awesome-ML-SYS-Tutorial@<wbr>d1f309b46f81a23e8b6ca0718c05bc897fafacf7</code>, `torch/mem-snapshot/readme.md:168,172` for the process split. API scope: [PyTorch v2.9.1 `memory_summary`](https://github.com/pytorch/pytorch/blob/v2.9.1/torch/cuda/memory.py#L630-L648) calls `memory_stats`; [`memory_stats`](https://github.com/pytorch/pytorch/blob/v2.9.1/torch/cuda/memory.py#L227-L277) returns the current device's allocator statistics. [`list_gpu_processes`](https://github.com/pytorch/pytorch/blob/v2.9.1/torch/cuda/memory.py#L757-L782) uses NVML. The article's rank-wide `memory_summary` wording at line 170 is not used.

## Step 3 · Record, run, dump: one process

**One sentence.** Each process starts a bounded recorder before the big allocations, finishes its current device's queued GPU work, and dumps one pickle of that moment for memory_viz.

### On the stage

- The orange card starts recording with `_record_memory_history`. The entry count is capped, and recording does not stop at that cap: a new entry replaces the oldest one. The helper requests a stack-depth cap only on versions that accept `stack_depth`; PyTorch v2.9.1 does not accept that parameter.
- The second card is the run itself: each new allocation and free in this process enters the history while training proceeds unchanged. The history keeps recording; it does not retain every event forever. The desktop card also warns that more retained entries mean a larger file; phones leave that warning to this deep dive.
- The third card gives the dump order and its purpose. `device.synchronize()` finishes queued GPU work on this process's current device before `_dump_snapshot` saves this moment's pickle. This wait is not a barrier between ranks.
- The last card uploads the pickles to PyTorch's memory_viz site. The desktop card names the timeline and glosses `allocator state` as used blocks plus free holes; phones show the upload only. Step 4 draws the timeline and Step 6 draws allocator state.
- The lower-left panel on desktop, or the top line on phones, is the timing trap: a late start misses earlier creation stacks and event history, so recording begins before the big allocations. The current allocator snapshot can still contain older blocks. Phones keep the same four cards in a numbered 2×2 grid.
- The lower-right receipt on desktop, or the bottom receipt on phones, shows one constructed output path. `rank` identifies the GPU worker and `pid` identifies the process. A shared directory does not prove that every rank dumped at one instant: the helper leaves all-rank synchronization as a TODO, shown on the stage as `not done`.

### Formula and symbols

$$E \le 200{,}000,\qquad d \le 32\ \text{only where }\texttt{stack\_depth}\text{ is accepted}$$
$$\operatorname{sync}(p) \rightarrow \operatorname{dump}(p) \rightarrow f_p,\qquad f_p=\text{\{tag\}\_rank\{RANK\}\_pid\{PID\}.pickle}$$

| Symbol | Meaning | Source |
|---|---|---|
| $E$ | Retained allocator events | Worked numbers behind the stage |
| $d$ | Requested stack frames per entry, only on versions accepting `stack_depth`; v2.9.1 does not | Worked numbers behind the stage |
| $p$ | One process doing its own dump | The dump receipt |
| $f_p$ | That process's output filename | The constructed path on the receipt |
| $\text{tag}$ | A chosen filename label | The `step2` part of the constructed filename |
| $\text{RANK}$ | The environment rank, identifying the GPU worker | The `rank0` part of the constructed filename |
| $\text{PID}$ | The operating-system process id | The `pid4012` part of the constructed filename |

### The numbers on the stage

The constructed path is `20261207-0945/step2_rank0_pid4012.pickle`. Its timestamp, tag, rank and pid are teaching values, not a real dump. The filename template and the synchronize-then-dump order come from the helper. **Derived · not drawn:** with no `sub_dir`, the helper chooses a timestamp subdirectory; an explicit `sub_dir` replaces that timestamp. The stage shows the timestamp case.

### Worked numbers behind the stage

**Derived · not drawn:** the exact requested caps are source values, while the stage describes their effect. The article's helper, contributed to verl as PR 3099, sets `trace_alloc_max_entries = 200,000` and `stack_depth = 32`. It forwards each one only if the installed `_record_memory_history` signature accepts that name. PyTorch v2.9.1 accepts `max_entries`, so $E \le 200{,}000$ applies there; it does not accept `stack_depth`, so the requested $d \le 32$ does not apply to that version.

For quantity intuition, 200,000 entries are **200 lists of 1,000 short event rows each**. They are retained allocator events, not 200,000 live tensors and not a byte size. Once that history is full, each new event still enters and overwrites the oldest retained event. On versions that accept it, a stack depth of 32 means at most **32 function names in one event's creation trail**, not 32 model layers or 32 tensors. The article gives no byte-size measurement for a resulting file.

### Next

The viewer's first view plots live memory over time. The next step reads that Active Memory Timeline: first its overall peak, then one spike's recorded stack.

Sources: <code>cosekii/<wbr>Awesome-ML-SYS-Tutorial@<wbr>d1f309b46f81a23e8b6ca0718c05bc897fafacf7</code>, `torch/mem-snapshot/readme.md:179-336`; directory and filename construction is lines 293-317, synchronize-then-dump is lines 319-329, the all-rank synchronization TODO is line 315, and the late-start warning is line 334. Ring-buffer behaviour: [PyTorch v2.9.1 `torch/cuda/memory.py:864-944`](https://github.com/pytorch/pytorch/blob/v2.9.1/torch/cuda/memory.py#L864-L944); `_dump_snapshot` writes the current snapshot dictionary at [`memory.py:1046-1060`](https://github.com/pytorch/pytorch/blob/v2.9.1/torch/cuda/memory.py#L1046-L1060).

## Step 4 · From the peak to one spike

**One sentence.** The Active Memory Timeline reaches an approximate 25 GB overall peak, and the recorded stack of one selected spike identifies verl FSDP forward as the work behind it.

### On the stage

- The left card is the Active Memory Timeline from the recorder in Step 3. Its blue line is active memory: tensors alive at each recorded moment. The horizontal axis is recorded time; the article supplies no timestamps for this summary.
- The first orange ring marks the whole timeline's highest point, approximately 25 GB. The dashed horizontal line ties that peak to the GB axis.
- The second orange ring selects a different spike. A spike is a temporary rise in active memory. This selected spike is not the 25 GB global peak, and the stage assigns it no exact byte size or timestamp.
- The right card is the inspection record for that selected spike. Its `work` field changes from `?` to `FSDP forward` when the recorded stack identifies the producer. Forward means the model computes a batch; temporary tensors from that work can raise active memory.
- The closing question moves from one moment to a comparison across training steps. The article does not publish the deeper stack frames, so this step does not reconstruct them.

### Formula and symbols

$$P \approx 25\ \text{GB},\qquad \operatorname{stack}(s) \rightarrow \text{FSDP forward}$$

| Symbol | Meaning | Source |
|---|---|---|
| $P$ | The whole Active Memory Timeline's approximate peak | The orange ring and dashed line |
| $s$ | The separately selected spike, not the global peak | The second orange ring |
| $\operatorname{stack}(s)$ | The recorded creation stack for the selected allocation | The inspection card |

### The numbers on the stage

Only the approximate 25 GB peak is a reported number. The timeline's shape and the selected spike are schematic summaries; their unlabelled heights carry no measurements. The source says the viewer can inspect when an allocation happened, its allocation path and its exact size, but the article does not print those values for this selected spike. **Not expanded in this deep dive:** the withheld detailed frames and any numerical size for the selected spike.

### Next

One stack explains one temporary rise. The next step compares three training-step-end snapshots and matches 512 MB optimizer-state records whose reported addresses move.

Sources: <code>cosekii/<wbr>Awesome-ML-SYS-Tutorial@<wbr>d1f309b46f81a23e8b6ca0718c05bc897fafacf7</code>, `torch/mem-snapshot/readme.md:337-351`.

## Step 5 · One optimizer-state record climbs

**One sentence.** Three step-end snapshots match a 512 MB optimizer-state record at 7.6, 8.6 and above 9.6 GB, while unfreed fragments accumulate below it.

### On the stage

- Each panel is one snapshot of the same address range, 7.0 to 10.0 GB, taken at a training step's end. It is not a continuous view of one allocation's lifetime.
- Record A is the 512 MB optimizer-state record at 7.2 GB in every panel. Record B is the matching record at 7.6 GB at step 2's end, 8.6 GB at step 3's and above 9.6 GB at step 4's.
- Purpose, stack evidence and the reported 512 MB size let us match A and B across snapshots. This correspondence does not prove one surviving allocation, a fresh allocation each step, or any particular rebuild sequence.
- The grey specks are small fragments. They grow denser from panel to panel, and B's reported address is higher in each later snapshot. The article identifies unfreed fragments as leaked content; the snapshots alone do not prove that those fragments forced B upward.

### Formula and symbols

$$p_B(3)-p_B(2)=+1.0\ \text{GB},\qquad p_B(4)-p_B(3)>1.0\ \text{GB}$$

$$|A|=|B|=512\ \text{MB}$$

| Symbol | Meaning | Source |
|---|---|---|
| $p_B(k)$ | Address of the optimizer-state record matched to B in snapshot $k$ | The three panels |
| $\lvert A\rvert,\lvert B\rvert$ | Reported sizes of the matched records in each snapshot | The legend and the article |

### The numbers on the stage

Training step 2's snapshot held three 512 MB blocks, at 7.2, 7.6 and 7.8 GB; the third is not drawn. Step 3's snapshot again has a record at 7.2 GB, while the record matched to the earlier 7.6 GB position appears at 8.6 GB. Step 4's matching record is above 9.6 GB. Step 2 to 3 changes by $8.6-7.6=1.0$ GB. Since step 4 is strictly above 9.6 GB, step 3 to 4 changes by more than $9.6-8.6=1.0$ GB.

These are cross-snapshot address comparisons. They do not show that the 7.6 GB allocation survived, that it was freed and recreated, or that every replacement had the same lifetime. The stage therefore does not claim “rebuilt each step.”

### Next

The drift says fragments leak, not who leaks them. The next step reads one fragment's call stack and compares those addresses with one legitimate optimizer-state record.

Sources: <code>cosekii/<wbr>Awesome-ML-SYS-Tutorial@<wbr>d1f309b46f81a23e8b6ca0718c05bc897fafacf7</code>, `torch/mem-snapshot/readme.md:352-358`.

## Step 6 · The stack names the owner

**One sentence.** The Allocator State History shows reserved holes between allocated pieces, and the inspected fragments' recorded stacks point to the fast tokenizer's image processing.

### On the stage

- The left card is one reserved segment in the Allocator State History. Coloured pieces are allocated bytes; the dashed white holes are reserved but not allocated — freed bytes the pool keeps.
- More and smaller holes mean fragmentation: free memory exists in total, but no continuous piece is large enough for a big new tensor, and the allocation fails with OOM.
- The right card opens one fragment's recorded stack, shortened to three frames: `preprocess` in `image_processing_qwen2_vl_fast.py`, through `process_mm_data` in SGLang's `base_processor.py`, down to `generate_request` in `tokenizer_manager.py`. The image processor — the code turning pictures into tensors — inside the fast tokenizer is the owner.
- The verdict card holds the fix and the address contrast. Bumping SGLang removed this leak (verl PR 3183). A stays at 7.2 GB in all three snapshots; B moves from 7.6 to 8.6 to above 9.6 GB. Those comparisons do not prove that an allocation sat still between snapshots.
- A separate line identifies one legitimate holder that is safe to keep: one optimizer-state record of 518.8 MiB leads to `adam.py`. The source gives this record, not plural “known owners” and not evidence that the optimizer state is rebuilt every step.

### Formula and symbols

$$M_{\text{res}}=M_{\text{alloc}}+M_{\text{holes}}$$

| Symbol | Meaning | Source |
|---|---|---|
| $M_{\text{holes}}$ | Reserved bytes no tensor uses: the white holes | The left card |
| $M_{\text{alloc}}, M_{\text{res}}$ | As in Step 1 | Step 1 |

### The numbers on the stage

The legitimate holder's record is real: 518.8 MiB (543,956,992 bytes), about 544.0 MB in decimal units, allocated by `zeros_like` inside `adam.py`'s `step`. The article labels the matched Step 5 blocks as 512 MB; that label is not a unit conversion of 518.8 MiB. The fragment stack is the reported one, shortened from about a dozen frames to three; every kept frame is on the reported path.

Step 5's unchanged 7.2 GB address and changing B addresses describe separate snapshots. Neither observation proves allocation identity between those snapshots. The 518.8 MiB record identifies a legitimate holder rather than a leaked fragment.

### Next

Upgrading SGLang is the root fix for this leak. The next step examines a separate FSDP2 OOM, where a large temporary tensor cannot fit into the scattered holes.

Sources: <code>cosekii/<wbr>Awesome-ML-SYS-Tutorial@<wbr>d1f309b46f81a23e8b6ca0718c05bc897fafacf7</code>, `torch/mem-snapshot/readme.md:396-434`; the SGLang bump is line 394.

## Step 7 · A separate FSDP2 OOM: grow one segment

**One sentence.** FSDP2 all-gather needs a large continuous temporary block, and expandable segments let the allocator extend an existing segment when none of its free holes is large enough.

### On the stage

- The top definitions separate a segment, one continuous region requested from the CUDA driver, from a block, the space a tensor occupies inside a segment. Reserved memory counts the segments; allocated memory counts the blocks, as in Step 1.
- The all-gather line points back to Ch. 8 Step 4. FSDP2 gathers parameter shards into a full layer during forward and backward. Here $U$ is that temporary full layer. The article does not report its byte size.
- Both panels start with the same schematic record. Blue blocks are allocated, dashed white holes are free, and orange is the temporary $U$. No individual hole is continuous enough for $U$.
- On the default path, the allocator asks the CUDA driver for a new segment when no existing hole fits. The reported FSDP2 case still ends in OOM. This is one reported case, not a claim that every new-segment request fails.
- On the expandable-segments path, the allocator extends an existing segment. The new tail continues the trailing free hole, so $U$ moves into one continuous space. The footnote gives the setting, `torch.cuda.memory._set_allocator_settings("expandable_segments:True")`, and verl PR 3020.
- The closing card separates this FSDP2 case from Step 6's live image-processor tensors. Growing a segment does not free those tensors. Unused pool blocks still lead to the next step's cleanup decision.

### Formula and symbols

$$\text{fits}(U)\iff |U|\le H$$

$$H'=H+G$$

This equality describes growth that extends the same free tail.

| Symbol | Meaning | Source |
|---|---|---|
| $\lvert U\rvert$ | Continuous bytes required by the temporary full layer | The orange $U$; exact size not reported |
| $H$ | Largest continuous free hole before the decision | The white holes |
| $G$ | Bytes added to the existing segment | The white dashed tail; exact size not reported |
| $H'$ | Continuous free bytes after extending that tail | The expandable panel |

### The numbers on the stage

The article publishes no byte sizes for $U$, $H$ or $G$, so this step has no numeric memory substitution. The equal panel widths and the U and tail widths are schematic geometry, not measurements. The visible comparison is qualitative: $|U|>H$ before growth, and $|U|\le H'$ after growth in this constructed layout. PR 3020 is a source identifier, not a performance result.

### Next

The next step returns to unused pool blocks. It follows two cleanup attempts and retries only when an attempt frees at least 1 GiB, up to three attempts.

Sources: <code>cosekii/<wbr>Awesome-ML-SYS-Tutorial@<wbr>d1f309b46f81a23e8b6ca0718c05bc897fafacf7</code>, `torch/mem-snapshot/readme.md:17-31`. The FSDP2 OOM and PR 3020 are line 17, segments and blocks are lines 22-27, all-gather's contiguous temporary allocation is line 29, and the allocator setting and growth mechanism are line 31.

## Step 8 · Retry while cleanup frees enough

**One sentence.** A separate cleanup workaround, verl's `aggressive_empty_cache`, retries when an attempt frees at least 1 GiB of reserved memory and stops below that threshold or after three attempts.

### On the stage

- The top line defines one attempt: `gc.collect()` frees unreachable Python objects, `empty_cache()` returns unused caching-allocator pool blocks to the GPU driver, then `synchronize()` waits for GPU work to finish before the helper measures the result.
- The unit line says $1\ \text{GiB}=1024^3$ bytes. Earlier steps keep the article's GB labels; this step uses GiB because the source's retry threshold is `1024**3` bytes.
- Both cards use the same constructed 0–6.0 GiB scale. Orange is reserved memory, the pool total from Step 1. Blue marks the retry decision.
- Attempt 1 starts at 6.0 GiB and its bar shrinks to 4.5 GiB after cleanup. The subtraction gives 1.5 GiB freed, which meets the 1 GiB threshold, so the same helper starts attempt 2.
- Attempt 2 starts at 4.5 GiB and shrinks to 4.2 GiB. Only 0.3 GiB is freed, so the helper stops after two attempts. The cap is three attempts even if an attempt frees 1 GiB or more.
- The footnote separates this PR 3136 workaround from Step 6's PR 3183 root fix. The GiB values are a constructed example. The threshold, operation order and attempt cap come from PR 3136; they are not measurements from the article's leak case.

### Formula and symbols

$$f=R_{\text{before}}-R_{\text{after}}$$

$$\text{retry} \iff f \ge 1\ \text{GiB}\ \text{and}\ a<3$$

| Symbol | Meaning | Source |
|---|---|---|
| $R_{\text{before}}, R_{\text{after}}$ | Reserved bytes before and after one attempt | The orange bar on each card |
| $f$ | Reserved bytes freed by that attempt | The subtraction on the card |
| $a$ | Attempts already used, at most three | The attempt heading |

### The numbers on the stage

Attempt 1 gives $6.0-4.5=1.5$ GiB. Since $1.5\ge1$ and one attempt has been used, the helper retries. Attempt 2 gives $4.5-4.2=0.3$ GiB. Since $0.3<1$, it stops. The code also logs `allocated_freed`; **not drawn:** that log does not control the retry condition. The article reports no speedup for this helper, and this example makes no performance claim.

### Next

The next step leaves this retrying helper. It compares direct `gc.collect()` plus `empty_cache()` calls inside the scheduler, periodically and at rollout end, with PR 3136's failed helper calls from FSDP sleep/wake.

Sources: <code>cosekii/<wbr>Awesome-ML-SYS-Tutorial@<wbr>d1f309b46f81a23e8b6ca0718c05bc897fafacf7</code>, `torch/mem-snapshot/readme.md:504-554`. The operation order is lines 523-540, the subtraction is lines 543-544, and the threshold and loop bound are lines 510 and 551-553.

## Step 9 · Reclaim at the right moment

**One sentence.** The SGLang scheduler reclaims on a timer or request count and at rollout end; the FSDP sleep/wake path uses the wrong process and moment, and VLM serving lowers the KV budget because the image processor lives outside it.

### On the stage

- The first card is the running rollout: image requests come and go.
- The first orange card belongs to the SGLang scheduler's periodic loop. On a timer or request count, it runs `gc.collect()` and `torch.cuda.empty_cache()`, with the settled advice of every 10 seconds or every 10 requests.
- The second orange card keeps the same scheduler and the same two calls, but changes the trigger to rollout end, after the last request. These are two valid triggers, not one card with two meanings.
- The dashed card is the failed path from verl PR 3136: FSDP calls SGLang's `sleep` or `wake_up`. That is the wrong caller and moment. The worker and engine are different processes, and the engine has swapped in a fresh memory pool, so the rollout fragments are unreachable. Moving the scheduler's calls to rollout end fixed it.
- The bottom panel is the second knob. `mem-fraction-static` — Ch. 2's KV budget — never governed the image processor's memory, so VLM lowers it from 0.85 toward 0.8, even 0.65. When requests per worker — batch size × group size ÷ workers — stay under 20, the KV space is not tight and the smaller budget costs little.
- The closing line is the next chapter's question: the cause is found; how is the fix handed over for others to reproduce and review?

### Formula and symbols

$$R=\frac{B \times g}{W}<20$$

| Symbol | Meaning | Source |
|---|---|---|
| $B$ | Training batch size in prompts | The article's rule |
| $g$ | Samples per prompt (GRPO group size) | The article's rule |
| $W$ | Rollout workers | The article's rule |
| $R$ | Requests each worker serves; below 20 the KV budget can shrink | This step |

### The numbers on the stage

The reclaim pair ran every second in the article's first try and removed the leak's growth, at a real performance cost; the settled advice is every 10 seconds or every 10 requests, and the article limits periodic reclaim to RL runs rather than online serving. The memory-fraction values are 0.85 for LLM runs, about 0.8 recommended for VLM, and 0.65 as the article's own rollback value.

### Next

This chapter ends the chain that began in Ch. 14: a timeline finds the slow event, a snapshot finds the unfreed tensor. The next chapter turns a found cause into a contribution others can check: reproduce, locate, minimal change, review.

Sources: <code>cosekii/<wbr>Awesome-ML-SYS-Tutorial@<wbr>d1f309b46f81a23e8b6ca0718c05bc897fafacf7</code>, `torch/mem-snapshot/readme.md:447-462` for the scheduler loop, `:495-502` for periodic advice, and `:558-569` for the failed sleep/wake path and rollout-end trigger.
