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

Source: `Awesome-ML-SYS-Tutorial/rlhf/slime/batch-GAE/ppo-gae-chunk.md:240-254`, pinned at `d1f309b46f81a23e8b6ca0718c05bc897fafacf7`. The corresponding implementation and correctness test are `THUDM/slime@aa8d9740cddc3d3b0f155ce2d512121f324ca7d6`, `slime/utils/ppo_utils.py` and `tests/test_chunked_gae.py`.

## Step 2 · Serial GAE walks from right to left

**One sentence.** Each advantage includes the advantage at the next token, so the serial implementation must finish the right-hand result first.

### On the stage

- The four constructed inputs are $\delta_0=1$, $\delta_1=2$, $\delta_2=3$ and $\delta_3=4$. A $\delta$ is the one-step difference used by GAE, not the final advantage.
- The decay is $w=\gamma\lambda=0.5$. The recurrence at the top is $A_t=\delta_t+0.5A_{t+1}$, with $A_4=0$ after the last token.
- The blue result card moves from $t_3$ to $t_0$. Each new card keeps its own input and shows the advantage carried from the card on its right.
- The final count is four tokens and four dependent calculations. The cards cannot all obtain their final values at once in this serial version.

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

Source: `Awesome-ML-SYS-Tutorial/rlhf/slime/batch-GAE/ppo-gae-chunk.md:63-94`; `THUDM/slime@aa8d9740cddc3d3b0f155ce2d512121f324ca7d6`, `slime/utils/ppo_utils.py:402-423` (`vanilla_gae`).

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

## Step 4 · Two chunks scan in parallel

**One sentence.** Each four-token chunk can finish its local scan from its own deltas, without waiting for a result from the other chunk.

### On the stage

- The eight deltas split into chunk 0, positions $t_0$–$t_3$, and chunk 1, positions $t_4$–$t_7$. The chunk size is $C=4$.
- $L$ is a local advantage. Within either chunk it follows $L_t=\delta_t+0.5L_{t+1}$, and the chunk's right edge starts with no carried value.
- Chunk 0 produces $[3.25,4.5,5,4]$. Chunk 1 produces $[10.75,11.5,11,8]$. Blue boxes mark these local results.
- There is no dependency arrow between the panels. Their local calculations are independent, so an implementation can run them in parallel. The reveal order only presents one panel at a time; it is not an execution timeline.

### Formula and symbols

$$L_t=\begin{cases}\delta_t+wL_{t+1},&t+1\text{ is in the same chunk}\\\delta_t,&t\text{ is the chunk's right edge}\end{cases}$$

| Symbol | Meaning | Source |
|---|---|---|
| $C$ | Tokens per chunk | Constructed: 4 |
| $L_t$ | Local advantage at global position $t$ | Scan within one chunk |
| $\delta_t$ | One-step difference at position $t$ | Constructed sequence 1 through 8 |
| $w$ | Decay per token | Step 2: 0.5 |

### The numbers on the stage

For chunk 0, the right edge gives $L_3=4$, then $L_2=3+0.5\times4=5$, $L_1=2+0.5\times5=4.5$ and $L_0=1+0.5\times4.5=3.25$.

For chunk 1, the right edge gives $L_7=8$, then $L_6=7+0.5\times8=11$, $L_5=6+0.5\times11=11.5$ and $L_4=5+0.5\times11.5=10.75$.

The pinned implementation reverses time, computes all local scans with a matrix multiplication, and later flips back. The stage keeps normal time and scans each chunk from right to left. These are two views of the same recurrence.

### Next

Chunk 0's local values still omit the contribution from chunk 1. The next step carries one boundary value into chunk 0 and checks the result against serial GAE.

Source: `Awesome-ML-SYS-Tutorial/rlhf/slime/batch-GAE/ppo-gae-chunk.md:123-183,188-238`; `THUDM/slime@aa8d9740cddc3d3b0f155ce2d512121f324ca7d6`, `slime/utils/ppo_utils.py:426-538`.
