## Step 1 · Measure the wait before serving starts

**One sentence.** The public log waits 21.600474 seconds for SGLang readiness, then starts HTTP another 0.847491 seconds later.

### On the stage

- The timestamps mark the first wait for `sglang0`, the `sglang0 is ready` message, and HTTP startup on `:8080`.
- Blue marks worker startup and orange marks the HTTP service. Here, `ready` means that the worker has finished startup and can compute for requests. The final `request → HTTP → ready worker` line is a constructed service-role label that answers Chapter 4's closing question; the public log supplies only startup order and timestamps.
- Adjacent timestamps give both time differences. The final value runs from the first log line to HTTP startup.

### Formula and symbols

$$W_{\mathrm{ready}}=t_{\mathrm{ready}}-t_{\mathrm{wait}},\qquad W_{\mathrm{http}}=t_{\mathrm{http}}-t_{\mathrm{ready}}$$

| Symbol | Meaning | Source |
|---|---|---|
| $t_{\mathrm{wait}}$ | Time of the first waiting log | Public log, 20:32:52.029318 |
| $t_{\mathrm{ready}}$ | Time of the worker-ready log | Public log, 20:33:13.629792 |
| $t_{\mathrm{http}}$ | Time of the HTTP-start log | Public log, 20:33:14.477283 |
| $W_{\mathrm{ready}}$ | Wait for worker readiness | Subtracted in this step |
| $W_{\mathrm{http}}$ | Wait from readiness to HTTP startup | Subtracted in this step |
| $W_{\mathrm{total}}$ | Total wait from the first log to HTTP startup | Added in this step |

### The numbers on the stage

$$W_{\mathrm{ready}}=21.600474\ \mathrm{s},\qquad W_{\mathrm{http}}=0.847491\ \mathrm{s}$$

$$W_{\mathrm{total}}=21.600474+0.847491=22.447965\ \mathrm{s}$$

`src/ml-sys/numbers.ts` stores microseconds relative to the first log line. The component divides by $1{,}000{,}000$ to obtain seconds. The caption rounds to two decimal places, while the stage and this section retain six.

The article records one single-node startup. It does not establish a normal startup time or a multi-node speedup. This step uses the log only to separate worker readiness from HTTP listening.

### Scope · not drawn

Chapter 4 Step 1 already showed why adding GPUs can increase total time. This chapter borrows only that communication motivation, then returns to the Dynamo startup and request experiment rather than repeating the course's general parallelism survey.

### Next

The startup log shows an HTTP entrance, not a successful model run. The next step checks that entrance and requests one answer.

Sources: `Awesome-ML-SYS-Tutorial/sglang/nvidia-dynamo/dynamo.md:69-88`; `lib/llm/src/engines/sglang/worker.rs:341-343` and `launch/dynamo-run/src/lib.rs:407-410` at `ai-dynamo/dynamo@670661f6`.

## Step 2 · Check the entrance, then ask one question

**One sentence.** Record the versions, choose the entrance check for your server and require one whole answer before adding machines.

### On the stage

- The version card is an example, not an installation instruction. It names Dynamo `670661f6` and the old guide's SGLang `0.4.2`; a new experiment records the versions actually installed.
- Blue marks only the current card. A `?` marks a card the animation has not reached; revealed cards keep their contents.
- The two entrance rows are alternatives. Direct SGLang uses `/health`, where HTTP 200 means the server replied OK. The server address replies before the model runs. This fixed Dynamo has no `/health` route. It uses `/v1/models`, where a returned model name means the model is registered. Choose the row for your server. Neither row runs the model.
- The answer card asks for one whole answer with `stream:false` and a cap of eight tokens. A returned answer means the model ran once. Quality, speed and other machines remain unchecked.

### Formula and symbols

$$B=E_{\mathrm{answered}}\land A_{\mathrm{nonempty}},\qquad N_{\mathrm{req}}=1,\qquad N_{\mathrm{new}}\le8$$

