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

## Step 2 · Start a cold server

> **In one line:** When no warm server exists, the app finds the server binary, spawns it with `--supervised --port 0`, and waits for its first JSON line: one run's `ready` line hands back host, port, model and pid; another run gets `failed` or no line within 180 s and is killed.

### On the stage

- A `SETUP` row: `LOCATE` (`$VOXTNEW_OMNI_RUNTIME`, else the app bundle), `SPAWN` (`--supervised --port 0`, after making room for at most 5 s), `WAIT` (the first JSON line); the example uses no draft.
- Two separate runs, each labelled: `RUN A` gets a `ready` line (host, port, `model_name`, `server_pid`; the stage's 0.4 s answer is constructed) and ends up; `RUN B` gets `failed` or no line within 180 s and is killed.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 180 s | `StartTimeout`: the wait for the first ready line |
| 5 s | the cap on `BeforeLoad`, the memory budget's chance to make room |
| port 0 | the server picks a free port; the ready line reports it |

### In code

`Locate` checks `$VOXTNEW_OMNI_RUNTIME` (a directory with `bin/qwen3_asr_server`, or the binary), else `<exe>/../Resources/omni` (`runtime.go:21-26,76-98`). `spawn` runs the binary with `--supervised --host 127.0.0.1 --port 0 --model-directory <dir> --startup-timeout-s <180>`, plus any model arguments (`process.go:57-120`). `waitReady` reads the first event: `ready` needs a port and fills `endpoint{host, port, model, pid}`; `failed` kills and returns the reason; anything else, or no event within `StartTimeout`, kills too (`process.go:140-176`). `launch` calls `BeforeLoad` under a 5 s context before `startProcess` (`runtime.go:69-70`; `server.go:113-121`). The stage is a cold acquire: no warm server and no draft. `Warm` can start a server when a session begins, so a real use after a successful warm skips this sequence (`runtime.go:337-342`); a start that fails with a draft retries without it in the same use (`server.go:155-162`). Neither branch is drawn.

### Next

A started server is used through leases, and taking another speech model retires the old one.

## Step 3 · One speech model at a time

> **In one line:** Every use of a server is a lease; the first lease marks it busy and the last starts its idle clock. Switching to another speech model retires the old server, which stops after its last use; the next one starts after that drain, or when the 180 s drain deadline expires.

### On the stage

- `MODEL A` shows two uses as two leases, so it is busy.
- `switch to B` retires A: it stops accepting uses and is marked draining; use 1 ends, then use 2 ends, and A stops.
- `MODEL B` waits for A to stop, or for the 180 s deadline, then starts and becomes ready; a small `SILERO VAD` box runs beside the speech model.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 2 → 1 → 0 | A's leases as its two uses end |
| one | speech models in use; taking B retires any other speech model's server |
| after the drain, or 180 s | B starts when A stops; if A still has a lease at the deadline, `waitDrained` returns and B starts anyway |

### In code

`acquire` keys a server by model id, directory and draft (`runtime.go:196-230`). When the spec is a speech model, `acquire` deletes the other speech models' servers from the map, puts their processes on the draining list and calls `retire("another speech model is in use")`; a retired server marks itself and stops when its last lease ends (`runtime.go:196-230`; `server.go:267-292`). `waitDrained` waits at most one start timeout; at the 180 s deadline it returns even if the retired server still has a healthy lease, and `launch` then calls `startProcess` (`server.go:361-377`; `server.go:113-121`), so one speech model at a time has this exception. Leases come from `server.acquire`: an existing live process gets `leases++`; the last `release` calls `armIdle` (`server.go:74-112,225-262`). The Silero server is a second spec beside the speech one; the stage's A/B names, 0.4 s and process ids are constructed.

### Next

When does a server stop if nobody switches it? Two clocks answer: idle time and a silent reply.

## Step 4 · Two ways a server ends

> **In one line:** Two separate runs end a server: one server is unused for 10 minutes and stops; another serving server's reply is silent for 15 seconds and is killed. An explicit stop sends `shutdown`, waits 5 s, SIGTERM, 3 s, then kills.

### On the stage

- `RUN A` is unused time: the bar fills from the last use to 10 minutes, then the server is stopped.
- `RUN B` is a silent reply, on another server: three heartbeats arrive one per phase, and each resets a 15 s bar to zero. The ticks are labelled every 250 ms; the bar is the gap since the last heartbeat, shown at 6 s and then at an explicit jump to 15 s, when the server is killed.
- The footnote is the explicit stop ladder: `shutdown` → 5 s → SIGTERM → 3 s → kill.

### The numbers on the stage

| Value | Meaning |
|---|---|
| 10 min | `DefaultIdleTimeout`: unused time after the last lease before the server stops |
| 250 ms | the server's heartbeat between response lines |
| 15 s | `DefaultStallTimeout`: a reply silent this long means the server hung |
| 5 s, 3 s | `shutdown` grace, then SIGTERM grace, before SIGKILL |

### In code

`armIdle` sets a timer for `IdleTimeout` after the last lease; `SetIdleTimeout` can change it and a negative value keeps servers until `Close` (`runtime.go:164-194`; `server.go:232-262`). `transcribe` starts a `time.AfterFunc(stall)` and calls `watch.Reset(stall)` on every line read; a heartbeat is a `:` line, and a reset that does not happen within the stall cancels the request and the lease kills the process (`final.go:117-120,140-180`). `process.stop` writes `{"command":"shutdown"}`, closes stdin and waits `shutdownGrace` = 5 s; then SIGTERM and waits `terminateGrace` = 3 s; then SIGKILL (`process.go:191-215`). `Unload` retires a model's servers before its files are deleted. `Close` stops the servers still in `rt.servers` and waits; it clears `rt.draining`, so a server switched away and still draining is not in that wait (`runtime.go:232-246`). The constructed parts are the stage's timings, the 0.4 s ready answer and the A/B names; the constants and branches are real.

### Not on the stage

The stage does not draw the draft model, the memory budget's own bookkeeping, the `Local models` page that lists `Running()` and `Processes()`, or the `Close` drain omission; those stay in the code.

### Next

The appendix ends here. Earlier chapters cover what the servers operate: Ch. 4 the recognition routes, Ch. 10 the file route, Ch. 11 the model files and their unload, and Ch. 30 the helper process that owns the microphone.
