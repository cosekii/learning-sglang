// Constructed teaching example: two dictations, each with a different session ID.
export const DEMO_DICTATION_COUNT = 2;
export const DEMO_SESSION_COUNT = DEMO_DICTATION_COUNT;

// Constructed teaching example: one key press crosses two programs as one message.
export const HOTKEY_PRESS_COUNT = 1;
export const HOTKEY_PROGRAM_COUNT = 2;
export const HOTKEY_MESSAGE_COUNT = 1;
// Same constructed key press with Accessibility off: no hotkey message reaches Go.
export const HOTKEY_BLOCKED_MESSAGE_COUNT = 0;
// Public routing table: four session states decide what the same key does.
export const HOTKEY_ROUTE_STATE_COUNT = 4;
// A tap the helper cannot verify is retried every 2 s.
export const VOXT_HOTKEY_RETRY_MS = 2000;
// Three more permission gates beside keys and microphone.
export const VOXT_EXTRA_PERMISSION_COUNT = 3;
// permissions.status reads microphone, accessibility, speech and screen.
export const VOXT_STATUS_PERMISSION_COUNT = 4;

// Public capture default; the one-second waveform is a constructed teaching example.
export const VOXT_CAPTURE_FRAME_MS = 100;
export const VOXT_DEMO_AUDIO_MS = 1000;
export const VOXT_CAPTURE_FRAME_COUNT = VOXT_DEMO_AUDIO_MS / VOXT_CAPTURE_FRAME_MS;

// Public PCMFramer defaults and its 0.5 test sample.
export const VOXT_CAPTURE_SAMPLE_RATE = 16000;
export const VOXT_CAPTURE_FRAME_SAMPLES = VOXT_CAPTURE_SAMPLE_RATE * VOXT_CAPTURE_FRAME_MS / 1000;
// The helper converts the device's own format to that one stream: a built-in mic
// reports 48 kHz on two channels, mixed to mono and resampled to 16 kHz (Capture.swift MonoResampler).
export const VOXT_DEVICE_SAMPLE_RATE = 48000;
export const VOXT_DEVICE_CHANNELS = 2;
export const VOXT_DEVICE_NUMBERS_PER_SECOND = VOXT_DEVICE_SAMPLE_RATE * VOXT_DEVICE_CHANNELS;
export const VOXT_RESAMPLE_DIVISOR = VOXT_DEVICE_SAMPLE_RATE / VOXT_CAPTURE_SAMPLE_RATE;
// A second example device rate (a 44,100-a-second input). Its ratio to 16,000 is
// not a whole number, so output times fall between the device's own numbers.
export const VOXT_DEVICE_SAMPLE_RATE_ALT = 44100;
export const VOXT_RESAMPLE_RATIO_ALT = VOXT_DEVICE_SAMPLE_RATE_ALT / VOXT_CAPTURE_SAMPLE_RATE;
// Constructed heights at six instants of the 44,100 example; the second output
// time lands between the third and fourth numbers, so its value blends both.
export const VOXT_DEMO_RESAMPLE_INPUT = [0.1, 0.3, 0.2, 0.4, 0.5, 0.6];
export const VOXT_DEMO_RESAMPLE_LOWER_INDEX = 2;
export const VOXT_DEMO_RESAMPLE_FRACTION = VOXT_RESAMPLE_RATIO_ALT - VOXT_DEMO_RESAMPLE_LOWER_INDEX;
export const VOXT_DEMO_RESAMPLE_OUTPUT = (() => {
  const a = VOXT_DEMO_RESAMPLE_INPUT[VOXT_DEMO_RESAMPLE_LOWER_INDEX];
  const b = VOXT_DEMO_RESAMPLE_INPUT[VOXT_DEMO_RESAMPLE_LOWER_INDEX + 1];
  const f = VOXT_DEMO_RESAMPLE_FRACTION;
  return (1 - f) * a + f * b;
})();
// Constructed wave heights for the two channels, in the −1…1 unit the float samples use.
export const VOXT_DEMO_CHANNEL_A = [0.12, 0.2, 0.28];
export const VOXT_DEMO_CHANNEL_B = [0.24, 0.4, 0.56];
export const VOXT_DEMO_MONO = VOXT_DEMO_CHANNEL_A.map((a, i) => (a + VOXT_DEMO_CHANNEL_B[i]) / 2);
export const VOXT_PCM_MAX = 32767;
export const VOXT_PCM_BYTES_PER_SAMPLE = 2;
export const VOXT_CAPTURE_FRAME_BYTES = VOXT_CAPTURE_FRAME_SAMPLES * VOXT_PCM_BYTES_PER_SAMPLE;
export const VOXT_BYTE_STATES = 256;
export const VOXT_DEMO_SAMPLE = 0.5;
export const VOXT_DEMO_PCM_VALUE = Math.trunc(VOXT_DEMO_SAMPLE * VOXT_PCM_MAX);
export const VOXT_DEMO_LOW_BYTE = VOXT_DEMO_PCM_VALUE % VOXT_BYTE_STATES;
export const VOXT_DEMO_HIGH_BYTE = Math.floor(VOXT_DEMO_PCM_VALUE / VOXT_BYTE_STATES);

// Public PCMFramer test: 3,300 samples make two full frames and a partial final frame.
export const VOXT_DEMO_TOTAL_SAMPLES = 3300;
export const VOXT_DEMO_FULL_FRAME_COUNT = Math.floor(VOXT_DEMO_TOTAL_SAMPLES / VOXT_CAPTURE_FRAME_SAMPLES);
export const VOXT_DEMO_TAIL_SAMPLES = VOXT_DEMO_TOTAL_SAMPLES % VOXT_CAPTURE_FRAME_SAMPLES;
export const VOXT_DEMO_TAIL_BYTES = VOXT_DEMO_TAIL_SAMPLES * VOXT_PCM_BYTES_PER_SAMPLE;

// Public high-pass defaults and response test. Wave shapes are constructed from this response.
export const VOXT_HIGH_PASS_CORNER_HZ = 80;
export const VOXT_HIGH_PASS_HUM_HZ = 50;
export const VOXT_HIGH_PASS_CLEAR_HZ = 200;
export const VOXT_HIGH_PASS_CORNER_RESPONSE_DB = -3.01;
export const VOXT_HIGH_PASS_HUM_RESPONSE_DB = -16.4;
export const VOXT_HIGH_PASS_HUM_RATIO = 10 ** (VOXT_HIGH_PASS_HUM_RESPONSE_DB / 20);

// Public energy-VAD defaults; the one-click and three-slice examples are constructed.
export const VOXT_VAD_FRAME_MS = 20;
export const VOXT_VAD_ONSET_MS = 60;
export const VOXT_VAD_ONSET_FRAMES = VOXT_VAD_ONSET_MS / VOXT_VAD_FRAME_MS;
export const VOXT_VAD_FRAME_SAMPLES = VOXT_CAPTURE_SAMPLE_RATE * VOXT_VAD_FRAME_MS / 1000;
// A slice counts toward onset only above the noise floor by this many dB and above an absolute floor.
export const VOXT_VAD_ONSET_OVER_NOISE_DB = 10;
export const VOXT_VAD_ABS_FLOOR_DBFS = -60;

// Public GainFor quiet-voice example and defaults; the wave shapes are constructed.
export const VOXT_QUIET_SPEECH_DB = -30;
export const VOXT_TARGET_SPEECH_DB = -23;
export const VOXT_GAIN_MAX_BOOST_DB = 12;
export const VOXT_NOISE_CEIL_DBFS = -50;
export const VOXT_NOISE_FLOOR_DBFS = -65;
export const VOXT_QUIET_SPEECH_PEAK_DBFS = -12;
export const VOXT_LIMITER_HEADROOM_DB = 6;

// Public limiter default; the crossing peak is constructed.
export const VOXT_LIMITER_CEILING_DB = -1;
export const VOXT_LIMITER_CEILING_RATIO = 10 ** (VOXT_LIMITER_CEILING_DB / 20);
export const VOXT_LIMITER_RECOVERY_MS = 50;

// The four GainFor limits; the applied gain is their minimum.
export const VOXT_GAIN_TARGET_LIMIT_DB = VOXT_TARGET_SPEECH_DB - VOXT_QUIET_SPEECH_DB;
export const VOXT_GAIN_NOISE_LIMIT_DB = VOXT_NOISE_CEIL_DBFS - VOXT_NOISE_FLOOR_DBFS;
export const VOXT_GAIN_CAP_LIMIT_DB = VOXT_LIMITER_CEILING_DB + VOXT_LIMITER_HEADROOM_DB - VOXT_QUIET_SPEECH_PEAK_DBFS;
export const VOXT_QUIET_GAIN_DB = Math.min(
  VOXT_GAIN_TARGET_LIMIT_DB,
  VOXT_GAIN_MAX_BOOST_DB,
  VOXT_GAIN_NOISE_LIMIT_DB,
  VOXT_GAIN_CAP_LIMIT_DB,
);
export const VOXT_QUIET_GAIN_RATIO = 10 ** (VOXT_QUIET_GAIN_DB / 20);

// ASR route map: one constructed second of already-captured PCM, one selected route.
export const VOXT_ASR_ROUTE_COUNT = 3;
export const VOXT_ASR_DEMO_SECONDS = 1;
export const VOXT_PCM_BYTES_PER_SECOND = VOXT_CAPTURE_SAMPLE_RATE * VOXT_PCM_BYTES_PER_SAMPLE;
export const VOXT_ASR_DEMO_BYTES = VOXT_ASR_DEMO_SECONDS * VOXT_PCM_BYTES_PER_SECOND;

// File-transcription example: three seconds of PCM plus the public WAV header.
export const VOXT_ASR_FILE_SECONDS = 3;
export const VOXT_WAV_HEADER_BYTES = 44;
export const VOXT_ASR_FILE_PCM_BYTES = VOXT_ASR_FILE_SECONDS * VOXT_PCM_BYTES_PER_SECOND;
export const VOXT_ASR_FILE_WAV_BYTES = VOXT_ASR_FILE_PCM_BYTES + VOXT_WAV_HEADER_BYTES;

// Constructed stream: three audio sends, then one finish call.
export const VOXT_ASR_STREAM_SENDS = 3;
export const VOXT_ASR_STREAM_CALLS = VOXT_ASR_STREAM_SENDS + 1;

// Public SplitPCM test: ten seconds, a nine-second limit and a pause at 8.5 s.
export const VOXT_ASR_SPLIT_SECONDS = 10;
export const VOXT_ASR_SPLIT_MAX_SECONDS = 9;
export const VOXT_ASR_SPLIT_PAUSE_START_MS = 8500;
export const VOXT_ASR_SPLIT_PAUSE_MS = 300;
export const VOXT_ASR_SPLIT_QUIET_MS = 100;
export const VOXT_ASR_SPLIT_SEARCH_SECONDS = VOXT_ASR_SPLIT_MAX_SECONDS * 3 / 4;
export const VOXT_ASR_SPLIT_PIECE_COUNT = 2;

// The two non-empty English results need one inserted separator.
export const VOXT_ASR_JOIN_PIECE_COUNT = VOXT_ASR_SPLIT_PIECE_COUNT;
export const VOXT_ASR_JOIN_INSERTED_SPACES = VOXT_ASR_JOIN_PIECE_COUNT - 1;

// Public Qwen3-ASR preview cadence applied to the constructed three-second recording.
export const VOXT_OMNI_FIRST_DECODE_MS = 100;
export const VOXT_OMNI_DECODE_INTERVAL_MS = 1000;
export const VOXT_OMNI_PREVIEW_COUNT = 3;
export const VOXT_OMNI_PREVIEW_TIMES_MS = Array.from(
  { length: VOXT_OMNI_PREVIEW_COUNT },
  (_, i) => VOXT_OMNI_FIRST_DECODE_MS + i * VOXT_OMNI_DECODE_INTERVAL_MS,
);

// Constructed prompt-pass guess check (Ch. 4 Step 7): three guessed tokens ride
// with the prompt; the target matches the first two and misses the third, then
// trims that one unmatched slot before plain decoding continues.
export const VOXT_ASR_GUESS_COUNT = 3;
export const VOXT_ASR_GUESS_ACCEPTED_COUNT = 2;
export const VOXT_ASR_GUESS_TRIM_COUNT = VOXT_ASR_GUESS_COUNT - VOXT_ASR_GUESS_ACCEPTED_COUNT;