| Symbol | Meaning | Source |
|---|---|---|
| $B$ | Evidence that the basic service path works | This step's entrance and answer checks |
| $E_{\mathrm{answered}}$ | The chosen entrance responds: HTTP 200 from direct SGLang `/health`, or a model name from Dynamo `/v1/models` | Routes shown in this step |
| $A_{\mathrm{nonempty}}$ | One non-empty answer from the non-streaming chat request | This step's answer card |
| $N_{\mathrm{req}}$ | Requests used for the answer check | This step: 1 |
| $N_{\mathrm{new}}$ | New tokens allowed in that answer | Teaching cap in `numbers.ts`: at most 8 |

### The numbers on the stage

For direct SGLang, the entrance value is 200. For this fixed Dynamo service, it is the registered model name. Both cases still require $A_{\mathrm{nonempty}}$: the entrance response alone does not prove a model run.

The answer check uses $N_{\mathrm{req}}=1$ and $N_{\mathrm{new}}\le8$. The cap is a teaching choice, not a Dynamo default. This step deliberately uses non-streaming JSON; Step 7 switches to `stream:true` and keeps that mode through the client-timing example.

### Run it · not drawn

For the fixed Dynamo service, replace `<model>` with the startup model name and run the checks after the startup log appears. The POST path, loopback address and response field below are operational details; they are not drawn on the slide.

```bash
curl --fail-with-body http://127.0.0.1:8080/v1/models

curl --fail-with-body http://127.0.0.1:8080/v1/chat/completions \
  -H 'Content-Type: application/json' \
  -d '{
    "model": "<model>",
    "messages": [{"role": "user", "content": "What is the capital of South Africa?"}],
    "max_completion_tokens": 8,
    "stream": false
  }'
```

Check `choices[0].message.content` in the returned JSON. A direct SGLang `/health` response of 200 can bypass generation when <code>SGLANG_<wbr>ENABLE_HEALTH_<wbr>ENDPOINT_GENERATION</code> is off, so it cannot replace this answer check. Dynamo's `/v1/models` likewise lists registration rather than running the model.

### Version bridge · not drawn

At current SGLang commit <code>50ed4c011ffb37e1c162<wbr>48b99deab7d4dbdde79b</code>, <code>python3 -m <wbr>sglang.launch_server</code> remains supported and `sglang serve` is the recommended entrypoint. The old Dynamo guide instead uses `dynamo-run` and pins `sglang[all]==0.4.2`. Do not move flags or routes between those commands without checking their versions. The stage's version card identifies the chapter's Dynamo evidence, while the direct-SGLang `/health` and alias evidence uses the current SGLang commit.

### Next

A missing entrance or answer can have several causes. The next step matches four common error categories to the layer to inspect before changing the service setup.

