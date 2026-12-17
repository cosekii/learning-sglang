## Step 1 · One helper, short lines

> **In one line:** The app starts one small helper and talks to it in JSON lines: a request names an id, the answer repeats that id, and a job's note has no id.

- The helper is the small Swift program that owns the microphone, the keyboard, permissions and text insertion.
- The app writes one line per request; the helper writes one line back for each answer and one for each note.
- A request carries an `id`, an answer repeats it, and a notification has no `id`.

### One process, two pipes

The protocol package says it directly: messages are JSON-RPC-shaped, one per line, over the helper's stdin for app-to-helper and stdout for helper-to-app, with no `jsonrpc` member and string ids (`Voxt/internal/helper/proto/proto.go:1-35`). The helper never sends requests, only responses and notifications; some notifications belong to no request, such as `hotkey.event` when the user presses a bound key (`proto.go:14-18`).

`Supervisor.Call` sends a request and waits for its response, returning the result or an error (`Voxt/internal/helper/helper.go:167-178`). The reader routes each line: a response goes to the call with that id, a notification names its job, and a `log` notification goes to the app's log (`supervise_io.go:9-75`). A request marked `job` runs until `job.cancel` and sends notifications that name it (`methods.go:9-16`).

One line is bounded by `MaxLine = 4 << 20` bytes, which is 4 MiB (`proto.go:31-32`). A longer line is skipped, and a request over the limit is refused before it is written (`supervise_io.go:47-59`, `:183-186`).

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| protocol version | 1 | `proto.Version`, `proto.go:28` |
| line cap | 4 MiB | `MaxLine = 4 << 20`, `proto.go:31-32` |
| id on an answer | the request's id | `supervise_io.go:14-27` |
| id on a note | none | `supervise_io.go:29-46` |

The stage shows these same four values in both the desktop and the phone layout: the protocol and the 4 MiB cap on the card, the id on the request and answer lines, and the note without an id.

### Not on the stage

The stage draws one request, one answer and one capture note. It does not draw the job-cancel request, the log notification's own payload, or the Swift side of the wire; those are named, not pictured.

### Next

The first line the app sends is not a normal request. Step 2 is the hello that must be answered before anything else runs.

## Step 2 · Say hello first

> **In one line:** Two runs send `helper.hello`; one is answered in 0.4 s and its clock stops, the other gets no answer and reaches the 10 s timeout.

- Both runs send `helper.hello` with protocol 1 before any other request.
- Run A's answer arrives at 0.4 s, so its clock stops there and the helper becomes ready.
- Run B gets no answer; its clock reaches 10 s, and the app kills the helper and marks it failed.

### Two runs of the same handshake

`handshake` builds a context bounded by `HelloTimeout` and calls `helper.hello` with `Protocol: proto.Version` (`supervise.go:23-25`; `supervise_proc.go:158-161`). The default is 10 seconds (`supervise.go:23-24`). `HelloParams` carries the protocol, the app version and a log level (`methods.go:77-84`); `HelloResult` carries the helper's protocol, build version, pid, method list and device (`methods.go:86-95`).

Run A is the normal path: an answer arrives, the app refuses it only if its protocol differs from `Version` (`methods.go:86-88`), and a successful answer sets the state to `Ready` with the hello's pid (`supervise_proc.go:195-210`). The stage's 0.4 s is a constructed answer time; only the 10 s bound is real.

Run B is a separate run with no answer. Until hello is answered, every other request fails with `not_initialized` (`methods.go:77-79`). When the 10 s context expires, the code takes the deadline branch and kills the process with `FailHandshake` (`supervise_proc.go:182-184`).

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| hello timeout | 10 s | `HelloTimeout`, `supervise.go:23-24` |
| protocol sent | 1 | `proto.Version`, `proto.go:28` |
| run A answer time | 0.4 s | constructed example |
| run A pid | 512 | constructed example |
| run A methods | `capture.*`, `hotkey.*` | constructed summary of `HelloResult.Methods`, `methods.go:93` |

### Not on the stage