// One selected recognition route hands off one raw text result.
export const VOXT_ASR_RAW_RESULT_COUNT = 1;

// Constructed language-model request: one text, one model name and one API key.
export const VOXT_LLM_TEXT_COUNT = 1;
export const VOXT_LLM_MODEL_COUNT = 1;
export const VOXT_LLM_KEY_COUNT = 1;
export const VOXT_LLM_REQUEST_ITEM_COUNT = VOXT_LLM_TEXT_COUNT + VOXT_LLM_MODEL_COUNT + VOXT_LLM_KEY_COUNT;

// Two constructed address alternatives; one setup selects one destination.
export const VOXT_LLM_ADDRESS_OPTION_COUNT = 2;
export const VOXT_LLM_DESTINATION_COUNT = 1;

// Three constructed saved setups: one is missing a key, two are ready.
export const VOXT_LLM_SETUP_SAMPLE_COUNT = 3;
export const VOXT_LLM_READY_SETUP_COUNT = 2;

// Same request over http:// and https://: on an unencrypted network path both parts are readable; HTTPS exposes none there.
export const VOXT_LLM_HTTP_READABLE_PART_COUNT = 2;
export const VOXT_LLM_HTTPS_READABLE_PART_COUNT = 0;

// Error detail is clipped to this many bytes after secrets are hidden (Voxt/internal/llm/errors.go clip; openai_http.go hide).
export const VOXT_LLM_ERROR_CLIP_BYTES = 300;

// A rejected request can be relaxed for at most three rounds; one round may drop several fields.
export const VOXT_LLM_RELAX_FIELD_LIMIT = 3;

// One constructed raw text can be paired with cleanup, translation or rewriting.
export const VOXT_COMPOSE_TASK_COUNT = 3;
export const VOXT_COMPOSE_PROMPT_PART_COUNT = 5;

// Constructed long dictation: three pieces rejoin as one ordered result.
export const VOXT_COMPOSE_PIECE_COUNT = 3;
export const VOXT_COMPOSE_ORDERED_RESULT_COUNT = 1;

// Public split rules (Voxt/internal/compose/pieces.go: LongWords and PieceWords are both 300; PieceWords is a soft cap).
export const VOXT_COMPOSE_LONG_WORDS = 300;
// A remote service is asked at most this many pieces at once: unexported partsTogether in
// Voxt/internal/session/cleanup_together.go at the pinned revision.
export const VOXT_COMPOSE_PARTS_TOGETHER = 4;
// Constructed bilingual dictation: two Chinese sentences of 300 counted words each, then one
// English sentence of 20 words. Whole sentences change language at the Chinese→English boundary;
// the Chinese run is over the 300-word soft cap, so it splits into those two sentences (620 total).
export const VOXT_COMPOSE_SPLIT_WORDS = [VOXT_COMPOSE_LONG_WORDS, VOXT_COMPOSE_LONG_WORDS, 20];
export const VOXT_COMPOSE_LONG_TOTAL_WORDS = VOXT_COMPOSE_SPLIT_WORDS.reduce((a, b) => a + b, 0);

// The same constructed dictation: one failed piece keeps its recognized text.
export const VOXT_COMPOSE_FAILED_PIECE_COUNT = 1;
export const VOXT_COMPOSE_CLEANED_PIECE_COUNT = VOXT_COMPOSE_PIECE_COUNT - VOXT_COMPOSE_FAILED_PIECE_COUNT;

// Public write path: one strict echo retry; Rewrite speech is an instruction, not fallback text.
export const VOXT_TRANSLATE_STRICT_RETRY_COUNT = 1;
export const VOXT_REWRITE_SPEECH_FALLBACK_COUNT = 0;

// A length-limited answer goes to one review card, never straight into the app.
export const VOXT_COMPOSE_TRUNCATED_ANSWER_COUNT = 1;
export const VOXT_COMPOSE_UNSEEN_INSERT_COUNT = 0;

// Public delivery defaults (Voxt/internal/deliver/deliver.go; helper TextIO.swift).
export const VOXT_DELIVER_VERIFY_MS = 1000;
export const VOXT_RESTORE_AFTER_INSERT_MS = 150;
export const VOXT_RESTORE_DEFAULT_MS = 500;

// Constructed dictionary example: two terms, the alias recognition hears, and a row note.
export const VOXT_DICT_TERM = 'Priya';
export const VOXT_DICT_ALIAS = 'Preeya';
export const VOXT_DICT_SECOND_TERM = 'MOSS-Transcribe';
export const VOXT_DICT_ROW_NOTE = 'on the design team';
// Constructed dictionary-wide notes example: one shared Markdown field, separate from every row note.
export const VOXT_DICT_WIDE_NOTE_1 = 'Write MOSS-Transcribe in full;';
export const VOXT_DICT_WIDE_NOTE_2 = 'never shorten it to MT.';
export const VOXT_DICT_TERM_COUNT = 2;
export const VOXT_DICT_HINT_COUNT = VOXT_DICT_TERM_COUNT;
// Constructed small speech service: one hint slot, so hints after the first are dropped from the end.
export const VOXT_DICT_HINT_SLOTS = 1;
// Public per-service hot-word caps (Voxt/internal/asr/aliyun/inference.go; doubao/payload.go).
export const VOXT_ASR_ALIYUN_MAX_HOT_WORDS = 500;
export const VOXT_ASR_DOUBAO_DUPLEX_HINT_TOKENS = 100;

// Constructed dictionary-profile example: two named sets, one active at a time.
export const VOXT_DICT_PROFILE_NAMES = ['Default', 'Work'];
export const VOXT_DICT_PROFILE_COUNT = VOXT_DICT_PROFILE_NAMES.length;
export const VOXT_DICT_PROFILE_DEFAULT_ROWS = 3;
export const VOXT_DICT_PROFILE_WORK_ROWS = 2;
// One active profile feeds the three row-level routes; two things stay shared.
export const VOXT_DICT_PROFILE_ACTIVE_COUNT = 1;
export const VOXT_DICT_PROFILE_ROW_ROUTES = 3;
export const VOXT_DICT_PROFILE_SHARED = 2;

// Public limits (Voxt/internal/dict/dict.go; Voxt/internal/compose/compose.go).
export const VOXT_DICT_MAX_TERM_CHARS = 80;
export const VOXT_DICT_MAX_ALIASES = 10;
export const VOXT_DICT_MAX_IMPORT_ROWS = 10000;

// Constructed dictionary-import example on the Work profile from the previous step
// (Voxt/internal/dict/dict.go Import/Merge/Export). The counts are this example's results.
export const VOXT_DICT_IMPORT_ACTIVE_PROFILE = VOXT_DICT_PROFILE_NAMES[1];
export const VOXT_DICT_IMPORT_KNOWN_TERM = 'Ascend NPU';
export const VOXT_DICT_IMPORT_KNOWN_ALIAS = 'Ascend';
export const VOXT_DICT_IMPORT_KNOWN_NOTE = "the team's accelerator";
export const VOXT_DICT_IMPORT_UNCHANGED_TERM = 'Sam';
export const VOXT_DICT_IMPORT_NEW_TERM = 'PostgreSQL';
export const VOXT_DICT_IMPORT_NEW_ALIAS = 'postgres';
export const VOXT_DICT_IMPORT_ALIAS = 'AscendVC';
export const VOXT_DICT_IMPORT_NOTE = 'a friend';
export const VOXT_DICT_IMPORT_ADDED = 1;
export const VOXT_DICT_IMPORT_UPDATED = 1;
export const VOXT_DICT_IMPORT_SKIPPED = 1;
export const VOXT_DICT_GLOSSARY_ALL_UP_TO = 30;
export const VOXT_DICT_GLOSSARY_MAX_TERMS = 60;
export const VOXT_DICT_GLOSSARY_MAX_BYTES = 2000;

// Public dictionary-suggestion limits (Voxt/internal/learn: watch.go, propose.go, scan.go, book.go).
export const VOXT_LEARN_WATCH_SECONDS = 30;
export const VOXT_LEARN_FIRST_READ_MS = 900;
export const VOXT_LEARN_POLL_MS = 1000;
export const VOXT_LEARN_READ_PAD = 300;
export const VOXT_LEARN_MAX_EDIT_PERCENT = 80;
export const VOXT_LEARN_SCAN_BATCH = 12;
export const VOXT_LEARN_SCAN_RECORD_CHARS = 320;
export const VOXT_LEARN_MAX_PENDING = 200;
export const VOXT_LEARN_MAX_DISMISSED = 500;
export const VOXT_LEARN_DISMISS_DAYS = 90;

// Constructed suggestion example from this chapter's Priya/Preeya pair.
export const VOXT_LEARN_SUGGESTED_TERM = VOXT_DICT_TERM;
export const VOXT_LEARN_SUGGESTED_HEARD = VOXT_DICT_ALIAS;
const learnEditDistance = (a: string, b: string) => {
  const s = [...a.toLowerCase()], t = [...b.toLowerCase()];
  let row = Array.from({ length: t.length + 1 }, (_, j) => j);
  for (let i = 1; i <= s.length; i++) {
    const next = [i, ...Array(t.length).fill(0)];
    for (let j = 1; j <= t.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (s[i - 1] === t[j - 1] ? 0 : 1));
    row = next;
  }
  return row[t.length];
};
export const VOXT_LEARN_EXAMPLE_PASTE = 'call Preeya.';
export const VOXT_LEARN_EXAMPLE_FIXED = 'call Priya.';
export const VOXT_LEARN_EXAMPLE_PASTE_CHARS = [...VOXT_LEARN_EXAMPLE_PASTE].length;
export const VOXT_LEARN_EXAMPLE_EDITS = learnEditDistance(VOXT_LEARN_EXAMPLE_PASTE, VOXT_LEARN_EXAMPLE_FIXED);
export const VOXT_LEARN_EXAMPLE_PERCENT = Math.round((VOXT_LEARN_EXAMPLE_EDITS / VOXT_LEARN_EXAMPLE_PASTE_CHARS) * 1000) / 10;
export const VOXT_LEARN_REJECT_PASTE = 'Priya';
export const VOXT_LEARN_REJECT_FINAL = 'Kubernetes';
export const VOXT_LEARN_REJECT_PASTE_CHARS = [...VOXT_LEARN_REJECT_PASTE].length;
export const VOXT_LEARN_REJECT_EDITS = learnEditDistance(VOXT_LEARN_REJECT_PASTE, VOXT_LEARN_REJECT_FINAL);
export const VOXT_LEARN_REJECT_PERCENT = (VOXT_LEARN_REJECT_EDITS / VOXT_LEARN_REJECT_PASTE_CHARS) * 100;
// Constructed scan example: results still unread and names the filter keeps.
export const VOXT_LEARN_SCAN_UNREAD = 30;
export const VOXT_LEARN_SCAN_FOUND = 3;

// Announcing what a new version changed (Voxt/internal/announce/announce.go; Voxt/shell_announcement_controller.go).
export const VOXT_ANNOUNCE_EVERY_MIN = 10;      // announceEvery
export const VOXT_ANNOUNCE_TIMEOUT_S = 12;      // announce.Timeout
export const VOXT_ANNOUNCE_MAX_BODY_MB = 1;     // announce.maxBody
export const VOXT_ANNOUNCE_SCHEMA = 1;          // manifest schemaVersion
// Constructed example: the running version after an update, and neighbours in the server list.
export const VOXT_ANNOUNCE_RUNNING = '2.0.4';
export const VOXT_ANNOUNCE_OLDER = '2.0.3';
export const VOXT_ANNOUNCE_NEWER = '2.0.5';
export const VOXT_ANNOUNCE_PREV = '1.9.2';
export const VOXT_ANNOUNCE_REVISION = 'r7';
// Constructed announcement text; the server's real notes are not copied.
export const VOXT_ANNOUNCE_NOTE_TITLE = 'Faster transcription';
export const VOXT_ANNOUNCE_NOTE_BODY = 'Dictation is faster and the result cards got a new look.';

