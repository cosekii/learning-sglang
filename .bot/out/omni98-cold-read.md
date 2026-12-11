# Omni-98 proxy child cold read

Date: 2026-12-10 23:20 PST
Scope: `sequential: all previous ready Omni chapters + current transcript`
Reader: independent general subagent simulating an 11–12-year-old reader. This is a proxy, not a real child cold read.
Input: `transcript/omni/06-batching-backpressure.md`, Step 6, SHA-256 `35ccdfdf45d64d28f1418e30175f5554e003beb7de777ae16f0c2a87da4e5f31`.

## R1

“In one old test, taking up to eight requests at once finished an average of about 38% more requests each second than taking one at a time, but that does not prove it will be faster in other tests.”

## First pass

Unresolved holes: 3.

- `GPU kernel` had no plain-language definition.
- `FIFO` had no expansion.
- The three repeated configurations supplied only averages. The reader could not tell where the individual run values or spread went.

## Final pass

Unresolved holes: 0.

- The stage says `GPU KERNEL = ONE GPU JOB`; the deep says a GPU kernel is one batch of GPU work.
- The stage and deep expand FIFO as `first in, first out` / `先到先处理`.
- The deep and MDX state that only reported averages enter the comparison and individual run values are not expanded. This closes the disclosure hole without inventing per-run values.
- The reader could explain reference voices, the 131 samples, the same mixed-reference setup running three times, warmup exclusion, B1/B8, possible shared call/setup work, cap 8 versus a GPU kernel, 37.9%, 1.552 and current cap 16.

Visual #4/#5 and a real child cold read remain unrun. This record uses transcript text only.
