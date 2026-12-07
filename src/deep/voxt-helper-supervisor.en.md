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

### Not on the stage

The stage draws one request, one answer and one capture note. It does not draw the job-cancel request, the log notification's own payload, or the Swift side of the wire; those are named, not pictured.

### Next

The first line the app sends is not a normal request. Step 2 is the hello that must be answered before anything else runs.

## Step 2 · Say hello first

> **In one line:** Right after the process starts, the app sends `helper.hello` with protocol 1 and waits 10 s; no answer kills the helper and marks it failed.

- The app sends `helper.hello` before any other request.
- The answer carries the helper's protocol, build version, pid and method list; then the helper is ready.
- If no answer arrives within 10 s, the app kills it and marks the handshake failed.

### The handshake and its timeout

`handshake` builds a context bounded by `HelloTimeout` and calls `helper.hello` with `Protocol: proto.Version` (`supervise.go:23-25`; `supervise_proc.go:158-161`). The default is 10 seconds (`supervise.go:23-24`). `HelloParams` carries the protocol, the app version and a log level (`methods.go:77-84`); `HelloResult` carries the helper's protocol, build version, pid, method list and device (`methods.go:86-95`).

The app refuses a helper whose protocol differs from `Version` (`methods.go:86-88`). Until hello is answered, every other request fails with `not_initialized` (`methods.go:77-79`). A timeout takes the deadline branch and kills the process with `FailHandshake` (`supervise_proc.go:182-184`); an answer with another protocol goes to `protocolMismatch` instead (`supervise_proc.go:185-193`), which Step 5 returns to.

A successful answer sets the state to `Ready` and records the hello, including the helper's own pid if it reports one (`supervise_proc.go:195-210`).

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| hello timeout | 10 s | `HelloTimeout`, `supervise.go:23-24` |
| protocol sent | 1 | `proto.Version`, `proto.go:28` |
| build version | one string | `HelloResult.Version`, `methods.go:91` |
| pid | `HelloResult.PID` | `methods.go:92` |
| methods | the helper's list | `HelloResult.Methods`, `methods.go:93` |

### Not on the stage

The stage draws one good answer and one timeout as separate inputs. It does not draw the helper's device name, the app-version string, or the log-level parameter; those travel in the same line but add nothing to the timing question.

### Next

Once hello is answered the helper runs, and then it can crash. Step 3 is the restart budget and the growing wait.

## Step 3 · A crash, then a longer wait

> **In one line:** An unexpected exit fails every waiting call, then the app waits 1 s, 2 s, then 4 s to restart, with at most 3 restarts in 10 minutes.

- A crash marks the helper failed and fails the calls that were waiting.
- The app restarts it after 1 s, then 2 s, then 4 s.
- It allows three automatic restarts in 10 minutes; a fourth crash stays failed until a manual restart.

### The exit, the budget and the wait

`exited` closes the process, fails every pending call with `ErrExited`, and marks the helper `FailCrashed` when no other reason was set (`supervise_proc.go:232-261`). An intentional exit returns earlier and is not a crash (`supervise_proc.go:251-254`).

The restart budget is `MaxRestarts = 3` inside `RestartWindow = 10 minutes` (`supervise.go:26-30`). Before each automatic restart the code drops the entries older than the window and checks how many are left (`supervise_proc.go:263-266`). The wait is `min(1 second << len(restarts), 30 seconds)` (`supervise_proc.go:267`): with no restart yet that is 1 s, then 2 s, then 4 s. A fourth crash inside the window leaves the state failed with no timer; `Restart()` clears the list and resets the budget (`supervise.go:157-181`).

While a restart is pending, `readyProc` makes new calls wait for the new process instead of failing at once; a stopped helper, or one that will not restart, errors immediately (`supervise.go:279-300`).

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| max automatic restarts | 3 | `MaxRestarts`, `supervise.go:26-27` |
| window | 10 min | `RestartWindow`, `supervise.go:29-30` |
| wait after restart 1 | 1 s | `1 << 0`, `supervise_proc.go:267` |
| wait after restart 2 | 2 s | `1 << 1` |
| wait after restart 3 | 4 s | `1 << 2` |
| wait cap | 30 s | `min(..., 30 s)` |