// Public history retention defaults (Voxt/internal/settings/history.go; Voxt/internal/session/session.go).
export const VOXT_HISTORY_KEEP_DAYS = 90;
export const VOXT_HISTORY_KEEP_DAYS_CHOICES = [365, 180, 90, 30, 7];
export const VOXT_HISTORY_KEEP_COUNT_DEFAULT = 0;
export const VOXT_HISTORY_KEEP_COUNT_CHOICES = [0, 50, 100, 300, 500, 1000];
export const VOXT_HISTORY_KIND_COUNT = 3;
export const VOXT_RETRY_KEEP_DAYS = 7;
export const VOXT_HISTORY_SWEEP_HOURS = 1;
export const VOXT_RETRY_KEEP_HOURS = VOXT_RETRY_KEEP_DAYS * 24;
export const VOXT_HISTORY_SHORTER_DAYS = VOXT_HISTORY_KEEP_DAYS - VOXT_RETRY_KEEP_DAYS;

// Constructed teaching example: ten dictations a day for the default 90-day window.
export const VOXT_HISTORY_DEMO_PER_DAY = 10;
export const VOXT_HISTORY_DEMO_ROWS = VOXT_HISTORY_DEMO_PER_DAY * VOXT_HISTORY_KEEP_DAYS;

// Constructed teaching dates around the default cutoff.
export const VOXT_HISTORY_TODAY = '2026-11-26';
export const VOXT_HISTORY_CUTOFF = '2026-08-28';
export const VOXT_HISTORY_OLD_DATE = '2026-08-27';
export const VOXT_HISTORY_KEPT_DATE = '2026-08-29';
export const VOXT_HISTORY_OLD_DAYS = 91;
export const VOXT_HISTORY_KEPT_DAYS = 89;
export const VOXT_HISTORY_COUNT_EXAMPLE = 100;
export const VOXT_HISTORY_COUNT_ROWS = 102;
export const VOXT_HISTORY_COUNT_DELETED = VOXT_HISTORY_COUNT_ROWS - VOXT_HISTORY_COUNT_EXAMPLE;

// The one finished row drawn by the JSONL and Markdown export steps. Desktop
// and phone both read the same time, app and text; only their layout differs.
export const VOXT_HISTORY_DEMO_TIME = '09:14';
export const VOXT_HISTORY_DEMO_APP = 'Mail';
export const VOXT_HISTORY_DEMO_TEXT = 'send it to Priya.';

// Constructed file example: eight seconds of speech, two cues.
export const VOXT_TRANSCRIBE_DEMO_SECONDS = 8;
export const VOXT_TRANSCRIBE_PCM_BYTES = VOXT_TRANSCRIBE_DEMO_SECONDS * VOXT_PCM_BYTES_PER_SECOND;
export const VOXT_TRANSCRIBE_WAV_BYTES = VOXT_TRANSCRIBE_PCM_BYTES + VOXT_WAV_HEADER_BYTES;

// A constructed one-hour meeting at the same PCM rate, for scale.
export const VOXT_TRANSCRIBE_MEETING_SECONDS = 3600;
export const VOXT_TRANSCRIBE_MEETING_BYTES = VOXT_TRANSCRIBE_MEETING_SECONDS * VOXT_PCM_BYTES_PER_SECOND;
export const VOXT_TRANSCRIBE_MEETING_MB = VOXT_TRANSCRIBE_MEETING_BYTES / 1_000_000;
export const VOXT_TRANSCRIBE_PHOTO_MB = 4;

// Public Cutter defaults (Voxt/internal/meeting/cutter.go).
export const VOXT_CUTTER_FRAME_MS = 10;
export const VOXT_CUTTER_SILENCE_MS = 450;
export const VOXT_CUTTER_MIN_VOICED_MS = 350;
export const VOXT_CUTTER_MAX_SEGMENT_S = 7;
export const VOXT_CUTTER_PREROLL_MS = 300;
export const VOXT_CUTTER_QUIET_SEARCH_MS = 1000;
export const VOXT_CUTTER_QUIET_WINDOW_MS = 100;
export const VOXT_CUTTER_SPEECH_RMS = 800;

// Constructed 8-second file: speech ends at 2.9 s; 450 ms of silence ends cue 1.
// Cue 2 starts 300 ms before its speech; its 450 ms silence ends cue 2 at 7.85 s.
export const VOXT_TRANSCRIBE_CUE_COUNT = 2;
export const VOXT_TRANSCRIBE_CUE_STARTS_MS = [0, 3400];
export const VOXT_TRANSCRIBE_CUE_ENDS_MS = [3350, 7850];
export const VOXT_TRANSCRIBE_SPEECH_STARTS_MS = [0, 3700];
export const VOXT_TRANSCRIBE_SPEECH_ENDS_MS = [2900, 7400];
export const VOXT_TRANSCRIBE_CUE_TEXT = ['Good morning.', 'See you at noon.'];

// Constructed nine-second stretch with no 450 ms pause: the 7-second cap cuts it.
// The input quiet window is 6.45–6.55 s; the first speech frame is buffered twice,
// so the reported cut moves one 10 ms frame later, to 6.51 s.
export const VOXT_TRANSCRIBE_LONG_SECONDS = 9;
export const VOXT_TRANSCRIBE_INPUT_QUIET_MS = 6500;
export const VOXT_TRANSCRIBE_CUT_MS = 6510;
export const VOXT_TRANSCRIBE_REMAIN_MS = VOXT_TRANSCRIBE_LONG_SECONDS * 1000 - VOXT_TRANSCRIBE_CUT_MS;

// Public request-line cap (Voxt/internal/fileasr/socket.go).
export const VOXT_TRANSCRIBE_MAX_REQUEST_BYTES = 4096;

// Public model catalogue: the default Qwen3-ASR 1.7B (8bit) snapshot and the
// Silero VAD it needs (Voxt/internal/models/catalog.go). Decimal MB/GB.
export const VOXT_MODEL_FILE_COUNT = 9;
export const VOXT_MODEL_WEIGHTS_BYTES = 2463307541;
export const VOXT_MODEL_VOCAB_BYTES = 2776833;
export const VOXT_MODEL_TOTAL_BYTES = 2467856503;
export const VOXT_MODEL_TOTAL_GB = VOXT_MODEL_TOTAL_BYTES / 1_000_000_000;
export const VOXT_MODEL_VAD_BYTES = 1238323;
export const VOXT_MODEL_JOB_BYTES = VOXT_MODEL_TOTAL_BYTES + VOXT_MODEL_VAD_BYTES;
export const VOXT_MODEL_VAD_FILE_COUNT = 2;
// Fresh install only: the job also carries the VAD's two files; a later job skips it.
export const VOXT_MODEL_JOB_FILE_COUNT = VOXT_MODEL_FILE_COUNT + VOXT_MODEL_VAD_FILE_COUNT;

// Public 0.1.0-beta.1 release sizes (Voxt/docs/release.md): app 280 MB, dmg 45 MB.
export const VOXT_APP_MB = 280;
export const VOXT_APP_DMG_MB = 45;
export const VOXT_MODEL_APP_RATIO = VOXT_MODEL_TOTAL_BYTES / 1_000_000 / VOXT_APP_MB;

// Public download and speech-runtime defaults (internal/models/manager.go,
// internal/omni/runtime.go).
export const VOXT_DOWNLOAD_RESERVE_GB = 2;
export const VOXT_SERVER_IDLE_MINUTES = 10;
export const VOXT_SERVER_START_TIMEOUT_S = 180;
export const VOXT_UPDATE_CHECK_HOURS = 24;
export const VOXT_UPDATE_BUNDLE_WATCH_MINUTES = 1;

// Pinned snapshot shown on the stage.
export const VOXT_MODEL_REPO = 'mlx-community/Qwen3-ASR-1.7B-8bit';
export const VOXT_MODEL_COMMIT = 'a8379a2e2f9e313c9292cdf1af4055ab56d50d55';

// Public meeting capture modes (Voxt/internal/meeting/mode.go, types.go; the UI
// labels are Voxt/settings_meeting_view_state.go:42-46).
export const VOXT_MEETING_MODE_COUNT = 3;
export const VOXT_MEETING_FULL_TRACK_COUNT = 2;
export const VOXT_MEETING_SINGLE_TRACK_COUNT = 1;

// Both meeting tracks are 16 kHz mono PCM16 (Ch. 3), one WAV per track.
export const VOXT_MEETING_TRACK_BYTES_PER_SECOND = VOXT_PCM_BYTES_PER_SECOND;
export const VOXT_MEETING_HOUR_SECONDS = 3600;
export const VOXT_MEETING_TRACK_HOUR_BYTES = VOXT_MEETING_TRACK_BYTES_PER_SECOND * VOXT_MEETING_HOUR_SECONDS;
export const VOXT_MEETING_TRACK_HOUR_MB = VOXT_MEETING_TRACK_HOUR_BYTES / 1_000_000;
export const VOXT_MEETING_FULL_HOUR_MB = VOXT_MEETING_FULL_TRACK_COUNT * VOXT_MEETING_TRACK_HOUR_MB;

// Public disk floors (Voxt/internal/meeting/disk.go): Start needs 1.5 GiB free,
// and recording interrupts itself below 0.9 GiB free (disk_watch.go).
export const VOXT_MEETING_DISK_START_GIB = 1.5;
export const VOXT_MEETING_DISK_RECORD_GIB = 0.9;

// A failed meeting whose settings keep no audio holds its recording seven days
// (finalize.go:474), then the hourly sweep deletes it (history_retry.go:89).
export const VOXT_MEETING_FAILED_KEEP_DAYS = 7;
export const VOXT_MEETING_FAILED_KEEP_HOURS = VOXT_MEETING_FAILED_KEEP_DAYS * 24;
export const VOXT_MEETING_SWEEP_HOURS = 1;

// Public live-commit rules (Voxt/internal/meeting/committer.go:10-15): a phrase
// commits after 750 ms of quiet, or after a shorter 300 ms pause once the phrase
// has run 4 s, and one live segment never exceeds 8 s.
export const VOXT_LIVE_COMMIT_QUIET_MS = 750;
export const VOXT_LIVE_LONG_PHRASE_S = 4;
export const VOXT_LIVE_SHORT_PAUSE_MS = 300;
export const VOXT_LIVE_SEGMENT_MAX_S = 8;

// Public chunk planner (Voxt/internal/meeting/chunks.go:10-13, 26-57): a file
// read cuts half-open sample ranges at most 60 s apart by default, or at the
// remote ASR's smaller cap when it sets one.
export const VOXT_CHUNK_MAX_S = 60;

// Public live-stream rotation (Voxt/internal/meeting/live.go:12-13): one stream
// runs at most 10 minutes, and 30 silent seconds without updates restarts it.
export const VOXT_LIVE_STREAM_MAX_MINUTES = 10;
export const VOXT_LIVE_STALE_PARTIAL_S = 30;

// Public echo check (Voxt/internal/meeting/echo.go:15-23): a mic line whose
// words within ±2 s of system speech share 3-word runs over at least half the
// line is dropped whole, never rewritten.
export const VOXT_ECHO_SLACK_S = 2;
export const VOXT_ECHO_RUN_WORDS = 3;
export const VOXT_ECHO_SHARE_PERCENT = 50;

// A full meeting's final pass reads its tracks one at a time (finalize.go:48-76).
export const VOXT_FINAL_PASS_TRACK_COUNT = 2;

// Constructed teaching example: the live pass commits four mic lines at pauses;
// the final pass re-reads the whole file and returns three.
export const VOXT_LIVE_LINE_COUNT = 4;
export const VOXT_FINAL_LINE_COUNT = 3;

// Public MTD diarize pass (Voxt/internal/meeting/finalize.go:175-196,
// chunks.go:26-38): one request covers at most two minutes, and a hard cut
// restarts one second early. The native decoder's own split is 20 minutes.
export const VOXT_MTD_CHUNK_MAX_MINUTES = 2;
export const VOXT_MTD_HARD_OVERLAP_S = 1;
export const VOXT_MTD_NATIVE_SPLIT_MINUTES = 20;

// MTD knows two languages (Voxt/internal/omni/models.go:267-268).
export const VOXT_MTD_LANGUAGE_COUNT = 2;

// The carry holds the last labeled lines, trimmed to a 300-rune screen; anchors
// come from the last eight labeled lines, and a one-word line anchors nothing
// (finalize.go:258-272, 321-347).
export const VOXT_MTD_CARRY_MAX_RUNES = 300;
export const VOXT_MTD_ANCHOR_TAIL_LINES = 8;
export const VOXT_MTD_ANCHOR_MIN_WORDS = 2;

