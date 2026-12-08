# Transcript

Plain text of every ready chapter: each step's English and Chinese captions, the text drawn on the stage once it has settled, and the prose under the stage.
Read it to check wording and numbers across chapters without opening the components. It is generated — edit the source, then run
`node scripts/transcript.mjs` against a running dev server (`ONLY=13` for one chapter).

| book | # | chapter | steps |
|---|---|---|---|
| sglang | 01 | [Bare-minimum inference](01-inference.md) | 12 |
| sglang | 02 | [Attention, per decode step](02-attention.md) | 14 |
| sglang | 03 | [KV cache](03-kv-cache.md) | 10 |
| sglang | 04 | [Prefill vs decode](04-prefill-decode.md) | 10 |
| sglang | 05 | [Batching & continuous batching](05-batching.md) | 9 |
| sglang | 06 | [The scheduler](06-scheduler.md) | 9 |
| sglang | 07 | [KV memory](07-kv-memory.md) | 7 |
| sglang | 08 | [Prefix caching](08-prefix-caching.md) | 8 |
| sglang | 09 | [One request, end to end](09-one-request.md) | 9 |
| sglang | 10 | [Scheduler deep dive](10-engine.md) | 11 |
| sglang | 11 | [CUDA graphs](11-cuda-graphs.md) | 14 |
| sglang | 12 | [Piecewise CUDA graphs](12-piecewise-cuda-graph.md) | 12 |
| sglang | 13 | [torch.compile](13-torch-compile.md) | 11 |
| sglang | 14 | [Attention backends](14-attention-backends.md) | 13 |
| sglang | 15 | [Speculative decoding](15-speculative-decoding.md) | 8 |
| sglang | 16 | [Omni models](16-omni-models.md) | 5 |
| sglang | 17 | [Stages and schedulers](17-stages-and-schedulers.md) | 12 |
| sglang | 18 | [Between stages](18-between-stages.md) | 11 |
| sglang | 19 | [Sharing GPUs](19-sharing-gpus.md) | 6 |
| sglang | 20 | [Streaming audio decode](20-streaming-audio.md) | 6 |
| sglang | 21 | [Full duplex](21-full-duplex.md) | 8 |
| omni | 01 | [From config to a runtime graph](omni/01-config-to-runtime.md) | 37 |
| omni | 02 | [Stage–Process–GPU layout](omni/02-spg-topology.md) | 9 |
| omni | 03 | [Request binding and exit](omni/03-request-binding.md) | 9 |
| omni | 04 | [Three waiting rules](omni/04-readiness-contracts.md) | 10 |
| omni | 05 | [Data references and reclamation](omni/05-data-lifetime.md) | 7 |
| omni | 06 | [Queues, batches and backpressure](omni/06-batching-backpressure.md) | 8 |
| omni | 07 | [A shared GPU budget](omni/07-shared-gpu-budgets.md) | 7 |
| omni | 08 | [Measure first sound and stalls](omni/08-measure-streaming.md) | 8 |
| omni | 09 | [Optimize AR and encoders](omni/09-ar-stage-optimization.md) | 7 |
| omni | 10 | [Optimize the streaming vocoder](omni/10-vocoder-optimization.md) | 8 |
| omni | 11 | [Fish S2 Pro: Dual-AR in practice](omni/11-fish-s2-pro.md) | 8 |
| omni | 12 | [Full-duplex strategies and measurement](omni/12-full-duplex-strategies.md) | 9 |
| omni | 13 | [Deploy and tune Qwen3-Omni](omni/13-qwen3-omni-deployment.md) | 10 |
| omni | 14 | [When the client reads too slowly](omni/14-slow-reader-backpressure.md) | 8 |
| omni | 15 | [Choose a compatible worker](omni/15-router-worker-selection.md) | 9 |
| ml-sys | 01 | [Measure one inference request](ml-sys/01-measure-inference.md) | 8 |
| ml-sys | 02 | [Memory for startup and runtime](ml-sys/02-inference-memory-budget.md) | 6 |
| ml-sys | 03 | [Prefix state in hybrid models](ml-sys/03-hybrid-state-cache.md) | 6 |
| ml-sys | 04 | [The tensor road between GPUs](ml-sys/04-gpu-communication.md) | 7 |
| ml-sys | 05 | [A distributed serving experiment](ml-sys/05-distributed-serving.md) | 10 |
| ml-sys | 06 | [One RL round in slime](ml-sys/06-slime-rollout-loop.md) | 8 |
| ml-sys | 07 | [The weight-update path](ml-sys/07-weight-updates.md) | 8 |
| ml-sys | 08 | [The FSDP2 training backend](ml-sys/08-fsdp2-training-backend.md) | 8 |
| ml-sys | 09 | [FP8 rollout and training](ml-sys/09-fp8-rollout-training.md) | 8 |
| ml-sys | 10 | [INT4 QAT and rollout](ml-sys/10-int4-qat-rollout.md) | 9 |
| ml-sys | 11 | [Training–inference numerical mismatch](ml-sys/11-train-inference-mismatch.md) | 7 |
| ml-sys | 12 | [Speculative decoding in RL](ml-sys/12-rl-speculative-decoding.md) | 9 |
| ml-sys | 13 | [Multi-turn agent RL](ml-sys/13-multi-turn-agent-rl.md) | 9 |
| ml-sys | 14 | [Profile a multi-turn training run](ml-sys/14-profile-rl-systems.md) | 9 |
| ml-sys | 15 | [Find a memory leak with snapshots](ml-sys/15-memory-snapshot-debugging.md) | 9 |
| ml-sys | 16 | [From source reading to public contribution](ml-sys/16-engineering-practice.md) | 10 |
| ml-sys | 17 | [Partial rollout and unfinished requests](ml-sys/17-partial-rollout.md) | 6 |
| ml-sys | 18 | [Rollout resource tradeoffs](ml-sys/18-rollout-tradeoffs.md) | 5 |
| ml-sys | 19 | [Chunk-Scan GAE](ml-sys/19-chunk-scan-gae.md) | 6 |
| ml-sys | 20 | [Variable-length GAE batching](ml-sys/20-variable-length-gae.md) | 8 |
| ml-sys | 21 | [One request through AgentLoop](ml-sys/21-agent-loop.md) | 6 |
| ml-sys | 22 | [Parallel tool calls in AgentLoop](ml-sys/22-parallel-tool-calls.md) | 6 |
| ml-sys | 23 | [A batch through AgentLoopWorker](ml-sys/23-agent-loop-batch.md) | 5 |
| ml-sys | 24 | [Fixed-base tokenization for multi-turn RL](ml-sys/24-fixed-base-tokenization.md) | 7 |
| ml-sys | 25 | [An over-sampling rollout experiment](ml-sys/25-over-sampling-rollout.md) | 8 |
| ml-sys | 26 | [Constraint decoding and structured outputs](ml-sys/26-constraint-decoding.md) | 8 |
| ml-sys | 27 | [DP attention and KV capacity](ml-sys/27-dp-attention.md) | 7 |
| ml-sys | 28 | [DP attention request balancing](ml-sys/28-dp-attention-load-balancing.md) | 6 |
| ml-sys | 29 | [The token round trip through MoE experts](ml-sys/29-expert-parallel-dispatch.md) | 6 |
| ml-sys | 30 | [Four microbatches through two pipeline stages](ml-sys/30-pipeline-microbatches.md) | 8 |
| ml-sys | 31 | [One deployment, several parallel layouts](ml-sys/31-combined-parallelism.md) | 7 |
| ml-sys | 32 | [Copies and places for busy experts](ml-sys/32-expert-load-balancing.md) | 5 |
| ml-sys | 33 | [A diffusion block through chunked prefill](ml-sys/33-block-diffusion.md) | 7 |
| ml-sys | 34 | [When trimming moves the KV prefix](ml-sys/34-context-trimming.md) | 6 |
| ml-sys | 36 | [Staleness-aware rollout](ml-sys/36-staleness-aware-rollout.md) | 7 |
| ml-sys | 38 | [Who sends the next request?](ml-sys/38-benchmark-traffic.md) | 6 |
| voxt | 01 | [The journey of one sentence](voxt/one-dictation.md) | 6 |
| voxt | 02 | [Hotkeys and permissions](voxt/helper-permissions-hotkeys.md) | 6 |
| voxt | 03 | [From microphone to audio frames](voxt/microphone-to-voice-frames.md) | 10 |
| voxt | 04 | [Routes from sound to text](voxt/speech-recognition-routes.md) | 8 |
| voxt | 05 | [The language-model connection](voxt/language-model-connection.md) | 8 |
| voxt | 06 | [The text workshop](voxt/compose-and-cleanup.md) | 10 |
| voxt | 07 | [Checks before text lands](voxt/deliver-text-safely.md) | 5 |
| voxt | 08 | [Your small dictionary](voxt/personal-dictionary.md) | 11 |
| voxt | 09 | [History and retry expiration](voxt/history-retry-retention.md) | 10 |
| voxt | 10 | [A separate file-transcription route](voxt/file-transcription.md) | 11 |
| voxt | 11 | [Model storage and app updates](voxt/models-and-app-updates.md) | 6 |
| voxt | 12 | [Three meeting capture modes](voxt/meeting-capture-modes.md) | 7 |
| voxt | 13 | [Live first, final later](voxt/meeting-live-and-final.md) | 6 |
| voxt | 14 | [Name tags for voices](voxt/meeting-speaker-labels.md) | 6 |
| voxt | 15 | [Work on the final transcript](voxt/meeting-summary-and-export.md) | 6 |
| voxt | 16 | [A magnifying glass for the book](voxt/logs-tests-and-evaluation.md) | 7 |
| voxt | 17 | [There and back with selected text](voxt/rewrite-and-translate.md) | 6 |
| voxt | 18 | [Snippets and triggers](voxt/snippets-and-triggers.md) | 6 |
| voxt | 19 | [Answer cards and sessions](voxt/answer-cards-and-sessions.md) | 6 |
| voxt | 20 | [Take your library to another Mac](voxt/library-to-another-mac.md) | 6 |
| voxt | 21 | [Bring the previous Voxt over](voxt/bring-the-previous-voxt.md) | 6 |
| voxt | 22 | [What Home counted](voxt/what-home-counted.md) | 6 |
| voxt | 23 | [The pill while you speak](voxt/floating-pill.md) | 8 |
| voxt | 24 | [Noticing a meeting](voxt/meeting-detection.md) | 4 |
| voxt | 25 | [What leaves for the benchmark](voxt/dictation-collection.md) (draft, pending visual review) | 4 |
| voxt | 26 | [The page behind every switch](voxt/settings-page.md) | 7 |
| voxt | 27 | [Reading a browser's front tab](voxt/browser-front-tab.md) (draft, pending visual review) | 4 |
| voxt | 28 | [Stopping by saying a word](voxt/end-word.md) (draft, pending visual review) | 4 |
| voxt | 29 | [The icon at the top of the screen](voxt/menu-bar-icon.md) (draft, pending visual review) | 4 |
| voxt | 30 | [The helper process behind the app](voxt/helper-supervisor.md) | 5 |
| voxt | 31 | [The local model servers](voxt/local-model-servers.md) (draft, pending visual review) | 4 |
| voxt | 32 | [The model library other apps share](voxt/shared-model-library.md) (draft, pending visual review) | 5 |
| voxt | 33 | [A door for scripts into the history](voxt/history-for-scripts.md) (draft, pending visual review) | 5 |
| voxt | 34 | [Which microphone, and what if it goes away](voxt/microphone-inputs.md) (draft, pending visual review) | 4 |
| voxt | 35 | [Rules for each app](voxt/app-enhancement.md) (draft, pending visual review) | 5 |
| voxt | 36 | [Muting the speakers while you record](voxt/speaker-mute.md) (draft, pending visual review) | 6 |
| voxt | 37 | [From a tag to another Mac](voxt/release-pipeline.md) (draft, pending visual review) | 5 |
| voxt | 37 | [From a tag to another Mac](voxt/release-pipeline.md) (draft, pending visual review) | 7 |
| voxt | 38 | [A word list from the command line](voxt/dictionary-import.md) | 5 |
| voxt | 39 | [The setup guide on the first start](voxt/setup-guide.md) | 5 |
| voxt | 40 | [One search box, every match](voxt/find-search.md) | 4 |
| voxt | 41 | [The thinking level while it works](voxt/thinking-level.md) (draft, pending visual review) | 5 |
| voxt | 41 | [The thinking level while it works](voxt/thinking-level.md) (draft, pending visual review) | 5 |
| voxt | 41 | [The thinking level while it works](voxt/thinking-level.md) (draft, pending visual review) | 5 |
| voxt | 42 | [The notices inside the app](voxt/app-notices.md) (draft, pending visual review) | 4 |
| voxt | 43 | [Telling you a newer Voxt is out](voxt/update-checks.md) (draft, pending visual review) | 6 |
| voxt | 44 | [Saving words as a note](voxt/notes.md) (draft, pending visual review) | 4 |
| voxt | 45 | [What's new after an update](voxt/announcements.md) (draft, pending visual review) | 6 |
