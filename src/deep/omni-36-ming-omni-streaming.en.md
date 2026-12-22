## Step 1 · First audio earlier, throughput lower

> **In one line:** One historical c=1 pair starts streaming audio 0.273 s earlier while completing 38.34% fewer requests per second.

### On the stage

- **Streaming** sends audio chunks as generation produces them. **Non-streaming** waits for the complete response. **c=1** means one request at a time. **Throughput** counts completed requests per second.
- The two time bars use one `0–0.55 s` scale. The streaming marker is the first SSE audio chunk at 0.236 s. The non-streaming marker is the complete response at 0.509 s. These are different milestones, and neither measures speaker onset.
- The throughput bars use one `0–2 requests/s` scale. Streaming completes 1.206 requests/s and non-streaming completes 1.956 requests/s in this paired historical row.
- The final frame retains `0.509−0.236=0.273 s`, the 2.16× time ratio and the 38.34% throughput reduction.

### Formula

$$\Delta t=t_{\text{full}}-t_{\text{first chunk}},\qquad r_t=\frac{t_{\text{full}}}{t_{\text{first chunk}}},\qquad c_q=\frac{q_{\text{full}}-q_{\text{stream}}}{q_{\text{full}}}\times100\%$$

| Symbol | What it is | Value | Source |
|---|---|---:|---|
| $t_{\text{first chunk}}$ | First streaming SSE audio chunk | 0.236 s | Historical paired row |
| $t_{\text{full}}$ | Complete non-streaming response | 0.509 s | Same row |
| $\Delta t$ | Difference between those milestones | 0.273 s | Subtraction |
| $r_t$ | Ratio of the reported times | 2.16× | Division, rounded |
| $q_{\text{stream}}$ | Streaming completed throughput | 1.206 requests/s | Same row |
| $q_{\text{full}}$ | Non-streaming completed throughput | 1.956 requests/s | Same row |
| $c_q$ | Throughput reduction relative to non-streaming | 38.34% | Division, rounded |

### The numbers on the stage

| Comparison | Substitution | Result |
|---|---|---:|
| Earlier first chunk | $0.509-0.236$ | 0.273 s |
| Reported time ratio | $0.509\div0.236$ | 2.16× |
| Lower throughput | $(1.956-1.206)\div1.956\times100\%$ | 38.34% |

### Measurement boundary · not a rerun

The cookbook labels this directional H100-class evidence. The setup uses a TP4 thinker split across four GPUs, another GPU for the talker, voice DB30, a uniform prompt and matched sampling and decode settings. The streaming numbers come from PR/local-patch evidence. The source reports neither run count nor spread, and this chapter does not rerun the measurement. The pair does not establish current production performance or a universal speedup.

### Next

Step 2 separates launch-time topology from request fields. It shows why `stream=true` alone cannot add the streaming speech stages.

Sources: `docs/cookbook/ming_omni.md:461-517`. Pinned to `sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb`.
