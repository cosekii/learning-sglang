## Step 1 · The request override changes the first threshold

> **In one line:** `R` uses a two-frame first threshold, then a successful decode changes its threshold to steady 10.

### On the stage

- **Request `R`** is the same constructed 23-frame request from Ch. 29 Step 3. The new field `initial_codec_chunk_frames=2` affects streaming, not the duration hint from Ch. 30. A **threshold** is the number of pending frames required before a decode.
- The default first threshold is 5. R's positive override replaces only that first value. The first ordered prefix `[2]` is consumed once, leaving 21 frames not emitted yet. This is the bounded answer to Ch. 30's no-repeat/no-loss question at the first boundary. The footnote states its limit: the scheduler has no upstream duplicate or gap checker.
- After the first successful step, the threshold changes from 2 to steady 10. The stage does not pre-assign the remaining frames to fixed chunks because another request can change a later shared step.
- The resolver boundary row gives two separate outcomes: override 0 selects steady 10 immediately, while override 99 is clamped to steady 10. Neither means “emit zero frames” or “emit 99 frames.”

### Formula

$$v_0=\begin{cases}\min(o,v_s),&o>0\\v_s,&o=0\end{cases}\qquad v_0=\min(2,10)=2$$

$$v_{\mathrm{after\ first\ success}}=v_s=10$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---:|---|
| $o$ | `initial_codec_chunk_frames` override | 2 | Constructed request `R` |
| $v_0$ | Resolved first threshold | 2 frames | Override resolution |
| $v_s$ | Steady threshold after a successful step | 10 frames | Test setting from Ch. 29 Step 4 |
| $N_R$ | Total frames in constructed `R` | 23 | Ch. 29 Step 3 |

### The numbers on the stage

| Object | Arithmetic or rule | Result |
|---|---|---:|
| Default first threshold | No request override | 5 frames |
| `R` first threshold | $\min(2,10)$ | 2 frames |
| Threshold after first success | Steady value | 10 frames |
| Explicit zero | Special resolver branch | 10 frames |
| Override above steady | $\min(99,10)$ | 10 frames |
| Frames left after the first chunk | $23-2$ | 21 not emitted yet |

### Source background · not drawn

The resolver calls `int(value)`, so `2.5` becomes `2` instead of raising an error. A value such as `"x"` that `int()` cannot convert raises `TypeError`; a negative override and steady zero raise `ValueError`. Those validation branches are not on this slide. A separate public 14-frame fixture with override 2 and steady 10 produces `[2,10,2]`; another 12-frame fixture with explicit zero produces `[10,2]`. They establish the resolver behavior, but they are not R's schedule and were not run here.

### Next

Step 2 adds constructed request `S`. R has ten pending frames and S has five, so the scheduler chooses an equal shared prefix instead of padding S to ten.

Sources: `sglang_omni/scheduling/streaming_vocoder.py:69,78-108`; `sglang_omni/models/moss_tts_local/streaming_vocoder.py:416-448,549-563`; `tests/unit_test/moss_tts_local/test_streaming_vocoder.py:884-921`; Ch. 29 Steps 3–4. Pinned to `sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4`.

## Step 2 · Two requests share five real frames each

> **In one line:** R is due with ten pending frames, already-started S rides with five, and both contribute five frames to one call.

### On the stage

- A **state slot** is decoder memory leased to one request across calls. R owns slot 1 and S owns slot 0. These persistent identities are not temporary positions in a compacted batch.
- R has ten pending frames, so `10≥10` makes it due. S has five pending frames and has already emitted its first chunk. An already-started peer can ride with five pending frames, so S can join R without reaching the ordinary threshold 10.
- Both requests contribute their first five pending frames. `T=min(10,5,10)=5`; R keeps five pending frames and S keeps zero. The scheduler does not insert five invented frames into S.
- The animation selects `T`, forms the `[12,2,5]` batch, consumes the two prefixes, then maps returned slot waveforms to `R +5` and `S +5`. Consumption does not appear before the batch exists. The cumulative emitted counts become 7 and 10.

### Formula

