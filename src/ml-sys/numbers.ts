import { BW, HBM_GB, TFLOPS } from '../numbers';

// Constructed example in zero-to-sglang Part I Chapter 5 §3.1, not a local benchmark.
export const DEMO_REQUEST_SENT_MS = 0;
export const DEMO_FIRST_TOKEN_MS = 250;
export const DEMO_TTFT_MS = DEMO_FIRST_TOKEN_MS - DEMO_REQUEST_SENT_MS;
export const DEMO_TTFT_SECONDS = DEMO_TTFT_MS / 1000;
export const DEMO_TTFT_FRACTION = `1/${1000 / DEMO_TTFT_MS}`;

// The same constructed request continues with three uneven inter-token gaps.
export const DEMO_OUTPUT_TOKEN_TIMES_MS = [DEMO_FIRST_TOKEN_MS, 275, 295, 325];
export const DEMO_ITL_GAPS_MS = DEMO_OUTPUT_TOKEN_TIMES_MS.slice(1).map((time, i) => time - DEMO_OUTPUT_TOKEN_TIMES_MS[i]);
export const DEMO_POST_FIRST_GAP_COUNT = DEMO_ITL_GAPS_MS.length;
export const DEMO_ITL_TOTAL_MS = DEMO_ITL_GAPS_MS.reduce((sum, gap) => sum + gap, 0);
export const DEMO_TPOT_MS = DEMO_ITL_TOTAL_MS / DEMO_POST_FIRST_GAP_COUNT;
export const DEMO_LAST_TOKEN_MS = DEMO_OUTPUT_TOKEN_TIMES_MS[DEMO_OUTPUT_TOKEN_TIMES_MS.length - 1];
export const DEMO_E2E_MS = DEMO_LAST_TOKEN_MS - DEMO_REQUEST_SENT_MS;

// A constructed 100-request distribution for nearest-rank P50 and P99, not a local benchmark.
export const DEMO_E2E_GROUPS = [
  { requests: 51, latencyMs: 200 },
  { requests: 48, latencyMs: 300 },
  { requests: 1, latencyMs: 2000 },
];
export const DEMO_SORTED_E2E_MS = DEMO_E2E_GROUPS.flatMap(({ requests, latencyMs }) => Array(requests).fill(latencyMs));
export const DEMO_PERCENTILE_REQUEST_COUNT = DEMO_SORTED_E2E_MS.length;
export const DEMO_P50_RANK = Math.ceil(0.50 * DEMO_PERCENTILE_REQUEST_COUNT);
export const DEMO_P50_MS = DEMO_SORTED_E2E_MS[DEMO_P50_RANK - 1];
export const DEMO_AT_MOST_P50_COUNT = DEMO_SORTED_E2E_MS.filter((latency) => latency <= DEMO_P50_MS).length;
export const DEMO_P99_RANK = Math.ceil(0.99 * DEMO_PERCENTILE_REQUEST_COUNT);
export const DEMO_P99_MS = DEMO_SORTED_E2E_MS[DEMO_P99_RANK - 1];
export const DEMO_AT_MOST_P99_COUNT = DEMO_SORTED_E2E_MS.filter((latency) => latency <= DEMO_P99_MS).length;
export const DEMO_SLOWEST_E2E_MS = DEMO_SORTED_E2E_MS[DEMO_PERCENTILE_REQUEST_COUNT - 1];
export const DEMO_SLOWEST_OVER_P50 = DEMO_SLOWEST_E2E_MS / DEMO_P50_MS;
export const DEMO_SLOWEST_OVER_P99_MS = DEMO_SLOWEST_E2E_MS - DEMO_P99_MS;

// The same constructed 100-request batch completes within one 20-second test window.
export const DEMO_MEASUREMENT_WINDOW_SECONDS = 20;
export const DEMO_REQUEST_THROUGHPUT_PER_SECOND = DEMO_PERCENTILE_REQUEST_COUNT / DEMO_MEASUREMENT_WINDOW_SECONDS;
export const DEMO_GOODPUT_E2E_TARGET_MS = 250;
export const DEMO_GOODPUT_REQUEST_COUNT = DEMO_SORTED_E2E_MS.filter((latency) => latency <= DEMO_GOODPUT_E2E_TARGET_MS).length;
export const DEMO_GOODPUT_OVER_TARGET_COUNT = DEMO_PERCENTILE_REQUEST_COUNT - DEMO_GOODPUT_REQUEST_COUNT;
export const DEMO_GOODPUT_PER_SECOND = DEMO_GOODPUT_REQUEST_COUNT / DEMO_MEASUREMENT_WINDOW_SECONDS;

// A second constructed 100-request batch uses the same latency scale for an A/B comparison.
export const DEMO_COMPARISON_E2E_GROUPS = [
  { requests: 50, latencyMs: 250 },
  { requests: 49, latencyMs: 400 },
  { requests: 1, latencyMs: 2000 },
];
export const DEMO_COMPARISON_SORTED_E2E_MS = DEMO_COMPARISON_E2E_GROUPS.flatMap(({ requests, latencyMs }) => Array(requests).fill(latencyMs));
export const DEMO_COMPARISON_P50_MS = DEMO_COMPARISON_SORTED_E2E_MS[DEMO_P50_RANK - 1];
export const DEMO_AT_MOST_COMPARISON_P50_COUNT = DEMO_COMPARISON_SORTED_E2E_MS.filter((latency) => latency <= DEMO_COMPARISON_P50_MS).length;
export const DEMO_COMPARISON_P99_MS = DEMO_COMPARISON_SORTED_E2E_MS[DEMO_P99_RANK - 1];
export const DEMO_AT_MOST_COMPARISON_P99_COUNT = DEMO_COMPARISON_SORTED_E2E_MS.filter((latency) => latency <= DEMO_COMPARISON_P99_MS).length;
export const DEMO_COMPARISON_SLOWEST_OVER_P50 = DEMO_SLOWEST_E2E_MS / DEMO_COMPARISON_P50_MS;
export const DEMO_COMPARISON_SLOWEST_OVER_P99_MS = DEMO_SLOWEST_E2E_MS - DEMO_COMPARISON_P99_MS;
export const DEMO_COMPARISON_WINDOW_SECONDS = 25;
export const DEMO_COMPARISON_THROUGHPUT_PER_SECOND = DEMO_PERCENTILE_REQUEST_COUNT / DEMO_COMPARISON_WINDOW_SECONDS;
export const DEMO_COMPARISON_GOODPUT_REQUEST_COUNT = DEMO_COMPARISON_SORTED_E2E_MS.filter((latency) => latency <= DEMO_GOODPUT_E2E_TARGET_MS).length;
export const DEMO_COMPARISON_GOODPUT_OVER_TARGET_COUNT = DEMO_PERCENTILE_REQUEST_COUNT - DEMO_COMPARISON_GOODPUT_REQUEST_COUNT;
export const DEMO_COMPARISON_GOODPUT_PER_SECOND = DEMO_COMPARISON_GOODPUT_REQUEST_COUNT / DEMO_COMPARISON_WINDOW_SECONDS;
export const DEMO_THROUGHPUT_CLOCK_TICK_SECONDS = 5;

// This permutation starts both distributions unsorted; request ids retain their sorted-rank identity.
export const DEMO_UNSORTED_ORDER = Array.from({ length: DEMO_PERCENTILE_REQUEST_COUNT }, (_, i) => (i * 37) % DEMO_PERCENTILE_REQUEST_COUNT);

// Rounded worked example from Awesome-ML-SYS mem-fraction-static.md, not a local measurement.
export const DEMO_PRE_MODEL_FREE_GB = 78;
export const DEMO_POST_MODEL_FREE_GB = 18;
export const DEMO_MODEL_LOAD_GB = DEMO_PRE_MODEL_FREE_GB - DEMO_POST_MODEL_FREE_GB;
export const DEMO_MEM_FRACTION_LOW = 0.70;
export const DEMO_MEM_FRACTION_HIGH = 0.85;
const rounded = (n: number) => Number(n.toFixed(1));
export const DEMO_DYNAMIC_LOW_GB = rounded((1 - DEMO_MEM_FRACTION_LOW) * DEMO_PRE_MODEL_FREE_GB);
export const DEMO_DYNAMIC_HIGH_GB = rounded((1 - DEMO_MEM_FRACTION_HIGH) * DEMO_PRE_MODEL_FREE_GB);
export const DEMO_KV_LOW_GB = rounded(DEMO_POST_MODEL_FREE_GB - DEMO_DYNAMIC_LOW_GB);
export const DEMO_KV_HIGH_GB = rounded(DEMO_POST_MODEL_FREE_GB - DEMO_DYNAMIC_HIGH_GB);
// A separate constructed overflow example assigns only the combined runtime requirement.
export const DEMO_RUNTIME_REQUIRED_GB = 13;
export const DEMO_RUNTIME_SHORT_GB = rounded(DEMO_RUNTIME_REQUIRED_GB - DEMO_DYNAMIC_HIGH_GB);

// Selected measurements from Awesome-ML-SYS hybrid-prefix-cache/readme.md:572-599.
export const HYBRID_SYSTEM_TOKENS = 5500;
export const HYBRID_NUM_BATCH_DEFAULT = 1024;
export const HYBRID_NUM_BATCH_TUNED = 64;
export const HYBRID_SHORT_WAIT_DEFAULT_S = 3.95;
export const HYBRID_SHORT_WAIT_TUNED_S = 0.91;
export const HYBRID_WAIT_SAVED_S = Number((HYBRID_SHORT_WAIT_DEFAULT_S - HYBRID_SHORT_WAIT_TUNED_S).toFixed(2));
export const HYBRID_WAIT_RATIO = HYBRID_SHORT_WAIT_DEFAULT_S / HYBRID_SHORT_WAIT_TUNED_S;
export const HYBRID_RECOMPUTE_DEFAULT_MIN = 1019;
export const HYBRID_RECOMPUTE_DEFAULT_MAX = 1029;
export const HYBRID_RECOMPUTE_TUNED_MIN = 63;
export const HYBRID_RECOMPUTE_TUNED_MAX = 69;
export const HYBRID_COLD_DEFAULT_S = 16.9;
export const HYBRID_COLD_TUNED_S = 28.4;
export const HYBRID_COLD_EXTRA_S = rounded(HYBRID_COLD_TUNED_S - HYBRID_COLD_DEFAULT_S);

// Simplified full-attention example from the same article, lines 71-89.
export const HYBRID_USER_TOKENS = 40;
export const HYBRID_PROMPT_TOKENS = HYBRID_SYSTEM_TOKENS + HYBRID_USER_TOKENS;
export const HYBRID_FULL_ATTENTION_NEW_TOKENS = HYBRID_PROMPT_TOKENS - HYBRID_SYSTEM_TOKENS;

// Logged request in hybrid-prefix-cache/readme.md:202-221 and 385-458.
export const HYBRID_LOG_MATCH_TOKENS = 5514;
export const HYBRID_LOG_END_TOKENS = 5558;
export const HYBRID_LOG_CHECKPOINT_TOKENS = 4536;
export const HYBRID_LOG_PREFIX_REPLAY_POSITIONS = HYBRID_LOG_MATCH_TOKENS - HYBRID_LOG_CHECKPOINT_TOKENS;
export const HYBRID_LOG_NEW_TOKENS = HYBRID_LOG_END_TOKENS - HYBRID_LOG_MATCH_TOKENS;
export const HYBRID_LOG_REPLAY_POSITIONS = HYBRID_LOG_PREFIX_REPLAY_POSITIONS + HYBRID_LOG_NEW_TOKENS;
export const HYBRID_LOG_RECOMPUTE_APPROX = 1020;
export const HYBRID_LOG_EXTRA_APPROX = HYBRID_LOG_RECOMPUTE_APPROX - HYBRID_LOG_NEW_TOKENS;
// llama.cpp places both checkpoints relative to the previous prompt end O.
export const HYBRID_CHECKPOINT_SHALLOW_OFFSET = 4;
export const HYBRID_CHECKPOINT_DEEP_OFFSET = Math.min(HYBRID_NUM_BATCH_DEFAULT, HYBRID_CHECKPOINT_SHALLOW_OFFSET + HYBRID_NUM_BATCH_DEFAULT);

// Constructed timing example for GPU communication, not a hardware benchmark.
export const COMM_EXAMPLE_COMPUTE_BEFORE_MS = 8;
export const COMM_EXAMPLE_COMPUTE_AFTER_MS = 4;
export const COMM_EXAMPLE_WAIT_BEFORE_MS = 2;
export const COMM_EXAMPLE_WAIT_AFTER_MS = 7;
export const COMM_EXAMPLE_TOTAL_BEFORE_MS = COMM_EXAMPLE_COMPUTE_BEFORE_MS + COMM_EXAMPLE_WAIT_BEFORE_MS;
export const COMM_EXAMPLE_TOTAL_AFTER_MS = COMM_EXAMPLE_COMPUTE_AFTER_MS + COMM_EXAMPLE_WAIT_AFTER_MS;
export const COMM_EXAMPLE_COMPUTE_SAVED_MS = COMM_EXAMPLE_COMPUTE_BEFORE_MS - COMM_EXAMPLE_COMPUTE_AFTER_MS;
export const COMM_EXAMPLE_WAIT_ADDED_MS = COMM_EXAMPLE_WAIT_AFTER_MS - COMM_EXAMPLE_WAIT_BEFORE_MS;
export const COMM_EXAMPLE_TOTAL_ADDED_MS = COMM_EXAMPLE_TOTAL_AFTER_MS - COMM_EXAMPLE_TOTAL_BEFORE_MS;

// Constructed four-GPU sum used throughout the communication chapter.
export const COMM_WORLD_SIZE = 4;
export const COMM_PARTIAL_TENSORS = [1, 2, 3, 4].map((value) => Array(COMM_WORLD_SIZE).fill(value));
export const COMM_REDUCED_TENSOR = COMM_PARTIAL_TENSORS[0].map((_, column) => COMM_PARTIAL_TENSORS.reduce((sum, tensor) => sum + tensor[column], 0));
export const COMM_TENSOR_TEXT = (tensor: number[]) => `[${tensor.join(',')}]`;
export const COMM_RING_PHASE_STEPS = COMM_WORLD_SIZE - 1;
export const COMM_RING_TOTAL_STEPS = 2 * COMM_RING_PHASE_STEPS;
export const COMM_RING_PER_RANK_SEND_TENSORS = COMM_RING_TOTAL_STEPS / COMM_WORLD_SIZE;
export const COMM_CHUNK_IDS = ['A', 'B', 'C', 'D'];

type CommRingTransfer = {
  chunk: number;
  from: number;
  to: number;
  sent: number;
  before: number | null;
  after: number;
};
type CommRingPhase = {
  operation: 'inputs' | 'reduce-scatter' | 'all-gather' | 'complete';
  round: number;
  transfers: CommRingTransfer[];
  grid: (number | null)[][];
};

// One teaching schedule: send to GPU + 1, add on receipt, then forward reduced chunks.
const makeCommRingSchedule = (): CommRingPhase[] => {
  const initialGrid: (number | null)[][] = COMM_PARTIAL_TENSORS.map((tensor) => [...tensor]);
  const reduceGrid = initialGrid.map((row) => [...row]);
  const phases: CommRingPhase[] = [{ operation: 'inputs', round: 0, transfers: [], grid: initialGrid }];
  for (let round = 0; round < COMM_RING_PHASE_STEPS; round++) {
    const transfers = COMM_PARTIAL_TENSORS.map((_, from): CommRingTransfer => {
      const to = (from + 1) % COMM_WORLD_SIZE;
      const chunk = (from - round + COMM_WORLD_SIZE) % COMM_WORLD_SIZE;
      const sent = reduceGrid[from][chunk];
      const before = reduceGrid[to][chunk];
      if (sent === null || before === null) throw new Error('Reduce-Scatter requires both partial chunks');
      return { chunk, from, to, sent, before, after: before + sent };
    });
    transfers.forEach(({ to, chunk, after }) => { reduceGrid[to][chunk] = after; });
    phases.push({ operation: 'reduce-scatter', round: round + 1, transfers, grid: reduceGrid.map((row) => [...row]) });
  }

  const gatherGrid: (number | null)[][] = Array.from({ length: COMM_WORLD_SIZE }, () => Array(COMM_WORLD_SIZE).fill(null));
  phases[COMM_RING_PHASE_STEPS].transfers.forEach(({ to, chunk, after }) => { gatherGrid[to][chunk] = after; });
  for (let round = 0; round < COMM_RING_PHASE_STEPS; round++) {
    const transfers = COMM_PARTIAL_TENSORS.map((_, from): CommRingTransfer => {
      const to = (from + 1) % COMM_WORLD_SIZE;
      const chunk = (from + 1 - round + COMM_WORLD_SIZE) % COMM_WORLD_SIZE;
      const sent = gatherGrid[from][chunk];
      if (sent === null) throw new Error('All-Gather requires a reduced chunk at the sender');
      return { chunk, from, to, sent, before: gatherGrid[to][chunk], after: sent };
    });
    transfers.forEach(({ to, chunk, after }) => { gatherGrid[to][chunk] = after; });
    phases.push({ operation: 'all-gather', round: round + COMM_RING_PHASE_STEPS + 1, transfers, grid: gatherGrid.map((row) => [...row]) });
  }
  const last = phases[phases.length - 1];
  phases.push({ operation: 'complete', round: COMM_RING_TOTAL_STEPS, transfers: last.transfers, grid: last.grid });
  return phases;
};
export const COMM_RING_SCHEDULE = makeCommRingSchedule();

// Public Dynamo startup log in Awesome-ML-SYS nvidia-dynamo/dynamo.md:79-83.
// Microseconds are relative to the first log line; this is a single-node example.
export const DYNAMO_LOG_READY_US = 21_600_474;
export const DYNAMO_LOG_HTTP_US = 22_447_965;
export const DYNAMO_READY_TO_HTTP_US = DYNAMO_LOG_HTTP_US - DYNAMO_LOG_READY_US;
export const DYNAMO_HTTP_PORT = 8080;
export const DYNAMO_VERSION_SHORT = '670661f6';
export const DYNAMO_GUIDE_SGLANG_VERSION = '0.4.2';
export const DYNAMO_NUM_NODES = 2;
export const DYNAMO_DIST_INIT_PORT = 9876;
export const DYNAMO_TP_SIZE = 8;
export const DYNAMO_TP_PER_NODE = DYNAMO_TP_SIZE / DYNAMO_NUM_NODES;
export const DYNAMO_TP_RANKS_BY_NODE = Array.from({ length: DYNAMO_NUM_NODES }, (_, node) =>
  Array.from({ length: DYNAMO_TP_PER_NODE }, (_, i) => node * DYNAMO_TP_PER_NODE + i));
// A small cap for this chapter's adapted smoke request, not a Dynamo default.
export const DYNAMO_SMOKE_MAX_TOKENS = 8;

// Shipped slime Qwen3-4B config at 261ecee: one rollout feeds one global batch.
export const SLIME_ROLLOUT_BATCH_SIZE = 32;
export const SLIME_SAMPLES_PER_PROMPT = 8;
export const SLIME_SAMPLES_PER_ROUND = SLIME_ROLLOUT_BATCH_SIZE * SLIME_SAMPLES_PER_PROMPT;
export const SLIME_GLOBAL_BATCH_SIZE = 256;

// Constructed binary rewards for the GRPO arithmetic, not outputs from a training run.
export const SLIME_EXAMPLE_RAW_REWARDS = [1, 1, 1, 1, 0, 0, 0, 0];
export const SLIME_EXAMPLE_REWARD_MEAN = SLIME_EXAMPLE_RAW_REWARDS.reduce((sum, reward) => sum + reward, 0) / SLIME_EXAMPLE_RAW_REWARDS.length;
export const SLIME_EXAMPLE_CENTERED_REWARDS = SLIME_EXAMPLE_RAW_REWARDS.map((reward) => reward - SLIME_EXAMPLE_REWARD_MEAN);
// torch.std uses the unbiased estimator by default at the pinned slime revision.
export const SLIME_EXAMPLE_REWARD_STD = Math.sqrt(SLIME_EXAMPLE_CENTERED_REWARDS.reduce((sum, reward) => sum + reward ** 2, 0) / (SLIME_EXAMPLE_CENTERED_REWARDS.length - 1));
export const SLIME_GRPO_STD_EPSILON = 1e-6;
export const SLIME_EXAMPLE_NORMALIZED_REWARDS = SLIME_EXAMPLE_CENTERED_REWARDS.map((reward) => reward / (SLIME_EXAMPLE_REWARD_STD + SLIME_GRPO_STD_EPSILON));
export const SLIME_EXAMPLE_ANSWER_RECORDS = SLIME_EXAMPLE_RAW_REWARDS.map((rawReward, index) => ({
  id: `A${index}`,
  rawReward,
  centeredReward: SLIME_EXAMPLE_CENTERED_REWARDS[index],
  normalizedReward: SLIME_EXAMPLE_NORMALIZED_REWARDS[index],
}));

// One author's weight-update debug notes, not transport benchmarks.
export const UPDATE_DEBUG_PARAMS = 1_000_000_000;
export const UPDATE_DEBUG_BF16_BYTES = 2;
export const UPDATE_DEBUG_WEIGHT_GB = UPDATE_DEBUG_PARAMS * UPDATE_DEBUG_BF16_BYTES / 1_000_000_000;
export const UPDATE_DEBUG_INITIAL_S = 7.047;
export const UPDATE_DEBUG_INNER_S = 0.001;
export const UPDATE_DEBUG_OUTER_S = 0.033;
export const UPDATE_TRAINING_RANKS = 1;
export const UPDATE_TP_ONE = 1;
export const UPDATE_TP_TWO = 2;
export const UPDATE_GROUP_SIZE_TP_ONE = UPDATE_TRAINING_RANKS + UPDATE_TP_ONE;
export const UPDATE_GROUP_SIZE_TP_TWO = UPDATE_TRAINING_RANKS + UPDATE_TP_TWO;
// Constructed four-value tensor for the broadcast buffer states, not a real checkpoint.
export const UPDATE_BROADCAST_TENSOR = [1, 2, 3, 4];
export const UPDATE_BROADCAST_SHARDS = [UPDATE_BROADCAST_TENSOR.slice(0, 2), UPDATE_BROADCAST_TENSOR.slice(2, 4)];
export const UPDATE_BROADCAST_TEXT = (values: number[]) => `[${values.join(',')}]`;
export const UPDATE_EXAMPLE_FULL_ROWS = 1024;
export const UPDATE_EXAMPLE_FULL_COLS = 1024;
export const UPDATE_EXAMPLE_FSDP_TP = 4;
export const UPDATE_EXAMPLE_INFER_TP = 2;
export const UPDATE_EXAMPLE_FSDP_ROWS = UPDATE_EXAMPLE_FULL_ROWS / UPDATE_EXAMPLE_FSDP_TP;
export const UPDATE_EXAMPLE_INFER_ROWS = UPDATE_EXAMPLE_FULL_ROWS / UPDATE_EXAMPLE_INFER_TP;
export const UPDATE_EXAMPLE_FULL_ELEMENTS = UPDATE_EXAMPLE_FULL_ROWS * UPDATE_EXAMPLE_FULL_COLS;
export const UPDATE_DEBUG_SLEEP_COUNT = 3;
export const UPDATE_DEBUG_SLEEP_MS = 10;
export const UPDATE_DEBUG_SLEEP_TOTAL_MS = UPDATE_DEBUG_SLEEP_COUNT * UPDATE_DEBUG_SLEEP_MS;
export const UPDATE_DEBUG_OUTER_MS = 33;
export const UPDATE_DEBUG_INNER_MS = 1;
export const UPDATE_DEBUG_OTHER_MS = UPDATE_DEBUG_OUTER_MS - UPDATE_DEBUG_SLEEP_TOTAL_MS - UPDATE_DEBUG_INNER_MS;
export const UPDATE_DEBUG_NO_SLEEP_S = 2.202;
export const UPDATE_DEBUG_WARMUP_1B_S = 0.5;
export const UPDATE_DEBUG_WARMUP_8B_S = 0.6;
export const UPDATE_DEBUG_SAVED_S = Number((UPDATE_DEBUG_INITIAL_S - UPDATE_DEBUG_NO_SLEEP_S).toFixed(3));
export const UPDATE_DEBUG_SPEEDUP = UPDATE_DEBUG_INITIAL_S / UPDATE_DEBUG_NO_SLEEP_S;
// Decimal GB ÷ TB/s gives milliseconds; this HBM yardstick is not a transport prediction.
export const UPDATE_DEBUG_YARDSTICK_MS = UPDATE_DEBUG_WEIGHT_GB / BW;
export const UPDATE_DEBUG_FULL_YARDSTICK_RATIO = Math.round((UPDATE_DEBUG_INITIAL_S * 1000 / UPDATE_DEBUG_YARDSTICK_MS) / 100) * 100;
// Approximate sleep-block repetitions inferred from rounded full-update times, not an exact tensor count.
export const UPDATE_DEBUG_SLEEP_CALLS = UPDATE_DEBUG_SAVED_S * 1000 / UPDATE_DEBUG_SLEEP_TOTAL_MS;

// Chapter 16 engineering-practice case: the same public weight-update debug log as chapter 7.
export const ENG_PRACTICE_SAMPLES = 100_000;
export const ENG_SOURCE_FILES = 5;
export const ENG_FIRST_BROADCAST_MIN_S = 1.4;
export const ENG_FIRST_BROADCAST_MAX_S = 1.8;
// Public evidence for sgl-project/sglang PR 2279 at head 21fad9b0 and the current contribution guide.
export const ENG_PR_NUMBER = 2279;
export const ENG_PR_HEAD_SHORT = '21fad9b0';
export const ENG_PR_CHANGED_FILES = 12;
export const ENG_PR_ADDITIONS = 1119;
export const ENG_PR_DELETIONS = 60;
export const ENG_PR_CHANGES_REQUESTED = 4;
export const ENG_PR_RETAINED_CHECK_RUNS = 0;
export const ENG_PR_MERGE_DAY = '2024-12-02';

// Constructed FSDP2 memory example, using the source's mixed-precision convention.
export const FSDP_EXAMPLE_PARAMS = 4_000_000_000;
export const FSDP_EXAMPLE_PARAMS_B = FSDP_EXAMPLE_PARAMS / 1_000_000_000;
export const FSDP_DP_SIZE = 8;
export const FSDP_WEIGHT_BYTES = 2;
export const FSDP_GRADIENT_BYTES = 2;
export const FSDP_FP32_BYTES = 4;
export const FSDP_OPTIMIZER_TABLES = 3;
export const FSDP_OPTIMIZER_BYTES = FSDP_OPTIMIZER_TABLES * FSDP_FP32_BYTES;
export const FSDP_BYTES_PER_PARAM = FSDP_WEIGHT_BYTES + FSDP_GRADIENT_BYTES + FSDP_OPTIMIZER_BYTES;
export const FSDP_FULL_WEIGHT_GB = FSDP_EXAMPLE_PARAMS * FSDP_WEIGHT_BYTES / 1_000_000_000;
export const FSDP_FULL_GRADIENT_GB = FSDP_EXAMPLE_PARAMS * FSDP_GRADIENT_BYTES / 1_000_000_000;
export const FSDP_FULL_OPTIMIZER_GB = FSDP_EXAMPLE_PARAMS * FSDP_OPTIMIZER_BYTES / 1_000_000_000;
export const FSDP_FULL_STATE_PER_GPU_GB = FSDP_FULL_WEIGHT_GB + FSDP_FULL_GRADIENT_GB + FSDP_FULL_OPTIMIZER_GB;
export const FSDP_FULL_CLUSTER_STATE_GB = FSDP_FULL_STATE_PER_GPU_GB * FSDP_DP_SIZE;
export const FSDP_FULL_CARD_SHARE = FSDP_FULL_STATE_PER_GPU_GB / HBM_GB;
export const FSDP_SHARD_WEIGHT_GB = FSDP_FULL_WEIGHT_GB / FSDP_DP_SIZE;
export const FSDP_SHARD_GRADIENT_GB = FSDP_FULL_GRADIENT_GB / FSDP_DP_SIZE;
export const FSDP_SHARD_OPTIMIZER_GB = FSDP_FULL_OPTIMIZER_GB / FSDP_DP_SIZE;
export const FSDP_SHARD_STATE_PER_GPU_GB = FSDP_FULL_STATE_PER_GPU_GB / FSDP_DP_SIZE;
export const FSDP_FORWARD_RESIDENT_GB = FSDP_SHARD_WEIGHT_GB + FSDP_SHARD_OPTIMIZER_GB;
export const FSDP_SHARD_CLUSTER_STATE_GB = FSDP_SHARD_STATE_PER_GPU_GB * FSDP_DP_SIZE;
export const FSDP_SHARD_RATIO = FSDP_FULL_STATE_PER_GPU_GB / FSDP_SHARD_STATE_PER_GPU_GB;
export const FSDP_UPDATE_BUFFER_BYTES = 536_870_912;
export const FSDP_UPDATE_BUFFER_MIB = FSDP_UPDATE_BUFFER_BYTES / 1024 / 1024;
// Constructed full-tensor sizes for the updater's flush order, not a memory measurement.
export const FSDP_BUCKET_EXAMPLE_SIZES_MIB = [300, 100, 112, 20];
export const FSDP_BUCKET_EXAMPLE_AB_MIB = FSDP_BUCKET_EXAMPLE_SIZES_MIB[0] + FSDP_BUCKET_EXAMPLE_SIZES_MIB[1];
export const FSDP_BUCKET_EXAMPLE_CD_MIB = FSDP_BUCKET_EXAMPLE_SIZES_MIB[2] + FSDP_BUCKET_EXAMPLE_SIZES_MIB[3];
if (FSDP_BUCKET_EXAMPLE_AB_MIB >= FSDP_UPDATE_BUFFER_MIB ||
    FSDP_BUCKET_EXAMPLE_AB_MIB + FSDP_BUCKET_EXAMPLE_SIZES_MIB[2] < FSDP_UPDATE_BUFFER_MIB ||
    FSDP_BUCKET_EXAMPLE_CD_MIB >= FSDP_UPDATE_BUFFER_MIB) {
  throw new Error('FSDP bucket example must flush before C and retain C+D until export end');
}

// Constructed DP1/CP1 packing example for the pinned FSDP2 train path.
// The shipped script uses 9,216 tokens per GPU; cap 4 belongs only to this example.
export const FSDP_PACK_TOKEN_CAP = 4;
export const FSDP_PRODUCTION_MAX_TOKENS_PER_GPU = 9216;
export const FSDP_PACK_DP_SIZE = 1;
export const FSDP_PACK_CP_SIZE = 1;
export const FSDP_PACK_RECORDS = [
  { id: 'A', tokens: ['pA', 'a1'], responseLength: 1, lossMask: [1], reward: SLIME_EXAMPLE_NORMALIZED_REWARDS[0] },
  { id: 'B', tokens: ['pB', 'b1'], responseLength: 1, lossMask: [1], reward: SLIME_EXAMPLE_NORMALIZED_REWARDS[4] },
  { id: 'C', tokens: ['pC', 'c1', 'c2', 'c3'], responseLength: 2, lossMask: [1, 1], reward: SLIME_EXAMPLE_NORMALIZED_REWARDS[0] },
];
// Balanced membership supplied by pack_sequences for this input; first fit only supplies the count.
export const FSDP_PACK_MEMBERS = [['A', 'B'], ['C']];

// Constructed actor-loss arithmetic for both packs. Clip bounds and zero optional-loss
// coefficients come from scripts/run-qwen3-4B-fsdp.sh at the pinned revision.
export const FSDP_PPO_EPS_CLIP = 0.2;
export const FSDP_PPO_EPS_CLIP_HIGH = 0.28;
const actorClipLow = 1 - FSDP_PPO_EPS_CLIP;
const actorClipHigh = 1 + FSDP_PPO_EPS_CLIP_HIGH;
const makeActorPack = (records: { reward: number; lossMask: number[] }[], ratios: number[][]) => {
  const advantages = records.map((record) => record.reward);
  const masks = records.map((record) => record.lossMask);
  const clippedRatios = ratios.map((values) => values.map((ratio) => Math.min(Math.max(ratio, actorClipLow), actorClipHigh)));
  const unclippedLosses = ratios.map((values, i) => values.map((ratio) => -ratio * advantages[i]));
  const clippedLosses = clippedRatios.map((values, i) => values.map((ratio) => -ratio * advantages[i]));
  const policyLosses = unclippedLosses.map((values, i) => values.map((value, j) => Math.max(value, clippedLosses[i][j])));
  const maskedMeans = policyLosses.map((values, i) => {
    const numerator = values.reduce((sum, value, j) => sum + value * masks[i][j], 0);
    const denominator = Math.max(masks[i].reduce((sum, value) => sum + value, 0), 1);
    return numerator / denominator;
  });
  return {
    logGaps: ratios.map((values) => values.map((ratio) => Math.log(ratio))),
    ratios,
    clippedRatios,
    clipLow: actorClipLow,
    clipHigh: actorClipHigh,
    advantages,
    masks,
    unclippedLosses,
    clippedLosses,
    policyLosses,
    maskedMeans,
    pgLoss: maskedMeans.reduce((sum, value) => sum + value, 0),
  };
};
const actorPack1 = makeActorPack(FSDP_PACK_RECORDS.slice(0, 2), [[1.4], [0.7]]);
const actorPack2 = makeActorPack([FSDP_PACK_RECORDS[2]], [[1, 1]]);
export const FSDP_ACTOR_EXAMPLE = { ...actorPack1, pack2: actorPack2 };

// FP8 rollout and training. Source measurements keep their original configurations;
// the 4B-value byte and scale examples are constructed, not RL measurements.
export const FP8_BYTES = 1;
export const FP8_BF16_BYTES = FSDP_WEIGHT_BYTES;
export const FP8_PARAMS = FSDP_EXAMPLE_PARAMS;
export const FP8_PARAMS_B = FP8_PARAMS / 1_000_000_000;
export const FP8_BF16_WEIGHT_GB = FP8_PARAMS * FP8_BF16_BYTES / 1_000_000_000;
export const FP8_WEIGHT_GB = FP8_PARAMS * FP8_BYTES / 1_000_000_000;
export const FP8_WEIGHT_SAVED_GB = FP8_BF16_WEIGHT_GB - FP8_WEIGHT_GB;
export const FP8_BF16_IDEAL_READ_MS = FP8_BF16_WEIGHT_GB / BW;
export const FP8_IDEAL_READ_MS = FP8_WEIGHT_GB / BW;
export const FP8_H100_TFLOPS = 1979;
export const FP8_FORMAT_MAX = 448;
export const FP8_EXAMPLE_VALUES = [1, 3.2, 8];
export const FP8_EXAMPLE_MAX = Math.max(...FP8_EXAMPLE_VALUES.map(Math.abs));
export const FP8_EXAMPLE_SCALE = FP8_EXAMPLE_MAX / FP8_FORMAT_MAX;
export const FP8_EXAMPLE_SCALED_MIDDLE = FP8_EXAMPLE_VALUES[1] / FP8_EXAMPLE_SCALE;
export const FP8_EXAMPLE_FP8_VALUES = [56, 176, 448];
export const FP8_EXAMPLE_RESTORED = FP8_EXAMPLE_FP8_VALUES.map((value) => value * FP8_EXAMPLE_SCALE);
export const FP8_EXAMPLE_MIDDLE_ERROR = Math.abs(FP8_EXAMPLE_RESTORED[1] - FP8_EXAMPLE_VALUES[1]);
export const FP8_EXAMPLE_RECORD = {
  id: 'W[1]',
  original: FP8_EXAMPLE_VALUES[1],
  scale: FP8_EXAMPLE_SCALE,
  scaled: FP8_EXAMPLE_SCALED_MIDDLE,
  code: FP8_EXAMPLE_FP8_VALUES[1],
  restored: FP8_EXAMPLE_RESTORED[1],
  error: FP8_EXAMPLE_MIDDLE_ERROR,
};
export const FP8_BLOCK_SIDE = 128;
export const FP8_BLOCK_VALUES = FP8_BLOCK_SIDE * FP8_BLOCK_SIDE;
export const FP8_BLOCK_PAYLOAD_BYTES = FP8_BLOCK_VALUES * FP8_BYTES;
export const FP8_BLOCK_BF16_BYTES = FP8_BLOCK_VALUES * FP8_BF16_BYTES;
export const FP8_SCALE_BYTES = 4;
export const FP8_BLOCK_TOTAL_BYTES = FP8_BLOCK_PAYLOAD_BYTES + FP8_SCALE_BYTES;
export const FP8_BLOCK_SAVED_BYTES = FP8_BLOCK_BF16_BYTES - FP8_BLOCK_TOTAL_BYTES;
export const FP8_BLOCK_SAVED_SHARE = FP8_BLOCK_SAVED_BYTES / FP8_BLOCK_BF16_BYTES;
export const FP8_PUBLIC_FORWARD_BF16_MS = 463;
export const FP8_PUBLIC_FORWARD_FP8_MS = 529;
export const FP8_PUBLIC_BACKWARD_BF16_MS = 1567;
export const FP8_PUBLIC_BACKWARD_FP8_MS = 1061;
export const FP8_PUBLIC_TOTAL_BF16_MS = FP8_PUBLIC_FORWARD_BF16_MS + FP8_PUBLIC_BACKWARD_BF16_MS;
export const FP8_PUBLIC_TOTAL_FP8_MS = FP8_PUBLIC_FORWARD_FP8_MS + FP8_PUBLIC_BACKWARD_FP8_MS;
export const FP8_PUBLIC_TIME_SAVED_MS = FP8_PUBLIC_TOTAL_BF16_MS - FP8_PUBLIC_TOTAL_FP8_MS;
export const FP8_PUBLIC_TIME_SAVED_SHARE = FP8_PUBLIC_TIME_SAVED_MS / FP8_PUBLIC_TOTAL_BF16_MS;
export const FP8_PUBLIC_MEMORY_BF16_GB = 68.1;
export const FP8_PUBLIC_MEMORY_FP8_GB = 58.3;
export const FP8_PUBLIC_MEMORY_SAVED_GB = FP8_PUBLIC_MEMORY_BF16_GB - FP8_PUBLIC_MEMORY_FP8_GB;
export const FP8_PUBLIC_MEMORY_SAVED_SHARE = FP8_PUBLIC_MEMORY_SAVED_GB / FP8_PUBLIC_MEMORY_BF16_GB;
export const FP8_GEMM_DIFF_SMALL_CUBLAS = 0.00068;
export const FP8_GEMM_DIFF_SMALL_DEEPGEMM = 0.00036;
export const FP8_GEMM_DIFF_LARGE_CUBLAS = 0.000681;
export const FP8_GEMM_DIFF_LARGE_DEEPGEMM = 0.00065;
export const INT4_WEIGHT_BYTES = 0.5;
export const INT4_PAYLOAD_SAVING_SHARE = 1 - INT4_WEIGHT_BYTES / FP8_BF16_BYTES;

// Constructed 32-value group used throughout the INT4 QAT chapter.
export const INT4_GROUP_SIZE = 32;
export const INT4_GROUP_BF16_BYTES = INT4_GROUP_SIZE * FP8_BF16_BYTES;
export const INT4_GROUP_PACKED_BYTES = INT4_GROUP_SIZE * INT4_WEIGHT_BYTES;
export const INT4_GROUP_SAVED_BYTES = INT4_GROUP_BF16_BYTES - INT4_GROUP_PACKED_BYTES;
export const INT4_PACK_OFFSET = 8;
export const INT4_CODES_PER_WORD = 8;
export const INT4_WORD_BITS = 32;
export const INT4_SCALE_BYTES = 2;
export const INT4_GROUP_STORED_BYTES = INT4_GROUP_PACKED_BYTES + INT4_SCALE_BYTES;
export const INT4_GROUP_EFFECTIVE_BITS = INT4_GROUP_STORED_BYTES * 8 / INT4_GROUP_SIZE;
export const INT4_GROUP_STORED_SAVING_SHARE = (INT4_GROUP_BF16_BYTES - INT4_GROUP_STORED_BYTES) / INT4_GROUP_BF16_BYTES;
export const INT4_PACK_EXAMPLE_CODES = [1, 4, 7, -7, -1, 0, 4, 6];
export const INT4_PACK_EXAMPLE_UNSIGNED = INT4_PACK_EXAMPLE_CODES.map((value) => value + INT4_PACK_OFFSET);
export const INT4_PACK_EXAMPLE_WORD = INT4_PACK_EXAMPLE_UNSIGNED.reduce((word, value, i) => word + value * 2 ** (4 * i), 0);
export const INT4_PACK_EXAMPLE_HEX = `0x${INT4_PACK_EXAMPLE_WORD.toString(16).toUpperCase().padStart(8, '0')}`;
export const INT4_MARLIN_SCALE_INPUT = Array.from({ length: 64 }, (_, i) => i);
export const INT4_MARLIN_SCALE_PERM = Array.from({ length: 8 }, (_, i) => (
  Array.from({ length: 8 }, (_, j) => i + 8 * j)
)).flat();
export const INT4_MARLIN_SCALE_OUTPUT = INT4_MARLIN_SCALE_PERM.map((i) => INT4_MARLIN_SCALE_INPUT[i]);

// Public Kimi-K2-Thinking checkpoint metadata and the article's H200 capacity.
export const KIMI_CHECKPOINT_BYTES = 594_205_920_512;
export const KIMI_CHECKPOINT_GB = KIMI_CHECKPOINT_BYTES / 1_000_000_000;
export const INT4_H200_MEMORY_GB = 141;
export const INT4_ROLLOUT_GPU_COUNT = 8;
export const INT4_H200_TOTAL_GB = INT4_H200_MEMORY_GB * INT4_ROLLOUT_GPU_COUNT;
export const KIMI_CHECKPOINT_PER_GPU_GB = KIMI_CHECKPOINT_GB / INT4_ROLLOUT_GPU_COUNT;
export const KIMI_CHECKPOINT_OVER_ONE_CARD = KIMI_CHECKPOINT_GB / INT4_H200_MEMORY_GB;
export const INT4_QMAX = 7;
export const INT4_REAL_QMIN = -8;
export const INT4_EXAMPLE_VALUES = [0.10, 0.35, 0.70];
export const INT4_EXAMPLE_MAX = Math.max(...INT4_EXAMPLE_VALUES.map(Math.abs));
export const INT4_EXAMPLE_SCALE = INT4_EXAMPLE_MAX / INT4_QMAX;
export const INT4_EXAMPLE_SCALED_MIDDLE = INT4_EXAMPLE_VALUES[1] / INT4_EXAMPLE_SCALE;
export const INT4_EXAMPLE_MIDDLE_CODE = 4;
export const INT4_EXAMPLE_CODES = [1, INT4_EXAMPLE_MIDDLE_CODE, 7];
export const INT4_EXAMPLE_RESTORED = INT4_EXAMPLE_CODES.map((value) => value * INT4_EXAMPLE_SCALE);
export const INT4_EXAMPLE_MIDDLE_ERROR = Math.abs(INT4_EXAMPLE_RESTORED[1] - INT4_EXAMPLE_VALUES[1]);
export const INT4_EXAMPLE_RECORD = {
  id: 'W[1]',
  original: INT4_EXAMPLE_VALUES[1],
  scaled: INT4_EXAMPLE_SCALED_MIDDLE,
  code: INT4_EXAMPLE_MIDDLE_CODE,
  restored: INT4_EXAMPLE_RESTORED[1],
  error: INT4_EXAMPLE_MIDDLE_ERROR,
};

// Reported MiMo-7B-RL H200 experiment in Awesome-ML-SYS slime/spec/readme.md:66-94.
export const SPEC_FROZEN_ROLLOUT_TOKENS_S = 1464;
export const SPEC_ONLINE_ROLLOUT_TOKENS_S = 1667;
export const SPEC_ONLINE_OVER_FROZEN = SPEC_ONLINE_ROLLOUT_TOKENS_S / SPEC_FROZEN_ROLLOUT_TOKENS_S - 1;

// Constructed one-layer MTP mask example from Awesome-ML-SYS slime/spec/readme.md:158-176.
export const SPEC_EXAMPLE_MASK = [1, 0, 1, 1, 0];
export const SPEC_MASK_SHIFT_ONCE = SPEC_EXAMPLE_MASK.map((_, i) => SPEC_EXAMPLE_MASK[i + 1] ?? 0);
export const SPEC_MASK_SHIFT_TWICE = SPEC_MASK_SHIFT_ONCE.map((_, i) => SPEC_MASK_SHIFT_ONCE[i + 1] ?? 0);
export const SPEC_MTP_MASK = SPEC_MASK_SHIFT_ONCE.map((value, i) => value * SPEC_MASK_SHIFT_TWICE[i]);
export const SPEC_MTP_LAYER_COUNT = 1;
export const SPEC_MTP_LOSS_SCALING_FACTOR = 0.2;
export const SPEC_MTP_LAYER_SCALE = SPEC_MTP_LOSS_SCALING_FACTOR / SPEC_MTP_LAYER_COUNT;
export const SPEC_MTP_DENOMINATOR = SPEC_MASK_SHIFT_TWICE.reduce((sum, value) => sum + value, 0);
export const SPEC_MTP_KEPT_COUNT = SPEC_MTP_MASK.reduce((sum, value) => sum + value, 0);
export const SPEC_MTP_CE_VALUES = [2, 5, 3, 4, 6];
export const SPEC_MTP_MASKED_CE = SPEC_MTP_CE_VALUES.map((value, i) => value * SPEC_MTP_MASK[i]);
export const SPEC_MTP_SCALED_CE = SPEC_MTP_MASKED_CE.map((value) => value * SPEC_MTP_LAYER_SCALE);
export const SPEC_MTP_AUXILIARY = SPEC_MTP_SCALED_CE.map((value) => value / SPEC_MTP_DENOMINATOR);
if (SPEC_MTP_DENOMINATOR !== 2 || SPEC_MTP_KEPT_COUNT !== 1 || SPEC_MTP_MASKED_CE[1] !== 5 || SPEC_MTP_SCALED_CE[1] !== 1 || SPEC_MTP_AUXILIARY[1] !== 0.5) {
  throw new Error('Unexpected one-layer MTP loss-weighting example');
}

export const SPEC_NO_SPEC_ROLLOUT_TOKENS_S = 1219;
export const SPEC_FROZEN_OVER_NO_SPEC = SPEC_FROZEN_ROLLOUT_TOKENS_S / SPEC_NO_SPEC_ROLLOUT_TOKENS_S - 1;
export const SPEC_ONLINE_OVER_NO_SPEC = SPEC_ONLINE_ROLLOUT_TOKENS_S / SPEC_NO_SPEC_ROLLOUT_TOKENS_S - 1;
export const SPEC_NO_SPEC_LONG_TAIL_TOKENS_S = 47;
export const SPEC_FROZEN_LONG_TAIL_TOKENS_S = 57;
export const SPEC_ONLINE_LONG_TAIL_TOKENS_S = 65;
export const SPEC_NO_SPEC_TRAIN_S = 141;
export const SPEC_FROZEN_TRAIN_S = 143;
export const SPEC_ONLINE_TRAIN_S = 148;
export const SPEC_ONLINE_EXTRA_TRAIN_S = SPEC_ONLINE_TRAIN_S - SPEC_NO_SPEC_TRAIN_S;
export const SPEC_ONLINE_EXTRA_FROZEN_TRAIN_S = SPEC_ONLINE_TRAIN_S - SPEC_FROZEN_TRAIN_S;
export const SPEC_ONLINE_TRAIN_OVER_NO_SPEC = SPEC_ONLINE_TRAIN_S / SPEC_NO_SPEC_TRAIN_S - 1;
export const SPEC_ONLINE_TRAIN_OVER_FROZEN = SPEC_ONLINE_TRAIN_S / SPEC_FROZEN_TRAIN_S - 1;

// Constructed two-action trajectory for the multi-turn agent chapter.
// Letters stand for token spans, not a real tokenizer's output.
export const AGENT_PROMPT_TOKENS = 2;
export const AGENT_FIRST_ACTION_TOKENS = 4;
export const AGENT_OBSERVATION_TOKENS = 3;
export const AGENT_SECOND_ACTION_TOKENS = 5;
export const AGENT_CONTEXT_BEFORE_SECOND_TOKENS = AGENT_FIRST_ACTION_TOKENS + AGENT_OBSERVATION_TOKENS;
export const AGENT_SECOND_CALL_INPUT_TOKENS = AGENT_PROMPT_TOKENS + AGENT_CONTEXT_BEFORE_SECOND_TOKENS;
export const AGENT_RESPONSE_TOKENS = AGENT_CONTEXT_BEFORE_SECOND_TOKENS + AGENT_SECOND_ACTION_TOKENS;
export const AGENT_MODEL_ACTION_TOKENS = AGENT_FIRST_ACTION_TOKENS + AGENT_SECOND_ACTION_TOKENS;
export const AGENT_SAMPLE_TOKENS = AGENT_PROMPT_TOKENS + AGENT_RESPONSE_TOKENS;
export const AGENT_DUMMY_PREFIX_TOKENS = 6;
export const AGENT_FORMATTED_OBSERVATION_TOKENS = AGENT_DUMMY_PREFIX_TOKENS + AGENT_OBSERVATION_TOKENS;
export const AGENT_INITIAL_IMAGES = 1;
export const AGENT_OBSERVATION_IMAGES = 1;
export const AGENT_TOTAL_IMAGES = AGENT_INITIAL_IMAGES + AGENT_OBSERVATION_IMAGES;
export const AGENT_INITIAL_TENSOR_ROWS = 2;
export const AGENT_OBSERVATION_TENSOR_ROWS = 1;
export const AGENT_MERGED_TENSOR_ROWS = AGENT_INITIAL_TENSOR_ROWS + AGENT_OBSERVATION_TENSOR_ROWS;
export const AGENT_CONCAT_LIVE_ROWS = AGENT_INITIAL_TENSOR_ROWS + AGENT_OBSERVATION_TENSOR_ROWS + AGENT_MERGED_TENSOR_ROWS;
export const AGENT_EXAMPLE_MAX_TURNS = 2;
export const AGENT_EXAMPLE_TOKEN_BUDGET = AGENT_RESPONSE_TOKENS;
export const AGENT_SHORT_RESPONSE_TOKENS = AGENT_CONTEXT_BEFORE_SECOND_TOKENS;
export const AGENT_SHORT_PADDING_TOKENS = AGENT_RESPONSE_TOKENS - AGENT_SHORT_RESPONSE_TOKENS;

export const AGENT_CONFIGURED_RESPONSE_LENGTH = AGENT_RESPONSE_TOKENS;
export const AGENT_EXTRA_ACTION_TOKENS = 1;
export const AGENT_OVERLONG_RESPONSE_TOKENS = AGENT_RESPONSE_TOKENS + AGENT_EXTRA_ACTION_TOKENS;
export const AGENT_DROPPED_RESPONSE_TOKENS = AGENT_OVERLONG_RESPONSE_TOKENS - AGENT_CONFIGURED_RESPONSE_LENGTH;
export const AGENT_TRUNCATED_RESPONSE_TOKENS = Math.min(AGENT_OVERLONG_RESPONSE_TOKENS, AGENT_CONFIGURED_RESPONSE_LENGTH);
if (AGENT_OVERLONG_RESPONSE_TOKENS !== 13 || AGENT_DROPPED_RESPONSE_TOKENS !== 1 || AGENT_TRUNCATED_RESPONSE_TOKENS !== 12) {
  throw new Error('Unexpected overlong-agent-response example');
}

// Reported multi-turn rollout profile in Awesome-ML-SYS verl/multi-turn/tool_examples/profile.md.
// Bar layouts that use these shares are illustrative, not replotted measurements.
export const PROFILE_TAIL_REQUEST_SHARE = 0.8;
export const PROFILE_TAIL_TIME_SHARE = 0.4;
export const PROFILE_LOGGER_MAX_LINES = 50;
export const PROFILE_LOGGER_CALLS = 36;
export const PROFILE_EVENT_GENERATE_SHARE = 74.05;
export const PROFILE_EVENT_PREPROCESS_SHARE = 18.57;
export const PROFILE_EVENT_BARRIER_SHARE = 6.39;
export const PROFILE_EVENT_OTHERS_SHARE = Number((100 - PROFILE_EVENT_GENERATE_SHARE - PROFILE_EVENT_PREPROCESS_SHARE - PROFILE_EVENT_BARRIER_SHARE).toFixed(2));

// One anomalous step in a later cap-600 repeat run: step 67, worker 0 against seven waiting workers.
export const PROFILE_PEAK_STEP = 67;
export const PROFILE_PEAK_WORKERS = 8;
export const PROFILE_PEAK_TRAIN_BATCH = 256;
export const PROFILE_PEAK_SAMPLES_PER_PROMPT = 16;
export const PROFILE_PEAK_TOTAL_REQS = PROFILE_PEAK_TRAIN_BATCH * PROFILE_PEAK_SAMPLES_PER_PROMPT;
export const PROFILE_PEAK_REQS_PER_WORKER = PROFILE_PEAK_TOTAL_REQS / PROFILE_PEAK_WORKERS;
// The article says "大概 400 条": an approximate count, not an exact one.
export const PROFILE_PEAK_EARLY_REQS_APPROX = 400;
export const PROFILE_PEAK_EARLY_S = 25;
export const PROFILE_PEAK_GAP_S = 150;
export const PROFILE_PEAK_TURN_ONE_S = 20;
export const PROFILE_PEAK_TURN_TWO_S = 150;
export const PROFILE_PEAK_REPEATS = 6;

// Separate response-length experiment in the same article, not a diagnosis of step 67.
export const PROFILE_CAP_ORIGINAL = 1000;
export const PROFILE_CAP_TUNED = 600;
export const PROFILE_MEAN_RESPONSE_TOKENS = 500;
export const PROFILE_CAP_LOWEST = 400;
export const PROFILE_LOWEST_STEP0_REWARD_DROP = 0.1;
export const PROFILE_LOWEST_FINAL_REWARD = 0.95;

// PR #13587's reported local trace selections and DeepSeek-R1 serving results.
// The operation cards are redrawn schematics, not the author's screenshots.
export const PROFILE_PR_BEFORE_US = 7.854;
export const PROFILE_PR_AFTER_US = 6.544;
export const PROFILE_PR_SAVED_US = Number((PROFILE_PR_BEFORE_US - PROFILE_PR_AFTER_US).toFixed(3));
export const PROFILE_PR_LOCAL_PERCENT = Number((PROFILE_PR_SAVED_US / PROFILE_PR_BEFORE_US * 100).toFixed(1));
export const PROFILE_PR_AFTER_BAR_FRACTION = PROFILE_PR_AFTER_US / PROFILE_PR_BEFORE_US;
export const PROFILE_PR_BENCHMARK = [
  { concurrency: 1, prompts: 5, main: 105.806, pr: 105.542 },
  { concurrency: 4, prompts: 20, main: 372.914, pr: 373.976 },
  { concurrency: 16, prompts: 80, main: 1049.407, pr: 1060.126 },
  { concurrency: 32, prompts: 160, main: 1657.395, pr: 1675.659 },
].map((row) => ({ ...row, changePercent: Number(((row.pr / row.main - 1) * 100).toFixed(2)) }));
if (PROFILE_PR_SAVED_US !== 1.31 || PROFILE_PR_LOCAL_PERCENT !== 16.7 || PROFILE_PR_BENCHMARK.map((row) => row.changePercent).join(',') !== '-0.25,0.28,1.02,1.1') {
  throw new Error('Unexpected PR 13587 profile arithmetic');
}

// Reported memory-leak investigation in Awesome-ML-SYS torch/mem-snapshot/readme.md.
// Curves and block layouts that use these values are illustrative summaries of the report.
export const SNAP_BENCH_REQUESTS = 500;
export const SNAP_SPIKE_GB = 30;
export const SNAP_BASELINE_GB = 145;
export const SNAP_GPU_NAME = 'B200';
export const SNAP_TIMELINE_PEAK_GB = 25;
export const SNAP_SGLANG_PROCESSES = 3;

// Requested recording caps from the article's verl PR 3099 helper.
// The helper forwards each cap only when the installed _record_memory_history signature accepts it.
export const SNAP_TRACE_MAX_ENTRIES = 200_000;
export const SNAP_STACK_DEPTH = 32;
// Constructed filename for the helper's timestamp/tag/rank/pid naming rule.
export const SNAP_DUMP_DIRECTORY = '20261207-0945';
export const SNAP_DUMP_TAG = 'step2';
export const SNAP_DUMP_RANK = '0';
export const SNAP_DUMP_PID = '4012';
export const SNAP_DUMP_FILENAME = `${SNAP_DUMP_TAG}_rank${SNAP_DUMP_RANK}_pid${SNAP_DUMP_PID}.pickle`;
export const SNAP_DUMP_PATH = `${SNAP_DUMP_DIRECTORY}/${SNAP_DUMP_FILENAME}`;

// The drift test across three training-step-end snapshots (VLM RL run).
export const SNAP_OPT_BLOCK_MB = 512;
export const SNAP_BLOCK_STAY_GB = 7.2;
export const SNAP_BLOCK_START_GB = 7.6;
export const SNAP_BLOCK_THIRD_GB = 7.8;
export const SNAP_BLOCK_STEP3_GB = 8.6;
export const SNAP_BLOCK_STEP4_GB = 9.6;
export const SNAP_DRIFT_PER_STEP_GB = Number((SNAP_BLOCK_STEP3_GB - SNAP_BLOCK_START_GB).toFixed(1));

// One known holder's allocator record from the same article.
export const SNAP_OPT_ALLOC_MIB = 518.8;
export const SNAP_OPT_ALLOC_BYTES = 543_956_992;
export const SNAP_OPT_ALLOC_MB = SNAP_OPT_ALLOC_BYTES / 1_000_000;

// verl PR 3136's cleanup helper retries below its attempt cap only while reserved_freed >= 1 GiB.
// The two before/after pairs are a constructed teaching example, not a measured run.
// Separate FSDP2 contiguous-allocation case from torch/mem-snapshot/readme.md:17-31.
export const SNAP_FSDP2_EXPANDABLE_PR = 3020;
export const SNAP_FSDP2_EXPANDABLE_SETTING = 'expandable_segments:True';

export const SNAP_RECLAIM_MAX_RETRIES = 3;
export const SNAP_RECLAIM_RETRY_GIB = 1;
export const SNAP_RECLAIM_ATTEMPTS = [
  { before: 6.0, after: 4.5 },
  { before: 4.5, after: 4.2 },
].map((attempt) => ({ ...attempt, freed: Number((attempt.before - attempt.after).toFixed(1)) }));
export const SNAP_RECLAIM_SCALE_GIB = SNAP_RECLAIM_ATTEMPTS[0].before;
if (SNAP_RECLAIM_ATTEMPTS.map((attempt) => attempt.freed).join(',') !== '1.5,0.3') {
  throw new Error('Unexpected reclaim retry arithmetic');
}

// The fix: periodic reclaim timing and the VLM memory-fraction knob.
export const SNAP_RECLAIM_EVERY_S = 10;
export const SNAP_RECLAIM_EVERY_REQUESTS = 10;
export const SNAP_MEM_FRAC_LLM = 0.85;
export const SNAP_MEM_FRAC_VLM = 0.8;
export const SNAP_MEM_FRAC_LOW = 0.65;
export const SNAP_REQS_PER_WORKER_RULE = 20;

// Chapter 11: training–inference numerical mismatch.
// Step 1's two log probs are constructed teaching values, not a measured run.
export const TIM_ROLLOUT_LOGPROB = -2.318417;
export const TIM_TRAINING_LOGPROB = -2.318442;
export const TIM_LOG_RATIO = TIM_TRAINING_LOGPROB - TIM_ROLLOUT_LOGPROB;
export const TIM_LOGPROB_DIFF = Number(Math.abs(TIM_LOG_RATIO).toFixed(6));
export const TIM_PROB_RATIO = Math.exp(TIM_LOG_RATIO);
export const TIM_PROB_RATIO_TEXT = TIM_PROB_RATIO.toFixed(6);

// Thinking Machines Lab, "Defeating Nondeterminism in LLM Inference" (2025-09-10).
// 1,000 completions from one Qwen3-235B prompt at temperature 0.
export const TML_COMPLETIONS = 1000;
export const TML_UNIQUE_DEFAULT = 80;
export const TML_UNIQUE_ALIGNED = 1;
export const TML_SHARED_TOKENS = 102;
export const TML_DIVERGE_TOKEN = 103;

// THUDM/slime@9bbe3377d640ff7026e301ccdbf77cbb333e5501 examples/train_infer_mismatch_helper/mis.yaml.
export const MIS_TIS_LOWER = 0.5;
export const MIS_TIS_UPPER = 2.0;
// Constructed ratios before batch normalization; truncate caps only above 2.
export const MIS_EXAMPLE_WEIGHTS = [0.4, 1.2, 2.7];
export const MIS_EXAMPLE_TIS = MIS_EXAMPLE_WEIGHTS.map((weight) => Math.min(weight, MIS_TIS_UPPER));
// mis.yaml leaves RS bounds null, so mis.py reuses the TIS bounds.
export const MIS_RS_LOWER = MIS_TIS_LOWER;
export const MIS_RS_UPPER = MIS_TIS_UPPER;
export const MIS_EXAMPLE_RS_MASK = MIS_EXAMPLE_WEIGHTS.map((weight) => Number(weight >= MIS_RS_LOWER && weight <= MIS_RS_UPPER));
export const MIS_RS_LOSS_DENOM = Math.max(MIS_EXAMPLE_RS_MASK.reduce((sum, mask) => sum + mask, 0), 1);

// THUDM/slime@859938dcb2b0791dbae9084a4d9ae91a4f38f3b7 docs/en/advanced/reproducibility.md:
// the six-layer GLM-5.2 single-node EP8 regression gate.
export const SLIME_LOGPROB_GATE = 0.000001;

// Chapter 17: the article's constructed split and this chapter's worker/token example.
export const PARTIAL_START_REQUESTS = 512;
export const PARTIAL_TRAIN_REQUESTS = 128;
export const PARTIAL_PENDING_REQUESTS = PARTIAL_START_REQUESTS - PARTIAL_TRAIN_REQUESTS;
export const PARTIAL_WORKER_COUNT = 4;
export const PARTIAL_REQUESTS_PER_WORKER = PARTIAL_START_REQUESTS / PARTIAL_WORKER_COUNT;
export const PARTIAL_WORKER_FINISH_TICKS = [2, 4, 6, 10];
export const PARTIAL_PHASE_TICKS = [0, ...PARTIAL_WORKER_FINISH_TICKS];
export const PARTIAL_LONGEST_TICK = Math.max(...PARTIAL_WORKER_FINISH_TICKS);
export const PARTIAL_IDLE_WORKER_TICKS = PARTIAL_WORKER_FINISH_TICKS.slice(0, -1).reduce((sum, tick) => sum + PARTIAL_LONGEST_TICK - tick, 0);
export const PARTIAL_TOTAL_WORKER_TICKS = PARTIAL_WORKER_COUNT * PARTIAL_LONGEST_TICK;
export const PARTIAL_IDLE_SHARE = PARTIAL_IDLE_WORKER_TICKS / PARTIAL_TOTAL_WORKER_TICKS;
export const PARTIAL_GRID_COLUMNS = 32;
export const PARTIAL_COMPLETE_ROWS = PARTIAL_TRAIN_REQUESTS / PARTIAL_GRID_COLUMNS;
export const PARTIAL_PENDING_ROWS = PARTIAL_PENDING_REQUESTS / PARTIAL_GRID_COLUMNS;
export const PARTIAL_GRID_ROWS = PARTIAL_COMPLETE_ROWS + PARTIAL_PENDING_ROWS;
export const PARTIAL_TRACKED_REQUEST = PARTIAL_REQUESTS_PER_WORKER * (PARTIAL_WORKER_COUNT - 1) + 1;
export const PARTIAL_ANSWER_TOKENS = 8;
export const PARTIAL_PREFIX_TOKENS = 3;
export const PARTIAL_REMAINING_TOKENS = PARTIAL_ANSWER_TOKENS - PARTIAL_PREFIX_TOKENS;

// Chapter 18: constructed examples for the tradeoffs in rlhf/partial-rollout/readme.md.
export const ROUTE_REQUESTS_PER_GROUP = 4;
export const ROUTE_LONG_DECODE = 8;
export const ROUTE_SHORT_DECODE = 2;
export const ROUTE_PREFIX_MAX_DECODE = [ROUTE_REQUESTS_PER_GROUP * ROUTE_LONG_DECODE, ROUTE_REQUESTS_PER_GROUP * ROUTE_SHORT_DECODE];
export const ROUTE_BALANCED_DECODE = [2 * ROUTE_LONG_DECODE + 2 * ROUTE_SHORT_DECODE, 2 * ROUTE_LONG_DECODE + 2 * ROUTE_SHORT_DECODE];
export const ROUTE_PREFIX_MAX_MAKESPAN = Math.max(...ROUTE_PREFIX_MAX_DECODE);
export const ROUTE_BALANCED_MAKESPAN = Math.max(...ROUTE_BALANCED_DECODE);
export const ROUTE_PREFIX_MAX_IDLE = ROUTE_PREFIX_MAX_MAKESPAN - ROUTE_PREFIX_MAX_DECODE[1];
export const ROUTE_WAIT_SAVED = ROUTE_PREFIX_MAX_MAKESPAN - ROUTE_BALANCED_MAKESPAN;
export const ROUTE_SHARED_PREFIX_TOKENS = 6;
export const ROUTE_UNIQUE_PROMPT_TOKENS = 2;
export const ROUTE_PREFIX_MAX_PREFILL_PER_WORKER = ROUTE_SHARED_PREFIX_TOKENS + ROUTE_REQUESTS_PER_GROUP * ROUTE_UNIQUE_PROMPT_TOKENS;
export const ROUTE_PREFIX_MAX_PREFILL = 2 * ROUTE_PREFIX_MAX_PREFILL_PER_WORKER;
export const ROUTE_BALANCED_PREFILL_PER_WORKER = 2 * (ROUTE_SHARED_PREFIX_TOKENS + 2 * ROUTE_UNIQUE_PROMPT_TOKENS);
export const ROUTE_BALANCED_PREFILL = 2 * ROUTE_BALANCED_PREFILL_PER_WORKER;
export const ROUTE_PREFILL_ADDED = ROUTE_BALANCED_PREFILL - ROUTE_PREFIX_MAX_PREFILL;
export const GRAD_TOTAL_REQUESTS = 1024;
export const GRAD_MICROBATCHES = 4;
export const GRAD_MICROBATCH_SIZE = GRAD_TOTAL_REQUESTS / GRAD_MICROBATCHES;
export const CONTEXT_PROMPT_POSITIONS = 10;
export const CONTEXT_ANSWER_POSITIONS = 6;
export const CONTEXT_REQUIRED_POSITIONS = CONTEXT_PROMPT_POSITIONS + CONTEXT_ANSWER_POSITIONS;
export const CONTEXT_INITIAL_CAP = 12;
export const CONTEXT_NEXT_POSITION = CONTEXT_REQUIRED_POSITIONS + 1;
export const CONTEXT_RESIZED_CAP = CONTEXT_NEXT_POSITION;

// Chapter 19: reported GAE-only timings from rlhf/slime/batch-GAE/ppo-gae-chunk.md:244-249.
export const GAE_BENCH_BATCH = 256;
export const GAE_BENCH_TOKENS = 131072;
export const GAE_BENCH_SERIAL_S = 5.935994;
export const GAE_BENCH_CHUNK_SIZE = 256;
export const GAE_BENCH_CHUNK_S = 0.018390;
export const GAE_BENCH_SCALE_S = 6;
export const GAE_BENCH_SPEEDUP = GAE_BENCH_SERIAL_S / GAE_BENCH_CHUNK_S;
export const GAE_BENCH_CHUNKS = GAE_BENCH_TOKENS / GAE_BENCH_CHUNK_SIZE;
export const GAE_BENCH_CARRIES = GAE_BENCH_CHUNKS - 1;

// Constructed eight-token example. The decay w = gamma * lambda is fixed to 0.5 for readable arithmetic.
export const GAE_EXAMPLE_DELTAS = [1, 2, 3, 4, 5, 6, 7, 8];
export const GAE_EXAMPLE_DECAY = 0.5;
const serialGae = (deltas: number[], w: number) => {
  const advantages = Array(deltas.length).fill(0);
  let carry = 0;
  for (let i = deltas.length - 1; i >= 0; i--) {
    advantages[i] = deltas[i] + w * carry;
    carry = advantages[i];
  }
  return advantages;
};
export const GAE_EXAMPLE_SERIAL = serialGae(GAE_EXAMPLE_DELTAS, GAE_EXAMPLE_DECAY);
export const GAE_EXAMPLE_SERIAL_FOUR = serialGae(GAE_EXAMPLE_DELTAS.slice(0, 4), GAE_EXAMPLE_DECAY);
export const GAE_EXAMPLE_MATRIX = GAE_EXAMPLE_SERIAL_FOUR.map((_, t) =>
  GAE_EXAMPLE_SERIAL_FOUR.map((__, k) => k >= t ? GAE_EXAMPLE_DECAY ** (k - t) : 0));
export const GAE_FULL_MATRIX_CELLS = GAE_BENCH_TOKENS ** 2;
export const GAE_EXAMPLE_CHUNK_SIZE = 4;
export const GAE_EXAMPLE_CHUNKS = Array.from(
  { length: GAE_EXAMPLE_DELTAS.length / GAE_EXAMPLE_CHUNK_SIZE },
  (_, c) => GAE_EXAMPLE_DELTAS.slice(c * GAE_EXAMPLE_CHUNK_SIZE, (c + 1) * GAE_EXAMPLE_CHUNK_SIZE));
export const GAE_EXAMPLE_LOCAL = GAE_EXAMPLE_CHUNKS.map((chunk) => serialGae(chunk, GAE_EXAMPLE_DECAY));
export const GAE_EXAMPLE_MATRIX_LOCAL = GAE_EXAMPLE_CHUNKS.map((chunk) =>
  GAE_EXAMPLE_MATRIX.map((row) => row.reduce((sum, weight, k) => sum + chunk[k] * weight, 0)));
export const GAE_EXAMPLE_MATRIX_MATCH = GAE_EXAMPLE_MATRIX_LOCAL.every((row, c) =>
  row.every((value, i) => Math.abs(value - GAE_EXAMPLE_LOCAL[c][i]) < 1e-12));
if (!GAE_EXAMPLE_MATRIX_MATCH) throw new Error('Shared chunk matrix must match every local GAE scan');
const joinGaeChunks = (deltas: number[], local: number[][], w: number, chunkSize: number) => {
  const full = Array(deltas.length).fill(0);
  for (let c = local.length - 1; c >= 0; c--) {
    const start = c * chunkSize;
    const end = Math.min(start + chunkSize, deltas.length);
    const nextAdvantage = end < deltas.length ? full[end] : 0;
    for (let i = end - 1; i >= start; i--) {
      full[i] = local[c][i - start] + w ** (end - i) * nextAdvantage;
    }
  }
  return full;
};
export const GAE_EXAMPLE_FULL = joinGaeChunks(GAE_EXAMPLE_DELTAS, GAE_EXAMPLE_LOCAL, GAE_EXAMPLE_DECAY, GAE_EXAMPLE_CHUNK_SIZE);
export const GAE_EXAMPLE_MATCH = GAE_EXAMPLE_FULL.every((value, i) => Math.abs(value - GAE_EXAMPLE_SERIAL[i]) < 1e-12);
if (!GAE_EXAMPLE_MATCH) throw new Error('Chunked GAE example must match serial GAE');
export const GAE_EXAMPLE_CARRY = GAE_EXAMPLE_FULL[GAE_EXAMPLE_CHUNK_SIZE];
export const GAE_EXAMPLE_CARRY_WEIGHTS = GAE_EXAMPLE_DELTAS.slice(0, GAE_EXAMPLE_CHUNK_SIZE).map((_, i) =>
  GAE_EXAMPLE_DECAY ** (GAE_EXAMPLE_CHUNK_SIZE - i));
export const GAE_CHUNK_KERNEL_CELLS = GAE_BENCH_CHUNK_SIZE ** 2;
export const GAE_CHUNK_MODEL_CELLS = GAE_BENCH_TOKENS + GAE_CHUNK_KERNEL_CELLS;
export const GAE_CELL_REDUCTION = GAE_FULL_MATRIX_CELLS / GAE_CHUNK_MODEL_CELLS;

// Chapter 20: a constructed CP1 batch of uneven responses. Counts describe shapes,
// not kernel launches or elapsed time. The direct C=3 call is a teaching probe;
// the pinned wrapper calls chunked_gae without chunk_size, whose default is 128.
type GaeChunkLayout = {
  chunkSize: number;
  padPerRow: number;
  paddedT: number;
  chunksPerRow: number;
  rowChunks: number;
  consumedCarries: number;
  effectiveLengths: number[];
};

const makeGaeChunkLayout = (B: number, T: number, chunkSize: number): GaeChunkLayout => {
  const paddedT = Math.ceil(T / chunkSize) * chunkSize;
  const chunksPerRow = paddedT / chunkSize;
  const effectiveLengths = Array(chunksPerRow).fill(chunkSize);
  effectiveLengths[chunksPerRow - 1] = T - chunkSize * (chunksPerRow - 1);
  return {
    chunkSize,
    padPerRow: paddedT - T,
    paddedT,
    chunksPerRow,
    rowChunks: B * chunksPerRow,
    consumedCarries: B * (chunksPerRow - 1),
    effectiveLengths,
  };
};

const padGaeVector = (values: number[], length: number) => [
  ...values,
  ...Array(Math.max(0, length - values.length)).fill(0),
];

const forwardGaeScan = (deltas: number[], w: number) => {
  let carry = 0;
  return deltas.map((delta) => {
    carry = delta + w * carry;
    return carry;
  });
};

const multiplyGaeRow = (row: number[], matrix: number[][]) => matrix[0].map((_, j) =>
  row.reduce((sum, value, i) => sum + value * matrix[i][j], 0));

const closeGae = (a: number, b: number) => Math.abs(a - b) < 1e-12;
const checkGae = (condition: boolean, message: string): asserts condition => {
  if (!condition) throw new Error(`Variable-length GAE example: ${message}`);
};
const checkGaeVector = (actual: number[], expected: number[], message: string) => {
  checkGae(actual.length === expected.length && actual.every((value, i) => closeGae(value, expected[i])), message);
};

const GAE_VARIABLE_INPUTS = [
  { id: 'A', rewards: [0, 4], values: [1, 2] },
  { id: 'B', rewards: [0, 1, 6], values: [1, 2, 3] },
  { id: 'C', rewards: [0, 1, 2, 8], values: [1, 2, 3, 4] },
];

const makeVariableGaeBatch = () => {
  checkGae(GAE_VARIABLE_INPUTS.length > 0, 'the constructed batch must be nonempty');
  const lengths = GAE_VARIABLE_INPUTS.map((row) => row.rewards.length);
  const B = lengths.length;
  const T = Math.max(...lengths);
  const gamma = 1;
  const lambd = 0.5;
  const w = gamma * lambd;
  const direct = makeGaeChunkLayout(B, T, 3);
  const wrapperDefault = makeGaeChunkLayout(B, T, 128);
  const M = Array.from({ length: direct.chunkSize }, (_, i) =>
    Array.from({ length: direct.chunkSize }, (_, j) => j >= i ? w ** (j - i) : 0));

  const rows = GAE_VARIABLE_INPUTS.map((input) => {
    const length = input.rewards.length;
    checkGae(length > 0 && input.values.length === length, `${input.id} inputs must have equal positive lengths`);
    const paddedRewards = padGaeVector(input.rewards, T);
    const paddedValues = padGaeVector(input.values, T);
    checkGaeVector(paddedRewards.slice(0, length), input.rewards, `${input.id} reward prefix changed`);
    checkGaeVector(paddedValues.slice(0, length), input.values, `${input.id} value prefix changed`);
    checkGae(paddedRewards.slice(length).every((value) => value === 0), `${input.id} reward pads must be zero`);
    checkGae(paddedValues.slice(length).every((value) => value === 0), `${input.id} value pads must be zero`);

    const deltas = paddedRewards.map((reward, t) =>
      reward + gamma * (t < T - 1 ? paddedValues[t + 1] : 0) - paddedValues[t]);
    const referenceDeltas = input.rewards.map((reward, t) =>
      reward + gamma * (t < length - 1 ? input.values[t + 1] : 0) - input.values[t]);
    const referenceAdvantages = serialGae(referenceDeltas, w);
    const referenceReturns = referenceAdvantages.map((advantage, t) => advantage + input.values[t]);
    const paddedAdvantages = serialGae(deltas, w);
    const paddedReturns = paddedAdvantages.map((advantage, t) => advantage + paddedValues[t]);
    checkGae(deltas.slice(length).every((value) => value === 0), `${input.id} response-pad deltas must be zero`);
    checkGae(paddedAdvantages.slice(length).every((value) => value === 0), `${input.id} response-pad advantages must be zero`);
    checkGaeVector(paddedAdvantages.slice(0, length), referenceAdvantages, `${input.id} padding changed real advantages`);
    checkGaeVector(paddedReturns.slice(0, length), referenceReturns, `${input.id} returns must equal advantage plus value`);

    const reversedDeltas = [...deltas].reverse();
    const reversedPaddedDeltas = padGaeVector(reversedDeltas, direct.paddedT);
    const chunks = Array.from({ length: direct.chunksPerRow }, (_, c) =>
      reversedPaddedDeltas.slice(c * direct.chunkSize, (c + 1) * direct.chunkSize));
    const localChunks = chunks.map((chunk) => forwardGaeScan(chunk, w));
    localChunks.forEach((local, c) => {
      checkGaeVector(local, multiplyGaeRow(chunks[c], M), `${input.id} chunk ${c} matrix output differs from its recurrence`);
    });

    let previousState = 0;
    const globalChunks = localChunks.map((local, c) => {
      const effectiveLength = direct.effectiveLengths[c];
      const global = local.map((value, i) => i < effectiveLength ? value + w ** (i + 1) * previousState : null);
      const last = global[effectiveLength - 1];
      checkGae(last !== null, `${input.id} chunk ${c} needs an effective final state`);
      previousState = last;
      return global;
    });
    const carry = globalChunks[0][direct.chunkSize - 1];
    const secondChunkFirst = globalChunks[1][0];
    checkGae(carry !== null && secondChunkFirst !== null, `${input.id} direct call needs one consumed carry`);

    const directReversed: number[] = [];
    globalChunks.forEach((global, c) => {
      global.slice(0, direct.effectiveLengths[c]).forEach((value) => {
        checkGae(value !== null, `${input.id} wrote an unused local output`);
        directReversed.push(value);
      });
    });
    const directAdvantages = directReversed.reverse();
    checkGaeVector(directAdvantages, paddedAdvantages, `${input.id} direct C=3 result differs from the backward scan`);

    const defaultReversed = padGaeVector(reversedDeltas, wrapperDefault.paddedT);
    const defaultGlobal = forwardGaeScan(defaultReversed, w);
    const defaultAdvantages = defaultGlobal.slice(0, T).reverse();
    checkGaeVector(defaultAdvantages, paddedAdvantages, `${input.id} default C=128 result differs from the backward scan`);

    return {
      ...input,
      length,
      paddedRewards,
      paddedValues,
      deltas,
      referenceAdvantages,
      referenceReturns,
      paddedAdvantages,
      paddedReturns,
      advantages: paddedAdvantages.slice(0, length),
      returns: paddedReturns.slice(0, length),
      reversedDeltas,
      reversedPaddedDeltas,
      chunks,
      localChunks,
      globalChunks,
      carry,
      secondChunkFirst,
      directAdvantages,
      defaultAdvantages,
    };
  });

  const realCells = lengths.reduce((sum, length) => sum + length, 0);
  const batchCells = B * T;
  const responsePads = batchCells - realCells;
  checkGae(lengths.join(',') === '2,3,4' && B === 3 && T === 4, 'constructed lengths must stay 2, 3, 4');
  checkGae(realCells === 9 && batchCells === 12 && responsePads === 3, 'wrapper cell counts must be 9, 12, 3');
  checkGae(rows.flatMap((row) => row.advantages).length === 9, 'must slice nine advantages');
  checkGae(rows.flatMap((row) => row.returns).length === 9, 'must slice nine returns');
  checkGae(direct.padPerRow === 2 && direct.paddedT === 6 && direct.chunksPerRow === 2, 'direct C=3 layout must be 4 to 6 with two chunks');
  checkGae(direct.rowChunks === 6 && direct.consumedCarries === 3, 'direct C=3 needs six row-chunks and three carries');
  checkGae(direct.effectiveLengths.join(',') === '3,1', 'direct C=3 effective lengths must be 3 and 1');
  checkGae(wrapperDefault.padPerRow === 124 && wrapperDefault.paddedT === 128, 'default C=128 must pad 4 to 128');
  checkGae(wrapperDefault.chunksPerRow === 1 && wrapperDefault.rowChunks === 3 && wrapperDefault.consumedCarries === 0,
    'default C=128 needs one chunk per row and no consumed carries');
  checkGaeVector(rows.map((row) => row.carry), [2, 3.5, 4.5], 'direct carries changed');
  checkGaeVector(rows.map((row) => row.secondChunkFirst), [2, 2.75, 3.25], 'carry-corrected first values changed');

  return {
    lengths,
    B,
    T,
    gamma,
    lambd,
    w,
    cpSize: 1,
    realCells,
    batchCells,
    responsePads,
    rows,
    directC3: {
      ...direct,
      M,
      totalChunkPads: B * direct.padPerRow,
      flatInputShape: [direct.rowChunks, direct.chunkSize],
      flatOutputShape: [direct.rowChunks, direct.chunkSize],
    },
    wrapperDefault,
  };
};

export const GAE_BATCH = makeVariableGaeBatch();

// Chapter 21: one constructed tool_agent request. Symbolic token spans keep the
// mechanism visible without claiming output from a real tokenizer or server.
const AGENT_A = ['A0', 'A1', 'A2'];
const AGENT_T = ['T0', 'T1'];
const AGENT_GEN = ['G0'];
const AGENT_TOOL_RESPONSE_IDS = [...AGENT_T, ...AGENT_GEN];
const AGENT_B = ['B0', 'B1', 'B2', 'B3'];
const AGENT_SYSTEM_PROMPT_IDS = ['SYS0', 'SYS1'];
const AGENT_FULL_IDS = [...AGENT_SYSTEM_PROMPT_IDS, ...AGENT_TOOL_RESPONSE_IDS];
const AGENT_RESPONSE_LENGTH = 12;
const AGENT_TOOL_LEFT = 390;
const AGENT_TOOL_RIGHT = 1;
const AGENT_TOOL_RESULT = AGENT_TOOL_LEFT + AGENT_TOOL_RIGHT;
const AGENT_BATCH_SECOND_REAL_TOKENS = 6;
const AGENT_BATCH_ROWS = 2;
const AGENT_REAL_IDS = [...AGENT_A, ...AGENT_TOOL_RESPONSE_IDS, ...AGENT_B];
const AGENT_PAD_TOKENS = Math.max(AGENT_RESPONSE_LENGTH - AGENT_REAL_IDS.length, 0);
const AGENT_RAW_MASK = [
  ...AGENT_A.map(() => 1),
  ...AGENT_TOOL_RESPONSE_IDS.map(() => 0),
  ...AGENT_B.map(() => 1),
  ...Array(AGENT_PAD_TOKENS).fill(null),
];
const AGENT_ATTENTION = [
  ...AGENT_REAL_IDS.map(() => 1),
  ...Array(AGENT_PAD_TOKENS).fill(0),
];
const AGENT_FINAL_MASK = AGENT_RAW_MASK.map((value, i) => AGENT_ATTENTION[i] ? value : 0);
const AGENT_NUM_TURNS = 1 + 2 + 1;
if (AGENT_TOOL_RESULT !== 391) throw new Error('AgentLoop calculator example must return 391');
if (AGENT_FULL_IDS.slice(AGENT_SYSTEM_PROMPT_IDS.length).join(',') !== AGENT_TOOL_RESPONSE_IDS.join(',')) {
  throw new Error('AgentLoop token-ID prefix slice must preserve T0, T1 and the GEN tail');
}
if (AGENT_REAL_IDS.length !== 9 + AGENT_GEN.length || AGENT_FINAL_MASK.length !== AGENT_RESPONSE_LENGTH) {
  throw new Error('AgentLoop example must contain 9 + g real tokens in twelve response cells');
}
if (AGENT_FINAL_MASK.some((value) => value === null)) throw new Error('AgentLoop padding must have a numeric final mask');
if (AGENT_FINAL_MASK.filter((value) => value === 1).length !== 7 || AGENT_FINAL_MASK.filter((value) => value === 0).length !== 5) {
  throw new Error('AgentLoop mask must contain seven ones and five zeros');
}
if (!(AGENT_A.length + AGENT_TOOL_RESPONSE_IDS.length < AGENT_RESPONSE_LENGTH)) {
  throw new Error('AgentLoop constructed tool response and GEN tail must fit');
}
if (AGENT_BATCH_SECOND_REAL_TOKENS <= 0 || AGENT_BATCH_SECOND_REAL_TOKENS >= AGENT_RESPONSE_LENGTH || AGENT_BATCH_ROWS !== 2) {
  throw new Error('AgentLoop batch example must contain two padded rows');
}
export const AGENT_LOOP = {
  A: AGENT_A,
  T: AGENT_T,
  GEN: AGENT_GEN,
  toolResponseIds: AGENT_TOOL_RESPONSE_IDS,
  B: AGENT_B,
  responseLength: AGENT_RESPONSE_LENGTH,
  leftOperand: AGENT_TOOL_LEFT,
  rightOperand: AGENT_TOOL_RIGHT,
  toolResult: AGENT_TOOL_RESULT,
  fullTemplateText: `SYS · ${AGENT_TOOL_RESULT} · GEN`,
  systemPromptText: 'SYS · ',
  fullIds: AGENT_FULL_IDS,
  systemPromptIds: AGENT_SYSTEM_PROMPT_IDS,
  prefixLength: AGENT_SYSTEM_PROMPT_IDS.length,
  realIds: AGENT_REAL_IDS,
  responseIds: [...AGENT_REAL_IDS, ...Array(AGENT_PAD_TOKENS).fill('pad')],
  rawMask: AGENT_RAW_MASK,
  attention: AGENT_ATTENTION,
  finalMask: AGENT_FINAL_MASK,
  realTokens: AGENT_REAL_IDS.length,
  modelTokens: AGENT_A.length + AGENT_B.length,
  toolTokens: AGENT_T.length,
  genTokens: AGENT_GEN.length,
  padTokens: AGENT_PAD_TOKENS,
  secondRealTokens: AGENT_BATCH_SECOND_REAL_TOKENS,
  secondPadTokens: AGENT_RESPONSE_LENGTH - AGENT_BATCH_SECOND_REAL_TOKENS,
  batchRows: AGENT_BATCH_ROWS,
  userTurns: 1,
  assistantTurns: 2,
  numTurns: AGENT_NUM_TURNS,
  serverCountsBefore: [2, 1],
  serverCountsAfterFirst: [2, 2],
  serverCountsAfterSecond: [2, 2],
};

// Chapter 22: two constructed tool calls. Durations assume cooperative tasks
// and zero scheduling overhead; they are not measurements from verl.
const PARALLEL_A_MS = 120;
const PARALLEL_B_MS = 80;
const PARALLEL_CALLS = [
  { id: 'A', name: 'add', args: '{"a":2,"b":3}', displayArgs: '{"a": 2, "b": 3}', expression: 'add(2,3)', ms: PARALLEL_A_MS },
  { id: 'B', name: 'multiply', args: '{"a":4,"b":5}', displayArgs: '{"a": 4, "b": 5}', expression: 'multiply(4,5)', ms: PARALLEL_B_MS },
];
const PARALLEL_M1 = ['M10', 'M11', 'M12'];
const PARALLEL_TA = ['TA0', 'TA1'];
const PARALLEL_TB = ['TB0', 'TB1'];
const PARALLEL_GEN = ['G0'];
const PARALLEL_TOOL_RESPONSE_IDS = [...PARALLEL_TA, ...PARALLEL_TB, ...PARALLEL_GEN];
const PARALLEL_M2 = ['M20', 'M21', 'M22', 'M23'];
const PARALLEL_REAL_IDS = [...PARALLEL_M1, ...PARALLEL_TOOL_RESPONSE_IDS, ...PARALLEL_M2];
const PARALLEL_RESPONSE_LENGTH = 12;
const PARALLEL_PAD_TOKENS = Math.max(PARALLEL_RESPONSE_LENGTH - PARALLEL_REAL_IDS.length, 0);
const PARALLEL_RAW_MASK = [
  ...PARALLEL_M1.map(() => 1),
  ...PARALLEL_TOOL_RESPONSE_IDS.map(() => 0),
  ...PARALLEL_M2.map(() => 1),
  ...Array(PARALLEL_PAD_TOKENS).fill(null),
];
const PARALLEL_ATTENTION = [
  ...PARALLEL_REAL_IDS.map(() => 1),
  ...Array(PARALLEL_PAD_TOKENS).fill(0),
];
const PARALLEL_FINAL_MASK = PARALLEL_RAW_MASK.map((value, i) => PARALLEL_ATTENTION[i] ? value : 0);
if (PARALLEL_REAL_IDS.length !== 11 + PARALLEL_GEN.length || PARALLEL_FINAL_MASK.length !== PARALLEL_RESPONSE_LENGTH) {
  throw new Error('Parallel-tool example must contain 11 + g real tokens in twelve response cells');
}
if (!(PARALLEL_M1.length + PARALLEL_TOOL_RESPONSE_IDS.length < PARALLEL_RESPONSE_LENGTH)) {
  throw new Error('Parallel-tool block and GEN tail must fit before M2');
}
if (PARALLEL_FINAL_MASK.some((value) => value === null)) throw new Error('Parallel-tool padding must have a numeric final mask');
if (PARALLEL_FINAL_MASK.filter((value) => value === 1).length !== 7 || PARALLEL_FINAL_MASK.filter((value) => value === 0).length !== 5) {
  throw new Error('Parallel-tool mask must contain seven ones and five zeros');
}
export const PARALLEL_TOOLS = {
  requestId: 'r3',
  calls: PARALLEL_CALLS,
  aMs: PARALLEL_A_MS,
  bMs: PARALLEL_B_MS,
  serialMs: PARALLEL_A_MS + PARALLEL_B_MS,
  overlappedMs: Math.max(PARALLEL_A_MS, PARALLEL_B_MS),
  savedMs: PARALLEL_A_MS + PARALLEL_B_MS - Math.max(PARALLEL_A_MS, PARALLEL_B_MS),
  maxParallelCalls: 2,
  responseLength: PARALLEL_RESPONSE_LENGTH,
  M1: PARALLEL_M1,
  TA: PARALLEL_TA,
  TB: PARALLEL_TB,
  GEN: PARALLEL_GEN,
  toolResponseIds: PARALLEL_TOOL_RESPONSE_IDS,
  M2: PARALLEL_M2,
  realIds: PARALLEL_REAL_IDS,
  responseIds: [...PARALLEL_REAL_IDS, ...Array(PARALLEL_PAD_TOKENS).fill('pad')],
  rawMask: PARALLEL_RAW_MASK,
  attention: PARALLEL_ATTENTION,
  finalMask: PARALLEL_FINAL_MASK,
  realTokens: PARALLEL_REAL_IDS.length,
  modelTokens: PARALLEL_M1.length + PARALLEL_M2.length,
  toolTokens: PARALLEL_TA.length + PARALLEL_TB.length,
  genTokens: PARALLEL_GEN.length,
  padTokens: PARALLEL_PAD_TOKENS,
  mask: PARALLEL_RAW_MASK.slice(0, PARALLEL_REAL_IDS.length),
};

// Chapter 23: two constructed AgentLoopOutput rows in one worker batch.
// The symbol p is the tokenizer's pad ID; attention and mask multiplication
// determine its effect without assuming that p is zero.
const AGENT_BATCH_PROMPT_LENGTH = 3;
const AGENT_BATCH_RESPONSE_LENGTH = 3;
const AGENT_BATCH_INPUTS = [
  { id: 'r0', prompt: ['P0', 'P1', 'P2'], response: ['A0', 'T0', 'A1'], responseMask: [1, 0, 1] },
  { id: 'r1', prompt: ['Q0'], response: ['B0'], responseMask: [1] },
];
const padRow = <T,>(values: T[], length: number, side: 'left' | 'right', pad: T): T[] => {
  const padding = Array(length - values.length).fill(pad);
  return side === 'left' ? [...padding, ...values] : [...values, ...padding];
};
export const AGENT_BATCH = {
  promptLength: AGENT_BATCH_PROMPT_LENGTH,
  responseLength: AGENT_BATCH_RESPONSE_LENGTH,
  rows: AGENT_BATCH_INPUTS.map((row) => {
    const promptIds = padRow(row.prompt, AGENT_BATCH_PROMPT_LENGTH, 'left', 'p');
    const responseIds = padRow(row.response, AGENT_BATCH_RESPONSE_LENGTH, 'right', 'p');
    const promptAttention = padRow(row.prompt.map(() => 1), AGENT_BATCH_PROMPT_LENGTH, 'left', 0);
    const responseAttention = padRow(row.response.map(() => 1), AGENT_BATCH_RESPONSE_LENGTH, 'right', 0);
    const rawResponseMask = padRow<number | null>(row.responseMask, AGENT_BATCH_RESPONSE_LENGTH, 'right', null);
    const finalResponseMask = rawResponseMask.map((value, i) => responseAttention[i] ? value : 0);
    const inputIds = [...promptIds, ...responseIds];
    const attention = [...promptAttention, ...responseAttention];
    const running = attention.map((_, i) => attention.slice(0, i + 1).reduce((sum, value) => sum + value, 0));
    return {
      ...row,
      promptIds,
      responseIds,
      promptAttention,
      responseAttention,
      rawResponseMask,
      finalResponseMask,
      inputIds,
      attention,
      running,
      positionIds: running.map((value, i) => (value - 1) * attention[i]),
    };
  }),
  realPromptTokens: AGENT_BATCH_INPUTS.reduce((sum, row) => sum + row.prompt.length, 0),
  realResponseTokens: AGENT_BATCH_INPUTS.reduce((sum, row) => sum + row.response.length, 0),
  realTokens: AGENT_BATCH_INPUTS.reduce((sum, row) => sum + row.prompt.length + row.response.length, 0),
  promptCells: AGENT_BATCH_INPUTS.length * AGENT_BATCH_PROMPT_LENGTH,
  responseCells: AGENT_BATCH_INPUTS.length * AGENT_BATCH_RESPONSE_LENGTH,
  batchCells: AGENT_BATCH_INPUTS.length * (AGENT_BATCH_PROMPT_LENGTH + AGENT_BATCH_RESPONSE_LENGTH),
  padTokens: AGENT_BATCH_INPUTS.reduce((sum, row) => sum + (AGENT_BATCH_PROMPT_LENGTH - row.prompt.length) + (AGENT_BATCH_RESPONSE_LENGTH - row.response.length), 0),
};
if (AGENT_BATCH.realTokens !== 8 || AGENT_BATCH.padTokens !== 4 || AGENT_BATCH.batchCells !== 12) {
  throw new Error('AgentLoop batch must contain eight real tokens and four pads in twelve cells');
}
if (AGENT_BATCH.rows.some((row) => row.inputIds.length !== 6 || row.positionIds.length !== 6)) {
  throw new Error('AgentLoop batch rows must each contain six input positions');
}
if (AGENT_BATCH.rows.some((row) => row.finalResponseMask.some((value) => value === null))) {
  throw new Error('AgentLoop final response masks must be numeric');
}
if (AGENT_BATCH.rows[1].positionIds.join(',') !== '0,0,0,1,0,0') {
  throw new Error('AgentLoop left and right pads must preserve the short request positions');
}

// Chapter 24: symbolic IDs for one constructed multi-turn response. The two
// newline IDs come from the article's documented tokenizer example; no local
// tokenizer or training run is claimed.
const TOKENIZE_REASONING = ['R0', 'R1'];
const TOKENIZE_ANSWER = ['A0', 'A1', 'A2'];
const TOKENIZE_TOOL = ['T0', 'T1', 'T2'];
const TOKENIZE_FOLLOW_UP = ['B0', 'B1'];
const TOKENIZE_ASSISTANT = [...TOKENIZE_REASONING, ...TOKENIZE_ANSWER, ...TOKENIZE_FOLLOW_UP];
const TOKENIZE_RESPONSE = [...TOKENIZE_REASONING, ...TOKENIZE_ANSWER, ...TOKENIZE_TOOL, ...TOKENIZE_FOLLOW_UP];
const TOKENIZE_LOSS_MASK = [
  ...TOKENIZE_REASONING.map(() => 1),
  ...TOKENIZE_ANSWER.map(() => 1),
  ...TOKENIZE_TOOL.map(() => 0),
  ...TOKENIZE_FOLLOW_UP.map(() => 1),
];
const TOKENIZE_DELTA_PREV = 'user:2+2?⏎assistant:Call calc';
const TOKENIZE_DELTA_TOOL_SUFFIX = '⏎tool:4';
const TOKENIZE_DELTA_ASSISTANT_SUFFIX = '⏎assistant:The answer is 4.';
const TOKENIZE_FIXED_BASE = 'system:Rules→user:2+2?';
const TOKENIZE_FIXED_GENERATION_PROMPT = '<assistant>';
const TOKENIZE_FIXED_ASSISTANT_TEXT = 'Think;Call calc';
const TOKENIZE_FIXED_TOOL_TEXT = 'tool:4';
const TOKENIZE_FIXED_FOLLOW_UP_TEXT = 'The answer is 4.';
const TOKENIZE_FIXED_ASSISTANT_PREFIX = TOKENIZE_FIXED_BASE + TOKENIZE_FIXED_GENERATION_PROMPT;
export const AGENT_TOKENIZATION = {
  reasoning: TOKENIZE_REASONING,
  answer: TOKENIZE_ANSWER,
  tool: TOKENIZE_TOOL,
  followUp: TOKENIZE_FOLLOW_UP,
  firstAssistant: [...TOKENIZE_REASONING, ...TOKENIZE_ANSWER],
  assistant: TOKENIZE_ASSISTANT,
  response: TOKENIZE_RESPONSE,
  lossMask: TOKENIZE_LOSS_MASK,
  totalTokens: TOKENIZE_RESPONSE.length,
  assistantTokens: TOKENIZE_ASSISTANT.length,
  toolTokens: TOKENIZE_TOOL.length,
  withoutOldReasoningTokens: TOKENIZE_RESPONSE.length - TOKENIZE_REASONING.length,
  nextPromptTokens: TOKENIZE_REASONING.length + TOKENIZE_ANSWER.length + TOKENIZE_TOOL.length,
  nextPromptWithoutOldReasoningTokens: TOKENIZE_ANSWER.length + TOKENIZE_TOOL.length,
  newlineTogetherId: 271,
  newlineSeparateIds: [198, 198],
  deltaPrev: TOKENIZE_DELTA_PREV,
  deltaToolSuffix: TOKENIZE_DELTA_TOOL_SUFFIX,
  deltaAssistantSuffix: TOKENIZE_DELTA_ASSISTANT_SUFFIX,
  deltaCurr: TOKENIZE_DELTA_PREV + TOKENIZE_DELTA_TOOL_SUFFIX,
  deltaOffset: TOKENIZE_DELTA_PREV.length,
  fixedBase: TOKENIZE_FIXED_BASE,
  fixedGenerationPrompt: TOKENIZE_FIXED_GENERATION_PROMPT,
  fixedBaseOffset: TOKENIZE_FIXED_BASE.length,
  fixedAssistantOffset: TOKENIZE_FIXED_ASSISTANT_PREFIX.length,
  fixedAssistantText: TOKENIZE_FIXED_ASSISTANT_TEXT,
  fixedToolText: TOKENIZE_FIXED_TOOL_TEXT,
  fixedFollowUpText: TOKENIZE_FIXED_FOLLOW_UP_TEXT,
  fixedAssistantRender: TOKENIZE_FIXED_ASSISTANT_PREFIX + TOKENIZE_FIXED_ASSISTANT_TEXT,
  fixedToolRender: TOKENIZE_FIXED_BASE + TOKENIZE_FIXED_TOOL_TEXT,
  fixedFollowUpRender: TOKENIZE_FIXED_ASSISTANT_PREFIX + TOKENIZE_FIXED_FOLLOW_UP_TEXT,
};
if (AGENT_TOKENIZATION.deltaCurr.slice(AGENT_TOKENIZATION.deltaOffset) !== AGENT_TOKENIZATION.deltaToolSuffix) {
  throw new Error('Tokenization delta offset must select exactly the tool suffix');
}
if (AGENT_TOKENIZATION.fixedBaseOffset !== 22 || AGENT_TOKENIZATION.fixedGenerationPrompt.length !== 11 || AGENT_TOKENIZATION.fixedAssistantOffset !== 33) {
  throw new Error('Fixed-base offsets must be 22 characters without and 33 with the generation prompt');
}
if (AGENT_TOKENIZATION.fixedAssistantRender.slice(AGENT_TOKENIZATION.fixedAssistantOffset) !== AGENT_TOKENIZATION.fixedAssistantText
  || AGENT_TOKENIZATION.fixedToolRender.slice(AGENT_TOKENIZATION.fixedBaseOffset) !== AGENT_TOKENIZATION.fixedToolText
  || AGENT_TOKENIZATION.fixedFollowUpRender.slice(AGENT_TOKENIZATION.fixedAssistantOffset) !== AGENT_TOKENIZATION.fixedFollowUpText) {
  throw new Error('Fixed-base offsets must select exactly each new message text');
}
if (AGENT_TOKENIZATION.totalTokens !== 10 || AGENT_TOKENIZATION.assistantTokens !== 7 || AGENT_TOKENIZATION.toolTokens !== 3) {
  throw new Error('Tokenization example must contain seven assistant and three tool tokens');
}
if (AGENT_TOKENIZATION.lossMask.filter((value) => value === 1).length !== AGENT_TOKENIZATION.assistantTokens) {
  throw new Error('Tokenization loss mask must include only assistant tokens');
}
if (AGENT_TOKENIZATION.nextPromptTokens + AGENT_TOKENIZATION.followUp.length !== AGENT_TOKENIZATION.totalTokens
  || AGENT_TOKENIZATION.nextPromptWithoutOldReasoningTokens + AGENT_TOKENIZATION.followUp.length !== AGENT_TOKENIZATION.withoutOldReasoningTokens) {
  throw new Error('The follow-up assistant must complete both final-history counts');
}

// Chapter 25: constructed six-request schedule for the pinned over-sample
// experiment. Times and rewards are teaching inputs, not benchmark results.
const OVER_SAMPLE_REQUEST_IDS = ['A', 'B', 'C', 'D', 'E', 'F'];
const OVER_SAMPLE_COMPLETION_S = [1, 2, 3, 4, 8, 9];
const OVER_SAMPLE_RATE = 0.8;
const OVER_SAMPLE_TARGET = Math.trunc(OVER_SAMPLE_REQUEST_IDS.length * OVER_SAMPLE_RATE);
const OVER_SAMPLE_REWARDS = [1, 0, 1, 0];
const OVER_SAMPLE_REWARD_SUM = OVER_SAMPLE_REWARDS.reduce((sum, reward) => sum + reward, 0);
export const OVER_SAMPLE = {
  requestIds: OVER_SAMPLE_REQUEST_IDS,
  completionS: OVER_SAMPLE_COMPLETION_S,
  rate: OVER_SAMPLE_RATE,
  target: OVER_SAMPLE_TARGET,
  targetTimeS: OVER_SAMPLE_COMPLETION_S[OVER_SAMPLE_TARGET - 1],
  monitorPollS: 4.1,
  lastTimeS: OVER_SAMPLE_COMPLETION_S[OVER_SAMPLE_COMPLETION_S.length - 1],
  realRows: OVER_SAMPLE_TARGET,
  paddingRows: OVER_SAMPLE_REQUEST_IDS.length - OVER_SAMPLE_TARGET,
  responseLength: 4,
  rewards: OVER_SAMPLE_REWARDS,
  rewardSum: OVER_SAMPLE_REWARD_SUM,
  completedRewardMean: OVER_SAMPLE_REWARD_SUM / OVER_SAMPLE_TARGET,
  zeroFilledRewardMean: OVER_SAMPLE_REWARD_SUM / OVER_SAMPLE_REQUEST_IDS.length,
  failureRealRows: 3,
  failurePaddingRows: 3,
};
if (OVER_SAMPLE.target !== 4 || OVER_SAMPLE.targetTimeS !== 4 || OVER_SAMPLE.lastTimeS !== 9) {
  throw new Error('Over-sample example must reach four results at 4 s and the last result at 9 s');
}
if (OVER_SAMPLE.monitorPollS <= OVER_SAMPLE.targetTimeS || OVER_SAMPLE.monitorPollS >= OVER_SAMPLE.completionS[4]) {
  throw new Error('Over-sample monitor poll must follow the target and precede the fifth result');
}
if (OVER_SAMPLE.realRows + OVER_SAMPLE.paddingRows !== OVER_SAMPLE.requestIds.length) {
  throw new Error('Over-sample real and padding rows must preserve the original batch size');
}
if (OVER_SAMPLE.completedRewardMean !== 0.5 || OVER_SAMPLE.rewardSum !== 2) {
  throw new Error('Over-sample completed-only reward mean must be 2 / 4');
}

// Chapter 26: constructed toy vocabulary and timing inputs. These are not benchmarks.
const CONSTRAINT_GPU_MS = 8;
const CONSTRAINT_MASK_MS = 5;
const CONSTRAINT_LONG_MASK_MS = 12;
const CONSTRAINT_APPLY_MS = 1;
const CONSTRAINT_SAMPLE_MS = 1;
export const CONSTRAINT_DECODING = {
  vocabSize: 128_000,
  generatedTokens: 4,
  get naiveChecks() { return this.vocabSize * this.generatedTokens; },
  invalidExamples: 2,
  totalExamples: 3,
  cacheAccepted: 2,
  cacheRejected: 4,
  cacheUncertain: 1,
  get cachedDecisions() { return this.cacheAccepted + this.cacheRejected; },
  get cacheVocabulary() { return this.cachedDecisions + this.cacheUncertain; },
  gpuMs: CONSTRAINT_GPU_MS,
  maskMs: CONSTRAINT_MASK_MS,
  longMaskMs: CONSTRAINT_LONG_MASK_MS,
  applyMs: CONSTRAINT_APPLY_MS,
  sampleMs: CONSTRAINT_SAMPLE_MS,
  serialMs: CONSTRAINT_GPU_MS + CONSTRAINT_MASK_MS + CONSTRAINT_APPLY_MS + CONSTRAINT_SAMPLE_MS,
  overlapMs: Math.max(CONSTRAINT_GPU_MS, CONSTRAINT_MASK_MS) + CONSTRAINT_APPLY_MS + CONSTRAINT_SAMPLE_MS,
  longSerialMs: CONSTRAINT_GPU_MS + CONSTRAINT_LONG_MASK_MS + CONSTRAINT_APPLY_MS + CONSTRAINT_SAMPLE_MS,
  longOverlapMs: Math.max(CONSTRAINT_GPU_MS, CONSTRAINT_LONG_MASK_MS) + CONSTRAINT_APPLY_MS + CONSTRAINT_SAMPLE_MS,
  exposedMaskMs: CONSTRAINT_LONG_MASK_MS - CONSTRAINT_GPU_MS,
};
if (CONSTRAINT_DECODING.naiveChecks !== 512_000 || CONSTRAINT_DECODING.serialMs !== 15 || CONSTRAINT_DECODING.overlapMs !== 10) {
  throw new Error('Constraint-decoding constructed arithmetic drifted');
}
if (CONSTRAINT_DECODING.cachedDecisions !== 6 || CONSTRAINT_DECODING.cacheVocabulary !== 7) {
  throw new Error('Constraint-decoding cache classes must partition seven toy tokens');
}
if (CONSTRAINT_DECODING.longSerialMs !== 22 || CONSTRAINT_DECODING.longOverlapMs !== 14 || CONSTRAINT_DECODING.exposedMaskMs !== 4) {
  throw new Error('Constraint-decoding overlap boundary arithmetic drifted');
}

// Chapter 27: constructed four-GPU DP-attention example from zero-to-sglang
// Part III Chapter 4 §3 and the initial DP-attention implementation in PR #1970.
const DP_LOCAL_ROWS = [3, 1, 0, 2];
const DP_LOCAL_LABELS = [['E1', 'E2', 'E3'], ['F'], [], ['G', 'H']];
const DP_MAX_LOCAL_ROWS = Math.max(...DP_LOCAL_ROWS);
const DP_HIDDEN_SIZE = 2;
const DP_BF16_BYTES = 2;
const DP_ROW_BYTES = DP_HIDDEN_SIZE * DP_BF16_BYTES;
const DP_SLICE_STARTS = DP_LOCAL_ROWS.map((_, rank) => DP_LOCAL_ROWS.slice(0, rank).reduce((sum, count) => sum + count, 0));
const DP_TP_INPUT = [1, 2, 3, 4];
const DP_TP_WEIGHT = [1, 2, 3, 4];
export const DP_ATTENTION = {
  worldSize: 4,
  tpInput: DP_TP_INPUT,
  tpWeight: DP_TP_WEIGHT,
  tpPartials: DP_TP_INPUT.map((value, rank) => value * DP_TP_WEIGHT[rank]),
  tpSum: DP_TP_INPUT.reduce((sum, value, rank) => sum + value * DP_TP_WEIGHT[rank], 0),
  requests: ['A', 'B', 'C', 'D'],
  requestKvGb: 1,
  kvBudgetPerGpuGb: 4,
  baselinePhysicalKvGb: 4 * 1 * 4,
  dpPhysicalKvGb: 4 * 1,
  savedPhysicalKvGb: 4 * 1 * 4 - 4 * 1,
  savedPhysicalKvPercent: (4 * 1 * 4 - 4 * 1) / (4 * 1 * 4) * 100,
  baselineUniqueRequests: 4,
  dpUniqueRequests: 4 * 4,
  localRows: DP_LOCAL_ROWS,
  localLabels: DP_LOCAL_LABELS,
  maxLocalRows: DP_MAX_LOCAL_ROWS,
  hiddenSize: DP_HIDDEN_SIZE,
  bf16Bytes: DP_BF16_BYTES,
  rowBytes: DP_ROW_BYTES,
  validRows: DP_LOCAL_ROWS.reduce((sum, count) => sum + count, 0),
  paddedRowsPerRank: DP_LOCAL_ROWS.map((count) => DP_MAX_LOCAL_ROWS - count),
  paddedRows: DP_MAX_LOCAL_ROWS * DP_LOCAL_ROWS.length,
  paddingRows: DP_MAX_LOCAL_ROWS * DP_LOCAL_ROWS.length - DP_LOCAL_ROWS.reduce((sum, count) => sum + count, 0),
  bufferBytesPerGpu: DP_MAX_LOCAL_ROWS * DP_LOCAL_ROWS.length * DP_ROW_BYTES,
  validActivationBytes: DP_LOCAL_ROWS.reduce((sum, count) => sum + count, 0) * DP_ROW_BYTES,
  paddingBufferBytesPerGpu: (DP_MAX_LOCAL_ROWS * DP_LOCAL_ROWS.length - DP_LOCAL_ROWS.reduce((sum, count) => sum + count, 0)) * DP_ROW_BYTES,
  gatheredOrder: DP_LOCAL_LABELS.flat(),
  sliceStarts: DP_SLICE_STARTS,
  sliceEnds: DP_LOCAL_ROWS.map((count, rank) => DP_SLICE_STARTS[rank] + count),
};
if (DP_ATTENTION.tpPartials.join(',') !== '1,4,9,16' || DP_ATTENTION.tpSum !== 30) {
  throw new Error('DP-attention row-parallel arithmetic drifted');
}
if (DP_ATTENTION.baselinePhysicalKvGb !== 16 || DP_ATTENTION.dpPhysicalKvGb !== 4 || DP_ATTENTION.savedPhysicalKvGb !== 12 || DP_ATTENTION.savedPhysicalKvPercent !== 75) {
  throw new Error('DP-attention KV arithmetic drifted');
}
if (DP_ATTENTION.validRows !== 6 || DP_ATTENTION.paddedRows !== 12 || DP_ATTENTION.paddingRows !== 6 || DP_ATTENTION.bufferBytesPerGpu !== 48 || DP_ATTENTION.validActivationBytes !== 24 || DP_ATTENTION.paddingBufferBytesPerGpu !== 24) {
  throw new Error('DP-attention gather-buffer arithmetic drifted');
}
if (DP_ATTENTION.gatheredOrder.join(',') !== 'E1,E2,E3,F,G,H' || DP_ATTENTION.sliceStarts.join(',') !== '0,3,4,4' || DP_ATTENTION.sliceEnds.join(',') !== '3,4,4,6') {
  throw new Error('DP-attention gather order or local slices drifted');
}

// Chapter 28: constructed DP-attention request layouts over the pinned
// round-robin controller and the same padded all-gather shape as Chapter 27.
const DP_BALANCE_UNEVEN_ROWS = [6, 1, 1, 0];
const DP_BALANCE_EVEN_ROWS = [2, 2, 2, 2];
const DP_BALANCE_UNEVEN_MAX = Math.max(...DP_BALANCE_UNEVEN_ROWS);
const DP_BALANCE_EVEN_MAX = Math.max(...DP_BALANCE_EVEN_ROWS);
const DP_BALANCE_VALID_ROWS = DP_BALANCE_UNEVEN_ROWS.reduce((sum, count) => sum + count, 0);
export const DP_BALANCE = {
  worldSize: 4,
  unevenRows: DP_BALANCE_UNEVEN_ROWS,
  evenRows: DP_BALANCE_EVEN_ROWS,
  requestRows: DP_BALANCE_UNEVEN_ROWS.slice(0, 3),
  validRows: DP_BALANCE_VALID_ROWS,
  unevenMax: DP_BALANCE_UNEVEN_MAX,
  evenMax: DP_BALANCE_EVEN_MAX,
  unevenBufferRows: DP_BALANCE_UNEVEN_MAX * DP_BALANCE_UNEVEN_ROWS.length,
  evenBufferRows: DP_BALANCE_EVEN_MAX * DP_BALANCE_EVEN_ROWS.length,
  unevenPaddingRows: DP_BALANCE_UNEVEN_MAX * DP_BALANCE_UNEVEN_ROWS.length - DP_BALANCE_VALID_ROWS,
  evenPaddingRows: DP_BALANCE_EVEN_MAX * DP_BALANCE_EVEN_ROWS.length - DP_BALANCE_VALID_ROWS,
};
if (DP_BALANCE.validRows !== 8 || DP_BALANCE.unevenBufferRows !== 24 || DP_BALANCE.evenBufferRows !== 8 || DP_BALANCE.unevenPaddingRows !== 16 || DP_BALANCE.evenPaddingRows !== 0) {
  throw new Error('DP-attention load-balancing arithmetic drifted');
}

// Chapter 29: constructed top-2 routes over two normal-DeepEP ranks.
// Every token selects one local and one remote expert so the communication
// example needs no same-rank duplication or padding.
export const EP_EXAMPLE = {
  worldSize: 2,
  expertsPerGpu: 2,
  topK: 2,
  routes: [
    { token: 't0', origin: 0, activation: 'x0', choices: [{ expert: 0, gpu: 0, weight: 0.6 }, { expert: 2, gpu: 1, weight: 0.4 }] },
    { token: 't1', origin: 0, activation: 'x1', choices: [{ expert: 1, gpu: 0, weight: 0.7 }, { expert: 3, gpu: 1, weight: 0.3 }] },
    { token: 't2', origin: 1, activation: 'x2', choices: [{ expert: 0, gpu: 0, weight: 0.5 }, { expert: 2, gpu: 1, weight: 0.5 }] },
    { token: 't3', origin: 1, activation: 'x3', choices: [{ expert: 1, gpu: 0, weight: 0.2 }, { expert: 3, gpu: 1, weight: 0.8 }] },
  ],
};
export const EP_ASSIGNMENTS = EP_EXAMPLE.routes.flatMap((route) => route.choices.map((choice) => ({
  ...route,
  ...choice,
  remote: choice.gpu !== route.origin,
})));
export const EP_COUNTS = {
  tokens: EP_EXAMPLE.routes.length,
  assignments: EP_ASSIGNMENTS.length,
  remote: EP_ASSIGNMENTS.filter((assignment) => assignment.remote).length,
  local: EP_ASSIGNMENTS.filter((assignment) => !assignment.remote).length,
  experts: EP_EXAMPLE.worldSize * EP_EXAMPLE.expertsPerGpu,
  perExpert: EP_ASSIGNMENTS.length / (EP_EXAMPLE.worldSize * EP_EXAMPLE.expertsPerGpu),
};
if (EP_COUNTS.tokens !== 4 || EP_COUNTS.assignments !== 8 || EP_COUNTS.remote !== 4 || EP_COUNTS.local !== 4 || EP_COUNTS.experts !== 4 || EP_COUNTS.perExpert !== 2) {
  throw new Error('Expert-parallel route counts drifted');
}
if (EP_EXAMPLE.routes.some((route) => Math.abs(route.choices.reduce((sum, choice) => sum + choice.weight, 0) - 1) > 1e-9)) {
  throw new Error('Constructed expert weights must sum to one per token');
}

const EP_HOTSPOT_EXPERT_ROWS = [2, 1, 4, 1];
const EP_HOTSPOT_GPU_ROWS = [
  EP_HOTSPOT_EXPERT_ROWS[0] + EP_HOTSPOT_EXPERT_ROWS[1],
  EP_HOTSPOT_EXPERT_ROWS[2] + EP_HOTSPOT_EXPERT_ROWS[3],
];
const EP_HOTSPOT_SLOTS = Math.max(...EP_HOTSPOT_GPU_ROWS);
export const EP_HOTSPOT = {
  expertRows: EP_HOTSPOT_EXPERT_ROWS,
  gpuRows: EP_HOTSPOT_GPU_ROWS,
  slots: EP_HOTSPOT_SLOTS,
  waitSlots: EP_HOTSPOT_GPU_ROWS.map((rows) => EP_HOTSPOT_SLOTS - rows),
};
if (EP_HOTSPOT.expertRows.reduce((sum, rows) => sum + rows, 0) !== EP_COUNTS.assignments
  || EP_HOTSPOT.gpuRows[0] !== 3 || EP_HOTSPOT.gpuRows[1] !== 5
  || EP_HOTSPOT.waitSlots[0] !== 2 || EP_HOTSPOT.waitSlots[1] !== 0) {
  throw new Error('Expert-hotspot row counts drifted');
}

// Chapter 30: a forward-only constructed pipeline over two equal one-slot stages.
export const PP_EXAMPLE = {
  stageCount: 2,
  layersPerStage: 4,
  microbatches: ['A', 'B', 'C', 'D'],
  asyncBatchDepth: 0,
  decodeBatches: [
    { name: 'A', reqs: ['r1', 'r2'] },
    { name: 'B', reqs: ['r3', 'r4'] },
  ],
  decodeSequence: [0, 1, 0],
};
const PP_MICROBATCH_COUNT = PP_EXAMPLE.microbatches.length;
const PP_PIPELINE_SLOTS = PP_MICROBATCH_COUNT + PP_EXAMPLE.stageCount - 1;
const PP_LAYER_WEIGHT_GB = 3;
const PP_KV_PER_STAGE_GB = 1;
const PP_GPU_MEMORY_GB = 16;
const PP_TOTAL_WEIGHT_GB = PP_EXAMPLE.stageCount * PP_EXAMPLE.layersPerStage * PP_LAYER_WEIGHT_GB;
const PP_TOTAL_KV_GB = PP_EXAMPLE.stageCount * PP_KV_PER_STAGE_GB;
const PP_STAGE_WEIGHT_GB = PP_EXAMPLE.layersPerStage * PP_LAYER_WEIGHT_GB;
export const PP_MEMORY = {
  layerWeightGb: PP_LAYER_WEIGHT_GB,
  kvPerStageGb: PP_KV_PER_STAGE_GB,
  gpuCapacityGb: PP_GPU_MEMORY_GB,
  totalWeightGb: PP_TOTAL_WEIGHT_GB,
  totalKvGb: PP_TOTAL_KV_GB,
  stageWeightGb: PP_STAGE_WEIGHT_GB,
  oneCardTotalGb: PP_TOTAL_WEIGHT_GB + PP_TOTAL_KV_GB,
  stageTotalGb: PP_STAGE_WEIGHT_GB + PP_KV_PER_STAGE_GB,
  scaleGb: PP_TOTAL_WEIGHT_GB + PP_TOTAL_KV_GB,
};
export const PP_COUNTS = {
  microbatches: PP_MICROBATCH_COUNT,
  layers: PP_EXAMPLE.stageCount * PP_EXAMPLE.layersPerStage,
  singleGroupJobs: PP_EXAMPLE.stageCount,
  singleGroupCapacity: PP_EXAMPLE.stageCount * PP_EXAMPLE.stageCount,
  singleGroupIdle: PP_EXAMPLE.stageCount * (PP_EXAMPLE.stageCount - 1),
  usefulJobs: PP_MICROBATCH_COUNT * PP_EXAMPLE.stageCount,
  serialSlots: PP_MICROBATCH_COUNT * PP_EXAMPLE.stageCount,
  serialCapacity: PP_MICROBATCH_COUNT * PP_EXAMPLE.stageCount * PP_EXAMPLE.stageCount,
  pipelineSlots: PP_PIPELINE_SLOTS,
  pipelineCapacity: PP_PIPELINE_SLOTS * PP_EXAMPLE.stageCount,
  pipelineIdle: PP_PIPELINE_SLOTS * PP_EXAMPLE.stageCount - PP_MICROBATCH_COUNT * PP_EXAMPLE.stageCount,
  idealTimeRatio: (PP_MICROBATCH_COUNT * PP_EXAMPLE.stageCount) / PP_PIPELINE_SLOTS,
  bubbleRatio: (PP_PIPELINE_SLOTS * PP_EXAMPLE.stageCount - PP_MICROBATCH_COUNT * PP_EXAMPLE.stageCount) / (PP_PIPELINE_SLOTS * PP_EXAMPLE.stageCount),
  idleToWorkRatio: (PP_PIPELINE_SLOTS * PP_EXAMPLE.stageCount - PP_MICROBATCH_COUNT * PP_EXAMPLE.stageCount) / (PP_MICROBATCH_COUNT * PP_EXAMPLE.stageCount),
  ppLoopSize: PP_EXAMPLE.stageCount + PP_EXAMPLE.asyncBatchDepth,
};
export const PP_IMBALANCE = {
  groups: ['A', 'B'],
  fastStageSlots: 1,
  slowStageSlots: 2,
  equalSlots: 3,
  unequalSlots: 5,
  equalUseful: 4,
  unequalUseful: 6,
  equalCapacity: 6,
  unequalCapacity: 10,
  equalIdle: 2,
  unequalIdle: 4,
};
export const PP_PREFILL_CHUNKS = ['p1', 'p2', 'p3', 'p4'];
const PP_SPLIT_FACTOR = 2;
const PP_ROWS_PER_ORIGINAL = 8;
const PP_ACTIVATION_MB_PER_ROW = 1;
const PP_ORIGINAL_STAGE_TIME = 1;
const PP_SMALLER_GROUPS = PP_MICROBATCH_COUNT * PP_SPLIT_FACTOR;
const PP_BUBBLE_CELLS = PP_EXAMPLE.stageCount * (PP_EXAMPLE.stageCount - 1);
export const PP_HANDOFFS = {
  originalGroups: PP_MICROBATCH_COUNT,
  smallerGroups: PP_SMALLER_GROUPS,
  splitFactor: PP_SPLIT_FACTOR,
  rowsPerOriginal: PP_ROWS_PER_ORIGINAL,
  rowsPerSmaller: PP_ROWS_PER_ORIGINAL / PP_SPLIT_FACTOR,
  rowsPerStage: PP_MICROBATCH_COUNT * PP_ROWS_PER_ORIGINAL,
  matrixRows: PP_MICROBATCH_COUNT * PP_ROWS_PER_ORIGINAL * PP_EXAMPLE.stageCount,
  activationMbPerRow: PP_ACTIVATION_MB_PER_ROW,
  originalActivationMb: PP_ROWS_PER_ORIGINAL * PP_ACTIVATION_MB_PER_ROW,
  smallerActivationMb: (PP_ROWS_PER_ORIGINAL / PP_SPLIT_FACTOR) * PP_ACTIVATION_MB_PER_ROW,
  totalActivationMb: PP_MICROBATCH_COUNT * PP_ROWS_PER_ORIGINAL * PP_ACTIVATION_MB_PER_ROW,
  originalDeliveries: PP_MICROBATCH_COUNT * (PP_EXAMPLE.stageCount - 1),
  smallerDeliveries: PP_SMALLER_GROUPS * (PP_EXAMPLE.stageCount - 1),
  originalStageTime: PP_ORIGINAL_STAGE_TIME,
  smallerStageTime: PP_ORIGINAL_STAGE_TIME / PP_SPLIT_FACTOR,
  bubbleCells: PP_BUBBLE_CELLS,
  originalBubbleTime: PP_BUBBLE_CELLS * PP_ORIGINAL_STAGE_TIME,
  smallerBubbleTime: PP_BUBBLE_CELLS * (PP_ORIGINAL_STAGE_TIME / PP_SPLIT_FACTOR),
  originalMakespan: PP_PIPELINE_SLOTS * PP_ORIGINAL_STAGE_TIME,
  smallerMakespan: (PP_SMALLER_GROUPS + PP_EXAMPLE.stageCount - 1) * (PP_ORIGINAL_STAGE_TIME / PP_SPLIT_FACTOR),
  usefulComputeTime: PP_MICROBATCH_COUNT * PP_EXAMPLE.stageCount * PP_ORIGINAL_STAGE_TIME,
};
if (PP_COUNTS.layers !== 8 || PP_COUNTS.singleGroupJobs !== 2 || PP_COUNTS.singleGroupCapacity !== 4 || PP_COUNTS.singleGroupIdle !== 2) {
  throw new Error('Single-group pipeline arithmetic drifted');
}
if (PP_MEMORY.totalWeightGb !== 24 || PP_MEMORY.totalKvGb !== 2 || PP_MEMORY.oneCardTotalGb !== 26 || PP_MEMORY.stageWeightGb !== 12 || PP_MEMORY.stageTotalGb !== 13 || PP_MEMORY.oneCardTotalGb <= PP_MEMORY.gpuCapacityGb || PP_MEMORY.stageTotalGb > PP_MEMORY.gpuCapacityGb || PP_MEMORY.scaleGb !== PP_MEMORY.oneCardTotalGb) {
  throw new Error('Pipeline memory example drifted');
}
if (PP_COUNTS.usefulJobs !== 8 || PP_COUNTS.serialSlots !== 8 || PP_COUNTS.serialCapacity !== 16 || PP_COUNTS.pipelineSlots !== 5 || PP_COUNTS.pipelineCapacity !== 10 || PP_COUNTS.pipelineIdle !== 2 || PP_COUNTS.idealTimeRatio !== 1.6 || PP_COUNTS.bubbleRatio !== 0.2 || PP_COUNTS.idleToWorkRatio !== 0.25) {
  throw new Error('Pipeline schedule arithmetic drifted');
}
if (PP_COUNTS.ppLoopSize !== 2 || PP_EXAMPLE.decodeBatches.length !== 2 || PP_EXAMPLE.decodeSequence.join(',') !== '0,1,0' || PP_EXAMPLE.decodeBatches.some((batch) => batch.reqs.length !== 2)) {
  throw new Error('Pipeline decode example drifted');
}
if (PP_IMBALANCE.equalUseful + PP_IMBALANCE.equalIdle !== PP_IMBALANCE.equalCapacity || PP_IMBALANCE.unequalUseful + PP_IMBALANCE.unequalIdle !== PP_IMBALANCE.unequalCapacity) {
  throw new Error('Pipeline imbalance accounting drifted');
}
if (PP_HANDOFFS.smallerDeliveries !== PP_HANDOFFS.originalDeliveries * PP_HANDOFFS.splitFactor
  || PP_HANDOFFS.rowsPerStage !== PP_HANDOFFS.smallerGroups * PP_HANDOFFS.rowsPerSmaller
  || PP_HANDOFFS.matrixRows !== 64
  || PP_HANDOFFS.totalActivationMb !== PP_HANDOFFS.smallerGroups * PP_HANDOFFS.smallerActivationMb
  || PP_HANDOFFS.totalActivationMb !== 32
  || PP_HANDOFFS.originalMakespan !== 5
  || PP_HANDOFFS.smallerMakespan !== 4.5
  || PP_HANDOFFS.originalBubbleTime !== 2
  || PP_HANDOFFS.smallerBubbleTime !== 1
  || PP_HANDOFFS.usefulComputeTime !== PP_HANDOFFS.smallerGroups * PP_EXAMPLE.stageCount * PP_HANDOFFS.smallerStageTime) {
  throw new Error('Pipeline microbatch trade-off arithmetic drifted');
}
if (PP_PREFILL_CHUNKS.length !== 4) {
  throw new Error('Pipeline prefill example drifted');
}

// Chapter 31: DeepSeek-V3 Technical Report v2 §3.4 deployment units.
export const COMBINE_PREFILL = {
  nodes: 4,
  gpusPerNode: 8,
  tp: 4,
  dp: 8,
  ep: 32,
  originalExpertsPerGpu: 8,
  redundantExpertsPerGpu: 1,
  redundantExperts: 32,
  rebalanceMinutes: 10,
  denseTp: 1,
};
export const COMBINE_DECODE = {
  nodes: 40,
  gpusPerNode: 8,
  tp: 4,
  dp: 80,
  ep: 320,
  expertsPerGpu: 1,
  redundantOrSharedGpus: 64,
};
export const COMBINE_COUNTS = {
  prefillGpus: COMBINE_PREFILL.nodes * COMBINE_PREFILL.gpusPerNode,
  prefillAttentionGpus: COMBINE_PREFILL.tp * COMBINE_PREFILL.dp,
  prefillNaiveProduct: COMBINE_PREFILL.tp * COMBINE_PREFILL.dp * COMBINE_PREFILL.ep,
  prefillOriginalExpertInstances: COMBINE_PREFILL.ep * COMBINE_PREFILL.originalExpertsPerGpu,
  prefillRedundantInstances: COMBINE_PREFILL.ep * COMBINE_PREFILL.redundantExpertsPerGpu,
  prefillExpertInstances: COMBINE_PREFILL.ep * (COMBINE_PREFILL.originalExpertsPerGpu + COMBINE_PREFILL.redundantExpertsPerGpu),
  decodeGpus: COMBINE_DECODE.nodes * COMBINE_DECODE.gpusPerNode,
  decodeAttentionGpus: COMBINE_DECODE.tp * COMBINE_DECODE.dp,
  decodeNaiveProduct: COMBINE_DECODE.tp * COMBINE_DECODE.dp * COMBINE_DECODE.ep,
};
if (COMBINE_COUNTS.prefillGpus !== 32 || COMBINE_COUNTS.prefillAttentionGpus !== 32 || COMBINE_COUNTS.prefillNaiveProduct !== 1024) {
  throw new Error('Combined prefill GPU arithmetic drifted');
}
if (COMBINE_COUNTS.prefillOriginalExpertInstances !== 256 || COMBINE_COUNTS.prefillRedundantInstances !== 32 || COMBINE_COUNTS.prefillExpertInstances !== 288) {
  throw new Error('Combined prefill expert arithmetic drifted');
}
if (COMBINE_COUNTS.decodeGpus !== 320 || COMBINE_COUNTS.decodeAttentionGpus !== 320 || COMBINE_COUNTS.decodeNaiveProduct !== 102400) {
  throw new Error('Combined decode GPU arithmetic drifted');
}
export const COMBINE_LOAD_TOKENS = 12;
export const COMBINE_LOAD_PER_COPY = COMBINE_LOAD_TOKENS / 2;

// Chapter 32: layer 0 of the public DeepSeek EPLB README example.
export const EPLB_WEIGHT = [90, 132, 40, 61, 104, 165, 39, 4, 73, 56, 183, 86];
export const EPLB_CONFIG = { replicas: 16, groups: 4, nodes: 2, gpus: 8 };
export const EPLB_TOTAL_LOAD = EPLB_WEIGHT.reduce((sum, load) => sum + load, 0);
export const EPLB_AVERAGE_LOAD = EPLB_TOTAL_LOAD / EPLB_WEIGHT.length;
export const EPLB_IDEAL_GPU_LOAD = EPLB_TOTAL_LOAD / EPLB_CONFIG.gpus;
export const EPLB_HOTTEST_LOAD = Math.max(...EPLB_WEIGHT);
export const EPLB_HOTTEST_EXPERT = EPLB_WEIGHT.indexOf(EPLB_HOTTEST_LOAD);
export const EPLB_HOTTEST_RATIO = EPLB_HOTTEST_LOAD / EPLB_AVERAGE_LOAD;
export const EPLB_GROUP_EXPERTS = Array.from({ length: EPLB_CONFIG.groups }, (_, group) =>
  EPLB_WEIGHT.map((_, expert) => expert).slice(group * 3, group * 3 + 3));
export const EPLB_GROUP_LOADS = EPLB_GROUP_EXPERTS.map((experts) => experts.reduce((sum, expert) => sum + EPLB_WEIGHT[expert], 0));
export const EPLB_GROUP_ORDER = [1, 3, 0, 2];
export const EPLB_GROUP_NODE = [1, 0, 0, 1];
export const EPLB_NODE_GROUPS = [[1, 2], [3, 0]];
export const EPLB_NODE_EXPERTS = EPLB_NODE_GROUPS.map((groups) => groups.flatMap((group) => EPLB_GROUP_EXPERTS[group]));
export const EPLB_NODE_LOADS = EPLB_NODE_GROUPS.map((groups) => groups.reduce((sum, group) => sum + EPLB_GROUP_LOADS[group], 0));
export const EPLB_NODE_COPY_ROUNDS = [[5, 4], [10, 1]];
export const EPLB_NODE_REPLICATION = EPLB_NODE_EXPERTS.map((experts, node) => {
  const logcnt = experts.map(() => 1);
  const rounds = EPLB_NODE_COPY_ROUNDS[node].map((expert) => {
    const index = experts.indexOf(expert);
    const scores = experts.map((id, i) => EPLB_WEIGHT[id] / logcnt[i]);
    const beforeScore = scores[index];
    if (beforeScore !== Math.max(...scores)) throw new Error('EPLB replication no longer selects the highest current score');
    const beforeCount = logcnt[index];
    logcnt[index]++;
    return { expert, beforeCount, afterCount: logcnt[index], beforeScore, afterScore: EPLB_WEIGHT[expert] / logcnt[index], candidateScores: scores };
  });
  return { experts, logcnt, rounds };
});
export const EPLB_TIE_WEIGHT = [EPLB_WEIGHT[4], EPLB_WEIGHT[4], EPLB_WEIGHT[2]];
export const EPLB_TIE_LOGCNT = [1, 1, 1];
export const EPLB_TIE_SCORES = EPLB_TIE_WEIGHT.map((weight, i) => weight / EPLB_TIE_LOGCNT[i]);
// Executed pinned eplb.py with PyTorch 2.16.0 on CPU; this observation is not a general tie rule.
export const EPLB_TIE_RUNTIME = 'PyTorch 2.16.0 CPU';
export const EPLB_TIE_OBSERVED_INDEX = 0;
export const EPLB_LOGCNT = [1, 2, 1, 1, 2, 2, 1, 1, 1, 1, 2, 1];
export const EPLB_PHY2LOG = [5, 6, 5, 7, 8, 4, 3, 4, 10, 9, 10, 2, 0, 1, 11, 1];
export const EPLB_LOG2PHY = { E10: [8, 10], E5: [0, 2], E1: [15, 13], E4: [7, 5] };
export const EPLB_GPU_REPLICAS = Array.from({ length: EPLB_CONFIG.gpus }, (_, gpu) => {
  const slots = [gpu * 2, gpu * 2 + 1];
  const experts = slots.map((slot) => EPLB_PHY2LOG[slot]);
  const loads = experts.map((expert) => EPLB_WEIGHT[expert] / EPLB_LOGCNT[expert]);
  return { gpu, slots, experts, loads, total: loads.reduce((sum, load) => sum + load, 0) };
});
// Two node-local jobs inside one batched balanced_packing call. Ties keep the lowest source or GPU index.
export const EPLB_NODE_PLACEMENTS = EPLB_NODE_EXPERTS.map((logicalExperts, node) => {
  const physicalExperts = [...logicalExperts, ...EPLB_NODE_COPY_ROUNDS[node]];
  const replicas = physicalExperts.map((expert, source) => ({
    expert,
    source,
    replicaRank: physicalExperts.slice(0, source).filter((other) => other === expert).length,
    load: EPLB_WEIGHT[expert] / EPLB_LOGCNT[expert],
  })).sort((a, b) => b.load - a.load || a.source - b.source);
  const loads = [0, 0, 0, 0];
  const free = [2, 2, 2, 2];
  return replicas.map((replica, order) => {
    let localGpu = -1;
    for (let gpu = 0; gpu < loads.length; gpu++) {
      if (free[gpu] > 0 && (localGpu === -1 || loads[gpu] < loads[localGpu])) localGpu = gpu;
    }
    if (localGpu === -1) throw new Error('EPLB placement has no GPU with a free slot');
    const beforeLoads = [...loads];
    const beforeFree = [...free];
    const rankInPack = 2 - free[localGpu];
    loads[localGpu] += replica.load;
    free[localGpu]--;
    return {
      ...replica,
      node,
      order: node * 8 + order,
      gpu: node * 4 + localGpu,
      localGpu,
      slot: node * 8 + localGpu * 2 + rankInPack,
      rankInPack,
      beforeLoads,
      beforeFree,
      afterLoads: [...loads],
      afterFree: [...free],
    };
  });
});
export const EPLB_PLACEMENTS = EPLB_NODE_PLACEMENTS.flat();
const EPLB_PLACED_PHY2LOG = Array(EPLB_CONFIG.replicas).fill(-1);
for (const placement of EPLB_PLACEMENTS) EPLB_PLACED_PHY2LOG[placement.slot] = placement.expert;
export const EPLB_GLOBAL_GROUPS = 3;
export const EPLB_GLOBAL_REMAINDER = EPLB_GLOBAL_GROUPS % EPLB_CONFIG.nodes;
if (EPLB_TOTAL_LOAD !== 1033 || EPLB_HOTTEST_EXPERT !== 10 || EPLB_GROUP_LOADS.join(',') !== '262,330,116,325') {
  throw new Error('EPLB input or group arithmetic drifted');
}
if (EPLB_NODE_LOADS.join(',') !== '446,587' || EPLB_PHY2LOG.length !== EPLB_CONFIG.replicas) {
  throw new Error('EPLB node packing drifted');
}
for (const [node, replication] of EPLB_NODE_REPLICATION.entries()) {
  if (replication.rounds.map((round) => round.expert).join(',') !== EPLB_NODE_COPY_ROUNDS[node].join(',')) {
    throw new Error('EPLB replication rounds drifted');
  }
  for (const [i, expert] of replication.experts.entries()) {
    if (replication.logcnt[i] !== EPLB_LOGCNT[expert]) throw new Error('EPLB persistent replica counts drifted');
  }
}
if (EPLB_TIE_SCORES.join(',') !== '104,104,40' || EPLB_TIE_SCORES[0] !== EPLB_TIE_SCORES[1]) {
  throw new Error('EPLB constructed tie input drifted');
}
if (EPLB_GPU_REPLICAS.map((gpu) => Number(gpu.total.toFixed(1))).join(',') !== '121.5,86.5,125,113,147.5,131.5,156,152') {
  throw new Error('EPLB GPU load arithmetic drifted');
}
if (EPLB_PLACED_PHY2LOG.join(',') !== EPLB_PHY2LOG.join(',')) {
  throw new Error('EPLB greedy placement no longer reproduces the public map');
}
for (const [name, slots] of Object.entries(EPLB_LOG2PHY)) {
  const expert = Number(name.slice(1));
  const placed = EPLB_PLACEMENTS.filter((placement) => placement.expert === expert)
    .sort((a, b) => a.replicaRank - b.replicaRank).map((placement) => placement.slot);
  if (placed.join(',') !== slots.join(',')) throw new Error(`EPLB replica-rank placement drifted for ${name}`);
}
if (EPLB_PLACEMENTS.length !== EPLB_CONFIG.replicas || EPLB_PLACEMENTS.some((placement) => placement.afterFree[placement.localGpu] < 0)) {
  throw new Error('EPLB placement count or capacity drifted');
}
if (EPLB_GPU_REPLICAS.reduce((sum, gpu) => sum + gpu.total, 0) !== EPLB_TOTAL_LOAD || EPLB_GLOBAL_REMAINDER !== 1) {
  throw new Error('EPLB conservation or policy arithmetic drifted');
}

// Chapter 33: one cached prompt and a fresh four-mask LowConfidence block.
export const DIFFUSION_EXAMPLE = {
  requestId: 'r0',
  blockOffset: 0,
  promptTokens: ['p0', 'p1'],
  blockSize: 4,
  positions: [0, 1, 2, 3],
  candidateTokens: ['A', 'EOS', 'B', 'C'],
  confidence: [0.72, 0.91, 0.63, 0.84],
  eosIndex: 1,
};
export const DIFFUSION_UNMASK_ORDER = [1, 3, 0, 2];
// Four separate constructed forwards. Surviving masks change candidates and confidence.
export const DIFFUSION_FORWARD_VALUES = [
  { candidateTokens: DIFFUSION_EXAMPLE.candidateTokens, confidence: DIFFUSION_EXAMPLE.confidence },
  { candidateTokens: ['A', 'EOS', 'D', 'C'], confidence: [0.76, -Infinity, 0.69, 0.84] },
  { candidateTokens: ['A', 'EOS', 'B', 'C'], confidence: [0.72, -Infinity, 0.66, -Infinity] },
  { candidateTokens: ['A', 'EOS', 'B', 'C'], confidence: [-Infinity, -Infinity, 0.63, -Infinity] },
];
export const DIFFUSION_COUNTS = {
  selectionPasses: DIFFUSION_EXAMPLE.blockSize,
  finalPasses: 1,
  forwards: DIFFUSION_EXAMPLE.blockSize + 1,
  fillIds: DIFFUSION_EXAMPLE.promptTokens.length + DIFFUSION_EXAMPLE.blockSize,
  prefixLen: DIFFUSION_EXAMPLE.promptTokens.length,
  currentInputIds: DIFFUSION_EXAMPLE.blockSize,
  blockStart: DIFFUSION_EXAMPLE.blockSize - DIFFUSION_EXAMPLE.blockSize,
  kvSlotUpdates: (DIFFUSION_EXAMPLE.blockSize + 1) * DIFFUSION_EXAMPLE.blockSize,
  committedAfterEos: DIFFUSION_EXAMPLE.eosIndex + 1,
  skippedAfterEos: DIFFUSION_EXAMPLE.blockSize - DIFFUSION_EXAMPLE.eosIndex - 1,
};
const diffusionComputedOrder = DIFFUSION_FORWARD_VALUES.map(({ confidence }) =>
  confidence.reduce((best, value, index, values) => value > values[best] ? index : best, 0));
if (diffusionComputedOrder.join(',') !== DIFFUSION_UNMASK_ORDER.join(',') || DIFFUSION_COUNTS.forwards !== 5 || DIFFUSION_COUNTS.skippedAfterEos !== 2 || DIFFUSION_COUNTS.blockStart !== 0) {
  throw new Error('Diffusion example arithmetic drifted');
}

// Chapter 34: an exact constructed trimming example, not the official dots3 harness or a timing run.
export const TRIM_WINDOW_TOKENS = 384_000;
export const TRIM_PREFIX_TOKENS = 24_000;
export const TRIM_NEW_TOKENS_PER_ROUND = 3_000;
export const TRIM_FIRST_FULL_ROUND = (TRIM_WINDOW_TOKENS - TRIM_PREFIX_TOKENS) / TRIM_NEW_TOKENS_PER_ROUND;
export const TRIM_KEEP_RATE = 0.75;
export const TRIM_RETAINED_TOKENS = TRIM_WINDOW_TOKENS * TRIM_KEEP_RATE;
export const TRIM_CUT_TOKENS = TRIM_WINDOW_TOKENS - TRIM_RETAINED_TOKENS;
export const TRIM_SHIFTED_TOKENS = TRIM_RETAINED_TOKENS - TRIM_PREFIX_TOKENS;
export const TRIM_FREE_TOKENS = TRIM_WINDOW_TOKENS - TRIM_RETAINED_TOKENS;
export const TRIM_ROUNDS_PER_CYCLE = TRIM_FREE_TOKENS / TRIM_NEW_TOKENS_PER_ROUND;
export const TRIM_NEW_TOKENS_PER_CYCLE = TRIM_ROUNDS_PER_CYCLE * TRIM_NEW_TOKENS_PER_ROUND;
export const TRIM_CYCLE_WITH_SHIFT = TRIM_NEW_TOKENS_PER_CYCLE + TRIM_SHIFTED_TOKENS;
export const TRIM_AVERAGE_WITH_SHIFT = TRIM_CYCLE_WITH_SHIFT / TRIM_ROUNDS_PER_CYCLE;
export const TRIM_COST_RATIO = TRIM_AVERAGE_WITH_SHIFT / TRIM_NEW_TOKENS_PER_ROUND;
export const TRIM_TOKEN_EXAMPLE = [
  { id: 'SYS', removed: false },
  { id: 'A', removed: false },
  { id: 'old 1', removed: true },
  { id: 'old 2', removed: true },
  { id: 'tool', removed: false },
  { id: 'answer', removed: false },
];
if (TRIM_FIRST_FULL_ROUND !== 120 || TRIM_RETAINED_TOKENS !== 288_000 || TRIM_SHIFTED_TOKENS !== 264_000 || TRIM_ROUNDS_PER_CYCLE !== 32 || TRIM_COST_RATIO !== 3.75) {
  throw new Error('Trim example arithmetic drifted');
}

// Chapter 34 Step 5: a constructed 2D rotation, not a measured model vector.
export const TRIM_ROPE_DEGREES_PER_POSITION = 45;
export const TRIM_ROPE_OLD_POSITION = 4;
export const TRIM_ROPE_NEW_POSITION = 2;
export const TRIM_ROPE_BASE_KEY = [1, 0];
// A separate query fixed at p0: its zero-degree RoPE rotation leaves this value unchanged.
export const TRIM_ROPE_QUERY = [1, 0];
const trimRopeAngle = (position: number) => position * TRIM_ROPE_DEGREES_PER_POSITION;
const trimRopeKey = (position: number) => {
  const radians = trimRopeAngle(position) * Math.PI / 180;
  return [Number(Math.cos(radians).toFixed(0)), Number(Math.sin(radians).toFixed(0))];
};
const trimDot = (left: number[], right: number[]) => left[0] * right[0] + left[1] * right[1];
export const TRIM_ROPE_OLD_ANGLE = trimRopeAngle(TRIM_ROPE_OLD_POSITION);
export const TRIM_ROPE_NEW_ANGLE = trimRopeAngle(TRIM_ROPE_NEW_POSITION);
export const TRIM_ROPE_OLD_KEY = trimRopeKey(TRIM_ROPE_OLD_POSITION);
export const TRIM_ROPE_NEW_KEY = trimRopeKey(TRIM_ROPE_NEW_POSITION);
export const TRIM_ROPE_OLD_SCORE = trimDot(TRIM_ROPE_QUERY, TRIM_ROPE_OLD_KEY);
export const TRIM_ROPE_NEW_SCORE = trimDot(TRIM_ROPE_QUERY, TRIM_ROPE_NEW_KEY);
if (TRIM_ROPE_OLD_KEY.join(',') !== '-1,0' || TRIM_ROPE_NEW_KEY.join(',') !== '0,1' || TRIM_ROPE_OLD_SCORE !== -1 || TRIM_ROPE_NEW_SCORE !== 0) {
  throw new Error('Trim RoPE example arithmetic drifted');
}

// Chapter 35: the source's 2k-to-128k full-attention example, with k = 1,024 tokens.
export const DUO_SHORT_PROMPT_K = 2;
export const DUO_LONG_PROMPT_K = 128;
export const DUO_TOKENS_PER_K = 1_024;
export const DUO_SHORT_TOKENS = DUO_SHORT_PROMPT_K * DUO_TOKENS_PER_K;
export const DUO_LONG_TOKENS = DUO_LONG_PROMPT_K * DUO_TOKENS_PER_K;
export const DUO_LENGTH_RATIO = DUO_LONG_TOKENS / DUO_SHORT_TOKENS;
export const DUO_SHORT_SCORE_PAIRS = DUO_SHORT_TOKENS ** 2;
export const DUO_LONG_SCORE_PAIRS = DUO_LONG_TOKENS ** 2;
export const DUO_SCORE_PAIR_RATIO = DUO_LONG_SCORE_PAIRS / DUO_SHORT_SCORE_PAIRS;
if (DUO_LENGTH_RATIO !== 64 || DUO_SCORE_PAIR_RATIO !== 4_096 || DUO_SHORT_SCORE_PAIRS !== 4_194_304 || DUO_LONG_SCORE_PAIRS !== 17_179_869_184) {
  throw new Error('DuoAttention full-grid arithmetic drifted');
}

// Chapter 35 Step 2: one constructed eight-token prompt read by two kinds of heads.
export const DUO_CONTEXT_POSITIONS = Array.from({ length: 8 }, (_, position) => position);
export const DUO_STREAM_FIRST_COUNT = 2;
export const DUO_STREAM_RECENT_COUNT = 3;
export const DUO_RETRIEVAL_READ_POSITIONS = [...DUO_CONTEXT_POSITIONS];
export const DUO_STREAM_READ_POSITIONS = [
  ...DUO_CONTEXT_POSITIONS.slice(0, DUO_STREAM_FIRST_COUNT),
  ...DUO_CONTEXT_POSITIONS.slice(-DUO_STREAM_RECENT_COUNT),
];
export const DUO_STREAM_SKIPPED_POSITIONS = DUO_CONTEXT_POSITIONS.filter((position) => !DUO_STREAM_READ_POSITIONS.includes(position));
export const DUO_RETRIEVAL_READ_COUNT = DUO_RETRIEVAL_READ_POSITIONS.length;
export const DUO_STREAM_READ_COUNT = DUO_STREAM_READ_POSITIONS.length;
export const DUO_STREAM_SKIPPED_COUNT = DUO_STREAM_SKIPPED_POSITIONS.length;
if (DUO_RETRIEVAL_READ_COUNT !== 8 || DUO_STREAM_READ_COUNT !== 5 || DUO_STREAM_SKIPPED_COUNT !== 3 || DUO_STREAM_SKIPPED_POSITIONS.join(',') !== '2,3,4') {
  throw new Error('DuoAttention head-context arithmetic drifted');
}

// Chapter 35 Step 3: token 8 arrives; the sinks stay and the three-position recent window slides.
export const DUO_SINK_POSITIONS = DUO_CONTEXT_POSITIONS.slice(0, DUO_STREAM_FIRST_COUNT);
export const DUO_QUERY_BEFORE = 7;
export const DUO_QUERY_AFTER = 8;
export const DUO_STEP3_POSITIONS = Array.from({ length: DUO_QUERY_AFTER + 1 }, (_, position) => position);
export const DUO_RECENT_BEFORE = DUO_CONTEXT_POSITIONS.slice(-DUO_STREAM_RECENT_COUNT);
export const DUO_RECENT_AFTER = DUO_STEP3_POSITIONS.slice(-DUO_STREAM_RECENT_COUNT);
export const DUO_STEP3_AFTER_SKIPPED = DUO_STEP3_POSITIONS.filter((position) => !DUO_SINK_POSITIONS.includes(position) && !DUO_RECENT_AFTER.includes(position));
export const DUO_STEP3_KEPT_COUNT = DUO_SINK_POSITIONS.length + DUO_RECENT_AFTER.length;
if (DUO_SINK_POSITIONS.join(',') !== '0,1' || DUO_RECENT_BEFORE.join(',') !== '5,6,7' || DUO_RECENT_AFTER.join(',') !== '6,7,8' || DUO_STEP3_AFTER_SKIPPED.join(',') !== '2,3,4,5' || DUO_STEP3_KEPT_COUNT !== 5) {
  throw new Error('DuoAttention sink-window arithmetic drifted');
}

// Chapter 35 Step 4: a logical causal mask and after-chunk cache sets, not physical addresses.
export const DUO_STEP4_POSITIONS = Array.from({ length: DUO_QUERY_AFTER + 1 }, (_, position) => position);
export const DUO_STEP4_CHUNK_SIZE = 3;
export const DUO_STEP4_QUERY_CELLS = DUO_STEP4_POSITIONS.map((query) => {
  const causal = DUO_STEP4_POSITIONS.filter((key) => key <= query);
  const allowed = causal.filter((key) => DUO_SINK_POSITIONS.includes(key) || key >= query - DUO_STREAM_RECENT_COUNT + 1);
  return {
    query,
    allowed,
    skipped: causal.filter((key) => !allowed.includes(key)),
    future: DUO_STEP4_POSITIONS.filter((key) => key > query),
  };
});
export const DUO_STEP4_CHUNK_PHASES = [1, 2, 4];
let duoStep4Cache: number[] = [];
export const DUO_STEP4_CHUNKS = Array.from({ length: DUO_STEP4_POSITIONS.length / DUO_STEP4_CHUNK_SIZE }, (_, index) => {
  const queries = DUO_STEP4_POSITIONS.slice(index * DUO_STEP4_CHUNK_SIZE, (index + 1) * DUO_STEP4_CHUNK_SIZE);
  const duringCache = DUO_STEP4_POSITIONS.filter((position) => [...duoStep4Cache, ...queries].includes(position));
  const lastQuery = queries[queries.length - 1];
  const afterCache = DUO_STEP4_POSITIONS.filter((position) => position <= lastQuery && (DUO_SINK_POSITIONS.includes(position) || position > lastQuery - DUO_STREAM_RECENT_COUNT));
  const cells = queries.map((query) => DUO_STEP4_QUERY_CELLS[query]);
  const allowedPairs = cells.reduce((sum, cell) => sum + cell.allowed.length, 0);
  const skippedPairs = cells.reduce((sum, cell) => sum + cell.skipped.length, 0);
  const fullPairs = cells.reduce((sum, cell) => sum + cell.allowed.length + cell.skipped.length, 0);
  const pruned = duringCache.filter((position) => !afterCache.includes(position));
  duoStep4Cache = afterCache;
  return { id: String.fromCharCode(65 + index), queries, duringCache, afterCache, pruned, allowedPairs, skippedPairs, fullPairs };
});
export const DUO_STEP4_FULL_PAIRS = DUO_STEP4_CHUNKS.reduce((sum, chunk) => sum + chunk.fullPairs, 0);
export const DUO_STEP4_ALLOWED_PAIRS = DUO_STEP4_CHUNKS.reduce((sum, chunk) => sum + chunk.allowedPairs, 0);
export const DUO_STEP4_SKIPPED_PAIRS = DUO_STEP4_CHUNKS.reduce((sum, chunk) => sum + chunk.skippedPairs, 0);
export const DUO_STEP4_FUTURE_PAIRS = DUO_STEP4_QUERY_CELLS.reduce((sum, cell) => sum + cell.future.length, 0);
export const DUO_STEP4_FINAL_CACHE = DUO_STEP4_CHUNKS[DUO_STEP4_CHUNKS.length - 1].afterCache;
export const DUO_STEP4_EARLY_ALLOWED_PAIRS = DUO_STEP4_QUERY_CELLS.slice(0, 5).reduce((sum, cell) => sum + cell.allowed.length, 0);
export const DUO_STEP4_LATE_ALLOWED_PAIRS = DUO_STEP4_QUERY_CELLS.slice(5).reduce((sum, cell) => sum + cell.allowed.length, 0);
export const DUO_STEP4_PHONE_SUMMARY = `q0–4:${DUO_STEP4_EARLY_ALLOWED_PAIRS}+q5–8:${DUO_STEP4_LATE_ALLOWED_PAIRS}=${DUO_STEP4_ALLOWED_PAIRS} · ${DUO_STEP4_FULL_PAIRS}−${DUO_STEP4_ALLOWED_PAIRS}=${DUO_STEP4_SKIPPED_PAIRS}`;
if (DUO_STEP4_CHUNKS.map((chunk) => `${chunk.allowedPairs}/${chunk.fullPairs}`).join(',') !== '6/6,14/15,15/24'
  || DUO_STEP4_CHUNKS[0].afterCache.join(',') !== '0,1,2'
  || DUO_STEP4_CHUNKS[1].afterCache.join(',') !== '0,1,3,4,5'
  || DUO_STEP4_CHUNKS[1].pruned.join(',') !== '2'
  || DUO_STEP4_CHUNKS[2].duringCache.join(',') !== '0,1,3,4,5,6,7,8'
  || DUO_STEP4_FINAL_CACHE.join(',') !== '0,1,6,7,8'
  || DUO_STEP4_CHUNKS[2].pruned.join(',') !== '3,4,5'
  || DUO_STEP4_FULL_PAIRS !== 45 || DUO_STEP4_ALLOWED_PAIRS !== 35 || DUO_STEP4_SKIPPED_PAIRS !== 10 || DUO_STEP4_FUTURE_PAIRS !== 36
  || DUO_STEP4_EARLY_ALLOWED_PAIRS !== 15 || DUO_STEP4_LATE_ALLOWED_PAIRS !== 20
  || DUO_STEP4_FULL_PAIRS + DUO_STEP4_FUTURE_PAIRS !== DUO_STEP4_POSITIONS.length ** 2) {
  throw new Error('DuoAttention chunked-prefill arithmetic drifted');
}

// Chapter 35 Step 5: token 9 decode splits head groups, then prunes only the streaming cache.
export const DUO_STEP5_TOKEN = DUO_QUERY_AFTER + 1;
export const DUO_STEP5_POSITIONS = Array.from({ length: DUO_STEP5_TOKEN + 1 }, (_, position) => position);
export const DUO_STEP5_RETRIEVAL_BEFORE = [...DUO_STEP4_POSITIONS];
export const DUO_STEP5_RETRIEVAL_DURING = [...DUO_STEP5_POSITIONS];
export const DUO_STEP5_RETRIEVAL_READ = [...DUO_STEP5_RETRIEVAL_DURING];
export const DUO_STEP5_RETRIEVAL_AFTER = [...DUO_STEP5_RETRIEVAL_DURING];
export const DUO_STEP5_STREAM_BEFORE = [...DUO_STEP4_FINAL_CACHE];
export const DUO_STEP5_STREAM_DURING = DUO_STEP5_POSITIONS.filter((position) => [...DUO_STEP5_STREAM_BEFORE, DUO_STEP5_TOKEN].includes(position));
export const DUO_STEP5_STREAM_READ = DUO_STEP5_POSITIONS.filter((position) => DUO_SINK_POSITIONS.includes(position) || position >= DUO_STEP5_TOKEN - DUO_STREAM_RECENT_COUNT + 1);
export const DUO_STEP5_STREAM_AFTER = [...DUO_STEP5_STREAM_READ];
export const DUO_STEP5_STREAM_PRUNED = DUO_STEP5_STREAM_DURING.filter((position) => !DUO_STEP5_STREAM_AFTER.includes(position));
if (DUO_STEP5_TOKEN !== 9
  || DUO_STEP5_RETRIEVAL_BEFORE.length !== 9
  || DUO_STEP5_RETRIEVAL_AFTER.length !== 10
  || DUO_STEP5_STREAM_BEFORE.join(',') !== '0,1,6,7,8'
  || DUO_STEP5_STREAM_DURING.join(',') !== '0,1,6,7,8,9'
  || DUO_STEP5_STREAM_READ.join(',') !== '0,1,7,8,9'
  || DUO_STEP5_STREAM_AFTER.join(',') !== '0,1,7,8,9'
  || DUO_STEP5_STREAM_PRUNED.join(',') !== '6') {
  throw new Error('DuoAttention decode-cache arithmetic drifted');
}

// Chapter 36: one manager's constructed admission example, pinned to AReaL 62d41759.
export const STALENESS_BATCH_SIZE = 4;
export const STALENESS_MAX_CONCURRENT = 10;
export const STALENESS_MAX_VERSION_LAG = 2;
export const STALENESS_SELECTED_PERMUTATION = [2, 0, 3, 1] as const;
export const STALENESS_AREAL_COMMIT = '62d41759cb6ec1b7fff425f94c1bf6eb917fd49b';
export const STALENESS_HANDOFF_TASK_ID = 't9';
export const STALENESS_HANDOFF_TOKEN_ID = 'x';
export const STALENESS_VERSION_TRACE = [
  { ids: 't1–t4', generated: 0, rollout: 0, pending: false },
  { ids: 't5–t8', generated: 0, rollout: 1, pending: false },
  { ids: STALENESS_HANDOFF_TASK_ID, generated: 0, rollout: 2, pending: true },
] as const;
if (STALENESS_VERSION_TRACE.map((row) => row.rollout - row.generated).join(',') !== '0,1,2') {
  throw new Error('Staleness version-trace arithmetic drifted');
}

export interface StalenessState {
  accepted: number;
  running: number;
  rejected: number;
  enqueued: number;
  version: number;
}

export function stalenessTerms(state: StalenessState) {
  const concurrency = Math.max(1, STALENESS_MAX_CONCURRENT) - state.running;
  const staleness = (STALENESS_MAX_VERSION_LAG + state.version + 1) * Math.max(1, STALENESS_BATCH_SIZE) - (state.accepted + state.running);
  return { concurrency, staleness, capacity: Math.min(concurrency, staleness) };
}

const stalenessCheckpoint = (accepted: number, running: number, version: number) => stalenessTerms({ accepted, running, rejected: 0, enqueued: 0, version }).capacity;
if (stalenessCheckpoint(0, 0, 0) !== 10 || stalenessCheckpoint(5, 3, 0) !== 4 || stalenessCheckpoint(5, 7, 0) !== 0) {
  throw new Error('Staleness admission arithmetic drifted');
}
if (stalenessCheckpoint(5, 6, 0) !== 1 || stalenessCheckpoint(12, 0, 0) !== 0 || stalenessCheckpoint(12, 0, 1) !== 4 || stalenessCheckpoint(16, 0, 2) !== 4) {
  throw new Error('Staleness rejection or version arithmetic drifted');
}

// Chapter 37: constructed decoupled-PPO examples, pinned to the same AReaL revision.
export const OFF_POLICY_EPS_CLIP = 0.2;
export const OFF_POLICY_BEHAVIOR_CAP = 1.5;
export const OFF_POLICY_DEFAULT_IMPORTANCE_LEVEL = 'token';
export const OFF_POLICY_DEFAULT_PROX_METHOD = 'recompute';
export const OFF_POLICY_DEFAULT_BEHAVIOR_CAP: number | null = null;

function makeOffPolicyToken(behaviorProb: number, proximalProb: number, currentProb: number, advantage: number) {
  const ratio = currentProb / proximalProb;
  const clippedRatio = Math.min(Math.max(ratio, 1 - OFF_POLICY_EPS_CLIP), 1 + OFF_POLICY_EPS_CLIP);
  const unclippedLoss = -advantage * ratio;
  const clippedLoss = -advantage * clippedRatio;
  return {
    behaviorProb, proximalProb, currentProb, advantage, ratio, clippedRatio,
    unclippedLoss, clippedLoss,
    policyLoss: Math.max(unclippedLoss, clippedLoss),
    behaviorWeight: proximalProb / behaviorProb,
  };
}

export const OFF_POLICY_FIRST = makeOffPolicyToken(0.25, 0.50, 0.75, 2);
export const OFF_POLICY_SECOND = makeOffPolicyToken(0.40, 0.40, 0.40, 1);
export const OFF_POLICY_NEGATIVE = makeOffPolicyToken(0.25, 0.50, 0.75, -2);
export const OFF_POLICY_COMBINED_RATIO = OFF_POLICY_FIRST.currentProb / OFF_POLICY_FIRST.behaviorProb;
export const OFF_POLICY_FIRST_WEIGHTED_LOSS = OFF_POLICY_FIRST.policyLoss * OFF_POLICY_FIRST.behaviorWeight;

// Two constructed answers to x's prompt motivate the advantage sign before the ±2 hand example.
export const OFF_POLICY_REWARDS = [1, 0];
export const OFF_POLICY_REWARD_EXPECTATION = OFF_POLICY_REWARDS.reduce((sum, reward) => sum + reward, 0) / OFF_POLICY_REWARDS.length;
export const OFF_POLICY_ADVANTAGES = OFF_POLICY_REWARDS.map((reward) => reward - OFF_POLICY_REWARD_EXPECTATION);

export function offPolicyLossMean(rows: { policyLoss: number; behaviorWeight: number; valid: boolean }[], behaviorCap: number | null = OFF_POLICY_DEFAULT_BEHAVIOR_CAP) {
  const denominator = rows.filter((row) => row.valid).length || 1;
  const total = rows.reduce((sum, row) => {
    if (!row.valid) return sum;
    const keep = behaviorCap === null || row.behaviorWeight <= behaviorCap;
    return sum + row.policyLoss * (keep ? row.behaviorWeight : 0);
  }, 0);
  return total / denominator;
}

const offPolicyPair = [OFF_POLICY_FIRST, OFF_POLICY_SECOND].map((row) => ({ ...row, valid: true }));
export const OFF_POLICY_DEFAULT_MEAN = offPolicyLossMean(offPolicyPair);
export const OFF_POLICY_CAPPED_MEAN = offPolicyLossMean(offPolicyPair, OFF_POLICY_BEHAVIOR_CAP);
// Counterfactual only: renormalizing over capped survivors is not the pinned implementation.
const offPolicyValidCount = offPolicyPair.filter((row) => row.valid).length;
const offPolicyCappedSurvivorCount = offPolicyPair.filter((row) => row.valid && row.behaviorWeight <= OFF_POLICY_BEHAVIOR_CAP).length;
export const OFF_POLICY_RENORMALIZED_CAP_MEAN = OFF_POLICY_CAPPED_MEAN * offPolicyValidCount / offPolicyCappedSurvivorCount;

// A separate pair isolates token-level versus sequence-level ratios; behavior weights are one.
export const OFF_POLICY_SEQUENCE_RATIOS = [1.5, 1];
export const OFF_POLICY_SEQUENCE_ADVANTAGES = [2, 1];
export const OFF_POLICY_SEQUENCE_RATIO = Math.exp(OFF_POLICY_SEQUENCE_RATIOS.reduce((sum, ratio) => sum + Math.log(ratio), 0) / OFF_POLICY_SEQUENCE_RATIOS.length);
export const OFF_POLICY_SEQUENCE_ADVANTAGE = OFF_POLICY_SEQUENCE_ADVANTAGES.reduce((sum, advantage) => sum + advantage, 0) / OFF_POLICY_SEQUENCE_ADVANTAGES.length;
export const OFF_POLICY_SEQUENCE_CLIPPED_RATIO = Math.min(Math.max(OFF_POLICY_SEQUENCE_RATIO, 1 - OFF_POLICY_EPS_CLIP), 1 + OFF_POLICY_EPS_CLIP);
export const OFF_POLICY_SEQUENCE_TOKEN_LOSS = -OFF_POLICY_SEQUENCE_ADVANTAGE * OFF_POLICY_SEQUENCE_CLIPPED_RATIO;
export const OFF_POLICY_TOKEN_LOSSES = OFF_POLICY_SEQUENCE_RATIOS.map((ratio, index) => {
  const advantage = OFF_POLICY_SEQUENCE_ADVANTAGES[index];
  const clippedRatio = Math.min(Math.max(ratio, 1 - OFF_POLICY_EPS_CLIP), 1 + OFF_POLICY_EPS_CLIP);
  return Math.max(-advantage * ratio, -advantage * clippedRatio);
});
export const OFF_POLICY_TOKEN_MEAN = OFF_POLICY_TOKEN_LOSSES.reduce((sum, loss) => sum + loss, 0) / OFF_POLICY_TOKEN_LOSSES.length;
export const OFF_POLICY_SEQUENCE_MEAN = OFF_POLICY_SEQUENCE_RATIOS.reduce((sum) => sum + OFF_POLICY_SEQUENCE_TOKEN_LOSS, 0) / OFF_POLICY_SEQUENCE_RATIOS.length;

// The same constructed token x now pays a nonzero approximation cost.
export const OFF_POLICY_LOG_BEHAVIOR = Math.log(OFF_POLICY_FIRST.behaviorProb);
export const OFF_POLICY_LOG_CURRENT = Math.log(OFF_POLICY_FIRST.currentProb);
export const OFF_POLICY_LOG_GROUND_TRUTH = Math.log(OFF_POLICY_FIRST.proximalProb);
export const OFF_POLICY_BEHAVIOR_VERSION = 0;
export const OFF_POLICY_CURRENT_VERSION = 2;
export const OFF_POLICY_PROXIMAL_VERSION = OFF_POLICY_CURRENT_VERSION - 1;
const offPolicyRawLogAlpha = (OFF_POLICY_PROXIMAL_VERSION - OFF_POLICY_BEHAVIOR_VERSION) / (OFF_POLICY_CURRENT_VERSION - OFF_POLICY_BEHAVIOR_VERSION);
export const OFF_POLICY_LOG_ALPHA = Math.min(Math.max(offPolicyRawLogAlpha, 0), 1);
export const OFF_POLICY_LOG_APPROX = OFF_POLICY_LOG_BEHAVIOR + OFF_POLICY_LOG_ALPHA * (OFF_POLICY_LOG_CURRENT - OFF_POLICY_LOG_BEHAVIOR);
export const OFF_POLICY_LOG_APPROX_PROB = Math.exp(OFF_POLICY_LOG_APPROX);
export const OFF_POLICY_LOG_APPROX_RATIO = Math.exp(OFF_POLICY_LOG_CURRENT - OFF_POLICY_LOG_APPROX);
export const OFF_POLICY_LOG_APPROX_BEHAVIOR_WEIGHT = Math.exp(OFF_POLICY_LOG_APPROX - OFF_POLICY_LOG_BEHAVIOR);
export const OFF_POLICY_LOG_APPROX_CLIPPED_RATIO = Math.min(Math.max(OFF_POLICY_LOG_APPROX_RATIO, 1 - OFF_POLICY_EPS_CLIP), 1 + OFF_POLICY_EPS_CLIP);
export const OFF_POLICY_LOG_APPROX_POLICY_LOSS = Math.max(-OFF_POLICY_FIRST.advantage * OFF_POLICY_LOG_APPROX_RATIO, -OFF_POLICY_FIRST.advantage * OFF_POLICY_LOG_APPROX_CLIPPED_RATIO);
export const OFF_POLICY_LOG_APPROX_WEIGHTED_LOSS = OFF_POLICY_LOG_APPROX_BEHAVIOR_WEIGHT * OFF_POLICY_LOG_APPROX_POLICY_LOSS;
export const OFF_POLICY_LOG_LOSS_ERROR = OFF_POLICY_LOG_APPROX_WEIGHTED_LOSS - OFF_POLICY_FIRST_WEIGHTED_LOSS;

if (OFF_POLICY_FIRST.ratio !== 1.5 || OFF_POLICY_FIRST.behaviorWeight !== 2 || OFF_POLICY_FIRST.policyLoss !== -2.4 || OFF_POLICY_NEGATIVE.policyLoss !== 3) {
  throw new Error('Off-policy ratio or signed clipping arithmetic drifted');
}
const offPolicyIdentity = makeOffPolicyToken(0.5, 0.5, 0.5, 2);
if (offPolicyIdentity.ratio !== 1 || offPolicyIdentity.policyLoss !== -2 || OFF_POLICY_DEFAULT_MEAN !== -2.9 || OFF_POLICY_CAPPED_MEAN !== -0.5 || OFF_POLICY_RENORMALIZED_CAP_MEAN !== -1) {
  throw new Error('Off-policy identity or behavior-cap arithmetic drifted');
}
if (offPolicyLossMean([]) !== 0 || offPolicyLossMean([{ ...OFF_POLICY_FIRST, valid: false }]) !== 0) {
  throw new Error('Off-policy empty-mask arithmetic drifted');
}
if (Math.abs(OFF_POLICY_SEQUENCE_RATIO * OFF_POLICY_SEQUENCE_RATIO - 1.5) > 1e-9 || Math.abs(OFF_POLICY_SEQUENCE_TOKEN_LOSS + 1.8) > 1e-9) {
  throw new Error('Off-policy sequence arithmetic drifted');
}
if (Math.abs(OFF_POLICY_LOG_GROUND_TRUTH + 0.6931471806) > 1e-9 || Math.abs(OFF_POLICY_LOG_APPROX + 0.8369882168) > 1e-9 || Math.abs(OFF_POLICY_LOG_APPROX_PROB - 0.4330127019) > 1e-9) {
  throw new Error('Off-policy log-linear inputs drifted');
}
if (Math.abs(OFF_POLICY_LOG_APPROX_RATIO - Math.sqrt(3)) > 1e-9 || Math.abs(OFF_POLICY_LOG_APPROX_BEHAVIOR_WEIGHT - Math.sqrt(3)) > 1e-9 || Math.abs(OFF_POLICY_LOG_APPROX_WEIGHTED_LOSS + 4.1569219382) > 1e-9 || Math.abs(OFF_POLICY_LOG_LOSS_ERROR - 0.6430780618) > 1e-9) {
  throw new Error('Off-policy approximation loss arithmetic drifted');
}
if (OFF_POLICY_TOKEN_LOSSES[0] !== -2.4 || OFF_POLICY_TOKEN_LOSSES[1] !== -1 || Math.abs(OFF_POLICY_TOKEN_MEAN + 1.7) > 1e-9 || Math.abs(OFF_POLICY_SEQUENCE_MEAN + 1.8) > 1e-9) {
  throw new Error('Off-policy token or sequence mean arithmetic drifted');
}
if (OFF_POLICY_REWARD_EXPECTATION !== 0.5 || OFF_POLICY_ADVANTAGES[0] !== 0.5 || OFF_POLICY_ADVANTAGES[1] !== -0.5) {
  throw new Error('Off-policy reward-to-advantage arithmetic drifted');
}
if (OFF_POLICY_COMBINED_RATIO !== 3 || OFF_POLICY_FIRST_WEIGHTED_LOSS !== -4.8) {
  throw new Error('Off-policy combined-ratio or weighted-loss arithmetic drifted');
}

// Chapter 38: constructed clients around fixed per-request durations, not a server benchmark.
export const BENCH_SGLANG_COMMIT = '09cd93015a328781e52fe993bc7e0c67fe59f445';
export const BENCH_REQUEST_IDS = ['A', 'B', 'C', 'D'] as const;
export const BENCH_BASE_SERVICE_MS = 300;
export const BENCH_SERVICE_MS = [300, 600, 300, 300] as const;
export const BENCH_CLOSED_CAP = 2;
export const BENCH_CLOSED_START_MS = [0, 0, 300, 600];
export const BENCH_CLOSED_END_MS = BENCH_CLOSED_START_MS.map((start, i) => start + BENCH_SERVICE_MS[i]);
export const BENCH_CLOSED_DURATION_MS = Math.max(...BENCH_CLOSED_END_MS);
export const BENCH_TRACE_PLANNED_MS = [0, 500, 1000, 1500];
export const BENCH_TRACE_RATE = 1000 / (BENCH_TRACE_PLANNED_MS[1] - BENCH_TRACE_PLANNED_MS[0]);
export const BENCH_TRACE_ON_TIME_END_MS = BENCH_TRACE_PLANNED_MS.map((start, i) => start + BENCH_SERVICE_MS[i]);
export const BENCH_TRACE_ACTUAL_MS = [20, 500, 1060, 1500];
export const BENCH_DISPATCH_LATENESS_MS = BENCH_TRACE_ACTUAL_MS.map((actual, i) => actual - BENCH_TRACE_PLANNED_MS[i]);
export const BENCH_TRACE_END_MS = BENCH_TRACE_ACTUAL_MS.map((start, i) => start + BENCH_SERVICE_MS[i]);
export const BENCH_TRACE_SUCCESS = [true, false, true, true];
export const BENCH_TRACE_SUCCESS_COUNT = BENCH_TRACE_SUCCESS.filter(Boolean).length;
export const BENCH_TRACE_TOTAL_COUNT = BENCH_TRACE_SUCCESS.length;
export const BENCH_TRACE_FAILURE_COUNT = BENCH_TRACE_TOTAL_COUNT - BENCH_TRACE_SUCCESS_COUNT;
export const BENCH_TRACE_E2E_MS = BENCH_TRACE_END_MS.map((end, i) => end - BENCH_TRACE_ACTUAL_MS[i]);
export const BENCH_TRACE_LATENCY_SAMPLES = BENCH_TRACE_E2E_MS.filter((_, i) => BENCH_TRACE_SUCCESS[i]);
export const BENCH_TRACE_DURATION_MS = Math.max(...BENCH_TRACE_END_MS);
export const BENCH_TRACE_MEDIAN_MS = [...BENCH_TRACE_LATENCY_SAMPLES].sort((a, b) => a - b)[Math.floor(BENCH_TRACE_SUCCESS_COUNT / 2)];
export const BENCH_TRACE_THROUGHPUT = BENCH_TRACE_SUCCESS_COUNT / (BENCH_TRACE_DURATION_MS / 1000);
export const BENCH_SHARED_TIME_AXIS_MS = 2000;

if (BENCH_CLOSED_END_MS.join(',') !== '300,600,600,900' || BENCH_CLOSED_DURATION_MS !== 900) {
  throw new Error('Closed-loop slot arithmetic drifted');
}
if (BENCH_TRACE_ON_TIME_END_MS.join(',') !== '300,1100,1300,1800' || BENCH_DISPATCH_LATENESS_MS.join(',') !== '20,0,60,0') {
  throw new Error('Trace schedule or dispatch-lateness arithmetic drifted');
}
if (BENCH_TRACE_E2E_MS.join(',') !== '300,600,300,300' || BENCH_TRACE_LATENCY_SAMPLES.join(',') !== '300,300,300' || BENCH_TRACE_MEDIAN_MS !== 300 || BENCH_TRACE_DURATION_MS !== 1800 || BENCH_TRACE_SUCCESS_COUNT !== 3 || BENCH_TRACE_FAILURE_COUNT !== 1 || Math.abs(BENCH_TRACE_THROUGHPUT - 3 / 1.8) > 1e-9) {
  throw new Error('Benchmark failure accounting drifted');
}

// Chapter 39: one public raw row, then constructed requests and reports. No tokenizer or server runs.
export const BENCH_SHAREGPT_RAW = {
  id: 'QWJhYvA_0',
  entryCount: 12,
  keptEntryCount: 2,
  promptExcerpt: 'Summarize…',
  outputExcerpt: 'Here are…',
  datasetLanguage: 'en',
  revision: '192ab2185289094fc556ec8ce5ce1e8e587154ca',
};
export const BENCH_SHAREGPT_RAW_EXCHANGES = BENCH_SHAREGPT_RAW.entryCount / 2;
export const BENCH_SHAREGPT_DROPPED_ENTRIES = BENCH_SHAREGPT_RAW.entryCount - BENCH_SHAREGPT_RAW.keptEntryCount;
export const BENCH_INPUT_PLAN_MS = BENCH_TRACE_PLANNED_MS;
export const BENCH_RANDOM_INPUT_LEN = 16;
export const BENCH_RANDOM_OUTPUT_LEN = 8;
export const BENCH_RANDOM_RANGE_RATIO = 0.5;
export const BENCH_RANDOM_INPUT_LOW = Math.max(Math.trunc(BENCH_RANDOM_INPUT_LEN * BENCH_RANDOM_RANGE_RATIO), 1);
export const BENCH_RANDOM_OUTPUT_LOW = Math.max(Math.trunc(BENCH_RANDOM_OUTPUT_LEN * BENCH_RANDOM_RANGE_RATIO), 1);
export const BENCH_X_INPUT_LENS = [8, 11, 14, 16];
export const BENCH_X_OUTPUT_LENS = [4, 6, 7, 8];
export const BENCH_Y_INPUT_LENS = BENCH_X_INPUT_LENS.map(() => BENCH_RANDOM_INPUT_LEN);
export const BENCH_Y_OUTPUT_LENS = BENCH_X_OUTPUT_LENS.map(() => BENCH_RANDOM_OUTPUT_LEN);
const sumBenchTokens = (values: readonly number[]) => values.reduce((sum, value) => sum + value, 0);
export const BENCH_X_INPUT_TOTAL = sumBenchTokens(BENCH_X_INPUT_LENS);
export const BENCH_X_OUTPUT_TOTAL = sumBenchTokens(BENCH_X_OUTPUT_LENS);
export const BENCH_Y_INPUT_TOTAL = sumBenchTokens(BENCH_Y_INPUT_LENS);
export const BENCH_Y_OUTPUT_TOTAL = sumBenchTokens(BENCH_Y_OUTPUT_LENS);
export const BENCH_X_PRE_SEND_TOTAL = BENCH_X_INPUT_TOTAL + BENCH_X_OUTPUT_TOTAL;
export const BENCH_Y_PRE_SEND_TOTAL = BENCH_Y_INPUT_TOTAL + BENCH_Y_OUTPUT_TOTAL;

export const BENCH_USER_TOKEN_IDS = [10, 20, 30];
export const BENCH_PROMPT_TARGET_LEN = BENCH_X_INPUT_LENS[0];
export const BENCH_PROMPT_REPEAT_COUNT = Math.ceil(BENCH_PROMPT_TARGET_LEN / BENCH_USER_TOKEN_IDS.length);
export const BENCH_REPEATED_TOKEN_IDS = Array.from({ length: BENCH_PROMPT_REPEAT_COUNT }, () => BENCH_USER_TOKEN_IDS).flat();
export const BENCH_TRUNCATED_TOKEN_IDS = BENCH_REPEATED_TOKEN_IDS.slice(0, BENCH_PROMPT_TARGET_LEN);
export const BENCH_ORIGINAL_ASSISTANT_LEN = 50;

export const BENCH_CONTEXT_LEN = 10;
export const BENCH_NUM_PROMPTS = 2;
export const BENCH_OVERRIDE_OUTPUT_LEN = 4;
export const BENCH_SAMPLE_CANDIDATES = [
  { rawId: 'raw-A', id: 'A', promptLen: 1, outputLen: 5 },
  { rawId: 'raw-B', id: 'B', promptLen: 6, outputLen: 4 },
  { rawId: 'raw-C', id: 'C', promptLen: 7, outputLen: 4 },
  { rawId: 'raw-D', id: 'D', promptLen: 4, outputLen: 1 },
  { rawId: 'raw-E', id: 'E', promptLen: 3, outputLen: 2 },
  { rawId: 'raw-F', id: 'F', promptLen: 8, outputLen: 2 },
];
const selectBenchSamples = (outputOverride?: number) => {
  const selected: { id: string; promptLen: number; outputLen: number }[] = [];
  const examined: { id: string; promptLen: number; outputLen: number; result: string }[] = [];
  for (const candidate of BENCH_SAMPLE_CANDIDATES) {
    const outputLen = outputOverride ?? candidate.outputLen;
    const result = candidate.promptLen < 2 || outputLen < 2 ? 'short' : candidate.promptLen + outputLen > BENCH_CONTEXT_LEN ? 'over' : 'keep';
    examined.push({ ...candidate, outputLen, result });
    if (result === 'keep') selected.push({ ...candidate, outputLen });
    if (selected.length === BENCH_NUM_PROMPTS) break;
  }
  return { selected, examined };
};
export const BENCH_NATURAL_SAMPLES = selectBenchSamples();
export const BENCH_OVERRIDE_SAMPLES = selectBenchSamples(BENCH_OVERRIDE_OUTPUT_LEN);
const benchSampleTokens = (samples: typeof BENCH_NATURAL_SAMPLES) => ({
  input: sumBenchTokens(samples.selected.map((sample) => sample.promptLen)),
  output: sumBenchTokens(samples.selected.map((sample) => sample.outputLen)),
});
export const BENCH_NATURAL_TOKEN_TOTALS = benchSampleTokens(BENCH_NATURAL_SAMPLES);
export const BENCH_OVERRIDE_TOKEN_TOTALS = benchSampleTokens(BENCH_OVERRIDE_SAMPLES);

if (BENCH_SHAREGPT_RAW_EXCHANGES !== 6 || BENCH_SHAREGPT_DROPPED_ENTRIES !== 10 || new Set(BENCH_SAMPLE_CANDIDATES.map((row) => row.rawId)).size !== BENCH_SAMPLE_CANDIDATES.length) {
  throw new Error('Benchmark raw-record mapping drifted');
}

// Chapter 39 Step 6: a separate generated-shared-prefix cache example. No cache runs.
export const BENCH_GSP_SEED = 7;
export const BENCH_GSP_NUM_GROUPS = 2;
export const BENCH_GSP_PROMPTS_PER_GROUP = 2;
export const BENCH_GSP_SYSTEM_PROMPT_LEN = 4;
export const BENCH_GSP_QUESTION_LEN = 3;
export const BENCH_GSP_OUTPUT_LEN = 5;
export const BENCH_GSP_CHANGED_OUTPUT_LEN = 6;
export const BENCH_GSP_TOKENIZER_CLASS = 'PreTrainedTokenizerFast';
export const BENCH_GSP_MODEL_ID = 'model-A';
export const BENCH_GSP_OTHER_MODEL_ID = 'model-B';
export const BENCH_GSP_RANGE_RATIO = 1;
export const BENCH_GSP_BYPASS_RANGE_RATIO = 0.5;
export const BENCH_GSP_NUM_TURNS = 1;
export const BENCH_GSP_SEND_ROUTING_KEY = false;
export const BENCH_GSP_ROW_COUNT = BENCH_GSP_NUM_GROUPS * BENCH_GSP_PROMPTS_PER_GROUP;
export const BENCH_GSP_VOCABULARY = [1, 2, 3];
const benchGspCacheKey = (outputLen: number) => `gen_shared_prefix_v2_${BENCH_GSP_SEED}_${BENCH_GSP_NUM_GROUPS}_${BENCH_GSP_PROMPTS_PER_GROUP}_${BENCH_GSP_SYSTEM_PROMPT_LEN}_${BENCH_GSP_QUESTION_LEN}_${outputLen}_${BENCH_GSP_TOKENIZER_CLASS}.pkl`;
export const BENCH_GSP_CACHE_KEY = benchGspCacheKey(BENCH_GSP_OUTPUT_LEN);
export const BENCH_GSP_CHANGED_CACHE_KEY = benchGspCacheKey(BENCH_GSP_CHANGED_OUTPUT_LEN);
export const BENCH_GSP_CACHEABLE = BENCH_GSP_RANGE_RATIO === 1 && !BENCH_GSP_SEND_ROUTING_KEY && BENCH_GSP_NUM_TURNS === 1;

if (!BENCH_GSP_CACHEABLE || BENCH_GSP_ROW_COUNT !== 4 || BENCH_GSP_CACHE_KEY !== 'gen_shared_prefix_v2_7_2_2_4_3_5_PreTrainedTokenizerFast.pkl' || BENCH_GSP_CHANGED_CACHE_KEY !== 'gen_shared_prefix_v2_7_2_2_4_3_6_PreTrainedTokenizerFast.pkl') {
  throw new Error('Benchmark generated-shared-prefix cache example drifted');
}

// Chapter 40: constructed native SSE fixtures. No server or tokenizer runs.
type BenchNativeEvent = {
  atMs: number;
  text?: string;
  completionTokens?: number;
  done?: boolean;
};
type BenchNativeFixture = {
  id: typeof BENCH_REQUEST_IDS[number];
  startMs: number;
  events: readonly BenchNativeEvent[];
};

const BENCH_NATIVE_FIXTURES: readonly BenchNativeFixture[] = [{
  id: 'A',
  startMs: BENCH_TRACE_ACTUAL_MS[0],
  events: [
    { atMs: 80, text: '', completionTokens: 0 },
    { atMs: 120, text: 'a1', completionTokens: 1 },
    { atMs: 180, text: 'a1…a4', completionTokens: 4 },
    { atMs: 260, text: 'a1…a6', completionTokens: 6 },
    { atMs: 320, text: 'a1…a8', completionTokens: 8 },
    { atMs: 340, done: true },
  ],
}, {
  id: 'B',
  startMs: BENCH_TRACE_ACTUAL_MS[1],
  events: [
    { atMs: 700, text: 'b1', completionTokens: 1 },
    { atMs: 1000, text: 'b1…b3', completionTokens: 3 },
    { atMs: 1120, done: true },
  ],
}, {
  id: 'C',
  startMs: BENCH_TRACE_ACTUAL_MS[2],
  events: [
    { atMs: 1180, text: 'c1', completionTokens: 1 },
    { atMs: 1260, text: 'c1…c3', completionTokens: 3 },
    { atMs: 1380, text: 'c1…c8', completionTokens: 8 },
    { atMs: 1420, done: true },
  ],
}, {
  id: 'D',
  startMs: BENCH_TRACE_ACTUAL_MS[3],
  events: [
    { atMs: 1580, text: 'd1', completionTokens: 1 },
    { atMs: 1660, text: 'd1…d2', completionTokens: 2 },
    { atMs: 1780, text: 'd1…d5', completionTokens: 5 },
    { atMs: 1840, done: true },
  ],
}];

const reduceBenchNativeFixture = (fixture: BenchNativeFixture, inputLen: number) => {
  let outputLen = 0;
  let ttftMs: number | null = null;
  let lastTextMs: number | null = null;
  let doneMs: number | null = null;
  let generatedText = '';
  const itlMs: number[] = [];
  const itlGroups: { atMs: number; previousTextMs: number; text: string; completionTokens: number; newTokens: number; gapMs: number; samples: number[] }[] = [];
  for (const event of fixture.events) {
    if (event.done) {
      doneMs = event.atMs;
      continue;
    }
    if (event.text === undefined) continue;
    generatedText = event.text;
    if (!event.text) continue;
    const completionTokens = event.completionTokens ?? outputLen;
    if (ttftMs === null) {
      ttftMs = event.atMs - fixture.startMs;
    } else {
      const newTokens = completionTokens - outputLen;
      if (newTokens > 0 && lastTextMs !== null) {
        const gapMs = event.atMs - lastTextMs;
        const adjustedGap = gapMs / newTokens;
        const samples = Array(newTokens).fill(adjustedGap);
        itlMs.push(...samples);
        itlGroups.push({ atMs: event.atMs, previousTextMs: lastTextMs, text: event.text, completionTokens, newTokens, gapMs, samples });
      }
    }
    outputLen = completionTokens;
    lastTextMs = event.atMs;
  }
  if (ttftMs === null || lastTextMs === null || doneMs === null) throw new Error(`Incomplete native fixture ${fixture.id}`);
  const latencyMs = doneMs - fixture.startMs;
  return {
    id: fixture.id,
    createdMs: fixture.startMs - 10,
    startMs: fixture.startMs,
    firstTextMs: fixture.startMs + ttftMs,
    lastTextMs,
    doneMs,
    inputLen,
    outputLen,
    ttftMs,
    latencyMs,
    itlMs,
    itlGroups,
    tpotMs: outputLen > 1 ? (latencyMs - ttftMs) / (outputLen - 1) : null,
    generatedText,
    events: fixture.events,
  };
};

export const BENCH_RESPONSE_RECORDS = BENCH_NATIVE_FIXTURES.map((fixture, i) => reduceBenchNativeFixture(fixture, BENCH_Y_INPUT_LENS[i]));
export const BENCH_REPORTED_OUTPUT_LENS = BENCH_RESPONSE_RECORDS.map((record) => record.outputLen);
export const BENCH_REPORTED_OUTPUT_TOTAL = sumBenchTokens(BENCH_REPORTED_OUTPUT_LENS);
export const BENCH_RETURNED_TOKEN_TOTAL = BENCH_Y_INPUT_TOTAL + BENCH_REPORTED_OUTPUT_TOTAL;
export const BENCH_RESPONSE_TOKEN_TOTALS = BENCH_RESPONSE_RECORDS.map((record, i) => BENCH_Y_INPUT_LENS[i] + record.outputLen);
export const BENCH_E2E_LATENCIES_MS = BENCH_RESPONSE_RECORDS.map((record) => record.latencyMs);
export const BENCH_E2E_TOTAL_MS = sumBenchTokens(BENCH_E2E_LATENCIES_MS);
export const BENCH_MEAN_E2E_MS = BENCH_E2E_TOTAL_MS / BENCH_RESPONSE_RECORDS.length;

export const BENCH_WARMUP_REQUEST_COUNT = 1;
export const BENCH_WARMUP_OUTPUT_CAP = 32;
export const BENCH_WARMUP_OUTPUT_LEN = Math.min(BENCH_Y_OUTPUT_LENS[0], BENCH_WARMUP_OUTPUT_CAP);
export const BENCH_WARMUP_INPUT_LEN = BENCH_Y_INPUT_LENS[0];
export const BENCH_WARMUP_TOTAL_TOKENS = BENCH_WARMUP_INPUT_LEN + BENCH_WARMUP_OUTPUT_LEN;
export const BENCH_WARMUP_INCLUDED_REQUESTS = BENCH_REQUEST_IDS.length + BENCH_WARMUP_REQUEST_COUNT;
export const BENCH_WARMUP_INCLUDED_INPUT = BENCH_Y_INPUT_TOTAL + BENCH_WARMUP_INPUT_LEN;
export const BENCH_WARMUP_INCLUDED_OUTPUT = BENCH_REPORTED_OUTPUT_TOTAL + BENCH_WARMUP_OUTPUT_LEN;
export const BENCH_WARMUP_INCLUDED_TOTAL = BENCH_WARMUP_INCLUDED_INPUT + BENCH_WARMUP_INCLUDED_OUTPUT;

export const BENCH_ITL_SAMPLES = BENCH_RESPONSE_RECORDS.flatMap((record) => record.itlMs);
export const BENCH_ITL_TOTAL_MS = sumBenchTokens(BENCH_ITL_SAMPLES);
export const BENCH_MEAN_ITL_MS = BENCH_ITL_TOTAL_MS / BENCH_ITL_SAMPLES.length;
const benchTpotSamples = (records: readonly { tpotMs: number | null }[]) => records.flatMap((record) => record.tpotMs === null ? [] : [record.tpotMs]);
export const BENCH_TPOT_SAMPLES = benchTpotSamples(BENCH_RESPONSE_RECORDS);
const meanBenchTpot = (values: readonly number[]) => values.length ? sumBenchTokens(values) / values.length : 0;
export const BENCH_MEAN_TPOT_MS = meanBenchTpot(BENCH_TPOT_SAMPLES);
export const BENCH_POST_FIRST_MS = BENCH_RESPONSE_RECORDS.map((record) => record.latencyMs - record.ttftMs);
export const BENCH_POST_FIRST_TOTAL_MS = sumBenchTokens(BENCH_POST_FIRST_MS);
export const BENCH_POOLED_GAP_TPOT_MS = BENCH_POST_FIRST_TOTAL_MS / BENCH_ITL_SAMPLES.length;
export const BENCH_LAST_TEXT_POST_FIRST_MS = BENCH_RESPONSE_RECORDS.map((record) => record.lastTextMs - record.firstTextMs);
export const BENCH_NO_DONE_TPOT_SAMPLES = BENCH_RESPONSE_RECORDS.map((record, i) => BENCH_LAST_TEXT_POST_FIRST_MS[i] / (record.outputLen - 1));
export const BENCH_MEAN_NO_DONE_TPOT_MS = meanBenchTpot(BENCH_NO_DONE_TPOT_SAMPLES);
export const BENCH_DONE_TAILS_MS = BENCH_POST_FIRST_MS.map((value, i) => value - BENCH_LAST_TEXT_POST_FIRST_MS[i]);
export const BENCH_GATHER_MS = Math.max(...BENCH_RESPONSE_RECORDS.map((record) => record.doneMs));
export const BENCH_PROGRESS_CLOSE_MS = 1900;
export const BENCH_SERVER_INFO_MS = 2000;
export const BENCH_REPORT_DURATION_MS = BENCH_SERVER_INFO_MS;
export const BENCH_REPORT_DURATION_S = BENCH_REPORT_DURATION_MS / 1000;
export const BENCH_POST_GATHER_MS = BENCH_REPORT_DURATION_MS - BENCH_GATHER_MS;
export const BENCH_GATHER_ONLY_DURATION_S = BENCH_GATHER_MS / 1000;
export const BENCH_REQUEST_THROUGHPUT = BENCH_RESPONSE_RECORDS.length / BENCH_REPORT_DURATION_S;
export const BENCH_INPUT_THROUGHPUT = BENCH_Y_INPUT_TOTAL / BENCH_REPORT_DURATION_S;
export const BENCH_OUTPUT_THROUGHPUT = BENCH_REPORTED_OUTPUT_TOTAL / BENCH_REPORT_DURATION_S;
export const BENCH_TOTAL_THROUGHPUT = BENCH_RETURNED_TOKEN_TOTAL / BENCH_REPORT_DURATION_S;
export const BENCH_GATHER_ONLY_REQUEST_THROUGHPUT = BENCH_RESPONSE_RECORDS.length / BENCH_GATHER_ONLY_DURATION_S;
export const BENCH_GATHER_ONLY_INPUT_THROUGHPUT = BENCH_Y_INPUT_TOTAL / BENCH_GATHER_ONLY_DURATION_S;
export const BENCH_GATHER_ONLY_OUTPUT_THROUGHPUT = BENCH_REPORTED_OUTPUT_TOTAL / BENCH_GATHER_ONLY_DURATION_S;
export const BENCH_GATHER_ONLY_TOTAL_THROUGHPUT = BENCH_RETURNED_TOKEN_TOTAL / BENCH_GATHER_ONLY_DURATION_S;

const benchClose = (actual: number, expected: number) => Math.abs(actual - expected) < 1e-9;
if (BENCH_RESPONSE_RECORDS.map((record) => record.ttftMs).join(',') !== '100,200,120,80' || BENCH_RESPONSE_RECORDS.map((record) => record.latencyMs).join(',') !== '320,620,360,340') {
  throw new Error('Benchmark native TTFT or E2E arithmetic drifted');
}
if (BENCH_RESPONSE_RECORDS.map((record) => record.itlMs.length).join(',') !== '7,2,7,4' || BENCH_ITL_SAMPLES.length !== 20 || BENCH_ITL_TOTAL_MS !== 900 || BENCH_MEAN_ITL_MS !== 45) {
  throw new Error('Benchmark native ITL arithmetic drifted');
}
if (!benchClose(BENCH_MEAN_TPOT_MS, 85.17857142857143)
  || !benchClose(BENCH_MEAN_NO_DONE_TPOT_MS, 64.28571428571429)
  || BENCH_POST_FIRST_TOTAL_MS !== 1140
  || BENCH_POOLED_GAP_TPOT_MS !== 57
  || BENCH_LAST_TEXT_POST_FIRST_MS.join(',') !== '200,300,200,200'
  || BENCH_DONE_TAILS_MS.join(',') !== '20,120,40,60') {
  throw new Error('Benchmark request-weighted TPOT arithmetic drifted');
}
const benchSingleTokenRecord = reduceBenchNativeFixture({
  id: 'A',
  startMs: 0,
  events: [{ atMs: 100, text: 'a1', completionTokens: 1 }, { atMs: 120, done: true }],
}, 16);
if (meanBenchTpot(benchTpotSamples([benchSingleTokenRecord])) !== 0) {
  throw new Error('Benchmark empty TPOT fallback drifted');
}
if (BENCH_GATHER_MS !== 1840 || BENCH_POST_GATHER_MS !== 160 || BENCH_REPORT_DURATION_S !== 2) {
  throw new Error('Benchmark report clock arithmetic drifted');
}
if (BENCH_WARMUP_TOTAL_TOKENS !== 24 || BENCH_WARMUP_INCLUDED_TOTAL !== 112 || BENCH_WARMUP_INCLUDED_REQUESTS !== 5) {
  throw new Error('Benchmark warmup exclusion arithmetic drifted');
}
if (BENCH_REQUEST_THROUGHPUT !== 2 || BENCH_INPUT_THROUGHPUT !== 32 || BENCH_OUTPUT_THROUGHPUT !== 12 || BENCH_TOTAL_THROUGHPUT !== 44) {
  throw new Error('Benchmark throughput arithmetic drifted');
}
if (!benchClose(BENCH_GATHER_ONLY_REQUEST_THROUGHPUT, 50 / 23)
  || !benchClose(BENCH_GATHER_ONLY_INPUT_THROUGHPUT, 800 / 23)
  || !benchClose(BENCH_GATHER_ONLY_OUTPUT_THROUGHPUT, 300 / 23)
  || !benchClose(BENCH_GATHER_ONLY_TOTAL_THROUGHPUT, 1100 / 23)) {
  throw new Error('Benchmark gather-only counterfactual arithmetic drifted');
}
if (BENCH_RESPONSE_TOKEN_TOTALS.join(',') !== '24,19,24,21' || sumBenchTokens(BENCH_RESPONSE_TOKEN_TOTALS) !== BENCH_RETURNED_TOKEN_TOTAL) {
  throw new Error('Benchmark per-response token arithmetic drifted');
}
if (BENCH_E2E_LATENCIES_MS.join(',') !== '320,620,360,340' || BENCH_E2E_TOTAL_MS !== 1640 || BENCH_MEAN_E2E_MS !== 410) {
  throw new Error('Benchmark mean E2E arithmetic drifted');
}

if (BENCH_X_PRE_SEND_TOTAL !== 74 || BENCH_Y_PRE_SEND_TOTAL !== 96 || BENCH_RANDOM_INPUT_LOW !== 8 || BENCH_RANDOM_OUTPUT_LOW !== 4) {
  throw new Error('Benchmark dataset length arithmetic drifted');
}
if (BENCH_REPEATED_TOKEN_IDS.join(',') !== '10,20,30,10,20,30,10,20,30' || BENCH_TRUNCATED_TOKEN_IDS.join(',') !== '10,20,30,10,20,30,10,20') {
  throw new Error('Benchmark prompt repeat or truncation drifted');
}
if (BENCH_NATURAL_SAMPLES.selected.map((sample) => sample.id).join(',') !== 'B,E' || BENCH_OVERRIDE_SAMPLES.selected.map((sample) => sample.id).join(',') !== 'B,D') {
  throw new Error('Benchmark ShareGPT sample selection drifted');
}
if (BENCH_NATURAL_TOKEN_TOTALS.input + BENCH_NATURAL_TOKEN_TOTALS.output !== 15 || BENCH_OVERRIDE_TOKEN_TOTALS.input + BENCH_OVERRIDE_TOKEN_TOTALS.output !== 18) {
  throw new Error('Benchmark selected-sample token totals drifted');
}
if (BENCH_REPORTED_OUTPUT_TOTAL !== 24 || BENCH_RETURNED_TOKEN_TOTAL !== 88) {
  throw new Error('Benchmark returned token arithmetic drifted');
}

export const LOAD_MODEL_SGLANG_COMMIT = '09cd93015a328781e52fe993bc7e0c67fe59f445';
export const LOAD_MODEL_INPUT_SIZE = 2048;
export const LOAD_MODEL_Q_OUTPUT_SIZE = 2048;
export const LOAD_MODEL_KV_OUTPUT_SIZE = 512;
export const LOAD_MODEL_BF16_BYTES = 2;
export const LOAD_MODEL_BYTES_PER_MIB = 1024 * 1024;
export const LOAD_MODEL_SHARDS = [
  { id: 'q', name: 'q_proj.weight', outputSize: LOAD_MODEL_Q_OUTPUT_SIZE, color: 'var(--accent)', soft: 'var(--accent-soft)' },
  { id: 'k', name: 'k_proj.weight', outputSize: LOAD_MODEL_KV_OUTPUT_SIZE, color: 'var(--gen)', soft: 'var(--gen-soft)' },
  { id: 'v', name: 'v_proj.weight', outputSize: LOAD_MODEL_KV_OUTPUT_SIZE, color: 'var(--eos)', soft: 'var(--eos-soft)' },
].map((shard, index) => {
  const elements = shard.outputSize * LOAD_MODEL_INPUT_SIZE;
  const bytes = elements * LOAD_MODEL_BF16_BYTES;
  return { ...shard, index, elements, bytes, mib: bytes / LOAD_MODEL_BYTES_PER_MIB };
});
export const LOAD_MODEL_QKV_OUTPUT_SIZE = LOAD_MODEL_SHARDS.reduce((total, shard) => total + shard.outputSize, 0);
export const LOAD_MODEL_QKV_ELEMENTS = LOAD_MODEL_QKV_OUTPUT_SIZE * LOAD_MODEL_INPUT_SIZE;
export const LOAD_MODEL_TOTAL_ELEMENTS = LOAD_MODEL_SHARDS.reduce((total, shard) => total + shard.elements, 0);
export const LOAD_MODEL_TOTAL_BYTES = LOAD_MODEL_SHARDS.reduce((total, shard) => total + shard.bytes, 0);
export const LOAD_MODEL_TOTAL_MIB = LOAD_MODEL_TOTAL_BYTES / LOAD_MODEL_BYTES_PER_MIB;
export const LOAD_MODEL_NAME_PREFIX = 'model.layers.0.self_attn';
export const LOAD_MODEL_QKV_NAME = `${LOAD_MODEL_NAME_PREFIX}.qkv_proj.weight`;
export const LOAD_MODEL_QKV_MAPPING = LOAD_MODEL_SHARDS.map((shard) => {
  const startRow = LOAD_MODEL_SHARDS.slice(0, shard.index).reduce((total, earlier) => total + earlier.outputSize, 0);
  return {
    ...shard,
    sourceName: `${LOAD_MODEL_NAME_PREFIX}.${shard.name}`,
    shardId: shard.id,
    startRow,
    endRow: startRow + shard.outputSize,
  };
});
export const LOAD_MODEL_COPY_SAMPLES = LOAD_MODEL_QKV_MAPPING.map((mapping) => ({
  ...mapping,
  values: Array.from({ length: 3 }, (_, column) => mapping.index * 3 + column + 1),
}));
export const LOAD_MODEL_FORWARD_SEGMENTS = LOAD_MODEL_SHARDS.map((shard) => {
  const startFeature = LOAD_MODEL_SHARDS.slice(0, shard.index).reduce((total, earlier) => total + earlier.outputSize, 0);
  return { ...shard, startFeature, endFeature: startFeature + shard.outputSize };
});
export const LOAD_MODEL_BAD_K_ROWS = LOAD_MODEL_KV_OUTPUT_SIZE - 1;

if (LOAD_MODEL_COPY_SAMPLES.map((sample) => `${sample.id}:${sample.startRow}:${sample.values.join(',')}`).join('|') !== 'q:0:1,2,3|k:2048:4,5,6|v:2560:7,8,9') {
  throw new Error('Weight-loading copy markers drifted');
}
if (LOAD_MODEL_QKV_MAPPING.map((mapping) => `${mapping.startRow}:${mapping.endRow}`).join(',') !== '0:2048,2048:2560,2560:3072') {
  throw new Error('Weight-loading shard row bands drifted');
}
if (LOAD_MODEL_FORWARD_SEGMENTS.map((segment) => `${segment.startFeature}:${segment.endFeature}`).join(',') !== '0:2048,2048:2560,2560:3072') {
  throw new Error('Weight-loading forward feature bands drifted');
}
if (LOAD_MODEL_QKV_OUTPUT_SIZE !== 3072 || LOAD_MODEL_TOTAL_ELEMENTS !== 6291456 || LOAD_MODEL_QKV_ELEMENTS !== LOAD_MODEL_TOTAL_ELEMENTS) {
  throw new Error('Weight-loading fused shape arithmetic drifted');
}
if (LOAD_MODEL_TOTAL_BYTES !== 12582912 || LOAD_MODEL_TOTAL_MIB !== 12 || LOAD_MODEL_SHARDS.map((shard) => shard.mib).join(',') !== '8,2,2') {
  throw new Error('Weight-loading bf16 byte arithmetic drifted');
}

// Chapter 42: the article's name-by-name Llama state_dict account. This sum
// counts entries, not distinct storage or measured process VRAM.
const STATE_DICT_VOCAB_SIZE = 128256;
const STATE_DICT_HIDDEN_SIZE = LOAD_MODEL_INPUT_SIZE;
const STATE_DICT_INTERMEDIATE_SIZE = 8192;
const STATE_DICT_LAYER_COUNT = 16;
export const STATE_DICT_SHARED_VALUES = STATE_DICT_VOCAB_SIZE * STATE_DICT_HIDDEN_SIZE;
const STATE_DICT_LAYER_O_VALUES = STATE_DICT_HIDDEN_SIZE * STATE_DICT_HIDDEN_SIZE;
const STATE_DICT_LAYER_MLP_VALUES = 3 * STATE_DICT_HIDDEN_SIZE * STATE_DICT_INTERMEDIATE_SIZE;
const STATE_DICT_LAYER_NORM_VALUES = 2 * STATE_DICT_HIDDEN_SIZE;
const STATE_DICT_LAYER_VALUES = LOAD_MODEL_TOTAL_ELEMENTS + STATE_DICT_LAYER_O_VALUES + STATE_DICT_LAYER_MLP_VALUES + STATE_DICT_LAYER_NORM_VALUES;
const STATE_DICT_LAYERS_VALUES = STATE_DICT_LAYER_COUNT * STATE_DICT_LAYER_VALUES;

export const STATE_DICT_LAYER = {
  count: STATE_DICT_LAYER_COUNT,
  entriesPerLayer: 9,
  qkvValues: LOAD_MODEL_TOTAL_ELEMENTS,
  oValues: STATE_DICT_LAYER_O_VALUES,
  mlpValues: STATE_DICT_LAYER_MLP_VALUES,
  normValues: STATE_DICT_LAYER_NORM_VALUES,
  values: STATE_DICT_LAYER_VALUES,
  totalValues: STATE_DICT_LAYERS_VALUES,
};
export const STATE_DICT_ENTRIES = [
  { id: 'embedding', name: 'model.embed_tokens.weight', phoneName: 'model.embed_tokens.weight · ID → vector', entries: 1, values: STATE_DICT_SHARED_VALUES, shape: '[128,256 × 2,048]' },
  { id: 'layers', name: 'model.layers.0–15 · 9 names each', phoneName: 'model.layers.0–15 · 144', entries: STATE_DICT_LAYER_COUNT * STATE_DICT_LAYER.entriesPerLayer, values: STATE_DICT_LAYERS_VALUES, shape: '16 × 60,821,504' },
  { id: 'norm', name: 'model.norm.weight', phoneName: 'model.norm.weight', entries: 1, values: STATE_DICT_HIDDEN_SIZE, shape: '[2,048]' },
  { id: 'lm-head', name: 'lm_head.weight', phoneName: 'lm_head.weight · vector → scores', entries: 1, values: STATE_DICT_SHARED_VALUES, shape: '[128,256 × 2,048]' },
].map((entry, index) => {
  const bytes = entry.values * LOAD_MODEL_BF16_BYTES;
  return { ...entry, index, bytes, mib: bytes / LOAD_MODEL_BYTES_PER_MIB };
});
export const STATE_DICT_ENTRY_COUNT = STATE_DICT_ENTRIES.reduce((total, entry) => total + entry.entries, 0);
export const STATE_DICT_TOTAL_VALUES = STATE_DICT_ENTRIES.reduce((total, entry) => total + entry.values, 0);
export const STATE_DICT_TOTAL_BYTES = STATE_DICT_TOTAL_VALUES * LOAD_MODEL_BF16_BYTES;
export const STATE_DICT_TOTAL_MIB = STATE_DICT_TOTAL_BYTES / LOAD_MODEL_BYTES_PER_MIB;
export const STATE_DICT_QKV_RATIO = STATE_DICT_TOTAL_MIB / LOAD_MODEL_TOTAL_MIB;
export const STATE_DICT_SHARED_BYTES = STATE_DICT_SHARED_VALUES * LOAD_MODEL_BF16_BYTES;
export const STATE_DICT_SHARED_MIB = STATE_DICT_SHARED_BYTES / LOAD_MODEL_BYTES_PER_MIB;
export const STATE_DICT_VOCAB_NAME_SUM_MIB = 2 * STATE_DICT_SHARED_MIB;
export const STATE_DICT_DISTINCT_VALUES = STATE_DICT_TOTAL_VALUES - STATE_DICT_SHARED_VALUES;
export const STATE_DICT_DISTINCT_BYTES = STATE_DICT_DISTINCT_VALUES * LOAD_MODEL_BF16_BYTES;
export const STATE_DICT_DISTINCT_MIB = STATE_DICT_DISTINCT_BYTES / LOAD_MODEL_BYTES_PER_MIB;
export const STATE_DICT_DISTINCT_BAR_RATIO = STATE_DICT_DISTINCT_MIB / STATE_DICT_TOTAL_MIB;
export const STATE_DICT_MODEL_REVISION = '9213176726f574b556790deb65791e0c5aa438b6';
export const STATE_DICT_OFFICIAL_BF16_VALUES = 1235814400;
export const STATE_DICT_OFFICIAL_TOTAL_VALUES = 1235814400;
export const STATE_DICT_OFFICIAL_DIFFERENCE = STATE_DICT_OFFICIAL_BF16_VALUES - STATE_DICT_DISTINCT_VALUES;

if (STATE_DICT_LAYER.values !== 60821504 || STATE_DICT_LAYER.totalValues !== 973144064) {
  throw new Error('State-dict decoder-layer arithmetic drifted');
}
if (STATE_DICT_ENTRY_COUNT !== 147 || STATE_DICT_TOTAL_VALUES !== 1498482688 || STATE_DICT_TOTAL_BYTES !== 2996965376) {
  throw new Error('State-dict entry totals drifted');
}
if (STATE_DICT_TOTAL_MIB !== 2858.12890625 || STATE_DICT_ENTRIES.map((entry) => entry.mib).join(',') !== '501,1856.125,0.00390625,501') {
  throw new Error('State-dict MiB arithmetic drifted');
}
if (STATE_DICT_SHARED_BYTES !== 525336576 || STATE_DICT_SHARED_MIB !== 501 || STATE_DICT_VOCAB_NAME_SUM_MIB !== 1002) {
  throw new Error('State-dict shared-matrix arithmetic drifted');
}
if (STATE_DICT_DISTINCT_VALUES !== 1235814400 || STATE_DICT_DISTINCT_BYTES !== 2471628800 || STATE_DICT_DISTINCT_MIB !== 2357.12890625) {
  throw new Error('State-dict distinct-parameter arithmetic drifted');
}
if (STATE_DICT_OFFICIAL_BF16_VALUES !== 1235814400 || STATE_DICT_OFFICIAL_TOTAL_VALUES !== STATE_DICT_OFFICIAL_BF16_VALUES || STATE_DICT_OFFICIAL_DIFFERENCE !== 0) {
  throw new Error('State-dict official metadata cross-check drifted');
}

// Shape-stride example from Awesome kernels/data_layout.md:31-55, checked against
// mlc-ai/modern-gpu-programming-for-mlsys@3a24144d chapter_data_layout/index.md:28-59.
export const DATA_LAYOUT_AWESOME_COMMIT = 'd1f309b46f81a23e8b6ca0718c05bc897fafacf7';
export const DATA_LAYOUT_MLC_COMMIT = '3a24144defa6da03d4ab8a1dfcf513b18007d15f';
export const DATA_LAYOUT_ROWS = 3;
export const DATA_LAYOUT_COLUMNS = 4;
export const DATA_LAYOUT_STRIDES = [DATA_LAYOUT_COLUMNS, 1];
// Constructed even values keep the source order without matching any value to its storage slot.
export const DATA_LAYOUT_VALUES = Array.from({ length: DATA_LAYOUT_ROWS * DATA_LAYOUT_COLUMNS }, (_, index) => (index + 1) * 2);
export const DATA_LAYOUT_CELLS = DATA_LAYOUT_VALUES.map((value, index) => {
  const row = Math.floor(index / DATA_LAYOUT_COLUMNS);
  const column = index % DATA_LAYOUT_COLUMNS;
  return { value, row, column, address: row * DATA_LAYOUT_STRIDES[0] + column * DATA_LAYOUT_STRIDES[1] };
});
export const DATA_LAYOUT_EXAMPLE_CELL = DATA_LAYOUT_CELLS[9];

if (DATA_LAYOUT_CELLS.length !== 12 || DATA_LAYOUT_CELLS.some((cell, index) => cell.address !== index)) {
  throw new Error('data-layout row-major address account drifted');
}
if (DATA_LAYOUT_EXAMPLE_CELL.row !== 2 || DATA_LAYOUT_EXAMPLE_CELL.column !== 1 || DATA_LAYOUT_EXAMPLE_CELL.address !== 9 || DATA_LAYOUT_EXAMPLE_CELL.value !== 20) {
  throw new Error('data-layout worked address drifted');
}

// Zero-copy transpose from Awesome kernels/data_layout.md:55-65 and MLC lines 59-75.
export const DATA_LAYOUT_TRANSPOSE_ROWS = DATA_LAYOUT_COLUMNS;
export const DATA_LAYOUT_TRANSPOSE_COLUMNS = DATA_LAYOUT_ROWS;
export const DATA_LAYOUT_TRANSPOSE_STRIDES = [1, DATA_LAYOUT_COLUMNS];
export const DATA_LAYOUT_TRANSPOSE_CELLS = Array.from({ length: DATA_LAYOUT_CELLS.length }, (_, index) => {
  const row = Math.floor(index / DATA_LAYOUT_TRANSPOSE_COLUMNS);
  const column = index % DATA_LAYOUT_TRANSPOSE_COLUMNS;
  const address = row * DATA_LAYOUT_TRANSPOSE_STRIDES[0] + column * DATA_LAYOUT_TRANSPOSE_STRIDES[1];
  return { row, column, address, value: DATA_LAYOUT_CELLS[address].value, sourceRow: column, sourceColumn: row };
});
export const DATA_LAYOUT_TRANSPOSE_EXAMPLE_CELL = DATA_LAYOUT_TRANSPOSE_CELLS[5];
export const DATA_LAYOUT_TRANSPOSE_COPIED_VALUES = 0;

if (DATA_LAYOUT_TRANSPOSE_CELLS.length !== 12 || DATA_LAYOUT_TRANSPOSE_CELLS.some((cell) => cell.address !== cell.sourceRow * 4 + cell.sourceColumn)) {
  throw new Error('data-layout transpose address account drifted');
}
if (DATA_LAYOUT_TRANSPOSE_CELLS.some((cell) => cell.value !== DATA_LAYOUT_CELLS[cell.address].value)) {
  throw new Error('data-layout transpose changed a value');
}
if (DATA_LAYOUT_TRANSPOSE_EXAMPLE_CELL.row !== 1 || DATA_LAYOUT_TRANSPOSE_EXAMPLE_CELL.column !== 2 || DATA_LAYOUT_TRANSPOSE_EXAMPLE_CELL.address !== 9 || DATA_LAYOUT_TRANSPOSE_EXAMPLE_CELL.value !== 20) {
  throw new Error('data-layout transpose worked example drifted');
}

// Tile layout from Awesome kernels/data_layout.md:67-164 and MLC lines 76-157.
export const DATA_LAYOUT_TILE_MATRIX_SIZE = 8;
export const DATA_LAYOUT_TILE_ROWS = 2;
export const DATA_LAYOUT_TILE_COLUMNS = 4;
export const DATA_LAYOUT_TILE_GRID_ROWS = DATA_LAYOUT_TILE_MATRIX_SIZE / DATA_LAYOUT_TILE_ROWS;
export const DATA_LAYOUT_TILE_GRID_COLUMNS = DATA_LAYOUT_TILE_MATRIX_SIZE / DATA_LAYOUT_TILE_COLUMNS;
export const DATA_LAYOUT_TILE_ELEMENT_COUNT = DATA_LAYOUT_TILE_ROWS * DATA_LAYOUT_TILE_COLUMNS;
export const DATA_LAYOUT_TILE_COUNT = DATA_LAYOUT_TILE_GRID_ROWS * DATA_LAYOUT_TILE_GRID_COLUMNS;
export const DATA_LAYOUT_TILE_SHAPE = [DATA_LAYOUT_TILE_GRID_ROWS, DATA_LAYOUT_TILE_ROWS, DATA_LAYOUT_TILE_GRID_COLUMNS, DATA_LAYOUT_TILE_COLUMNS];
export const DATA_LAYOUT_TILE_STRIDES = [
  DATA_LAYOUT_TILE_GRID_COLUMNS * DATA_LAYOUT_TILE_ELEMENT_COUNT,
  DATA_LAYOUT_TILE_COLUMNS,
  DATA_LAYOUT_TILE_ELEMENT_COUNT,
  1,
];
export const DATA_LAYOUT_TILE_LOGICAL_CELLS = Array.from({ length: DATA_LAYOUT_TILE_MATRIX_SIZE ** 2 }, (_, logical) => {
  const row = Math.floor(logical / DATA_LAYOUT_TILE_MATRIX_SIZE);
  const column = logical % DATA_LAYOUT_TILE_MATRIX_SIZE;
  const coordinates = [
    Math.floor(row / DATA_LAYOUT_TILE_ROWS),
    row % DATA_LAYOUT_TILE_ROWS,
    Math.floor(column / DATA_LAYOUT_TILE_COLUMNS),
    column % DATA_LAYOUT_TILE_COLUMNS,
  ];
  const address = coordinates.reduce((sum, coordinate, index) => sum + coordinate * DATA_LAYOUT_TILE_STRIDES[index], 0);
  return { logical, row, column, coordinates, address };
});
export const DATA_LAYOUT_TILE_PHYSICAL_CELLS = [...DATA_LAYOUT_TILE_LOGICAL_CELLS].sort((a, b) => a.address - b.address);
export const DATA_LAYOUT_TILE_EXAMPLE = DATA_LAYOUT_TILE_LOGICAL_CELLS[11];

if (DATA_LAYOUT_TILE_COUNT !== 8 || DATA_LAYOUT_TILE_ELEMENT_COUNT !== 8 || DATA_LAYOUT_TILE_LOGICAL_CELLS.length !== 64) {
  throw new Error('data-layout tile counts drifted');
}
if (DATA_LAYOUT_TILE_SHAPE.join(',') !== '4,2,2,4' || DATA_LAYOUT_TILE_STRIDES.join(',') !== '16,4,8,1') {
  throw new Error('data-layout tile shape or strides drifted');
}
if (DATA_LAYOUT_TILE_PHYSICAL_CELLS.some((cell, address) => cell.address !== address) || new Set(DATA_LAYOUT_TILE_LOGICAL_CELLS.map((cell) => cell.address)).size !== 64) {
  throw new Error('data-layout tile physical addresses are not a permutation');
}
if (DATA_LAYOUT_TILE_EXAMPLE.logical !== 11 || DATA_LAYOUT_TILE_EXAMPLE.coordinates.join(',') !== '0,1,0,3' || DATA_LAYOUT_TILE_EXAMPLE.address !== 7) {
  throw new Error('data-layout tile worked example drifted');
}

// New row-major XOR-swizzle example from Awesome kernels/data_layout.md:365-390
// and MLC chapter_data_layout/index.md:430-511. This is an eight-bank teaching model.
export const DATA_LAYOUT_SWIZZLE_MATRIX_SIZE = DATA_LAYOUT_TILE_MATRIX_SIZE;
export const DATA_LAYOUT_SWIZZLE_BANK_COUNT = DATA_LAYOUT_SWIZZLE_MATRIX_SIZE;
export const DATA_LAYOUT_SWIZZLE_LOGICAL_COLUMN = 3;
export const DATA_LAYOUT_SWIZZLE_PLAIN_CELLS = Array.from({ length: DATA_LAYOUT_SWIZZLE_MATRIX_SIZE ** 2 }, (_, id) => {
  const row = Math.floor(id / DATA_LAYOUT_SWIZZLE_MATRIX_SIZE);
  const logicalColumn = id % DATA_LAYOUT_SWIZZLE_MATRIX_SIZE;
  return { id, row, logicalColumn, mappedColumn: logicalColumn, address: id, bank: logicalColumn };
});
export const DATA_LAYOUT_SWIZZLE_XOR_CELLS = DATA_LAYOUT_SWIZZLE_PLAIN_CELLS.map((cell) => {
  const mappedColumn = cell.logicalColumn ^ cell.row;
  const address = cell.row * DATA_LAYOUT_SWIZZLE_MATRIX_SIZE + mappedColumn;
  return { ...cell, mappedColumn, address, bank: mappedColumn };
}).sort((a, b) => a.address - b.address);
export const DATA_LAYOUT_SWIZZLE_READ_SET = DATA_LAYOUT_SWIZZLE_PLAIN_CELLS.filter((cell) => cell.logicalColumn === DATA_LAYOUT_SWIZZLE_LOGICAL_COLUMN);
export const DATA_LAYOUT_SWIZZLE_BANK_SEQUENCE = DATA_LAYOUT_SWIZZLE_XOR_CELLS
  .filter((cell) => cell.logicalColumn === DATA_LAYOUT_SWIZZLE_LOGICAL_COLUMN)
  .sort((a, b) => a.row - b.row)
  .map((cell) => cell.bank);
export const DATA_LAYOUT_SWIZZLE_PLAIN_CYCLES = 8;
export const DATA_LAYOUT_SWIZZLE_XOR_CYCLES = 1;
export const DATA_LAYOUT_SWIZZLE_ROW_ONE = DATA_LAYOUT_SWIZZLE_XOR_CELLS.filter((cell) => cell.row === 1);
export const DATA_LAYOUT_SWIZZLE_ROW_ONE_EXAMPLE = DATA_LAYOUT_SWIZZLE_XOR_CELLS[10];
export const DATA_LAYOUT_NAMED_AXES_EXAMPLE = {
  logical: 43,
  row: 5,
  column: 3,
  columnPair: Math.floor(3 / 2),
  laneId: 5 * 4 + Math.floor(3 / 2),
  fragmentSlot: 3 % 2,
};

if (DATA_LAYOUT_SWIZZLE_PLAIN_CELLS.length !== 64 || DATA_LAYOUT_SWIZZLE_XOR_CELLS.length !== 64 || DATA_LAYOUT_SWIZZLE_READ_SET.length !== 8) {
  throw new Error('data-layout swizzle cell counts drifted');
}
if (DATA_LAYOUT_SWIZZLE_READ_SET.some((cell) => cell.bank !== 3) || new Set(DATA_LAYOUT_SWIZZLE_READ_SET.map((cell) => cell.address)).size !== 8) {
  throw new Error('data-layout plain column must contain eight different addresses in bank 3');
}
if (DATA_LAYOUT_SWIZZLE_XOR_CELLS.some((cell, address) => cell.address !== address) || new Set(DATA_LAYOUT_SWIZZLE_XOR_CELLS.map((cell) => cell.address)).size !== 64) {
  throw new Error('data-layout XOR physical addresses are not a permutation');
}
if (DATA_LAYOUT_SWIZZLE_BANK_SEQUENCE.join(',') !== '3,2,1,0,7,6,5,4' || new Set(DATA_LAYOUT_SWIZZLE_BANK_SEQUENCE).size !== 8) {
  throw new Error('data-layout XOR selected column must span eight banks');
}
if (DATA_LAYOUT_SWIZZLE_ROW_ONE.map((cell) => cell.logicalColumn).join(',') !== '1,0,3,2,5,4,7,6'
  || DATA_LAYOUT_SWIZZLE_ROW_ONE_EXAMPLE.mappedColumn !== 2 || DATA_LAYOUT_SWIZZLE_ROW_ONE_EXAMPLE.address !== 10 || (3 ^ 1) !== 2) {
  throw new Error('data-layout XOR row-one worked example drifted');
}
if (DATA_LAYOUT_NAMED_AXES_EXAMPLE.logical !== 43 || DATA_LAYOUT_NAMED_AXES_EXAMPLE.laneId !== 21 || DATA_LAYOUT_NAMED_AXES_EXAMPLE.fragmentSlot !== 1) {
  throw new Error('data-layout named-axes preview drifted');
}

// Chapter 44 Step 1: linear @m addressing versus TMEM's two named axes.
// Sources: Awesome kernels/data_layout.md:166-192 and MLC lines 173-205.
export const NAMED_AXES_TMEM = {
  laneRows: 128,
  maxColumns: 512,
  accumulatorRows: 128,
  accumulatorColumns: 256,
  columnBits: 32,
  exampleRow: 2,
  exampleColumn: 3,
  linearRows: 8,
  linearColumns: 16,
  get linearAddress() { return this.exampleRow * this.linearColumns + this.exampleColumn; },
};
export const NAMED_AXES_TMEM_SCHEMATIC_CELLS = Array.from({ length: 64 }, (_, index) => ({
  row: Math.floor(index / 8),
  column: index % 8,
}));
export const NAMED_AXES_LINEAR_CELLS = Array.from({ length: NAMED_AXES_TMEM.linearRows * NAMED_AXES_TMEM.linearColumns }, (_, index) => ({
  row: Math.floor(index / NAMED_AXES_TMEM.linearColumns),
  column: index % NAMED_AXES_TMEM.linearColumns,
  address: index,
}));

if (NAMED_AXES_TMEM.linearAddress !== 35 || NAMED_AXES_LINEAR_CELLS.length !== 128 || NAMED_AXES_TMEM_SCHEMATIC_CELLS.length !== 64) {
  throw new Error('named-axes TMEM example drifted');
}
if (NAMED_AXES_TMEM.accumulatorRows !== NAMED_AXES_TMEM.laneRows || NAMED_AXES_TMEM.accumulatorColumns * 2 !== NAMED_AXES_TMEM.maxColumns) {
  throw new Error('named-axes TMEM extents drifted');
}

// Chapter 44 Step 2: an m8n8-style register fragment across one warp.
// Sources: Awesome kernels/data_layout.md:194-224 and MLC lines 207-245.
export const NAMED_AXES_FRAGMENT = {
  rows: 8,
  columns: 8,
  lanes: 32,
  slotsPerLane: 2,
  lanesPerRow: 4,
};
export const NAMED_AXES_FRAGMENT_CELLS = Array.from({ length: NAMED_AXES_FRAGMENT.rows * NAMED_AXES_FRAGMENT.columns }, (_, logical) => {
  const row = Math.floor(logical / NAMED_AXES_FRAGMENT.columns);
  const column = logical % NAMED_AXES_FRAGMENT.columns;
  const columnPair = Math.floor(column / NAMED_AXES_FRAGMENT.slotsPerLane);
  const fragmentSlot = column % NAMED_AXES_FRAGMENT.slotsPerLane;
  const laneId = row * NAMED_AXES_FRAGMENT.lanesPerRow + columnPair;
  return { logical, row, column, columnPair, laneId, fragmentSlot };
});
export const NAMED_AXES_FRAGMENT_LANES = Array.from({ length: NAMED_AXES_FRAGMENT.lanes }, (_, laneId) => ({
  laneId,
  cells: NAMED_AXES_FRAGMENT_CELLS.filter((cell) => cell.laneId === laneId).sort((a, b) => a.fragmentSlot - b.fragmentSlot),
}));
export const NAMED_AXES_FRAGMENT_EXAMPLE = NAMED_AXES_FRAGMENT_CELLS[DATA_LAYOUT_NAMED_AXES_EXAMPLE.logical];
export const NAMED_AXES_FRAGMENT_NEIGHBOUR = NAMED_AXES_FRAGMENT_LANES[DATA_LAYOUT_NAMED_AXES_EXAMPLE.laneId].cells[0];

if (NAMED_AXES_FRAGMENT_CELLS.length !== 64 || NAMED_AXES_FRAGMENT_LANES.length !== 32
  || NAMED_AXES_FRAGMENT_LANES.some((lane) => lane.cells.length !== 2)
  || new Set(NAMED_AXES_FRAGMENT_CELLS.map((cell) => `${cell.laneId}:${cell.fragmentSlot}`)).size !== 64) {
  throw new Error('register fragment must place 64 values in 32 lanes × 2 slots');
}
if (NAMED_AXES_FRAGMENT_EXAMPLE.row !== DATA_LAYOUT_NAMED_AXES_EXAMPLE.row
  || NAMED_AXES_FRAGMENT_EXAMPLE.column !== DATA_LAYOUT_NAMED_AXES_EXAMPLE.column
  || NAMED_AXES_FRAGMENT_EXAMPLE.columnPair !== DATA_LAYOUT_NAMED_AXES_EXAMPLE.columnPair
  || NAMED_AXES_FRAGMENT_EXAMPLE.laneId !== 21 || NAMED_AXES_FRAGMENT_EXAMPLE.fragmentSlot !== 1
  || NAMED_AXES_FRAGMENT_NEIGHBOUR.logical !== 42 || NAMED_AXES_FRAGMENT_NEIGHBOUR.fragmentSlot !== 0) {
  throw new Error('register fragment cell-43 worked example drifted');
}

// Chapter 44 Step 3: replication versus offset on the source's 2×2 GPU mesh.
// Sources: Awesome kernels/data_layout.md:310-361 and MLC lines 355-420.
export const NAMED_AXES_MESH = {
  rows: 2,
  columns: 2,
  logicalY: 1,
  logicalRow: 2,
  logicalColumn: 3,
  rowStride: 8,
  columnStride: 1,
  replicas: 2,
  offset: 1,
};
export const NAMED_AXES_MESH_LOCAL_OFFSET = NAMED_AXES_MESH.logicalRow * NAMED_AXES_MESH.rowStride
  + NAMED_AXES_MESH.logicalColumn * NAMED_AXES_MESH.columnStride;
export const NAMED_AXES_MESH_CELLS = Array.from({ length: NAMED_AXES_MESH.rows * NAMED_AXES_MESH.columns }, (_, index) => ({
  x: index % NAMED_AXES_MESH.columns,
  y: Math.floor(index / NAMED_AXES_MESH.columns),
}));
export const NAMED_AXES_MESH_BASE = { x: 0, y: NAMED_AXES_MESH.logicalY, localOffset: NAMED_AXES_MESH_LOCAL_OFFSET };
export const NAMED_AXES_MESH_REPLICAS = Array.from({ length: NAMED_AXES_MESH.replicas }, (_, replica) => ({
  replica,
  x: replica,
  y: NAMED_AXES_MESH.logicalY,
  localOffset: NAMED_AXES_MESH_LOCAL_OFFSET,
}));
export const NAMED_AXES_MESH_OFFSET = {
  x: NAMED_AXES_MESH.offset,
  y: NAMED_AXES_MESH.logicalY,
  localOffset: NAMED_AXES_MESH_LOCAL_OFFSET,
};

if (NAMED_AXES_MESH_LOCAL_OFFSET !== 19 || NAMED_AXES_MESH_CELLS.length !== 4
  || NAMED_AXES_MESH_REPLICAS.length !== 2 || NAMED_AXES_MESH_REPLICAS[0].x !== 0 || NAMED_AXES_MESH_REPLICAS[1].x !== 1
  || NAMED_AXES_MESH_REPLICAS.some((device) => device.localOffset !== 19 || device.y !== 1)
  || NAMED_AXES_MESH_OFFSET.x !== 1 || NAMED_AXES_MESH_OFFSET.y !== 1 || NAMED_AXES_MESH_OFFSET.localOffset !== 19) {
  throw new Error('GPU-mesh replication and offset example drifted');
}

export const NAMED_AXES_TMEM_REPLICATION = { replicas: 4, stride: 32 };
export const NAMED_AXES_TMEM_REPLICA_OFFSETS = Array.from({ length: NAMED_AXES_TMEM_REPLICATION.replicas }, (_, replica) => replica * NAMED_AXES_TMEM_REPLICATION.stride);
export const NAMED_AXES_TMEM_REPLICA_IDS = NAMED_AXES_TMEM_REPLICA_OFFSETS.map((_, replica) => replica).join(',');
export const NAMED_AXES_TMEM_REPLICA_OFFSETS_TEXT = NAMED_AXES_TMEM_REPLICA_OFFSETS.join(',');

if (NAMED_AXES_TMEM_REPLICA_IDS !== '0,1,2,3' || NAMED_AXES_TMEM_REPLICA_OFFSETS_TEXT !== '0,32,64,96') {
  throw new Error('TMEM replication offsets drifted');
}

// Chapter 45 Step 1: a constructed 2×2 matrix product with two input-read accounts.
// Source mechanism: Awesome kernels/data_layout.md:464-483. No hardware measurement.
export const TILE_REUSE_ROWS = 2;
export const TILE_REUSE_COLUMNS = 2;
export const TILE_REUSE_INNER = 2;
export const TILE_REUSE_BYTES_PER_VALUE = 2;
export const TILE_REUSE_A = [[1, 2], [3, 4]];
export const TILE_REUSE_B = [[5, 6], [7, 8]];
export const TILE_REUSE_OUTPUTS = Array.from({ length: TILE_REUSE_ROWS * TILE_REUSE_COLUMNS }, (_, index) => {
  const row = Math.floor(index / TILE_REUSE_COLUMNS);
  const column = index % TILE_REUSE_COLUMNS;
  const products = Array.from({ length: TILE_REUSE_INNER }, (_, inner) => ({
    aRow: row,
    aColumn: inner,
    bRow: inner,
    bColumn: column,
    aValue: TILE_REUSE_A[row][inner],
    bValue: TILE_REUSE_B[inner][column],
  }));
  return {
    row,
    column,
    products,
    value: products.reduce((sum, product) => sum + product.aValue * product.bValue, 0),
  };
});
export const TILE_REUSE_PHASES = TILE_REUSE_OUTPUTS.map((output, index) => {
  const inputIds = (last: number) => new Set(TILE_REUSE_OUTPUTS.slice(0, last + 1).flatMap((item) => item.products.flatMap((product) => [
    `a:${product.aRow}:${product.aColumn}`,
    `b:${product.bRow}:${product.bColumn}`,
  ])));
  const loadedValues = inputIds(index).size;
  const previousValues = index === 0 ? 0 : inputIds(index - 1).size;
  return {
    ...output,
    naiveValues: (index + 1) * TILE_REUSE_INNER * 2,
    newValues: loadedValues - previousValues,
    loadedValues,
  };
});
export const TILE_REUSE_INPUT_VALUES = (TILE_REUSE_ROWS + TILE_REUSE_COLUMNS) * TILE_REUSE_INNER;
export const TILE_REUSE_NAIVE_VALUES = 2 * TILE_REUSE_ROWS * TILE_REUSE_COLUMNS * TILE_REUSE_INNER;
export const TILE_REUSE_FLOPS = 2 * TILE_REUSE_ROWS * TILE_REUSE_COLUMNS * TILE_REUSE_INNER;
export const TILE_REUSE_INPUT_BYTES = TILE_REUSE_INPUT_VALUES * TILE_REUSE_BYTES_PER_VALUE;
export const TILE_REUSE_NAIVE_BYTES = TILE_REUSE_NAIVE_VALUES * TILE_REUSE_BYTES_PER_VALUE;
export const TILE_REUSE_ARITHMETIC_INTENSITY = TILE_REUSE_FLOPS / TILE_REUSE_INPUT_BYTES;
export const TILE_REUSE_NAIVE_ARITHMETIC_INTENSITY = TILE_REUSE_FLOPS / TILE_REUSE_NAIVE_BYTES;
export const TILE_REUSE_SHAPE_ARITHMETIC_INTENSITY = (2 * TILE_REUSE_ROWS * TILE_REUSE_COLUMNS)
  / (TILE_REUSE_BYTES_PER_VALUE * (TILE_REUSE_ROWS + TILE_REUSE_COLUMNS));

// Chapter 45 Step 3: Mt≤Nt lists each positive shape once because swapping preserves sum and product.
export const TILE_REUSE_SHAPE_SUM = 8;
export const TILE_REUSE_SHAPE_CANDIDATES = Array.from({ length: TILE_REUSE_SHAPE_SUM / 2 }, (_, index) => index + 1).map((mt) => {
  const nt = TILE_REUSE_SHAPE_SUM - mt;
  const outputs = mt * nt;
  const inputValues = (mt + nt) * TILE_REUSE_INNER;
  const inputBytes = inputValues * TILE_REUSE_BYTES_PER_VALUE;
  const flops = 2 * outputs * TILE_REUSE_INNER;
  return { mt, nt, outputs, inputValues, inputBytes, flops, intensity: flops / inputBytes };
});
export const TILE_REUSE_SHAPE_SQUARE = TILE_REUSE_SHAPE_CANDIDATES[TILE_REUSE_SHAPE_CANDIDATES.length - 1];

// Chapter 45 Step 4: two output tiles share A0; one constructed L2 hit avoids one HBM read.
export const TILE_REUSE_L2_A_VALUES = TILE_REUSE_SHAPE_SQUARE.mt * TILE_REUSE_INNER;
export const TILE_REUSE_L2_B_VALUES = TILE_REUSE_INNER * TILE_REUSE_SHAPE_SQUARE.nt;
export const TILE_REUSE_L2_A_BYTES = TILE_REUSE_L2_A_VALUES * TILE_REUSE_BYTES_PER_VALUE;
export const TILE_REUSE_L2_B_BYTES = TILE_REUSE_L2_B_VALUES * TILE_REUSE_BYTES_PER_VALUE;
export const TILE_REUSE_L2_TILE_FLOPS = TILE_REUSE_SHAPE_SQUARE.flops;
export const TILE_REUSE_L2_TOTAL_FLOPS = 2 * TILE_REUSE_L2_TILE_FLOPS;
export const TILE_REUSE_L2_HIT_HBM_BYTES = TILE_REUSE_L2_A_BYTES + 2 * TILE_REUSE_L2_B_BYTES;
export const TILE_REUSE_L2_MISS_HBM_BYTES = 2 * (TILE_REUSE_L2_A_BYTES + TILE_REUSE_L2_B_BYTES);
export const TILE_REUSE_L2_HIT_BYTES = TILE_REUSE_L2_A_BYTES;
export const TILE_REUSE_L2_SAVED_HBM_BYTES = TILE_REUSE_L2_MISS_HBM_BYTES - TILE_REUSE_L2_HIT_HBM_BYTES;
export const TILE_REUSE_L2_SAVING_PERCENT = 100 * TILE_REUSE_L2_SAVED_HBM_BYTES / TILE_REUSE_L2_MISS_HBM_BYTES;
export const TILE_REUSE_L2_MISS_INTENSITY = TILE_REUSE_L2_TOTAL_FLOPS / TILE_REUSE_L2_MISS_HBM_BYTES;
export const TILE_REUSE_L2_HIT_INTENSITY_TEXT = (TILE_REUSE_L2_TOTAL_FLOPS / TILE_REUSE_L2_HIT_HBM_BYTES).toFixed(2);

// Ch. 4 Step 8's H100 peak-model balance, used only to calibrate the HBM accounts.
export const TILE_REUSE_H100_PEAK_TFLOPS = TFLOPS;
export const TILE_REUSE_H100_HBM_BANDWIDTH = BW;
export const TILE_REUSE_H100_PEAK_BALANCE = TILE_REUSE_H100_PEAK_TFLOPS / TILE_REUSE_H100_HBM_BANDWIDTH;
export const TILE_REUSE_H100_PEAK_BALANCE_TEXT = TILE_REUSE_H100_PEAK_BALANCE.toFixed(0);

export const TILE_REUSE_L2_HBM_BY_PHASE = [
  0,
  TILE_REUSE_L2_A_BYTES + TILE_REUSE_L2_B_BYTES,
  TILE_REUSE_L2_A_BYTES + TILE_REUSE_L2_B_BYTES,
  TILE_REUSE_L2_HIT_HBM_BYTES,
  TILE_REUSE_L2_HIT_HBM_BYTES,
  TILE_REUSE_L2_HIT_HBM_BYTES,
];
export const TILE_REUSE_L2_HITS_BY_PHASE = [0, 0, 0, TILE_REUSE_L2_HIT_BYTES, TILE_REUSE_L2_HIT_BYTES, TILE_REUSE_L2_HIT_BYTES];

if (TILE_REUSE_L2_A_VALUES !== 8 || TILE_REUSE_L2_B_VALUES !== 8
  || TILE_REUSE_L2_A_BYTES !== 16 || TILE_REUSE_L2_B_BYTES !== 16
  || TILE_REUSE_L2_TILE_FLOPS !== 64 || TILE_REUSE_L2_TOTAL_FLOPS !== 128
  || TILE_REUSE_L2_HIT_HBM_BYTES !== 48 || TILE_REUSE_L2_MISS_HBM_BYTES !== 64
  || TILE_REUSE_L2_HIT_BYTES !== 16 || TILE_REUSE_L2_SAVED_HBM_BYTES !== 16
  || TILE_REUSE_L2_SAVING_PERCENT !== 25 || TILE_REUSE_L2_MISS_INTENSITY !== 2
  || TILE_REUSE_L2_HIT_INTENSITY_TEXT !== '2.67') {
  throw new Error('tile-reuse L2 account drifted');
}

if (TILE_REUSE_SHAPE_CANDIDATES.map((candidate) => candidate.intensity).join(',') !== '0.875,1.5,1.875,2'
  || TILE_REUSE_SHAPE_CANDIDATES.length !== TILE_REUSE_SHAPE_SUM / 2
  || TILE_REUSE_SHAPE_CANDIDATES.some((candidate) => candidate.mt < 1 || candidate.mt > candidate.nt
    || candidate.mt + candidate.nt !== TILE_REUSE_SHAPE_SUM || candidate.inputBytes !== 32)
  || TILE_REUSE_SHAPE_SQUARE.outputs !== 16 || TILE_REUSE_SHAPE_SQUARE.flops !== 64) {
  throw new Error('tile-shape arithmetic-intensity account drifted');
}

if (TILE_REUSE_OUTPUTS.map((output) => output.value).join(',') !== '19,22,43,50'
  || TILE_REUSE_PHASES.map((phase) => phase.naiveValues).join(',') !== '4,8,12,16'
  || TILE_REUSE_PHASES.map((phase) => phase.newValues).join(',') !== '4,2,2,0'
  || TILE_REUSE_PHASES.map((phase) => phase.loadedValues).join(',') !== '4,6,8,8'
  || TILE_REUSE_INPUT_VALUES !== 8 || TILE_REUSE_NAIVE_VALUES !== 16
  || TILE_REUSE_FLOPS !== 16 || TILE_REUSE_INPUT_BYTES !== 16 || TILE_REUSE_NAIVE_BYTES !== 32
  || TILE_REUSE_ARITHMETIC_INTENSITY !== 1 || TILE_REUSE_NAIVE_ARITHMETIC_INTENSITY !== 0.5
  || TILE_REUSE_SHAPE_ARITHMETIC_INTENSITY !== TILE_REUSE_ARITHMETIC_INTENSITY) {
  throw new Error('tile-reuse input-read account drifted');
}

// Chapter 46 Step 1: the source's 128×64 fp16 tile in a constructed 128×4,096 row-major matrix.
// Source mechanism: Awesome kernels/data_layout.md:489-501. Logical addresses, not hardware measurements.
export const TMA_TILE_ROWS = 128;
export const TMA_TILE_COLUMNS = 64;
export const TMA_GLOBAL_ROWS = 128;
export const TMA_GLOBAL_COLUMNS = 4096;
export const TMA_BYTES_PER_VALUE = 2;
export const TMA_SEGMENT_BYTES = TMA_TILE_COLUMNS * TMA_BYTES_PER_VALUE;
export const TMA_ROW_STRIDE_BYTES = TMA_GLOBAL_COLUMNS * TMA_BYTES_PER_VALUE;
export const TMA_UNSELECTED_GAP_BYTES = TMA_ROW_STRIDE_BYTES - TMA_SEGMENT_BYTES;
export const TMA_PAYLOAD_BYTES = TMA_TILE_ROWS * TMA_SEGMENT_BYTES;
export const TMA_PAYLOAD_KIB = TMA_PAYLOAD_BYTES / 1024;
export const TMA_SAMPLE_ROWS = [0, 1, 2, TMA_TILE_ROWS - 1].map((row) => ({
  row,
  offset: row * TMA_ROW_STRIDE_BYTES,
}));
export const TMA_LAST_ROW_OFFSET = (TMA_TILE_ROWS - 1) * TMA_ROW_STRIDE_BYTES;
export const TMA_ADDRESS_SPAN_BYTES = TMA_LAST_ROW_OFFSET + TMA_SEGMENT_BYTES;
export const TMA_ADDRESS_SPAN_MIB_TEXT = (TMA_ADDRESS_SPAN_BYTES / (1024 * 1024)).toFixed(3);
export const TMA_FULL_MATRIX_BYTES = TMA_GLOBAL_ROWS * TMA_GLOBAL_COLUMNS * TMA_BYTES_PER_VALUE;

// Chapter 46 Step 2: a simplified descriptor view, in descriptor dimension order.
export const TMA_DESCRIPTOR_GLOBAL_DIM = [TMA_GLOBAL_COLUMNS, TMA_GLOBAL_ROWS] as const;
export const TMA_DESCRIPTOR_BOX_DIM = [TMA_TILE_COLUMNS, TMA_TILE_ROWS] as const;
export const TMA_DESCRIPTOR_BOX_START = [0, 0] as const;
export const TMA_DESCRIPTOR_SECOND_BOX_START = [TMA_TILE_COLUMNS, 0] as const;
export const TMA_DESCRIPTOR_SECOND_COLUMN_OFFSET = TMA_DESCRIPTOR_SECOND_BOX_START[0] * TMA_BYTES_PER_VALUE;
export const TMA_TENSOR_MAP_BYTES = 128;
export const TMA_BASE_ALIGNMENT_BYTES = 16;

// Chapter 46 Steps 3–4: one tensor-copy instruction covers the whole tile and reports its bytes on completion.
export const TMA_COPY_INSTRUCTION_COUNT = 1;
export const TMA_COMPLETE_TX_BYTES = TMA_PAYLOAD_BYTES;

// Chapter 46 Step 5: SWIZZLE_128B permutes 16-byte chunks inside each 128-byte row.
export const TMA_SWIZZLE_CHUNK_BYTES = 16;
export const TMA_SWIZZLE_SLOTS_PER_ROW = TMA_SEGMENT_BYTES / TMA_SWIZZLE_CHUNK_BYTES;
export const TMA_SWIZZLE_PATTERN_ROWS = 8;
export const TMA_SWIZZLE_PATTERN_BYTES = TMA_SWIZZLE_PATTERN_ROWS * TMA_SEGMENT_BYTES;
export const TMA_SWIZZLE_PATTERN_COUNT = TMA_TILE_ROWS / TMA_SWIZZLE_PATTERN_ROWS;
export const TMA_SWIZZLE_DST_ALIGNMENT_BYTES = TMA_SWIZZLE_PATTERN_BYTES;
export const TMA_SWIZZLE_BASE_OFFSET = 0;
export const TMA_SWIZZLE_LOGICAL_CHUNK = 3;
export const TMA_SWIZZLE_EXAMPLE_ROWS = Array.from({ length: TMA_SWIZZLE_PATTERN_ROWS }, (_, row) => ({
  row,
  slot: TMA_SWIZZLE_LOGICAL_CHUNK ^ row,
}));
export const TMA_SWIZZLE_UNSWIZZLED_SLOTS = TMA_SWIZZLE_EXAMPLE_ROWS.map(() => TMA_SWIZZLE_LOGICAL_CHUNK);
export const TMA_SWIZZLE_SLOT_SEQUENCE = TMA_SWIZZLE_EXAMPLE_ROWS.map((item) => item.slot);
export const TMA_SWIZZLE_BOUNDARY_ROW = TMA_TILE_ROWS - 1;
export const TMA_SWIZZLE_BOUNDARY_PATTERN_ROW = TMA_SWIZZLE_BOUNDARY_ROW % TMA_SWIZZLE_PATTERN_ROWS;
export const TMA_SWIZZLE_BOUNDARY_QUOTIENT = Math.floor(TMA_SWIZZLE_BOUNDARY_ROW / TMA_SWIZZLE_PATTERN_ROWS);
export const TMA_SWIZZLE_BOUNDARY_SLOT = TMA_SWIZZLE_LOGICAL_CHUNK ^ TMA_SWIZZLE_BOUNDARY_PATTERN_ROW;

if (TMA_SEGMENT_BYTES !== 128 || TMA_ROW_STRIDE_BYTES !== 8192
  || TMA_UNSELECTED_GAP_BYTES !== 8064 || TMA_PAYLOAD_BYTES !== 16384 || TMA_PAYLOAD_KIB !== 16
  || TMA_SAMPLE_ROWS.map((item) => item.offset).join(',') !== '0,8192,16384,1040384'
  || TMA_LAST_ROW_OFFSET !== 1040384 || TMA_ADDRESS_SPAN_BYTES !== 1040512
  || TMA_ADDRESS_SPAN_MIB_TEXT !== '0.992' || TMA_FULL_MATRIX_BYTES !== 1048576) {
  throw new Error('TMA strided-tile address account drifted');
}

if (TMA_DESCRIPTOR_GLOBAL_DIM.join(',') !== '4096,128' || TMA_DESCRIPTOR_BOX_DIM.join(',') !== '64,128'
  || TMA_DESCRIPTOR_BOX_START.join(',') !== '0,0' || TMA_DESCRIPTOR_SECOND_BOX_START.join(',') !== '64,0'
  || TMA_DESCRIPTOR_SECOND_COLUMN_OFFSET !== 128 || TMA_TENSOR_MAP_BYTES !== 128
  || TMA_DESCRIPTOR_SECOND_BOX_START[0] + TMA_TILE_COLUMNS > TMA_GLOBAL_COLUMNS
  || TMA_ROW_STRIDE_BYTES % TMA_BASE_ALIGNMENT_BYTES !== 0
  || TMA_SEGMENT_BYTES % TMA_BASE_ALIGNMENT_BYTES !== 0
  || TMA_DESCRIPTOR_BOX_DIM.some((size) => size < 1 || size > 256)) {
  throw new Error('TMA descriptor field account drifted');
}

if (TMA_COPY_INSTRUCTION_COUNT !== 1 || TMA_COMPLETE_TX_BYTES !== 16384) {
  throw new Error('TMA copy instruction account drifted');
}

if (TMA_SWIZZLE_SLOTS_PER_ROW !== 8 || TMA_SWIZZLE_PATTERN_BYTES !== 1024
  || TMA_SWIZZLE_PATTERN_COUNT !== 16 || TMA_SWIZZLE_PATTERN_COUNT * TMA_SWIZZLE_PATTERN_BYTES !== TMA_PAYLOAD_BYTES
  || TMA_SWIZZLE_DST_ALIGNMENT_BYTES !== 1024 || TMA_SWIZZLE_BASE_OFFSET !== 0
  || TMA_SWIZZLE_SLOT_SEQUENCE.join(',') !== '3,2,1,0,7,6,5,4'
  || TMA_SWIZZLE_BOUNDARY_ROW !== 127 || TMA_SWIZZLE_BOUNDARY_PATTERN_ROW !== 7
  || TMA_SWIZZLE_BOUNDARY_QUOTIENT !== 15 || TMA_SWIZZLE_BOUNDARY_SLOT !== 4
  || new Set(TMA_SWIZZLE_SLOT_SEQUENCE).size !== TMA_SWIZZLE_SLOTS_PER_ROW) {
  throw new Error('TMA 128-byte swizzle account drifted');
}

// Chapter 47 Step 1: one logical matrix operation, three documented data paths.
// The same constructed scalar record follows each path; no instruction or GPU ran.
export const TENSOR_PATH_A0 = 2;
export const TENSOR_PATH_B0 = 3;
export const TENSOR_PATH_C0 = 4;
export const TENSOR_PATH_D0 = TENSOR_PATH_A0 * TENSOR_PATH_B0 + TENSOR_PATH_C0;
// The Ampere preview uses mma.sync.m16n8k16's 16×8 C/D tile across one 32-lane warp.
export const TENSOR_PATH_GENERATION_COUNT = 3;
export const TENSOR_PATH_AMPERE_OUTPUT_ROWS = 16;
export const TENSOR_PATH_AMPERE_OUTPUT_COLUMNS = 8;
export const TENSOR_PATH_AMPERE_OUTPUT_VALUES = TENSOR_PATH_AMPERE_OUTPUT_ROWS * TENSOR_PATH_AMPERE_OUTPUT_COLUMNS;
export const TENSOR_PATH_AMPERE_LANES = 32;
export const TENSOR_PATH_AMPERE_VALUES_PER_LANE = TENSOR_PATH_AMPERE_OUTPUT_VALUES / TENSOR_PATH_AMPERE_LANES;

// Chapter 47 Step 2: mma.sync.m16n8k16 distributes C/D by four-lane groups.
export const TENSOR_PATH_AMPERE_GROUP_SIZE = 4;
export const TENSOR_PATH_AMPERE_GROUP_COUNT = TENSOR_PATH_AMPERE_LANES / TENSOR_PATH_AMPERE_GROUP_SIZE;
export const TENSOR_PATH_AMPERE_LOCAL_ROWS = TENSOR_PATH_AMPERE_OUTPUT_ROWS / 2;
export const TENSOR_PATH_AMPERE_EXAMPLE_LANE = 5;
export const TENSOR_PATH_AMPERE_EXAMPLE_GROUP = Math.floor(TENSOR_PATH_AMPERE_EXAMPLE_LANE / TENSOR_PATH_AMPERE_GROUP_SIZE);
export const TENSOR_PATH_AMPERE_EXAMPLE_POSITION = TENSOR_PATH_AMPERE_EXAMPLE_LANE % TENSOR_PATH_AMPERE_GROUP_SIZE;
export const TENSOR_PATH_AMPERE_EXAMPLE_ROWS = [
  TENSOR_PATH_AMPERE_EXAMPLE_GROUP,
  TENSOR_PATH_AMPERE_EXAMPLE_GROUP + TENSOR_PATH_AMPERE_LOCAL_ROWS,
];
export const TENSOR_PATH_AMPERE_EXAMPLE_COLUMNS = [
  2 * TENSOR_PATH_AMPERE_EXAMPLE_POSITION,
  2 * TENSOR_PATH_AMPERE_EXAMPLE_POSITION + 1,
];
export const TENSOR_PATH_AMPERE_CD_LANE = (row: number, column: number) =>
  (row % TENSOR_PATH_AMPERE_LOCAL_ROWS) * TENSOR_PATH_AMPERE_GROUP_SIZE + Math.floor(column / 2);
export const TENSOR_PATH_AMPERE_EXAMPLE_COORDINATES = TENSOR_PATH_AMPERE_EXAMPLE_ROWS.flatMap((row) =>
  TENSOR_PATH_AMPERE_EXAMPLE_COLUMNS.map((column) => ({ row, column })));

if (TENSOR_PATH_D0 !== 10 || TENSOR_PATH_GENERATION_COUNT !== 3 || TENSOR_PATH_AMPERE_OUTPUT_VALUES !== 128
  || TENSOR_PATH_AMPERE_VALUES_PER_LANE !== 4 || !Number.isInteger(TENSOR_PATH_AMPERE_VALUES_PER_LANE)) {
  throw new Error('tensor-core data-path account drifted');
}

const ampereOwnerCounts = Array.from({ length: TENSOR_PATH_AMPERE_OUTPUT_ROWS * TENSOR_PATH_AMPERE_OUTPUT_COLUMNS }, (_, index) =>
  TENSOR_PATH_AMPERE_CD_LANE(Math.floor(index / TENSOR_PATH_AMPERE_OUTPUT_COLUMNS), index % TENSOR_PATH_AMPERE_OUTPUT_COLUMNS));
if (TENSOR_PATH_AMPERE_GROUP_COUNT !== 8 || TENSOR_PATH_AMPERE_EXAMPLE_GROUP !== 1
  || TENSOR_PATH_AMPERE_EXAMPLE_POSITION !== 1
  || TENSOR_PATH_AMPERE_EXAMPLE_COORDINATES.map(({ row, column }) => `(${row},${column})`).join(' ') !== '(1,2) (1,3) (9,2) (9,3)'
  || TENSOR_PATH_AMPERE_EXAMPLE_COORDINATES.some(({ row, column }) => TENSOR_PATH_AMPERE_CD_LANE(row, column) !== TENSOR_PATH_AMPERE_EXAMPLE_LANE)
  || Array.from({ length: TENSOR_PATH_AMPERE_LANES }, (_, lane) => ampereOwnerCounts.filter((owner) => owner === lane).length)
    .some((count) => count !== TENSOR_PATH_AMPERE_VALUES_PER_LANE)) {
  throw new Error('Ampere C/D fragment account drifted');
}

// Chapter 47 Step 3: the same lane's A/B input fragments and one ldmatrix.x1 distribution.
export const TENSOR_PATH_AMPERE_K_PAIR_STARTS = [
  2 * TENSOR_PATH_AMPERE_EXAMPLE_POSITION,
  2 * TENSOR_PATH_AMPERE_EXAMPLE_POSITION + TENSOR_PATH_AMPERE_LOCAL_ROWS,
];
export const TENSOR_PATH_AMPERE_A_EXAMPLE_REGISTERS = TENSOR_PATH_AMPERE_K_PAIR_STARTS.flatMap((kStart, pairIndex) =>
  TENSOR_PATH_AMPERE_EXAMPLE_ROWS.map((row, rowIndex) => ({
    register: pairIndex * 2 + rowIndex,
    row,
    columns: [kStart, kStart + 1],
  })));
export const TENSOR_PATH_AMPERE_B_EXAMPLE_REGISTERS = TENSOR_PATH_AMPERE_K_PAIR_STARTS.map((kStart, register) => ({
  register,
  n: TENSOR_PATH_AMPERE_EXAMPLE_GROUP,
  rows: [kStart, kStart + 1],
}));
export const TENSOR_PATH_AMPERE_A_EXAMPLE_COORDINATES = TENSOR_PATH_AMPERE_A_EXAMPLE_REGISTERS.flatMap(({ row, columns }) =>
  columns.map((column) => `(${row},${column})`));
export const TENSOR_PATH_AMPERE_B_EXAMPLE_COORDINATES = TENSOR_PATH_AMPERE_B_EXAMPLE_REGISTERS.flatMap(({ n, rows }) =>
  rows.map((row) => `(${row},${n})`));
export const TENSOR_PATH_LDMATRIX_X1_ADDRESS_ROW = TENSOR_PATH_AMPERE_EXAMPLE_LANE;
export const TENSOR_PATH_LDMATRIX_X1_VALUE_ROW = Math.floor(TENSOR_PATH_AMPERE_EXAMPLE_LANE / TENSOR_PATH_AMPERE_GROUP_SIZE);
export const TENSOR_PATH_LDMATRIX_X1_VALUE_COLUMNS = [
  2 * TENSOR_PATH_AMPERE_EXAMPLE_POSITION,
  2 * TENSOR_PATH_AMPERE_EXAMPLE_POSITION + 1,
];
if (TENSOR_PATH_AMPERE_A_EXAMPLE_COORDINATES.length !== 8
  || TENSOR_PATH_AMPERE_A_EXAMPLE_COORDINATES.join(' ') !== '(1,2) (1,3) (9,2) (9,3) (1,10) (1,11) (9,10) (9,11)'
  || TENSOR_PATH_AMPERE_B_EXAMPLE_COORDINATES.length !== 4
  || TENSOR_PATH_AMPERE_B_EXAMPLE_COORDINATES.join(' ') !== '(2,1) (3,1) (10,1) (11,1)'
  || TENSOR_PATH_LDMATRIX_X1_ADDRESS_ROW !== 5 || TENSOR_PATH_LDMATRIX_X1_VALUE_ROW !== 1
  || TENSOR_PATH_LDMATRIX_X1_VALUE_COLUMNS.join(',') !== '2,3') {
  throw new Error('Ampere A/B fragment or ldmatrix account drifted');
}

// Chapter 47 Step 4: four consecutive 32-thread warps execute WGMMA together.
export const WGMMA_WARPGROUP_WARPS = 4;
export const WGMMA_WARP_THREADS = 32;
export const WGMMA_WARPGROUP_THREADS = WGMMA_WARPGROUP_WARPS * WGMMA_WARP_THREADS;

if (WGMMA_WARPGROUP_THREADS !== 128) {
  throw new Error('WGMMA warpgroup account drifted');
}

// Chapter 47 Step 4: a constructed K-major Hopper descriptor traverses eight-row groups.
// The source fixes 16-byte address units, ldo=1 and 128-byte swizzling for this layout.
export const TENSOR_PATH_HOPPER_DESCRIPTOR_BITS = 64;
export const TENSOR_PATH_HOPPER_ADDRESS_UNIT_BYTES = 16;
export const TENSOR_PATH_HOPPER_GROUP_ROWS = 8;
export const TENSOR_PATH_HOPPER_ROW_BYTES = 128;
export const TENSOR_PATH_HOPPER_GROUP_BYTES = TENSOR_PATH_HOPPER_GROUP_ROWS * TENSOR_PATH_HOPPER_ROW_BYTES;
export const TENSOR_PATH_HOPPER_START_ADDRESS = 0;
export const TENSOR_PATH_HOPPER_LDO = 1;
export const TENSOR_PATH_HOPPER_SDO = TENSOR_PATH_HOPPER_GROUP_BYTES / TENSOR_PATH_HOPPER_ADDRESS_UNIT_BYTES;
export const TENSOR_PATH_HOPPER_BASE_OFFSET = 0;
export const TENSOR_PATH_HOPPER_SWIZZLE_BYTES = TENSOR_PATH_HOPPER_ROW_BYTES;
export const TENSOR_PATH_HOPPER_NEXT_GROUP_ADDRESS = TENSOR_PATH_HOPPER_START_ADDRESS + TENSOR_PATH_HOPPER_SDO * TENSOR_PATH_HOPPER_ADDRESS_UNIT_BYTES;
export const TENSOR_PATH_HOPPER_START_TEXT = `0x${TENSOR_PATH_HOPPER_START_ADDRESS.toString(16).padStart(4, '0')}`;
export const TENSOR_PATH_HOPPER_NEXT_GROUP_TEXT = `0x${TENSOR_PATH_HOPPER_NEXT_GROUP_ADDRESS.toString(16).padStart(4, '0')}`;
export const TENSOR_PATH_HOPPER_TMA_ROW = 1;
export const TENSOR_PATH_HOPPER_TMA_LOGICAL_CHUNK = TMA_SWIZZLE_LOGICAL_CHUNK;
export const TENSOR_PATH_HOPPER_TMA_SLOT = TENSOR_PATH_HOPPER_TMA_LOGICAL_CHUNK ^ (TENSOR_PATH_HOPPER_TMA_ROW % TMA_SWIZZLE_PATTERN_ROWS);
export const TENSOR_PATH_HOPPER_MISMATCH_SLOT = TENSOR_PATH_HOPPER_TMA_LOGICAL_CHUNK;
export const TENSOR_PATH_HOPPER_MISMATCH_CHUNK = TENSOR_PATH_HOPPER_MISMATCH_SLOT ^ (TENSOR_PATH_HOPPER_TMA_ROW % TMA_SWIZZLE_PATTERN_ROWS);
export const TENSOR_PATH_HOPPER_MISMATCH_B0 = 5;
export const TENSOR_PATH_HOPPER_MISMATCH_D0 = TENSOR_PATH_A0 * TENSOR_PATH_HOPPER_MISMATCH_B0 + TENSOR_PATH_C0;

if (TENSOR_PATH_HOPPER_DESCRIPTOR_BITS !== 64 || TENSOR_PATH_HOPPER_GROUP_BYTES !== 1024
  || TENSOR_PATH_HOPPER_SDO !== 64 || TENSOR_PATH_HOPPER_NEXT_GROUP_ADDRESS !== 1024
  || TENSOR_PATH_HOPPER_START_TEXT !== '0x0000' || TENSOR_PATH_HOPPER_NEXT_GROUP_TEXT !== '0x0400'
  || TENSOR_PATH_HOPPER_SWIZZLE_BYTES !== 128 || TENSOR_PATH_HOPPER_TMA_SLOT !== 2
  || TENSOR_PATH_HOPPER_MISMATCH_SLOT !== 3 || TENSOR_PATH_HOPPER_MISMATCH_CHUNK !== 2
  || TENSOR_PATH_HOPPER_MISMATCH_CHUNK === TENSOR_PATH_HOPPER_TMA_LOGICAL_CHUNK
  || TENSOR_PATH_HOPPER_MISMATCH_D0 !== 14) {
  throw new Error('Hopper matrix-descriptor account drifted');
}

// Chapter 47 Step 5: Blackwell output has one wait for the MMA and one for the register load.
export const TENSOR_PATH_BLACKWELL_MMA_WAITS = 1;
export const TENSOR_PATH_BLACKWELL_LOAD_WAITS = 1;
export const TENSOR_PATH_BLACKWELL_WAIT_COUNT = TENSOR_PATH_BLACKWELL_MMA_WAITS + TENSOR_PATH_BLACKWELL_LOAD_WAITS;

if (TENSOR_PATH_BLACKWELL_WAIT_COUNT !== 2) {
  throw new Error('Blackwell completion-wait account drifted');
}

// Chapter 47 Step 6: constructed block multipliers keep the scalar output at 10.
export const TENSOR_PATH_SFA0 = 0.5;
export const TENSOR_PATH_SFB0 = 2;
export const TENSOR_PATH_SCALED_A0 = TENSOR_PATH_A0 * TENSOR_PATH_SFA0;
export const TENSOR_PATH_SCALED_B0 = TENSOR_PATH_B0 * TENSOR_PATH_SFB0;
export const TENSOR_PATH_SCALED_D0 = TENSOR_PATH_SCALED_A0 * TENSOR_PATH_SCALED_B0 + TENSOR_PATH_C0;

if (TENSOR_PATH_SCALED_A0 !== 1 || TENSOR_PATH_SCALED_B0 !== 6
  || TENSOR_PATH_SCALED_D0 !== 10 || TENSOR_PATH_SCALED_D0 !== TENSOR_PATH_D0) {
  throw new Error('Blackwell scale-factor account drifted');
}

// Chapter 48 Step 1: two constructed K=16 slices update one TMEM output cell.
// Source mechanism: pinned chapter_tensor_cores/index.md, opening K-iteration example.
export const TCGEN05_M = 128;
export const TCGEN05_N = 16;
export const TCGEN05_K_SLICE = 16;
export const TCGEN05_OLD_D = 999;
export const TCGEN05_FIRST_A = 1;
export const TCGEN05_FIRST_B = 2;
export const TCGEN05_SECOND_A = 3;
export const TCGEN05_SECOND_B = 4;
export const TCGEN05_FIRST_PARTIAL = TCGEN05_K_SLICE * TCGEN05_FIRST_A * TCGEN05_FIRST_B;
export const TCGEN05_SECOND_PARTIAL = TCGEN05_K_SLICE * TCGEN05_SECOND_A * TCGEN05_SECOND_B;
export const TCGEN05_FINAL_D = TCGEN05_FIRST_PARTIAL + TCGEN05_SECOND_PARTIAL;

if (TCGEN05_FIRST_PARTIAL !== 32
  || TCGEN05_SECOND_PARTIAL !== 192 || TCGEN05_FINAL_D !== 224
  || TCGEN05_OLD_D + TCGEN05_FIRST_PARTIAL === TCGEN05_FINAL_D) {
  throw new Error('tcgen05 K-slice accumulation account drifted');
}

// Chapter 48 Step 2: one elected issuer and one register-load wait.
export const TCGEN05_ISSUING_THREADS = 1;
export const TCGEN05_MBARRIER_COUNT = 1;
export const TCGEN05_LD_WAITS = 1;

if (TCGEN05_ISSUING_THREADS !== 1 || TCGEN05_MBARRIER_COUNT !== 1 || TCGEN05_LD_WAITS !== 1) {
  throw new Error('tcgen05 completion-protocol account drifted');
}

// Chapter 48 Step 3: one logical cell through the four dense-A accumulator maps.
export const TCGEN05_MAP_M = 50;
export const TCGEN05_MAP_N = 11;
export const TCGEN05_MAP_ODD_M = 130;
export const TCGEN05_CG1_M64_GROUP = Math.floor(TCGEN05_MAP_M / 16);
export const TCGEN05_CG1_M64_ROW = TCGEN05_MAP_M % 16;
export const TCGEN05_CG1_M64_START = 0;
export const TCGEN05_CG1_M64_LANE = TCGEN05_CG1_M64_GROUP * 32 + TCGEN05_CG1_M64_START + TCGEN05_CG1_M64_ROW;
export const TCGEN05_CG2_M256_LOCAL = TCGEN05_MAP_M % 128;
export const TCGEN05_CG2_M256_ODD_LOCAL = TCGEN05_MAP_ODD_M % 128;
export const TCGEN05_CG2_M128_LOCAL = TCGEN05_MAP_M % 64;
export const TCGEN05_CG2_M128_N_HALF = TCGEN05_N / 2;
export const TCGEN05_CG2_M128_LANE = TCGEN05_CG2_M128_LOCAL + (TCGEN05_MAP_N >= TCGEN05_CG2_M128_N_HALF ? 64 : 0);
export const TCGEN05_CG2_M128_COL = TCGEN05_MAP_N % TCGEN05_CG2_M128_N_HALF;

if (TCGEN05_CG1_M64_GROUP !== 3 || TCGEN05_CG1_M64_ROW !== 2 || TCGEN05_CG1_M64_LANE !== 98
  || TCGEN05_CG2_M256_LOCAL !== 50 || TCGEN05_CG2_M256_ODD_LOCAL !== 2
  || TCGEN05_CG2_M128_LOCAL !== 50 || TCGEN05_CG2_M128_N_HALF !== 8
  || TCGEN05_CG2_M128_LANE !== 114 || TCGEN05_CG2_M128_COL !== 3) {
  throw new Error('tcgen05 CTA-group layout account drifted');
}

// Chapter 48 Step 4: scale factors follow the pair's M split, N sharing and four TMEM partitions.
export const TCGEN05_PAIR_M = 2 * TCGEN05_M;
export const TCGEN05_LOCAL_B_N = TCGEN05_N / 2;
export const TCGEN05_WARPX4_SIZE = 32;
export const TCGEN05_WARPX4_STARTS = [0, 32, 64, 96] as const;
export const TCGEN05_WARPX4_COUNT = TCGEN05_WARPX4_STARTS.length;

if (TCGEN05_PAIR_M !== 256 || TCGEN05_LOCAL_B_N !== 8 || TCGEN05_WARPX4_COUNT !== 4
  || TCGEN05_WARPX4_STARTS.some((start, index) => start !== index * TCGEN05_WARPX4_SIZE)
  || TCGEN05_WARPX4_STARTS[TCGEN05_WARPX4_COUNT - 1] + TCGEN05_WARPX4_SIZE !== TCGEN05_M) {
  throw new Error('tcgen05 block-scaled placement account drifted');
}

// Chapter 49 Step 1: NVFP4 shares one scale across each 16-value K block.
// Source: Awesome kernels/data_layout.md:228-246 at DATA_LAYOUT_AWESOME_COMMIT.
export const BLOCK_SCALE_K = 64;
export const BLOCK_SCALE_NVFP4_K_BLK = 16;
export const BLOCK_SCALE_SF_K = BLOCK_SCALE_K / BLOCK_SCALE_NVFP4_K_BLK;
export const BLOCK_SCALE_BLOCKS = Array.from({ length: BLOCK_SCALE_SF_K }, (_, sfk) => ({
  sfk,
  start: sfk * BLOCK_SCALE_NVFP4_K_BLK,
  end: (sfk + 1) * BLOCK_SCALE_NVFP4_K_BLK - 1,
  size: BLOCK_SCALE_NVFP4_K_BLK,
}));
export const BLOCK_SCALE_PROBES = [0, 17, 33, 63].map((k) => ({
  k,
  sfk: Math.floor(k / BLOCK_SCALE_NVFP4_K_BLK),
  remainder: k % BLOCK_SCALE_NVFP4_K_BLK,
}));

if (BLOCK_SCALE_SF_K !== 4 || BLOCK_SCALE_BLOCKS.length !== 4
  || BLOCK_SCALE_BLOCKS.some((block) => block.size !== 16 || Math.floor(block.start / 16) !== block.sfk)
  || BLOCK_SCALE_BLOCKS[0].start !== 0 || BLOCK_SCALE_BLOCKS[3].end !== BLOCK_SCALE_K - 1
  || BLOCK_SCALE_PROBES.map((probe) => probe.sfk).join(',') !== '0,1,2,3'
  || BLOCK_SCALE_PROBES.some((probe) => probe.k < BLOCK_SCALE_BLOCKS[probe.sfk].start || probe.k > BLOCK_SCALE_BLOCKS[probe.sfk].end)) {
  throw new Error('NVFP4 K-block account drifted');
}

// Chapter 49 Steps 2–3: one constructed output cell through four scaled K blocks.
// The equation is sourced; these exact real-arithmetic values are a teaching example.
export const BLOCK_SCALE_EXAMPLE = [
  { sfk: 0, aLow: 2, bLow: 1, sfa: 1, sfb: 0.5 },
  { sfk: 1, aLow: 1, bLow: 2, sfa: 0.5, sfb: 2 },
  { sfk: 2, aLow: 1, bLow: 1, sfa: 2, sfb: 1 },
  { sfk: 3, aLow: 2, bLow: 2, sfa: 0.5, sfb: 0.5 },
].map((block) => {
  const aReal = block.aLow * block.sfa;
  const bReal = block.bLow * block.sfb;
  return {
    ...block,
    aReal,
    bReal,
    unscaledContribution: BLOCK_SCALE_NVFP4_K_BLK * block.aLow * block.bLow,
    scaledContribution: BLOCK_SCALE_NVFP4_K_BLK * aReal * bReal,
  };
});
export const BLOCK_SCALE_SCALED_SUM = BLOCK_SCALE_EXAMPLE.reduce((sum, block) => sum + block.scaledContribution, 0);
export const BLOCK_SCALE_UNSCALED_SUM = BLOCK_SCALE_EXAMPLE.reduce((sum, block) => sum + block.unscaledContribution, 0);
export const BLOCK_SCALE_C = 4;
export const BLOCK_SCALE_D = BLOCK_SCALE_C + BLOCK_SCALE_SCALED_SUM;
export const BLOCK_SCALE_UNSCALED_D = BLOCK_SCALE_C + BLOCK_SCALE_UNSCALED_SUM;

if (BLOCK_SCALE_EXAMPLE.map((block) => block.scaledContribution).join(',') !== '16,32,32,16'
  || BLOCK_SCALE_EXAMPLE.map((block) => block.unscaledContribution).join(',') !== '32,32,16,64'
  || BLOCK_SCALE_SCALED_SUM !== 96 || BLOCK_SCALE_UNSCALED_SUM !== 144
  || BLOCK_SCALE_D !== 100 || BLOCK_SCALE_UNSCALED_D !== 148) {
  throw new Error('NVFP4 scaled-dot-product account drifted');
}

// Chapter 49 Step 4: the source's M=128, SF_K=4 SFA base-tile packing example.
export const BLOCK_SCALE_M = 128;
export const BLOCK_SCALE_SCALE_BYTES = 1;
export const BLOCK_SCALE_SFA_BYTES = BLOCK_SCALE_M * BLOCK_SCALE_SF_K * BLOCK_SCALE_SCALE_BYTES;
export const BLOCK_SCALE_BASE_LANES = 32;
export const BLOCK_SCALE_BASE_BITS_PER_LANE = 128;
export const BLOCK_SCALE_BASE_BYTES_PER_LANE = BLOCK_SCALE_BASE_BITS_PER_LANE / 8;
export const BLOCK_SCALE_BASE_TILE_BYTES = BLOCK_SCALE_BASE_LANES * BLOCK_SCALE_BASE_BYTES_PER_LANE;
export const BLOCK_SCALE_TCOL_BYTES = 4;
export const BLOCK_SCALE_M_GROUP_COUNT = BLOCK_SCALE_M / BLOCK_SCALE_BASE_LANES;
export const BLOCK_SCALE_PACK_GROUPS = Array.from({ length: BLOCK_SCALE_M_GROUP_COUNT }, (_, mGroup) => ({
  mGroup,
  representativeM: mGroup * BLOCK_SCALE_BASE_LANES,
  start: mGroup * BLOCK_SCALE_BASE_LANES,
  end: (mGroup + 1) * BLOCK_SCALE_BASE_LANES - 1,
  tcol: mGroup,
}));

if (BLOCK_SCALE_SFA_BYTES !== 512 || BLOCK_SCALE_BASE_BYTES_PER_LANE !== 16
  || BLOCK_SCALE_BASE_TILE_BYTES !== BLOCK_SCALE_SFA_BYTES || BLOCK_SCALE_M_GROUP_COUNT !== BLOCK_SCALE_SF_K
  || BLOCK_SCALE_BASE_LANES * BLOCK_SCALE_M_GROUP_COUNT * BLOCK_SCALE_TCOL_BYTES !== BLOCK_SCALE_BASE_TILE_BYTES
  || BLOCK_SCALE_PACK_GROUPS.some((group) => group.representativeM % BLOCK_SCALE_BASE_LANES !== 0
    || Math.floor(group.representativeM / BLOCK_SCALE_BASE_LANES) !== group.mGroup
    || group.end - group.start + 1 !== BLOCK_SCALE_BASE_LANES)) {
  throw new Error('NVFP4 base-tile packing account drifted');
}

// Chapter 49 Step 5: one SFA byte's offset inside local lane 0, before replication.
export const BLOCK_SCALE_OFFSET_SFK = 2;
export const BLOCK_SCALE_OFFSET_EXAMPLE = [0, 32, 64, 96].map((m) => {
  const localLane = m % BLOCK_SCALE_BASE_LANES;
  const mGroup = Math.floor(m / BLOCK_SCALE_BASE_LANES);
  const byte = BLOCK_SCALE_OFFSET_SFK;
  return {
    m,
    sfk: BLOCK_SCALE_OFFSET_SFK,
    localLane,
    mGroup,
    tcol: mGroup,
    byte,
    byteOffset: mGroup * BLOCK_SCALE_TCOL_BYTES + byte,
  };
});
export const BLOCK_SCALE_OFFSET_TARGET = BLOCK_SCALE_OFFSET_EXAMPLE[2];
export const BLOCK_SCALE_OFFSET_LIST = BLOCK_SCALE_OFFSET_EXAMPLE.map((row) => row.byteOffset);

if (BLOCK_SCALE_OFFSET_TARGET.m !== 64 || BLOCK_SCALE_OFFSET_TARGET.localLane !== 0
  || BLOCK_SCALE_OFFSET_TARGET.mGroup !== 2 || BLOCK_SCALE_OFFSET_TARGET.tcol !== 2
  || BLOCK_SCALE_OFFSET_TARGET.byte !== 2 || BLOCK_SCALE_OFFSET_TARGET.byteOffset !== 10
  || BLOCK_SCALE_OFFSET_LIST.join(',') !== '2,6,10,14'
  || new Set(BLOCK_SCALE_OFFSET_LIST).size !== BLOCK_SCALE_OFFSET_EXAMPLE.length
  || BLOCK_SCALE_OFFSET_EXAMPLE.some((row) => row.localLane !== 0
    || row.byteOffset !== row.tcol * BLOCK_SCALE_TCOL_BYTES + row.byte)) {
  throw new Error('NVFP4 SFA byte-offset account drifted');
}

// Chapter 49 Step 6: .warpx4 replicates the packed tile across four 32-lane TMEM partitions.
export const BLOCK_SCALE_PARTITION_SIZE = BLOCK_SCALE_BASE_LANES;
export const BLOCK_SCALE_PARTITIONS = Array.from({ length: 4 }, (_, p) => ({
  p,
  start: p * BLOCK_SCALE_PARTITION_SIZE,
  end: (p + 1) * BLOCK_SCALE_PARTITION_SIZE - 1,
  tlane: BLOCK_SCALE_OFFSET_TARGET.localLane + p * BLOCK_SCALE_PARTITION_SIZE,
  tcol: BLOCK_SCALE_OFFSET_TARGET.tcol,
  byte: BLOCK_SCALE_OFFSET_TARGET.byte,
  byteOffset: BLOCK_SCALE_OFFSET_TARGET.byteOffset,
}));
export const BLOCK_SCALE_REPLICATION_STRIDE = BLOCK_SCALE_PARTITION_SIZE;
export const BLOCK_SCALE_PHYSICAL_COPIES = BLOCK_SCALE_PARTITIONS.length;

if (BLOCK_SCALE_PHYSICAL_COPIES !== 4
  || BLOCK_SCALE_PARTITIONS.map((partition) => partition.tlane).join(',') !== '0,32,64,96'
  || BLOCK_SCALE_PARTITIONS.some((partition) => partition.start !== partition.p * BLOCK_SCALE_PARTITION_SIZE
    || partition.end - partition.start + 1 !== BLOCK_SCALE_PARTITION_SIZE
    || partition.tlane !== BLOCK_SCALE_OFFSET_TARGET.localLane + partition.p * BLOCK_SCALE_REPLICATION_STRIDE
    || partition.tcol !== BLOCK_SCALE_OFFSET_TARGET.tcol
    || partition.byte !== BLOCK_SCALE_OFFSET_TARGET.byte
    || partition.byteOffset !== BLOCK_SCALE_OFFSET_TARGET.byteOffset)
  || BLOCK_SCALE_PARTITIONS[BLOCK_SCALE_PHYSICAL_COPIES - 1].end + 1 !== BLOCK_SCALE_M) {
  throw new Error('NVFP4 .warpx4 replication account drifted');
}

// Chapter 50: one constructed encoder–decoder translation, with exact attention arithmetic.
export const CROSS_SOURCE_TOKENS = ['I', 'like', 'cats'];
export const CROSS_DECODER_PREFIX = ['<start>', '我'];
export const CROSS_NEXT_TOKEN = '喜欢';
export const CROSS_FINAL_TOKEN = '猫';
export const CROSS_DK = 2;
export const CROSS_QUERY = [Math.SQRT2, 0];
export const CROSS_KEYS = [[-1, 0], [1, 0], [0, 1]];
export const CROSS_VALUES = [[0, 2], [2, 0], [-2, 0]];
const crossDot = (a: number[], b: number[]) => a.reduce((sum, value, index) => sum + value * b[index], 0);
const crossRounded = (value: number) => Number(value.toFixed(10));
const crossSoftmax = (scores: number[]) => {
  const numerator = scores.map((score) => Math.exp(score));
  const denominator = numerator.reduce((sum, value) => sum + value, 0);
  return { numerator, denominator, weights: numerator.map((value) => value / denominator) };
};
export const CROSS_SCORES = CROSS_KEYS.map((key) => crossRounded(crossDot(CROSS_QUERY, key) / Math.sqrt(CROSS_DK)));
export const CROSS_SOFTMAX = crossSoftmax(CROSS_SCORES);
export const CROSS_CONTRIBUTIONS = CROSS_VALUES.map((value, index) => value.map((cell) => cell * CROSS_SOFTMAX.weights[index]));
export const CROSS_OUTPUT = CROSS_VALUES[0].map((_, column) => CROSS_CONTRIBUTIONS.reduce((sum, value) => sum + value[column], 0));
export const CROSS_SECOND_QUERY = [0, Math.SQRT2];
// T5 computes raw query–key dot products without the original Transformer's √d_k divisor.
export const CROSS_SECOND_SCORES = CROSS_KEYS.map((key) => crossDot(CROSS_SECOND_QUERY, key));
export const CROSS_SECOND_SOFTMAX = crossSoftmax(CROSS_SECOND_SCORES);
export const CROSS_FORMAT = (value: number) => value.toFixed(4);

if (CROSS_SOURCE_TOKENS.length !== 3 || CROSS_DECODER_PREFIX.length !== 2
  || CROSS_SCORES.join(',') !== '-1,1,0'
  || CROSS_SECOND_SCORES[0] !== 0 || CROSS_SECOND_SCORES[1] !== 0 || CROSS_SECOND_SCORES[2] !== Math.SQRT2
  || Math.abs(CROSS_SOFTMAX.weights.reduce((sum, value) => sum + value, 0) - 1) > 1e-12
  || CROSS_FORMAT(CROSS_OUTPUT[0]) !== '0.8410' || CROSS_FORMAT(CROSS_OUTPUT[1]) !== '0.1801'
  || CROSS_SOFTMAX.weights.map(CROSS_FORMAT).join(',') !== '0.0900,0.6652,0.2447'
  || CROSS_SECOND_SOFTMAX.weights.map(CROSS_FORMAT).join(',') !== '0.1636,0.1636,0.6728') {
  throw new Error('Cross-attention constructed arithmetic drifted');
}

// Chapter 51 Step 1: direct packed W4AFp8 allocation against a logical BF16 account.
export const W4AFP8_SGLANG_COMMIT = LOAD_MODEL_SGLANG_COMMIT;
export const W4AFP8_E = 2;
export const W4AFP8_H = 256;
export const W4AFP8_I = 128;
export const W4AFP8_TP = 1;
export const W4AFP8_EP = 1;
export const W4AFP8_BF16_BYTES = 2;
export const W4AFP8_CODES_PER_BYTE = 2;
export const W4AFP8_KIB = 1024;

type W4Shape = readonly [number, number, number];
const w4Values = ([a, b, c]: W4Shape) => a * b * c;

function makeW4Tensor(id: 'w13' | 'w2', logicalShape: W4Shape) {
  const packedShape: W4Shape = [logicalShape[0], logicalShape[1], logicalShape[2] / W4AFP8_CODES_PER_BYTE];
  const logicalValues = w4Values(logicalShape);
  const bf16Bytes = logicalValues * W4AFP8_BF16_BYTES;
  const packedBytes = w4Values(packedShape);
  if (packedBytes * W4AFP8_CODES_PER_BYTE !== logicalValues) throw new Error(`W4AFp8 packing drifted for ${id}`);
  return {
    id, logicalShape, packedShape, logicalValues, bf16Bytes, packedBytes,
    bf16Kib: bf16Bytes / W4AFP8_KIB,
    packedKib: packedBytes / W4AFP8_KIB,
  };
}

export const W4AFP8_TENSORS = [
  makeW4Tensor('w13', [W4AFP8_E / W4AFP8_EP, 2 * (W4AFP8_I / W4AFP8_TP), W4AFP8_H]),
  makeW4Tensor('w2', [W4AFP8_E / W4AFP8_EP, W4AFP8_H, W4AFP8_I / W4AFP8_TP]),
];
const w13 = W4AFP8_TENSORS[0];
const w2 = W4AFP8_TENSORS[1];
const bf16Bytes = w13.bf16Bytes + w2.bf16Bytes;
const packedBytes = w13.packedBytes + w2.packedBytes;
const savedBytes = bf16Bytes - packedBytes;
export const W4AFP8_TOTAL = {
  logicalValues: w13.logicalValues + w2.logicalValues,
  bf16Bytes,
  bf16Kib: bf16Bytes / W4AFP8_KIB,
  packedBytes,
  packedKib: packedBytes / W4AFP8_KIB,
  savedBytes,
  savedKib: savedBytes / W4AFP8_KIB,
  savedShare: savedBytes / bf16Bytes,
  remainingShare: packedBytes / bf16Bytes,
};

if (w13.logicalShape.join(',') !== '2,256,256' || w13.packedShape.join(',') !== '2,256,128'
  || w2.logicalShape.join(',') !== '2,256,128' || w2.packedShape.join(',') !== '2,256,64'
  || w13.bf16Bytes !== 262144 || w13.packedBytes !== 65536
  || w2.bf16Bytes !== 131072 || w2.packedBytes !== 32768
  || W4AFP8_TOTAL.logicalValues !== 196608 || W4AFP8_TOTAL.bf16Bytes !== 393216
  || W4AFP8_TOTAL.packedBytes !== 98304
  || W4AFP8_TOTAL.savedBytes !== 294912 || W4AFP8_TOTAL.bf16Kib !== 384
  || W4AFP8_TOTAL.packedKib !== 96
  || W4AFP8_TOTAL.savedKib !== 288 || W4AFP8_TOTAL.savedShare !== 0.75
  || W4AFP8_TOTAL.remainingShare !== 0.25) {
  throw new Error('W4AFp8 direct-allocation account drifted');
}

// Chapter 51 Step 2: W4AFp8Config.from_config at the pinned SGLang revision.
const w4afp8QuantMethod = 'w4afp8';
export const W4AFP8_CONFIG = {
  quantMethod: w4afp8QuantMethod,
  checkpointFp8Serialized: w4afp8QuantMethod.includes('fp8'),
  checkpointW4afp8Serialized: w4afp8QuantMethod.includes('w4afp8'),
  linearActivationScheme: 'dynamic',
  moeActivationScheme: 'static',
};

if (!W4AFP8_CONFIG.checkpointFp8Serialized || !W4AFP8_CONFIG.checkpointW4afp8Serialized
  || W4AFP8_CONFIG.linearActivationScheme !== 'dynamic' || W4AFP8_CONFIG.moeActivationScheme !== 'static') {
  throw new Error('W4AFp8 config routing drifted');
}

// Chapter 51 Step 3: shapes registered by W4AFp8MoEMethod.create_weights.
export const W4AFP8_GROUP_SIZE = 128;
export const W4AFP8_CREATE_SHAPES = {
  w13WeightScale: [w13.logicalShape[0], w13.logicalShape[1], w13.logicalShape[2] / W4AFP8_GROUP_SIZE],
  w2WeightScale: [w2.logicalShape[0], w2.logicalShape[1], w2.logicalShape[2] / W4AFP8_GROUP_SIZE],
  w13InputScale: [W4AFP8_E, 2],
  w2InputScale: [W4AFP8_E],
};

if (W4AFP8_CREATE_SHAPES.w13WeightScale.join(',') !== '2,256,2'
  || W4AFP8_CREATE_SHAPES.w2WeightScale.join(',') !== '2,256,1'
  || W4AFP8_CREATE_SHAPES.w13InputScale.join(',') !== '2,2'
  || W4AFP8_CREATE_SHAPES.w2InputScale.join(',') !== '2') {
  throw new Error('W4AFp8 create_weights shapes drifted');
}

// Chapter 51 Step 4: pinned post-load shapes and a small constructed scale fixture.
export const W4AFP8_PROCESS_SHAPES = {
  w13WeightScale: [W4AFP8_E, W4AFP8_H / W4AFP8_GROUP_SIZE, 2 * W4AFP8_I],
  w2WeightScale: [W4AFP8_E, W4AFP8_I / W4AFP8_GROUP_SIZE, W4AFP8_H],
  w13InputScale: [1],
  w2InputScale: [1],
};
export const W4AFP8_INTERLEAVE_BEFORE = [[1, 2], [3, 4]];
export const W4AFP8_INTERLEAVE_AFTER = [
  [W4AFP8_INTERLEAVE_BEFORE[0][0], W4AFP8_INTERLEAVE_BEFORE[1][0]],
  [W4AFP8_INTERLEAVE_BEFORE[0][1], W4AFP8_INTERLEAVE_BEFORE[1][1]],
];
const w13InputValues = [[0.25, 0.5], [0.75, 0.125]];
const w2InputValues = [0.5, 0.25];
export const W4AFP8_INPUT_SCALE_EXAMPLES = {
  w13: { values: w13InputValues, max: Math.max(...w13InputValues.flat()) },
  w2: { values: w2InputValues, max: Math.max(...w2InputValues) },
};

if (W4AFP8_PROCESS_SHAPES.w13WeightScale.join(',') !== '2,2,256'
  || W4AFP8_PROCESS_SHAPES.w2WeightScale.join(',') !== '2,1,256'
  || W4AFP8_INTERLEAVE_AFTER.map((row) => row.join(',')).join(';') !== '1,3;2,4'
  || W4AFP8_INPUT_SCALE_EXAMPLES.w13.max !== 0.75
  || W4AFP8_INPUT_SCALE_EXAMPLES.w2.max !== 0.5) {
  throw new Error('W4AFp8 post-load scale processing drifted');
}

// Chapter 51 Step 6: one constructed standard-MoE apply call. Only shapes and dtypes are derived.
const applyTokens = 1;
const applyTopk = 2;
const applyRows = applyTokens * applyTopk;
export const W4AFP8_APPLY_EXAMPLE = {
  tokens: applyTokens,
  topk: applyTopk,
  expertRows: applyRows,
  xPreview: [1, 0, -1],
  topkIds: [0, 1],
  topkWeights: [0.25, 0.75],
  routedScalingFactor: 1,
  inputShape: [applyTokens, W4AFP8_H],
  gateupInputShape: [applyRows, W4AFP8_H],
  c1Shape: [applyRows, 2 * W4AFP8_I],
  intermediateShape: [applyRows, W4AFP8_I],
  c2Shape: [applyRows, W4AFP8_H],
  outputShape: [applyTokens, W4AFP8_H],
};

if (W4AFP8_APPLY_EXAMPLE.expertRows !== 2
  || W4AFP8_APPLY_EXAMPLE.gateupInputShape.join(',') !== '2,256'
  || W4AFP8_APPLY_EXAMPLE.c1Shape.join(',') !== '2,256'
  || W4AFP8_APPLY_EXAMPLE.intermediateShape.join(',') !== '2,128'
  || W4AFP8_APPLY_EXAMPLE.c2Shape.join(',') !== '2,256'
  || W4AFP8_APPLY_EXAMPLE.outputShape.join(',') !== '1,256') {
  throw new Error('W4AFp8 apply shape derivation drifted');
}

// Chapter 52: a new constructed two-token standard-CUDA routing example.
const groupedTokens = 2;
const groupedTopk = 2;
const groupedRouteIds = [0, 1];
const groupedTopkIds = [groupedRouteIds, [...groupedRouteIds].reverse()];
const groupedTopkWeights = [[0.25, 0.75], [0.5, 0.5]];
const groupedRoutes = groupedTopkIds.flatMap((experts, token) => experts.map((expert, slot) => ({
  id: token * groupedTopk + slot, token, slot, expert,
  weight: groupedTopkWeights[token][slot],
})));
const groupedCounts = groupedRouteIds.map((expert) => groupedRoutes.filter((route) => route.expert === expert).length);
const groupedOffsets = [0];
groupedCounts.forEach((count, expert) => groupedOffsets.push(groupedOffsets[expert] + count));
const groupedStarts = groupedOffsets.slice(0, -1);
const groupedGemmStarts = [
  { gemm: 1, k: W4AFP8_H, n: 2 * W4AFP8_I },
  { gemm: 2, k: W4AFP8_I, n: W4AFP8_H },
].map(({ gemm, k, n }) => ({
  gemm, k, n,
  activation: groupedStarts.map((offset) => offset * k),
  weight: groupedRouteIds.map((expert) => expert * k * n / 2),
  output: groupedStarts.map((offset) => offset * n),
}));
// One valid constructed cursor-acquisition trace. The pinned atomic cursor does not promise this order.
const groupedPackedRouteIds = [0, 3, 1, 2];
const groupedCMap = Array(groupedRoutes.length).fill(-1);
groupedPackedRouteIds.forEach((route, row) => { groupedCMap[route] = row; });
const groupedC2First = [8, 4, 0, 2];
const groupedRoutedScalingFactor = 1;
const groupedOutputFirst = groupedTopkIds.map((_, token) => groupedRoutedScalingFactor * groupedTopkWeights[token].reduce((sum, weight, slot) => {
  const route = token * groupedTopk + slot;
  return sum + weight * groupedC2First[groupedCMap[route]];
}, 0));

export const W4AFP8_GROUPED = {
  experts: W4AFP8_E,
  tokens: groupedTokens,
  topk: groupedTopk,
  hidden: W4AFP8_H,
  intermediate: W4AFP8_I,
  routeCapacity: groupedTokens * groupedTopk,
  routes: groupedRoutes,
  topkIds: groupedTopkIds,
  topkWeights: groupedTopkWeights,
  counts: groupedCounts,
  offsets: groupedOffsets,
  starts: groupedStarts,
  gemmStarts: groupedGemmStarts,
  packedRouteIds: groupedPackedRouteIds,
  packedRows: groupedPackedRouteIds.map((route) => groupedRoutes[route]),
  cMap: groupedCMap,
  problemSizes1: groupedCounts.map((count) => [2 * W4AFP8_I, count, W4AFP8_H]),
  problemSizes2: groupedCounts.map((count) => [W4AFP8_H, count, W4AFP8_I]),
  strides: [
    { id: 'a1', names: 'a_strides1 = b_strides1', fill: W4AFP8_H, role: 'first GEMM input + weight', roleZh: '第一次 GEMM 的输入 + 权重' },
    { id: 'c1', names: 'c_strides1 = s_strides13', fill: 2 * W4AFP8_I, role: 'first GEMM output + scale', roleZh: '第一次 GEMM 的输出 + scale' },
    { id: 'a2', names: 'a_strides2 = b_strides2', fill: W4AFP8_I, role: 'second GEMM input + weight', roleZh: '第二次 GEMM 的输入 + 权重' },
    { id: 'c2', names: 'c_strides2 = s_strides2', fill: W4AFP8_H, role: 'second GEMM output + scale', roleZh: '第二次 GEMM 的输出 + scale' },
  ],
  c2First: groupedC2First,
  routedScalingFactor: groupedRoutedScalingFactor,
  outputFirst: groupedOutputFirst,
  outputShape: [groupedTokens, W4AFP8_H],
};

if (W4AFP8_GROUPED.routeCapacity !== 4 || W4AFP8_GROUPED.counts.join(',') !== '2,2'
  || W4AFP8_GROUPED.offsets.join(',') !== '0,2,4' || W4AFP8_GROUPED.cMap.join(',') !== '0,2,3,1'
  || W4AFP8_GROUPED.problemSizes1.map((row) => row.join(',')).join(';') !== '256,2,256;256,2,256'
  || W4AFP8_GROUPED.problemSizes2.map((row) => row.join(',')).join(';') !== '256,2,128;256,2,128'
  || W4AFP8_GROUPED.gemmStarts.map((start) => `${start.activation.join(',')};${start.weight.join(',')};${start.output.join(',')}`).join('|')
    !== '0,512;0,32768;0,512|0,256;0,16384;0,512'
  || W4AFP8_GROUPED.outputFirst.join(',') !== '2,3') {
  throw new Error('W4AFp8 grouped-GEMM metadata drifted');
}

// Chapter 53 Step 1: article-reported Phi-4-mini GPU memory, not a local benchmark.
export const BNB_MEMORY_AXIS_GB = 8;
export const BNB_ORIGINAL_MEMORY_GB = 7.27;
export const BNB_4BIT_MEMORY_GB = 2.86;
export const BNB_SAVED_MEMORY_GB = Number((BNB_ORIGINAL_MEMORY_GB - BNB_4BIT_MEMORY_GB).toFixed(2));
export const BNB_SAVED_MEMORY_SHARE = BNB_SAVED_MEMORY_GB / BNB_ORIGINAL_MEMORY_GB;
export const BNB_SAVED_MEMORY_PERCENT = Math.round(BNB_SAVED_MEMORY_SHARE * 100);

if (BNB_SAVED_MEMORY_GB !== 4.41 || BNB_SAVED_MEMORY_PERCENT !== 61) {
  throw new Error('BitsAndBytes memory comparison drifted');
}

// Chapter 53 Step 2: fields declared by the pinned Phi-4-mini BNB checkpoint.
export const BNB_CHECKPOINT_CONFIG = {
  quantMethod: 'bitsandbytes',
  loadIn4bit: true,
  loadIn8bit: false,
  skipModules: ['lm_head', 'multi_modal_projector', 'merger', 'modality_projection'],
};

if (BNB_CHECKPOINT_CONFIG.quantMethod !== 'bitsandbytes'
  || !BNB_CHECKPOINT_CONFIG.loadIn4bit || BNB_CHECKPOINT_CONFIG.loadIn8bit) {
  throw new Error('BitsAndBytes checkpoint config drifted');
}

// Chapter 53 Step 3: a constructed 8 × 8 layer using the checkpoint's BF16 parameter type.
export const BNB_SLOT_INPUT_SIZE = 8;
export const BNB_SLOT_OUTPUT_SIZE = 8;
export const BNB_SLOT_PARAMS_DTYPE = 'bfloat16';
export const BNB_SLOT_PARAMS_BITS = 16;
export const BNB_SLOT_UINT8_BITS = 8;
export const BNB_SLOT_QUANT_RATIO = BNB_SLOT_PARAMS_BITS / BNB_SLOT_UINT8_BITS;
export const BNB_SLOT_TOTAL_SIZE = BNB_SLOT_INPUT_SIZE * BNB_SLOT_OUTPUT_SIZE;
export const BNB_SLOT_ROWS = BNB_SLOT_TOTAL_SIZE / BNB_SLOT_QUANT_RATIO;
export const BNB_SLOT_BYTES = BNB_SLOT_ROWS;

if (BNB_SLOT_QUANT_RATIO !== 2 || BNB_SLOT_TOTAL_SIZE !== 64
  || BNB_SLOT_TOTAL_SIZE % BNB_SLOT_QUANT_RATIO !== 0
  || BNB_SLOT_ROWS !== 32 || BNB_SLOT_BYTES !== 32) {
  throw new Error('BitsAndBytes uint8 slot example drifted');
}

// Chapter 53 Step 4: synthetic stored fields for deserialization arithmetic, not quantizer output.
export const BNB_METADATA_STORED = {
  shape: [BNB_SLOT_INPUT_SIZE, BNB_SLOT_OUTPUT_SIZE],
  quantType: 'nf4',
  dtype: 'bfloat16',
  nestedDtype: 'float32',
  absmaxCode: 127,
  nestedMapValue: 0,
  nestedAbsmax: 1,
  nestedOffset: 2,
  blockSize: BNB_SLOT_TOTAL_SIZE,
  nestedBlockSize: 256,
  nf4Codes: [0, 15],
  nf4Values: [-1, 1],
};
export const BNB_METADATA_RESTORED_SCALE = BNB_METADATA_STORED.nestedMapValue * BNB_METADATA_STORED.nestedAbsmax
  + BNB_METADATA_STORED.nestedOffset;
export const BNB_METADATA_EXAMPLE = {
  ...BNB_METADATA_STORED,
  restoredScale: BNB_METADATA_RESTORED_SCALE,
  restoredValues: BNB_METADATA_STORED.nf4Values.map((value) => value * BNB_METADATA_RESTORED_SCALE),
};

if (BNB_METADATA_EXAMPLE.shape.join(',') !== '8,8' || BNB_METADATA_EXAMPLE.quantType !== 'nf4'
  || BNB_METADATA_EXAMPLE.dtype !== 'bfloat16' || BNB_METADATA_EXAMPLE.nestedDtype !== 'float32'
  || BNB_METADATA_EXAMPLE.blockSize !== 64
  || BNB_METADATA_EXAMPLE.nestedBlockSize !== 256 || BNB_METADATA_EXAMPLE.restoredScale !== 2
  || BNB_METADATA_EXAMPLE.restoredValues.join(',') !== '-2,2') {
  throw new Error('BitsAndBytes metadata example drifted');
}

// Chapter 53 Step 5: a complete constructed apply example, not a kernel result.
const bnbApplyCodes = Array(BNB_SLOT_TOTAL_SIZE).fill(7);
bnbApplyCodes[0] = BNB_METADATA_STORED.nf4Codes[0];
bnbApplyCodes[1] = BNB_METADATA_STORED.nf4Codes[1];
const bnbApplyLookup = new Map([
  [BNB_METADATA_STORED.nf4Codes[0], BNB_METADATA_STORED.nf4Values[0]],
  [7, 0],
  [BNB_METADATA_STORED.nf4Codes[1], BNB_METADATA_STORED.nf4Values[1]],
]);
const bnbApplyWeights = bnbApplyCodes.map((code) => {
  const value = bnbApplyLookup.get(code);
  if (value === undefined) throw new Error(`Missing constructed NF4 code ${code}`);
  return value * BNB_METADATA_RESTORED_SCALE;
});
const bnbApplyInput = [1, 2, 0, 0, 0, 0, 0, 0];
const bnbApplyOutput = Array.from({ length: BNB_SLOT_OUTPUT_SIZE }, (_, row) =>
  bnbApplyInput.reduce((sum, input, column) => sum + input * bnbApplyWeights[row * BNB_SLOT_INPUT_SIZE + column], 0));
const bnbApplyPackedRows = BNB_METADATA_EXAMPLE.shape.reduce((product, size) => product * size, 1) / BNB_SLOT_QUANT_RATIO;

export const BNB_APPLY_EXAMPLE = {
  input: bnbApplyInput,
  codes: bnbApplyCodes,
  zeroCode: 7,
  weights: bnbApplyWeights,
  output: bnbApplyOutput,
  packedRows: bnbApplyPackedRows,
  shardOffsets: [0, bnbApplyPackedRows],
  outputSize: BNB_METADATA_EXAMPLE.shape[0],
  outputStart: 0,
  outputEnd: BNB_METADATA_EXAMPLE.shape[0],
  blockSize: BNB_METADATA_EXAMPLE.blockSize,
  inputDtype: 'bfloat16',
  outputDtype: 'bfloat16',
  bias: false,
};

if (BNB_APPLY_EXAMPLE.packedRows !== 32 || BNB_APPLY_EXAMPLE.shardOffsets.join(',') !== '0,32'
  || BNB_APPLY_EXAMPLE.outputSize !== 8 || BNB_APPLY_EXAMPLE.input.length !== 8
  || BNB_APPLY_EXAMPLE.input.length % BNB_APPLY_EXAMPLE.blockSize === 0
  || BNB_APPLY_EXAMPLE.weights.slice(0, 8).join(',') !== '-2,2,0,0,0,0,0,0'
  || BNB_APPLY_EXAMPLE.weights.slice(8).some((value) => value !== 0)
  || BNB_APPLY_EXAMPLE.output.join(',') !== '2,0,0,0,0,0,0,0') {
  throw new Error('BitsAndBytes apply example drifted');
}

// Chapter 53 Step 6: pinned component and cumulative-prefix matching for skipped LinearBase layers.
export const BNB_SKIP_MODULES = BNB_CHECKPOINT_CONFIG.skipModules;
const bnbSkipRouteInputs = [
  { id: 'ordinary', prefix: 'model.layers.0.mlp.down_proj' },
  { id: 'near-name', prefix: 'model.lm_head_extra' },
  { id: 'head', prefix: 'lm_head' },
  { id: 'merger', prefix: 'model.merger' },
  { id: 'projector', prefix: 'vision.multi_modal_projector' },
  { id: 'modality', prefix: 'model.modality_projection' },
];
export const BNB_SKIP_ROUTES = bnbSkipRouteInputs.map((route) => {
  const components = route.prefix.split('.');
  const cumulativePrefixes = components.map((_, index) => components.slice(0, index + 1).join('.'));
  const componentMatches = BNB_SKIP_MODULES.filter((name) => components.includes(name));
  const prefixMatches = BNB_SKIP_MODULES.filter((name) => cumulativePrefixes.includes(name));
  const skipped = componentMatches.length > 0 || prefixMatches.length > 0;
  return {
    ...route,
    componentMatches,
    prefixMatches,
    skipped,
    method: skipped ? 'UnquantizedLinearMethod' : 'BitsAndBytesLinearMethod',
  };
});

export const BNB_SKIP_EXAMPLE = {
  shape: [BNB_SLOT_OUTPUT_SIZE, BNB_SLOT_INPUT_SIZE],
  paramsDtype: BNB_SLOT_PARAMS_DTYPE,
  bytesPerValue: BNB_SLOT_PARAMS_BITS / 8,
  weightBytes: BNB_SLOT_TOTAL_SIZE * (BNB_SLOT_PARAMS_BITS / 8),
  packedShape: [BNB_SLOT_ROWS, 1],
  packedBytes: BNB_SLOT_BYTES,
};

if (BNB_SKIP_ROUTES.map((route) => route.method).join(',')
    !== 'BitsAndBytesLinearMethod,BitsAndBytesLinearMethod,UnquantizedLinearMethod,UnquantizedLinearMethod,UnquantizedLinearMethod,UnquantizedLinearMethod'
  || BNB_SKIP_ROUTES[1].componentMatches.length !== 0 || BNB_SKIP_ROUTES[1].prefixMatches.length !== 0
  || BNB_SKIP_ROUTES[2].componentMatches.join(',') !== 'lm_head'
  || BNB_SKIP_ROUTES[3].componentMatches.join(',') !== 'merger' || BNB_SKIP_ROUTES[3].prefixMatches.length !== 0
  || BNB_SKIP_EXAMPLE.weightBytes !== 128 || BNB_SKIP_EXAMPLE.packedBytes !== 32) {
  throw new Error(`BitsAndBytes skip-layer example drifted: ${JSON.stringify(BNB_SKIP_ROUTES)} ${JSON.stringify(BNB_SKIP_EXAMPLE)}`);
}

// Chapter 54 Step 1: article-reported memory and the pinned dynamic checkpoint's skip list.
export const UNSLOTH_DYNAMIC_MEMORY_GB = 3.17;
export const UNSLOTH_DYNAMIC_EXTRA_GB = Number((UNSLOTH_DYNAMIC_MEMORY_GB - BNB_4BIT_MEMORY_GB).toFixed(2));
export const UNSLOTH_DYNAMIC_SAVED_GB = Number((BNB_ORIGINAL_MEMORY_GB - UNSLOTH_DYNAMIC_MEMORY_GB).toFixed(2));
export const UNSLOTH_DYNAMIC_SAVED_SHARE = UNSLOTH_DYNAMIC_SAVED_GB / BNB_ORIGINAL_MEMORY_GB;
export const UNSLOTH_DYNAMIC_SAVED_PERCENT = Math.round(UNSLOTH_DYNAMIC_SAVED_SHARE * 100);
export const UNSLOTH_DYNAMIC_EXTRA_SKIP_MODULES = ['model.layers.1.mlp', 'model.layers.3.mlp', 'model.layers.30.mlp'];
export const UNSLOTH_DYNAMIC_SKIP_MODULES = [...BNB_SKIP_MODULES, ...UNSLOTH_DYNAMIC_EXTRA_SKIP_MODULES];

if (UNSLOTH_DYNAMIC_EXTRA_GB !== 0.31 || UNSLOTH_DYNAMIC_SAVED_GB !== 4.10
  || UNSLOTH_DYNAMIC_SAVED_PERCENT !== 56 || UNSLOTH_DYNAMIC_SKIP_MODULES.length !== 7
  || UNSLOTH_DYNAMIC_EXTRA_SKIP_MODULES.some((name) => !name.endsWith('.mlp'))) {
  throw new Error('Unsloth dynamic memory or skip-list example drifted');
}

// Chapter 54 Step 2: a constructed prejoined gate_up tensor for source-level offset arithmetic.
const gateUpOutputSizes = [4, 4];
const gateUpInputSize = 4;
const gateUpOutputSize = gateUpOutputSizes.reduce((sum, size) => sum + size, 0);
const gateUpPackFactor = BNB_SLOT_QUANT_RATIO;
const gateUpLogicalValues = gateUpOutputSize * gateUpInputSize;
const gateUpPackedRows = gateUpLogicalValues / gateUpPackFactor;
let gateUpLogicalOffset = 0;
const gateUpSlices = gateUpOutputSizes.map((logicalSize, index) => {
  const logicalOffset = gateUpLogicalOffset;
  gateUpLogicalOffset += logicalSize;
  return {
    id: index === 0 ? 'gate' : 'up',
    logicalOffset,
    logicalSize,
    packedOffset: logicalOffset * gateUpPackedRows / gateUpOutputSize,
    packedSize: logicalSize * gateUpPackedRows / gateUpOutputSize,
  };
});

export const UNSLOTH_GATE_UP_EXAMPLE = {
  shape: [gateUpOutputSize, gateUpInputSize],
  outputSizes: gateUpOutputSizes,
  outputSize: gateUpOutputSize,
  inputSize: gateUpInputSize,
  packFactor: gateUpPackFactor,
  logicalValues: gateUpLogicalValues,
  packedRows: gateUpPackedRows,
  packedRowsPerLogicalRow: gateUpPackedRows / gateUpOutputSize,
  quantStateCount: 1,
  bnbShardOffsets: [0, gateUpPackedRows],
  slices: gateUpSlices,
  oldSlices: gateUpSlices.map((slice) => ({
    ...slice,
    packedOffset: slice.logicalOffset,
    packedSize: slice.logicalSize,
  })),
};

if (UNSLOTH_GATE_UP_EXAMPLE.shape.join(',') !== '8,4'
  || UNSLOTH_GATE_UP_EXAMPLE.logicalValues !== 32
  || UNSLOTH_GATE_UP_EXAMPLE.packedRows !== 16
  || UNSLOTH_GATE_UP_EXAMPLE.packedRowsPerLogicalRow !== 2
  || UNSLOTH_GATE_UP_EXAMPLE.slices.map((slice) => `${slice.id}:${slice.packedOffset}:${slice.packedSize}`).join(',')
    !== 'gate:0:8,up:8:8'
  || UNSLOTH_GATE_UP_EXAMPLE.oldSlices.map((slice) => `${slice.id}:${slice.packedOffset}:${slice.packedSize}`).join(',')
    !== 'gate:0:4,up:4:4'
  || UNSLOTH_GATE_UP_EXAMPLE.oldSlices[1].packedOffset >= UNSLOTH_GATE_UP_EXAMPLE.slices[0].packedSize
  || UNSLOTH_GATE_UP_EXAMPLE.bnbShardOffsets.join(',') !== '0,16') {
  throw new Error('Unsloth prejoined gate_up offset example drifted');
}

// Chapter 54 Step 3: public Gemma-3 checkpoint metadata and the pinned loader's name mappings.
const gemmaVisionWidth = 1152;
const gemmaVisionLayers = 27;
const gemmaAttentionPrefix = 'vision_tower.vision_model.encoder.layers.0.self_attn';
export const UNSLOTH_GEMMA_VISION = {
  checkpoint: 'unsloth/gemma-3-4b-it-unsloth-bnb-4bit',
  revision: '316726ca0bd24aa323bfaf86e8a379ee1176d1fe',
  attentionPrefix: gemmaAttentionPrefix,
  outProjSource: `${gemmaAttentionPrefix}.out_proj.weight`,
  projDestination: `${gemmaAttentionPrefix}.proj.weight`,
  weightShape: [gemmaVisionWidth, gemmaVisionWidth],
  qkvShape: [3 * gemmaVisionWidth, gemmaVisionWidth],
  dtype: 'BF16',
  visionLayers: gemmaVisionLayers,
  selfAttnSkipPrefixes: gemmaVisionLayers,
  mlpSkipPrefixes: gemmaVisionLayers,
  visionSkipPrefixes: 2 * gemmaVisionLayers,
  quantMethod: 'UnquantizedLinearMethod',
  towerClass: 'SiglipVisionModel',
  consumer: 'VisionAttention',
};

if (UNSLOTH_GEMMA_VISION.weightShape.join(',') !== '1152,1152'
  || UNSLOTH_GEMMA_VISION.qkvShape.join(',') !== '3456,1152'
  || UNSLOTH_GEMMA_VISION.visionSkipPrefixes !== 54
  || UNSLOTH_GEMMA_VISION.selfAttnSkipPrefixes + UNSLOTH_GEMMA_VISION.mlpSkipPrefixes
    !== UNSLOTH_GEMMA_VISION.visionSkipPrefixes
  || !UNSLOTH_GEMMA_VISION.outProjSource.endsWith('.self_attn.out_proj.weight')
  || !UNSLOTH_GEMMA_VISION.projDestination.endsWith('.self_attn.proj.weight')) {
  throw new Error('Unsloth Gemma-3 vision-loading example drifted');
}

// Chapter 54 Step 4: the article's speed table and dynamic-minus-original comparisons.
const unslothSpeedVariants = [
  { id: 'original', label: 'original', labelZh: '未量化', phone: 'orig', phoneZh: '原版' },
  { id: 'bnb', label: 'BNB 4-bit', labelZh: 'BNB 4-bit', phone: 'BNB', phoneZh: 'BNB' },
  { id: 'dynamic', label: 'dynamic', labelZh: '动态版', phone: 'dyn', phoneZh: '动态' },
];
const unslothSpeedRows = [
  {
    id: 'phi', model: 'Phi-4-mini', decodeAt: 1, deltaAt: 2, overallAt: 5, overallDeltaAt: 7,
    values: [
      { decodeThroughput: 123.36, latencyMs: 8.11, overallThroughput: 5495, mmlu: 0.658 },
      { decodeThroughput: 135.79, latencyMs: 7.36, overallThroughput: 5378, mmlu: 0.611 },
      { decodeThroughput: 134.70, latencyMs: 7.42, overallThroughput: 5375, mmlu: 0.641 },
    ],
  },
  {
    id: 'gemma', model: 'Gemma-3-4b', decodeAt: 3, deltaAt: 4, overallAt: 6, overallDeltaAt: 8,
    values: [
      { decodeThroughput: 77.81, latencyMs: 12.85, overallThroughput: 3816, mmlu: 0.581 },
      { decodeThroughput: 77.72, latencyMs: 12.87, overallThroughput: 3526, mmlu: 0.558 },
      { decodeThroughput: 76.92, latencyMs: 13.00, overallThroughput: 3538, mmlu: 0.564 },
    ],
  },
];

export const UNSLOTH_SPEED_EXAMPLES = unslothSpeedRows.map((row) => {
  const original = row.values[0];
  const dynamic = row.values[2];
  const latencyDeltaMs = Number((dynamic.latencyMs - original.latencyMs).toFixed(2));
  const decodeDelta = Number((dynamic.decodeThroughput - original.decodeThroughput).toFixed(2));
  const overallDelta = dynamic.overallThroughput - original.overallThroughput;
  return {
    ...row,
    variants: unslothSpeedVariants.map((variant, index) => ({ ...variant, ...row.values[index] })),
    latencyDeltaMs,
    latencyDeltaPercent: Number((latencyDeltaMs / original.latencyMs * 100).toFixed(2)),
    decodeDelta,
    overallDelta,
    overallDeltaPercent: Number((overallDelta / original.overallThroughput * 100).toFixed(2)),
    dynamicLatencyFromThroughput: Number((1000 / dynamic.decodeThroughput).toFixed(2)),
  };
});

if (UNSLOTH_SPEED_EXAMPLES[0].latencyDeltaMs !== -0.69
  || UNSLOTH_SPEED_EXAMPLES[0].decodeDelta !== 11.34
  || UNSLOTH_SPEED_EXAMPLES[0].overallDelta !== -120
  || UNSLOTH_SPEED_EXAMPLES[0].overallDeltaPercent !== -2.18
  || UNSLOTH_SPEED_EXAMPLES[0].dynamicLatencyFromThroughput !== 7.42
  || UNSLOTH_SPEED_EXAMPLES[1].latencyDeltaMs !== 0.15
  || UNSLOTH_SPEED_EXAMPLES[1].decodeDelta !== -0.89
  || UNSLOTH_SPEED_EXAMPLES[1].overallDelta !== -278
  || UNSLOTH_SPEED_EXAMPLES[1].overallDeltaPercent !== -7.29
  || UNSLOTH_SPEED_EXAMPLES[1].dynamicLatencyFromThroughput !== 13
  || UNSLOTH_SPEED_EXAMPLES.some((row) => row.variants.some((variant) =>
    Number((1000 / variant.decodeThroughput).toFixed(2)) !== variant.latencyMs))) {
  throw new Error('Unsloth speed-table comparison drifted');
}

// Chapter 54 Step 5: the same article rows' MMLU scores and dynamic-minus-baseline comparisons.
export const UNSLOTH_ACCURACY_AXIS = { min: 0.50, max: 0.70 };
export const UNSLOTH_ACCURACY_EXAMPLES = UNSLOTH_SPEED_EXAMPLES.map((row, index) => {
  const original = row.variants[0].mmlu;
  const bnb = row.variants[1].mmlu;
  const dynamic = row.variants[2].mmlu;
  return {
    id: row.id,
    model: row.model,
    variants: row.variants,
    scoreAt: index === 0 ? 1 : 2,
    originalDeltaAt: index === 0 ? 3 : 4,
    bnbDeltaAt: index === 0 ? 5 : 6,
    dynamicOriginalDelta: Number((dynamic - original).toFixed(3)),
    dynamicBnbDelta: Number((dynamic - bnb).toFixed(3)),
  };
});

if (UNSLOTH_ACCURACY_EXAMPLES[0].dynamicOriginalDelta !== -0.017
  || UNSLOTH_ACCURACY_EXAMPLES[0].dynamicBnbDelta !== 0.030
  || UNSLOTH_ACCURACY_EXAMPLES[1].dynamicOriginalDelta !== -0.017
  || UNSLOTH_ACCURACY_EXAMPLES[1].dynamicBnbDelta !== 0.006
  || UNSLOTH_ACCURACY_EXAMPLES.some((row) =>
    !(row.variants[0].mmlu > row.variants[2].mmlu && row.variants[2].mmlu > row.variants[1].mmlu))) {
  throw new Error('Unsloth MMLU comparison drifted');
}
