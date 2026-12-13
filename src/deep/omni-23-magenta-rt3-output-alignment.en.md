## Step 1 · Two output layouts, one duration

> **In one line:** The same nine input frames produce two 360 ms outputs; content alignment places six zero frames before A0–A2 and leaves no slots for A3–A8.

### On the stage

- Magenta RT3 turns a music recording into accompaniment. Each `POST /v1/chat/completions` request sends one whole recording and returns one accompaniment file. Request 1 selects `STREAM`; request 2 leaves the setting unchosen and receives `CONTENT`. The music and other settings stay the same. `output_alignment` chooses where answers sit; `STREAM` and `CONTENT` are its two settings.
- A frame is 40 ms of sound, and each slot holds one frame. At is our label for the accompaniment computed from input frame t. The input row holds nine frames numbered 0 through 8, lasting 360 ms.
- In the stream row, answers A0 through A8 keep their own slots. A0 is silent while the model gets ready; the source calls this priming. A blue swatch marks answer cards. Content is used when the request does not choose an alignment. Its default six-slot shift delays the accompaniment with the input. Six `0` cards appear first; a zero card contains only zero sound values, so it is silent. A grey swatch marks these cards.
- The animation then copies A0, A1 and A2 into content slots 6, 7 and 8. A3 through A8 keep an orange dashed outline in the final stream row because these nine content slots give them no destination. The orange dashed swatch beside the CONTENT warning names this state. They are not appended after the file.
- Both output rows contain nine frames and last 360 ms. Content begins with six zero frames and silent A0: 280 ms of initial silence. The additional shift is 240 ms. Only three answers have destinations.

### Formula · this nine-frame example only

These equations describe the stage's $N=9$ and $L=6$ case, where $N>L$. Do not apply them to shorter inputs.

$$D=N\times F=9\times40\ \mathrm{ms}=360\ \mathrm{ms}$$

$$S=(L+1)\times F=(6+1)\times40\ \mathrm{ms}=280\ \mathrm{ms}$$

$$X=L\times F=6\times40\ \mathrm{ms}=240\ \mathrm{ms}$$

$$K=N-L=9-6=3$$

| Symbol | Meaning | Value on stage | Source |
|---|---|---:|---|
| $N$ | Input frames and slots in each output | 9 | Public offline test |
| $F$ | Duration of one frame | 40 ms | `docs/cookbook/magenta_rt3.md:3,33` |
| $D$ | Duration of either output | 360 ms | $N\times F$ |
| $L$ | Leading zero frames added by content alignment | 6 | `CONTENT_LEAD_FRAMES` |
| $S$ | Initial silence, including silent A0 | 280 ms | $(L+1)\times F$ |
| $X$ | Additional content shift, excluding the existing silent A0 | 240 ms | $L\times F$ |
| $K$ | Answers with a content destination | 3 | $N-L$ |

### The numbers on the stage

| Quantity | Substitution | Result |
|---|---|---:|
| Stream output duration | $9\times40\ \mathrm{ms}$ | 360 ms |
| Content output duration | $9\times40\ \mathrm{ms}$ | 360 ms |
| Initial content silence | $(6\ \mathrm{zero\ frames}+1\ \mathrm{silent\ A0})\times40\ \mathrm{ms}$ | 280 ms |
| Additional content shift | $6\times40\ \mathrm{ms}$ | 240 ms |
| Answers copied into content | $9-6$ | A0, A1, A2 |
| Answers without a destination | $9-3$ | A3–A8 |

The 280 ms and 240 ms values answer different questions. The first counts all initial silence in the returned content file. The second counts only the shift introduced by content alignment. A0 was already silent in the stream output. Start the input and CONTENT together at 0 ms: CONTENT has silence for the first 240 ms, then its accompaniment starts. This delay is the public alignment rule; At names which input produced an answer, not the input position beside which that answer plays.

### Public evidence and scope

The public offline test constructs two `StagePayload` inputs rather than sending HTTP requests. It uses nine frames, checks that stream and content outputs both have shape `(9, 1920, 2)`, and checks that content slots 0–5 are zero. It compares content slots 6–8 with the first three answer frames (`test_offline_alignment.py:66-81`). The HTTP route and one-file-per-response drawing come from `docs/cookbook/magenta_rt3.md:75-103`. The public session test establishes that the first answer is silent and later answers contain non-zero sound (`test_session_hooks.py:134-162`).

A separate three-frame `align_output` test returns three silent frames, lasting 120 ms, and copies zero answers (`test_offline_alignment.py:84-87`). That short-input case is outside the worked formulas above; it does not produce 280 ms of silence or a negative answer count.

`align_output` returns its input unchanged in stream mode. In content mode it allocates the same shape, fills it with zeros and copies only the answer frames that fit after slot 6 (`offline.py:158-169`). The stage names those frames A0–A8 to make the copy visible. The test does not print these labels.

**Not expanded in this deep dive:** the raw priming output, the extra flush frame and `output[1:]` are not drawn on this slide. Step 2 uses them to explain why the output keeps this fixed shape. No Python test, server, model or GPU was run.

### Next

Step 2 keeps the same nine slots and opens the copy operation. It separates the discarded raw primer from silent A0, then shows why content alignment copies A0–A2 without extending the file.

Sources on `sglang-omni@2fcc90876403dc35c801c28983109fe604983c69`: `docs/cookbook/magenta_rt3.md:3,33,37,75-103`; `sglang_omni/models/magenta_rt3/offline.py:38-44,158-169,172-226`; `tests/unit_test/magenta_rt3/test_offline_alignment.py:30-44,66-87`; `tests/unit_test/magenta_rt3/test_session_hooks.py:134-162`.
