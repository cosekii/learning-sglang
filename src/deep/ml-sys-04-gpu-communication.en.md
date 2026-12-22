## Step 1 · Communication can exceed the compute saved

**One sentence.** In this constructed example, moving from 4 to 8 GPUs saves 4 ms of compute but adds 5 ms of communication, so the total grows by 1 ms.

### On the stage

- The panels show constructed times for the same work on 4 and 8 GPUs. Blue is compute; orange is moving tensors between GPUs and waiting for results.
- Both bars use one scale. The 8-GPU compute bar is shorter, but its communication bar grows more. The totals in the corner add the two parts.
- These are teaching values, not measurements. They do not imply that 8 GPUs are generally slower than 4.

### Formula and symbols

$$T=C+W,\qquad \Delta T=(C_8-C_4)+(W_8-W_4)$$

| Symbol | Meaning | Source |
|---|---|---|
| $C_4,C_8$ | Compute time on 4 and 8 GPUs | Constructed here: 8 ms and 4 ms |
| $W_4,W_8$ | Communication time on 4 and 8 GPUs | Constructed here: 2 ms and 7 ms |
| $T$ | Total of the two parts | Calculated in this step |
| $\Delta T$ | Total-time change from 4 to 8 GPUs | Calculated in this step |

### The numbers on the stage

$$T_4=8+2=10\ \mathrm{ms},\qquad T_8=4+7=11\ \mathrm{ms}$$

$$\Delta T=(4-8)+(7-2)=-4+5=+1\ \mathrm{ms}$$

Zero-to-sglang Part III Chapter 4 §2.1 explains that TP repeatedly combines local results inside model layers. More GPUs help only when the compute saved covers the added communication and scheduling cost. This step turns that tradeoff into arithmetic without expanding TP matrix partitioning.

### Next

To locate the communication wait, first see which result every GPU must obtain.

