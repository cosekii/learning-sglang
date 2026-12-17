## Step 1 · A long GAE pass can take seconds

**One sentence.** GAE assigns an advantage score to every token, and the reported serial scan takes 5.935994 seconds on this long-sequence example.

### On the stage

- GAE gives each token one advantage score: what happened minus what the model expected. Chapter 6 Step 3 separated the reward for a whole answer from per-token model scores; this chapter starts after those inputs exist.
- The example has 256 sequences, each with 131,072 token positions. The two bars compare the same GAE calculation, not different models or training rounds.
- The blue serial bar reaches 5.935994 seconds. The orange chunk-256 bar reaches 0.018390 seconds. Both bars use the same 0–6 second scale.
- Chunk 256 means that each short piece contains 256 token positions. The final card divides the two printed times and gives 322.8×.

### Formula and symbols

$$S=\frac{t_{\mathrm{serial}}}{t_{\mathrm{chunk}}}$$

| Symbol | Meaning | Source |
|---|---|---|
| $t_{\mathrm{serial}}$ | Reported serial GAE time | Public table: 5.935994 s |
| $t_{\mathrm{chunk}}$ | Reported GAE time with chunk size 256 | Public table: 0.018390 s |
| $S$ | Ratio of the two GAE times | Computed here |
| $B$ | Sequences in the reported batch | Public table: 256 |
| $T$ | Token positions per sequence | Public table: 131,072 |

### The numbers on the stage

$$B=256,\qquad T=131{,}072$$

$$S=\frac{5.935994}{0.018390}=322.8\times$$

The source table also prints `x317` beside this row. The displayed inputs give 322.8, so the stage keeps the division rather than the inconsistent label. These are reported GAE-only timings. The article gives no hardware, repetition count, or whole-training timing here.

### Next

The next step opens the serial recurrence with four token positions to show why each result must wait for the position to its right.

Source: `Awesome-ML-SYS-Tutorial/rlhf/slime/batch-GAE/ppo-gae-chunk.md:240-254`, pinned at `d1f309b46f81a23e8b6ca0718c05bc897fafacf7`. The corresponding implementation and correctness test are <code>THUDM/<wbr>slime@<wbr>aa8d9740<wbr>cddc3d3b<wbr>0f155ce2<wbr>d512121f<wbr>324ca7d6</code>, `slime/utils/ppo_utils.py` and `tests/test_chunked_gae.py`.

## Step 2 · Serial GAE walks from right to left

**One sentence.** Each advantage includes the advantage at the next token, so the serial implementation must finish the right-hand result first.

### On the stage

- A tag defines $\delta$ in words: reward plus the discounted next value minus the current value. It also names this the one-step difference and keeps $w=0.5$ as the decay per token.
- The four constructed inputs are $\delta_0=1$, $\delta_1=2$, $\delta_2=3$ and $\delta_3=4$. A $\delta$ is the one-step difference used by GAE, not the final advantage.
- The decay is $w=\gamma\lambda=0.5$. The recurrence at the top is $A_t=\delta_t+0.5A_{t+1}$, with $A_4=0$ after the last token.
- The blue result card moves from $t_3$ to $t_0$. Each new card keeps its own input and shows the advantage carried from the card on its right.
- The final count is four tokens and four dependent calculations. The summary states the order: the right-hand advantage finishes first; an earlier position cannot finalize until the advantage on its right exists.

### Formula and symbols

$$\delta_t=r_t+\gamma V_{t+1}-V_t$$
$$A_t=\delta_t+wA_{t+1},\qquad w=\gamma\lambda$$

| Symbol | Meaning | Source |
|---|---|---|
| $r_t$ | Reward input at token $t$ | GAE definition; not individually drawn |
| $V_t$ | Value model's expectation at token $t$ | GAE definition; not individually drawn |
| $\gamma$ | Discount for the next value | GAE definition |
| $\lambda$ | GAE mixing parameter | GAE definition |
| $\delta_t$ | One-step difference | Constructed here: 1, 2, 3, 4 |
| $w$ | Decay carried to the next advantage | Constructed: $\gamma\lambda=0.5$ |
| $A_t$ | Advantage at token $t$ | Recurrence above |
| $A_4$ | Advantage after the final token | Boundary: 0 |

### The numbers on the stage

$$A_3=4+0.5\times0=4$$
$$A_2=3+0.5\times4=5$$
$$A_1=2+0.5\times5=4.5$$
$$A_0=1+0.5\times4.5=3.25$$

The four $\delta$ values are constructed so the arithmetic stays small. The implementation computes $\delta$ from rewards and values first, then runs this recurrence backward. The stage starts at $\delta$ to isolate the dependency.

### Next

The next step expands the same recurrence into a matrix. It can calculate all four outputs together, but its weight count grows with $T^2$.