$$p_R=10\ge v_s=10\quad\Rightarrow\quad R\ \mathrm{is\ due}$$

$$e_S=5>0,\qquad p_S=5\quad\Rightarrow\quad S\ \mathrm{rides}$$

$$T=\min(p_R,p_S,v_s)=\min(10,5,10)=5$$

$$p_R'=10-5=5,\qquad p_S'=5-5=0,\qquad [C,B,T]=[12,2,5]$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---:|---|
| $p_R,p_S$ | Pending frames before the call | 10, 5 | Constructed arrival C |
| $e_S$ | Frames S emitted before this call | 5 | S's first five-frame chunk |
| $v_s$ | Steady threshold and maximum step length | 10 frames | Step 1 |
| $T$ | Equal prefix length per participant | 5 frames | $\min(10,5,10)$ |
| $C,B$ | Codebooks and participants | 12, 2 | MOSS depth; R and S |

### The numbers on the stage

| Object | Arithmetic | Result |
|---|---|---:|
| R after the shared call | $2+5$ emitted; $10-5$ pending | 7 emitted, 5 pending |
| S after the shared call | $5+5$ emitted; $5-5$ pending | 10 emitted, 0 pending |
| Shared input | Two requests × five frames × 12 codebooks | `[12,2,5]` |
| Frame padding into S | $5-5$ real frames | 0 invented frames |

### Source background · not drawn

Only batch-axis padding uses zero codes, zero lengths, scratch state IDs and disabled execution masks. That padding does not advance a real request. The stage's two active requests need no such padding. A separate public pair of six-frame requests with initial=steady=3 produces stream boundaries `[A3,B3,A3,B3]` in two codec calls and exact per-request fake PCM. This chapter did not run that test.

### Next

Step 3 gives S its last three frames and marks it done. The short-tail rule keeps that small final buffer from cutting R's ten-frame step.

Sources: `sglang_omni/models/moss_tts_local/streaming_vocoder.py:375-465`; `sglang_omni/models/moss_tts/codec_session.py:98-120,168-248,249-308`; `tests/unit_test/moss_tts_local/test_streaming_vocoder.py:597-650`. Pinned to `sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4`.

## Step 3 · A short final tail gets its own participant set

> **In one line:** S has three pending frames at done, so `3<5` selects S alone and leaves R's ten pending frames unchanged.

### On the stage

- R first receives five more frames. They join the five left from Step 2, giving `5+5=10` pending. R then satisfies the ordinary threshold, but it does not join S's call.
- S is **done**, meaning generation has finished. A done request with pending frames is due even below its ordinary threshold. S has three pending frames, and `3<join floor 5` makes it a short tail.
- The special short-tail participant set contains `{S}`. S decodes `T=3` alone, reaching `[5,5,3]=13`. Its pending buffer becomes zero before its slot is released and reset.
- R remains at `10→10` pending. “Short” means strictly below join floor 5, not below steady 10. The stage footnote also notes that several short tails can share this special set; this example has only S.

### Formula

$$\mathrm{done}_S\land p_S>0\quad\Rightarrow\quad S\ \mathrm{is\ due}$$

$$p_S=3<f=5\quad\Rightarrow\quad \mathrm{participants}=\{S\},\quad T=3$$

$$p_R=5+5=10,\qquad p_R'=p_R=10,\qquad 5+5+3=13$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---:|---|
| $p_S$ | S's pending final frames | 3 | Constructed arrival D |
| $p_R,p_R'$ | R's pending frames before and after | 10, 10 | Step 2's 5 plus 5 new frames, then short-tail isolation |
| $f$ | Join floor for the short-tail branch | 5 frames | This step's short-tail rule |
| $T$ | Frames decoded for S | 3 | Short-tail step |
| $\mathrm{done}_S$ | Generation has finished for S | True | Constructed arrival D |

### The numbers on the stage