// Public multi-speaker sample (Voxt/docs/MTDEvaluation.zh-CN.md, 2026-11-16):
// synthetic voices spliced with 1.5 s of quiet; 2/3/4 speakers, 11 of 11
// segment labels under the old scoring rule, three identical rounds; text
// error 1.1-2.9% against 17.9% for the plain-text instruction.
export const VOXT_MTD_EVAL_SPEAKER_COUNTS = [2, 3, 4];
export const VOXT_MTD_EVAL_SEGMENTS = 11;
export const VOXT_MTD_EVAL_LABELS_CORRECT = 11;
export const VOXT_MTD_EVAL_ROUNDS = 3;
export const VOXT_MTD_EVAL_GAP_S = 1.5;
export const VOXT_MTD_EVAL_ERR_MIN_PERCENT = 1.1;
export const VOXT_MTD_EVAL_ERR_MAX_PERCENT = 2.9;
export const VOXT_MTD_PLAIN_ERR_PERCENT = 17.9;

// Constructed teaching example: a three-minute system track with two voices.
// Request 1 covers 0:00-2:00; request 2 restarts one second early, at 1:59.
export const VOXT_MTD_DEMO_TRACK_MINUTES = 3;
export const VOXT_MTD_DEMO_REQUEST_COUNT = 2;

// Public correction batching (Voxt/internal/meeting/correct.go:31-34): one
// request holds at most 250 lines and 20,000 runes of transcript text.
export const VOXT_CORRECT_BATCH_LINES = 250;
export const VOXT_CORRECT_BATCH_RUNES = 20000;

// Public summary windowing (Voxt/internal/meeting/summary.go:15-17 and
// GenerateSummary): 12,000-rune windows, intermediate summaries capped at
// 4,000 runes before the next round.
export const VOXT_SUMMARY_WINDOW_MAX_RUNES = 12000;
export const VOXT_SUMMARY_INTERMEDIATE_MAX_RUNES = 4000;

// Public follow-up context (Voxt/internal/meeting/followup.go:11-14): up to
// three 6,000-rune transcript windows, picked by the question's words.
export const VOXT_FOLLOWUP_WINDOW_MAX_RUNES = 6000;
export const VOXT_FOLLOWUP_MAX_WINDOWS = 3;

// Constructed teaching meeting for Ch. 15: five stored lines, "Thursday plan".
// The same call at full length is 100,000 runes, about three hours of talk.
export const VOXT_POST_MEETING_LINES = 5;
export const VOXT_LONG_MEETING_RUNES = 100000;
export const VOXT_LONG_SUMMARY_WINDOWS = Math.ceil(VOXT_LONG_MEETING_RUNES / VOXT_SUMMARY_WINDOW_MAX_RUNES);
export const VOXT_LONG_FOLLOWUP_WINDOWS = Math.ceil(VOXT_LONG_MEETING_RUNES / VOXT_FOLLOWUP_WINDOW_MAX_RUNES);

// Public log service (Voxt/internal/logs/logs.go:28-33,64-70 @ a6e2fc6d):
// an in-memory ring of the newest 2,000 lines, written to voxtnew.log plus
// two rotated files, each capped at 5 MB.
export const VOXT_LOG_RING_LINES = 2000;
export const VOXT_LOG_MAX_FILE_BYTES = 5 << 20;
export const VOXT_LOG_KEEP_FILES = 2;

// Doubao's stream decoder returns a text-frame error with the frame text clipped
// to 200 bytes (Voxt/internal/asr/doubao/stream.go:92-94 @ a6e2fc6d); run.endFailed
// logs that error, so a malformed text frame can carry up to this many bytes into
// a warning line even when Privacy.LogText is off.
export const VOXT_MALFORMED_TEXT_FRAME_LOG_BYTES = 200;

// Public diagnostics report (Voxt/settings_about_controller.go:265-271): the
// prefilled bug issue carries the diagnostics text truncated to 5,000 bytes
// (Go len/diag[:n] count bytes, so non-ASCII text can be cut mid-character).
export const VOXT_ISSUE_BODY_MAX_BYTES = 5000;

// Public eval set (Voxt/docs/eval.md:5-25 @ a6e2fc6d): 29 short clips
// (169 s in all) and 2 long ones (95 s and 104 s), all synthetic Qwen3-TTS
// voices; the doc warns real dictation scores worse.
export const VOXT_EVAL_SHORT_CLIPS = 29;
export const VOXT_EVAL_SHORT_SECONDS = 169;
export const VOXT_EVAL_LONG_CLIPS = 2;
export const VOXT_EVAL_LONG_SECONDS = [95, 104];
export const VOXT_EVAL_CLIP_COUNT = VOXT_EVAL_SHORT_CLIPS + VOXT_EVAL_LONG_CLIPS;

// Public dictionary eval (Voxt/docs/eval.md, dictionary section): of 10
// dictated terms on asr.accurate, 7 landed with the dictionary as context,
// 4 without.
export const VOXT_EVAL_DICT_CLIPS = 5;
export const VOXT_EVAL_DICT_TERMS = 10;
export const VOXT_EVAL_DICT_WITH = 7;
export const VOXT_EVAL_DICT_WITHOUT = 4;
// One eval clip (Voxt/testdata/eval/clips.json, dict-1 @ a6e2fc6d):
// heard without the dictionary gives "Vox Tunew"; on asr.accurate the
// dictionary fixes VoxtNew (Voxt/docs/eval.md).
export const VOXT_EVAL_DICT_CLIP_ID = 'dict-1';
export const VOXT_EVAL_DICT_CLIP_TEXT = 'VoxtNew 的新版本用 MLX 在本地跑语音模型。';
export const VOXT_EVAL_DICT_CLIP_TERM = 'VoxtNew';
export const VOXT_EVAL_DICT_CLIP_WRONG = 'Vox Tunew';
export const VOXT_EVAL_DICT_MODEL = 'asr.accurate';

// Public test-file count at sglang-omni a6e2fc6d (git ls-tree, Voxt/**):
// 515 Go test files; the root package holds 258, internal/ 256, scripts/ 1.
export const VOXT_TEST_FILE_COUNT = 515;
export const VOXT_TEST_ROOT_FILES = 258;
export const VOXT_TEST_SESSION_FILES = 53;
export const VOXT_TEST_MEETING_FILES = 36;
export const VOXT_TEST_ASR_FILES = 16;
export const VOXT_TEST_OMNI_FILES = 13;
export const VOXT_TEST_LLM_FILES = 10;
export const VOXT_TEST_COMPOSE_FILES = 8;
export const VOXT_TEST_OTHER_FILES =
  VOXT_TEST_FILE_COUNT - VOXT_TEST_ROOT_FILES - VOXT_TEST_SESSION_FILES -
  VOXT_TEST_MEETING_FILES - VOXT_TEST_ASR_FILES - VOXT_TEST_OMNI_FILES -
  VOXT_TEST_LLM_FILES - VOXT_TEST_COMPOSE_FILES;

// TestSplitPCM fixture (Voxt/internal/asr/split_test.go:13-21 @ a6e2fc6d):
// 10 s of sound with a 300 ms pause starting at 8.5 s, pieces of at most 9 s.
// The pinned SplitPCM looks at 100 ms windows stepped by 50 ms back through
// the last quarter of the 9 s piece; the first quiet window ends at 8.8 s,
// so the cut lands at its middle, 8.75 s, leaving pieces of 8.75 s and 1.25 s.
export const VOXT_SPLIT_TEST_SECONDS = 10;
export const VOXT_SPLIT_TEST_PAUSE_AT_SECONDS = 8.5;
export const VOXT_SPLIT_TEST_PAUSE_SECONDS = 0.3;
export const VOXT_SPLIT_TEST_MAX_SECONDS = 9;
export const VOXT_SPLIT_TEST_FIRST_PIECE_SECONDS = 8.75;
export const VOXT_SPLIT_TEST_SECOND_PIECE_SECONDS =
  VOXT_SPLIT_TEST_SECONDS - VOXT_SPLIT_TEST_FIRST_PIECE_SECONDS;

// Public manual checklist (Voxt/docs/manual-test.md): about 80 minutes of
// real-Mac checks for what automated tests cannot reach.
export const VOXT_MANUAL_TEST_MINUTES = 80;

// Rewrite's input box (Voxt/rewrite_box.go:49-51 @ 96e99a8c): the box holds,
// and one request sends, at most 4 pictures.
export const VOXT_BOX_MAX_IMAGES = 4;

// Selection-read budgets (Voxt/internal/session/run_selection.go:19-25): a
// caret-only reading waits out a 600 ms settle, polling every 60 ms (a
// selection made with ⌘A in the shortcut's motion can lag); the helper's ⌘C
// waits up to 800 ms for held shortcut modifiers to lift, then has 300 ms
// for the clipboard to change.
export const VOXT_SELECTION_SETTLE_MS = 600;
export const VOXT_SELECTION_POLL_MS = 60;
export const VOXT_SELECTION_MODIFIER_WAIT_MS = 800;
export const VOXT_SELECTION_COPY_MS = 300;

// Rewrite's own copy budget and retry spacing (Voxt/internal/session/
// session.go:366-370; run_selection.go:107-109): a long selection's copy
// gets 1,500 ms; while the shortcut's keys stay down the read retries every
// 100 ms, the last time once the recording ends.
export const VOXT_REWRITE_COPY_MS = 1500;
export const VOXT_SELECTION_RETRY_MS = 100;

// Streaming answer publish rate (Voxt/internal/session/write.go:17-18): a
// streaming answer is published at most every 40 ms.
export const VOXT_DRAFT_EVERY_MS = 40;

// Snippet limits (Voxt/internal/snippet/snippet.go:42-44 @ 7ac7e3f2): a
// trigger is at most 80 characters, a snippet's text at most 10,000, and a
// trigger only in Chinese, Japanese or Korean takes at least 3 characters,
// because it matches inside longer words too.
export const VOXT_SNIPPET_MAX_TRIGGER = 80;
export const VOXT_SNIPPET_MAX_TEXT = 10000;
export const VOXT_SNIPPET_MIN_WORDLESS = 3;

// Snippet import limits (Voxt/internal/snippet/import.go:11-12): a file is
// at most 3 MB and at most 1,000 items are read from it.
export const VOXT_SNIPPET_MAX_IMPORT_MB = 3;
export const VOXT_SNIPPET_MAX_IMPORT_ITEMS = 1000;

// Snippet import notice (Voxt/snippets_import.go:99-100): what an import
// did shows in the middle of the list for 2 s, or 3 s when it skipped some.
export const VOXT_SNIPPET_NOTICE_S = 2;
export const VOXT_SNIPPET_NOTICE_SKIPPED_S = 3;

// Answer card (Voxt/session_answer.go:307-308 @ ff251f73): Copy's mark shows
// for 2 s.
export const VOXT_CARD_COPY_MARK_S = 2;

// Session chips (Voxt/session_slots.go:265-267): the current session's chip
// shows at most 18 columns of its title, the other sessions' chips 8; a
// wide (CJK) character takes two columns.
export const VOXT_SESSION_TITLE_MAX = 18;
export const VOXT_SESSION_SHORT_MAX = 8;

// Session title request (Voxt/session_title.go:21-25): Rewrite's language
// model is asked for a title with the instruction's first 1,000 runes and
// 15 s at most; a name the user types is at most 40 characters
// (session_title.go:89-90).
export const VOXT_SESSION_TITLE_INPUT = 1000;
export const VOXT_SESSION_TITLE_TIMEOUT_S = 15;
export const VOXT_SESSION_NAME_MAX = 40;

// Reopen card menu (Voxt/session_restore.go:21-24): up to 5 conversations,
// the newest turn under 24 hours old and not inserted.
export const VOXT_REOPEN_CARD_LIMIT = 5;
export const VOXT_REOPEN_CARD_MAX_AGE_H = 24;

// Library export (Voxt/settings_storage_library.go:32 @ ff251f73): the export
// runs with a 5-minute timeout.
export const VOXT_LIBRARY_EXPORT_TIMEOUT_MIN = 5;

// Library schema check (Voxt/internal/datadir/library.go:68; migrations
// 001–013 at ff251f73): an import is refused unless its schema version is
// between 1 and this build's migration count.
export const VOXT_LIBRARY_SCHEMA_MAX = 13;

