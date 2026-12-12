## Step 1 · A false barge-in can discard a reply

> **In one line:** A cough interrupts reply A, and empty ASR text does not bring its remaining audio back.

### On the stage

- This is a new constructed example. Reply A has three audio chunks: A1, A2 and A3. It does not reuse Chapter 12's reply or timestamps.
- VAD detects speech starts, and ASR turns sound into text. The blue A1 chunk is playing; A2 and A3 wait in queue.
- `speech.started` carries the cough. Reply A receives `INTERRUPT`. The cancellation request reaches the matching LLM/TTS work first; then A2 and A3 turn orange as output that will not be heard, and A1 finishes as heard. Each change gets its own animation phase.
- ASR finishes with empty text. This finished ASR answer is the final transcript. Nothing in the visible path restarts reply A. Ch. 12 Step 3 explains why the fence cannot recall audio already delivered to the client.

### Formula

$$M=C-H$$

| Symbol | What it is | Source |
|---|---|---|
| $M$ | Chunks the listener never hears | This step |
| $C$ | Total chunks in constructed reply A | `BARGE_IN_REPLY_CHUNK_COUNT` |
| $H$ | Chunks heard before the interrupt | `BARGE_IN_HEARD_CHUNK_COUNT` |

### The numbers on the stage

$$M=3-1=2\text{ chunks}$$

The number three is a teaching choice, not a protocol chunk size. The source supports the state transition; it does not report how often this loss occurs.

### Next

The next step enables tentative recovery for the same kind of start. It holds the undelivered chunks instead of discarding them immediately.

Sources: `sglang_omni/models/streaming_cascade/dialog.py:485-507,545-560,1114-1115`; `tests/unit_test/models/test_streaming_cascade.py:161-178`; `docs/developer_reference/full_duplex_guide.md:297-305`.