Source: `Awesome-ML-SYS-Tutorial/rlhf/slime/batch-GAE/ppo-gae-chunk.md:63-94`; <code>THUDM/<wbr>slime@<wbr>aa8d9740<wbr>cddc3d3b<wbr>0f155ce2<wbr>d512121f<wbr>324ca7d6</code>, `slime/utils/ppo_utils.py:402-423` (`vanilla_gae`).

## Step 3 · The full matrix needs T² weights

**One sentence.** A full weight matrix can produce every advantage in one multiplication, but its $T\times T$ storage grows quadratically.

### On the stage

- The four columns hold the same $\delta=[1,2,3,4]$ and $w=0.5$ as Step 2. Row $t$ and column $k$ contain $W_{t,k}=w^{k-t}$ when $k\ge t$, and zero otherwise.
- Blue cells are nonzero weights and grey cells are zero. The first row appears before the remaining rows, then all four orange advantage values appear together.
- The vector matches the serial result: $[3.25,4.5,5,4]$. The expanded first output is $A_0=1\times1+2\times0.5+3\times0.25+4\times0.125=3.25$.
- The final card counts weights rather than bytes. Four positions need $4^2=16$ weights; 131,072 positions need $131{,}072^2=17{,}179{,}869{,}184$.

### Formula and symbols

$$W_{t,k}=\begin{cases}w^{k-t},&k\ge t\\0,&k<t\end{cases}$$
$$A_t=\sum_{k=t}^{T-1}w^{k-t}\delta_k,\qquad A=\delta W^\top$$

| Symbol | Meaning | Source |
|---|---|---|
| $T$ | Number of token positions | Step 1; toy example uses 4 |
| $t,k$ | Output and input token indices | Matrix axes |
| $W_{t,k}$ | Weight applied to $\delta_k$ for output $A_t$ | Expanded GAE sum |
| $\delta$ | Row of four one-step differences | Step 2 |
| $W^\top$ | Transpose used for row-vector multiplication | Matrix form above |
| $A$ | Four advantages | Same values as Step 2 |

### The numbers on the stage

$$W=\begin{bmatrix}1&0.5&0.25&0.125\\0&1&0.5&0.25\\0&0&1&0.5\\0&0&0&1\end{bmatrix}$$

$$T=4:\quad T^2=16$$
$$T=131{,}072:\quad T^2=17{,}179{,}869{,}184$$

The card counts one shared matrix in this cost model and does not multiply by the batch size. It assigns no dtype or byte count. The article's full-matrix alternative has $O(T^2)$ time and space cost; the matrix here explains the storage problem, not a requirement to use that implementation.

### Next

The next step splits the sequence into two four-token chunks and computes both local results without a sequence-sized matrix.

Source: `Awesome-ML-SYS-Tutorial/rlhf/slime/batch-GAE/ppo-gae-chunk.md:47-57,101-121`.

## Step 4 · Two chunks share one small matrix

**One sentence.** Both four-token chunks multiply their own delta row by the same small weight matrix, so neither local scan waits for the other.

### On the stage

- The two input rows are chunk 0, $[1,2,3,4]$, and chunk 1, $[5,6,7,8]$. The chunk size is $C=4$.
- One blue $4\times4$ matrix $W$ supplies the weights for both rows. Its rows are local outputs $t$ and its columns are local inputs $k$. This is one shared $C\times C$ matrix, not an $8\times8$ sequence matrix and not one copy per chunk.
- Chunk 0 produces the orange local row $[3.25,4.5,5,4]$. Chunk 1 produces $[10.75,11.5,11,8]$. Each output row appears from its own input row and the same $W$.
- The final line keeps one $W$ beside two independent local scans. The reveal order presents chunk 0 before chunk 1, but no value crosses between their local calculations.

### Formula and symbols

$$W_{t,k}=\begin{cases}w^{k-t},&k\ge t\\0,&k<t\end{cases}$$
$$L=\delta_{\mathrm{chunks}}W^\top$$

| Symbol | Meaning | Source |
|---|---|---|
| $C$ | Tokens per chunk | Constructed: 4 |
| $\delta_{\mathrm{chunks}}$ | Two delta rows, one per chunk | Constructed sequence 1 through 8 |
| $W$ | One shared $C\times C$ upper-triangular weight matrix | Expanded local recurrence |
| $t,k$ | Local output and input indices within a chunk | Matrix axes on the stage |
| $L$ | Two local advantage rows | $\delta_{\mathrm{chunks}}W^\top$ |
| $w$ | Decay per token | Step 2: 0.5 |

### The numbers on the stage

$$\delta_{\mathrm{chunks}}=\begin{bmatrix}1&2&3&4\\5&6&7&8\end{bmatrix},\qquad W=\begin{bmatrix}1&0.5&0.25&0.125\\0&1&0.5&0.25\\0&0&1&0.5\\0&0&0&1\end{bmatrix}$$

