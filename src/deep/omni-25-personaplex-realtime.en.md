## Step 1 · One caller frame every 80 ms

> **In one line:** A caller supplies 1,920 samples every 80 ms, and the live route must keep the next reply playback window supplied.

### On the stage

- This is a new PersonaPlex realtime example. C0 means caller frame 0, an 80 ms slice of input sound. The yardstick is 12.5 frames in one second.
- Mimi codes are numbers that describe sound. The arithmetic card derives 1,920 samples and 80 ms for one frame. PCM16 bytes and the two output chunks wait for Step 4.
- Unit 0 is the work started by C0. The blue dot carries that work through four stages; it does not turn caller C0 itself into reply audio.
- The visible payload chain is `C0 sound in → C0 as eight caller codes → reply text and reply codes → reply text and sound out`. Preprocessing accepts the caller sound, Mimi encode writes caller codes, the LM writes reply text and reply codes, and code2wav returns text and sound through the same output route. There is no separate text-decode box.
- The input line says C0 arrives at 0 ms and the next caller frame arrives at 80 ms. The separate reply player has one window already playing during 0–80 ms and needs the next reply during 80–160 ms. This constructed player requirement does not play caller C0 and does not claim that generation finishes at 80 ms.
- Blue marks current work and green marks the constructed reply playback window, with a swatch for each on desktop and phone. The reply window changes in phase 5; the closing question appears separately in phase 6. The dot stays at code2wav until the next lap.

### Formula

$$N=\frac{24{,}000\ \mathrm{samples/s}}{12.5\ \mathrm{frames/s}}=1{,}920\ \mathrm{samples/frame}$$

$$T=\frac{N}{24{,}000}=0.080\ \mathrm{s}\qquad12.5T=1\ \mathrm{s}$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $N$ | Sound samples in one caller frame | 1,920 | `SAMPLES_PER_FRAME` |
| $T$ | Duration of one caller frame | 80 ms | `FRAME_MS` |

### The numbers on the stage

| Object | Arithmetic | Result |
|---|---|---:|
| C0 | $24{,}000\div12.5$ samples | 1,920 samples |
| C0 duration | $1{,}920\div24{,}000$ seconds | 80 ms |
| One second | $12.5\times80$ ms | 1,000 ms |
| Live route | preprocessing → Mimi encode → LM → code2wav | 4 stages |

### Source background · not drawn

The offline model has a different five-stage graph and generation budget. The public H100 benchmark measures offline requests. It does not establish realtime latency, speech quality, or that a deployment meets this 80 ms requirement. Learning SGLang Ch. 20 Steps 1–3 explains generic playback deadlines; Omni Ch. 4 Steps 2–3 explains buffered streams.

### Next

Step 2 sends one caller frame in the first unit and one in a later unit. It counts the forwards and reply frames returned by each.

Sources: `docs/cookbook/personaplex.md:34-39,69-75,95-106`; `sglang_omni/models/personaplex/architecture.py:14-22`; `sglang_omni/models/personaplex/config.py:123-155`; `sglang_omni/models/personaplex/session_hooks.py:195-267`; `sglang_omni/models/personaplex/realtime.py:55-111`.

## Step 2 · The first unit adds one forward

> **In one line:** A first unit with one caller frame runs two forwards and returns two reply frames; a later one-frame unit runs one forward and returns one frame.

### On the stage

- A forward is one LM pass. A0, A1 and A2 name reply frames, not caller frames. C0 remains the first unit's caller input and C1 is the later unit's caller input.
- Forward `j` reads caller frame `j−1`. The first panel applies `F + 1` with `F = 1`: phase 1 runs before C0 and creates A0, then phase 2 reads C0 and creates A1. Phase 3 packages both as `[2, 8]`: two reply frames with eight codes each.
- The later panel applies `F = 1`. C1 arrives in phase 4 without changing either counter. Phase 5 reads C1 in one forward and creates A2. Phase 6 packages it as `[1, 8]`.
- The counter separates completed forwards from packaged reply frames. After C1 arrives it reads two forwards and two frames; after A2 it reads three forwards and two frames; after the later output it reads three and three.
- The first panel's bottom line says `before C0, then C0`; the later panel says `one forward for C1`. Blue swatches label LM forwards and green swatches label packaged reply frames in both layouts. The final arithmetic is `first 1 + 1 = 2`, `later 1 = 1`, and `total = 3` forwards and reply frames. The closing question asks which two rows supply A0's codes.

### Formula

