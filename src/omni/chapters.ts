import type { Chapter, NavLink, Part } from '../chapters';

export const omniParts: Part[] = [
  { id: 'runtime', title: 'From config to a running request', blurb: 'Follow configuration, requests and data through the runtime.', titleZh: '从配置到运行中的请求', blurbZh: '跟着配置、请求和数据走完运行时。' },
  { id: 'performance', title: 'Waiting and memory', blurb: 'Measure the wait, then change the work or the budget.', titleZh: '等待与显存', blurbZh: '先量等待，再改变工作或预算。' },
  { id: 'models', title: 'Real model pipelines', blurb: 'Apply the same maps to Fish S2 Pro, full duplex and Qwen3-Omni.', titleZh: '真实模型流水线', blurbZh: '把同一套图用到 Fish S2 Pro、全双工和 Qwen3-Omni。' },
  { id: 'serving', title: 'Serve and route', blurb: 'Bound delivery, then choose a worker.', titleZh: '服务与路由', blurbZh: '限制交付积压，再选择 worker。' },
  { id: 'conversation', title: 'Recover interrupted replies', blurb: 'Wait for the final transcript before resuming or stopping a reply.', titleZh: '恢复被打断的回答', blurbZh: '等最终转写到来，再决定回答继续播放还是停止。' },
  { id: 'history', title: 'Remember interrupted replies', blurb: 'Cut history to heard audio, then repair it before the next prompt.', titleZh: '记住被打断的回答', blurbZh: '按听过的声音裁切历史，在下一次 prompt 前修复。' },
  { id: 'settings', title: 'Change a live session', blurb: 'Separate setting scopes, then replace one node between replies.', titleZh: '修改运行中的会话', blurbZh: '分清设置生效范围，再在回答之间替换一个节点。' },
  { id: 'sessionEnd', title: 'Close a realtime session', blurb: 'Wait for cleanup, then read a normal close receipt or a fatal cleanup error.', titleZh: '关闭 realtime session', blurbZh: '等待清理，再读取正常关闭回执或 fatal 清理错误。' },
  { id: 'liveMusic', title: 'Live music, frame by frame', blurb: 'Follow fixed-row generation, then change a future frame’s style.', titleZh: '逐帧做现场音乐', blurbZh: '先看固定行数生成，再改变未来帧的风格。' },
  { id: 'offlineMusic', title: 'Offline music, frame by frame', blurb: 'Align a whole recording, package the response, then reuse its row safely.', titleZh: '逐帧生成离线音乐', blurbZh: '对齐整段录音，打包响应，再安全复用数据行。' },
  { id: 'personaplex', title: 'PersonaPlex in realtime', blurb: 'Follow 80 ms caller units through one delayed speech timeline.', titleZh: '实时运行 PersonaPlex', blurbZh: '跟随 80 ms 声音单元走过一条延迟语音时间线。' },
  { id: 'simulmt', title: 'Translate while listening', blurb: 'Carry cumulative audio and turn history into partials, then start fresh for the final.', titleZh: '边听边译', blurbZh: '中途重发累计声音并保留逐轮历史，最后不带历史重译整段。' },
  { id: 'firered', title: 'Interleave text and sound', blurb: 'Follow text feeds and continuous-latent patches through generation, stopping and replay.', titleZh: '交错文本与声音', blurbZh: '跟随文本 feed 和连续 latent patch 走过生成、停止与重放。' },
  { id: 'higgs', title: 'Delay, restore and stream', blurb: 'Stagger discrete codes, restore their time rows and emit only new sound.', titleZh: '错开、还原与流式播放', blurbZh: '错开离散声音码，恢复时间行，只播放新增声音。' },
  { id: 'mossLocal', title: 'MOSS-TTS-Local, one request', blurb: 'Follow prompt rows through local decisions, codec frames, waveform samples and PCM bytes.', titleZh: 'MOSS-TTS-Local：一个请求', blurbZh: '跟着 prompt 行经过局部决策、codec 帧、波形采样和 PCM 字节。' },
  { id: 'mossDelay', title: 'MOSS-TTS, seeded sampling', blurb: 'Keep one request’s draw fixed while its physical batch row changes.', titleZh: 'MOSS-TTS：复现采样选择', blurbZh: '物理 batch 行改变时，保持一个请求的采样选择不变。' },
  { id: 'mossSound', title: 'MOSS-TTS, delayed rows to sound', blurb: 'Restore time frames, stream complete segments and reset codec state between them.', titleZh: 'MOSS-TTS：错峰行变成声音', blurbZh: '还原时间帧，流式解码完整段落，再在段落之间重置 codec 状态。' },
  { id: 'mossListen', title: 'MOSS-Transcribe-Diarize, one recording', blurb: 'Turn audio into continuous embeddings, then stream speaker-labelled timestamped text.', titleZh: 'MOSS-Transcribe-Diarize：一段录音', blurbZh: '把声音变成连续向量，再流式输出带说话人和时间戳的文字。' },
  { id: 'voxtral', title: 'Voxtral TTS, frame by frame', blurb: 'Follow named voices and 37-code frames through bounded streaming windows into PCM16.', titleZh: 'Voxtral TTS：逐帧发声', blurbZh: '跟随指定 voice 和 37 码帧穿过有界流式窗口，变成 PCM16。' },
];