$$\delta_{\mathrm{chunks}}W^\top=\begin{bmatrix}3.25&4.5&5&4\\10.75&11.5&11&8\end{bmatrix}=L$$

The first output in chunk 0 is $1\times1+2\times0.5+3\times0.25+4\times0.125=3.25$. `GAE_EXAMPLE_MATRIX_LOCAL` in `src/ml-sys/numbers.ts` computes both rows by matrix multiplication and throws unless they match the independent local recurrences.

Derived · not drawn: the pinned implementation reverses normal time before using `deltas_flat @ M`. The stage keeps normal-time rows, so it writes $W^\top$ where chapter 20's reversed-time view writes $M$. Both show the same local weights; the transpose comes from the chosen row and time orientation.

### Next

Chunk 0's local values still omit the contribution from chunk 1. The next step carries one boundary value into chunk 0 and checks the result against serial GAE.

Source: `Awesome-ML-SYS-Tutorial/rlhf/slime/batch-GAE/ppo-gae-chunk.md:123-183,188-238`; <code>THUDM/<wbr>slime@<wbr>aa8d9740<wbr>cddc3d3b<wbr>0f155ce2<wbr>d512121f<wbr>324ca7d6</code>, `slime/utils/ppo_utils.py:426-538`.

## Step 5 · One carry joins the two chunks

**One sentence.** The first advantage from the later chunk crosses the boundary, and a decay-weighted copy completes each earlier local result.

### On the stage

- Chunk 1 supplies one carry, $A_4=10.75$. This is its full advantage at the first position, immediately to the right of chunk 0.
- $L$ is the local value from Step 4. The final formula is $A=L+\text{weight}\times\text{carry}$, where the weight is $0.5^d$ and $d$ is the token distance to the next chunk.
- The final cards form from $t_3$ to $t_0$. Their distances are 1, 2, 3 and 4, so the weights are 0.5, 0.25, 0.125 and 0.0625.
- Chunk 1 needs no correction because it has no later chunk in this example. All eight final values match the serial recurrence.

### Formula and symbols

For position $t$ in chunk $c$, let $b=(c+1)C$ be the first position of the next chunk:

$$A_t=L_t+w^{b-t}A_b$$

| Symbol | Meaning | Source |
|---|---|---|
| $b$ | First position in the next chunk | Here: 4 |
| $d=b-t$ | Distance from position $t$ to the next chunk | Stage: 1, 2, 3, 4 |
| $L_t$ | Local advantage at position $t$ | Step 4 |
| $A_b$ | Full advantage carried from the next chunk | Here: $A_4=10.75$ |
| $w^{b-t}$ | Decay applied to that carry | $0.5^d$ |
| $A_t$ | Final advantage at position $t$ | Local value plus weighted carry |

### The numbers on the stage

| Position | Local $L_t$ | Weighted carry | Final $A_t$ |
|---|---:|---:|---:|
| $t_0$ | 3.25 | $0.0625\times10.75=0.671875$ | 3.921875 |
| $t_1$ | 4.5 | $0.125\times10.75=1.34375$ | 5.84375 |
| $t_2$ | 5 | $0.25\times10.75=2.6875$ | 7.6875 |
| $t_3$ | 4 | $0.5\times10.75=5.375$ | 9.375 |

$$\begin{aligned}A=[&3.921875,5.84375,7.6875,9.375,\\&10.75,11.5,11,8]\end{aligned}$$

The implementation writes $S_{global}=S_{local}+s_{prev}\times\mathrm{pow\_vec}$ on reversed time, then passes the last global value to the next chunk. Reversing that picture gives the normal-time formula above. `GAE_EXAMPLE_MATCH` in `src/ml-sys/numbers.ts` checks all eight values against the serial function before the component can use them.

### Next

The next step compares dependency length and cell counts for serial GAE, the full matrix and Chunk-Scan, then returns to the reported timing without treating it as a whole-training result.

Source: `Awesome-ML-SYS-Tutorial/rlhf/slime/batch-GAE/ppo-gae-chunk.md:134-177,214-234`; <code>THUDM/<wbr>slime@<wbr>aa8d9740<wbr>cddc3d3b<wbr>0f155ce2<wbr>d512121f<wbr>324ca7d6</code>, `slime/utils/ppo_utils.py:540-565`.

## Step 6 · Dependency moves to chunk boundaries

**One sentence.** Chunk-Scan keeps the same advantages while replacing 131,072 serial token steps with 511 carries across the boundaries between 512 chunks in this example.

### On the stage

