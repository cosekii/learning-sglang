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