| Object | Arithmetic or rule | Result |
|---|---|---:|
| S participant selection | $3<5$ | `{S}` only |
| S final chunk | $T=3$ | 3 frames |
| S complete schedule | $5+5+3$ | 13 frames |
| R before S's tail | $5+5$ | 10 pending |
| R during S's call | No participant, no consumption | 10 pending before and after |
| S slot after its buffer empties | Release and reset | Slot 0 becomes free |

### Source background · not drawn

A done tail of exactly 5 is not in the special short-tail branch because the comparison is strict. Near-due riders and new initial-chunk participants can still lower other shared steps; this rule specifically isolates short done tails. A separate public fixture with ongoing 30 and a one-frame done tail preserves the ongoing `[5,25]` schedule and the tail's exact fake PCM. It was read, not run.

### Next

Step 4 returns to U's earlier arrival, before S releases slot 0. U has eight pending frames while R and S occupy the only two state slots. U must wait outside slotted selection, and its completed state chooses a different decode path.

Sources: `sglang_omni/models/moss_tts_local/streaming_vocoder.py:375-448`; `sglang_omni/scheduling/streaming_simple_scheduler.py:660-695`; `tests/unit_test/moss_tts_local/test_streaming_vocoder.py:751-774`. Pinned to `sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4`.

## Step 4 · No state slot means no streaming call

> **In one line:** U keeps eight ordered pending frames outside the two leased slots, then decodes them once through the full-sequence fallback.

### On the stage

- **This step returns to an earlier moment.** U arrives and finishes before S releases slot 0 in Step 3. **U is a new constructed request**, distinct from Ch. 30's `U=30`, with eight pending frames. Although `8≥initial threshold 5`, `slot=None` excludes U from slotted participant selection. Its frames remain in `U.pending` in arrival order.
- Slot 1 still belongs to R. Slot 0 changes from S to free after S completes. A free slot alone does not acquire a waiter; acquisition is retried when another chunk is ingested. U is already done and has no new chunk, so it remains slotless.
- Completion first clears `U.pending` from 8 to 0, then sends those eight frames through the **full-sequence decoder** as `[8,12]`. U receives one eight-frame waveform chunk. This is not a streaming session call, and U neither borrows nor resets R's state. The caption scopes the missing slot to U, and the title places that arrival before slot 0 becomes free.
- R can still decode its preserved ten-frame step. Its chunks so far are `[2,5,10]=17`, with six frames still to arrive.

### Formula

$$\mathrm{slot}_U=\varnothing\quad\Rightarrow\quad U\notin\mathrm{slotted\ participants}$$

$$\mathrm{done}_U\land \mathrm{slot}_U=\varnothing\land p_U=8\quad\Rightarrow\quad\mathrm{full\ decode}$$

$$[T,C]=[8,12],\qquad N_U=8,\qquad p_U'=0$$

$$N_{R,\mathrm{so\ far}}=2+5+10=17,\qquad 23-17=6$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---:|---|
| $\mathrm{slot}_U$ | U's persistent state lease | None | Both slots occupied at ingestion |
| $p_U$ | U's pending frames before fallback | 8 | Constructed arrival D |
| $p_U'$ | U's pending frames after fallback starts | 0 | Fallback clears the pending list |
| $T,C$ | Full-sequence time rows and codebooks | 8, 12 | U.pending and MOSS depth |
| $N_U$ | U's emitted frame total | 8 | One fallback chunk |
| $N_{R,\mathrm{so\ far}}$ | R's emitted frames before its final arrival | 17 | $2+5+10$ |

### The numbers on the stage

| Object | Arithmetic or state | Result |
|---|---|---:|
| U at arrival | 8 pending, slot None | 0 streaming chunks |
| U after S releases slot 0 | No new U chunk to retry acquisition | Still slotless |
| U fallback input | 8 time rows × 12 codebooks | `[8,12]` |
| U fallback output | One full-sequence chunk | 8 frames |
| R before its final arrival | $2+5+10$ | 17 emitted, 6 still to arrive |

### Source background · not drawn

The full-sequence decoder is a separate execution view sharing model weights; it does not expose or mutate live streaming offsets. A public starved fixture uses steady 4 and emits no stream message for its eight-frame waiter before completion. It then emits `[8]` through this fallback, so the fallback is not capped to steady chunks. If a new chunk arrives after a slot frees, ingestion can instead acquire the slot and preserve the request's initial-chunk boundary. Neither public test was run here.