// Public performance measurements quoted in the deep dives (docs/plan-voxt.md:
// "数字进 src/voxt/numbers.ts，组件从它推导"). One block per PR; the deep text
// keeps the measurement head, machine, sample and boundary, while the values
// below are the source of record. A deep number that drifts from these is a
// defect. Chapters: compose-and-cleanup, speech-recognition-routes,
// models-and-app-updates, logs-tests-and-evaluation.

// Ch. 6, stop-to-text #2214: one synthetic voice, single shots, evidence C.
export const VOXT_PERF_2214_FIRST_LIVE_HYPOTHESIS_S = 2.573;
export const VOXT_PERF_2214_BATCH_ASR_S = 12.531;
export const VOXT_PERF_2214_CLEANUP_S = 1.386;

// Ch. 6, request construction #4728: allocations per request, 3-run median.
export const VOXT_PERF_4728_PCM60_ALLOC_BEFORE_B = 3861533;
export const VOXT_PERF_4728_PCM60_ALLOC_AFTER_B = 9881;
export const VOXT_PERF_4728_PCM120_ALLOC_BEFORE_B = 7695096;
export const VOXT_PERF_4728_PCM120_ALLOC_AFTER_B = 9877;

// Ch. 6, shared PCM decode #4727: microseconds per clip, median of 10 cohorts.
export const VOXT_PERF_4727_US_24K_BEFORE = 45.60;
export const VOXT_PERF_4727_US_24K_AFTER = 32.91;
export const VOXT_PERF_4727_US_16K_BEFORE = 31.30;
export const VOXT_PERF_4727_US_16K_AFTER = 22.57;
export const VOXT_PERF_4727_US_60S_BEFORE = 369.54;
export const VOXT_PERF_4727_US_60S_AFTER = 264.44;
export const VOXT_PERF_4727_PEAK_BYTES_BEFORE = 9600706;
export const VOXT_PERF_4727_PEAK_BYTES_AFTER = 3874819;

// Ch. 4, faster Finals and pieces #4747: ASR-alone mean/median/p90 in ms on
// 150 clips; the PR body gives no measurement SHA and was not re-run after merge.
export const VOXT_PERF_4747_ASR_MEAN_BEFORE_MS = 369;
export const VOXT_PERF_4747_ASR_MEAN_AFTER_MS = 257;
export const VOXT_PERF_4747_ASR_MEDIAN_BEFORE_MS = 332;
export const VOXT_PERF_4747_ASR_MEDIAN_AFTER_MS = 238;
export const VOXT_PERF_4747_ASR_P90_BEFORE_MS = 665;
export const VOXT_PERF_4747_ASR_P90_AFTER_MS = 386;
export const VOXT_PERF_4747_CLEANUP_SLOWER_HAIKU_MS = 33;
export const VOXT_PERF_4747_CLEANUP_SLOWER_DEEPSEEK_MS = 14;
export const VOXT_PERF_4747_TOTAL_GAIN_HAIKU_MS = 79;
export const VOXT_PERF_4747_TOTAL_GAIN_DEEPSEEK_MS = 99;
export const VOXT_PERF_4747_ASR_GAIN_MS = 112;
export const VOXT_PERF_4747_FINAL_TEXT_MATCH = 144;
export const VOXT_PERF_4747_FINAL_TEXT_TOTAL = 150;

// Ch. 3, microphone starts at once #4750: first PCM after choosing the default
// input, ms, built-in 48 kHz mic at 4cab6d9; the PR is closed, landed via #4800.
export const VOXT_PERF_4750_FIRST_PCM_BEFORE_MS = 320.2;
export const VOXT_PERF_4750_FIRST_PCM_AFTER_MS = 245.7;

// Ch. 4, segmented recognition #2549: Final p50/p95 and preview p50/p95 in ms,
// plus throughput in audio-seconds per second.
export const VOXT_PERF_2549_FINAL_P50_BEFORE_MS = 194;
export const VOXT_PERF_2549_FINAL_P95_BEFORE_MS = 279;
export const VOXT_PERF_2549_FINAL_P50_AFTER_MS = 111;
export const VOXT_PERF_2549_FINAL_P95_AFTER_MS = 145;
export const VOXT_PERF_2549_THROUGHPUT_BEFORE = 21.0;
export const VOXT_PERF_2549_THROUGHPUT_AFTER = 49.8;
export const VOXT_PERF_2549_PREVIEW_P50_BEFORE_MS = 202;
export const VOXT_PERF_2549_PREVIEW_P95_BEFORE_MS = 1207;
export const VOXT_PERF_2549_PREVIEW_P50_AFTER_MS = 197;
export const VOXT_PERF_2549_PREVIEW_P95_AFTER_MS = 2518;

// Ch. 4, speculative decode #3285: tokens per second for 1.7B 8bit and 0.6B
// 4bit, and the 18-minute single-chunk regression in seconds.
export const VOXT_PERF_3285_DECODE_1_7B_BEFORE = 57;
export const VOXT_PERF_3285_DECODE_1_7B_AFTER = 189;
export const VOXT_PERF_3285_DECODE_0_6B_BEFORE = 244;
export const VOXT_PERF_3285_DECODE_0_6B_AFTER = 402;
export const VOXT_PERF_3285_LONG_CHUNK_BEFORE_S = 30.4;
export const VOXT_PERF_3285_LONG_CHUNK_AFTER_S = 34.6;
export const VOXT_PERF_3285_LONG_CHUNK_SPEEDUP =
  Math.round(VOXT_PERF_3285_LONG_CHUNK_BEFORE_S / VOXT_PERF_3285_LONG_CHUNK_AFTER_S * 100) / 100;

// Ch. 4, Ming3 MTP #3580: total seconds, and #3604's extra speedup on
// total/median/P95 in percent.
export const VOXT_PERF_3580_TOTAL_BEFORE_S = 328.42;
export const VOXT_PERF_3580_TOTAL_AFTER_S = 302.88;
export const VOXT_PERF_3580_TOTAL_SPEEDUP =
  Math.round(VOXT_PERF_3580_TOTAL_BEFORE_S / VOXT_PERF_3580_TOTAL_AFTER_S * 100) / 100;
export const VOXT_PERF_3604_TOTAL_GAIN_PERCENT = 3.5;
export const VOXT_PERF_3604_MEDIAN_GAIN_PERCENT = 2.1;
export const VOXT_PERF_3604_P95_GAIN_PERCENT = 4.7;

// Ch. 4, prefill and reuse #4589: Final ms with no dictionary, 30 terms and
// 463 terms.
export const VOXT_PERF_4589_FINAL_NONE_BEFORE_MS = 535;
export const VOXT_PERF_4589_FINAL_NONE_AFTER_MS = 290;
export const VOXT_PERF_4589_FINAL_30_BEFORE_MS = 643;
export const VOXT_PERF_4589_FINAL_30_AFTER_MS = 304;
export const VOXT_PERF_4589_FINAL_463_BEFORE_MS = 2769;
export const VOXT_PERF_4589_FINAL_463_AFTER_MS = 382;

// Ch. 4, long-audio reuse #4593: Final ms and the measured speedup.
export const VOXT_PERF_4593_NONE_BEFORE_MS = 1262;
export const VOXT_PERF_4593_NONE_AFTER_MS = 716;
export const VOXT_PERF_4593_NONE_SPEEDUP = 1.76;
export const VOXT_PERF_4593_463_BEFORE_MS = 3618;
export const VOXT_PERF_4593_463_AFTER_MS = 879;
export const VOXT_PERF_4593_463_SPEEDUP = 4.12;

// Ch. 6, early cleanup #4295: cleanups before and after the stop, and the
// result bar's clean-up time.
export const VOXT_PERF_4295_CLEANUPS_BEFORE_STOP = 19;
export const VOXT_PERF_4295_CLEANUPS_AFTER_STOP = 1;
export const VOXT_PERF_4295_RESULT_BAR_S = 4.0;

// Ch. 6, fake-clock presentation #4612: Stop to first cleaned presentation,
// three scenarios, in ms.
export const VOXT_PERF_4612_SCENARIO_A_BEFORE_MS = 1000;
export const VOXT_PERF_4612_SCENARIO_A_AFTER_MS = 300;
export const VOXT_PERF_4612_SCENARIO_B_BEFORE_MS = 1000;
export const VOXT_PERF_4612_SCENARIO_B_AFTER_MS = 400;
export const VOXT_PERF_4612_SCENARIO_C_BEFORE_MS = 400;
export const VOXT_PERF_4612_SCENARIO_C_AFTER_MS = 300;

// Ch. 6, whole-dictation HeadStart #4618: Stop-to-insert p50/p90 in ms, the
// paired median delta, its 95% interval and the faster-clip count.
export const VOXT_PERF_4618_P50_BEFORE_MS = 1199;
export const VOXT_PERF_4618_P90_BEFORE_MS = 2425;
export const VOXT_PERF_4618_P50_AFTER_MS = 804;
export const VOXT_PERF_4618_P90_AFTER_MS = 1543;
export const VOXT_PERF_4618_PAIRED_MEDIAN_DELTA_MS = -395;
export const VOXT_PERF_4618_INTERVAL_LOW_MS = -515;
export const VOXT_PERF_4618_INTERVAL_HIGH_MS = -288;
export const VOXT_PERF_4618_FASTER_CLIPS = 94;
export const VOXT_PERF_4618_TOTAL_CLIPS = 150;

// Ch. 6, local clean-up while speaking #4643: Stop-to-text median and P90 in
// seconds, plus the shared-resource cost for ASR Final and first preview.
export const VOXT_PERF_4643_STOP_TEXT_BEFORE_S = 1.69;
export const VOXT_PERF_4643_STOP_TEXT_AFTER_S = 0.94;
export const VOXT_PERF_4643_P90_BEFORE_S = 4.04;
export const VOXT_PERF_4643_P90_AFTER_S = 3.14;
export const VOXT_PERF_4643_ASR_FINAL_BEFORE_S = 0.44;
export const VOXT_PERF_4643_ASR_FINAL_AFTER_S = 0.48;
export const VOXT_PERF_4643_PREVIEW_BEFORE_S = 0.45;
export const VOXT_PERF_4643_PREVIEW_AFTER_S = 0.51;

// Ch. 6, fallback in pieces #4722: Stop-to-first-cleaned-text and
// Stop-to-cleanup-done in seconds, the request count, text similarity, the
// evaluation diff and the third pair's saving.
export const VOXT_PERF_4722_FIRST_CLEANED_BEFORE_S = 11.41;
export const VOXT_PERF_4722_FIRST_CLEANED_AFTER_S = 1.90;
export const VOXT_PERF_4722_CLEANUP_DONE_BEFORE_S = 27.13;
export const VOXT_PERF_4722_CLEANUP_DONE_AFTER_S = 15.84;
export const VOXT_PERF_4722_REQUESTS_BEFORE = 5;
export const VOXT_PERF_4722_REQUESTS_AFTER = 12;
export const VOXT_PERF_4722_SIMILARITY_LOW = 0.980;
export const VOXT_PERF_4722_SIMILARITY_HIGH = 0.986;
export const VOXT_PERF_4722_EVAL_DIFF_LOW_PERCENT = 0.91;
export const VOXT_PERF_4722_EVAL_DIFF_HIGH_PERCENT = 2.46;
export const VOXT_PERF_4722_THIRD_PAIR_SAVED_S = 1.75;

// Ch. 11, startup. #2231: calls per 10 s idle, before and after. #2304:
// warm key-to-inserted seconds. #4407: server ready, warm-ready request and
// cold total. #4497: cold and warm first-text ms. #2833: the activation index
// that first failed and the count that passed after the VAD fix.
export const VOXT_PERF_2231_CALLS_BEFORE = 10;
export const VOXT_PERF_2231_CALLS_AFTER = 1;
export const VOXT_PERF_2304_VERBATIM_S = 0.20;
export const VOXT_PERF_2304_CLEAN_S = 0.65;
export const VOXT_PERF_4407_SERVER_READY_BEFORE_S = 0.099;
export const VOXT_PERF_4407_SERVER_READY_AFTER_S = 0.882;
export const VOXT_PERF_4407_WARM_READY_BEFORE_S = 1.928;
export const VOXT_PERF_4407_WARM_READY_AFTER_S = 1.203;
export const VOXT_PERF_4407_COLD_TOTAL_BEFORE_S = 2.027;
export const VOXT_PERF_4407_COLD_TOTAL_AFTER_S = 2.085;
export const VOXT_PERF_4497_COLD_FIRST_TEXT_BEFORE_MS = 3353.2;
export const VOXT_PERF_4497_COLD_FIRST_TEXT_AFTER_MS = 2799.1;
export const VOXT_PERF_4497_WARM_FIRST_TEXT_BEFORE_MS = 2396.0;
export const VOXT_PERF_4497_WARM_FIRST_TEXT_AFTER_MS = 1851.5;
export const VOXT_PERF_2833_FIRST_FAILED_ACTIVATION = 65;
export const VOXT_PERF_2833_PASSING_ACTIVATIONS = 70;

