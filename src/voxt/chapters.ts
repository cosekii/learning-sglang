import type { Chapter, NavLink, Part } from '../chapters';

export const voxtParts: Part[] = [
  { id: 'dictation', title: 'One dictation', blurb: 'Follow one spoken sentence from a hotkey to finished text.', titleZh: '一次听写', blurbZh: '跟一句话从快捷键走到整理好的文字。' },
  { id: 'desktop', title: 'The desktop around it', blurb: 'Deliver text, then track dictionaries, history, files and models.', titleZh: '桌面上的文字', blurbZh: '交付文字，再跟踪词典、历史、文件和模型。' },
  { id: 'meetings', title: 'Meetings and evidence', blurb: 'Extend one audio track to two, then check what the evidence proves.', titleZh: '会议与证据', blurbZh: '把一条音轨扩成两条，再核对证据边界。' },
  { id: 'beyond', title: 'Beyond dictation', blurb: 'Point at text that already exists, then move the library between Macs and app versions.', titleZh: '口述之外', blurbZh: '文字已经存在时：改写、翻译、片段、卡片，再把资料库搬到别处，最后数一数这些话。' },
  { id: 'surface', title: 'The floating surface', blurb: 'What the pill shows while you speak: its modes, size, pace, waits and warnings.', titleZh: '浮在屏幕上的小窗', blurbZh: '说话时头顶那块小浮窗：换模式、变大小、滚字、在等什么、快到上限时提醒。' },
  { id: 'detection', title: 'Noticing a meeting', blurb: 'Watch who uses the microphone, ask once, and tell when the room goes quiet.', titleZh: '发现会议', blurbZh: '看谁在用麦克风，问一次，再察觉房间什么时候安静下来。' },
  { id: 'sharing', title: 'Sharing for evidence', blurb: 'Pack chosen dictations into one zip for the ASR benchmark, and keep everything else local.', titleZh: '送去评测', blurbZh: '把挑好的听写打成一个 zip 交给评测，别的一概留在本机。' },
  { id: 'after', title: 'Appendix', blurb: 'Drawers behind the book: settings, the browser tab, the end word, the menu bar, the helper, the local model servers, the shared model library, the door a script uses to read the history, the microphone the helper picks, the rules each app gets, and the speakers muted while you record.', titleZh: '附录', blurbZh: '全书背后的抽屉：设置页、浏览器标签、结束词、菜单栏、helper、本机模型服务器、几个应用共用的模型库、脚本读历史的那道门、helper 挑哪个麦克风、每个应用自己的规则，以及录音时静音的扬声器。' },
];