### Next

Step 5 marks R done with six pending frames. Its final audio drains before the result, and the chapter closes the separate PCM identity of R, S and U.

Sources: `sglang_omni/models/moss_tts/codec_session.py:98-105`; `sglang_omni/models/moss_tts_local/streaming_vocoder.py:258-289,375-385,543-547`; `tests/unit_test/moss_tts_local/test_streaming_vocoder.py:1083-1181`. Pinned to `sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4`.

## Step 5 · Final audio drains before separate request results

> **In one line:** Done releases R's six-frame remainder for decoding, then each request keeps only the float32 PCM carrying its own request ID.

### On the stage

- R finishes with six pending frames. Although `6<threshold 10`, done makes the remainder due. The visible order is final audio drain, pending zero, slot 1 release, then terminal result. The slot-release text stays hidden until the release phase.
- R's complete chunk list is `[2,5,10,6]=23`. S's is `[5,5,3]=13`; U's full-sequence fallback is `[8]=8`.
- Three output envelopes retain `request_id=R`, `S` and `U`. A reader concatenates only waveform messages with the matching ID. The payloads contain internal **float32 stereo PCM**, not Ch. 29 Step 6's later mono PCM16 bytes.
- The recap separates Ch. 30's duration hint from transport and decode boundaries. Under the ordered input protocol, accepted prefixes are consumed once. The footnote states the boundary: no sequence checker detects an upstream duplicate or gap.

### Formula

$$\mathrm{done}_R\land 0<p_R=6<v_s=10\quad\Rightarrow\quad T=6$$

$$N_R=2+5+10+6=23$$

$$N_S=5+5+3=13,\qquad N_U=8$$

$$M_x=\langle m\mid m.\mathrm{request\_id}=x\rangle$$

$$\mathrm{PCM}_x=\operatorname{concat}_{m\in M_x}m.\mathrm{waveform},\qquad x\in\{R,S,U\}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---:|---|
| $p_R$ | R's pending final frames | 6 | Constructed arrival E |
| $v_s$ | Ordinary steady threshold | 10 frames | Step 1 |
| $T$ | Final drained frames | 6 | Done-with-pending rule |
| $N_R,N_S,N_U$ | Emitted frames per request | 23, 13, 8 | Steps 1–4 |
| $m$ | One outgoing waveform message | Filtered by request ID | Streaming output payload |
| $M_x$ | Ordered sequence of waveform messages whose request ID is $x$, in emission order | R, S or U | Stage output envelopes |

### The numbers on the stage

| Request | Chunks | Total and output identity |
|---|---|---|
| R | `[2,5,10,6]` | 23 frames under `request_id=R` |
| S | `[5,5,3]` | 13 frames under `request_id=S` |
| U | `[8]` | 8 frames under `request_id=U` |
| Final order | Audio chunk, empty buffer, slot release, result | No second whole-utterance replay |

### Source background · not drawn

The terminal payload carries the complete utterance's codes, but the scheduler decodes that whole payload only when no delta remains and no streaming audio was ever emitted. R, S and U have already produced audio, so none receives that extra copy. Public fake-codec tests compare each request's concatenated float32 stereo PCM with an offline reference for the same codes. They detect wrong slot offsets and cross-request leaks exactly; they do not measure real checkpoint quality, GPU execution or upstream loss recovery.

### Next

This closes the MOSS-TTS-Local part. Ch. 29 followed one request into PCM, Ch. 30 separated duration guidance from stopping, and this chapter kept multi-request streaming boundaries and output identities separate. There is no unanswered next-chapter question.

Sources: `sglang_omni/scheduling/streaming_vocoder.py:386-416,568-593,699-709,776-796`; `sglang_omni/models/moss_tts_local/streaming_vocoder.py:291-322`; `tests/unit_test/moss_tts_local/test_streaming_vocoder.py:279-352,924-960`. Pinned to `sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4`.