- The serial card has $T=131{,}072$ dependent token steps and needs no $T^2$ matrix.
- The full-matrix card computes all outputs together but has $T^2=17{,}179{,}869{,}184$ weight cells.
- The stage derives $T/C=512$ chunks. $O(\ldots)$ means how a cost grows as $T$ and $C$ grow. Each chunk has $C^2$ local-matrix work, so the chunks give $512\times C^2=TC$ local work. The Chunk-Scan card also gives space $O(T+C^2)$ and $512-1=511$ boundary carries. Its space terms evaluate to $T+C^2=196{,}608$ cells in this cost model.
- The timing bars repeat Step 1 on the same 0–6 second scale. The result is GAE-only. The chapter closes by requiring a separate whole-training measurement rather than subtracting these times from an imagined round.
- A new consumer sketch connects Step 5's `8/8 advantages` to the same type of actor-loss input shown in Ch. 8 Step 4. It does not insert these constructed advantages into Ch. 8's existing records. Matching GAE outputs alone do not make two complete training results equal.
- `Ch. 20 Step 6 · deltas_flat @ M` points to the next chapter's visible local-matrix multiplication. It uses the same mechanism as Step 4's shared small matrix, but starts a new constructed example with uneven answers rather than reusing this chapter's timing records.

### Formula and symbols

$$N_{\mathrm{chunks}}=\frac{T}{C},\qquad N_{\mathrm{carries}}=N_{\mathrm{chunks}}-1$$
$$\mathrm{Time}_{\mathrm{chunk}}=O(TC),\qquad \mathrm{Space}_{\mathrm{chunk}}=O(T+C^2)$$
$$M_{\mathrm{full}}=T^2,\qquad M_{\mathrm{chunk}}=T+C^2$$

| Symbol | Meaning | Source |
|---|---|---|
| $T$ | Token positions per sequence in the reported example | Public table: 131,072 |
| $C$ | Tokens per chunk in the reported test | Public table: 256 |
| $N_{\mathrm{chunks}}$ | Chunks per sequence | $131{,}072/256=512$ |
| $N_{\mathrm{carries}}$ | Carries across boundaries between those chunks | $512-1=511$ |
| $\mathrm{Time}_{\mathrm{chunk}}$ | How Chunk-Scan time grows with $T$ and $C$ | Article: $O(TC)$ |
| $\mathrm{Space}_{\mathrm{chunk}}$ | How Chunk-Scan storage grows with $T$ and $C$ | Article: $O(T+C^2)$ |
| $M_{\mathrm{full}}$ | Full-matrix weight-cell term | $T^2$ |
| $M_{\mathrm{chunk}}$ | Chunk-Scan cell terms in the article's model | $T+C^2$ |

### The numbers on the stage

$$N_{\mathrm{chunks}}=131{,}072/256=512$$
$$N_{\mathrm{carries}}=512-1=511$$
$$M_{\mathrm{full}}=131{,}072^2=17{,}179{,}869{,}184$$
$$M_{\mathrm{chunk}}=131{,}072+256^2=131{,}072+65{,}536=196{,}608$$

Derived · not drawn: $T\times C=131{,}072\times256=33{,}554{,}432$ and $M_{\mathrm{full}}/M_{\mathrm{chunk}}=87{,}381.3\times$.

The pinned implementation visits 512 chunks in reverse-time order. Its first reversed chunk starts from zero, so 511 later chunks receive a carry across a boundary. The cell counts describe cost growth, not exact allocations. The article gives $O(TC)$ time and $O(T+C^2)$ space for Chunk-Scan. The pinned function's default is `chunk_size = 128`; 256 is one reported test setting, not a universal best choice. Its local work grows with $C^2$ while its boundary-carry count falls with $T/C$.

The pinned `tests/test_chunked_gae.py:12-60` compares serial and chunked advantages and returns at several batch lengths and chunk sizes 64, 128 and 256, with tolerance $10^{-5}$. This chapter did not rerun that test or the timing experiment.

### Next

Use Chunk-Scan when measurement identifies serial GAE as a bottleneck, then measure memory and the complete training round for the actual workload. Chapter 20 opens the new RL batch shapes part with a separate constructed example: three responses of lengths 2, 3 and 4 are padded into one GAE batch. Its Step 6 shows `deltas_flat @ M`, the same local-matrix mechanism in reversed time. Its Step 8 continues the consumer sketch from nine matching advantages through the same type of actor-loss interface to a gradient and weight update. Neither chapter reuses the other chapter's constructed records or claims equal complete training results.

Source: `Awesome-ML-SYS-Tutorial/rlhf/slime/batch-GAE/ppo-gae-chunk.md:172-177,184-254`; <code>THUDM/<wbr>slime@<wbr>aa8d9740<wbr>cddc3d3b<wbr>0f155ce2<wbr>d512121f<wbr>324ca7d6</code>, `slime/utils/ppo_utils.py:426-565` and `tests/test_chunked_gae.py:12-60`.