// Ch. 16, measurement caliber. #3807: root-package CI wall median in seconds
// and its percent change. #4697: Claude scores and Stop-to-insert p50 in ms on
// two different replay batches.
export const VOXT_PERF_3807_WALL_MEDIAN_BEFORE_S = 91.89;
export const VOXT_PERF_3807_WALL_MEDIAN_AFTER_S = 82.12;
export const VOXT_PERF_3807_WALL_DELTA_PERCENT = -10.6;
export const VOXT_PERF_4697_HAIKU_SCORE = 80.4;
export const VOXT_PERF_4697_HAIKU_P50_MS = 879;
export const VOXT_PERF_4697_SECOND_HAIKU_MS = 800;
export const VOXT_PERF_4697_SECOND_HAIKU_SCORE = 74.2;
export const VOXT_PERF_4697_SONNET_MS = 1435;
export const VOXT_PERF_4697_SONNET_SCORE = 76.6;

// Ch. 21, moving from Voxt 1.x. Public bundle ids (Voxt 2's and the previous
// Swift app's), the previous release named in its migration guide, the
// dictionary limits the import applies, and the import's 10-minute budget.
export const VOXT_LEGACY_BUNDLE_ID = 'com.voxt.Voxt';
export const VOXT_NEW_BUNDLE_ID = 'dev.hehehai.voxtnew';
export const VOXT_LEGACY_LAST_VERSION = '1.16.3';
export const VOXT_LEGACY_IMPORT_TIMEOUT_MIN = 10;
export const VOXT_LEGACY_DICT_EXPORT_VERSION = 3;

// Ch. 22, Home's Looking back. The calendar is 22 weeks of one square a day,
// with four shades (internal/activity: homeActivityWeeks, Levels, Level).
// VOXT_ACTIVITY_DAYS is a constructed log: day i (0 = the oldest square,
// 21 * 7 + 2 = 149 = today), with the four tallies one finished result adds
// (count, chars, spoken chars, audio_ms). 2026-12-01 is a Tuesday, so today
// sits on row 2 of the last week and rows 3-6 after it are days not here yet.
// The three numbers beside the calendar are derived from it in the component,
// never typed in.
export const VOXT_ACTIVITY_WEEKS = 22;
export const VOXT_ACTIVITY_DAYS = [
  { i: 149, count: 4, chars: 3200, spoken: 3600, audioMs: 1_500_000 },
  { i: 148, count: 3, chars: 2100, spoken: 2400, audioMs: 1_000_000 },
  { i: 147, count: 5, chars: 2800, spoken: 3100, audioMs: 1_300_000 },
  { i: 141, count: 2, chars: 1600, spoken: 1800, audioMs: 750_000 },
  { i: 134, count: 6, chars: 3400, spoken: 3900, audioMs: 1_600_000 },
  { i: 116, count: 1, chars: 900, spoken: 1000, audioMs: 420_000 },
  { i: 96, count: 12, chars: 5200, spoken: 5800, audioMs: 2_400_000 },
  { i: 76, count: 3, chars: 1800, spoken: 2000, audioMs: 830_000 },
  { i: 56, count: 2, chars: 1200, spoken: 1300, audioMs: 540_000 },
  { i: 36, count: 4, chars: 2100, spoken: 2300, audioMs: 960_000 },
  { i: 16, count: 1, chars: 700, spoken: 800, audioMs: 330_000 },
];
// One finished result, as Step 2 adds it: "Send it to Priya." is 17 runes
// with 3 spaces; countChars drops spaces, so it is 14 characters.
export const VOXT_ACTIVITY_ONE_RESULT_CHARS = 14;
export const VOXT_ACTIVITY_ONE_RESULT_AUDIO_MS = 5000;

// Ch. 26, the settings page. A constructed page the user has built and the
// fresh-install defaults, both shaped like internal/settings' Settings document
// (privacy.keepHistory, privacy.keepAudio, appearance.*). The ranges are the
// ones normalize() enforces at start (service.go): transparency 5-15, scale
// snapped to the nearest offered value, opening length only 3000/2000/1000.
export const VOXT_SETTINGS_DEMO = {
  keepHistory: false,
  keepAudio: true,
  scale: 1.1,
  windowTransparency: 8,
  openingMillis: 3000,
  mainLanguage: 'zh',
};
export const VOXT_SETTINGS_DEFAULT = {
  keepHistory: true,
  keepAudio: false,
  scale: 1,
  windowTransparency: 8,
  openingMillis: 2000,
  mainLanguage: '',
};
export const VOXT_SETTINGS_TRANSPARENCY_MIN = 5;
export const VOXT_SETTINGS_TRANSPARENCY_MAX = 15;
export const VOXT_SETTINGS_SCALES = [0.9, 1, 1.1, 1.25];
export const VOXT_SETTINGS_OPENING_MS = [3000, 2000, 1000];
export const VOXT_SETTINGS_BAD_TRANSPARENCY = 20;
export const VOXT_SETTINGS_BAD_SCALE = 0.97;
// 1400 is nearer 1000 than 2000, so the result 2000 shows the default rule, not snapping.
export const VOXT_SETTINGS_BAD_OPENING_MS = 1400;

// Ch. 23, the floating pill. The pill's geometry is internal/overlay/layout:
// the row is IconSlot + Gap + WaveSlotW, height RowH; PillPadX/Y pad it. With
// one live line the face is RowH + LiveGap + LineH + 2*LivePadY tall; the
// text is at most LiveTextW wide. The default multi-line face wraps at
// LinesTextW up to LinesMax lines. The answer stream paces its draft at
// RevealMin..RevealMax characters a second (overlay_stream.go), and a session
// says what it waits for after Config.WaitNote (session.go).
export const VOXT_PILL_ICON_SLOT = 16;
export const VOXT_PILL_GAP = 10;
export const VOXT_PILL_WAVE_SLOT = 94;
export const VOXT_PILL_ROW_H = 28;
export const VOXT_PILL_PAD_X = 14;
export const VOXT_PILL_PAD_Y = 10;
export const VOXT_PILL_W = VOXT_PILL_ICON_SLOT + VOXT_PILL_GAP + VOXT_PILL_WAVE_SLOT + 2 * VOXT_PILL_PAD_X;
export const VOXT_PILL_H = VOXT_PILL_ROW_H + 2 * VOXT_PILL_PAD_Y;
export const VOXT_PILL_LIVE_PAD_X = 20;
export const VOXT_PILL_LIVE_PAD_Y = 12;
export const VOXT_PILL_LIVE_GAP = 8;
export const VOXT_PILL_LINE_H = 16;
export const VOXT_PILL_LIVE_H = VOXT_PILL_ROW_H + VOXT_PILL_LIVE_GAP + VOXT_PILL_LINE_H + 2 * VOXT_PILL_LIVE_PAD_Y;
export const VOXT_PILL_LIVE_TEXT_W = 260;
export const VOXT_PILL_LIVE_MAX_W = VOXT_PILL_LIVE_TEXT_W + 2 * VOXT_PILL_LIVE_PAD_X;
export const VOXT_PILL_LINES_TEXT_W = 480;
export const VOXT_PILL_LINES_W = VOXT_PILL_LINES_TEXT_W + 2 * VOXT_PILL_LIVE_PAD_X;
export const VOXT_PILL_LINES_MAX = 10;
export const VOXT_PILL_REVEAL_FRAME_MS = 33;
export const VOXT_PILL_REVEAL_MIN = 30;
export const VOXT_PILL_REVEAL_MAX = 160;
export const VOXT_PILL_REVEAL_CATCHUP_MS = 1000;
export const VOXT_PILL_WAIT_NOTE_MS = 400;
export const VOXT_PILL_LENGTH_WARN_S = 60;
export const VOXT_PILL_UPLOAD_WARN_S = 30;

// Ch. 23 constructed example values for the floating pill. The pace recurrence
// is overlay_stream.go's revealRunes; the limit values are invented. limitNoteFor
// is a priority switch: it shows the first true check, so both limits can be near
// at once and the length note still wins (overlay_limit_test.go's "both near").
export const VOXT_PILL_DEMO_WRITTEN = 340;
export const VOXT_PILL_DEMO_SHOWN = 200;
export const VOXT_PILL_DEMO_LENGTH_MAX_S = 600;   // 10:00 length limit (case A)
export const VOXT_PILL_DEMO_LENGTH_AT_S = 558;    // 9:18, 42 s left (case A)
export const VOXT_PILL_DEMO_UPLOAD_MAX_S = 780;   // 13:00 upload limit (cases B/C); also case D's length
export const VOXT_PILL_DEMO_UPLOAD_AT_S = 760;    // 12:40, 20 s before, only check 3 (case B)
export const VOXT_PILL_DEMO_UPLOAD_PAST_S = 785;  // 13:05, over (case C)
export const VOXT_PILL_DEMO_BOTH_AT_S = 750;      // 12:30, 30 s left on both limits (case D)
export const VOXT_PILL_DEMO_LINES_GROW = 8;    // constructed: below the cap, 188 tall
export const VOXT_PILL_DEMO_LINES_TEN = 10;    // ten lines, the tallest, 220
export const VOXT_PILL_DEMO_LINES_OVER = 12;   // constructed: two past the cap, still 220
export const VOXT_PILL_DEMO_LINES_ONE_MORE = 13; // constructed: a new word while scrolled up

// Ch. 24, noticing a meeting. Values are internal/meetdetect (Hold 1 s,
// ChatHold 2 min, Quiet 2 min), package main (meetingAskRest 8 s,
// meetingAskLater 2 min, meetingQuietAsk 5 min) and internal/meeting/quiet
// (8 dB over a 20th-percentile 30 s floor, 0.25 s of speech, 0.3 s gaps).
export const VOXT_DETECT_HOLD_SEC = 1;
export const VOXT_DETECT_HOLD_WAS_SEC = 3; // before 11-25
export const VOXT_DETECT_CHAT_HOLD_SEC = 120;
export const VOXT_DETECT_QUIET_SEC = 120;
export const VOXT_DETECT_CHAT_SAMPLE_ON_SEC = 30;  // constructed: chat time on the mic in the sample
export const VOXT_DETECT_CHAT_SAMPLE_OFF_SEC = 45; // constructed: shorter than Quiet, so the 30 s is held
export const VOXT_DETECT_ASK_REST_SEC = 8;
export const VOXT_DETECT_ASK_LATER_SEC = 120;
export const VOXT_DETECT_COMPACT_H = 40;
export const VOXT_QUIET_ASK_SEC = 300;
export const VOXT_QUIET_OVER_FLOOR_DB = 8;
export const VOXT_QUIET_FLOOR_WINDOW_SEC = 30;
export const VOXT_QUIET_SPEECH_HOLD_MS = 250;
export const VOXT_QUIET_SPEECH_GAP_MS = 300;
export const VOXT_QUIET_FLOOR_PCT = 0.2;
export const VOXT_QUIET_NOISE_LOW_DBFS = -42;
export const VOXT_QUIET_NOISE_HIGH_DBFS = -32;
export const VOXT_QUIET_FALSE_6DB = 352; // per 1000 minutes, replayed
export const VOXT_QUIET_FALSE_7DB = 47;
export const VOXT_QUIET_FALSE_8DB = 7;
export const VOXT_QUIET_SIM_RUNS = 1200; // 5-minute runs, no false positive
export const VOXT_QUIET_HEARD_DB = 15; // soft speech over noise heard in 5 s
export const VOXT_MEETING_SILERO_THRESHOLD = 0.5; // VADTuning default, internal/omni/models.go:288
export const VOXT_MEETING_SILERO_CHUNK_SAMPLES = 512; // VADTuning Chunk
export const VOXT_MEETING_SILERO_CHUNK_MS = (VOXT_MEETING_SILERO_CHUNK_SAMPLES / VOXT_CAPTURE_SAMPLE_RATE) * 1000; // 32 ms
export const VOXT_MEETING_SPEECH_FRAME_MS = 10; // internal/meeting/speech.go:9