### Not on the stage

The stage uses one scale for the three waits (50 px per second) and shows the fourth crash as a zero-length bar. It does not draw manual `Restart()`, the 30 s cap, or the details of the failed calls' errors.

### Next

A crash is not the only way the process ends. Step 4 is the stop the app asks for on purpose.

## Step 4 · Stop on purpose

> **In one line:** A deliberate stop sends `helper.shutdown`, closes the input and waits up to 3 s before killing, and it schedules no restart.

- Stop first marks this exit as intentional.
- It sends `helper.shutdown` with a one-second limit, then closes the helper's input.
- It waits up to three seconds for the process to exit; if it stays, it kills it. None of this counts as a crash.

### The stop sequence

`Stop` sets `stopped`, stops any pending restart timer, marks the process `intentional`, and clears the running process and status before it talks to the helper (`supervise.go:183-200`). It then sends `helper.shutdown` under a context of one second and closes the helper's stdin (`supervise.go:203-206`). It waits for `p.exited`, or after three seconds kills the process and waits for it (`supervise.go:207-212`).

Because `intentional` is set, `exited` returns before the crash branch, so no failure is recorded and no restart is scheduled (`supervise_proc.go:251-254`). The shutdown request's own one-second limit and the three-second exit wait are both literal in `Stop` (`supervise.go:203`, `:209`).

### The numbers on the stage

| number | value | where it comes from |
| --- | --- | --- |
| shutdown request limit | 1 s | `supervise.go:203` |
| wait for exit | 3 s | `supervise.go:209` |
| restart scheduled | none | `supervise_proc.go:251-254` |
| `intentional` | true | `supervise.go:191-193` |

### Not on the stage

The stage does not draw what happens to the jobs the helper was running, or the cancel path's separate `CancelGrace` (3 s). It shows only the stop handshake and the exit.

### Next

There is one more way the helper ends without a crash: the app itself was replaced by an update. Step 5 is the stale-bundle check.

## Step 5 · After an update

> **In one line:** An update puts a newer helper on disk, so a protocol mismatch stops it with "restart Voxt" and schedules no restart.

- Before each start the app asks whether its own bundle is stale.
- After an update the helper on disk is the new version's, and it speaks protocol 2.
- The app stops it, marks it failed with a restart message, and does not restart it; without an update the same mismatch asks to rebuild the helper.

### Stale bundle and protocol mismatch

`spawn` checks `stale()` before it starts a process (`supervise_proc.go:44-55`). `Config.Stale` reports that the app on disk is no longer the one running, because an update replaced the bundle including the helper; the supervisor then starts no helper and fails with `FailUpdated`, no restart (`helper.go:152-158`; `supervise_proc.go:44-56`).

If hello answers a different protocol, `protocolMismatch` branches on the same check (`supervise_proc.go:191-193`, `:219-228`). With a stale bundle it kills the helper with `FailUpdated` and the message `Voxt was updated: restart it to finish the update (the helper on disk is the new version's)` (`supervise_proc.go:213-214`, `:223-225`). Without a stale bundle it kills with `FailProtocol` and asks to rebuild the helper (`supervise_proc.go:227`). Both set `noRestart = true`, so the automatic restart budget is not used (`supervise_proc.go:222-227`).

### The numbers on the stage

| case | app protocol | helper protocol | outcome |
| --- | --- | --- | --- |
| before the update | 1 | 1 | ready |
| after the update | 1 | 2 | stop, `FailUpdated`, no restart |
| mismatch without an update | 1 | 2 | stop, `FailProtocol`, rebuild |

All three rows use `proto.Version = 1` (`proto.go:28`) and the mismatch branch in `supervise_proc.go:191-193`.

### Not on the stage

The stage does not draw how the update replaces the bundle, which process notices it first, or the macOS restart prompt. It draws the two protocols and the two outcomes.

### Next

The appendix ends here. Earlier chapters cover what the helper operates: Ch. 2 the hotkeys and permissions, Ch. 3 the microphone frames, Ch. 10 the file route, Ch. 23 the pill, and Ch. 29 the menu bar icon that shows the app is still running.
