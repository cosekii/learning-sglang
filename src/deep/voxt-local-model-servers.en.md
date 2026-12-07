## Step 1 · The model is its own program

> **In one line:** Voxt keeps the speech model out of its own process: a runtime inside the app starts `qwen3_asr_server` (and Silero beside it) as separate programs and talks to them on `127.0.0.1`, so a cold load or a crash stays with the server.

### On the stage

- A `VOXT APP` box holds the `RUNTIME`; the runtime is the part that starts, watches and stops servers.
- Two separate server boxes sit to the right: `SPEECH SERVER` (`qwen3_asr_server`) and `SILERO VAD`, both reached over `127.0.0.1`.
- At the end two tags appear: a cold load can take `180 s`, and a crash ends the server, not the app.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 180 s | the default start timeout, because a cold first load compiles Metal kernels |
| 127.0.0.1 | the address the servers listen on; each picks its own port |
| one | speech models in use at a time; Silero runs beside the one |

### In code

`Runtime` "supervises the servers: one per model, one speech model at a time, and Silero's beside it" (`Voxt/internal/omni/runtime.go:101-102`). The runtime lives in the app's process; `spawn` starts a separate executable whose first line on stdout is a JSON event (`Voxt/internal/omni/process.go:57-176`). The default `StartTimeout` is `180 * time.Second`, because "a cold first load compiles Metal kernels" (`runtime.go:30`). `DefaultIdleTimeout` is `10 * time.Minute` and `DefaultStallTimeout` is `15 * time.Second` (`runtime.go:31-32`); both are used in Step 4. The stage's crash and its timing are constructed; the separation and the 180 s bound are real.

### Next

Starting the program is the runtime's first job: find it, run it, and wait until it says it is ready.

## Step 2 · Start on first use

> **In one line:** On first use the app finds the server binary, spawns it with `--supervised --port 0`, and waits for its first JSON line: a `ready` line hands back host, port, model and pid; `failed` or 180 s without a line kills the process.

### On the stage

- Three steps: `LOCATE` (`$VOXTNEW_OMNI_RUNTIME`, else the app bundle), `SPAWN` (`--supervised --port 0`, after making room for at most 5 s), `WAIT` (the first JSON line).
- Two outcomes: `READY` (host, port, `model_name`, `server_pid`; the stage's 0.4 s answer is constructed) and `FAILED` (a reason, or no line within 180 s); both outcomes are real branches.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 180 s | `StartTimeout`: the wait for the first ready line |
| 5 s | the cap on `BeforeLoad`, the memory budget's chance to make room |
| port 0 | the server picks a free port; the ready line reports it |

### In code

`Locate` checks `$VOXTNEW_OMNI_RUNTIME` (a directory with `bin/qwen3_asr_server`, or the binary), else `<exe>/../Resources/omni` (`runtime.go:21-26,76-98`). `spawn` runs the binary with `--supervised --host 127.0.0.1 --port 0 --model-directory <dir> --startup-timeout-s <180>`, plus any model arguments (`process.go:57-120`). `waitReady` reads the first event: `ready` needs a port and fills `endpoint{host, port, model, pid}`; `failed` kills and returns the reason; anything else, or no event within `StartTimeout`, kills too (`process.go:140-176`). `launch` calls `BeforeLoad` under a 5 s context before `startProcess` (`runtime.go:69-70`; `server.go:113-121`). `Warm` starts a server in the background when a session begins, so the first real use does not wait (`runtime.go:337-...`).

### Next

A started server is used through leases, and taking another speech model retires the old one.

## Step 3 · One speech model at a time

> **In one line:** Every use of a server is a lease; the first lease marks it busy and the last starts its idle clock. Switching to another speech model retires the old server, which stops after its last use, and the next one starts after that drain.

### On the stage

- `MODEL A` shows two uses as two leases, so it is busy.
- `switch to B` retires A: it stops accepting uses and is marked draining; when use 1 and then use 2 end, A stops.
- `MODEL B` waits for A to stop, then starts and becomes ready; a small `SILERO VAD` box runs beside the speech model.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 2 → 1 → 0 | A's leases as its two uses end |
| one | speech models in use; taking B retires any other speech model's server |
| after the drain | B starts only once A's process has stopped |

### In code

`acquire` keys a server by model id, directory and draft (`runtime.go:196-230`). When the spec is a speech model, `acquire` deletes the other speech models' servers from the map, puts their processes on the draining list and calls `retire("another speech model is in use")`; a retired server marks itself and stops when its last lease ends (`runtime.go:196-230`; `server.go:267-292`). `waitDrained` makes the next speech model's `launch` wait, at most one start timeout, for the draining processes (`server.go:358-...`). Leases come from `server.acquire`: an existing live process gets `leases++`; the last `release` calls `armIdle` (`server.go:74-112,225-262`). The Silero server is a second spec beside the speech one; the stage's A/B names, 0.4 s and process ids are constructed.

### Next

When does a server stop if nobody switches it? Two clocks answer: idle time and a silent reply.

## Step 4 · Two ways a server ends

> **In one line:** A server ends by itself when it is unused for 10 minutes, or when a serving reply is silent for 15 seconds; an explicit stop sends `shutdown`, waits 5 s, sends SIGTERM, waits 3 s, then kills.

### On the stage

- The top panel is unused time: the bar fills from the last use to 10 minutes, then the server is stopped and the next use starts another.
- The bottom panel is a silent reply: heartbeats every 250 ms reset a 15 s timer; a longer gap means the server hung, so it is killed and the next use starts another.
- The footnote is the explicit stop ladder: `shutdown` → 5 s → SIGTERM → 3 s → kill.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 10 min | `DefaultIdleTimeout`: unused time after the last lease before the server stops |
| 250 ms | the server's heartbeat between response lines |
| 15 s | `DefaultStallTimeout`: a reply silent this long means the server hung |
| 5 s, 3 s | `shutdown` grace, then SIGTERM grace, before SIGKILL |

### In code

`armIdle` sets a timer for `IdleTimeout` after the last lease; `SetIdleTimeout` can change it and a negative value keeps servers until `Close` (`runtime.go:164-194`; `server.go:232-262`). `transcribe` starts a `time.AfterFunc(stall)` and resets it on every line read; a heartbeat is a `:` line, and a reset that does not happen within the stall cancels the request and the lease kills the process (`final.go:117-120,140-180`). `process.stop` writes `{"command":"shutdown"}`, closes stdin and waits `shutdownGrace` = 5 s; then SIGTERM and waits `terminateGrace` = 3 s; then SIGKILL (`process.go:191-215`). `Unload` retires a model's servers before its files are deleted, and `Close` stops every server and waits (`runtime.go:232-269`). The constructed parts are the stage's timings and the 0.4 s ready answer; the constants and branches are real.

### Not on the stage

The stage does not draw the draft model, the memory budget's own bookkeeping, or the `Local models` page that lists `Running()` and `Processes()`; those stay in the code.

### Next

The appendix ends here. Earlier chapters cover what the servers operate: Ch. 4 the recognition routes, Ch. 10 the file route, Ch. 11 the model files and their unload, and Ch. 30 the helper process that owns the microphone.