Sources: <code>Awesome-ML-SYS-Tutorial/<wbr>sglang/<wbr>nvidia-dynamo/<wbr>dynamo.md:24-29,69-95</code>; <code>lib/llm/src/http/service/<wbr>service_v2.rs:96-114</code> and <code>lib/llm/src/http/service/<wbr>openai.rs:514-533</code> at `ai-dynamo/dynamo@670661f6`; <code>python/sglang/<wbr>launch_server.py:55-60</code> and <code>python/sglang/srt/<wbr>entrypoints/<wbr>http_server.py:600-621</code> at `sgl-project/sglang@50ed4c0`; [zero-to-sglang Part 0.2: Deploy Your First SGLang Server](https://zero-to-sglang.datawhale.cc/eng/part0/Part0-Deploy-Your-First-SGLang-Server.html) §§Requirements, Installing, Sending requests and [Part IV Chapter 1: Deploying SGLang with the Cookbook](https://zero-to-sglang.datawhale.cc/eng/part4/Chapter1_Deploying-SGLang-with-the-Cookbook.html) §4.1.

## Step 3 · Match the error to its layer

**One sentence.** Match a startup error to GPU memory, the CUDA driver, model download or the HTTP port before changing the service setup.

### On the stage

- The four cards are alternative failure categories, not four failures observed in this chapter.
- `GPU MEMORY FULL` first distinguishes weight loading from answering. The next check is GPU memory.
- `CUDA / DRIVER ERROR` defines the driver as the GPU's driver software. The next check compares that driver with the installed packages.
- `MODEL DOWNLOAD STOPS` points to the network, model permission and disk space.
- `PORT ALREADY BUSY` defines a port as HTTP's numbered door. The remedy changes `--port` and the request address together.
- Blue marks the current clue; a `?` marks an unreached card. The categories are a checklist, not proof that one error string has only one possible cause.

### Formula and symbols

$$e\mapsto L(e)\mapsto C(e),\qquad |\mathcal L|=4$$

| Symbol | Meaning | Source |
|---|---|---|
| $e$ | An error seen during startup or the first request | The reader's own log, not a reproduced failure here |
| $L(e)$ | The layer associated with that error | One of the four cards in this step |
| $C(e)$ | The first check or coordinated change for that layer | The same card |
| $\mathcal L$ | The checklist's four layers: GPU memory, CUDA driver, model download and HTTP port | This step |

### The numbers on the stage

The checklist has four categories. It supplies no failure counts and no timings because this chapter did not inject failures or run a benchmark.

### Checks behind the cards · not drawn

For GPU memory, distinguish weight loading from serving before choosing a smaller model, supported quantization or a different cache budget. For CUDA/driver errors, compare the driver, installed packages, GPU support and worker logs. For downloads, check connectivity, model access and disk space; mirror environment variables must be set in the terminal that launches the server. For a busy port, change `--port` and the request address together.

### Next

With basic failures assigned to concrete layers, the next step adds a second machine and gives each machine a different request-input role.

Sources: zero-to-sglang Part 0.2 §FAQ and Part IV Chapter 1 §4.2. The old guide's silent-initialization warning remains specific to Step 6; these four cards do not claim that every Dynamo failure has one cause.

## Step 4 · Two nodes use different request inputs

**One sentence.** The public config shares one model and `dist-init-addr` across two nodes, with `in=http` on node 0 and `in=none` on node 1.

### On the stage

- A `node` is one machine in this experiment. `node-rank 0` and `node-rank 1` identify the two machines in the configuration.
- `--num-nodes 2` declares the node count. Both sides also use one model directory and one `dist-init-addr`, the shared meeting address for distributed initialization.
- Both commands select the SGLang backend with `out=sglang`. Node 0 opens HTTP input with `in=http`. Node 1 uses `in=none`, so it has no second HTTP input while its worker process keeps running.
- `<model>` and `<node0-ip>` are placeholders, not the article's local path and IP address.

### Formula and symbols

$$N_{\mathrm{node}}=2,\qquad r_{\mathrm{node}}\in\{0,1\}$$

| Symbol | Meaning | Source |
|---|---|---|
| $N_{\mathrm{node}}$ | Nodes in this experiment | Public `--num-nodes 2` setting |
| $r_{\mathrm{node}}$ | Identifier of the current node | Public `--node-rank 0` or `1` setting |

### The numbers on the stage

Node 0 uses `in=http` and `node-rank 0`; node 1 uses `in=none` and `node-rank 1`. Both commands set `num-nodes` to 2 and must refer to the same model and meeting address for this experiment.

At the fixed commit, Dynamo assembles `num_nodes`, `node_rank` and `leader_addr` into `MultiNodeConfig`, then passes them to SGLang as `nnodes`, `node_rank` and `dist_init_addr`. `Input::Http` runs the HTTP service, while `Input::None` only waits. The code also forces nonzero ranks to `Input::None`, so the second node is not a separate HTTP service for clients.

### Next

The two machines have distinct input roles. The next step opens `--tensor-parallel-size 8` to show where its eight workers run.

Sources: `Awesome-ML-SYS-Tutorial/sglang/nvidia-dynamo/dynamo.md:97-106`; `launch/dynamo-run/src/lib.rs:235-250,407-443`, `lib/llm/src/engines/sglang/subprocess.rs:59-65` and `lib/llm/src/engines/sglang/sglang_inc.py:43-48` at `ai-dynamo/dynamo@670661f6`.

## Step 5 · Eight TP workers span two nodes

**One sentence.** `--tensor-parallel-size 8` assigns eight workers to one model's computation, with four workers launched on each node in this config.

### On the stage

- `Tensor parallel`, abbreviated TP, splits one model's computation across workers. Each blue box is one TP worker.
- Node 0 holds TP ranks 0–3 and node 1 holds TP ranks 4–7. These global worker identifiers differ from Step 4's `node-rank` values.
- Both nodes use `--tensor-parallel-size 8`. The flag counts the whole TP group, not eight workers per node.
- The bottom derives four workers per node with $8÷2=4$. This chapter does not repeat TP matrix partitioning; Chapter 4 showed why these workers exchange tensors.

### Formula and symbols

$$W_{\mathrm{node}}=\frac{N_{\mathrm{TP}}}{N_{\mathrm{node}}}$$

$$R_r=\{rW_{\mathrm{node}},\ldots,(r+1)W_{\mathrm{node}}-1\}$$

| Symbol | Meaning | Source |
|---|---|---|
| $N_{\mathrm{TP}}$ | Workers in the whole TP group | `--tensor-parallel-size 8` |
| $N_{\mathrm{node}}$ | Number of nodes | Step 4: 2 |
| $W_{\mathrm{node}}$ | Workers launched on each node | Calculated in this step |
| $r$ | Current node identifier | Step 4: 0 or 1 |
| $R_r$ | Global TP ranks on node $r$ | Expanded from the source formula here |

### The numbers on the stage

$$W_{\mathrm{node}}=8÷2=4$$

$$R_0=\{0,1,2,3\},\qquad R_1=\{4,5,6,7\}$$

At the fixed commit, `worker.rs` computes `tp_size_per_node = tp_size / num_nodes`, uses it to derive `tp_rank_start` and `tp_rank_end`, and starts one SGLang subprocess for every TP rank in that range. `sglang_inc.py` also requires TP ranks to be globally unique across nodes.

### Run it · not drawn

The two complete public commands can be written with placeholders as follows. Model, TP size, node count and meeting address match; only the input mode and `node-rank` differ.

```bash
# node 0
dynamo-run in=http out=sglang --model-path <model> \
  --tensor-parallel-size 8 --num-nodes 2 --node-rank 0 \
  --dist-init-addr <node0-ip>:9876

# node 1
dynamo-run in=none out=sglang --model-path <model> \
  --tensor-parallel-size 8 --num-nodes 2 --node-rank 1 \
  --dist-init-addr <node0-ip>:9876
```

### Next

Where does the HTTP input appear while all eight workers start? The next step combines local readiness checks with log-based debugging.

Sources: `Awesome-ML-SYS-Tutorial/sglang/nvidia-dynamo/dynamo.md:97-106`; <code>lib/llm/<wbr>src/<wbr>engines/<wbr>sglang/<wbr>worker.rs:283-343</code> and <code>lib/llm/<wbr>src/<wbr>engines/<wbr>sglang/<wbr>sglang_inc.py:79-89</code> at `ai-dynamo/dynamo@670661f6`; [zero-to-sglang Part III Chapter 4: Scaling Out](https://zero-to-sglang.datawhale.cc/eng/part3/Chapter4_Scaling-Out.html), `course-material/ch/part3/第4章_横向扩展.md:19-34`.

## Step 6 · Preflight checks and local readiness

**One sentence.** Check the model, versions and meeting address first; each node then waits for four local workers, with worker processes and logs guiding failures.

### On the stage

- The top row is the `preflight`, checks before startup: use one model, keep software versions compatible and reach the shared `dist-init-addr`. This is an experiment checklist, not a check that Dynamo performs automatically.
- Each node retains Step 5's four TP workers. Labels `r0 ✓` through `r7 ✓` mark workers that have signaled readiness.
- Node 0 enters HTTP input after local readiness. Node 1 stays at `in=none` while its workers join the same TP group.
- Only the final phase labels the service ready: all eight workers have signaled readiness and node 0's HTTP input is running. No request has been sent at that point, so worker readiness, service readiness and a successful response remain three different states.
- The bottom records the old guide's limitation: if an SGLang worker fails during initialization, `dynamo-run` may exit silently. Without readiness, inspect worker processes and logs instead of watching only the HTTP port.

### Formula and symbols

$$N_{\mathrm{ready},0}=|R_0|,\qquad N_{\mathrm{ready},1}=|R_1|,\qquad S=(N_{\mathrm{ready},0}=4)\land(N_{\mathrm{ready},1}=4)\land H$$

| Symbol | Meaning | Source |
|---|---|---|
| $R_0,R_1$ | TP rank sets on the two nodes | Step 5 |
| $N_{\mathrm{ready},0}$ | Ready local workers on node 0 | Readiness check in this step |
| $N_{\mathrm{ready},1}$ | Ready local workers on node 1 | Readiness check in this step |
| $|R_r|$ | Number of ranks in set $R_r$ | Step 5: four in each set |
| $H$ | Node 0's HTTP input is running | Final service-ready line |
| $S$ | Service ready, before any request | All eight workers ready and $H$ true |

### The numbers on the stage

$$N_{\mathrm{TP}}=4+4=8,\qquad N_{\mathrm{ready},0}=N_{\mathrm{ready},1}=4\ \land\ H=\mathrm{true}\Rightarrow S=\mathrm{true}$$

The request count is still zero when $S$ first becomes true. A later response is a separate check, not part of this readiness state.

At the fixed commit, the source says that these SGLang workers must all start together. Each node's `SgLangWorker::start` waits for every ready notification in its local `process_group`; node 0 runs `Input::Http` only after `make_engine` returns. Its HTTP log therefore proves that its local startup path reached HTTP, but it does not prove that the other node can answer a request correctly.

Zero-to-sglang's deployment chapters check the model, hardware and version before inspecting processes, logs and a minimal request. This chapter applies that order to the multi-node experiment without treating a single-node recipe as multi-node validation.

### Next

After checking processes and readiness logs, send a minimal HTTP request to test the whole path.

Sources: `Awesome-ML-SYS-Tutorial/sglang/nvidia-dynamo/dynamo.md:130-132`; `lib/llm/src/engines/sglang/worker.rs:305-343` and `launch/dynamo-run/src/lib.rs:253-270,407-443` at `ai-dynamo/dynamo@670661f6`; `zero-to-sglang/course-material/ch/part4/第1章_用Cookbook部署SGLang.md:17-24,48-98`.

## Step 7 · Send one streaming request

**One sentence.** Set `stream:true` on the short request so node 0 returns new answer pieces as SSE deltas.

### On the stage

- The client sends a model name, one user question, `max_completion_tokens 8` and `stream: true`. The cap still limits generation to at most eight new tokens.
- `stream:true` keeps one HTTP response open. Server-Sent Events (SSE) carry `data:` events on that response, and `choices[0].delta.content` holds the new answer piece in each event.
- The request goes only to node 0 at `HTTP :8080`, Step 4's `in=http out=sglang` entrance. Orange marks the SSE stream returning to the client.
- `data: [DONE]` is the chat interface's end marker. The final card names the last answer piece `t0`; Step 8 reuses that name. One stream proves neither answer quality nor speed or concurrency.

### Formula and symbols

$$N_{\mathrm{req}}=1,\qquad N_{\mathrm{new}}\le C_{\mathrm{smoke}}$$

| Symbol | Meaning | Source |
|---|---|---|
| $N_{\mathrm{req}}$ | Requests sent for this check | This step: 1 |
| $N_{\mathrm{new}}$ | New tokens actually generated by the service | Counted after the request completes |
| $C_{\mathrm{smoke}}$ | Generation cap for this short request | `numbers.ts`: 8 |

### The numbers on the stage

$$N_{\mathrm{req}}=1,\qquad N_{\mathrm{new}}\le8$$

### Run it · not drawn

The following request adapts the public example. Replace `<node0-ip>` and `<model>` with the experiment's values; the model name must match the name registered at startup.

```bash
curl --fail-with-body --no-buffer http://<node0-ip>:8080/v1/chat/completions \
  -H 'Content-Type: application/json' \
  -d '{
    "model": "<model>",
    "messages": [{"role": "user", "content": "What is the capital of South Africa?"}],
    "max_completion_tokens": 8,
    "stream": true
  }'
```

The public guide shows a non-streaming JSON response. This step deliberately switches to a constructed streaming example so the request, internal output path and client timers all use the same return mode. The fixed Dynamo HTTP pipeline carries `NvCreateChatCompletionStreamResponse` values. Zero-to-sglang defines `delta.content` and `[DONE]`, and warns that one SSE event need not contain exactly one token.

### Next

The stream is returning answer pieces. The next step follows those pieces through rank 0 and all eight TP workers.

Sources: `Awesome-ML-SYS-Tutorial/sglang/nvidia-dynamo/dynamo.md:85-95`; `launch/dynamo-run/src/input/http.rs:15-22,85-108` at `ai-dynamo/dynamo@670661f6`; `zero-to-sglang/course-material/ch/part2/第5章_HTTP服务与并发.md:144-174`; `zero-to-sglang/course-material/ch/part2/第5章_HTTP服务与并发_代码.md:235-299`.

## Step 8 · One rid follows the whole request

**One sentence.** Step 7 already names its last answer piece `t0`; this step adds only the request alias `rid=r0` and tracks that request from HTTP `accepted` to client `done`.

### On the stage

- `rid` means request identifier. The top line separates request `r0` from worker `r0`, which means TP rank 0. The pinned HTTP handler generates a UUID and the SGLang adapter uses it as the internal `rid`; `r0` is only this tutorial's short alias for that generated value.
- The blue input path carries `rid=r0` through node 0's HTTP preprocessing, local ZMQ and rank 0's scheduler to all eight TP workers. ZMQ is a message socket between local processes; Ch. 9 Steps 6–9 in the first book showed these channels.
- The TP group retains Step 5's ranks: r0–r3 on node 0 and r4–r7 on node 1. The leader assigns work rather than acting as a ninth worker. Nonzero nodes receive work through the leader's PyTorch distributed path, and the workers exchange tensors as Chapter 4 Steps 4 and 6 showed.
- The orange return path follows the same request back through rank 0 and node 0's HTTP response path. Step 7 already named the last answer piece `t0`; inside this service path, `t0` corresponds to the last numeric output token ID in the constructed stream. The TP workers produce it, rank 0 returns it, HTTP turns it into delta text, and the client reaches `done` after `[DONE]`.
- The persistent tracker names the current `owner` and `state` of `rid=r0`. These seven owner/state labels are constructed teaching states, not extra Dynamo protocol events. SSE carries text and `[DONE]`; it does not carry the internal `rid` or numeric token ID shown as aliases.

### Formula and symbols

$$Q_p=(\mathrm{rid}=r0,\ \mathrm{owner}=o_p,\ \mathrm{state}=s_p),\qquad \mathrm{token}_{\mathrm{last}}(Q_6)=t0$$

$$r_{\mathrm{leader}}=0,\qquad R_{\mathrm{compute}}=R_0\cup R_1=\{0,1,\ldots,7\}$$

| Symbol | Meaning | Source |
|---|---|---|
| $Q_p$ | Constructed request record at phase $p$ | This step, phases 0–6 |
| $o_p$ | Component currently holding the request | Tracker on the stage |
| $s_p$ | Constructed state at that handoff | `accepted`, `running`, `token`, `delta` or `done` |
| $r0$ | Tutorial alias for the generated internal request UUID | This constructed example |
| $t0$ | Step 7's last answer piece, corresponding to the last numeric output token ID here | Step 7 and this constructed service path |
| $r_{\mathrm{leader}}$ | TP rank whose scheduler leads this request | Fixed-version configuration: 0 |
| $R_{\mathrm{compute}}$ | Ranks participating in this TP computation | Step 5 |
| $R_0,R_1$ | Rank sets on the two nodes | Step 5: four each |

### The numbers on the stage

| Phase | Owner | State | Visible transition for `rid=r0` |
|---|---|---|---|
| 0 | HTTP | `accepted` | Node 0 accepts the request and preprocesses text into token IDs |
| 1 | rank 0 | `running` | Local ZMQ delivers work to the leader scheduler |
| 2 | TP workers | `running` | All eight ranks compute for the same request |
| 3 | TP workers | `token` | The workers produce the last token, aliased `t0` |
| 4 | rank 0 | `token` | The leader returns `t0` through local ZMQ |
| 5 | HTTP | `delta` | Node 0 turns `t0` into an SSE text delta |
| 6 | client | `done` | The last delta and `[DONE]` finish this request |

The real path creates a context ID, enqueues one response channel, inserts an active-request record and matches returned `rids`. The figure maps those operations to the constructed states above. The pinned output loop slices new numeric IDs from cumulative `decode_ids`; one output can contain multiple IDs, so `t0` does not assert a one-token-per-message protocol rule.

### Source boundary · not drawn

The pinned HTTP chunk has its own externally formatted ID and `choices[].delta.content`; the internal `rid` and numeric token IDs do not become SSE fields with those names. SGLang's finish handling removes the active request, and the HTTP monitor appends `[DONE]` after the upstream stream ends. The figure does not claim that a TP worker emits `[DONE]`, nor that SGLang's original finish reason passes through unchanged. Serialization, socket buffering, cancellation and error paths remain omitted.

### Next

Step 9 keeps `rid=r0` on the same four-token stream and marks `t0` on the last delta at 325 ms. It measures all four arrivals at the client.

Sources: `launch/dynamo-run/src/input/http.rs:15-22,85-108`, `launch/dynamo-run/src/lib.rs:235-250`, `lib/llm/src/engines/sglang/engine.rs:71-85`, `lib/llm/src/engines/sglang/worker.rs:88-99,226-245,305-324,425-443,588-758`, `lib/llm/src/http/service/openai.rs:214-275,400-479`, `lib/llm/src/backend.rs:121-216` and `lib/llm/src/protocols/openai/chat_completions/delta.rs:92-166` at `ai-dynamo/dynamo@670661f6`; Ch. 9 Steps 6–9 in the first book; Chapter 4 Steps 4 and 6 in this book.

## Step 9 · Measure the same stream at the client

**One sentence.** The client measures TTFT from request submission to delta 1, then adds three later delta gaps to get E2E.

### On the stage

- The client sends Step 8's `rid=r0` request at 0 ms, receives delta 1 at 250 ms and receives the last content delta, carrying the token aliased `t0`, at 325 ms. Orange marks SSE delta arrivals; blue marks measured time spans. The token alias `t0` differs from the timestamp $t_0$ below.
- The first span is TTFT: 250 ms. Three ITL gaps follow delta 1: 25, 20 and 30 ms, totaling 75 ms.
- The desktop arrows and phone card sequence are not to scale. Read the printed milliseconds rather than comparing their spacing.
- This constructed stream carries one token in each content delta, so four deltas carry four tokens and fit the cap of eight. Real SSE events can carry different amounts of text because decoding and network buffering also affect event boundaries.
- Both timers sit at the client. They cannot split 250 ms into network, queue, prefill and TP communication time.

### Formula and symbols

$$\mathrm{E2E}=t_4-t_0=\mathrm{TTFT}+\sum_{i=2}^{4}\mathrm{ITL}_i$$

| Symbol | Meaning | Source |
|---|---|---|
| $t_0$ | Time when the client sends the request | Chapter 1 constructed example: 0 ms |
| $t_4$ | Time when the client receives content delta 4 | Chapter 1 constructed example: 325 ms |
| $\mathrm{TTFT}$ | Wait from request submission to content delta 1 | Chapter 1 Step 1: 250 ms |
| $\mathrm{ITL}_i$ | Gap between adjacent content delta arrivals | Chapter 1 Step 2: 25, 20 and 30 ms |
| $\mathrm{E2E}$ | Whole wait from request submission to the last content delta | Chapter 1 Step 4 |

### The numbers on the stage

$$\mathrm{TTFT}=250-0=250\ \mathrm{ms}$$

$$\sum_{i=2}^{4}\mathrm{ITL}_i=25+20+30=75\ \mathrm{ms}$$

$$\mathrm{E2E}=325-0=250+75=325\ \mathrm{ms}$$

The one-token-per-delta assumption applies only to this constructed example. The final `[DONE]` marker ends the SSE stream after the last content delta; this E2E boundary excludes later cleanup, as in Chapter 1. Locating a wait inside the service requires timestamps or tracing at the relevant boundaries.

### Next

The service can now start, stream an answer and report client-side waits. What did this one stream actually prove? Step 10 separates the recorded evidence from the unchecked claims.

Sources: Chapter 1 Steps 1, 2 and 4 in this book; `DEMO_*` and `DYNAMO_SMOKE_MAX_TOKENS` in `src/ml-sys/numbers.ts`; `zero-to-sglang/course-material/ch/part2/第5章_HTTP服务与并发.md:144-174`; `zero-to-sglang/course-material/ch/part2/第5章_HTTP服务与并发_代码.md:235-299`; the generation, training and weight-update sequence in `Awesome-ML-SYS-Tutorial/rlhf/slime/code-walk-through/readme.md:71-81`.

## Step 10 · Record what the service actually proved

**One sentence.** A verification record separates the setup and evidence from the checks left blank, so one returned stream is not counted as a quality or speed result.

### On the stage

- Blue setup fields record the pinned Dynamo version `670661f6`, two nodes with 4 workers per node and TP 8, and the HTTP `:8080` streaming entry. The hardware field stays orange because this chapter did not record the GPU model or memory.
- Orange evidence fields appear in order: startup and error logs, warm-up practice requests, successful runs and per-run TTFT / ITL / E2E, then an expected answer for an output check. Warm-up means practice requests before timing.
- The final orange box names three unverified claims: multi-node readiness, answer quality and speed. Blue marks recorded setup; orange marks missing evidence.

### The numbers on the stage

$$N_{\mathrm{TP}}=N_{\mathrm{nodes}}\times N_{\mathrm{workers/node}}=2\times4=8$$

| Symbol | Meaning | Source |
|---|---|---|
| $N_{\mathrm{TP}}$ | TP workers in the configuration | Step 5 |
| $N_{\mathrm{nodes}}$ | Machines in the public example | Step 4: 2 |
| $N_{\mathrm{workers/node}}$ | TP workers on each machine | Step 5: 4 |

The blanks are unfilled fields for a real run, not zeroes, failed requests or measurements.

### Derived · not drawn

Step 9's `0`, `250` and `325` ms stay out of this record because they are constructed teaching times from that step, not measurements from this service.

### Why these fields

Zero-to-sglang first checks a response and the logs, then keeps warm-up consistent, counts successful requests and examines timing metrics. It also separates random-text performance from answer quality. A real record therefore needs the model, hardware and version beside the command and evidence. A single curl response can show that one request reached inference; it cannot establish multi-node readiness, output quality or performance under load.

When a change claims a speedup, Chapter 14 Step 7 extends this record with the exact request set, input/output length distributions, seed and per-run spread. Keep those fields blank until a real benchmark supplies them.

### Next

Chapter 16 Step 6 reuses this record as a service-change PR attachment. Here, the next chapter moves from one inference service to slime's loop of answers, training and new weights.

Sources: [zero-to-sglang Part 0.2: Deploy Your First SGLang Server](https://zero-to-sglang.datawhale.cc/eng/part0/Part0-Deploy-Your-First-SGLang-Server.html), especially startup and the first request; [Part IV Chapter 1: Deploying SGLang with the Cookbook](https://zero-to-sglang.datawhale.cc/eng/part4/Chapter1_Deploying-SGLang-with-the-Cookbook.html), §§4–5. The chapter's configuration and pinned Dynamo commit come from Steps 2–8.