export const voxtChapters: Chapter[] = [
  { part: 'dictation', slug: 'one-dictation', title: 'The journey of one sentence', hook: 'Follow one dictation through its route and its session tag.', titleZh: '一句话的完整旅程', hookZh: '跟着一次听写走过整条路线，认清它的 session 标签。', ready: true },
  { part: 'dictation', slug: 'helper-permissions-hotkeys', title: 'Hotkeys and permissions', hook: 'Trace hotkeys and permissions through the helper.', titleZh: '快捷键和权限', hookZh: '看快捷键和权限怎样经过 helper。', ready: true },
  { part: 'dictation', slug: 'microphone-to-voice-frames', title: 'From microphone to audio frames', hook: 'Cut sound into frames, then filter, detect and level the model copy.', titleZh: '从麦克风到音频帧', hookZh: '把声音切成帧，再滤波、检测并调整模型副本的音量。', ready: true },
  { part: 'dictation', slug: 'speech-recognition-routes', title: 'Routes from sound to text', hook: 'Compare local, API and system speech recognition.', titleZh: '声音变文字的几条路', hookZh: '对照本机、API 和系统语音识别。', ready: true },
  { part: 'dictation', slug: 'language-model-connection', title: 'The language-model connection', hook: 'Separate model settings, text and the API key.', titleZh: '语言模型服务与钥匙串', hookZh: '分清模型设置、文本和 API key。', ready: true },
  { part: 'dictation', slug: 'compose-and-cleanup', title: 'The text workshop', hook: 'Assemble a cleanup request and follow its failure exits.', titleZh: '文字加工厂', hookZh: '组装整理请求，再看失败时走哪个出口。', ready: true },
  { part: 'desktop', slug: 'deliver-text-safely', title: 'Checks before text lands', hook: 'Check the destination before inserting, replacing or copying.', titleZh: '文字落地前的检查', hookZh: '插入、替换或复制之前先检查目的地。', ready: true },
  { part: 'desktop', slug: 'personal-dictionary', title: 'Your small dictionary', hook: 'Follow dictionary entries into recognition and cleanup.', titleZh: '你的小词典', hookZh: '看词条怎样帮助识别和整理。', ready: true },
  { part: 'desktop', slug: 'history-retry-retention', title: 'History and retry expiration', hook: 'Put history and retry recordings on two retention clocks.', titleZh: '历史和重试的保质期', hookZh: '给历史和重试录音各画一个保留时钟。', ready: true },
  { part: 'desktop', slug: 'file-transcription', title: 'A separate file-transcription route', hook: 'Turn an audio file you already have into text, not text at a cursor.', titleZh: '文件转写的另一条传送带', hookZh: '把现成的音频文件变成文字，而不是光标处的文字。', ready: true },
  { part: 'desktop', slug: 'models-and-app-updates', title: 'Model storage and app updates', hook: 'Separate model downloads, runtime unloading and app updates.', titleZh: '模型仓库与应用更新站', hookZh: '分清模型下载、运行时卸载和应用更新。', ready: true },
  { part: 'meetings', slug: 'meeting-capture-modes', title: 'Three meeting capture modes', hook: 'Compare meeting, subtitles and recording.', titleZh: '会议的三种采集模式', hookZh: '对照 meeting、subtitles 和 recording。', ready: true },
  { part: 'meetings', slug: 'meeting-live-and-final', title: 'Live first, final later', hook: 'Separate live captions from the post-meeting transcript.', titleZh: '先看直播，再做终稿', hookZh: '分清实时字幕和会后终稿。', ready: true },
  { part: 'meetings', slug: 'meeting-speaker-labels', title: 'Name tags for voices', hook: 'Attach speaker labels to the finished transcript.', titleZh: '给声音贴姓名牌', hookZh: '把说话人标签接到终稿上。', ready: true },
  { part: 'meetings', slug: 'meeting-summary-and-export', title: 'Work on the final transcript', hook: 'Correct, summarize, ask and export in order.', titleZh: '会议终稿再加工', hookZh: '依次纠正、总结、追问和导出。', ready: true },
  { part: 'meetings', slug: 'logs-tests-and-evaluation', title: 'A magnifying glass for the book', hook: 'Mark code tests, sample evaluations and unchecked ground.', titleZh: '给整本书装上放大镜', hookZh: '标出代码测试、样本评测和未验证范围。', ready: true },
  { part: 'beyond', slug: 'rewrite-and-translate', title: 'There and back with selected text', hook: 'Read the selection, send one request, put the answer back.', titleZh: '选中文字的来回', hookZh: '读到选区、发出一个请求、把答案放回原处。', ready: true },
  { part: 'beyond', slug: 'snippets-and-triggers', title: 'Snippets and triggers', hook: 'Say a trigger, type the saved text.', titleZh: '片段与暗号', hookZh: '说一句暗号，打出存好的文字。', ready: true },
  { part: 'beyond', slug: 'answer-cards-and-sessions', title: 'Answer cards and sessions', hook: 'Every result keeps a card; sessions keep the cards apart.', titleZh: '答案卡与会话', hookZh: '每个结果有一张卡，会话把卡分开。', ready: true },
  { part: 'beyond', slug: 'library-to-another-mac', title: 'Take your library to another Mac', hook: 'One file carries settings, history, meetings, dictionary and snippets.', titleZh: '把资料库搬到另一台 Mac', hookZh: '一个文件带走设置、历史、会议、词典和片段。', ready: true },
  { part: 'beyond', slug: 'bring-the-previous-voxt', title: 'Bring the previous Voxt over', hook: 'Move a Voxt 1.x dictionary, history and models into Voxt 2 without touching the old data.', titleZh: '把上一版 Voxt 搬过来', hookZh: '把 Voxt 1.x 的词典、历史和模型搬进 Voxt 2，旧数据一概不动。', ready: true },
  { part: 'beyond', slug: 'what-home-counted', title: 'What Home counted', hook: 'One square a day: the tallies Looking back keeps, and what clears them.', titleZh: '首页数了什么', hookZh: '一天一个方格：首页回看留下的计数，以及谁来清掉它。', ready: true },
  { part: 'surface', slug: 'floating-pill', title: 'The pill while you speak', hook: 'One overlay window changes mode and size while you speak: the modes, the pill, the default multi-line face, the pace, waits and limits.', titleZh: '说话时头顶的小浮窗', hookZh: '说话时同一块浮窗换模式、变大小：五种模式、浮窗尺寸、默认多行面、出字速度、在等什么、快到上限时提醒。', ready: true },
  { part: 'detection', slug: 'meeting-detection', title: 'Noticing a meeting', hook: 'Watch who uses the microphone, ask once, and tell when the room goes quiet.', titleZh: '发现会议', hookZh: '看谁在用麦克风，问一次，再察觉房间什么时候安静下来。', ready: true },
  { part: 'sharing', slug: 'dictation-collection', title: 'What leaves for the benchmark', hook: 'One item is a recording, the recognised text and the delivered text; pick entries and pack one zip.', titleZh: '为评测送出的那些话', hookZh: '一条条目是录音、识别原文和交付文字；挑一挑，打成一份 zip。', ready: false },
  { part: 'after', slug: 'settings-page', title: 'The page behind every switch', hook: 'Every switch is a slot on one typed page; one wrong type at start resets them all.', titleZh: '所有开关背后的那一页', hookZh: '每个开关都是同一张带类型的纸上的格子；启动时一个类型错了，全部回到默认。', ready: true },
  { part: 'after', slug: 'browser-front-tab', title: "Reading a browser's front tab", hook: 'Read the front tab through Accessibility, then switch the extra work back off.', titleZh: '读浏览器前台标签', hookZh: '通过辅助功能读前台标签，再把多开的活关掉。', ready: false },
  { part: 'after', slug: 'end-word', title: 'Stopping by saying a word', hook: 'Say the chosen word last and pause: the recording stops and the word is left out.', titleZh: '说一句就停', hookZh: '把选好的词说在最后，再停一下：录音停下，这个词不留在文字里。', ready: false },
  { part: 'after', slug: 'menu-bar-icon', title: 'The icon at the top of the screen', hook: 'One microphone in the menu bar turns on a recording dot, lists the last three results and the microphones, and keeps the app running when its window closes.', titleZh: '屏幕顶上的那个图标', hookZh: '菜单栏里一只麦克风：录音时亮起小圆点，列出最近三条结果和麦克风，关掉窗口后应用还能继续跑。', ready: true },
  { part: 'after', slug: 'helper-supervisor', title: 'The helper process behind the app', hook: 'One small helper owns the microphone and keys; the app says hello, restarts it after a crash, and refuses a newer one after an update.', titleZh: '应用背后那个 helper 进程', hookZh: '一个小 helper 管着麦克风和键盘；应用先报名字，崩了隔 1／2／4 秒重启，更新后停掉更新的那个。', ready: true },
  { part: 'after', slug: 'local-model-servers', title: 'The local model servers', hook: 'The speech models run in their own processes: started on first use, leased one at a time with a 180 s drain limit, and stopped when unused or hung.', titleZh: '本机模型服务器', hookZh: '语音模型跑在自己的进程里：第一次用到才启动，同一时间只租用一个、旧的排空最多等 180 秒，没人用或卡住就停。', ready: false },
  { part: 'after', slug: 'shared-model-library', title: 'The model library other apps share', hook: 'One model folder on your Mac: each app writes a claim for the model it uses, reuses a copy another app downloaded, and takes turns in memory and on the clipboard.', titleZh: '几个应用共用的模型库', hookZh: '同一个 Mac 上的一个模型文件夹：每个应用写一张「我要用」的认领条，别人下过的直接复用，内存和剪贴板轮流用。', ready: false },
  { part: 'after', slug: 'history-for-scripts', title: 'A door for scripts into the history', hook: 'Turn on one switch, run one command, and a script reads finished dictations as JSONL or Markdown; each accepted export or status through its socket is logged.', titleZh: '脚本怎样读历史', hookZh: '打开一个开关，运行一条命令，脚本就能把做好的听写读成 JSONL 或 Markdown；每次被接受的导出或 status 经它的 socket 都会被记下来。', ready: false },
  { part: 'after', slug: 'microphone-inputs', title: 'Which microphone, and what if it goes away', hook: 'The helper tries your inputs in order, keeps a stopped engine ready, holds a Bluetooth input awake, and moves to the next device when one disappears.', titleZh: '用哪个麦克风，设备没了怎么办', hookZh: 'helper 按你的顺序试输入，停下的引擎留着复用，让蓝牙输入保持醒着，设备消失时换下一个。', ready: false },
  { part: 'after', slug: 'app-enhancement', title: 'Rules for each app', hook: 'One document holds groups of apps and website addresses, each with a scene prompt; a session falls into one group by its front app, its browser address and its feature.', titleZh: '每个应用自己的规则', hookZh: '一份文档装着若干应用和网址的分组，每组带一段场景提示词；一次会话按前台应用、浏览器地址和功能落进其中一组。', ready: false },
  { part: 'after', slug: 'speaker-mute', title: 'Muting the speakers while you record', hook: 'One switch mutes the default output while a recording runs: after the start sound, with the stop sound racing the output against a 300 ms timer, and a journal that puts the sound back after a crash.', titleZh: '录音时把扬声器静音', hookZh: '一个开关在录音时把 Mac 默认输出静音：开始音之后才静音，结束音在输出回来和 300 毫秒计时之间抢播，崩了还有一份 journal 把声音放回来。', ready: false },
];

const base = import.meta.env.BASE_URL.replace(/\/$/, '');
export const voxtHrefOf = (slug: string) => `${base}/voxt/ch/${slug}/`;

export function voxtNeighbors(slug: string): { prev?: NavLink; next?: NavLink } {
  const i = voxtChapters.findIndex((c) => c.slug === slug);
  const link = (c?: Chapter) => (c ? { title: c.title, titleZh: c.titleZh, href: voxtHrefOf(c.slug), ready: c.ready } : undefined);
  return { prev: link(voxtChapters[i - 1]), next: link(voxtChapters[i + 1]) };
}