// Ch. 25, exporting dictations for the ASR benchmark. Sources: Voxt/docs/
// dictation-collection.md and Voxt/scripts/collect-dictations.py. The
// one-second clip is constructed; 16 kHz mono 16-bit PCM gives 32,000 B/s.
export const VOXT_COLLECT_DEMO_SECONDS = 1;
export const VOXT_COLLECT_DEMO_BYTES = VOXT_COLLECT_DEMO_SECONDS * VOXT_PCM_BYTES_PER_SECOND;
export const VOXT_COLLECT_DEMO_WAV_BYTES = VOXT_COLLECT_DEMO_BYTES + VOXT_WAV_HEADER_BYTES;
export const VOXT_COLLECT_SKIP_REASON_COUNT = 7;
export const VOXT_COLLECT_ALIAS_MAX = 32;
export const VOXT_COLLECT_DEMO_ALIAS = 'ljx';
export const VOXT_COLLECT_ZIP_FILE_COUNT = 3; // audio/<id>.wav, entries.jsonl, manifest.json

// Ch. 27 (appendix), how Voxt reads a browser's front tab. Sources:
// Voxt/docs/helper-protocol.md §4, Voxt/docs/behavior.md §4.4/4.6/7.5,
// helper/Sources/VoxtNewHelper/Browser.swift and FrontApps.swift; the cost
// numbers come from Voxt/docs/chrome-accessibility-validation.md (Chrome
// 158, a 10,000-row page; frame time is p95, CPU and RSS are the median of
// three samples, one core = 100%; the "on" cell is "On + URL retries").
export const VOXT_BROWSER_MAX_NODES = 400;
export const VOXT_BROWSER_RETRY_MS = 150;
export const VOXT_BROWSER_ELEMENT_TIMEOUT_MS = 300;
export const VOXT_BROWSER_HOTKEY_READ_MS = 800;
export const VOXT_BROWSER_DETECT_READ_MS = 2000;
export const VOXT_BROWSER_TAB_AGAIN_SEC = 1;
export const VOXT_BROWSER_TAB_SECOND_SEC = 2;
export const VOXT_BROWSER_TAB_STEADY_SEC = 5;
export const VOXT_BROWSER_DEMO_HOST = 'meet.google.com';
export const VOXT_BROWSER_COST_CPU_OFF_PCT = 71;
export const VOXT_BROWSER_COST_CPU_ON_PCT = 79;
export const VOXT_BROWSER_COST_MEM_OFF_MIB = 1592;
export const VOXT_BROWSER_COST_MEM_ON_MIB = 1599;
export const VOXT_BROWSER_COST_FRAME_MS = 17.5;
export const VOXT_BROWSER_TREE_BUILD_OBSERVED_MS = 2000; // observed, not an upper bound

// Ch. 28 (appendix), stopping a recording by saying a word. Sources:
// Voxt/internal/session/endword.go (withoutEndWord, isDelimiter),
// Voxt/internal/session/run_listen.go:275-308 (the live-text watch and the
// one-second timer), Voxt/internal/session/session.go:381
// (DefaultEndWordPause = 1 s), Voxt/feature_view_state.go:230-276 (presets
// and normalization) and Voxt/internal/settings/features.go:46-49. The
// example lines are the public endword tests' own inputs.
export const VOXT_END_WORD_PAUSE_MS = 1000; // session.DefaultEndWordPause
export const VOXT_END_WORD_PRESETS = ['over', 'end', '完毕', '好了'];
export const VOXT_END_WORD_DEMO = 'over';

// Ch. 29 (appendix), the menu bar icon. Sources: Voxt/tray.go (the tray
// items, the recording icon, the recent results, the microphone submenu,
// windowClosing) and Voxt/internal/uitext/format.go (TrayRecentWidth,
// TrayLabel). The icon is two template PNGs: Idle and Recording.
export const VOXT_TRAY_RECENT_N = 3;
export const VOXT_TRAY_LABEL_WIDTH = 26; // uitext.TrayRecentWidth, display units
export const VOXT_TRAY_TIP_CHARS = 400; // trayTipRunes
export const VOXT_TRAY_ICON_PX = 36; // template PNG's pixels
export const VOXT_TRAY_ICON_PT = 18; // shown height in points
export const VOXT_TRAY_DEMO_LABEL = 'call Priya about the Thursday plan'; // the same result in history and the menu

// Ch. 30 (appendix), the helper supervisor. Sources:
// Voxt/internal/helper/supervise.go:23-40 (HelloTimeout 10 s, MaxRestarts 3,
// RestartWindow 10 min, CancelGrace 3 s), :183-215 (Stop), supervise_proc.go
// (spawn, handshake, exited; delay = min(1 s << n, 30 s)), and
// proto/proto.go:28-32 (Version 1, MaxLine 4 MiB).
export const VOXT_HELPER_PROTOCOL_VERSION = 1;
export const VOXT_HELPER_MAX_LINE_MIB = 4;
export const VOXT_HELPER_HELLO_TIMEOUT_S = 10;
export const VOXT_HELPER_MAX_RESTARTS = 3;
export const VOXT_HELPER_RESTART_WINDOW_MIN = 10;
export const VOXT_HELPER_RESTART_DELAYS_S = [1, 2, 4]; // min(1 s << n, 30 s), n = 0, 1, 2
export const VOXT_HELPER_SHUTDOWN_WAIT_S = 1; // the shutdown request's own timeout
export const VOXT_HELPER_EXIT_WAIT_S = 3;     // then wait 3 s, then kill
export const VOXT_HELPER_STOP_EXIT_EXAMPLE_S = 1.2; // constructed: run A exits before the 3 s wait ends

// Ch. 31 (appendix), the local model servers. Sources:
// Voxt/internal/omni/runtime.go:21-34 (EnvRuntime, ServerBinary, StartTimeout
// 180 s, IdleTimeout 10 min, StallTimeout 15 s, shutdown 5 s, terminate 3 s),
// :69-70 (BeforeLoad 5 s), :101-102 (one per model, one speech model at a
// time, Silero beside), :196-230 (acquire/retire/drain), :252-269 (Unload),
// :337-... (Warm); server.go:74-... (acquire), :232-... (idle), :267-...
// (retire); process.go:57-... (spawn), :140-... (waitReady), :191-... (stop);
// final.go:117-120,178-180 (250 ms heartbeat, 15 s stall).
export const VOXT_OMNI_START_TIMEOUT_S = 180;
export const VOXT_OMNI_IDLE_TIMEOUT_MIN = 10;
export const VOXT_OMNI_STALL_TIMEOUT_S = 15;
export const VOXT_OMNI_HEARTBEAT_MS = 250;
export const VOXT_OMNI_BEFORE_LOAD_S = 5;
export const VOXT_OMNI_SHUTDOWN_GRACE_S = 5;
export const VOXT_OMNI_TERMINATE_GRACE_S = 3;
export const VOXT_OMNI_DEMO_READY_S = 0.4; // constructed, like Ch. 30's handshake

// Ch. 32 (appendix), the model library several apps share. Sources:
// Voxt/docs/behavior.md:43-45,66-68,71,74,76 (the family directory, claims,
// tombstones, models.root, the runtime file, the 60% memory cap, the 60 s
// idle rule and the 500 ms paste wait) and Voxt/docs/architecture.md:247,345-346.
// Voxt/internal/actnow/runtime.go:122-135 (Budget, Reserve), :202-238
// (OnMemory, idle), :240-254 (Paste), :256-297 (write, remove);
// Voxt/internal/models/claims.go:25-62,262-283 (Decide, Delete, Use, claim);
// Voxt/internal/models/manager.go:197-211 (ApplyTombstones).
// The model size reuses the public catalogue constant above. The Mac's
// 16 GB, the sister app's 2.5 GB and the idle 1.2 GB are constructed.
export const VOXT_FAMILY_CAP_PCT = 60;
export const VOXT_FAMILY_PHYSICAL_GB = 16;
export const VOXT_FAMILY_CAP_GB = (VOXT_FAMILY_PHYSICAL_GB * VOXT_FAMILY_CAP_PCT) / 100;
export const VOXT_FAMILY_SISTER_LOADED_GB = 2.5;
export const VOXT_FAMILY_BUDGET_GB = VOXT_FAMILY_CAP_GB - VOXT_FAMILY_SISTER_LOADED_GB;
export const VOXT_FAMILY_OWN_LOADED_GB = 5.0;
export const VOXT_FAMILY_WANT_GB = VOXT_MODEL_JOB_BYTES / 1_000_000_000;
export const VOXT_FAMILY_BEFORE_GB = VOXT_FAMILY_OWN_LOADED_GB + VOXT_FAMILY_WANT_GB;
export const VOXT_FAMILY_SHORT_GB = VOXT_FAMILY_BEFORE_GB - VOXT_FAMILY_BUDGET_GB;
export const VOXT_FAMILY_OWN_IDLE_GB = 1.2;
export const VOXT_FAMILY_AFTER_GB = VOXT_FAMILY_BEFORE_GB - VOXT_FAMILY_OWN_IDLE_GB;
export const VOXT_FAMILY_IDLE_UNLOAD_S = 60;
export const VOXT_FAMILY_ASK_WAIT_S = 1; // famruntime.RequestMemory then a short wait
export const VOXT_FAMILY_PASTE_WAIT_MS = 500;
export const VOXT_FAMILY_MODEL_COMMIT = VOXT_MODEL_COMMIT.slice(0, 7); // a8379a2: the pinned Qwen3-ASR 1.7B 8bit snapshot
export const VOXT_FAMILY_MODEL_NAME = 'Qwen3-ASR-1.7B-8bit'; // the model whose nine files make the 2.47 GB job

// Ch. 33 (appendix), scripts reading the history. Sources:
// Voxt/internal/historyapi/server.go:18-29 (SocketName, 30 s WriteTimeout,
// 64 KiB request, 64-char name), :101-115 (Listen, 0600); row.go:16-19,22-54
// (PageSize 500; Row fields; FromEntry's heard and selection); render.go:15-70
// (jsonl, Markdown sections); Voxt/history_cli.go:22-28,116-156 (exit codes,
// half-open range); Voxt/history_access_controller.go:78-118,175-200 (socket
// only with the switch; audit; first-name notice); Voxt/internal/settings/
// history.go:27-45 (90 days); and Voxt/docs/history-access.md.
export const VOXT_HISTORY_SOCKET = 'history.sock';
export const VOXT_HISTORY_SCHEMA = 1;
export const VOXT_HISTORY_WRITE_TIMEOUT_S = 30;
export const VOXT_HISTORY_PAGE_SIZE = 500;
// Constructed: three finished entries over Nov 1..8; the first is the oldest.
export const VOXT_HISTORY_DEMO_ENTRIES = 3;
export const VOXT_HISTORY_DEMO_OLDEST = '2026-11-01T09:14:00+08:00';