$$N_0=F_0+1=1+1=2\qquad N_1=F_1=1\qquad N=N_0+N_1=3$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---:|---|
| $F_0$ | Caller frames in the first unit | 1 | Constructed C0 |
| $F_1$ | Caller frames in the later unit | 1 | Constructed C1 |
| $N_0$ | First-unit forwards and returned reply frames | 2 | `PersonaPlexSessionAdapter.build` and `Code2WavHooks` |
| $N_1$ | Later-unit forwards and returned reply frames | 1 | `PersonaPlexSessionAdapter.build` and `Code2WavHooks` |

### The numbers on the stage

| Unit | Inputs | Forwards | Output codes | Meaning |
|---|---|---:|---|---|
| First | C0, one caller frame | 2, producing A0 and A1 | `[2, 8]` | The first unit includes one extra forward |
| Later | C1, one caller frame | 1, producing A2 | `[1, 8]` | The retained timeline advances once |
| Total | C0 + C1 | $2+1=3$ | 3 reply frames | No end-of-input has arrived |

### Source background · not drawn

The public adapter test also splits four caller frames as `[2,1,1]`. It shows the general rule: the first unit with `F` caller frames runs `F+1` forwards, while each later unit runs one per caller frame. This chapter uses one-frame units to match the realtime media cadence. The first output includes the prompt's last frame and one newly completed frame. The fake model and synthetic codes in the tests establish state movement and shapes, not natural speech, response time, or output quality.

### Next

Step 3 zooms into A0. It uses the public merge example to show why one code comes from the previous reply row and seven come from the current row.

Sources: `sglang_omni/models/personaplex/lm_session.py:115-180`; `sglang_omni/models/personaplex/session_hooks.py:34-38,84-105,195-267`; `sglang_omni/models/personaplex/timeline.py:16-18,323-333`; `tests/unit_test/personaplex/test_lm_session.py:157-225`; `tests/unit_test/personaplex/test_session_hooks.py:53-68,196-224`.

## Step 3 · Merge two reply rows

> **In one line:** A0 takes codebook 0 from the previous reply row and codebooks 1–7 from the current reply row.

### On the stage

- A codebook is one of eight tables of sound codes, and each table supplies one code for a frame. `cb0` means table 0. The decode input has `1 text + 8 previous reply + 8 caller = 17` entries; the visible cells preserve that grouping.
- The previous reply row is `[0,1,2,3,4,5,6,7]`. The current reply row is `[10,11,12,13,14,15,16,17]`. These exact values come from the public `output_frame` test; A0 and the row labels are teaching labels, not natural speech output.
- Phase 1 identifies the previous row. Phase 2 identifies the current row. Phase 3 takes only previous `cb0`, so A0 starts as `[0, ?, ?, ?, ?, ?, ?, ?]`. Phase 4 takes current `cb1…cb7` and completes `[0,11,12,13,14,15,16,17]`.
- Blue marks the previous row and green marks the current row, with matching swatches. The output frame combines one previous code with seven current codes, `1 + 7 = 8`. The final question sends A0, A1 and A2 to code2wav.

### Formula

$$O_0=P_0\qquad O_i=C_i\quad(1\le i\le7)$$

| Symbol | What it is | Value on this slide | Source |
|---|---|---|---|
| $P_i$ | Previous reply row's codebook $i$ | $P_0=0$ | Public previous-row fixture |
| $C_i$ | Current reply row's codebook $i$ | $C_1=11,\ldots,C_7=17$ | Public current-row fixture |
| $O_i$ | A0's codebook $i$ | $O_0=0,O_1=11,\ldots,O_7=17$ | `output_frame` |

### The numbers on the stage

| Part | Input or operation | Result |
|---|---|---|
| Decode input | $1+8+8$ | 17 entries |
| A0 codebook 0 | previous $P_0$ | 0 |
| A0 codebooks 1–7 | current $C_1\ldots C_7$ | 11, 12, 13, 14, 15, 16, 17 |
| A0 total | $1$ previous code $+7$ current codes | 8 codes |

### Source background · not drawn

Codebook 0 has delay 0. The other seven codebooks lag one frame, so the completed output frame uses the previous row's first code and the current row's remaining codes. This explains why Step 2's first output includes the prompt's last frame. The test proves code selection, not pronunciation, output quality, or realtime latency. Offline chunk ramps are not part of this realtime merge.

### Next

Step 4 sends the three merged frames through the same Mimi session slot. It derives 160 ms and then 80 ms of PCM16, and finishes empty input without another forward.

Sources: `sglang_omni/models/personaplex/architecture.py:14-24,36-39,112-115`; `sglang_omni/models/personaplex/timeline.py:16-18,323-333`; `tests/unit_test/personaplex/test_timeline.py:123-126`.