The stage names the answer's other fields (build version, methods, device) but draws no values for them; they do not change the timing question. The helper's device name, the app-version string and the log level are off stage.

### Next

Once hello is answered the helper runs, and then it can crash. Step 3 is the restart budget and the growing wait.

## Step 3 · A crash, then a longer wait

> **In one line:** An unexpected exit fails every waiting call, then the app waits 1 s, 2 s, then 4 s to restart, with at most 3 restarts in 10 minutes.

- A crash marks the helper failed and fails the calls that were waiting.
- The app restarts it after 1 s, then 2 s, then 4 s.
- It allows three automatic restarts in 10 minutes; a fourth crash stays failed until a manual restart.

### The exit, the budget and the wait

`exited` closes the process, fails every pending call with `ErrExited`, and marks the helper `FailCrashed` when no other reason was set (`supervise_proc.go:232-261`). An intentional exit returns earlier and is not a crash (`supervise_proc.go:245-254`).

The restart budget is `MaxRestarts = 3` inside `RestartWindow = 10 minutes` (`supervise.go:26-30`). Before each automatic restart the code drops the entries older than the window and checks how many are left (`supervise_proc.go:263-266`). The wait is `min(1 second << len(restarts), 30 seconds)` (`supervise_proc.go:267`): with no restart yet that is 1 s, then 2 s, then 4 s. A fourth crash inside the window leaves the state failed with no timer; `Restart()` clears the list and resets the budget (`supervise.go:157-181`).

While a restart is pending, `readyProc` makes new calls wait for the new process instead of failing at once; a stopped helper, or one that will not restart, errors immediately (`supervise.go:279-300`).

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| max automatic restarts | 3 | `MaxRestarts`, `supervise.go:26-27` |
| window | 10 min | `RestartWindow`, `supervise.go:29-30` |
| wait before restart 1 | 1 s | `1 << 0`, `supervise_proc.go:267` |
| wait before restart 2 | 2 s | `1 << 1` |
| wait before restart 3 | 4 s | `1 << 2` |
| wait cap | 30 s | `min(..., 30 s)` |
| scale | 50 px = 1 s | both layouts |

The counter is the same in both layouts: `restarts used` is 0 before the first crash, then 1, 2, 3 as each restart is scheduled. A fourth crash leaves it at 3.

### Not on the stage

The fourth crash is an 8 px marker in both layouts, and the 30 s cap is named on the stage while the exact shift formula stays here. Manual `Restart()`, the failed calls' individual errors, and a deliberate stop's absence of a restart are not drawn.

### Next

A crash is not the only way the process ends. Step 4 is the stop the app asks for on purpose.

## Step 4 · Stop on purpose

> **In one line:** A deliberate stop marks the helper intentional and its state stopped at once, sends `helper.shutdown` and closes the input. Two runs wait up to 3 s: one helper exits on its own and is never killed; one is still there at 3 s, so the app kills it and waits for it to exit. Neither schedules a restart.

- Before Stop the helper is running and is not marked intentional.
- Stop marks it intentional and sets the state straight to stopped before sending `helper.shutdown` with a one-second limit, then closes the input; the process may still be running while the state already reads stopped.
- Two runs wait up to three seconds: in run A the helper exits on its own at 1.2 s (constructed), before the limit, so `kill` is never called; in run B it is still there at 3 s, so the app kills it and waits for it to exit. Neither exit counts as a crash or schedules a restart.

### The stop sequence

`Stop` sets `stopped`, stops any pending restart timer, marks the process `intentional`, clears `s.proc` and sets the state to `Stopped` before it talks to the helper (`supervise.go:183-200`). The state enum has no `stopping` value (`Voxt/internal/helper/helper.go:61-66`). It then sends `helper.shutdown` under a context of one second and closes the helper's stdin (`supervise.go:203-206`). It then selects on two things: `p.exited` or a three-second timer (`supervise.go:207-212`). In run A `p.exited` arrives at 1.2 s (constructed), inside the limit, so the select takes that branch and `p.kill()` is never called. In run B the three-second timer fires first; the code calls `p.kill()` and then waits on `<-p.exited` before returning.