// Ch. 34 (appendix), the microphone input the helper picks. Source:
// Voxt/docs/helper-protocol.md §capture.start (devices→default fallback,
// device_unavailable/permission_denied, `capture.started` 200–400 ms after
// the request, the 0.4 s overlay notice, the 5.9 s worst start, a stopped
// engine about 280 ms against 370–450 ms for a new one, the 1.2 s watchdog,
// the second silent engine moving to the default input, the third ending
// the job, the Bluetooth hold for a 44.1 kHz-or-more input with its IOProc
// streams off, AirPods Pro's first 100 ms then about 500 ms (about half a
// second, #4909) of zeros in a recording 5 or 15 s later, a 20 s dictation
// hold, and deviceLost moving to the next device) and
// Voxt/docs/settings.md:140 (`audio.devices`, the user's preferred order).
export const VOXT_INPUT_FIRST_AUDIO_MIN_MS = 200;
export const VOXT_INPUT_FIRST_AUDIO_MAX_MS = 400;
export const VOXT_INPUT_START_NOTICE_MS = 400;
export const VOXT_INPUT_WORST_FIRST_AUDIO_MS = 5900;
export const VOXT_INPUT_NEW_ENGINE_MIN_MS = 370;
export const VOXT_INPUT_NEW_ENGINE_MAX_MS = 450;
export const VOXT_INPUT_REUSED_ENGINE_MS = 280;
export const VOXT_INPUT_WATCHDOG_MS = 1200;
export const VOXT_INPUT_SILENT_LIMIT = 3;
export const VOXT_INPUT_HOLD_MIN_HZ = 44100;
export const VOXT_INPUT_HOLD_DICTATION_S = 20;
export const VOXT_INPUT_AIRPODS_ZERO_MS = 500;
export const VOXT_INPUT_AIRPODS_VOICE_MS = 100;
export const VOXT_INPUT_AIRPODS_RETRY_MIN_S = 5;
export const VOXT_INPUT_AIRPODS_RETRY_MAX_S = 15;
// Constructed: a 15 s demo hold and the example device names.
export const VOXT_INPUT_DEMO_HOLD_S = 15;

// Ch. 35 (appendix), the rules each app gets. Source:
// Voxt/internal/appctx/appctx.go:10-18 (matching order 1-4), :33 (Key), :36
// (Version), :69-92 (Rules/Group fields), :109-128 (feature switch and
// DefaultFeatures), :160-200 (Parse drops id-less groups, Normalized trims
// and de-duplicates apps/URLs); url.go:25-56 (ParseAddress), :73-141
// (CanonicalPattern and CheckPattern), :152-167 (MatchPattern, `*.notion.so`
// matches the domain), :169-173 (specificity); match.go:12-22 (match
// sources), :69-115 (Resolve); Voxt/appenhance.go:32-33,190-194 (800 ms URL
// wait) and :35-64 (rule copy swapped whole); Voxt/internal/session/
// scene.go:20-100,150-224 (background URL read, browser-as-app fallback,
// scene layer, cleanup override, auto key).
export const VOXT_SCENE_URL_TIMEOUT_MS = 800;
export const VOXT_SCENE_DOC_VERSION = 1;
export const VOXT_SCENE_GROUP_FIELDS = 9;
// Constructed example: a mail tab and two URL rules on the same host.
export const VOXT_SCENE_DEMO_RAW_URL = 'https://www.mail.google.com/mail/u/0?x=1#top';
export const VOXT_SCENE_DEMO_HOST_PATH = 'mail.google.com/mail/u/0';
export const VOXT_SCENE_DEMO_PATTERN_LONG = 'mail.google.com/mail/*';
export const VOXT_SCENE_DEMO_PATTERN_SHORT = 'mail.google.com/*';
// Literal characters (everything but "*") in each canonical pattern.
export const VOXT_SCENE_DEMO_LONG_FIXED = 21;
export const VOXT_SCENE_DEMO_SHORT_FIXED = 16;

// Ch. 36 (appendix), muting the speakers while you record. Source:
// Voxt/internal/outmute/outmute.go:1-34 (the rules), :71-73 (a helper call
// times out after 2 s), :299-318 (the last 16 released sessions are
// remembered, so a late Engage does nothing); Voxt/mute_link.go:54-64 (cue
// times), :66-76 (startCueWait), :78-99 (the journal folder output-mute),
// :142-192 (engage and release around the cues), :194-221 (the switch off,
// quitting, the pill note); Voxt/internal/helper/proto/output.go:16-106
// (device by UID, claim, release, recover, sleep); Voxt/helper/Sources/
// VoxtNewHelper/Output.swift:30-58 (signals and sleep), :108-124 (20 ms
// settle before a change is read); VoxtNewHelperKit/OutputMute.swift:65-95
// (the journal is written before the mute), :131-161 (recover), :169-193
// (undo, and <pid>.json); Voxt/internal/settings/settings.go:179-181 (on
// unless the user turned it off); Voxt/settings_sounds_controller.go:152-154
// (150 ms after a cue's audible part).
export const VOXT_MUTE_START_CUE_MAX_MS = 1000;
export const VOXT_MUTE_CUE_MARGIN_MS = 150;
export const VOXT_MUTE_STOP_CUE_MAX_MS = 300;
export const VOXT_MUTE_NOTE_MS = 3000;
export const VOXT_MUTE_CALL_TIMEOUT_MS = 2000;
export const VOXT_MUTE_ENDED_KEEP = 16;
export const VOXT_MUTE_SETTLE_MS = 20;
// Constructed: a 400 ms audible start cue, and the 550 ms wait that follows
// it (400 + 150), under the 1 s cap.
export const VOXT_MUTE_DEMO_AUDIBLE_MS = 400;
export const VOXT_MUTE_DEMO_WAIT_MS = 550;
// Constructed: the two output devices and a helper's pid.
export const VOXT_MUTE_DEMO_DEVICE_A = 'MacBook Speakers';
export const VOXT_MUTE_DEMO_DEVICE_B = 'AirPods';
export const VOXT_MUTE_DEMO_PID = 4012;


// Ch. 37 (appendix), one release from a tag to a published version. Source:
// Voxt/docs/release.md:3 (a voxt-vX.Y.Z tag builds on a GitHub macOS runner
// and lands in a draft Release), :29-37 (what the app carries; 0.1.0-beta.1
// is 280 MB and its dmg 45 MB), :41-52 (tag rules, draft assets, publish is
// the push, withdrawal and no downgrade), :63 (untagged runs build ad-hoc),
// :67-77 (nightly at 12:34 UTC / 20:34 Beijing, version + -nightly.YYYYMMDD,
// no Release, 14 days), :123-127 (beta on each merge, version patch+1 and
// -beta.YYYYMMDD.N, signed and notarized, latest five prereleases), :136-159
// (GitHub Release as the update source, stable and beta channels, highest
// version not newest time, 60 unauthenticated requests per IP per hour, no
// downgrade, 404 before the first stable, feed-check and the 75 s wait for the
// 60 s GitHub API cache). The 6-minute beta package and the 15.0 minimum are
// from release.md:123 and :43.
export const VOXT_RELEASE_APP_MB = 280;
export const VOXT_RELEASE_DMG_MB = 45;
export const VOXT_RELEASE_MIN_MACOS = '15.0';
export const VOXT_RELEASE_KEEP_PRERELEASES = 5;
export const VOXT_RELEASE_NIGHTLY_UTC = '12:34';
export const VOXT_RELEASE_NIGHTLY_BEIJING = '20:34';
export const VOXT_RELEASE_API_PER_HOUR = 60;
export const VOXT_RELEASE_FEED_CACHE_S = 60;
export const VOXT_RELEASE_FEED_WAIT_S = 75;
export const VOXT_RELEASE_DAYS_KEPT = 14;
// Constructed example: a stable release after 2.0.3, and a beta the workflow
// could produce (patch bumped, UTC date, run number).
export const VOXT_RELEASE_DEMO_VERSION = '2.1.3';
export const VOXT_RELEASE_DEMO_PREVIOUS = '2.1.2';
export const VOXT_RELEASE_DEMO_BETA = '2.1.4-beta.20261207.1';
export const VOXT_RELEASE_DEMO_STUCK = '2.1.1 / 2.1.2';

// Ch. 43, the update check of a build with no update feed (updates_github.go).
// Public cadence and limits:
export const VOXT_UPDATE_EVERY_HOURS = 24;   // releaseEvery
export const VOXT_UPDATE_TICK_MIN = 60;      // releaseTick
export const VOXT_UPDATE_FIRST_MIN = 1;      // releaseFirstWait
export const VOXT_UPDATE_TIMEOUT_S = 10;     // releaseTimeout
export const VOXT_UPDATE_LIST_MAX_MB = 8;    // maxReleases
export const VOXT_UPDATE_NOTES_MAX_CHARS = 8000; // maxNotes
// Constructed teaching example: a running 2.0.3, a newer stable 2.0.4, and a
// beta the feed could hold.
export const VOXT_UPDATE_RUNNING = '2.0.3';
export const VOXT_UPDATE_FOUND = '2.0.4';
export const VOXT_UPDATE_BETA = '2.0.4-beta.1';

// Ch. 38, importing dictionary terms from the command line. Public limits:
// internal/dictapi's MaxBytes (8 << 20) and internal/dict's MaxImportRows
// (10,000), MaxTermChars and MaxAliases. The term names and counts are the
// existing constructed import example above (VOXT_DICT_IMPORT_*).
export const VOXT_DICT_IMPORT_FILE_MAX_MB = 8;
export const VOXT_DICT_IMPORT_MAX_ROWS = 10_000;
export const VOXT_DICT_IMPORT_SOCKET = 'dictionary.sock';
export const VOXT_DICT_IMPORT_MAX_TERM_CHARS = VOXT_DICT_MAX_TERM_CHARS;
export const VOXT_DICT_IMPORT_MAX_ALIASES = VOXT_DICT_MAX_ALIASES;

// Ch. 39, the setup guide on the first start. The seven steps and the
// first-start rule are Voxt/onboarding.go:3-7 and :144-147; the dialog's
// 600×440 cap in an 800×520 window is Voxt/onboarding_view.go:93-101 and
// docs/behavior.md §8.2. The pack is ASRAccurate + its catalogue draft +
// VADSilero: obPack appends obDraft, and obDownload downloads both
// (Voxt/onboarding.go:253-279); ASRAccurate's Draft is ASRAccurateDraft
// (Voxt/internal/models/catalog.go:200,357-363). Sizes from the same
// catalogue: 9 ASR files, 2 draft files, 2 VAD files = 13.
export const VOXT_SETUP_STEPS = 7;
export const VOXT_SETUP_DIALOG_MAX_W = 600;
export const VOXT_SETUP_DIALOG_MAX_H = 440;
export const VOXT_SETUP_WINDOW_W = 800;
export const VOXT_SETUP_WINDOW_H = 520;
export const VOXT_SETUP_ASR_NAME = 'Qwen3-ASR 1.7B (8bit)';
export const VOXT_SETUP_DRAFT_NAME = 'Qwen3-ASR 1.7B DFlash draft';
export const VOXT_SETUP_VAD_NAME = 'Silero VAD v6';
export const VOXT_SETUP_DRAFT_BYTES = 1_858 + 725_684_336;
export const VOXT_SETUP_PACK_BYTES = VOXT_MODEL_TOTAL_BYTES + VOXT_SETUP_DRAFT_BYTES + VOXT_MODEL_VAD_BYTES;
export const VOXT_SETUP_PACK_GB = VOXT_SETUP_PACK_BYTES / 1_000_000_000;
export const VOXT_SETUP_PACK_APP_RATIO = VOXT_SETUP_PACK_BYTES / 1_000_000 / VOXT_APP_MB;
export const VOXT_SETUP_PACK_FILE_COUNT = VOXT_MODEL_FILE_COUNT + 2 + VOXT_MODEL_VAD_FILE_COUNT;
export const VOXT_SETUP_LEGACY = 'Voxt 1.x';

// Ch. 41, changing the thinking level from the pill while the model works.
// The levels are providers.Capabilities(provider).ThinkModes: off/on, the
// effort list, or the budget steps in session_overlay_menu_state.go:94-118
// (thinkBudgets = 1,024 / 4,096 / 16,384 tokens). pillThinks shows the
// capsule only for Transcribe, Translate or Rewrite while Composing, and
// only when the service offers more than one level (:141-145). A menu pick
// calls Manager.Rethink (internal/session/manager.go:343-371): the running
// request stops, the draft clears, and the same whole text is asked again
// at the chosen level; only the new answer goes in, and the service's
// setting stays. The example's service offers Low / Medium / High and is
// set to Medium; its requests, paste and history record are constructed.
export const VOXT_THINK_DEMO_OFFERED = 3;
export const VOXT_THINK_DEMO_MENU_ROWS = VOXT_THINK_DEMO_OFFERED + 1;
export const VOXT_THINK_REQUESTS = 2;
export const VOXT_THINK_PASTES = 1;
export const VOXT_THINK_HISTORY = 1;
export const VOXT_THINK_BUDGETS = [1_024, 4_096, 16_384];

export const VOXT_NOTIFY_MAX = 200;
export const VOXT_NOTIFY_PEEK = 2;
export const VOXT_NOTIFY_SUMMARY_LINES = 3;