export const omniChapters: Chapter[] = [
  { part: 'runtime', slug: '01-config-to-runtime', title: 'From config to a runtime graph', hook: 'Turn a list of choices into a running request route.', titleZh: '从配置到运行图', hookZh: '把一张选择清单变成运行中的请求路线。', ready: true },
  { part: 'runtime', slug: '02-spg-topology', title: 'Stage–Process–GPU layout', hook: 'Group stages, copy processes, and split one stage across GPUs.', titleZh: 'Stage–Process–GPU 怎么摆', hookZh: '把 stage 分组、复制进程，再让一个 stage 用上多张 GPU。', ready: true },
  { part: 'runtime', slug: '03-request-binding', title: 'Request binding and exit', hook: 'Choose a replica, finish or abort, then release ownership.', titleZh: '请求绑定与退出', hookZh: '选定副本，完成或取消，再释放所有权。', ready: true },
  { part: 'runtime', slug: '04-readiness-contracts', title: 'Three waiting rules', hook: 'When can the next stage start, and when must it wait?', titleZh: '三种等待规则', hookZh: '下一个 stage 何时开始，什么时候必须等？', ready: true },
  { part: 'runtime', slug: '05-data-lifetime', title: 'Data references and reclamation', hook: 'Publish, read, acknowledge and release.', titleZh: '数据引用与回收', hookZh: '发布、读取、确认和释放。', ready: true },
  { part: 'performance', slug: '06-batching-backpressure', title: 'Queues, batches and backpressure', hook: 'When a batch fills the GPU, and when it only adds a wait.', titleZh: '排队、batch 与背压', hookZh: 'batch 何时填满 GPU，何时只增加等待。', ready: true },
  { part: 'performance', slug: '07-shared-gpu-budgets', title: 'A shared GPU budget', hook: 'Fit weights, KV and replicas into one card.', titleZh: '同卡显存预算', hookZh: '把权重、KV 和副本装进一张卡。', ready: true },
  { part: 'performance', slug: '08-measure-streaming', title: 'Measure first sound and stalls', hook: 'Put every wait on one timeline.', titleZh: '测量首音与卡顿', hookZh: '把每段等待放到同一条时间线上。', ready: true },
  { part: 'performance', slug: '09-ar-stage-optimization', title: 'Optimize AR and encoders', hook: 'See how caching, single-flight, async decode and CUDA graphs change the wait.', titleZh: 'AR 与编码器优化', hookZh: '看 cache、single-flight、异步 decode 和 CUDA Graph 怎样改变等待。', ready: true },
  { part: 'performance', slug: '10-vocoder-optimization', title: 'Optimize the streaming vocoder', hook: 'Batching, codec state and CUDA graphs beside one playback line.', titleZh: '流式 vocoder 优化', hookZh: '把 batch、codec 状态和 CUDA Graph 放到一条播放线旁。', ready: true },
  { part: 'models', slug: '11-fish-s2-pro', title: 'Fish S2 Pro: Dual-AR in practice', hook: 'Two nested loops inside one speech request.', titleZh: 'Fish S2 Pro：Dual-AR 落地', hookZh: '一次语音请求里的两层循环。', ready: true },
  { part: 'models', slug: '12-full-duplex-strategies', title: 'Full-duplex strategies and measurement', hook: 'Compare three designs with the same interruption.', titleZh: '全双工策略与测量', hookZh: '用同一次打断比较三种设计。', ready: true },
  { part: 'models', slug: '13-qwen3-omni-deployment', title: 'Qwen3-Omni deployment choices', hook: 'Plan text or speech, cards, precision and concurrency, then test one change.', titleZh: 'Qwen3-Omni 部署选择', hookZh: '规划文本或语音、卡数、精度和并发，再一次只改一项做测试。', ready: true },
  { part: 'serving', slug: '14-slow-reader-backpressure', title: 'When the client reads too slowly', hook: 'Finished generation can leave audio queued; one shared byte cap chooses which streams fail.', titleZh: '客户端读得太慢', hookZh: '生成结束后，声音仍可能排队；共享字节上限决定哪些流失败。', ready: true },
  { part: 'serving', slug: '15-router-worker-selection', title: 'Choose a compatible worker', hook: 'Filter capabilities and health, then choose a worker for the next request.', titleZh: '给请求选 worker', hookZh: '先看能力和健康，再为下一个请求选择 worker。', ready: true },
  { part: 'conversation', slug: '16-false-barge-in-recovery', title: 'Recover a false barge-in', hook: 'Hold a reply until the final transcript proves whether to resume or stop.', titleZh: '误打断后的恢复', hookZh: '等最终转写到来，再决定旧回答继续播放还是停止。', ready: true },
  { part: 'history', slug: '17-interrupted-reply-history', title: 'Repair interrupted reply history', hook: 'Route playback reports, cut at word boundaries, and build the next prompt.', titleZh: '修复被打断回答的历史', hookZh: '路由播放报告，按词尾裁切，再生成下一次 prompt。', ready: false },
  { part: 'settings', slug: '18-session-settings', title: 'Change a live session', hook: 'Separate updates for the next prompt, the next reply and the next server run.', titleZh: '分清会话设置的生效范围', hookZh: '分清下一次 prompt、下一次回答和服务器重启后的设置。', ready: false },
  { part: 'settings', slug: '19-session-node-replacement', title: 'Change one session’s node', hook: 'Open one session with a longer sentence pause, then update only that session.', titleZh: '修改一个 session 的节点', hookZh: '让一个 session 使用更长的句间停顿，再只修改这个 session。', ready: false },
  { part: 'sessionEnd', slug: '20-realtime-session-close', title: 'Close a realtime session', hook: 'Wait for cleanup, then read either session.closed or a fatal cleanup error.', titleZh: '关闭 realtime session', hookZh: '等待清理，再读取 session.closed 或 fatal 清理错误。', ready: false },
  { part: 'liveMusic', slug: '21-magenta-rt3-fixed-rows', title: 'Magenta RT3: four rows', hook: 'One stream still encodes four rows.', titleZh: 'Magenta RT3：每步四行', hookZh: '一条流也 encode 四行。', ready: false },
  { part: 'liveMusic', slug: '22-magenta-rt3-live-controls', title: 'Magenta RT3: change the next frame', hook: 'A drums update waits for the answer already due, then changes a future frame.', titleZh: 'Magenta RT3：改变下一帧', hookZh: 'drums 更新先等已经到期的回答，再改变未来的一帧。', ready: false },
  { part: 'offlineMusic', slug: '23-magenta-rt3-output-alignment', title: 'Magenta RT3: align the offline file', hook: 'Nine input frames return nine output frames; content alignment moves three answers right and omits six.', titleZh: 'Magenta RT3：对齐离线文件', hookZh: '九帧输入仍返回九帧；content 对齐把三个回答右移，其余六个没有位置。', ready: false },
  { part: 'offlineMusic', slug: '24-magenta-rt3-row-reuse', title: 'Magenta RT3: reuse a released row', hook: 'Request B gets request A’s old row; reset inputs, overwrite current slots and mask the stale ones.', titleZh: 'Magenta RT3：复用释放的数据行', hookZh: '请求 B 拿到 A 的旧数据行；重置输入，覆盖当前格，遮住旧格。', ready: false },
  { part: 'personaplex', slug: '25-personaplex-realtime', title: 'PersonaPlex: one 80 ms frame at a time', hook: 'Two caller units run three forwards, merge delayed codes, emit PCM16, then end without a flush.', titleZh: 'PersonaPlex：每帧 80 ms', hookZh: '两个声音单元做三次前向，拼好延迟码，输出 PCM16，最后不再补发。', ready: false },
  { part: 'simulmt', slug: '26-hy-simulmt-streaming', title: 'Hy-SimulMT: translate while listening', hook: 'Two partial turns use 22 audio positions; the fresh final uses 21 for the same sound.', titleZh: 'Hy-SimulMT：边听边译', hookZh: '两轮 partial 用 22 个音频位置，fresh final 为同样的声音用 21 个。', ready: false },
  { part: 'firered', slug: '27-firered-tts3-dual-stream', title: 'FireRedTTS3: interleave text and latent patches', hook: 'Two text feeds and one patch feed make 160 ms of speech; replay must not generate a patch twice.', titleZh: 'FireRedTTS3：交错文本与 latent patch', hookZh: '两次文本 feed 加一次 patch feed 产生 160 ms 声音；重放不能重复生成 patch。', ready: false },
  { part: 'higgs', slug: '28-higgs-tts-delay-streaming', title: 'Higgs TTS: delay, restore and stream', hook: 'Trim reread frames; 33 samples play once. Non-final defaults emit 20, 71 and 75 frames.', titleZh: 'Higgs TTS：错开、还原与流式播放', hookZh: '裁剪重读帧，33 个采样各播一次；默认非最终块发 20、71、75 帧。', ready: false },
  { part: 'mossLocal', slug: '29-moss-tts-local', title: 'MOSS-TTS-Local: rows to PCM', hook: 'One request changes from prompt rows to codec frames, waveform samples and PCM bytes.', titleZh: 'MOSS-TTS-Local：从数据行到 PCM', hookZh: '一个请求从 prompt 行变成 codec 帧、波形采样和 PCM 字节。', ready: false },
  { part: 'mossLocal', slug: '30-moss-tts-duration', title: 'MOSS-TTS-Local: choose a frame budget', hook: 'A duration hint guides generation without promising an exact clip length.', titleZh: 'MOSS-TTS-Local：选择帧预算', hookZh: 'duration 只提示生成长度，不保证精确的音频时长。', ready: false },
  { part: 'mossLocal', slug: '31-moss-tts-streaming', title: 'MOSS-TTS-Local: cross stream boundaries', hook: 'Batch slots, drain short tails and preserve each request’s PCM identity.', titleZh: 'MOSS-TTS-Local：跨过流式边界', hookZh: '合批 slot、排空短尾块，并保留每个请求的 PCM 身份。', ready: false },
  { part: 'mossDelay', slug: '32-moss-tts-seeded-sampling', title: 'MOSS-TTS: repeat a sampling choice', hook: 'Follow public seed 7 through 33 positions, a seeded choice and graph replay.', titleZh: 'MOSS-TTS：复现一次采样选择', hookZh: '跟随公开 seed 7 走过 33 个位置、一次 seeded 选择和 graph replay。', ready: false },
  { part: 'mossSound', slug: '33-moss-tts-delay-streaming', title: 'MOSS-TTS: delay rows to streamed sound', hook: 'Control tokens stagger the codes; diagonals restore frames before streaming decode and segment resets.', titleZh: 'MOSS-TTS：错峰行变成流式声音', hookZh: '控制 token 错峰写码，斜线还原时间帧，再流式解码并在段落间重置状态。', ready: false },
  { part: 'mossListen', slug: '34-moss-transcribe-diarize', title: 'MOSS-Transcribe-Diarize: recording to labelled text', hook: 'One 360-second recording becomes 4,500 embeddings, then two speaker-labelled timestamped segments.', titleZh: 'MOSS-Transcribe-Diarize：录音变成带标签的文字', hookZh: '一段 360 秒录音变成 4,500 个向量，再输出两条带说话人和时间戳的片段。', ready: false },
  { part: 'voxtral', slug: '35-voxtral-tts', title: 'Voxtral TTS: text to streamed PCM', hook: 'Five 37-code frames carry 185 codes and represent 400 ms before bounded vocoder windows emit PCM16.', titleZh: 'Voxtral TTS：文字变成流式 PCM', hookZh: '五帧各 37 码，共 185 码，代表 400 ms 声音，再经有界 vocoder 窗口输出 PCM16。', ready: false },
];

export const omniHrefOf = (slug: string) => `${import.meta.env.BASE_URL.replace(/\/$/, '')}/omni/ch/${slug}/`;

export function omniNeighbors(slug: string): { prev?: NavLink; next?: NavLink } {
  const i = omniChapters.findIndex((c) => c.slug === slug);
  const link = (c?: Chapter) => (c ? { title: c.title, titleZh: c.titleZh, href: omniHrefOf(c.slug), ready: c.ready } : undefined);
  return { prev: link(omniChapters[i - 1]), next: link(omniChapters[i + 1]) };
}