Because `Stop` has already set `s.proc = nil`, the later `exited` returns at `s.proc != p` (`supervise_proc.go:246-249`) before the intentional check below it. So this path records no failure and schedules no restart. The intentional branch at `supervise_proc.go:251-254` is the second guard for a process that is still current. Pending calls still fail with `ErrExited` when the process actually exits, because `exited` closes them before it checks `s.proc` (`supervise_proc.go:240-243`).

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| shutdown request limit | 1 s | `supervise.go:203` |
| wait for exit | 3 s | `supervise.go:209` |
| run A exit time | 1.2 s | constructed example, inside the 3 s limit |
| midpoint clock | 0.6 s | constructed example (`1.2 ÷ 2`) |
| run B kill time | 3 s | `time.After(3 * time.Second)`, `supervise.go:209-211` |
| state | running → stopped | `helper.go:61-66`; `supervise.go:195` |
| intentional | false → true | `supervise.go:191-193` |
| restart scheduled | none | `supervise_proc.go:246-249` |

Both runs draw the same 0–3 s bar at one scale: run A's marker stops at 1.2 s, run B's reaches the 3 s end before the kill branch.

### Not on the stage

The stage shows a waiting call failing when the process exits, but not what happens to a job the helper was already running, or the cancel path's separate `CancelGrace` (3 s). It shows the stop handshake and both wait outcomes, not the content of the shutdown reply.

### Next

There is one more way the helper ends without a crash: the app itself was replaced by an update. Step 5 is the stale-bundle check.

## Step 5 · After an update

> **In one line:** An update puts a newer helper on disk, so before the next start the stale check fails and the app starts no helper, with no restart.

- Before each start the app asks whether its own bundle is stale.
- After an update the answer is yes, so no helper is started and no hello is sent.
- The state is failed with a restart message and no automatic restart; a non-stale protocol mismatch is a separate branch that asks for a rebuild.

### Stale bundle before the start

`spawn` checks `stale()` before it calls `startProcess` (`supervise_proc.go:44-58`). `Config.Stale` reports that the app on disk is no longer the one running, because an update replaced the bundle including the helper; the supervisor then starts no helper and fails with `FailUpdated`, no restart (`helper.go:152-158`; `supervise_proc.go:44-56`).

So the normal updated-bundle path never spawns the new helper and never runs a handshake. The stage draws that path: update, stale check, no start, `FailUpdated`.

A protocol mismatch is a different branch. `protocolMismatch` is reached only after a spawned helper answers hello with another protocol (`supervise_proc.go:191-193`, `:219-228`). Without a stale bundle it kills the helper with `FailProtocol` and asks to rebuild it (`supervise_proc.go:227`). If the bundle becomes stale in the narrow window after that first check and before the answer arrives, the same branch takes the `FailUpdated` path (`supervise_proc.go:223-225`); that race is not the normal path and is not drawn.

Both mismatch outcomes set `noRestart = true`, so the automatic restart budget is not used (`supervise_proc.go:222-227`).

### The numbers on the stage

| case | app protocol | helper on disk | outcome |
| --- | --- | --- | --- |
| before the update | 1 | 1 | ready |
| after the update, next start | 1 | 2 | stale check fails: no start, `FailUpdated`, no restart |
| not stale, helper answers 2 | 1 | 2 | stop, `FailProtocol`, rebuild |

All rows use `proto.Version = 1` (`proto.go:28`); the stale check is `supervise_proc.go:44-55` and the mismatch branch is `supervise_proc.go:191-193`.

### Not on the stage

The stage does not draw how the update replaces the bundle, which process notices it first, the macOS restart prompt, or the narrow race where a helper already spawned answers after the bundle becomes stale. It draws the normal updated-bundle path and the separate non-stale mismatch branch.

### Next

The helper is not restarted until you relaunch the app. Chapter 37 answers the next question: one built and signed app is copied to many Macs, and Step 1 shows how one wrong update address can leave installed apps unable to find the next release.