Source: [zero-to-sglang Part III Chapter 4: Scaling Out](https://zero-to-sglang.datawhale.cc/eng/part3/Chapter4_Scaling-Out.html), `course-material/ch/part3/第4章_横向扩展.md:19-34`.

## Step 2 · All-reduce gives every GPU the same total

**One sentence.** Four GPUs hold different four-number tensors; SUM all-reduce adds matching positions and updates each GPU's own tensor to `[10,10,10,10]`.

### On the stage

- The four cards keep their GPU ranks and tensor names $x_0$ through $x_3$. Each starts as a different local tensor, not a copy of one input.
- The center adds by position: every column computes $1+2+3+4=10$, so all four positions contain 10.
- The same four cards then change from blue to orange, and their values change to `[10,10,10,10]`. The old local value stays below each result so the before/after chain remains visible.
- This is a conceptual before/after view, not a communication schedule. Step 6 later draws one Ring data-movement schedule with explicit senders, receivers and rounds.

### Formula and symbols

$$y_j=\sum_{r=0}^{N-1}x_{r,j}$$

| Symbol | Meaning | Source |
|---|---|---|
| $N$ | Number of participating GPUs | Constructed here: 4 |
| $r$ | GPU index | 0–3 in this step |
| $j$ | Tensor column | 0–3 here |
| $x_{r,j}$ | Column $j$ on GPU $r$ | Local tensors on the stage |
| $y_j$ | Sum of column $j$ across all GPUs | Calculated in this step |

### The numbers on the stage

$$y_j=1+2+3+4=10,\qquad j\in\{0,1,2,3\}$$

Every GPU therefore receives $y=[10,10,10,10]$. `Reduce` returns the total to one destination; `all-reduce` returns it to every participant. Other reductions exist, including MAX, but this chapter uses SUM and does not expand them.

### Next

Before that operation, which processes owned the four inputs, and how does the program know the participant count? The next step returns to that earlier process-group view.

Sources: `Awesome-ML-SYS-Tutorial/torch/torch-distributed/readme.md:510-526`; [zero-to-sglang Part II Chapter 9: Multi-process and Tensor Parallelism](https://zero-to-sglang.datawhale.cc/eng/part2/Chapter9_Multi-process-and-Tensor-Parallelism.html) §3.1, `course-material/ch/part2/第9章_多进程与张量并行.md:82-105`.

## Step 3 · The process group numbers four participants

**One sentence.** Returning to the inputs before Step 2's all-reduce, this example uses four processes to drive four GPUs, with `rank` identifying each process and `world size` counting them.

### On the stage

- The title and caption explicitly return to the four local inputs from before Step 2. The reduced `[10,10,10,10]` results have not been undone; this is an earlier view of who owns each input.
- The dashed box is a process group, which organizes existing processes so they can exchange data.
- Each row connects a process to its GPU. `rank 0` through `rank 3` are their identifiers within the group.
- All four rows join the same all-reduce, so `world size = 4`. The tensors match Step 2's local inputs so each process has a distinct owner.
- One process per GPU is this example's mapping, not a requirement for every framework or deployment.

### Formula and symbols

$$N=\texttt{world\_size},\qquad r=\texttt{rank}\in\{0,1,\ldots,N-1\}$$

| Symbol | Meaning | Source |
|---|---|---|
| $N$ | Total processes in the group | This example: `world size = 4` |
| $r$ | Process identifier within the group | 0–3 here |
| $\texttt{world\_size}$ | Participant count passed to initialization | `torch.distributed` example |
| $\texttt{rank}$ | Process identifier passed to initialization | Same example |

### The numbers on the stage

The sample selects a device with `torch.cuda.set_device(rank)` and starts `world_size` processes. Here $N=4$, giving ranks 0, 1, 2 and 3. These are the four owners of Step 2's separate inputs, not one process copied into four outputs.

A process group is the communication boundary. This chapter does not expand `new_group`, child groups or control-plane request routing.

### Next

Every process calls the same collective. The next step follows that call into the GPU communication software.

Source: `Awesome-ML-SYS-Tutorial/torch/torch-distributed/readme.md:13-24,57-89,118-141`.

## Step 4 · The interface hands the collective to NCCL

**One sentence.** All four ranks call SUM all-reduce through `torch.distributed`, and the selected NCCL backend communicates the GPU tensors.

### On the stage

- Ranks 0–3 on the left all participate in the collective; rank 0 is not doing the operation alone.
- The code applies SUM all-reduce to each process's local tensor.
- `torch.distributed` is the interface the program calls. The `NCCL backend` below it implements GPU collective communication.
- Blue marks the participants; orange marks the two software layers. Physical links are not drawn yet.

### Formula and symbols

$$y=\operatorname{all\_reduce}_{\mathrm{SUM}}(x_0,x_1,x_2,x_3)$$

| Symbol | Meaning | Source |
|---|---|---|
| $x_r$ | Input tensor on rank $r$ | Steps 2 and 3 |
| $y$ | Sum returned to every rank | Step 2: $[10,10,10,10]$ |
| $\operatorname{all\_reduce}_{\mathrm{SUM}}$ | Collective that adds matching positions and returns the result to every participant | Step 2 |

### The numbers on the stage

The four ranks input $[1,1,1,1]$, $[2,2,2,2]$, $[3,3,3,3]$ and $[4,4,4,4]$, so every rank receives $y=[10,10,10,10]$. `tensor` in the code is the current process's local input, not four inputs inside one process.

Initialization selects this backend with `backend="nccl"`. NCCL is NVIDIA's GPU collective-communication library. Other backends are outside this chapter, and Ring is not presented as the choice for every run.

### Next

Which hardware path carries the tensor below this interface? The next step draws the links.

Sources: `Awesome-ML-SYS-Tutorial/torch/nccl/readme.md:3-10,41-53`; `Awesome-ML-SYS-Tutorial/torch/torch-distributed/readme.md:160-175,286-292`.

## Step 5 · Topology labels describe the tensor's path

**One sentence.** `NV18` denotes a bonded set of 18 NVLinks, while `SYS` traverses PCIe and the interconnect between NUMA nodes.

### On the stage

- The panels come from two reported `nvidia-smi topo -m` outputs. They are not two options to toggle on one machine.
- On the left, an `NV18` connection joins two GPUs. NVLink is a GPU-to-GPU link, and 18 is the bonded-link count in this output.
- On the right, `SYS` is expanded into GPU, PCIe, the interconnect between NUMA nodes, PCIe and the other GPU.
- PCIe is a GPU-to-host channel. NUMA nodes are host CPU and memory partitions. Blue boxes remain GPUs and orange marks communication paths.

### Formula and symbols

$$\mathrm{NV}\#=\#\times\mathrm{NVLink}$$

$$P_{\mathrm{SYS}}=\mathrm{GPU}\leftrightarrow\mathrm{PCIe}\leftrightarrow I_{\mathrm{NUMA}}\leftrightarrow\mathrm{PCIe}\leftrightarrow\mathrm{GPU}$$

| Symbol | Meaning | Source |
|---|---|---|
| $\#$ | Number of NVLinks in a bonded connection | `nvidia-smi topo -m` legend |
| $P_{\mathrm{SYS}}$ | SYS example path expanded here | Same legend |
| $I_{\mathrm{NUMA}}$ | Interconnect between NUMA nodes | Same legend |

### The numbers on the stage

The left panel sets $\#=18$, producing the label `NV18`. This describes one reported output, not a link count for every GPU.

The right panel has no bandwidth or time measurement. A route label names the interconnects crossed; it does not determine an application speedup. NVSwitch, InfiniBand and specific link rates are outside this chapter.

### Next

The next step splits the tensor into chunks and follows those chunks through one all-reduce algorithm.

Sources: `Awesome-ML-SYS-Tutorial/torch/nccl/readme.md:99-145`; [zero-to-sglang Part I Chapter 3: Introduction to GPU](https://zero-to-sglang.datawhale.cc/eng/part1/Chapter3_Introduction_to_GPU.html), `course-material/ch/part1/第3章_GPU入门.md:97-108,300-312`; `Inference Engineering §3.3.1`.

## Step 6 · Ring finishes all-reduce in two three-round phases

**One sentence.** This teaching Ring uses three Reduce-Scatter rounds to leave one reduced chunk per GPU, then three All-Gather rounds to share all four.

### On the stage

- GPUs 0 → 1 → 2 → 3 → 0 form a ring. Each GPU sends one chunk to its neighbor in every round.
- Each input tensor has $S$ payload bytes, split into chunks A, B, C and D of $S/4$ bytes each. The transfer rows name the chunk, sender, receiver, updated value and new holder.
- The 4×4 grid shows every current holder. During Reduce-Scatter, a receiver adds its old value and the incoming partial value. Blue marks this round's arrivals; orange marks fully reduced chunks.
- After Reduce-Scatter, GPUs 0, 1, 2 and 3 hold reduced chunks B, C, D and A respectively. The other cells retain partial sums, so the final holders do not appear without the intervening additions.
- All-Gather forwards only those reduced chunks. It does not add them again. Empty cells gain 10 as the chunks circulate, until every GPU holds A, B, C and D.

### Formula and symbols

$$R=2(N-1),\qquad B_{\mathrm{rank}}=R\times\frac{S}{N}=\frac{2(N-1)S}{N}$$

| Symbol | Meaning | Source |
|---|---|---|
| $N$ | GPUs in the ring | Step 3: 4 |
| $S$ | Payload bytes in one input tensor | Defined in this step |
| $R$ | Total transfer rounds across both phases | $N-1$ rounds per Ring phase |
| $B_{\mathrm{rank}}$ | Total payload sent by one GPU | One $S/N$ chunk sent per round |

### The numbers on the stage

$$R=2\times(4-1)=6,\qquad B_{\mathrm{rank}}=6\times\frac{S}{4}=1.5S$$

The rows below use `receiver old + incoming = new`. Each round has four concurrent sends.

| Round | Chunk routes and receiver updates |
|---|---|
| Reduce-Scatter 1 | A 0→1: $2+1=3$; B 1→2: $3+2=5$; C 2→3: $4+3=7$; D 3→0: $1+4=5$ |
| Reduce-Scatter 2 | D 0→1: $2+5=7$; A 1→2: $3+3=6$; B 2→3: $4+5=9$; C 3→0: $1+7=8$ |
| Reduce-Scatter 3 | C 0→1: $2+8=10$; D 1→2: $3+7=10$; A 2→3: $4+6=10$; B 3→0: $1+9=10$ |
| All-Gather 1 | B 0→1; C 1→2; D 2→3; A 3→0, each carrying 10 |
| All-Gather 2 | A 0→1; B 1→2; C 2→3; D 3→0, each carrying 10 |
| All-Gather 3 | D 0→1; A 1→2; B 2→3; C 3→0, each carrying 10 |

Round 2's edge 1→2 carries A. GPU 1 sends the partial value 3 from round 1; GPU 2 adds its own 3 and holds 6. Step 7 slows this same transfer.

By symmetry, each GPU also receives $1.5S$; all four GPUs send $4\times1.5S=6S$ in total. These counts cover tensor payload only, excluding headers, retransmissions and implementation details. They are not elapsed times.

Step 2's four positions become the four chunks, so each position computes $1+2+3+4=10$. This chapter covers Ring only, not Tree, SHARP or NCCL's actual algorithm selection.

### Next

If the rounds and payload stay fixed, how can a path change the wait? The next step holds the Ring fixed and changes only a link.

Sources: `Awesome-ML-SYS-Tutorial/torch/nccl/readme.md:55-64`; `Awesome-ML-SYS-Tutorial/torch/torch-distributed/readme.md:926-950`; `Awesome-ML-SYS-Tutorial/torch/torch-distributed/complete-allreduce.svg:5-45`.

## Step 7 · A slower path delays dependent rounds

**One sentence.** Hold the Ring, tensor and six rounds fixed; adding $d$ to round 2 shifts every later round on this dependent chain by $d$.

### On the stage

- Topology is the map of links between GPUs. Both Ring cards keep the same four GPUs and the same layout. Only edge 1→2 turns orange in the second card.
- That edge is the round-2 transfer in the six-round teaching Ring. Step 6's same schedule carries chunk A from GPU 1 to GPU 2: the incoming partial 3 plus the receiver's old 3 gives 6. The baseline takes $t$ per dependent transfer and $6t$ for the chain; no other edge changes.
- Round 2 grows from $t$ to $t+d$ in the lower timeline. Orange shows the added $d$, and rounds 3–6 shift right.
- This is a simplified dependent chain. It does not serialize every parallel NCCL transfer or claim a fixed slowdown for either topology label.

### Formula and symbols

$$C_0=6t,\qquad C_1=5t+(t+d)=6t+d,\qquad \Delta C=C_1-C_0=d$$

| Symbol | Meaning | Source |
|---|---|---|
| $t$ | Time for one dependent round on the baseline path | Variable defined here |
| $d$ | Added time in round 2 after changing a link | Variable defined here, $d>0$ |
| $C_0$ | Baseline dependent-chain time | Six rounds of $t$ |
| $C_1$ | Chain time after round 2 slows | Five rounds of $t$ plus one of $t+d$ |
| $\Delta C$ | Added wait on this chain | Calculated here |

### The numbers on the stage

Step 6 supplies six rounds, so the baseline chain is $t+t+t+t+t+t=6t$. Only the second term changes below, giving $C_1=5t+(t+d)=6t+d$ and an added wait of $d$.

No milliseconds are assigned: Step 5's `NV18` and `SYS` labels do not provide $t$ or $d$. Real NCCL can overlap transfers or select another algorithm, so this equation explains dependency waiting without predicting full all-reduce wall time.

### Next

This chapter's answer is that Ring gives every GPU the same result, while a delayed link shifts dependent rounds. Chapter 5 Step 1 answers the stage's request question with a constructed line: `request → HTTP → ready worker`. Its public log proves only the order: worker ready before HTTP starts. It does not claim Dynamo uses this teaching Ring.

Sources: `Awesome-ML-SYS-Tutorial/torch/nccl/readme.md:114-145`; `Awesome-ML-SYS-Tutorial/torch/torch-distributed/readme.md:935-950`; [zero-to-sglang Part III Chapter 4: Scaling Out](https://zero-to-sglang.datawhale.cc/eng/part3/Chapter4_Scaling-Out.html), `course-material/ch/part3/第4章_横向扩展.md:21-34`; `Inference Engineering §3.3.1, §5.4`.
