import { BYTES, HEAD_DIM, OMNI_KB_PER_TOKEN, OMNI_KV_HEADS, OMNI_LAYERS, OMNI_PARAMS_B } from '../numbers.ts';

// examples/configs/qwen3_omni_colocated_h100_bf16.yaml on sglang-omni origin/main.
export const COLOCATED_STAGE_SHARES = [
  { name: 'image_encoder', percent: 2 },
  { name: 'audio_encoder', percent: 2 },
  { name: 'thinker', percent: 78 },
  { name: 'talker_ar', percent: 10 },
  { name: 'code2wav', percent: 2 },
] as const;
export const COLOCATED_USED_PERCENT = COLOCATED_STAGE_SHARES.reduce((sum, stage) => sum + stage.percent, 0);
export const COLOCATED_FREE_PERCENT = 100 - COLOCATED_USED_PERCENT;
export const QWEN_THINKER_ENCODER_RESERVE_PERCENT = 5;
export const QWEN_THINKER_EFFECTIVE_AR_PERCENT = COLOCATED_STAGE_SHARES.find((stage) => stage.name === 'thinker')!.percent - QWEN_THINKER_ENCODER_RESERVE_PERCENT;

// Checkpoint precision scopes; these bits do not define a component's total memory.
export const QWEN_BF16_BITS_PER_WEIGHT = 16;
export const QWEN_FP8_BITS_PER_WEIGHT = 8;
export const QWEN_INT4_BITS_PER_WEIGHT = 4;
export const QWEN_INT4_GROUP_SIZE = 128;

// Learning SGLang Ch. 19 Step 4's constructed video-test lower bound, derived here for Omni Step 5.
export const QWEN_VIDEO_TEST_CARD_GB = 80;
export const QWEN_VIDEO_TEST_THINKER_PARAMS_B = OMNI_PARAMS_B.thinker;
export const QWEN_VIDEO_TEST_WEIGHT_BYTES = BYTES;
export const QWEN_VIDEO_TEST_THINKER_WEIGHT_GB = QWEN_VIDEO_TEST_THINKER_PARAMS_B * QWEN_VIDEO_TEST_WEIGHT_BYTES;
export const QWEN_VIDEO_TEST_MAX_TOKENS = 32768;
export const QWEN_VIDEO_TEST_CURRENT_MAX_TOKENS = 65536;
export const QWEN_VIDEO_TEST_KV_LAYERS = OMNI_LAYERS;
export const QWEN_VIDEO_TEST_KV_HEADS = OMNI_KV_HEADS;
export const QWEN_VIDEO_TEST_KV_HEAD_DIM = HEAD_DIM;
export const QWEN_VIDEO_TEST_KV_LAYOUT_BYTES_PER_TOKEN = OMNI_KB_PER_TOKEN * 1024;
// Ch. 19's 96 KB shorthand becomes a decimal-KB lower-bound rate here; the exact layout above is larger.
export const QWEN_VIDEO_TEST_KV_KB_PER_TOKEN = Math.floor(OMNI_KB_PER_TOKEN);
export const QWEN_VIDEO_TEST_KB_PER_GB = 1e6;
export const QWEN_VIDEO_TEST_KV_GB = QWEN_VIDEO_TEST_MAX_TOKENS * QWEN_VIDEO_TEST_KV_KB_PER_TOKEN / QWEN_VIDEO_TEST_KB_PER_GB;
export const QWEN_VIDEO_TEST_CURRENT_KV_GB = QWEN_VIDEO_TEST_CURRENT_MAX_TOKENS * QWEN_VIDEO_TEST_KV_KB_PER_TOKEN / QWEN_VIDEO_TEST_KB_PER_GB;
export const QWEN_VIDEO_TEST_ENCODER_RESERVE_GB = QWEN_THINKER_ENCODER_RESERVE_PERCENT / 100 * QWEN_VIDEO_TEST_CARD_GB;
export const QWEN_VIDEO_TEST_OTHER_STAGES_GB = COLOCATED_STAGE_SHARES.filter((stage) => stage.name !== 'thinker' && stage.name !== 'talker_ar').reduce((sum, stage) => sum + stage.percent, 0) / 100 * QWEN_VIDEO_TEST_CARD_GB;
export const QWEN_VIDEO_TEST_HELD_BACK_GB = COLOCATED_FREE_PERCENT / 100 * QWEN_VIDEO_TEST_CARD_GB;
export const QWEN_VIDEO_TEST_TALKER_GB = COLOCATED_STAGE_SHARES.find((stage) => stage.name === 'talker_ar')!.percent / 100 * QWEN_VIDEO_TEST_CARD_GB;
export const QWEN_VIDEO_TEST_BEFORE_KV_GB = QWEN_VIDEO_TEST_THINKER_WEIGHT_GB + QWEN_VIDEO_TEST_ENCODER_RESERVE_GB + QWEN_VIDEO_TEST_OTHER_STAGES_GB + QWEN_VIDEO_TEST_HELD_BACK_GB + QWEN_VIDEO_TEST_TALKER_GB;
export const QWEN_VIDEO_TEST_TOTAL_GB = QWEN_VIDEO_TEST_BEFORE_KV_GB + QWEN_VIDEO_TEST_KV_GB;
export const QWEN_VIDEO_TEST_OVERFLOW_GB = QWEN_VIDEO_TEST_TOTAL_GB - QWEN_VIDEO_TEST_CARD_GB;
export const QWEN_VIDEO_TEST_WITHOUT_TALKER_GB = QWEN_VIDEO_TEST_TOTAL_GB - QWEN_VIDEO_TEST_TALKER_GB;
export const QWEN_VIDEO_TEST_CURRENT_TOTAL_GB = QWEN_VIDEO_TEST_BEFORE_KV_GB + QWEN_VIDEO_TEST_CURRENT_KV_GB;
export const QWEN_VIDEO_TEST_CURRENT_OVERFLOW_GB = QWEN_VIDEO_TEST_CURRENT_TOTAL_GB - QWEN_VIDEO_TEST_CARD_GB;
export const QWEN_VIDEO_TEST_CURRENT_WITHOUT_TALKER_GB = QWEN_VIDEO_TEST_CURRENT_TOTAL_GB - QWEN_VIDEO_TEST_TALKER_GB;
export const QWEN_VIDEO_TEST_KV_REDUCTION_GB = QWEN_VIDEO_TEST_CURRENT_KV_GB - QWEN_VIDEO_TEST_KV_GB;
export const QWEN_VIDEO_TEST_FIXED_FREE_GB = QWEN_VIDEO_TEST_CARD_GB - QWEN_VIDEO_TEST_WITHOUT_TALKER_GB;

// COLOCATED_SPEECH_PROCESSES in sglang_omni/models/qwen3_omni/config.py.
export const COLOCATED_PROCESS_GROUPS = [
  { name: 'preprocessing', stages: ['preprocessing'], device: 'CPU' },
  { name: 'image_encoder', stages: ['image_encoder'], device: 'GPU 0' },
  { name: 'audio_encoder', stages: ['audio_encoder'], device: 'GPU 0' },
  { name: 'thinker', stages: ['thinker'], device: 'GPU 0' },
  { name: 'decode', stages: ['decode'], device: 'CPU' },
  { name: 'talker_ar', stages: ['talker_ar', 'code2wav'], device: 'GPU 0' },
] as const;
export const COLOCATED_STAGE_COUNT = COLOCATED_PROCESS_GROUPS.reduce((sum, group) => sum + group.stages.length, 0);
export const COLOCATED_PROCESS_COUNT = COLOCATED_PROCESS_GROUPS.length;
export const COLOCATED_GPU_PROCESS_GROUPS = COLOCATED_PROCESS_GROUPS.filter((group) => group.device === 'GPU 0');
export const COLOCATED_CPU_PROCESS_GROUPS = COLOCATED_PROCESS_GROUPS.filter((group) => group.device === 'CPU');
export const COLOCATED_GPU_PROCESS_COUNT = COLOCATED_GPU_PROCESS_GROUPS.length;
export const COLOCATED_CPU_PROCESS_COUNT = COLOCATED_CPU_PROCESS_GROUPS.length;
export const COLOCATED_SPEECH_GROUP = COLOCATED_PROCESS_GROUPS[COLOCATED_PROCESS_GROUPS.length - 1];
export const COLOCATED_SPEECH_STAGE_COUNT = COLOCATED_SPEECH_GROUP.stages.length;
export const COLOCATED_SPEECH_SCHEDULER_COUNT = COLOCATED_SPEECH_STAGE_COUNT;
export const COLOCATED_SPEECH_SEPARATE_PROCESS_COUNT = COLOCATED_SPEECH_STAGE_COUNT;
export const COLOCATED_SPEECH_SHARED_PROCESS_COUNT = 1;

// File resolution selects these model defaults before applying the traced YAML patch.
export const QWEN_CONFIG_CLASS_NAME = 'Qwen3OmniSpeechColocatedPipelineConfig';
export const QWEN_CONFIG_THINKER_PATCH = {
  path: 'stages.thinker.gpu_memory_fraction',
  before: null,
  after: COLOCATED_STAGE_SHARES.find((stage) => stage.name === 'thinker')!.percent / 100,
} as const;
export const QWEN_CONFIG_DEFAULT_PRESERVED = {
  thinkerNext: 'decode',
  codecProcess: COLOCATED_SPEECH_GROUP.name,
} as const;

// Public unknown-stage fixture in tests/unit_test/qwen3_omni/test_config_manager.py.
export const QWEN_CLASS_STAGE_NAMES = COLOCATED_PROCESS_GROUPS.flatMap((group) => group.stages);
export const QWEN_UNKNOWN_STAGE_NAME = 'missing_stage';
export const QWEN_UNKNOWN_STAGE_MODEL_PATH = 'dummy';
export const QWEN_UNKNOWN_STAGE_FRACTION = 0.05;
export const QWEN_UNKNOWN_STAGE_MATCH_COUNT = QWEN_CLASS_STAGE_NAMES.filter((name) => name === QWEN_UNKNOWN_STAGE_NAME).length;
export const QWEN_UNKNOWN_STAGE_PATCH_COUNT = QWEN_UNKNOWN_STAGE_MATCH_COUNT;
export const QWEN_UNKNOWN_STAGE_ERROR = `stages.${QWEN_UNKNOWN_STAGE_NAME}: no stage named '${QWEN_UNKNOWN_STAGE_NAME}'`;

// Public --model-path precedence fixture in tests/unit_test/config/test_cli_config.py.
export const MODEL_PATH_PUBLIC_CONFIG_CLASS = 'MossTTSPipelineConfig';
export const MODEL_PATH_PUBLIC_FILE_VALUE = 'dummy';
export const MODEL_PATH_PUBLIC_FLAG_VALUE = 'local/checkout';
export const MODEL_PATH_RESOLVED_NAME = MODEL_PATH_PUBLIC_FLAG_VALUE;
export const MODEL_PATH_YAML_LAYER = 10;
export const MODEL_PATH_CLI_LAYER = 20;

// Public resolver fixture in tests/unit_test/config/test_config_set.py:312-327.
export const MODEL_PATH_RESOLVER_YAML_PATCH = {
  path: 'model_path',
  source: 'YAML',
  value: '/models/file',
  layer: MODEL_PATH_YAML_LAYER,
} as const;
export const MODEL_PATH_RESOLVER_CLI_PATCH = {
  path: 'model_path',
  source: 'CLI',
  value: '/models/flag',
  layer: MODEL_PATH_CLI_LAYER,
} as const;
export const MODEL_PATH_RESOLVER_FILE_FIRST = [MODEL_PATH_RESOLVER_YAML_PATCH, MODEL_PATH_RESOLVER_CLI_PATCH] as const;
export const MODEL_PATH_RESOLVER_FLAG_FIRST = [MODEL_PATH_RESOLVER_CLI_PATCH, MODEL_PATH_RESOLVER_YAML_PATCH] as const;
export const MODEL_PATH_RESOLVER_FILE_FIRST_APPLICATION = [...MODEL_PATH_RESOLVER_FILE_FIRST].sort((a, b) => a.layer - b.layer);
export const MODEL_PATH_RESOLVER_FLAG_FIRST_APPLICATION = [...MODEL_PATH_RESOLVER_FLAG_FIRST].sort((a, b) => a.layer - b.layer);
export const MODEL_PATH_RESOLVER_FILE_FIRST_WINNER = MODEL_PATH_RESOLVER_FILE_FIRST_APPLICATION[MODEL_PATH_RESOLVER_FILE_FIRST_APPLICATION.length - 1].value;
export const MODEL_PATH_RESOLVER_FLAG_FIRST_WINNER = MODEL_PATH_RESOLVER_FLAG_FIRST_APPLICATION[MODEL_PATH_RESOLVER_FLAG_FIRST_APPLICATION.length - 1].value;
const resolverApplicationOrdersMatch = MODEL_PATH_RESOLVER_FILE_FIRST_APPLICATION.length === MODEL_PATH_RESOLVER_FLAG_FIRST_APPLICATION.length
  && MODEL_PATH_RESOLVER_FILE_FIRST_APPLICATION.every((patch, index) => patch === MODEL_PATH_RESOLVER_FLAG_FIRST_APPLICATION[index]);
if (!resolverApplicationOrdersMatch || MODEL_PATH_RESOLVER_FILE_FIRST_WINNER !== MODEL_PATH_RESOLVER_FLAG_FIRST_WINNER) {
  throw new Error('Both public merge orders must apply the same patches and resolve to the same model path');
}

// Public same-layer fixtures in tests/unit_test/config/test_config_patch.py:47-56,79-96.
export const RESOLVER_BROADCAST_SPECIFICITY = 0;
export const RESOLVER_EXPLICIT_SPECIFICITY = 20;
export const RESOLVER_BROADCAST_PATCH = {
  path: 'stages.thinker.engine.mem_fraction_static',
  pathLines: ['stages.thinker.engine.', 'mem_fraction_static'],
  input: '--mem-fraction-static = 0.3',
  value: 0.3,
  source: 'CLI_FLAG',
  layer: MODEL_PATH_CLI_LAYER,
  specificity: 'BROADCAST',
  specificityRank: RESOLVER_BROADCAST_SPECIFICITY,
  depth: 4,
} as const;
export const RESOLVER_DOTTED_PATCH = {
  ...RESOLVER_BROADCAST_PATCH,
  input: 'value = 0.6',
  value: 0.6,
  source: 'CLI_DOTTED',
  specificity: 'EXPLICIT',
  specificityRank: RESOLVER_EXPLICIT_SPECIFICITY,
} as const;
export const RESOLVER_DOTTED_APPLICATION = [RESOLVER_BROADCAST_PATCH, RESOLVER_DOTTED_PATCH].sort((a, b) =>
  a.layer - b.layer || a.specificityRank - b.specificityRank || a.depth - b.depth,
);
export const RESOLVER_DOTTED_WINNER = RESOLVER_DOTTED_APPLICATION[RESOLVER_DOTTED_APPLICATION.length - 1].value;
export const RESOLVER_CONFLICT_DOTTED_PATCH = {
  path: 'model_path', pathLines: ['model_path'], input: 'model_path = /models/a', value: '/models/a', source: 'CLI_DOTTED',
  layer: MODEL_PATH_CLI_LAYER, specificity: 'EXPLICIT', specificityRank: RESOLVER_EXPLICIT_SPECIFICITY, depth: 1,
} as const;
export const RESOLVER_CONFLICT_FLAG_PATCH = { ...RESOLVER_CONFLICT_DOTTED_PATCH, input: '--model-path = /models/b', value: '/models/b', source: 'CLI_FLAG' } as const;
export const RESOLVER_NESTED_ENV_PATCH = {
  path: 'stages.preprocessing.env.OMP_NUM_THREADS', pathLines: ['stages.preprocessing.env.', 'OMP_NUM_THREADS'], input: 'value = "8"', value: '8', source: 'YAML_FILE',
  layer: MODEL_PATH_YAML_LAYER, specificity: 'EXPLICIT', specificityRank: RESOLVER_EXPLICIT_SPECIFICITY, depth: 4,
} as const;
export const RESOLVER_CONTAINER_ENV_PATCH = {
  ...RESOLVER_NESTED_ENV_PATCH,
  path: 'stages.preprocessing.env', pathLines: ['stages.preprocessing.', 'env'], input: '{ EXTRA_FLAG: "1" }', value: '{ EXTRA_FLAG: "1" }', depth: 3,
} as const;
export const RESOLVER_PATH_DEPTH_APPLICATION = [RESOLVER_NESTED_ENV_PATCH, RESOLVER_CONTAINER_ENV_PATCH]
  .sort((a, b) => a.layer - b.layer || a.specificityRank - b.specificityRank || a.depth - b.depth)
  .map((patch) => patch.path);
if (RESOLVER_PATH_DEPTH_APPLICATION.join(' → ') !== 'stages.preprocessing.env → stages.preprocessing.env.OMP_NUM_THREADS') {
  throw new Error('The container env patch must apply before its nested OMP_NUM_THREADS patch');
}
if (RESOLVER_DOTTED_WINNER !== 0.6 || RESOLVER_DOTTED_APPLICATION[0].value !== 0.3) {
  throw new Error('The explicit dotted patch must apply after the broadcast patch');
}
if (RESOLVER_CONFLICT_DOTTED_PATCH.layer !== RESOLVER_CONFLICT_FLAG_PATCH.layer
  || RESOLVER_CONFLICT_DOTTED_PATCH.specificityRank !== RESOLVER_CONFLICT_FLAG_PATCH.specificityRank
  || RESOLVER_CONFLICT_DOTTED_PATCH.depth !== RESOLVER_CONFLICT_FLAG_PATCH.depth
  || RESOLVER_CONFLICT_DOTTED_PATCH.value === RESOLVER_CONFLICT_FLAG_PATCH.value) {
  throw new Error('The public conflict fixture must disagree at one identical rank');
}

// Stage connections in models/qwen3_omni/config.py, pruned per request in request_builders.py.
export const COLOCATED_REQUEST_EDGES = [
  { from: 'preprocessing', to: 'image_encoder' },
  { from: 'preprocessing', to: 'audio_encoder' },
  { from: 'preprocessing', to: 'thinker' },
  { from: 'image_encoder', to: 'thinker' },
  { from: 'audio_encoder', to: 'thinker' },
  { from: 'thinker', to: 'decode' },
  { from: 'thinker', to: 'talker_ar' },
  { from: 'talker_ar', to: 'code2wav' },
  { from: 'preprocessing', to: 'talker_ar' },
  { from: 'image_encoder', to: 'talker_ar' },
  { from: 'audio_encoder', to: 'talker_ar' },
] as const;
export const COLOCATED_MAIN_REQUEST_EDGES = COLOCATED_REQUEST_EDGES.slice(0, 8);
export const COLOCATED_REQUEST_EDGE_COUNT = COLOCATED_REQUEST_EDGES.length;
export const COLOCATED_MAIN_REQUEST_EDGE_COUNT = COLOCATED_MAIN_REQUEST_EDGES.length;
export const COLOCATED_OMITTED_REQUEST_EDGE_COUNT = COLOCATED_REQUEST_EDGE_COUNT - COLOCATED_MAIN_REQUEST_EDGE_COUNT;
const processNameForStage = (stage: string) => COLOCATED_PROCESS_GROUPS.find((group) => (group.stages as readonly string[]).includes(stage))?.name;
export const COLOCATED_INTERNAL_EDGE_COUNT = COLOCATED_REQUEST_EDGES.filter((edge) => processNameForStage(edge.from) === processNameForStage(edge.to)).length;
export const COLOCATED_CROSS_PROCESS_EDGE_COUNT = COLOCATED_REQUEST_EDGE_COUNT - COLOCATED_INTERNAL_EDGE_COUNT;
export const COLOCATED_PRUNED_IMAGE_EDGE_COUNT = COLOCATED_REQUEST_EDGES.filter((edge) => edge.from === 'image_encoder' || edge.to === 'image_encoder').length;
export const COLOCATED_PRUNED_AUDIO_EDGE_COUNT = COLOCATED_REQUEST_EDGES.filter((edge) => edge.from === 'audio_encoder' || edge.to === 'audio_encoder').length;
export const COLOCATED_PRUNED_REQUEST_EDGES = COLOCATED_REQUEST_EDGES.filter((edge) => edge.from !== 'image_encoder' && edge.to !== 'image_encoder' && edge.from !== 'audio_encoder' && edge.to !== 'audio_encoder');
export const COLOCATED_PRUNED_REQUEST_EDGE_COUNT = COLOCATED_PRUNED_REQUEST_EDGES.length;
export const COLOCATED_PRUNED_REQUEST_EDGE_COUNTS = [
  COLOCATED_REQUEST_EDGE_COUNT,
  COLOCATED_REQUEST_EDGE_COUNT - COLOCATED_PRUNED_IMAGE_EDGE_COUNT,
  COLOCATED_PRUNED_REQUEST_EDGE_COUNT,
] as const;

// Public thinker wait-list cases in tests/unit_test/qwen3_omni/test_pipeline.py:939-1029.
export const QWEN_THINKER_WAIT_SOURCE_CASES = [
  { id: 'audio-input', waitSources: ['preprocessing', 'audio_encoder'] },
  { id: 'missing-audio', waitSources: ['preprocessing'] },
  { id: 'inactive-audio', waitSources: ['preprocessing'] },
  { id: 'skipped-encoders', waitSources: ['preprocessing'] },
] as const;
export const QWEN_THINKER_WAIT_SOURCE_CASE_COUNT = QWEN_THINKER_WAIT_SOURCE_CASES.length;
export const QWEN_THINKER_WAIT_SOURCE_COUNTS = QWEN_THINKER_WAIT_SOURCE_CASES.map((testCase) => testCase.waitSources.length);

// Public _skip fixture in test_pipeline.py; direct-payload execution follows request_builders.py and stages.py.
export const QWEN_SKIP_RESULT_STAGE = 'audio_encoder';
export const QWEN_SKIP_RESULT_EMPTY_DICT = '{}';
export const QWEN_SKIP_RESULT_OUTPUT_STORES = ['encoder_outs', 'engine_outputs'] as const;
export const QWEN_SKIP_RESULT_OUTPUT_STORE_COUNT = QWEN_SKIP_RESULT_OUTPUT_STORES.length;
export const QWEN_SKIP_RESULT_MODEL_CALL_COUNT = 0;

// The public lossless-coercion example in tests/unit_test/config/test_config_path.py.
export const TP_SIZE_FLOAT_TEXT = '32.0';
export const TP_SIZE_INT_TEXT = '32';
export const TP_SIZE_FLOAT_ERROR = `stages.thinker.tp_size expects an integer, got a float (${TP_SIZE_FLOAT_TEXT})`;

// Source-derived next/nexxt examples; the nearest public visibility test uses stages.thinker.name.
export const INTERNAL_NEXT_PATH = 'stages.thinker.next';
export const INTERNAL_NEXT_VALUE = 'decode';
export const INTERNAL_NEXT_ERROR = `Config path '${INTERNAL_NEXT_PATH}' is internal and cannot be set directly: stage routing is part of the stage topology and is declared by the model's config class, not set from a user-facing source`;
export const INTERNAL_NEXT_PATCH_COUNT = 0;
export const UNKNOWN_NEXT_FIELD = 'nexxt';
export const UNKNOWN_NEXT_ERROR = `EngineStageConfig has no field '${UNKNOWN_NEXT_FIELD}' at 'stages.thinker'`;
export const WRITABLE_CONTROL_PATCH_COUNT = 1;

// The public placement-ownership refusal example in tests/unit_test/config/test_config_set.py.
export const PLACEMENT_GPU_ID = 0;
export const FACTORY_GPU_ID = 4;
export const PLACEMENT_RESERVED_NAMES = ['gpu_id', 'total_gpu_memory_fraction', 'process_total_gpu_memory_fraction'] as const;
export const PLACEMENT_CONFLICT_NAMES = PLACEMENT_RESERVED_NAMES.filter((name) => name === 'gpu_id');
export const PLACEMENT_CONFLICT_COUNT = PLACEMENT_CONFLICT_NAMES.length;

// The public GPU/CPU pair for a factory without gpu_id in tests/unit_test/pipeline/test_runtime_adapter.py.
export const MISSING_GPU_ID_TEST_GPU_ID = 1;
export const MISSING_GPU_ID_MODEL_PATH = 'dummy-model';

// The public engine-overrides merge example in tests/unit_test/pipeline/test_runtime_adapter.py.
export const ENGINE_AUTHOR_SERVER_ARGS = { disable_cuda_graph: true };
export const ENGINE_FILE_SERVER_ARGS = { mem_fraction_static: 0.72 };
export const ENGINE_MERGED_SERVER_ARGS = { ...ENGINE_AUTHOR_SERVER_ARGS, ...ENGINE_FILE_SERVER_ARGS };
export const ENGINE_AUTHOR_SERVER_ARG_COUNT = Object.keys(ENGINE_AUTHOR_SERVER_ARGS).length;
export const ENGINE_FILE_SERVER_ARG_COUNT = Object.keys(ENGINE_FILE_SERVER_ARGS).length;
export const ENGINE_MERGED_SERVER_ARG_COUNT = Object.keys(ENGINE_MERGED_SERVER_ARGS).length;
if (ENGINE_MERGED_SERVER_ARG_COUNT !== ENGINE_AUTHOR_SERVER_ARG_COUNT + ENGINE_FILE_SERVER_ARG_COUNT) {
  throw new Error('Engine server-args example must retain one author entry and add one file entry');
}

// The public factory-signature refusal example in tests/unit_test/pipeline/test_runtime_adapter.py.
export const UNKNOWN_FACTORY_KEY = 'lookahead';
export const UNKNOWN_FACTORY_VALUE = 9;

// Qwen3-Omni's shared realtime session profile, pinned at config.py:524-604.
export const QWEN_SESSION_STAGE_PROCESSES = [
  { stage: 'dialog', process: 'dialog', gpu: null },
  { stage: 'preprocessing', process: 'preprocessing', gpu: null },
  { stage: 'image_encoder', process: 'image_encoder', gpu: 0 },
  { stage: 'audio_encoder', process: 'audio_encoder', gpu: 0 },
  { stage: 'thinker', process: 'thinker', gpu: 0 },
  { stage: 'talker_ar', process: 'talker', gpu: 0 },
  { stage: 'code2wav', process: 'speech', gpu: 0 },
] as const;
export const QWEN_SESSION_STAGE_COUNT = QWEN_SESSION_STAGE_PROCESSES.length;
export const QWEN_SESSION_PROCESS_COUNT = new Set(QWEN_SESSION_STAGE_PROCESSES.map(({ process }) => process)).size;
export const QWEN_SESSION_GPU_COUNT = new Set(QWEN_SESSION_STAGE_PROCESSES.flatMap(({ gpu }) => gpu === null ? [] : [gpu])).size;

// Qwen3-Omni text-only and default-speech startup shapes.
export const QWEN_TEXT_STAGES = ['preprocessing', 'image_encoder', 'audio_encoder', 'mm_aggregate', 'thinker', 'decode'] as const;
export const QWEN_TEXT_STAGE_COUNT = QWEN_TEXT_STAGES.length;
export const QWEN_TEXT_PROCESS_COUNT = 1;
export const QWEN_TEXT_GPU_COUNT = 1;

// Default Qwen speech stages and the shipped replica2 overrides on sglang-omni origin/main.
// At this revision each stage has its own process and one TP rank.
export const QWEN_SPEECH_DEFAULT_STAGE_PROCESSES = [
  { stage: 'preprocessing', gpu: null },
  { stage: 'image_encoder', gpu: 0 },
  { stage: 'audio_encoder', gpu: 0 },
  { stage: 'thinker', gpu: 0 },
  { stage: 'decode', gpu: null },
  { stage: 'talker_ar', gpu: 1 },
  { stage: 'code2wav', gpu: 0 },
] as const;
export const QWEN_SPEECH_REPLICA2_DEVICES = {
  talker_ar: [1, 2],
  code2wav: [1, 2],
} as const;
export const QWEN_SPEECH_REPLICA2_STAGE_PROCESSES = QWEN_SPEECH_DEFAULT_STAGE_PROCESSES.flatMap(({ stage, gpu }) => {
  if (stage === 'talker_ar' || stage === 'code2wav') {
    return QWEN_SPEECH_REPLICA2_DEVICES[stage].map((replicaGpu, replica) => ({ stage, gpu: replicaGpu, replica }));
  }
  return [{ stage, gpu, replica: 0 }];
});
const gpuIds = (processes: readonly { gpu: number | null }[]) => Array.from(new Set(processes.flatMap(({ gpu }) => gpu === null ? [] : [gpu]))).sort((a, b) => a - b);
export const QWEN_SPEECH_STAGE_TYPE_COUNT = QWEN_SPEECH_DEFAULT_STAGE_PROCESSES.length;
export const QWEN_SPEECH_UNCHANGED_STAGE_COUNT = QWEN_SPEECH_DEFAULT_STAGE_PROCESSES.filter(({ stage }) => stage !== 'talker_ar' && stage !== 'code2wav').length;
export const QWEN_SPEECH_DEFAULT_COPY_COUNT = QWEN_SPEECH_DEFAULT_STAGE_PROCESSES.length;
export const QWEN_SPEECH_REPLICA2_COPY_COUNT = QWEN_SPEECH_REPLICA2_STAGE_PROCESSES.length;
export const QWEN_SPEECH_DEFAULT_GPU_IDS = gpuIds(QWEN_SPEECH_DEFAULT_STAGE_PROCESSES);
export const QWEN_SPEECH_REPLICA2_GPU_IDS = gpuIds(QWEN_SPEECH_REPLICA2_STAGE_PROCESSES);
export const QWEN_SPEECH_DEFAULT_GPU_COUNT = QWEN_SPEECH_DEFAULT_GPU_IDS.length;
export const QWEN_SPEECH_REPLICA2_GPU_COUNT = QWEN_SPEECH_REPLICA2_GPU_IDS.length;
export const QWEN_SPEECH_REPLICA2_COUNT = QWEN_SPEECH_REPLICA2_DEVICES.talker_ar.length;
export const QWEN_THINKER_MAX_RUNNING_REQUESTS = 64;
export const QWEN_TALKER_MAX_RUNNING_REQUESTS = 32;
export const QWEN_REPLICA2_CODEC_STATE_SLOTS = QWEN_TALKER_MAX_RUNNING_REQUESTS * QWEN_SPEECH_REPLICA2_COUNT;
export const QWEN_STREAM_LEFT_CONTEXT_FRAMES = 25;
export const QWEN_POOL_FULL_EXAMPLE_EMITTED_FRAMES = 30;
export const QWEN_POOL_FULL_EXAMPLE_CONTEXT_FRAMES = Math.min(QWEN_STREAM_LEFT_CONTEXT_FRAMES, QWEN_POOL_FULL_EXAMPLE_EMITTED_FRAMES);
export const QWEN_REPLICA2_TALKER_GPU_PERCENT = 12.3;
export const QWEN_REPLICA2_CODE2WAV_GPU_PERCENT = 1.4;
export const QWEN_REPLICA2_GPU_PERCENT = QWEN_REPLICA2_TALKER_GPU_PERCENT + QWEN_REPLICA2_CODE2WAV_GPU_PERCENT;

// The CPU-only whole-process replica fixture in tests/unit_test/pipeline/test_replicas.py.
export const PROCESS_REPLICA_EXAMPLE = {
  process: 'tail',
  memberStages: ['decode', 'postprocess'],
  replicaCount: 2,
} as const;
export const PROCESS_REPLICA_INDICES = Array.from({ length: PROCESS_REPLICA_EXAMPLE.replicaCount }, (_, index) => index);
export const PROCESS_REPLICA_STAGE_INSTANCE_COUNT = PROCESS_REPLICA_EXAMPLE.memberStages.length * PROCESS_REPLICA_EXAMPLE.replicaCount;

// Qwen readiness and a documented SeedTTS comparison sweep.
export const QWEN_WARMUP_AUDIO_SECONDS = 1;
export const QWEN_WARMUP_MAX_NEW_TOKENS = 8;
export const QWEN_BENCH_CONCURRENCIES = [1, 16] as const;
export const QWEN_BENCH_REPEATS = 5;
export const QWEN_BENCH_RUNS_PER_ARM = QWEN_BENCH_CONCURRENCIES.length * QWEN_BENCH_REPEATS;
export const QWEN_P99_MIN_SAMPLES = 100;

// Playback deadline from Learning SGLang Ch. 20 Steps 1–3: ten 80 ms frames make one 800 ms chunk.
export const QWEN_STREAM_CHUNK_FRAMES = 10;
export const QWEN_STREAM_FRAME_MS = 80;
export const QWEN_STREAM_CHUNK_MS = QWEN_STREAM_CHUNK_FRAMES * QWEN_STREAM_FRAME_MS;
export const QWEN_POOL_FULL_EXAMPLE_INPUT_FRAMES = QWEN_POOL_FULL_EXAMPLE_CONTEXT_FRAMES + QWEN_STREAM_CHUNK_FRAMES;

// A minimal tensor-parallel layout: one logical stage, one process per rank.
export const TP_EXAMPLE_SIZE = 2;
export const TP_EXAMPLE_STAGE_COUNT = 1;
export const TP_EXAMPLE_GPU_IDS = Array.from({ length: TP_EXAMPLE_SIZE }, (_, rank) => rank);
export const TP_EXAMPLE_PROCESS_COUNT = TP_EXAMPLE_SIZE;
export const TP_EXAMPLE_GPU_COUNT = TP_EXAMPLE_GPU_IDS.length;

// A constructed RowParallelLinear example: split four input-weight pairs over two TP processes.
export const TP_ROW_EXAMPLE_INPUT = [1, 2, 3, 4] as const;
export const TP_ROW_EXAMPLE_WEIGHTS = [5, 6, 7, 8] as const;
export const TP_ROW_EXAMPLE_PRODUCTS = TP_ROW_EXAMPLE_INPUT.map((value, index) => value * TP_ROW_EXAMPLE_WEIGHTS[index]);
export const TP_ROW_EXAMPLE_TOTAL = TP_ROW_EXAMPLE_PRODUCTS.reduce((sum, value) => sum + value, 0);
export const TP_ROW_EXAMPLE_WEIGHTS_PER_PROCESS = TP_ROW_EXAMPLE_WEIGHTS.length / TP_EXAMPLE_SIZE;
export const TP_ROW_EXAMPLE_PARTITIONS = TP_EXAMPLE_GPU_IDS.map((rank) => {
  const start = rank * TP_ROW_EXAMPLE_WEIGHTS_PER_PROCESS;
  const inputs = TP_ROW_EXAMPLE_INPUT.slice(start, start + TP_ROW_EXAMPLE_WEIGHTS_PER_PROCESS);
  const weights = TP_ROW_EXAMPLE_WEIGHTS.slice(start, start + TP_ROW_EXAMPLE_WEIGHTS_PER_PROCESS);
  const products = TP_ROW_EXAMPLE_PRODUCTS.slice(start, start + TP_ROW_EXAMPLE_WEIGHTS_PER_PROCESS);
  return { rank, inputs, weights, products, partial: products.reduce((sum, value) => sum + value, 0) };
});

// A constructed ColumnParallelLinear example: share the input, split two output answers, then gather them.
export const TP_COLUMN_EXAMPLE_INPUT = [1, 2] as const;
export const TP_COLUMN_EXAMPLE_WEIGHTS = [[5, 6], [7, 8]] as const;
export const TP_COLUMN_EXAMPLE_OUTPUTS = TP_COLUMN_EXAMPLE_WEIGHTS.map((weights) =>
  TP_COLUMN_EXAMPLE_INPUT.reduce((sum, value, index) => sum + value * weights[index], 0),
);
export const TP_COLUMN_EXAMPLE_PARTITIONS = TP_EXAMPLE_GPU_IDS.map((rank) => {
  const weights = TP_COLUMN_EXAMPLE_WEIGHTS[rank];
  const products = TP_COLUMN_EXAMPLE_INPUT.map((value, index) => value * weights[index]);
  return { rank, weights, products, output: TP_COLUMN_EXAMPLE_OUTPUTS[rank] };
});

// The public whole-rank-group replica fixture in tests/unit_test/pipeline/test_replicas.py.
export const TP_REPLICA_EXAMPLE_REPLICA_COUNT = 2;
export const TP_REPLICA_EXAMPLE_DEVICES = [0, 1, 2, 3] as const;
export const TP_REPLICA_EXAMPLE_DEVICE_COUNT = TP_REPLICA_EXAMPLE_REPLICA_COUNT * TP_EXAMPLE_SIZE;
export const TP_REPLICA_EXAMPLE_GROUPS = Array.from({ length: TP_REPLICA_EXAMPLE_REPLICA_COUNT }, (_, replica) =>
  TP_REPLICA_EXAMPLE_DEVICES.slice(replica * TP_EXAMPLE_SIZE, (replica + 1) * TP_EXAMPLE_SIZE),
);
export const TP_REPLICA_DUPLICATE_DEVICES = [0, 0, 2, 3] as const;
export const TP_REPLICA_DUPLICATE_GROUPS = Array.from({ length: TP_REPLICA_EXAMPLE_REPLICA_COUNT }, (_, replica) =>
  TP_REPLICA_DUPLICATE_DEVICES.slice(replica * TP_EXAMPLE_SIZE, (replica + 1) * TP_EXAMPLE_SIZE),
);
if (TP_REPLICA_EXAMPLE_DEVICES.length !== TP_REPLICA_EXAMPLE_DEVICE_COUNT) {
  throw new Error('TP replica device count must equal replicas × tp_size');
}
if (TP_REPLICA_EXAMPLE_GROUPS.flat().join(',') !== TP_REPLICA_EXAMPLE_DEVICES.join(',')) {
  throw new Error('TP replica grouping must preserve device order');
}
if (new Set(TP_REPLICA_DUPLICATE_GROUPS[0]).size === TP_EXAMPLE_SIZE) {
  throw new Error('The rejected TP replica example must repeat a GPU inside replica 0');
}

// The public non-TP fixture: two one-process replicas may repeat a GPU across groups.
export const SHARED_GPU_REPLICA_EXAMPLE = {
  stage: 's',
  replicaCount: 2,
  tpSize: 1,
  devices: [0, 0],
} as const;
export const SHARED_GPU_REPLICA_GROUPS = Array.from({ length: SHARED_GPU_REPLICA_EXAMPLE.replicaCount }, (_, replica) =>
  SHARED_GPU_REPLICA_EXAMPLE.devices.slice(replica * SHARED_GPU_REPLICA_EXAMPLE.tpSize, (replica + 1) * SHARED_GPU_REPLICA_EXAMPLE.tpSize),
);
export const SHARED_GPU_REPLICA_STAGE_NAMES = SHARED_GPU_REPLICA_GROUPS.map((_, replica) => `${SHARED_GPU_REPLICA_EXAMPLE.stage}@r${replica}`);
if (SHARED_GPU_REPLICA_EXAMPLE.devices.length !== SHARED_GPU_REPLICA_EXAMPLE.replicaCount * SHARED_GPU_REPLICA_EXAMPLE.tpSize) {
  throw new Error('Shared-GPU replica device count must equal replicas × tp_size');
}
if (SHARED_GPU_REPLICA_GROUPS.some((group) => new Set(group).size !== group.length)) {
  throw new Error('Each one-process replica group must contain one distinct GPU id');
}
if (SHARED_GPU_REPLICA_GROUPS[0][0] !== SHARED_GPU_REPLICA_GROUPS[1][0]) {
  throw new Error('The shared-GPU fixture must repeat GPU 0 across separate replica groups');
}

// A fresh round-robin counter and two talker_ar replicas; requests arrive in order.
export const REQUEST_BINDING_PROCESS_NAME = 'talker_ar';
export const REQUEST_BINDING_REPLICA_COUNT = 2;
export const REQUEST_BINDING_REQUEST_IDS = ['A', 'B', 'C'] as const;
export const REQUEST_BINDING_ASSIGNMENTS = REQUEST_BINDING_REQUEST_IDS.map((_, index) => index % REQUEST_BINDING_REPLICA_COUNT);
export const REQUEST_BINDING_TERMINAL_RESULTS = [
  { key: 'audio', value: 'A0' },
  { key: 'text', value: 'A1' },
] as const;
export const REQUEST_BINDING_SESSION_ID = 'S';
export const REQUEST_BINDING_SESSION_OPEN_INDEX = 7;
export const REQUEST_BINDING_SESSION_OWNERS = ['thinker:0', 'talker_ar:0', 'code2wav:0'] as const;

// A constructed paged-KV transfer already published when abort arrives.
export const REQUEST_BINDING_ABORT_TRANSFER = {
  requestId: REQUEST_BINDING_REQUEST_IDS[0],
  transferId: `${REQUEST_BINDING_REQUEST_IDS[0]}:kv:0`,
  fromStage: REQUEST_BINDING_SESSION_OWNERS[0],
  toStage: REQUEST_BINDING_SESSION_OWNERS[1],
  pageIndices: [3, 4],
  transport: 'CUDA IPC',
} as const;
export const REQUEST_BINDING_ABORT_PAGE_COUNT = REQUEST_BINDING_ABORT_TRANSFER.pageIndices.length;

// Both abort-id sets add first, then trim above 10,000 entries down to 5,000.
export const REQUEST_BINDING_ABORT_SET_MAX_BEFORE_TRIM = 10000;
export const REQUEST_BINDING_ABORT_SET_KEPT_AFTER_TRIM = 5000;
export const REQUEST_BINDING_ABORT_SET_AFTER_ADD = REQUEST_BINDING_ABORT_SET_MAX_BEFORE_TRIM + 1;
export const REQUEST_BINDING_ABORT_SET_OTHER_IDS = REQUEST_BINDING_ABORT_SET_MAX_BEFORE_TRIM - 1;
export const REQUEST_BINDING_ABORT_SET_REMOVED = REQUEST_BINDING_ABORT_SET_AFTER_ADD - REQUEST_BINDING_ABORT_SET_KEPT_AFTER_TRIM;
export const REQUEST_BINDING_ABORT_TRIM_ADDED_ID = REQUEST_BINDING_REQUEST_IDS[1];
export const REQUEST_BINDING_ABORT_TRIM_READ_ORDER = {
  stage: { removed: ['C', 'A', 'D'], kept: ['Z'] },
  kv: { removed: ['D', 'C'], kept: ['A', 'Z'] },
} as const;

// Public two-owner session lifecycle fixture: a success baseline and partial-open cleanup.
export const SESSION_OPEN_EXAMPLE = {
  owners: ['source', 'sink'],
  successId: 'ok',
  reusedId: 'reused',
} as const;

// One image-only speech request; the image result arrives before preprocessing.
export const READINESS_ONE_SHOT_INPUTS = ['image_encoder', 'preprocessing'] as const;
export const READINESS_ONE_SHOT_REQUIRED_COUNT = READINESS_ONE_SHOT_INPUTS.length;
export const READINESS_ONE_SHOT_ARRIVED_COUNTS = [0, 1, READINESS_ONE_SHOT_REQUIRED_COUNT] as const;

// A three-chunk thinker → talker_ar example; chunks 0 and 1 precede the whole result.
export const READINESS_STREAM_CHUNK_IDS = [0, 1, 2] as const;
export const READINESS_STREAM_STORED_COUNTS = READINESS_STREAM_CHUNK_IDS.map((_, index) => index + 1);
export const READINESS_STREAM_WHOLE_ARRIVED = [false, false, true] as const;

// Default Qwen speech config: build early at five usable chunks, or after stream completion.
export const READINESS_BUILD_MIN_CHUNKS = 5;
const readinessBuildSnapshots = [
  { stored: 4, done: false, trailingEnd: false },
  { stored: READINESS_BUILD_MIN_CHUNKS, done: false, trailingEnd: false },
  { stored: 3, done: true, trailingEnd: true },
] as const;
export const READINESS_BUILD_SNAPSHOTS = readinessBuildSnapshots.map((snapshot) => ({
  ...snapshot,
  usable: snapshot.stored - (snapshot.trailingEnd ? 1 : 0),
}));

// The pinned tests use these vectors for ordinary text and final-pad decode inputs.
const readinessFeedback = [1, 2] as const;
const readinessNextText = [20, 20] as const;
const readinessPad = [7, 8] as const;
const readinessVectorSum = (a: readonly number[], b: readonly number[]) => a.map((value, index) => value + b[index]);
const readinessVectorText = (values: readonly number[]) => `[${values.join(', ')}]`;
const readinessTextSum = readinessVectorSum(readinessFeedback, readinessNextText);
const readinessPadSum = readinessVectorSum(readinessFeedback, readinessPad);
export const READINESS_FEEDBACK_VECTORS = {
  feedback: readinessVectorText(readinessFeedback),
  text: readinessVectorText(readinessNextText),
  pad: readinessVectorText(readinessPad),
  textSum: readinessVectorText(readinessTextSum),
  padSum: readinessVectorText(readinessPadSum),
} as const;
if (READINESS_FEEDBACK_VECTORS.textSum !== '[21, 22]' || READINESS_FEEDBACK_VECTORS.padSum !== '[8, 10]') {
  throw new Error('Readiness decode vectors must match the pinned text and pad tests');
}

// Next text arrives first; feedback then unlocks and forms the next decode input.
export const READINESS_FEEDBACK_SNAPSHOTS = [
  { feedback: false, text: true, combined: false },
  { feedback: true, text: true, combined: false },
  { feedback: true, text: true, combined: true },
] as const;

// A separate run starts with feedback but no text. Only stream completion makes the pad eligible.
export const READINESS_FEEDBACK_WAIT_SNAPSHOTS = [
  { streamDone: false, padReady: false, combined: false },
  { streamDone: true, padReady: true, combined: false },
  { streamDone: true, padReady: true, combined: true },
] as const;

// One unready row parks outside the decode, then rejoins with the same KV state.
export const READINESS_REJOIN_BATCH_ROWS = ['B', 'A'] as const;
export const READINESS_REJOIN_WAITING_ROWS = ['A'] as const;
export const READINESS_REJOIN_FEEDBACK_ARRIVED = [false, false, false, true] as const;
// Slot 7 is constructed; length 3 and next input id 9 match the pinned rejoin test.
export const READINESS_REJOIN_KV_STATE = { slot: 7, length: 3, nextInputId: 9 } as const;
// The pinned failed-step test uses this error and checks that every excluded row returns.
export const READINESS_FAILURE_MESSAGE = 'forward failed';

// A constructed Qwen3OmniPipelineState.stream_state round trip.
export const READINESS_STATE_FIELDS = [
  { key: 'token_ids', value: '[7, 11]' },
  { key: 'text', value: '"Hi"' },
  { key: 'emitted_text', value: '"H"' },
] as const;
export const READINESS_STATE_FIELD_COUNT = READINESS_STATE_FIELDS.length;
export const READINESS_EMPTY_STATE_FIELDS = [] as const;
export const READINESS_EMPTY_STATE_FIELD_COUNT = READINESS_EMPTY_STATE_FIELDS.length;

// Two results and one illustrative storage space; this is not a configured pool size.
export const LIFETIME_RESULT_IDS = ['A', 'B'] as const;
export const LIFETIME_SLOT_COUNT = 1;
export const LIFETIME_WAITING_COUNT = LIFETIME_RESULT_IDS.length - LIFETIME_SLOT_COUNT;

// DataRef's current wire format; data_ref.py accepts only this version.
export const LIFETIME_DATA_REF_WIRE_VERSION = 1;

// Two write permits with one SHM put in flight; one retained KV transfer.
export const LIFETIME_SHM_WRITE_PERMITS = 2;
export const LIFETIME_SHM_PUT_PERMITS_HELD = 1;
export const LIFETIME_SHM_FREE_PERMITS_BEFORE = LIFETIME_SHM_WRITE_PERMITS - LIFETIME_SHM_PUT_PERMITS_HELD;
export const LIFETIME_SHM_FREE_PERMITS_AFTER = LIFETIME_SHM_FREE_PERMITS_BEFORE + LIFETIME_SHM_PUT_PERMITS_HELD;
export const LIFETIME_KV_RETAINED_COUNT = 1;

// CommEngine's fallback ack_timeout_s; each ACK or operation wait gets its own timeout.
export const LIFETIME_ACK_TIMEOUT_SECONDS = 30;

// The shipped path collects ready work immediately. A five-ms comparison shows the cost of idle waiting.
export const BATCH_WAIT_MAX_SIZE = 4;
export const BATCH_WAIT_READY_IDS = ['A', 'B'] as const;
export const BATCH_WAIT_FIRST_ID = BATCH_WAIT_READY_IDS[0];
export const BATCH_WAIT_FIRST_ARRIVAL_MS = 0;
export const BATCH_WAIT_LATE_ID = 'C';
export const BATCH_WAIT_LATE_MS = 6;
export const BATCH_WAIT_DEFAULT_MS = 0;
export const BATCH_WAIT_ACTIVE_MS = 5;
export const BATCH_WAIT_WHEN_IDLE = true;
export const BATCH_WAIT_DEADLINE_MS = BATCH_WAIT_FIRST_ARRIVAL_MS + BATCH_WAIT_ACTIVE_MS;
export const BATCH_WAIT_ADDED_MS = BATCH_WAIT_ACTIVE_MS - BATCH_WAIT_DEFAULT_MS;
export const BATCH_WAIT_EMPTY_SLOTS = BATCH_WAIT_MAX_SIZE - BATCH_WAIT_READY_IDS.length;

// Two visible AR rows make one completion and refill visible; these are teaching values.
export const AR_TEACHING_MAX_RUNNING = 2;
export const AR_ROUND_ONE_RUNNING_IDS = ['A', 'B'] as const;
export const AR_ROUND_ONE_WAITING_IDS = ['C'] as const;
export const AR_ROUND_TWO_RUNNING_IDS = ['C', 'B'] as const;
export const AR_ROUND_ONE_WAITING_COUNT = AR_ROUND_ONE_WAITING_IDS.length;
export const AR_TOKEN_EXAMPLE = {
  budget: 14,
  start: { A: 5, B: 7, C: 3 },
  roundOne: { A: 6, B: 8 },
  prefill: { B: 8, C: 4 },
  roundTwo: { B: 9, C: 5 },
} as const;
export const AR_START_EXISTING_TOKENS = AR_TOKEN_EXAMPLE.start.A + AR_TOKEN_EXAMPLE.start.B;
export const AR_START_WITH_C_TOKENS = AR_START_EXISTING_TOKENS + AR_TOKEN_EXAMPLE.start.C;
export const AR_AFTER_A_WITH_C_TOKENS = AR_TOKEN_EXAMPLE.roundOne.B + AR_TOKEN_EXAMPLE.start.C;
export const AR_AFTER_PREFILL_TOTAL_TOKENS = AR_TOKEN_EXAMPLE.prefill.B + AR_TOKEN_EXAMPLE.prefill.C;
export const AR_SECOND_DECODE_TOTAL_TOKENS = AR_TOKEN_EXAMPLE.roundTwo.B + AR_TOKEN_EXAMPLE.roundTwo.C;

// ReferenceEncodeService defaults and a three-request ready-queue example.
export const REFERENCE_ENCODER_DEFAULT_MAX_BATCH = 1;
export const REFERENCE_ENCODER_DEFAULT_WAIT_MS = 0;
export const REFERENCE_ENCODER_TEACHING_MAX_BATCH = 4;
export const REFERENCE_ENCODER_READY_IDS = ['A', 'B', 'C'] as const;
export const REFERENCE_ENCODER_LATE_ID = 'D';
export const REFERENCE_ENCODER_FIRST_BATCH_COUNT = REFERENCE_ENCODER_READY_IDS.length;
export const REFERENCE_ENCODER_RESULT_COUNT = REFERENCE_ENCODER_READY_IDS.length;
export const REFERENCE_ENCODER_DEFAULT_CALL_COUNT = REFERENCE_ENCODER_READY_IDS.length / REFERENCE_ENCODER_DEFAULT_MAX_BATCH;
export const REFERENCE_ENCODER_TEACHING_CALL_COUNT = 1;
export const REFERENCE_ENCODER_EMPTY_SLOTS = REFERENCE_ENCODER_TEACHING_MAX_BATCH - REFERENCE_ENCODER_FIRST_BATCH_COUNT;

// MiniCPM-o's real audio-encoder limits, with teaching request lengths.
export const AUDIO_BATCH_MAX_SIZE = 8;
export const AUDIO_BATCH_WAIT_MS = 0;
export const AUDIO_MAX_MEL_FRAMES = 24000;
export const AUDIO_FULL_CHUNK_SECONDS = 30;
export const AUDIO_MEL_FRAME_MS = 10;
export const AUDIO_MEL_FRAMES_PER_SECOND = 1000 / AUDIO_MEL_FRAME_MS;
export const AUDIO_FULL_CHUNK_MEL_FRAMES = AUDIO_FULL_CHUNK_SECONDS * AUDIO_MEL_FRAMES_PER_SECOND;
export const AUDIO_FULL_CHUNK_COUNT = AUDIO_MAX_MEL_FRAMES / AUDIO_FULL_CHUNK_MEL_FRAMES;
export const AUDIO_A_MEL_FRAMES = 15000;
export const AUDIO_B_MEL_FRAMES = 6000;
export const AUDIO_C_MEL_FRAMES = 6000;
export const AUDIO_AB_MEL_FRAMES = AUDIO_A_MEL_FRAMES + AUDIO_B_MEL_FRAMES;
export const AUDIO_ABC_MEL_FRAMES = AUDIO_AB_MEL_FRAMES + AUDIO_C_MEL_FRAMES;
export const AUDIO_REMAINING_MEL_FRAMES = AUDIO_MAX_MEL_FRAMES - AUDIO_AB_MEL_FRAMES;
export const AUDIO_OVERFLOW_MEL_FRAMES = AUDIO_ABC_MEL_FRAMES - AUDIO_MAX_MEL_FRAMES;

// MiniCPM-o Code2Wav batch configuration and a three-round streaming-coalescing example.
export const CODE2WAV_MAX_BATCH_SIZE = 16;
export const CODE2WAV_BATCH_WAIT_MS = 0;
export const CODE2WAV_BATCH_WAIT_WHEN_IDLE = false;
export const STREAM_TEACHING_IDS = ['A', 'B'] as const;
export const STREAM_TEACHING_READY_CHUNKS = 2;
export const STREAM_TEACHING_ROUND_CHUNKS = [
  { A: [1], B: [10] },
  { A: [2], B: [20] },
  { A: [3, 4], B: [30] },
] as const;
type StreamTeachingId = (typeof STREAM_TEACHING_IDS)[number];
const streamPending: Record<StreamTeachingId, number[]> = { A: [], B: [] };
export const STREAM_TEACHING_ROUNDS = STREAM_TEACHING_ROUND_CHUNKS.map((incoming, index) => {
  for (const id of STREAM_TEACHING_IDS) streamPending[id] = [...streamPending[id], ...incoming[id]];
  const fresh = { A: streamPending.A.length, B: streamPending.B.length };
  const participants = STREAM_TEACHING_IDS.filter((id) => fresh[id] >= STREAM_TEACHING_READY_CHUNKS);
  const outputs = {
    A: participants.includes('A') ? [...streamPending.A] : [],
    B: participants.includes('B') ? [...streamPending.B] : [],
  };
  const remaining = { A: fresh.A - outputs.A.length, B: fresh.B - outputs.B.length };
  for (const id of participants) streamPending[id] = [];
  return { round: index + 1, incoming, fresh, participants, runCount: participants.length === 0 ? 0 : 1, outputs, remaining };
});
export const STREAM_TEACHING_SHARED_STEPS = STREAM_TEACHING_ROUNDS.reduce((sum, round) => sum + round.runCount, 0);
export const STREAM_TEACHING_OUTPUT_COUNT = STREAM_TEACHING_ROUNDS.reduce((sum, round) => sum + round.outputs.A.length + round.outputs.B.length, 0);
const expectedParticipants = [[], ['A', 'B'], ['A']];
if (!STREAM_TEACHING_ROUNDS.every((round, index) => JSON.stringify(round.participants) === JSON.stringify(expectedParticipants[index]))) {
  throw new Error('Streaming rounds must select nobody, then A and B, then only A');
}
if (STREAM_TEACHING_ROUNDS[2].remaining.B !== 1 || STREAM_TEACHING_SHARED_STEPS !== 2 || STREAM_TEACHING_OUTPUT_COUNT !== 6) {
  throw new Error('Streaming rounds must preserve B and decode six constructed chunks in two steps');
}

// Historical H200 FIFO Code2Wav comparison from Awesome batch.md / PR #2271.
export const H200_FIFO_BATCH_SMALL = 1;
export const H200_FIFO_BATCH_LARGE = 8;
export const H200_FIFO_SMALL_REQUESTS_PER_S = 4.100;
export const H200_FIFO_LARGE_REQUESTS_PER_S = 5.652;
export const H200_FIFO_REQUEST_COUNT = 200;
export const H200_FIFO_REFERENCE_VOICE_COUNT = 131;
export const H200_FIFO_CLIENT_CONCURRENCY = 16;
export const H200_FIFO_WAIT_MS = 0;
export const H200_FIFO_WARMUP_REQUESTS = 50;
export const H200_FIFO_REPEATS = 3;
export const H200_FIFO_EXTRA_REQUESTS_PER_S = H200_FIFO_LARGE_REQUESTS_PER_S - H200_FIFO_SMALL_REQUESTS_PER_S;
export const H200_FIFO_SPEEDUP_PERCENT = Math.round(((H200_FIFO_LARGE_REQUESTS_PER_S / H200_FIFO_SMALL_REQUESTS_PER_S) - 1) * 1000) / 10;
export const H200_FIFO_BAR_MAX = Math.ceil(H200_FIFO_LARGE_REQUESTS_PER_S);

// Two independent admission examples with a teaching cap of two active requests.
export const ADMISSION_TEACHING_LIMIT = 2;
export const ADMISSION_ACTIVE_IDS = ['A', 'B'] as const;
export const ADMISSION_NEW_ID = 'C';
export const ADMISSION_LATE_ID = 'D';
export const ADMISSION_ACTIVE_COUNT = ADMISSION_ACTIVE_IDS.length;
export const ADMISSION_NEW_COUNT = 1;
export const ADMISSION_FREE_PERMITS = ADMISSION_TEACHING_LIMIT - ADMISSION_ACTIVE_COUNT;
export const ADMISSION_PENDING_INITIAL = ADMISSION_ACTIVE_COUNT;
export const ADMISSION_PENDING_AFTER_C = ADMISSION_PENDING_INITIAL + ADMISSION_NEW_COUNT;
export const ADMISSION_PENDING_AFTER_D = ADMISSION_PENDING_AFTER_C + ADMISSION_NEW_COUNT;
export const ADMISSION_ROUTER_STATUS = 429;
export const ADMISSION_COORDINATOR_STATUS = 503;

// DirectResponseBody versus a hypothetical pump, starting with one delivered frame.
export const RELAY_TEACHING_FRAME_COUNT = 3;
export const RELAY_DELIVERED_FRAME_COUNT = 1;
export const RELAY_UPSTREAM_FRAME_COUNT = RELAY_TEACHING_FRAME_COUNT - RELAY_DELIVERED_FRAME_COUNT;
export const RELAY_POLL_COUNT = 1;
export const RELAY_MAX_FRAMES_PER_POLL = 1;
export const RELAY_ADAPTER_QUEUE_COUNT = 0;
export const RELAY_DIRECT_EVENTS = ['pause', 'pending', 'hold', 'frame2', 'hold', 'frame3', 'hold', 'eof', 'hold', 'hold', 'hold'] as const;
export const RELAY_PUMP_EVENTS = ['pause', 'hold', 'pending', 'hold', 'frame2', 'hold', 'frame3', 'hold', 'drain2', 'drain3', 'eof'] as const;
type RelayEvent = (typeof RELAY_DIRECT_EVENTS)[number] | (typeof RELAY_PUMP_EVENTS)[number];
type RelayAction = Exclude<RelayEvent, 'hold'>;
const relayDirect: { polls: number; delivered: number; eof: boolean; action: RelayAction; history: RelayAction[] } = { polls: 0, delivered: RELAY_DELIVERED_FRAME_COUNT, eof: false, action: 'pause', history: ['pause'] };
const relayPump: { polls: number; delivered: number; queueFrames: number[]; peakQueue: number; eof: boolean; action: RelayAction; history: RelayAction[] } = { polls: 0, delivered: RELAY_DELIVERED_FRAME_COUNT, queueFrames: [], peakQueue: 0, eof: false, action: 'pause', history: ['pause'] };
export const RELAY_BACKPRESSURE_PHASES = RELAY_DIRECT_EVENTS.map((directEvent, index) => {
  const pumpEvent = RELAY_PUMP_EVENTS[index];
  if (directEvent === 'pending' || directEvent === 'frame2' || directEvent === 'frame3' || directEvent === 'eof') relayDirect.polls++;
  if (directEvent === 'frame2' || directEvent === 'frame3') relayDirect.delivered++;
  if (directEvent === 'eof') relayDirect.eof = true;
  if (pumpEvent === 'pending' || pumpEvent === 'frame2' || pumpEvent === 'frame3' || pumpEvent === 'eof') relayPump.polls++;
  if (pumpEvent === 'frame2' || pumpEvent === 'frame3') {
    relayPump.queueFrames.push(pumpEvent === 'frame2' ? 2 : 3);
    relayPump.peakQueue = Math.max(relayPump.peakQueue, relayPump.queueFrames.length);
  }
  if (pumpEvent === 'drain2' || pumpEvent === 'drain3') {
    relayPump.queueFrames.shift();
    relayPump.delivered++;
  }
  if (pumpEvent === 'eof') relayPump.eof = true;
  if (directEvent !== 'hold') {
    relayDirect.action = directEvent;
    if (directEvent !== 'pause') relayDirect.history.push(directEvent);
  }
  if (pumpEvent !== 'hold') {
    relayPump.action = pumpEvent;
    if (pumpEvent !== 'pause') relayPump.history.push(pumpEvent);
  }
  return {
    direct: { event: directEvent, ...relayDirect, history: [...relayDirect.history], queueFrames: [], queue: RELAY_ADAPTER_QUEUE_COUNT, peakQueue: RELAY_ADAPTER_QUEUE_COUNT },
    pump: { event: pumpEvent, ...relayPump, history: [...relayPump.history], queueFrames: [...relayPump.queueFrames], queue: relayPump.queueFrames.length },
  };
});
export const RELAY_PUMP_PAUSE_POLLS = RELAY_BACKPRESSURE_PHASES[7].pump.polls;
export const RELAY_PUMP_PEAK_QUEUE = Math.max(...RELAY_BACKPRESSURE_PHASES.map((phase) => phase.pump.peakQueue));
const relayFinal = RELAY_BACKPRESSURE_PHASES[RELAY_BACKPRESSURE_PHASES.length - 1];
if (RELAY_BACKPRESSURE_PHASES.length !== 11 || RELAY_BACKPRESSURE_PHASES[0].direct.polls !== 0 || RELAY_BACKPRESSURE_PHASES[0].pump.polls !== 0) {
  throw new Error('The client pause must start with zero direct and pump polls');
}
if (RELAY_BACKPRESSURE_PHASES[1].direct.delivered !== 1 || RELAY_BACKPRESSURE_PHASES[2].pump.delivered !== 1) {
  throw new Error('Pending must not deliver a frame');
}
if (RELAY_BACKPRESSURE_PHASES[6].pump.queue !== 2 || RELAY_PUMP_PAUSE_POLLS !== 3 || RELAY_PUMP_PEAK_QUEUE !== 2) {
  throw new Error('The hypothetical pump must read three times and queue two frames during the client pause');
}
if (!RELAY_BACKPRESSURE_PHASES.every((phase) => phase.direct.queue === 0)) {
  throw new Error('DirectResponseBody must never add an adapter queue');
}
if (relayFinal.direct.polls !== 4 || relayFinal.direct.delivered !== 3 || !relayFinal.direct.eof || relayFinal.pump.polls !== 4 || relayFinal.pump.delivered !== 3 || relayFinal.pump.queue !== 0 || !relayFinal.pump.eof) {
  throw new Error('Both examples must deliver three frames, drain their queues and reach EOF after four upstream polls');
}
if (relayFinal.direct.history.join(',') !== 'pause,pending,frame2,frame3,eof' || relayFinal.pump.history.join(',') !== 'pause,pending,frame2,frame3,drain2,drain3,eof') {
  throw new Error('Phase histories must preserve the same events that produced the counts');
}

// Constructed memory-fraction example: one card, weights first, the remainder for KV.
export const BUDGET_CARD_GIB = 80;
export const BUDGET_WEIGHT_GIB = 60;
export const BUDGET_KV_GIB = BUDGET_CARD_GIB - BUDGET_WEIGHT_GIB;
export const BUDGET_WEIGHT_PERCENT = BUDGET_WEIGHT_GIB / BUDGET_CARD_GIB * 100;
export const BUDGET_KV_PERCENT = BUDGET_KV_GIB / BUDGET_CARD_GIB * 100;
// A constructed decode example: token 101 reuses 100 saved pairs, then adds its own.
export const BUDGET_KV_SAVED_TOKEN_COUNT = 100;
export const BUDGET_KV_NEXT_TOKEN_NUMBER = BUDGET_KV_SAVED_TOKEN_COUNT + 1;
export const BUDGET_KV_OTHER_CONTEXT_TOKEN_COUNT = 50;
export const BUDGET_KV_LIVE_TOKEN_COUNT = BUDGET_KV_NEXT_TOKEN_NUMBER + BUDGET_KV_OTHER_CONTEXT_TOKEN_COUNT;

// The paired physical-capacity cases in tests/unit_test/pipeline/test_placement.py.
export const CAPACITY_CARD_GIB = 80;
export const CAPACITY_RESERVE_GIB = 20;
export const CAPACITY_KV_GIB = 2;
export const CAPACITY_PASS_FRACTION = 0.50;
export const CAPACITY_FAIL_FRACTION = 0.90;
export const CAPACITY_PASS_FRACTION_GIB = CAPACITY_CARD_GIB * CAPACITY_PASS_FRACTION;
export const CAPACITY_FAIL_FRACTION_GIB = CAPACITY_CARD_GIB * CAPACITY_FAIL_FRACTION;
export const CAPACITY_PASS_DECLARED_GIB = CAPACITY_PASS_FRACTION_GIB + CAPACITY_RESERVE_GIB;
export const CAPACITY_FAIL_DECLARED_GIB = CAPACITY_FAIL_FRACTION_GIB + CAPACITY_RESERVE_GIB;
export const CAPACITY_PASS_HEADROOM_GIB = CAPACITY_CARD_GIB - CAPACITY_PASS_DECLARED_GIB;
export const CAPACITY_FAIL_OVERFLOW_GIB = CAPACITY_FAIL_DECLARED_GIB - CAPACITY_CARD_GIB;
export const CAPACITY_NON_KV_RESERVE_GIB = CAPACITY_RESERVE_GIB - CAPACITY_KV_GIB;
// A separate formula construction: two whole stage declarations summed before one capacity check.
export const CAPACITY_CONSTRUCTED_STAGE_COUNT = 2;
export const CAPACITY_CONSTRUCTED_TOTAL_FRACTION = CAPACITY_CONSTRUCTED_STAGE_COUNT * CAPACITY_PASS_FRACTION;
export const CAPACITY_CONSTRUCTED_RESERVE_GIB = CAPACITY_CONSTRUCTED_STAGE_COUNT * CAPACITY_RESERVE_GIB;
export const CAPACITY_CONSTRUCTED_DECLARED_GIB = CAPACITY_CARD_GIB * CAPACITY_CONSTRUCTED_TOTAL_FRACTION + CAPACITY_CONSTRUCTED_RESERVE_GIB;
export const CAPACITY_CONSTRUCTED_OVERFLOW_GIB = CAPACITY_CONSTRUCTED_DECLARED_GIB - CAPACITY_CARD_GIB;

// One stage-scoped KV declaration must be consumed by exactly one engine.
export const KV_SCOPE_TEACHING_GIB = 2;
export const KV_SCOPE_REQUIRED_ENGINE_COUNT = 1;
export const KV_SCOPE_ZERO_ENGINE_COUNT = 0;
export const KV_SCOPE_EXCESS_ENGINE_COUNT = 2;

// MOSS same-GPU DP2 with weight_share=on; the token cap is per replica.
export const WEIGHT_SHARE_REPLICA_COUNT = 2;
export const WEIGHT_SHARE_LEADER_COUNT = 1;
export const WEIGHT_SHARE_FOLLOWER_COUNT = WEIGHT_SHARE_REPLICA_COUNT - WEIGHT_SHARE_LEADER_COUNT;
// A minimal constructed start: one leader wave, then one follower wave.
export const WEIGHT_SHARE_STARTUP_WAVES = [
  { role: 'leader', processCount: WEIGHT_SHARE_LEADER_COUNT },
  { role: 'follower', processCount: WEIGHT_SHARE_FOLLOWER_COUNT },
] as const;
export const WEIGHT_SHARE_STARTUP_WAVE_COUNT = WEIGHT_SHARE_STARTUP_WAVES.length;
export const WEIGHT_SHARE_STARTUP_PROCESS_COUNT = WEIGHT_SHARE_STARTUP_WAVES.reduce((sum, wave) => sum + wave.processCount, 0);
// Public test: start(timeout=37.0) reaches both waves unchanged.
export const WEIGHT_SHARE_STARTUP_TIMEOUT_S = 37.0;

// Public current-snapshot verification example in tests/unit_test/mps/test_mps_manager.py.
export const MPS_VERIFY_EXPECTED_PROCESSES = [
  { process: 'a', token: 'owner-a' },
  { process: 'b', token: 'owner-b' },
] as const;
export const MPS_VERIFY_SNAPSHOTS = [
  [{ clientPid: 101, token: 'owner-a' }],
  [{ clientPid: 202, token: 'owner-b' }],
] as const;
export const MPS_VERIFY_TEST_TIMEOUT_S = 0.02;
export const MPS_VERIFY_DEFAULT_TIMEOUT_S = 30.0;
export const MPS_VERIFY_MISSING_PROCESS = 'a';
// Three public failed-start tests use one live pipeline child and preserve CancelledError.
export const MPS_CLEANUP_PROCESS_NAME = 'pipeline';
export const MPS_CLEANUP_PROCESS_START_ATTEMPTS = [MPS_CLEANUP_PROCESS_NAME] as const;
export const MPS_CLEANUP_PROCESS_COUNT = MPS_CLEANUP_PROCESS_START_ATTEMPTS.length;
export const MPS_CLEANUP_ORIGINAL_ERROR = 'CancelledError';
export const MPS_CLEANUP_CLOSE_ERROR = 'MpsDirtyStateError: dirty state persisted';
export const MPS_CLEANUP_FINAL_LEASE_COUNT = 0;
export const MPS_CLEANUP_EVENT_KEYS = ['attempts', 'retire', 'terminate', 'reap', 'parent', 'close', 'raise'] as const;
export const MPS_CLEANUP_EVENT_COUNT = MPS_CLEANUP_EVENT_KEYS.length;
// Public test: shutdown_waves() retires the follower wave before the leader wave.
export const WEIGHT_SHARE_SHUTDOWN_WAVES = [
  { role: 'follower', groupName: 'gen@r1', stageName: 'engine@r1' },
  { role: 'leader', groupName: 'gen@r0', stageName: 'engine@r0' },
] as const;
export const WEIGHT_SHARE_SHUTDOWN_WAVE_COUNT = WEIGHT_SHARE_SHUTDOWN_WAVES.length;
// Public normal-stop test: a second interrupt still finishes MPS and parent-resource cleanup.
export const MPS_NORMAL_STOP_INITIAL_LEASE_COUNT = 1;
export const MPS_NORMAL_STOP_FINAL_LEASE_COUNT = 0;
export const MPS_NORMAL_STOP_CANCEL_ERROR = 'CancelledError';
export const MPS_NORMAL_STOP_EVENT_KEYS = ['started', 'shutdown', 'interrupt', 'mps', 'completion', 'coordinator', 'resources'] as const;
export const MPS_NORMAL_STOP_EVENT_COUNT = MPS_NORMAL_STOP_EVENT_KEYS.length;

export const MPS_REPEAT_STOP_TEARDOWN_CALL_COUNT = 0;
export const MPS_REPEAT_STOP_RESOURCE_CLOSE_COUNT = 0;
// Public startup-supervision test: gen@r0 becomes ready, then dies or reports failure while gen@r1 starts.
export const READY_GROUP_STARTUP_GROUPS = ['gen@r0', 'gen@r1'] as const;
export const READY_GROUP_STARTUP_GROUP_COUNT = READY_GROUP_STARTUP_GROUPS.length;
export const READY_GROUP_STARTUP_READY_COUNT = 1;
export const READY_GROUP_STARTUP_REPORTED_FAILURE_MESSAGE = 'gen@r0 failed';
// Step 11's five remaining children, partitioned to show per-group cleanup order.
export const FAILED_START_CLEANUP_CHILD_COUNT = COLOCATED_PROCESS_COUNT - 1;
export const FAILED_START_CLEANUP_GROUPS = [
  { id: 'group-0', childCount: 2 },
  { id: 'group-1', childCount: FAILED_START_CLEANUP_CHILD_COUNT - 2 },
] as const;
export const FAILED_START_CLEANUP_GROUP_COUNT = FAILED_START_CLEANUP_GROUPS.length;
// Failed-start child cleanup: source timeout arguments and one constructed stubborn child.
export const FAILED_START_STUBBORN_CHILD_COUNT = 1;
export const FAILED_START_FIRST_JOIN_TIMEOUT_S = 5;
export const FAILED_START_SECOND_JOIN_TIMEOUT_S = 2;
// A separate failed start has two errors; cleanup suppresses its own error and rethrows the startup error.
export const FAILED_START_ORIGINAL_ERROR = 'thinker exited';
export const FAILED_START_CLEANUP_ERROR = 'coordinator.stop() failed';
export const FAILED_START_ERROR_COUNT = 2;
export const FAILED_START_DELIVERED_ERROR_COUNT = 1;
export const FAILED_START_SUPPRESSED_ERROR_COUNT = FAILED_START_ERROR_COUNT - FAILED_START_DELIVERED_ERROR_COUNT;
export const WEIGHT_SHARE_CHECKPOINT_COPY_COUNT = 1;
export const WEIGHT_SHARE_INDEPENDENT_CHECKPOINT_COPY_COUNT = WEIGHT_SHARE_REPLICA_COUNT;
export const WEIGHT_SHARE_SAVED_CHECKPOINT_COPY_COUNT = WEIGHT_SHARE_INDEPENDENT_CHECKPOINT_COPY_COUNT - WEIGHT_SHARE_CHECKPOINT_COPY_COUNT;
export const WEIGHT_SHARE_PRIVATE_KV_POOL_COUNT = WEIGHT_SHARE_REPLICA_COUNT;
export const WEIGHT_SHARE_TOKEN_CAP_PER_REPLICA = 30000;
export const WEIGHT_SHARE_COMBINED_TOKEN_CAP = WEIGHT_SHARE_REPLICA_COUNT * WEIGHT_SHARE_TOKEN_CAP_PER_REPLICA;
// Public MOSS-TTS-Local checkpoint: 36 Qwen3 layers, 8 KV heads, 128 values per head, BF16 K/V.
export const MOSS_BACKBONE_LAYER_COUNT = 36;
export const MOSS_BACKBONE_KV_HEAD_COUNT = 8;
export const MOSS_BACKBONE_HEAD_DIM = 128;
export const MOSS_KV_KEY_VALUE_COUNT = 2;
export const MOSS_KV_BYTES_PER_ELEMENT = 2;
export const MOSS_KV_BYTES_PER_TOKEN = MOSS_BACKBONE_LAYER_COUNT * MOSS_BACKBONE_KV_HEAD_COUNT * MOSS_BACKBONE_HEAD_DIM * MOSS_KV_KEY_VALUE_COUNT * MOSS_KV_BYTES_PER_ELEMENT;
export const MOSS_KV_KIB_PER_TOKEN = MOSS_KV_BYTES_PER_TOKEN / 1024;
export const WEIGHT_SHARE_LOGICAL_KV_BYTES_PER_POOL = WEIGHT_SHARE_TOKEN_CAP_PER_REPLICA * MOSS_KV_BYTES_PER_TOKEN;
export const WEIGHT_SHARE_LOGICAL_KV_GIB_PER_POOL = WEIGHT_SHARE_LOGICAL_KV_BYTES_PER_POOL / 2 ** 30;
export const WEIGHT_SHARE_LOGICAL_KV_GIB_COMBINED = WEIGHT_SHARE_REPLICA_COUNT * WEIGHT_SHARE_LOGICAL_KV_GIB_PER_POOL;

// mps=auto needs two eligible single-GPU, non-TP processes on one physical GPU.
export const MPS_TEACHING_CLIENT_COUNT = 2;
export const MPS_AUTO_MIN_CLIENT_COUNT = 2;
export const MPS_LEASE_COUNT_PER_GPU = 1;
// Two symbolic kernels per process: ordinary contexts take turns; MPS may overlap them.
export const MPS_TEACHING_KERNEL_COUNT_PER_PROCESS = 2;
export const MPS_TEACHING_ORDINARY_SLOTS = [[0, 2], [1, 3]] as const;
export const MPS_TEACHING_OVERLAP_SLOTS = [[0, 2], [0, 2]] as const;

// AuK serial offload: three components, one request owner and one resident component.
export const AUK_OFFLOAD_COMPONENTS = ['conditioning', 'DiT', 'VAE'] as const;
export const AUK_OFFLOAD_COMPONENT_COUNT = AUK_OFFLOAD_COMPONENTS.length;
export const AUK_OFFLOAD_RESIDENT_COUNT = 1;
export const AUK_OFFLOAD_SLEEPING_COUNT = AUK_OFFLOAD_COMPONENT_COUNT - AUK_OFFLOAD_RESIDENT_COUNT;
export const AUK_OFFLOAD_REQUEST_OWNER_COUNT = 1;
export const AUK_OFFLOAD_MAX_BATCH_SIZE = 1;
export const AUK_OFFLOAD_PROCESS_REPLICA_COUNT = 1;
// Constructed component weights for the serial-versus-parallel peak comparison, not AuK measurements.
export const AUK_OFFLOAD_COMPONENT_GIB = { conditioning: 2, DiT: 6, VAE: 1 } as const;
export const AUK_OFFLOAD_PARALLEL_COMPONENT_GIB = AUK_OFFLOAD_COMPONENTS.reduce((sum, component) => sum + AUK_OFFLOAD_COMPONENT_GIB[component], 0);
export const AUK_OFFLOAD_SERIAL_COMPONENT_GIB = Math.max(...AUK_OFFLOAD_COMPONENTS.map((component) => AUK_OFFLOAD_COMPONENT_GIB[component]));

// PR #1235's measured thinker-TP2 topology and p90 first sound, two runs per talker placement.
export const QWEN_MEASURED_THINKER_GPU_IDS = [4, 5] as const;
export const QWEN_MEASURED_THINKER_TP_SIZE = QWEN_MEASURED_THINKER_GPU_IDS.length;
export const QWEN_MEASURED_CODE2WAV_GPU_ID = 5;
export const QWEN_MEASURED_SHARED_TALKER_GPU_ID = 4;
export const QWEN_MEASURED_ISOLATED_TALKER_GPU_ID = 2;
const mean = (values: readonly number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
export const STREAM_P90_SHARED_RUNS_S = [2.697, 2.663] as const;
export const STREAM_P90_ALONE_RUNS_S = [1.463, 1.415] as const;
export const STREAM_P90_SHARED_S = mean(STREAM_P90_SHARED_RUNS_S);
export const STREAM_P90_ALONE_S = mean(STREAM_P90_ALONE_RUNS_S);
export const STREAM_E2E_P50_SHARED_RUNS_S = [10.043, 10.052] as const;
export const STREAM_E2E_P50_ALONE_RUNS_S = [8.937, 9.438] as const;
export const STREAM_E2E_P50_SHARED_S = mean(STREAM_E2E_P50_SHARED_RUNS_S);
export const STREAM_E2E_P50_ALONE_S = mean(STREAM_E2E_P50_ALONE_RUNS_S);
export const STREAM_P90_EXTRA_S = STREAM_P90_SHARED_S - STREAM_P90_ALONE_S;
export const STREAM_P90_SOONER_PERCENT = (1 - STREAM_P90_ALONE_S / STREAM_P90_SHARED_S) * 100;
export const QWEN_PLACEMENT_CONCURRENCY = 8;
export const QWEN_EXAMPLE_UNALLOCATED_TALKER_SLOTS = QWEN_TALKER_MAX_RUNNING_REQUESTS - QWEN_PLACEMENT_CONCURRENCY;
export const QWEN_SINGLE_STREAM_TTFA_SHARED_RUNS_S = [0.484, 0.493] as const;
export const QWEN_SINGLE_STREAM_TTFA_ALONE_RUNS_S = [0.346, 0.343] as const;
export const QWEN_SINGLE_STREAM_TTFA_SHARED_S = mean(QWEN_SINGLE_STREAM_TTFA_SHARED_RUNS_S);
export const QWEN_SINGLE_STREAM_TTFA_ALONE_S = mean(QWEN_SINGLE_STREAM_TTFA_ALONE_RUNS_S);
export const QWEN_SINGLE_STREAM_TTFA_ALONE_INDEX = QWEN_SINGLE_STREAM_TTFA_ALONE_S / QWEN_SINGLE_STREAM_TTFA_SHARED_S * 100;
export const QWEN_SINGLE_STREAM_ISOLATION_E2E_INCREASE_PERCENT = [14, 17] as const;
export const QWEN_SINGLE_STREAM_E2E_SHARED_INDEX = 100;
export const QWEN_SINGLE_STREAM_E2E_ALONE_INDEX_RANGE = QWEN_SINGLE_STREAM_ISOLATION_E2E_INCREASE_PERCENT.map((increase) => QWEN_SINGLE_STREAM_E2E_SHARED_INDEX + increase);
export const QWEN_SINGLE_STREAM_INDEX_RULER = Math.ceil(Math.max(...QWEN_SINGLE_STREAM_E2E_ALONE_INDEX_RANGE) / 10) * 10;

// Constructed request R for timer boundaries, not a measured response.
// Steps 2-5 of 08-measure-streaming place their events on this one clock.
export const STREAM_TEACHING_SUBMIT_S = 0;
export const STREAM_TEACHING_FIRST_AUDIO_S = 1.4;
export const STREAM_TEACHING_TEXT_DELTA_S = STREAM_TEACHING_FIRST_AUDIO_S / 2;
export const STREAM_TEACHING_DONE_S = 3.2;
export const STREAM_TEACHING_TTFT_S = STREAM_TEACHING_FIRST_AUDIO_S - STREAM_TEACHING_SUBMIT_S;
export const STREAM_TEACHING_TOTAL_S = STREAM_TEACHING_DONE_S - STREAM_TEACHING_SUBMIT_S;
// Each ruler runs from zero to the next whole unit above the slower mean.
export const STREAM_P90_RULER_S = Math.ceil(STREAM_P90_SHARED_S);
export const STREAM_E2E_RULER_S = Math.ceil(STREAM_E2E_P50_SHARED_S);

// Constructed two-chunk playback example; chunk duration follows Learning SGLang Ch. 20.
export const STREAM_CHUNK_DURATION_S = 0.8;
export const STREAM_CHUNK1_ARRIVAL_S = STREAM_TEACHING_FIRST_AUDIO_S;
export const STREAM_CHUNK1_END_S = STREAM_CHUNK1_ARRIVAL_S + STREAM_CHUNK_DURATION_S;
export const STREAM_CHUNK2_ARRIVAL_S = 2.5;
export const STREAM_STALL_S = Math.max(0, STREAM_CHUNK2_ARRIVAL_S - STREAM_CHUNK1_END_S);
export const STREAM_CHUNK2_END_S = STREAM_CHUNK2_ARRIVAL_S + STREAM_CHUNK_DURATION_S;
export const STREAM_STALL_CHUNK_PERCENT = STREAM_STALL_S / STREAM_CHUNK_DURATION_S * 100;
export const STREAM_CONTINUITY_THRESHOLDS_MS = [50, 100, 200] as const;
// The clock ends when chunk 2 finishes playing. A separate constructed server read
// finishes at the same displayed time; this is teaching alignment, not joined logs.
export const STREAM_CLOCK_END_S = STREAM_CHUNK2_END_S;
export const STREAM_TRACE_READ_FINISH_S = 2.5;

// Constructed router examples; health thresholds are the shipped defaults.
export const ROUTER_WORKER_COUNT = 2;
export const ROUTER_COMPATIBLE_WORKER_COUNT = 1;
export const ROUTER_NO_COMPATIBLE_STATUS = 422;
export const ROUTER_UNAVAILABLE_STATUS = 503;
export const ROUTER_HEALTH_SUCCESS_THRESHOLD = 2;
export const ROUTER_HEALTH_FAILURE_THRESHOLD = 3;
export const ROUTER_ROUND_ROBIN_WORKERS = ['A', 'B', 'C'] as const;
export const ROUTER_ROUND_ROBIN_SEQUENCE = [0, 1, 2, 0, 1, 2] as const;
export const ROUTER_LEAST_INITIAL_LOADS = [2, 0, 0] as const;
export const ROUTER_LEAST_SELECTIONS = [1, 2, 1, 2] as const;
export const ROUTER_LEASE_ACTIVE_BEFORE = 0;
export const ROUTER_LEASE_ACTIVE_DURING = ROUTER_LEASE_ACTIVE_BEFORE + 1;
export const ROUTER_SERVICE_CLASSES = [
  'generation_http',
  'speech_http',
  'speech_batch',
  'transcription_http',
  'speech_websocket',
  'realtime_websocket',
] as const;
export const ROUTER_HTTP_SERVICE_CLASSES = ROUTER_SERVICE_CLASSES.slice(0, 4);
export const ROUTER_SESSION_SERVICE_CLASSES = ROUTER_SERVICE_CLASSES.slice(4);
export const ROUTER_SESSION_EXAMPLE = [
  { worker: 'A', active: 0, inFlight: 1, limit: 1 },
  { worker: 'B', active: 3, inFlight: 1, limit: 2 },
] as const;
export const ROUTER_SESSION_SELECTED = ROUTER_SESSION_EXAMPLE.find(({ worker, inFlight, limit }) => worker === 'B' && inFlight < limit)!;
export const ROUTER_FINAL_LOADS = [2, 1] as const;

// A constructed identifier used to read a communication trace, not captured log output.
export const STREAM_TRACE_OBJECT_ID = 'obj-17';

// Constructed inner CUDA IPC wait: independent host and GPU-event measurements.
export const STREAM_TRACE_HOST_WAIT_MS = 12;
export const STREAM_TRACE_GPU_EVENT_MS = 5;
export const STREAM_TRACE_HOST_GPU_DIFF_MS = STREAM_TRACE_HOST_WAIT_MS - STREAM_TRACE_GPU_EVENT_MS;

// Shipped streaming TTFT benchmark protocol.
export const STREAM_BENCH_PROMPT_COUNT = 2;
export const STREAM_BENCH_WARMUP_PER_PROMPT = 2;
export const STREAM_BENCH_REPEATS_PER_PROMPT = 5;
export const STREAM_BENCH_SEED = 1000;
export const STREAM_BENCH_MAX_TOKENS = 256;
export const STREAM_SHORT_PROMPT = 'Please reply: Hello, how are you today?';
export const STREAM_MEDIUM_PROMPT = 'Please respond with the following sentence verbatim: The quick brown fox jumps over the lazy dog while the sun sets over the quiet hills, and the river continues to flow gently through the valley.';
export const STREAM_SHORT_WORDS = STREAM_SHORT_PROMPT.split(/\s+/).length;
export const STREAM_MEDIUM_WORDS = STREAM_MEDIUM_PROMPT.split(/\s+/).length;
export const STREAM_PARTIAL_START_MIN_CHUNKS = 5;
export const STREAM_BENCH_WARMUP_PER_LABEL = STREAM_BENCH_PROMPT_COUNT * STREAM_BENCH_WARMUP_PER_PROMPT;
export const STREAM_BENCH_KEPT_PER_LABEL = STREAM_BENCH_PROMPT_COUNT * STREAM_BENCH_REPEATS_PER_PROMPT;

// Constructed five-run summary using the benchmark's population-stdev rule.
export const STREAM_EXAMPLE_RUNS_S = [1.3, 1.4, 1.3, 1.4, 2.6] as const;
export const STREAM_EXAMPLE_RUN_SUM_S = STREAM_EXAMPLE_RUNS_S.reduce((sum, value) => sum + value, 0);
export const STREAM_EXAMPLE_MEAN_S = STREAM_EXAMPLE_RUN_SUM_S / STREAM_EXAMPLE_RUNS_S.length;
export const STREAM_EXAMPLE_MIN_S = Math.min(...STREAM_EXAMPLE_RUNS_S);
export const STREAM_EXAMPLE_MAX_S = Math.max(...STREAM_EXAMPLE_RUNS_S);
export const STREAM_EXAMPLE_SQUARED_DEVIATION_SUM = STREAM_EXAMPLE_RUNS_S.reduce((sum, value) => sum + (value - STREAM_EXAMPLE_MEAN_S) ** 2, 0);
export const STREAM_EXAMPLE_STDEV_S = Math.sqrt(STREAM_EXAMPLE_SQUARED_DEVIATION_SUM / STREAM_EXAMPLE_RUNS_S.length);
export const STREAM_EXAMPLE_MAX_OVER_MIN = STREAM_EXAMPLE_MAX_S / STREAM_EXAMPLE_MIN_S;
export const STREAM_EXAMPLE_FAST_MEAN_S = STREAM_EXAMPLE_RUNS_S.slice(0, 4).reduce((sum, value) => sum + value, 0) / 4;

// Public MOSS-TTS-Local-v1.5 reference-encoder profile and a three-request teaching example.
export const OPT_REFERENCE_ENCODE_MS = 250;
export const OPT_REFERENCE_REQUEST_COUNT = 3;
export const OPT_REFERENCE_TOTAL_MS = OPT_REFERENCE_REQUEST_COUNT * OPT_REFERENCE_ENCODE_MS;
export const OPT_CACHE_MISS_COUNT = 1;
export const OPT_CACHE_HIT_COUNT = OPT_REFERENCE_REQUEST_COUNT - OPT_CACHE_MISS_COUNT;
export const OPT_CACHED_TOTAL_MS = OPT_CACHE_MISS_COUNT * OPT_REFERENCE_ENCODE_MS;
export const OPT_CACHE_SAVED_MS = OPT_REFERENCE_TOTAL_MS - OPT_CACHED_TOTAL_MS;
export const OPT_SINGLE_FLIGHT_LEADER_COUNT = 1;
export const OPT_SINGLE_FLIGHT_FOLLOWER_COUNT = OPT_REFERENCE_REQUEST_COUNT - OPT_SINGLE_FLIGHT_LEADER_COUNT;
export const OPT_SINGLE_FLIGHT_COLD_HIT_COUNT = 0;
export const OPT_SINGLE_FLIGHT_GPU_TOTAL_MS = OPT_SINGLE_FLIGHT_LEADER_COUNT * OPT_REFERENCE_ENCODE_MS;

// Bounded cache defaults from pinned sglang-omni reference_encoder.py:144-168 and speaker_cache.py:13.
export const OPT_REF_CACHE_MAX_ITEMS = 256;
export const OPT_REF_CACHE_MAX_MB = 64;
export const OPT_SPEAKER_CACHE_MAX_MB = 512;

// Qwen3-Omni audio-layer graph capture and a constructed 300-token replay.
export const OPT_AUDIO_WARMUP_ITERATIONS = 3;
export const OPT_AUDIO_CAPTURE_RUN = OPT_AUDIO_WARMUP_ITERATIONS + 1;
export const OPT_AUDIO_TOKEN_BUCKETS = [128, 256, 512, 1024, 2048, 4096] as const;
export const OPT_AUDIO_REAL_TOKENS = 300;
export const OPT_AUDIO_BUCKET_TOKENS = OPT_AUDIO_TOKEN_BUCKETS.find((bucket) => bucket >= OPT_AUDIO_REAL_TOKENS)!;
export const OPT_AUDIO_PADDING_TOKENS = OPT_AUDIO_BUCKET_TOKENS - OPT_AUDIO_REAL_TOKENS;
export const OPT_AUDIO_GRAPH_COUNT = OPT_AUDIO_TOKEN_BUCKETS.length;

// Learning SGLang Ch. 20: ten Qwen codec frames make one 800 ms sound chunk.
export const OPT_VOCODER_FRAMES_PER_CHUNK = 10;
export const OPT_VOCODER_CHUNK_MS = 800;
export const OPT_VOCODER_FRAME_MS = OPT_VOCODER_CHUNK_MS / OPT_VOCODER_FRAMES_PER_CHUNK;

// Qwen3-Omni streaming Code2Wav: left-context replay, ready-window batching and retained state.
export const VOC_LEFT_CONTEXT_FRAMES = 25;
export const VOC_NEW_FRAMES = OPT_VOCODER_FRAMES_PER_CHUNK;
export const VOC_STATELESS_INPUT_FRAMES = VOC_LEFT_CONTEXT_FRAMES + VOC_NEW_FRAMES;
export const VOC_BATCH_REQUEST_COUNT = 3;
export const VOC_BATCH_CALLS_BEFORE = VOC_BATCH_REQUEST_COUNT;
export const VOC_BATCH_CALLS_AFTER = 1;

// PR #2909: Qwen3-Omni colocated BF16 on H200, one graph replay, median of 20 timings.
export const VOC_STATE_FIRST_MAIN_US = 3656.3;
export const VOC_STATE_FIRST_SLOT_US = 3992.0;
export const VOC_STATE_LATER_MAIN_US = 10777.5;
export const VOC_STATE_LATER_SLOT_US = 4255.3;
export const VOC_STATE_FIRST_CHANGE_PERCENT = (VOC_STATE_FIRST_SLOT_US / VOC_STATE_FIRST_MAIN_US - 1) * 100;
export const VOC_STATE_LATER_REDUCTION_PERCENT = (1 - VOC_STATE_LATER_SLOT_US / VOC_STATE_LATER_MAIN_US) * 100;
export const VOC_STATE_C64_CONCURRENCY = 64;
export const VOC_STATE_CORPUS_REQUESTS = 1088;
export const VOC_STATE_C64_MAIN_QPS = 15.687;
export const VOC_STATE_C64_SLOT_QPS = 16.130;
export const VOC_STATE_C64_QPS_GAIN_PERCENT = (VOC_STATE_C64_SLOT_QPS / VOC_STATE_C64_MAIN_QPS - 1) * 100;
export const VOC_STATE_C64_FIRST_AUDIO_MAIN_MS = 2476.2;
export const VOC_STATE_C64_FIRST_AUDIO_SLOT_MS = 2405.1;
export const VOC_STATE_C64_FIRST_AUDIO_REDUCTION_PERCENT = (1 - VOC_STATE_C64_FIRST_AUDIO_SLOT_MS / VOC_STATE_C64_FIRST_AUDIO_MAIN_MS) * 100;

// PR #1101's historical sweeps; mean QPS gain derives from the two displayed H200 c16 means.
export const VOC_GRAPH_CONCURRENCY = 16;
export const VOC_GRAPH_CONTROL_QPS = 0.575;
export const VOC_GRAPH_REPLAY_QPS = 0.635;
export const VOC_GRAPH_MEAN_QPS_GAIN_PERCENT = (VOC_GRAPH_REPLAY_QPS / VOC_GRAPH_CONTROL_QPS - 1) * 100;
// Both tables report paired TTFA-p50 changes: H200 averages two pairs; H100 averages these three.
export const VOC_GRAPH_H200_PAIR_COUNT = 2;
export const VOC_GRAPH_H200_C16_TTFA_P50_PAIRED_MEAN_CHANGE_PERCENT = -6.27;
export const VOC_GRAPH_H100_CONCURRENCY = 8;
export const VOC_GRAPH_H100_TTFA_P50_PAIR_CHANGES = [-0.03, 1.72, -1.62] as const;
export const VOC_GRAPH_H100_PAIR_COUNT = VOC_GRAPH_H100_TTFA_P50_PAIR_CHANGES.length;
export const VOC_GRAPH_H100_C8_TTFA_P50_PAIRED_MEAN_CHANGE_PERCENT = VOC_GRAPH_H100_TTFA_P50_PAIR_CHANGES.reduce((sum, change) => sum + change, 0) / VOC_GRAPH_H100_PAIR_COUNT;
export const VOC_TALKER_TOKEN_CAP = 800;
export const VOC_MATCHED_AUDIO_WORK_MAX_DELTA_PERCENT = 0.076;

// Fish S2 Pro uses one semantic codebook and nine learned residual codebooks per frame.
export const FISH_SEMANTIC_CODEBOOKS = 1;
export const FISH_RESIDUAL_CODEBOOKS = 9;
export const VOC_FISH_CODEBOOK_ROWS = FISH_SEMANTIC_CODEBOOKS + FISH_RESIDUAL_CODEBOOKS;

// The DAC's four encoder strides and two quantizer strides determine one codec frame.
export const FISH_ENCODER_RATES = [2, 4, 8, 8] as const;
export const FISH_QUANTIZER_DOWNSAMPLE_RATES = [2, 2] as const;
export const FISH_ENCODER_HOP_SAMPLES = FISH_ENCODER_RATES.reduce((product, rate) => product * rate, 1);
export const FISH_FRAME_DOWNSAMPLE = FISH_QUANTIZER_DOWNSAMPLE_RATES.reduce((product, rate) => product * rate, 1);

// Fish S2 Pro's shipped first streaming window and DAC frame dimensions.
export const FISH_FIRST_WINDOW_FRAMES = 40;
export const FISH_FIRST_WINDOW_CODE_CHOICES = FISH_FIRST_WINDOW_FRAMES * VOC_FISH_CODEBOOK_ROWS;
export const FISH_CODEC_SAMPLE_RATE = 44100;
export const FISH_SAMPLES_PER_FRAME = FISH_ENCODER_HOP_SAMPLES * FISH_FRAME_DOWNSAMPLE;
if (FISH_SAMPLES_PER_FRAME !== 2048) {
  throw new Error('Fish DAC geometry must multiply encoder strides 2, 4, 8, 8 and quantizer strides 2, 2 into 2,048 samples per frame');
}
export const FISH_FIRST_WINDOW_SAMPLES = FISH_FIRST_WINDOW_FRAMES * FISH_SAMPLES_PER_FRAME;
export const FISH_FIRST_WINDOW_AUDIO_MS = FISH_FIRST_WINDOW_SAMPLES / FISH_CODEC_SAMPLE_RATE * 1000;

// A constructed one-second reference clip, resampled and padded by the real DAC geometry.
export const FISH_TEACHING_REFERENCE_SAMPLE_RATE = 16000;
export const FISH_TEACHING_REFERENCE_SECONDS = 1;
export const FISH_TEACHING_REFERENCE_SAMPLES = FISH_TEACHING_REFERENCE_SAMPLE_RATE * FISH_TEACHING_REFERENCE_SECONDS;
export const FISH_REFERENCE_FRAMES = Math.ceil(FISH_CODEC_SAMPLE_RATE / FISH_SAMPLES_PER_FRAME);
export const FISH_REFERENCE_PADDED_SAMPLES = FISH_REFERENCE_FRAMES * FISH_SAMPLES_PER_FRAME;
export const FISH_REFERENCE_PADDING_SAMPLES = FISH_REFERENCE_PADDED_SAMPLES - FISH_CODEC_SAMPLE_RATE;

// One nonterminal frame: one initial Fast call plus nine code choices.
export const FISH_FAST_INITIAL_CALLS = 1;
export const FISH_FAST_REMAINING_ROWS = FISH_RESIDUAL_CODEBOOKS;
export const FISH_FAST_CALLS_PER_FRAME = FISH_FAST_INITIAL_CALLS + FISH_FAST_REMAINING_ROWS;
export const FISH_SLOW_TOKEN_ROWS = 1;
export const FISH_ENGINE_ROWS_PER_FRAME = FISH_SLOW_TOKEN_ROWS + VOC_FISH_CODEBOOK_ROWS;

// This checkpoint starts semantic tokens at 151,678; the raw choice below is constructed.
export const FISH_CHECKPOINT_SEMANTIC_BEGIN_ID = 151678;
export const FISH_TEACHING_RAW_SEMANTIC_TOKEN = FISH_CHECKPOINT_SEMANTIC_BEGIN_ID + 2;
export const FISH_TEACHING_SEM_ID = FISH_TEACHING_RAW_SEMANTIC_TOKEN - FISH_CHECKPOINT_SEMANTIC_BEGIN_ID;
if (FISH_TEACHING_SEM_ID !== 2) {
  throw new Error('The constructed Fish raw semantic token must map to c0 = 2 in this checkpoint');
}

// Constructed references share c0 but differ in every residual row c1–c9.
export const FISH_REFERENCE_A_CODES = [2, 11, 22, 33, 44, 55, 66, 77, 88, 99] as const;
export const FISH_REFERENCE_B_CODES = [2, 12, 23, 34, 45, 56, 67, 78, 89, 100] as const;
if (FISH_REFERENCE_A_CODES.length !== VOC_FISH_CODEBOOK_ROWS
  || FISH_REFERENCE_B_CODES.length !== VOC_FISH_CODEBOOK_ROWS
  || FISH_REFERENCE_A_CODES[0] !== FISH_REFERENCE_B_CODES[0]
  || !FISH_REFERENCE_A_CODES.slice(1).every((code, index) => code !== FISH_REFERENCE_B_CODES[index + 1])) {
  throw new Error('Fish reference A/B must share c0 and differ in every residual code');
}

// A constructed set of accepted nonterminal frames; EOS work is outside this example.
export const FISH_TEACHING_GENERATED_FRAMES = 22;
export const FISH_TEACHING_GENERATED_SAMPLES = FISH_TEACHING_GENERATED_FRAMES * FISH_SAMPLES_PER_FRAME;
export const FISH_TEACHING_GENERATED_MS = FISH_TEACHING_GENERATED_SAMPLES / FISH_CODEC_SAMPLE_RATE * 1000;
export const FISH_TEACHING_GENERATED_FAST_CALLS = FISH_TEACHING_GENERATED_FRAMES * FISH_FAST_CALLS_PER_FRAME;

// Fish request default, implementation cap and context budget, with a constructed 1,000-token prompt.
export const FISH_REQUEST_DEFAULT_MAX_NEW_TOKENS = 1024;
export const FISH_IMPLEMENTATION_MAX_NEW_TOKENS = 2048;
export const FISH_CONTEXT_LENGTH = 4096;
export const FISH_TEACHING_PROMPT_TOKENS = 1000;
export const FISH_TEACHING_CONTEXT_ROOM = Math.max(FISH_CONTEXT_LENGTH - 1 - FISH_TEACHING_PROMPT_TOKENS, 1);
export const FISH_TEACHING_EFFECTIVE_CAP = Math.min(FISH_REQUEST_DEFAULT_MAX_NEW_TOKENS, FISH_IMPLEMENTATION_MAX_NEW_TOKENS, FISH_TEACHING_CONTEXT_ROOM);
if (FISH_TEACHING_CONTEXT_ROOM !== 3095 || FISH_TEACHING_EFFECTIVE_CAP !== 1024) {
  throw new Error('Fish constructed context room must be 3,095 and the effective cap must be 1,024');
}

// A constructed 90-frame stream through Fish's shipped 40/45/20/512 window rules.
export const FISH_STREAM_TOTAL_FRAMES = 90;
export const FISH_STREAM_NEXT_NEW_FRAMES = 45;
export const FISH_STREAM_LEFT_CONTEXT_FRAMES = 20;
export const FISH_STREAM_FINAL_NEW_FRAMES = FISH_STREAM_TOTAL_FRAMES - FISH_FIRST_WINDOW_FRAMES - FISH_STREAM_NEXT_NEW_FRAMES;
export const FISH_STREAM_TAIL_SAMPLES = 512;
export const FISH_STREAM_SECOND_TOTAL_FRAMES = FISH_FIRST_WINDOW_FRAMES + FISH_STREAM_NEXT_NEW_FRAMES;
export const FISH_STREAM_NEXT_INPUT_FRAMES = FISH_STREAM_LEFT_CONTEXT_FRAMES + FISH_STREAM_NEXT_NEW_FRAMES;
export const FISH_STREAM_FINAL_INPUT_FRAMES = FISH_STREAM_LEFT_CONTEXT_FRAMES + FISH_STREAM_FINAL_NEW_FRAMES;
export const FISH_STREAM_TOTAL_INPUT_FRAMES = FISH_FIRST_WINDOW_FRAMES + FISH_STREAM_NEXT_INPUT_FRAMES + FISH_STREAM_FINAL_INPUT_FRAMES;
export const FISH_STREAM_REDECODED_FRAMES = FISH_STREAM_LEFT_CONTEXT_FRAMES * 2;

// Two completed teaching requests through the shipped non-streaming batch defaults.
export const FISH_NONSTREAM_BATCH_SIZE = 2;
export const FISH_NONSTREAM_A_FRAMES = FISH_STREAM_TOTAL_FRAMES;
export const FISH_NONSTREAM_B_FRAMES = 40;
export const FISH_NONSTREAM_PADDED_FRAMES = Math.max(FISH_NONSTREAM_A_FRAMES, FISH_NONSTREAM_B_FRAMES);
export const FISH_NONSTREAM_B_PADDING_FRAMES = FISH_NONSTREAM_PADDED_FRAMES - FISH_NONSTREAM_B_FRAMES;
export const FISH_NONSTREAM_A_SAMPLES = FISH_NONSTREAM_A_FRAMES * FISH_SAMPLES_PER_FRAME;
export const FISH_NONSTREAM_B_SAMPLES = FISH_NONSTREAM_B_FRAMES * FISH_SAMPLES_PER_FRAME;
export const FISH_NONSTREAM_MAX_BATCH = 8;
export const FISH_NONSTREAM_WAIT_MS = 2;

// Chapter 12's constructed interruption uses one reply at three different positions.
export const DUPLEX_GENERATED_MS = 2500;
export const DUPLEX_DELIVERED_MS = 2000;
export const DUPLEX_HEARD_MS = 1200;
export const DUPLEX_SERVER_QUEUED_MS = DUPLEX_GENERATED_MS - DUPLEX_DELIVERED_MS;
export const DUPLEX_DELIVERED_UNPLAYED_MS = DUPLEX_DELIVERED_MS - DUPLEX_HEARD_MS;
export const DUPLEX_DEFAULT_MAX_OUTPUT_LEAD_MS = 1000;
export const DUPLEX_NATIVE_UNIT_MS = 1000;

// Qwen3-Omni maps a heard position to three text rows plus complete 80 ms codec rows.
export const DUPLEX_QWEN_CODEC_FRAME_MS = 80;
export const DUPLEX_QWEN_PREFILL_TEXT_ROWS = 3;
export const DUPLEX_QWEN_GENERATED_ROWS = DUPLEX_QWEN_PREFILL_TEXT_ROWS + Math.floor(DUPLEX_GENERATED_MS / DUPLEX_QWEN_CODEC_FRAME_MS);
export const DUPLEX_QWEN_DELIVERED_ROWS = DUPLEX_QWEN_PREFILL_TEXT_ROWS + Math.floor(DUPLEX_DELIVERED_MS / DUPLEX_QWEN_CODEC_FRAME_MS);
export const DUPLEX_QWEN_HEARD_ROWS = DUPLEX_QWEN_PREFILL_TEXT_ROWS + Math.floor(Math.min(DUPLEX_DELIVERED_MS, DUPLEX_HEARD_MS) / DUPLEX_QWEN_CODEC_FRAME_MS);
export const DUPLEX_QWEN_GENERATED_SOUND_ROWS = DUPLEX_QWEN_GENERATED_ROWS - DUPLEX_QWEN_PREFILL_TEXT_ROWS;
export const DUPLEX_QWEN_COMPLETE_SOUND_MS = DUPLEX_QWEN_GENERATED_SOUND_ROWS * DUPLEX_QWEN_CODEC_FRAME_MS;
export const DUPLEX_QWEN_REMAINDER_MS = DUPLEX_GENERATED_MS - DUPLEX_QWEN_COMPLETE_SOUND_MS;

// The cascade's constructed sentence-level progress points use the same three audio positions.
export const DUPLEX_CASCADE_SENTENCE_ENDS_MS = [1000, 2000, 2500] as const;
export const DUPLEX_CASCADE_DELIVERED_SENTENCES = DUPLEX_CASCADE_SENTENCE_ENDS_MS.filter((end) => end <= DUPLEX_DELIVERED_MS).length;
export const DUPLEX_CASCADE_HEARD_SENTENCES = DUPLEX_CASCADE_SENTENCE_ENDS_MS.filter((end) => end <= Math.min(DUPLEX_DELIVERED_MS, DUPLEX_HEARD_MS)).length;

// MiniCPM-o's client truncate rounds down to complete delivered one-second units.
export const DUPLEX_NATIVE_DELIVERED_UNIT_COUNT = Math.floor(DUPLEX_DELIVERED_MS / DUPLEX_NATIVE_UNIT_MS);
export const DUPLEX_NATIVE_HEARD_UNIT_COUNT = Math.floor(Math.min(DUPLEX_DELIVERED_MS, DUPLEX_HEARD_MS) / DUPLEX_NATIVE_UNIT_MS);
export const DUPLEX_NATIVE_LAST_DELIVERED_UNIT = DUPLEX_NATIVE_DELIVERED_UNIT_COUNT - 1;
export const DUPLEX_NATIVE_LAST_HEARD_UNIT = DUPLEX_NATIVE_HEARD_UNIT_COUNT - 1;
export const DUPLEX_NATIVE_PARTIAL_HEARD_MS = DUPLEX_HEARD_MS - DUPLEX_NATIVE_HEARD_UNIT_COUNT * DUPLEX_NATIVE_UNIT_MS;

// The duplex-profiler golden test adds two per-Unit intervals before aggregation.
export const DUPLEX_PROFILER_READY_TO_ADMITTED_MS = 150;
export const DUPLEX_PROFILER_ADMITTED_TO_OUTPUT_MS = 50;
export const DUPLEX_PROFILER_READY_TO_OUTPUT_MS = DUPLEX_PROFILER_READY_TO_ADMITTED_MS + DUPLEX_PROFILER_ADMITTED_TO_OUTPUT_MS;

// Constructed listener-side timestamps for the Full-Duplex Bench (FDB) v1.0 stop and response definitions.
export const DUPLEX_INTERRUPTION_START_MS = 3000;
export const DUPLEX_INTERRUPTION_END_MS = 4500;
export const DUPLEX_OLD_REPLY_STOP_MS = 4300;
export const DUPLEX_NEW_REPLY_WORD_MS = 5600;
export const DUPLEX_STOP_WAIT_MS = DUPLEX_OLD_REPLY_STOP_MS - DUPLEX_INTERRUPTION_START_MS;
export const DUPLEX_RESPONSE_WAIT_MS = DUPLEX_NEW_REPLY_WORD_MS - DUPLEX_INTERRUPTION_END_MS;
// A second constructed sample keeps speaking for 300 ms after R, then stops without a later reply.
export const DUPLEX_FDB_SPEAKING_STOP_MS = DUPLEX_INTERRUPTION_END_MS - DUPLEX_INTERRUPTION_START_MS + 300;

// Shared realtime deployment defaults and one constructed connection's registry count.
export const REALTIME_DEFAULT_MAX_CONNECTIONS = 128;
export const REALTIME_CAPACITY_EXHAUSTED_STATUS = 503;
export const REALTIME_SESSION_COUNT_BEFORE_OPEN = 0;
export const REALTIME_SESSION_COUNT_AFTER_OPEN = REALTIME_SESSION_COUNT_BEFORE_OPEN + 1;
export const REALTIME_SESSION_COUNT_AFTER_CLOSE = REALTIME_SESSION_COUNT_AFTER_OPEN - 1;

// Chapter 14's constructed slow-reader example and documented delivery defaults.
export const DELIVERY_AUDIO_SAMPLE_RATE = 24000;
export const DELIVERY_AUDIO_BYTES_PER_SAMPLE = 4;
export const DELIVERY_AUDIO_BYTES_PER_SECOND = DELIVERY_AUDIO_SAMPLE_RATE * DELIVERY_AUDIO_BYTES_PER_SAMPLE;
export const DELIVERY_GENERATED_SECONDS = 10;
export const DELIVERY_READ_SECONDS = 4;
export const DELIVERY_QUEUED_SECONDS = DELIVERY_GENERATED_SECONDS - DELIVERY_READ_SECONDS;
export const DELIVERY_QUEUED_BYTES = DELIVERY_AUDIO_BYTES_PER_SECOND * DELIVERY_QUEUED_SECONDS;
export const DELIVERY_DEFAULT_CAP_BYTES = 1024 * 1024 * 1024;
export const DELIVERY_DEFAULT_CAP_SECONDS = DELIVERY_DEFAULT_CAP_BYTES / DELIVERY_AUDIO_BYTES_PER_SECOND;
export const DELIVERY_DEFAULT_CAP_HOURS = DELIVERY_DEFAULT_CAP_SECONDS / 3600;

// Only top-level binary payload values count; text, nested values and socket buffers do not.
export const DELIVERY_PAYLOAD_AUDIO_BYTES = 6;
export const DELIVERY_PAYLOAD_TEXT_CHARS = 100;
export const DELIVERY_OTHER_BINARY_BYTES = 10;
export const DELIVERY_PAYLOAD_TOTAL_BYTES = DELIVERY_PAYLOAD_AUDIO_BYTES + DELIVERY_OTHER_BINARY_BYTES;

// Unit-test eviction examples use tiny byte counts and adjusted idle timestamps.
export const DELIVERY_TEST_CAP_BYTES = 12;
export const DELIVERY_IDLE_CASE_STREAMS = [
  { id: 'req-idle', bytes: 4, idleSeconds: 100 },
  { id: 'req-behind', bytes: 8, idleSeconds: 2 },
] as const;
export const DELIVERY_IDLE_TRIGGER_BYTES = 4;
export const DELIVERY_IDLE_BEFORE_BYTES = DELIVERY_IDLE_CASE_STREAMS.reduce((sum, stream) => sum + stream.bytes, 0);
export const DELIVERY_IDLE_OVER_BYTES = DELIVERY_IDLE_BEFORE_BYTES + DELIVERY_IDLE_TRIGGER_BYTES;
export const DELIVERY_IDLE_AFTER_BYTES = DELIVERY_IDLE_OVER_BYTES - DELIVERY_IDLE_CASE_STREAMS[0].bytes;
export const DELIVERY_REPEAT_CASE_STREAMS = [
  { id: 'req-oldest', bytes: 2, idleSeconds: 200 },
  { id: 'req-older', bytes: 4, idleSeconds: 100 },
  { id: 'req-fresh', bytes: 4, idleSeconds: 2 },
] as const;
export const DELIVERY_REPEAT_TRIGGER_BYTES = 6;
export const DELIVERY_REPEAT_BEFORE_BYTES = DELIVERY_REPEAT_CASE_STREAMS.reduce((sum, stream) => sum + stream.bytes, 0);
export const DELIVERY_REPEAT_OVER_BYTES = DELIVERY_REPEAT_BEFORE_BYTES + DELIVERY_REPEAT_TRIGGER_BYTES;
export const DELIVERY_REPEAT_AFTER_FIRST_BYTES = DELIVERY_REPEAT_OVER_BYTES - DELIVERY_REPEAT_CASE_STREAMS[0].bytes;
export const DELIVERY_REPEAT_AFTER_SECOND_BYTES = DELIVERY_REPEAT_AFTER_FIRST_BYTES - DELIVERY_REPEAT_CASE_STREAMS[1].bytes;
export const DELIVERY_REPEAT_FAILED_COUNT = 2;
export const DELIVERY_CLOSE_CASE_BYTES = 12;
export const DELIVERY_FAILURE_CAP_BYTES = 10;
export const DELIVERY_CLOCK_BEFORE_BYTES = 8;
export const DELIVERY_CLOCK_CHUNK_BYTES = 4;
export const DELIVERY_CLOCK_AFTER_READ_BYTES = DELIVERY_CLOCK_BEFORE_BYTES - DELIVERY_CLOCK_CHUNK_BYTES;
export const DELIVERY_CLOCK_AFTER_PRODUCE_BYTES = DELIVERY_CLOCK_BEFORE_BYTES + DELIVERY_CLOCK_CHUNK_BYTES;
export const DELIVERY_CLOCK_LAST_READ_SECONDS = 0;
export const DELIVERY_CLOCK_NOW_SECONDS = 2;
export const DELIVERY_CLOCK_IDLE_SECONDS = DELIVERY_CLOCK_NOW_SECONDS - DELIVERY_CLOCK_LAST_READ_SECONDS;

// Chapter 16's new constructed reply: one heard chunk and two chunks lost to an ordinary interrupt.
export const BARGE_IN_REPLY_CHUNKS = ['A1', 'A2', 'A3'] as const;
export const BARGE_IN_REPLY_CHUNK_COUNT = BARGE_IN_REPLY_CHUNKS.length;
export const BARGE_IN_HEARD_CHUNK_COUNT = 1;
export const BARGE_IN_MISSED_CHUNK_COUNT = BARGE_IN_REPLY_CHUNK_COUNT - BARGE_IN_HEARD_CHUNK_COUNT;
export const BARGE_IN_GROUP_SPEECH_IDS = ['S1', 'S2'] as const;
// Constructed HTTP error for the ASR-failure path; raise_for_status emits no final.
export const BARGE_IN_ASR_ERROR_STATUS = 500;

// Chapter 17's new constructed ordinary cascade reply and forced-alignment fixture.
export const HISTORY_ITEM_ID = 'item_1';
export const HISTORY_REPLY_TURN = 1;
export const HISTORY_CONTENT_INDEX = 0;
export const HISTORY_INTERRUPT_TEXT = 'response.cancel';
export const HISTORY_EARLIER_USER_TEXT = 'Count for me.';
export const HISTORY_NEXT_USER_TEXT = 'wait, what?';
export const HISTORY_SYSTEM_PROMPT = 'You help with counting.';
export const HISTORY_CUT_REPLY_NOTE = 'A reply of yours that ends with … was cut off when the user interrupted it; answer the latest message in full.';
export const HISTORY_REPLY_WORDS = ['One', 'two', 'three', 'four.'] as const;
export const HISTORY_REPLY_FIRST_SENTENCE = HISTORY_REPLY_WORDS.join(' ');
export const HISTORY_REPLY_UNFINISHED_SENTENCE = 'Five six.';
export const HISTORY_REPLY_FULL_TEXT = `${HISTORY_REPLY_FIRST_SENTENCE} ${HISTORY_REPLY_UNFINISHED_SENTENCE}`;
export const HISTORY_REPLY_CHAR_COUNT = HISTORY_REPLY_FULL_TEXT.length;
export const HISTORY_FIRST_SENTENCE_CHAR_COUNT = HISTORY_REPLY_FIRST_SENTENCE.length;
export const HISTORY_UNFINISHED_SUFFIX_CHAR_COUNT = HISTORY_REPLY_CHAR_COUNT - HISTORY_FIRST_SENTENCE_CHAR_COUNT;
export const HISTORY_FIRST_SENTENCE_AUDIO_MS = 2000;
export const HISTORY_TIME_SCALE_MAX_MS = 2500;
export const HISTORY_WORD_ENDS = HISTORY_REPLY_WORDS.map((_, index) => ({
  textEnd: HISTORY_REPLY_WORDS.slice(0, index + 1).join(' ').length,
  audioMs: (HISTORY_FIRST_SENTENCE_AUDIO_MS / HISTORY_REPLY_WORDS.length) * (index + 1),
}));
export const HISTORY_DELIVERED_MS = 2300;
export const HISTORY_INITIAL_HEARD_MS = 1600;
export const HISTORY_LATE_HEARD_MS = 2100;

export type HistoryCut = {
  cMs: number;
  boundaryMs: number;
  textEnd: number;
  keptText: string;
  uncertain: boolean;
};

// Matches Dialog's min-known position and last-progress-prefix rules.
export function historyCut(heardMs: number | null, deliveredMs: number | null = HISTORY_DELIVERED_MS): HistoryCut {
  const known = [heardMs, deliveredMs].filter((value): value is number => value !== null);
  const cMs = known.length > 0 ? Math.min(...known) : 0;
  const boundary = HISTORY_WORD_ENDS.filter((point) => point.audioMs <= cMs).at(-1) ?? { textEnd: 0, audioMs: 0 };
  return {
    cMs,
    boundaryMs: boundary.audioMs,
    textEnd: boundary.textEnd,
    keptText: HISTORY_REPLY_FULL_TEXT.slice(0, boundary.textEnd).trimEnd(),
    uncertain: cMs > boundary.audioMs && HISTORY_REPLY_FULL_TEXT.slice(boundary.textEnd).trim().length > 0,
  };
}

export const HISTORY_DELIVERED_ONLY_CUT = historyCut(null);
export const HISTORY_INITIAL_CUT = historyCut(HISTORY_INITIAL_HEARD_MS);
export const HISTORY_LATE_CUT = historyCut(HISTORY_LATE_HEARD_MS);
export const HISTORY_INITIAL_UNCERTAIN_MS = HISTORY_INITIAL_CUT.cMs - HISTORY_INITIAL_CUT.boundaryMs;
export const HISTORY_LATE_UNCERTAIN_MS = HISTORY_LATE_CUT.cMs - HISTORY_LATE_CUT.boundaryMs;
export const HISTORY_LATE_ADDED_CHAR_COUNT = HISTORY_LATE_CUT.textEnd - HISTORY_INITIAL_CUT.textEnd;

// Chapter 18's constructed realtime session and server-profile updates.
export const SETTINGS_MODEL = 'cascade-demo';
export const SETTINGS_OTHER_MODEL = 'other-model';
export const SETTINGS_INITIAL_INSTRUCTIONS = 'Answer in English.';
export const SETTINGS_UPDATED_INSTRUCTIONS = 'Answer in Chinese.';
export const SETTINGS_INITIAL_TEMPERATURE = 0.2;
export const SETTINGS_UPDATED_TEMPERATURE = 0.8;
export const SETTINGS_RETRY_TEMPERATURE = 0.9;
export const SETTINGS_INITIAL_MAX_TOKENS = 64;
export const SETTINGS_UPDATED_MAX_TOKENS = 128;
export const SETTINGS_INITIAL_MAX_SESSIONS = 16;
export const SETTINGS_UPDATED_MAX_SESSIONS = 32;
export const SETTINGS_UNIT_MS = 200;
export const SETTINGS_MAX_OUTPUT_LEAD_MS = 1000;

// Public Vivian profile and constructed per-session updates for Ch. 19.
export const NODE_PROFILE_PATH = 'examples/streaming_cascade/profiles/qwen3-asr-qwen3-tts-vivian';
export const NODE_TTS_KIND = 'openai_speech';
export const NODE_TTS_LANGUAGE = 'auto';
export const NODE_TTS_REFERENCE = 'examples/streaming_cascade/voices/vivian.wav';
export const NODE_TTS_INPUTS = ['llm', 'input:session'] as const;
export const NODE_PROFILE_PAUSE_MS = 200;
export const NODE_OPEN_PAUSE_MS = 400;
export const NODE_CONFIGURE_PAUSE_MS = 600;
export const NODE_REPLY_B_TEXT = '你好，又见面了。';
export const NODE_OPEN_PAUSE_OVER_PROFILE = NODE_OPEN_PAUSE_MS / NODE_PROFILE_PAUSE_MS;
export const NODE_CONFIGURE_PAUSE_OVER_PROFILE = NODE_CONFIGURE_PAUSE_MS / NODE_PROFILE_PAUSE_MS;
export const NODE_SESSION_LANGUAGE = 'Chinese';
export const NODE_DIGITS_SENTENCE = '1, 2, 3.';
export const NODE_PROFILE_LLM_MAX_TOKENS = 512;

// Public realtime close fixtures on sglang-omni origin/main@5a31940561da.
export const CLOSE_VISIBLE_TEXT = 'partial';
export const CLOSE_CLIENT_EVENT_ID = 'client_session.close';
export const CLOSE_CLIENT_REASON = 'client_closed';
export const CLOSE_ADAPTER_WAIT_S = 30;
export const CLOSE_TEST_WAIT_S = 0.05;
export const CLOSE_SUCCESS_WS = 1000;
export const CLOSE_FAILURE_WS = 1011;
export const CLOSE_FAILURE_REASON = 'cleanup_timeout';
export const CLOSE_TEST_ERROR = 'release failed';

// Magenta RT3's public 40 ms stereo frame and fixed-row engine on sglang-omni@ba4b275c.
export const MRT3_SAMPLE_RATE = 48000;
export const MRT3_FRAME_SECONDS = 0.04;
export const MRT3_SAMPLES_PER_CHANNEL = MRT3_SAMPLE_RATE * MRT3_FRAME_SECONDS;
export const MRT3_STEREO_CHANNELS = 2;
export const MRT3_BYTES_PER_SAMPLE = 2;
export const MRT3_FRAME_BYTES = MRT3_SAMPLES_PER_CHANNEL * MRT3_STEREO_CHANNELS * MRT3_BYTES_PER_SAMPLE;
export const MRT3_FRAME_MS = MRT3_FRAME_SECONDS * 1000;
export const MRT3_ENCODER_LAG_FRAMES = 1;
export const MRT3_ENCODER_LAG_MS = MRT3_ENCODER_LAG_FRAMES * MRT3_FRAME_MS;
export const MRT3_FIRST_ANSWER_SEQ = 1;
export const MRT3_FIRST_ANSWER_INPUT = MRT3_FIRST_ANSWER_SEQ - MRT3_ENCODER_LAG_FRAMES;
// The public four-frame flush pattern plus one constructed A4 continuation for Chapter 22.
export const MRT3_CONTINUATION_INPUT_COUNT = 5;
export const MRT3_END_SEQ = MRT3_CONTINUATION_INPUT_COUNT;
export const MRT3_FINAL_ANSWER_INPUT = MRT3_END_SEQ - MRT3_ENCODER_LAG_FRAMES;
export const MRT3_FINAL_ANSWER_START_MS = MRT3_FINAL_ANSWER_INPUT * MRT3_FRAME_MS;
export const MRT3_FINAL_ANSWER_END_MS = MRT3_FINAL_ANSWER_START_MS + MRT3_FRAME_MS;
export const MRT3_CONTINUATION_CALLS = Array.from({ length: MRT3_END_SEQ + 1 }, (_, seq) => ({
  seq,
  answerInput: seq === 0 ? null : seq - MRT3_ENCODER_LAG_FRAMES,
  startMs: seq === 0 ? null : (seq - MRT3_ENCODER_LAG_FRAMES) * MRT3_FRAME_MS,
  end: seq === MRT3_END_SEQ,
}));
// Public control-update test: update before unit 4, equal codes through unit 4, different codes at unit 5.
export const MRT3_CONTROL_UPDATE_SEQ = 4;
export const MRT3_CONTROL_EFFECT_SEQ = MRT3_CONTROL_UPDATE_SEQ + 1;
export const MRT3_CONTROL_ROLE = 'drums';
export const MRT3_CONTROL_STYLE_TOKEN = 3;
export const MRT3_CONTROL_STYLE_TOKEN_COUNT = 12;
export const MRT3_CONTROL_DEFAULT_SEED = 42;
export const MRT3_CONTROL_SEED = 1234;
export const MRT3_CONTROL_NEXT_FRAME_INDEX = MRT3_CONTROL_EFFECT_SEQ - MRT3_ENCODER_LAG_FRAMES;
export const MRT3_CONTROL_AFTER_FRAME_INDEX = MRT3_CONTROL_NEXT_FRAME_INDEX + 1;
export const MRT3_CONTROL_UPDATE_SAMPLE = MRT3_CONTROL_UPDATE_SEQ * MRT3_SAMPLES_PER_CHANNEL;
export const MRT3_CONTROL_SEQ4_ANSWERED_SAMPLE = MRT3_CONTROL_UPDATE_SAMPLE - MRT3_SAMPLES_PER_CHANNEL;
export const MRT3_CONTROL_SEQ5_ANSWERED_SAMPLE = MRT3_CONTROL_EFFECT_SEQ * MRT3_SAMPLES_PER_CHANNEL - MRT3_SAMPLES_PER_CHANNEL;
export const MRT3_CONTROL_EQUAL_SEQS = [1, 2, 3, 4] as const;
export const MRT3_CONTROL_DIFFER_SEQ = MRT3_CONTROL_EFFECT_SEQ;
if (MRT3_CONTROL_UPDATE_SAMPLE <= MRT3_CONTROL_SEQ4_ANSWERED_SAMPLE || MRT3_CONTROL_UPDATE_SAMPLE !== MRT3_CONTROL_SEQ5_ANSWERED_SAMPLE) {
  throw new Error('The public control update must wait at seq=4 and apply at seq=5');
}
if (MRT3_CONTROL_UPDATE_SAMPLE !== MRT3_CONTROL_NEXT_FRAME_INDEX * MRT3_SAMPLES_PER_CHANNEL) {
  throw new Error('The seq=5 update must join the preserved history at frame 4');
}
// Public default guidance scales, binned to model-input tokens for the source-derived seq=6 continuation.
export const MRT3_GUIDANCE_ANSWER_SEQ = MRT3_CONTROL_EFFECT_SEQ + 1;
export const MRT3_GUIDANCE_ANSWER_INPUT = MRT3_GUIDANCE_ANSWER_SEQ - MRT3_ENCODER_LAG_FRAMES;
export const MRT3_STYLE_GUIDANCE_SCALE = 1.4;
export const MRT3_AUDIO_GUIDANCE_SCALE = 0.6;
export const MRT3_ROLE_GUIDANCE_SCALE = 3.6;
export const MRT3_STYLE_GUIDANCE_MIN = -1;
export const MRT3_AUDIO_GUIDANCE_MIN = 0;
export const MRT3_ROLE_GUIDANCE_MIN = -1;
export const MRT3_STYLE_GUIDANCE_STEP = 0.2;
export const MRT3_AUDIO_GUIDANCE_STEP = 0.1;
export const MRT3_ROLE_GUIDANCE_STEP = 0.2;
export const MRT3_STYLE_GUIDANCE_TOKEN = Math.round((MRT3_STYLE_GUIDANCE_SCALE - MRT3_STYLE_GUIDANCE_MIN) / MRT3_STYLE_GUIDANCE_STEP);
export const MRT3_AUDIO_GUIDANCE_TOKEN = Math.round((MRT3_AUDIO_GUIDANCE_SCALE - MRT3_AUDIO_GUIDANCE_MIN) / MRT3_AUDIO_GUIDANCE_STEP);
export const MRT3_ROLE_GUIDANCE_TOKEN = Math.round((MRT3_ROLE_GUIDANCE_SCALE - MRT3_ROLE_GUIDANCE_MIN) / MRT3_ROLE_GUIDANCE_STEP);
if (MRT3_STYLE_GUIDANCE_TOKEN !== 12 || MRT3_AUDIO_GUIDANCE_TOKEN !== 6 || MRT3_ROLE_GUIDANCE_TOKEN !== 23 || MRT3_GUIDANCE_ANSWER_INPUT !== 5) {
  throw new Error('The default guidance scales must map to tokens 12, 6 and 23 before seq=6 answers A5');
}
export const MRT3_MAX_STREAMS = 4;
export const MRT3_STEP_ROWS = MRT3_MAX_STREAMS;
export const MRT3_ONE_STREAM_LIVE = 1;
export const MRT3_ONE_STREAM_PADDING = MRT3_STEP_ROWS - MRT3_ONE_STREAM_LIVE;
export const MRT3_FOUR_STREAMS_LIVE = 4;
export const MRT3_FOUR_STREAMS_PADDING = MRT3_STEP_ROWS - MRT3_FOUR_STREAMS_LIVE;

// Public nine-frame offline alignment test on sglang-omni@2fcc90876403.
export const MRT3_OFFLINE_INPUT_FRAMES = 9;
export const MRT3_OFFLINE_FLUSH_FRAMES = 1;
export const MRT3_OFFLINE_PRIMING_FRAMES = 1;
export const MRT3_OFFLINE_ENGINE_FRAMES = MRT3_OFFLINE_INPUT_FRAMES + MRT3_OFFLINE_FLUSH_FRAMES;
export const MRT3_OFFLINE_TRIMMED_FRAMES = MRT3_OFFLINE_ENGINE_FRAMES - MRT3_OFFLINE_PRIMING_FRAMES;
export const MRT3_CONTENT_LEAD_FRAMES = 6;
export const MRT3_OFFLINE_DURATION_MS = MRT3_OFFLINE_INPUT_FRAMES * MRT3_FRAME_MS;
export const MRT3_CONTENT_SILENT_FRAMES = MRT3_CONTENT_LEAD_FRAMES;
export const MRT3_CONTENT_SILENCE_MS = MRT3_CONTENT_SILENT_FRAMES * MRT3_FRAME_MS;
export const MRT3_CONTENT_SHIFT_MS = MRT3_CONTENT_LEAD_FRAMES * MRT3_FRAME_MS;
export const MRT3_CONTENT_KEPT_ANSWERS = Math.max(MRT3_OFFLINE_TRIMMED_FRAMES - MRT3_CONTENT_LEAD_FRAMES, 0);
export const MRT3_WAV_HEADER_BYTES = 44;
export const MRT3_OFFLINE_SAMPLES_PER_CHANNEL = MRT3_OFFLINE_INPUT_FRAMES * MRT3_SAMPLES_PER_CHANNEL;
export const MRT3_OFFLINE_PCM_VALUES = MRT3_OFFLINE_INPUT_FRAMES * MRT3_SAMPLES_PER_CHANNEL * MRT3_STEREO_CHANNELS;
export const MRT3_OFFLINE_PCM_DATA_BYTES = MRT3_OFFLINE_INPUT_FRAMES * MRT3_FRAME_BYTES;
export const MRT3_OFFLINE_WAV_BYTES = MRT3_WAV_HEADER_BYTES + MRT3_OFFLINE_PCM_DATA_BYTES;
export const MRT3_BASE64_FULL_GROUPS = Math.floor(MRT3_OFFLINE_WAV_BYTES / 3);
export const MRT3_BASE64_REMAINDER = MRT3_OFFLINE_WAV_BYTES % 3;
export const MRT3_BASE64_GROUPS = Math.ceil(MRT3_OFFLINE_WAV_BYTES / 3);
export const MRT3_BASE64_PADDING = (3 - MRT3_BASE64_REMAINDER) % 3;
export const MRT3_OFFLINE_BASE64_CHARS = 4 * MRT3_BASE64_GROUPS;
if (MRT3_OFFLINE_ENGINE_FRAMES !== 10 || MRT3_OFFLINE_TRIMMED_FRAMES !== 9 || MRT3_OFFLINE_DURATION_MS !== 360 || MRT3_CONTENT_SILENCE_MS !== 240 || MRT3_CONTENT_SHIFT_MS !== 240 || MRT3_CONTENT_KEPT_ANSWERS !== 3) {
  throw new Error('Ten engine frames must trim to nine content-aligned frames: 360 ms, six silent frames (240 ms), three retained answers');
}
if (MRT3_OFFLINE_SAMPLES_PER_CHANNEL !== 17280 || MRT3_OFFLINE_PCM_VALUES !== 34560 || MRT3_OFFLINE_PCM_DATA_BYTES !== 69120 || MRT3_OFFLINE_WAV_BYTES !== 69164 || MRT3_BASE64_FULL_GROUPS !== 23054 || MRT3_BASE64_REMAINDER !== 2 || MRT3_BASE64_GROUPS !== 23055 || MRT3_BASE64_PADDING !== 1 || MRT3_OFFLINE_BASE64_CHARS !== 92220) {
  throw new Error('Nine stereo frames must contain 34,560 PCM16 values, 69,120 data bytes and 69,164 WAV bytes, encoded by 23,055 base64 groups as 92,220 characters with one padding character');
}

// Constructed different-length batch from generate_batch's positions filter on the same pin.
export const MRT3_BATCH_LONG_FRAMES = MRT3_OFFLINE_INPUT_FRAMES;
export const MRT3_BATCH_SHORT_FRAMES = 3;
export const MRT3_BATCH_LONG_CALLS = MRT3_BATCH_LONG_FRAMES + MRT3_OFFLINE_FLUSH_FRAMES;
export const MRT3_BATCH_SHORT_CALLS = MRT3_BATCH_SHORT_FRAMES + MRT3_OFFLINE_FLUSH_FRAMES;
export const MRT3_BATCH_SHARED_CALLS = Math.min(MRT3_BATCH_LONG_CALLS, MRT3_BATCH_SHORT_CALLS);
export const MRT3_BATCH_ENGINE_CALLS = Math.max(MRT3_BATCH_LONG_CALLS, MRT3_BATCH_SHORT_CALLS);
export const MRT3_BATCH_SEPARATE_CALLS = MRT3_BATCH_LONG_CALLS + MRT3_BATCH_SHORT_CALLS;
export const MRT3_BATCH_SAVED_CALLS = MRT3_BATCH_SEPARATE_CALLS - MRT3_BATCH_ENGINE_CALLS;
export const MRT3_BATCH_LONG_OUTPUT_FRAMES = MRT3_BATCH_LONG_CALLS - MRT3_OFFLINE_PRIMING_FRAMES;
export const MRT3_BATCH_SHORT_OUTPUT_FRAMES = MRT3_BATCH_SHORT_CALLS - MRT3_OFFLINE_PRIMING_FRAMES;
if (MRT3_BATCH_SHARED_CALLS !== 4 || MRT3_BATCH_ENGINE_CALLS !== 10 || MRT3_BATCH_SEPARATE_CALLS !== 14 || MRT3_BATCH_SAVED_CALLS !== 4 || MRT3_BATCH_LONG_OUTPUT_FRAMES !== 9 || MRT3_BATCH_SHORT_OUTPUT_FRAMES !== 3) {
  throw new Error('The constructed batch must share calls 0–3, use ten engine calls and preserve nine and three output frames');
}

// Constructed row-reuse trace on sglang-omni@7dd20aa233176d1baf64c6abc44c662968c22efa.
export const MRT3_REUSE_SOURCE_SHA = '7dd20aa233176d1baf64c6abc44c662968c22efa';
export const MRT3_REUSE_MAX_ROWS = 1;
export const MRT3_REUSE_RESERVED_ROWS = MRT3_STEP_ROWS;
export const MRT3_REUSE_STATE_ROWS = MRT3_REUSE_MAX_ROWS + MRT3_REUSE_RESERVED_ROWS;
export const MRT3_REUSE_ROW_INDEX = MRT3_REUSE_STATE_ROWS - 1;
export const MRT3_REUSE_A_MUSIC_FRAMES = 5;
export const MRT3_REUSE_B_MUSIC_FRAMES = 2;
export const MRT3_REUSE_A_CALLS = MRT3_REUSE_A_MUSIC_FRAMES + MRT3_OFFLINE_FLUSH_FRAMES;
export const MRT3_REUSE_B_CALLS = MRT3_REUSE_B_MUSIC_FRAMES + MRT3_OFFLINE_FLUSH_FRAMES;
export const MRT3_REUSE_A_MODEL_FRAMES = MRT3_REUSE_A_CALLS - MRT3_OFFLINE_PRIMING_FRAMES;
export const MRT3_REUSE_B_MODEL_FRAMES = MRT3_REUSE_B_CALLS - MRT3_OFFLINE_PRIMING_FRAMES;
export const MRT3_REUSE_ATTENTION_PAST_FRAMES = 4;
export const MRT3_REUSE_WINDOW_SLOTS = MRT3_REUSE_ATTENTION_PAST_FRAMES + 1;
export const MRT3_REUSE_REAL_WINDOW_SLOTS = 50 + 1;
export const MRT3_REUSE_OUTPUT_CODEBOOKS = 12;
export const MRT3_REUSE_MASKED_TOKEN = -1;
export const MRT3_REUSE_B_STREAM_FRAMES = MRT3_REUSE_B_CALLS - MRT3_OFFLINE_PRIMING_FRAMES;
export const MRT3_REUSE_B_CONTENT_ANSWERS = Math.max(MRT3_REUSE_B_STREAM_FRAMES - MRT3_CONTENT_LEAD_FRAMES, 0);
export const MRT3_REUSE_FIRST_DISTANCES = Array.from({ length: MRT3_REUSE_WINDOW_SLOTS }, (_, slot) => (0 - slot + MRT3_REUSE_WINDOW_SLOTS) % MRT3_REUSE_WINDOW_SLOTS);
export const MRT3_REUSE_SECOND_DISTANCES = Array.from({ length: MRT3_REUSE_WINDOW_SLOTS }, (_, slot) => (1 - slot + MRT3_REUSE_WINDOW_SLOTS) % MRT3_REUSE_WINDOW_SLOTS);
export const MRT3_REUSE_FIRST_VALID = MRT3_REUSE_FIRST_DISTANCES.map((distance) => Number(distance <= 0));
export const MRT3_REUSE_SECOND_VALID = MRT3_REUSE_SECOND_DISTANCES.map((distance) => Number(distance <= 1));
if (MRT3_REUSE_STATE_ROWS !== 5 || MRT3_REUSE_ROW_INDEX !== 4 || MRT3_REUSE_A_CALLS !== 6 || MRT3_REUSE_B_CALLS !== 3 || MRT3_REUSE_A_MODEL_FRAMES !== 5 || MRT3_REUSE_B_MODEL_FRAMES !== 2) {
  throw new Error('The constructed reuse trace must allocate row 4, run A for six calls and B for three calls');
}
if (MRT3_REUSE_WINDOW_SLOTS !== 5 || MRT3_REUSE_REAL_WINDOW_SLOTS !== 51 || MRT3_REUSE_B_STREAM_FRAMES !== 2 || MRT3_REUSE_B_CONTENT_ANSWERS !== 0) {
  throw new Error('The reuse example must use five tiny window slots, name the real 51 and return two stream answers but no content answers');
}
if (MRT3_REUSE_FIRST_DISTANCES.join(',') !== '0,4,3,2,1' || MRT3_REUSE_FIRST_VALID.join(',') !== '1,0,0,0,0' || MRT3_REUSE_SECOND_DISTANCES.join(',') !== '1,0,4,3,2' || MRT3_REUSE_SECOND_VALID.join(',') !== '1,1,0,0,0') {
  throw new Error('The two frame masks must match the modular distance formula');
}

// PersonaPlex realtime media layout and public test examples on sglang-omni@2778b7e9af5f3cf213db8730963a0305381292f5.
export const PP_SOURCE_SHA = '2778b7e9af5f3cf213db8730963a0305381292f5';
export const PP_SAMPLE_RATE = 24000;
export const PP_FRAMES_PER_SECOND = 12.5;
export const PP_FRAME_MS = 1000 / PP_FRAMES_PER_SECOND;
export const PP_FRAME_S = PP_FRAME_MS / 1000;
export const PP_SAMPLES_PER_FRAME = PP_SAMPLE_RATE * PP_FRAME_S;
export const PP_PCM_BYTES_PER_SAMPLE = 2;
export const PP_FRAME_BYTES = PP_SAMPLES_PER_FRAME * PP_PCM_BYTES_PER_SAMPLE;
export const PP_CODEBOOKS = 8;
export const PP_TEXT_ENTRIES = 1;
export const PP_CALLER_CODEBOOKS = 8;
export const PP_INPUT_ENTRIES = PP_TEXT_ENTRIES + PP_CODEBOOKS + PP_CALLER_CODEBOOKS;
export const PP_FIRST_UNIT_INPUT_FRAMES = 1;
export const PP_LATER_UNIT_INPUT_FRAMES = 1;
export const PP_FIRST_UNIT_FORWARDS = PP_FIRST_UNIT_INPUT_FRAMES + 1;
export const PP_LATER_UNIT_FORWARDS = PP_LATER_UNIT_INPUT_FRAMES;
export const PP_TOTAL_FORWARDS = PP_FIRST_UNIT_FORWARDS + PP_LATER_UNIT_FORWARDS;
export const PP_FIRST_OUTPUT_FRAMES = PP_FIRST_UNIT_FORWARDS;
export const PP_SECOND_OUTPUT_FRAMES = PP_LATER_UNIT_FORWARDS;
export const PP_TOTAL_OUTPUT_FRAMES = PP_FIRST_OUTPUT_FRAMES + PP_SECOND_OUTPUT_FRAMES;
export const PP_FIRST_OUTPUT_SAMPLES = PP_FIRST_OUTPUT_FRAMES * PP_SAMPLES_PER_FRAME;
export const PP_SECOND_OUTPUT_SAMPLES = PP_SECOND_OUTPUT_FRAMES * PP_SAMPLES_PER_FRAME;
export const PP_TOTAL_OUTPUT_SAMPLES = PP_FIRST_OUTPUT_SAMPLES + PP_SECOND_OUTPUT_SAMPLES;
export const PP_FIRST_OUTPUT_BYTES = PP_FIRST_OUTPUT_FRAMES * PP_FRAME_BYTES;
export const PP_SECOND_OUTPUT_BYTES = PP_SECOND_OUTPUT_FRAMES * PP_FRAME_BYTES;
export const PP_TOTAL_OUTPUT_BYTES = PP_FIRST_OUTPUT_BYTES + PP_SECOND_OUTPUT_BYTES;
export const PP_FIRST_OUTPUT_MS = PP_FIRST_OUTPUT_FRAMES * PP_FRAME_MS;
export const PP_SECOND_OUTPUT_START_MS = PP_FIRST_OUTPUT_MS;
export const PP_SECOND_OUTPUT_MS = PP_SECOND_OUTPUT_FRAMES * PP_FRAME_MS;
export const PP_TOTAL_OUTPUT_MS = PP_TOTAL_OUTPUT_FRAMES * PP_FRAME_MS;
export const PP_END_NEW_FORWARDS = 0;
export const PP_END_NEW_FRAMES = 0;
export const PP_MERGE_PREVIOUS = [0, 1, 2, 3, 4, 5, 6, 7] as const;
export const PP_MERGE_CURRENT = [10, 11, 12, 13, 14, 15, 16, 17] as const;
export const PP_MERGE_OUTPUT = [PP_MERGE_PREVIOUS[0], ...PP_MERGE_CURRENT.slice(1)] as const;
if (PP_SAMPLES_PER_FRAME !== 1920 || PP_FRAME_BYTES !== 3840 || PP_INPUT_ENTRIES !== 17) {
  throw new Error('One PersonaPlex frame must contain 1,920 samples, 3,840 PCM16 bytes and seventeen decode-input entries');
}
if (PP_TOTAL_FORWARDS !== 3 || PP_TOTAL_OUTPUT_FRAMES !== 3 || PP_TOTAL_OUTPUT_SAMPLES !== 5760 || PP_TOTAL_OUTPUT_BYTES !== 11520 || PP_TOTAL_OUTPUT_MS !== 240) {
  throw new Error('The two realtime units must run three forwards and emit three frames: 5,760 samples, 11,520 bytes and 240 ms');
}
if (PP_MERGE_OUTPUT.join(',') !== '0,11,12,13,14,15,16,17') {
  throw new Error('The delayed merge must take codebook zero from the previous row and codebooks one through seven from the current row');
}

// Hy-SimulMT cumulative partials and fresh final on sglang-omni@1501ae488bb694b5ae4631bb7d631648bc649f3e.
export const HY_SOURCE_SHA = '1501ae488bb694b5ae4631bb7d631648bc649f3e';
export const HY_SAMPLE_RATE = 16000;
export const HY_DECODE_INTERVAL_MS = 1600;
export const HY_TURN_SAMPLES = HY_SAMPLE_RATE * HY_DECODE_INTERVAL_MS / 1000;
export const HY_EXAMPLE_TURN_COUNT = 2;
export const HY_SEGMENT_SAMPLES = HY_TURN_SAMPLES * HY_EXAMPLE_TURN_COUNT;
export const HY_HOP_LENGTH = 160;
export const HY_MEL_FRAME_MS = HY_HOP_LENGTH / HY_SAMPLE_RATE * 1000;
export const HY_TURN_MEL_FRAMES = HY_TURN_SAMPLES / HY_HOP_LENGTH;
export const HY_SEGMENT_MEL_FRAMES = HY_SEGMENT_SAMPLES / HY_HOP_LENGTH;
export const hyEncoderFrames = (melFrames: number) => Math.floor(melFrames / 100) * 13 + Math.floor((melFrames % 100 + 7) / 8);
export const hyAudioPositions = (melFrames: number) => Math.floor((hyEncoderFrames(melFrames) + 1) / 2);
export const HY_TURN_ENCODER_FRAMES = hyEncoderFrames(HY_TURN_MEL_FRAMES);
export const HY_SEGMENT_ENCODER_FRAMES = hyEncoderFrames(HY_SEGMENT_MEL_FRAMES);
export const HY_TURN_AUDIO_POSITIONS = hyAudioPositions(HY_TURN_MEL_FRAMES);
export const HY_PARTIAL_AUDIO_POSITIONS = HY_EXAMPLE_TURN_COUNT * HY_TURN_AUDIO_POSITIONS;
export const HY_FINAL_AUDIO_POSITIONS = hyAudioPositions(HY_SEGMENT_MEL_FRAMES);
export const HY_TURN_FULL_PAIRS = Math.floor(HY_TURN_ENCODER_FRAMES / 2);
export const HY_TURN_PADDED_PAIRS = HY_TURN_ENCODER_FRAMES % 2;
export const HY_FINAL_FULL_PAIRS = HY_SEGMENT_ENCODER_FRAMES / 2;
export const HY_PARTIAL1_TEXT = '';
export const HY_PARTIAL2_TEXT = '你好';
export const HY_FINAL_TEXT = '你好，世界。';
export const HY_TURN_END = '<｜hy_EOT｜>';
if (HY_TURN_SAMPLES !== 25600 || HY_SEGMENT_SAMPLES !== 51200 || HY_TURN_MEL_FRAMES !== 160 || HY_SEGMENT_MEL_FRAMES !== 320 || HY_MEL_FRAME_MS !== 10) {
  throw new Error('Hy-SimulMT example must map 1.6 seconds to 25,600 samples and 160 ten-ms mel frames, then double both');
}
if (HY_TURN_ENCODER_FRAMES !== 21 || HY_SEGMENT_ENCODER_FRAMES !== 42 || HY_TURN_AUDIO_POSITIONS !== 11 || HY_PARTIAL_AUDIO_POSITIONS !== 22 || HY_FINAL_AUDIO_POSITIONS !== 21) {
  throw new Error('Two separate Hy-SimulMT turns must use 22 audio positions; the same 42 final encoder frames must use 21');
}
if (hyEncoderFrames(0) !== 0 || hyAudioPositions(0) !== 0 || HY_TURN_FULL_PAIRS !== 10 || HY_TURN_PADDED_PAIRS !== 1 || HY_FINAL_FULL_PAIRS !== 21) {
  throw new Error('Hy-SimulMT formula boundary must be zero, with ten full pairs plus one padded pair per turn and 21 final pairs');
}

// FireRedTTS3 Speaker dual-stream on sglang-omni origin/main@be1c84958d0435a590f742febc883c4c51fb2d3e.
export const FR_SOURCE_SHA = 'be1c84958d0435a590f742febc883c4c51fb2d3e';
export const FR_SAMPLE_RATE = 24000;
export const FR_LATENT_FRAMES_PER_SECOND = 25;
export const FR_LATENT_FRAME_MS = 1000 / FR_LATENT_FRAMES_PER_SECOND;
export const FR_PATCH_FRAMES = 4;
export const FR_PATCH_DIM = 64;
export const FR_PATCH_VALUES = FR_PATCH_FRAMES * FR_PATCH_DIM;
export const FR_PATCH_MS = FR_PATCH_FRAMES * FR_LATENT_FRAME_MS;
export const FR_PATCH_SAMPLES = FR_SAMPLE_RATE * FR_PATCH_MS / 1000;
export const FR_EXAMPLE_PATCHES = 2;
export const FR_EXAMPLE_MS = FR_EXAMPLE_PATCHES * FR_PATCH_MS;
export const FR_EXAMPLE_SAMPLES = FR_EXAMPLE_PATCHES * FR_PATCH_SAMPLES;
export const FR_EULER_STEPS = 10;
export const FR_TEXT_STEPS = 2;
export const FR_PATCH_STEPS = 1;
export const FR_CONTROL_TOKEN = 0;
export const FR_TEXT_PAD_TOKEN = 151671;
export const FR_MAX_PATCHES = 600;
export const FR_ENGINE_TOKEN_SLACK = 20;
export const FR_ENGINE_TOKEN_BUDGET = Math.ceil((FR_TEXT_STEPS + FR_PATCH_STEPS) / FR_PATCH_STEPS * FR_MAX_PATCHES) + FR_ENGINE_TOKEN_SLACK;
export const FR_FEED_TOKENS = [101, 102, FR_CONTROL_TOKEN, 103, FR_TEXT_PAD_TOKEN, FR_CONTROL_TOKEN, FR_TEXT_PAD_TOKEN] as const;
export const FR_FEED_PATCH_COUNTS = [0, 0, 1, 1, 1, 2, 2] as const;
export const FR_CFG = 1.2;
export const FR_CFG_CONDITIONAL_WEIGHT = 1 + FR_CFG;
export const FR_EXAMPLE_CONDITIONAL_VELOCITY = 3;
export const FR_EXAMPLE_UNCONDITIONAL_VELOCITY = 1;
export const FR_EXAMPLE_BLENDED_VELOCITY = FR_CFG_CONDITIONAL_WEIGHT * FR_EXAMPLE_CONDITIONAL_VELOCITY - FR_CFG * FR_EXAMPLE_UNCONDITIONAL_VELOCITY;
export const FR_PATCH_ENCODER_DEPTH = 8;
export const FR_BACKBONE_HIDDEN = 2048;
export const FR_DEFAULT_STOP_THRESHOLD = 0.5;
export const FR_DEFAULT_MIN_PATCHES = 6;
export const FR_DEFAULT_MIN_MS = FR_DEFAULT_MIN_PATCHES * FR_PATCH_MS;
export const FR_MAX_MS = FR_MAX_PATCHES * FR_PATCH_MS;
export const FR_TEST_STOP_THRESHOLD = 0;
export const FR_TEST_MIN_PATCHES = 2;
export const FR_TEST_STOP_DECODE = 6;
export const FR_TEST_STOP_PATCHES = 2;
export const FR_TEST_STOP_NEW_PATCHES = 0;
export const FR_REPLAY_NEW_PATCHES = 0;
if (FR_LATENT_FRAME_MS !== 40 || FR_PATCH_MS !== 160 || FR_PATCH_SAMPLES !== 3840 || FR_EXAMPLE_MS !== 320 || FR_EXAMPLE_SAMPLES !== 7680) {
  throw new Error('Four 25 Hz latent frames must make one 160 ms, 3,840-sample FireRedTTS3 patch');
}
if (FR_ENGINE_TOKEN_BUDGET !== 1820 || FR_FEED_TOKENS.join(',') !== '101,102,0,103,151671,0,151671' || FR_FEED_PATCH_COUNTS.join(',') !== '0,0,1,1,1,2,2') {
  throw new Error('The Speaker (2,1) schedule and 1,820-token engine budget must match the public tests');
}
if (Math.abs(FR_EXAMPLE_BLENDED_VELOCITY - 5.4) > 1e-9 || FR_PATCH_VALUES !== 256 || FR_DEFAULT_MIN_MS !== 960 || FR_MAX_MS !== 96000) {
  throw new Error('FireRedTTS3 guidance, patch shape and stop-budget arithmetic must stay consistent');
}

// Higgs TTS discrete-code delay and streaming on sglang-omni origin/main@ac1482826a850bc39a533b0cb5192420559729fc.
export const HIGGS_SOURCE_SHA = 'ac1482826a850bc39a533b0cb5192420559729fc';

// MOSS-TTS-Local, pinned to sglang-omni@cb19f90d9f921019a196bdb86a55df011d6e71a4.
export const MOSS_SOURCE_SHA = 'cb19f90d9f921019a196bdb86a55df011d6e71a4';
export const MOSS_CODEBOOK_COUNT = 12;
export const MOSS_CHANNEL_COUNT = MOSS_CODEBOOK_COUNT + 1;
export const MOSS_HIDDEN_SIZE = 2560;
export const MOSS_AUDIO_PAD = 1024;
export const MOSS_AUDIO_START = 151669;
export const MOSS_CONTINUE_TOKEN = 151656;
export const MOSS_STOP_TOKEN = 151670;
export const MOSS_FAKE_TEXT = 'hello';
export const MOSS_PROMPT_ROW_COUNT = MOSS_FAKE_TEXT.length % 7 + 4;
export const MOSS_PROMPT_SHAPE = [1, MOSS_PROMPT_ROW_COUNT, MOSS_CHANNEL_COUNT] as const;
export const MOSS_PROMPT_ROWS = Array.from({ length: MOSS_PROMPT_ROW_COUNT }, (_, row) => [
  row === MOSS_PROMPT_ROW_COUNT - 1 ? MOSS_AUDIO_START : row,
  ...Array.from({ length: MOSS_CODEBOOK_COUNT }, () => MOSS_AUDIO_PAD),
]);
export const MOSS_PROMPT_CELL_COUNT = MOSS_PROMPT_ROW_COUNT * MOSS_CHANNEL_COUNT;
if (MOSS_PROMPT_SHAPE.join(',') !== '1,9,13' || MOSS_PROMPT_ROWS.length !== 9 || MOSS_PROMPT_ROWS.some((row) => row.length !== MOSS_CHANNEL_COUNT)) {
  throw new Error('MOSS fake hello must produce prompt_rows[9,13]');
}
if (MOSS_PROMPT_ROWS[MOSS_PROMPT_ROW_COUNT - 1][0] !== MOSS_AUDIO_START
  || MOSS_PROMPT_ROWS.some((row) => row.slice(1).some((value) => value !== MOSS_AUDIO_PAD))
  || MOSS_PROMPT_CELL_COUNT !== 117) {
  throw new Error('MOSS prompt rows must keep audio_start and twelve pads per row');
}
export const MOSS_EMBEDDING_LOOKUP_COUNT = MOSS_CHANNEL_COUNT;
export const MOSS_PAD_LOOKUP_COUNT = MOSS_CODEBOOK_COUNT;
export const MOSS_BACKBONE_INPUT_SHAPE = [MOSS_PROMPT_ROW_COUNT, MOSS_HIDDEN_SIZE] as const;
export const MOSS_BACKBONE_LAST_ROW_INDEX = MOSS_PROMPT_ROW_COUNT - 1;
export const MOSS_LOCAL_DECISION_COUNT = MOSS_CODEBOOK_COUNT + 1;
if (MOSS_EMBEDDING_LOOKUP_COUNT !== 13 || MOSS_PAD_LOOKUP_COUNT !== 12
  || MOSS_BACKBONE_INPUT_SHAPE.join(',') !== '9,2560'
  || MOSS_BACKBONE_LAST_ROW_INDEX !== 8 || MOSS_LOCAL_DECISION_COUNT !== 13) {
  throw new Error('MOSS must sum 13 embeddings per row into nine 2,560-wide backbone inputs');
}
export const MOSS_LOCAL_CALL_COUNT = MOSS_CODEBOOK_COUNT;
export const MOSS_CONSTRUCTED_CONTINUE_FRAMES = 23;
export const MOSS_AUDIO_CODES_SHAPE = [MOSS_CONSTRUCTED_CONTINUE_FRAMES, MOSS_CODEBOOK_COUNT] as const;
export const MOSS_STOP_OUTPUT_FRAME_COUNT = 0;
if (MOSS_LOCAL_CALL_COUNT !== 12 || MOSS_LOCAL_DECISION_COUNT !== MOSS_LOCAL_CALL_COUNT + 1
  || MOSS_AUDIO_CODES_SHAPE.join(',') !== '23,12' || MOSS_STOP_OUTPUT_FRAME_COUNT !== 0) {
  throw new Error('MOSS local decode must make 12 calls and 13 decisions, with no frame on stop');
}
function mossChunkSizes(total: number, initial: number, steady: number): readonly number[] {
  if (![total, initial, steady].every((value) => Number.isInteger(value) && value > 0)) {
    throw new Error('MOSS chunk fixtures require positive integers');
  }
  const chunks: number[] = [];
  let remaining = total;
  const first = Math.min(initial, remaining);
  chunks.push(first);
  remaining -= first;
  while (remaining > steady) {
    chunks.push(steady);
    remaining -= steady;
  }
  if (remaining > 0) chunks.push(remaining);
  return chunks;
}
export const MOSS_AR_FIRST_FRAMES = 1;
export const MOSS_AR_STEADY_FRAMES = 5;
export const MOSS_VOCODER_INITIAL_FRAMES = 5;
export const MOSS_VOCODER_TEST_STEADY_FRAMES = 10;
export const MOSS_VOCODER_PRODUCTION_STEADY_FRAMES = 25;
export const MOSS_PUBLIC_AR_FRAME_COUNT = 7;
export const MOSS_AR_CHUNKS = mossChunkSizes(MOSS_CONSTRUCTED_CONTINUE_FRAMES, MOSS_AR_FIRST_FRAMES, MOSS_AR_STEADY_FRAMES);
export const MOSS_PUBLIC_AR_CHUNKS = mossChunkSizes(MOSS_PUBLIC_AR_FRAME_COUNT, MOSS_AR_FIRST_FRAMES, MOSS_AR_STEADY_FRAMES);
export const MOSS_VOCODER_TEST_CHUNKS = mossChunkSizes(MOSS_CONSTRUCTED_CONTINUE_FRAMES, MOSS_VOCODER_INITIAL_FRAMES, MOSS_VOCODER_TEST_STEADY_FRAMES);
export const MOSS_VOCODER_PRODUCTION_CHUNKS = mossChunkSizes(MOSS_CONSTRUCTED_CONTINUE_FRAMES, MOSS_VOCODER_INITIAL_FRAMES, MOSS_VOCODER_PRODUCTION_STEADY_FRAMES);
const mossChunkSum = (chunks: readonly number[]) => chunks.reduce((sum, size) => sum + size, 0);
if (MOSS_AR_CHUNKS.join(',') !== '1,5,5,5,5,2' || MOSS_PUBLIC_AR_CHUNKS.join(',') !== '1,5,1'
  || MOSS_VOCODER_TEST_CHUNKS.join(',') !== '5,10,8' || MOSS_VOCODER_PRODUCTION_CHUNKS.join(',') !== '5,18'
  || mossChunkSum(MOSS_AR_CHUNKS) !== MOSS_CONSTRUCTED_CONTINUE_FRAMES
  || mossChunkSum(MOSS_PUBLIC_AR_CHUNKS) !== MOSS_PUBLIC_AR_FRAME_COUNT
  || mossChunkSum(MOSS_VOCODER_TEST_CHUNKS) !== MOSS_CONSTRUCTED_CONTINUE_FRAMES
  || mossChunkSum(MOSS_VOCODER_PRODUCTION_CHUNKS) !== MOSS_CONSTRUCTED_CONTINUE_FRAMES) {
  throw new Error('MOSS AR and vocoder schedules must be independent and preserve every frame');
}
export const MOSS_VOCODER_FIRST_TEST_FRAMES = MOSS_VOCODER_TEST_CHUNKS[0];
export const MOSS_VOCODER_BATCH_SIZE = 2;
export const MOSS_STEREO_CHANNELS = 2;
export const MOSS_VOCODER_BATCH_SHAPE = [MOSS_CODEBOOK_COUNT, MOSS_VOCODER_BATCH_SIZE, MOSS_VOCODER_FIRST_TEST_FRAMES] as const;
export const MOSS_VOCODER_R_ROWS = Array.from({ length: MOSS_VOCODER_FIRST_TEST_FRAMES }, (_, time) => [
  MOSS_CONTINUE_TOKEN,
  ...Array.from({ length: MOSS_CODEBOOK_COUNT }, (_, codebook) => time + codebook),
]);
export const MOSS_VOCODER_S_ROWS = Array.from({ length: MOSS_VOCODER_FIRST_TEST_FRAMES }, (_, time) => [
  MOSS_CONTINUE_TOKEN,
  ...Array.from({ length: MOSS_CODEBOOK_COUNT }, (_, codebook) => 100 + time + codebook),
]);
export const MOSS_VOCODER_R_CODES = MOSS_VOCODER_R_ROWS.map((row) => row.slice(1));
export const MOSS_VOCODER_S_CODES = MOSS_VOCODER_S_ROWS.map((row) => row.slice(1));
if (MOSS_VOCODER_BATCH_SHAPE.join(',') !== '12,2,5'
  || MOSS_VOCODER_R_CODES.length !== 5 || MOSS_VOCODER_S_CODES.length !== 5
  || MOSS_VOCODER_R_CODES.some((row) => row.length !== 12) || MOSS_VOCODER_S_CODES.some((row) => row.length !== 12)
  || MOSS_VOCODER_R_CODES[0].join(',') !== '0,1,2,3,4,5,6,7,8,9,10,11'
  || MOSS_VOCODER_S_CODES[0].join(',') !== '100,101,102,103,104,105,106,107,108,109,110,111') {
  throw new Error('MOSS vocoder must transpose two five-frame requests and stack them as [12,2,5]');
}
export const MOSS_INT16_MAX = 32767;
export const MOSS_PCM_STEREO = [
  [0.5, 0.5, 0.5, 0.25],
  [0.5, 0.5, 0.5, 0.75],
] as const;
export const MOSS_PCM_MONO = MOSS_PCM_STEREO[0].map((left, index) => (left + MOSS_PCM_STEREO[1][index]) / 2);
export const MOSS_PCM_SCALED = MOSS_PCM_MONO.map((sample) => sample * MOSS_INT16_MAX);
export const MOSS_PCM_INT16 = MOSS_PCM_SCALED.map((sample) => Math.trunc(sample));
export const MOSS_PCM_HEX = MOSS_PCM_INT16.map((sample) => sample.toString(16).padStart(4, '0'));
export const MOSS_PCM_BYTES = MOSS_PCM_INT16.flatMap((sample) => [sample & 0xff, (sample >> 8) & 0xff]);
export const MOSS_PCM_BYTE_LENGTH = MOSS_PCM_BYTES.length;
export const MOSS_PCM_SAMPLE_RATE = 48000;
export const MOSS_PCM_CHANNELS = 1;
if (MOSS_PCM_STEREO[0][3] === MOSS_PCM_STEREO[1][3]
  || MOSS_PCM_MONO.some((sample) => sample !== 0.5)
  || MOSS_PCM_SCALED.some((sample) => sample !== 16383.5)
  || MOSS_PCM_INT16.some((sample) => sample !== 16383)
  || MOSS_PCM_HEX.some((hex) => hex !== '3fff')
  || MOSS_PCM_BYTES.join(',') !== '255,63,255,63,255,63,255,63'
  || MOSS_PCM_BYTE_LENGTH !== 8) {
  throw new Error('MOSS four-sample stereo excerpt must become eight little-endian PCM bytes');
}
export const MOSS_DEFAULT_MAX_NEW_TOKENS = 4096;
export const MOSS_R_FRAME_COUNT = MOSS_CONSTRUCTED_CONTINUE_FRAMES;
export const MOSS_R_STOP_CAP_POSITIONS = 1;
export const MOSS_R_SCHEDULER_POSITIONS = MOSS_R_FRAME_COUNT + MOSS_R_STOP_CAP_POSITIONS;
export const MOSS_R_CAP_REMAINING = MOSS_DEFAULT_MAX_NEW_TOKENS - MOSS_R_SCHEDULER_POSITIONS;
if (MOSS_R_SCHEDULER_POSITIONS !== 24 || MOSS_R_CAP_REMAINING !== 4072) {
  throw new Error('MOSS stop must consume one scheduler position while adding no audio frame');
}
export const MOSS_DURATION_TOKENS = 50;
export const MOSS_DURATION_PREFIX = '${token:50}';
export const MOSS_DURATION_TEXT = 'hello world';
export const MOSS_DURATION_INLINE_INPUT = `${MOSS_DURATION_PREFIX} ${MOSS_DURATION_TEXT}`;
export const MOSS_DURATION_STATE_TEXT = MOSS_DURATION_INLINE_INPUT.slice(MOSS_DURATION_PREFIX.length).trimStart();
export const MOSS_DURATION_INVALID_COUNT = 0;
if (MOSS_DURATION_STATE_TEXT !== MOSS_DURATION_TEXT || MOSS_DURATION_TOKENS <= 0 || MOSS_DURATION_INVALID_COUNT > 0) {
  throw new Error('MOSS duration parsing must strip only the inline prefix and reject zero');
}
export const MOSS_DURATION_RUN_A_FRAMES = 37;
export const MOSS_DURATION_RUN_B_FRAMES = 62;
export const MOSS_DURATION_SCALE_FRAMES = MOSS_DURATION_RUN_B_FRAMES;
export const MOSS_DURATION_RUN_A_DELTA = MOSS_DURATION_RUN_A_FRAMES - MOSS_DURATION_TOKENS;
export const MOSS_DURATION_RUN_B_DELTA = MOSS_DURATION_RUN_B_FRAMES - MOSS_DURATION_TOKENS;
if (MOSS_DURATION_RUN_A_DELTA !== -13 || MOSS_DURATION_RUN_B_DELTA !== 12 || MOSS_DURATION_RUN_A_FRAMES === MOSS_DURATION_TOKENS || MOSS_DURATION_RUN_B_FRAMES === MOSS_DURATION_TOKENS) {
  throw new Error('MOSS duration outcomes must demonstrate that the hint is not an exact frame quota');
}
export const MOSS_RUNAWAY_CAP = 30;
export const MOSS_RUNAWAY_FRAMES = MOSS_RUNAWAY_CAP;
export const MOSS_RUNAWAY_NEXT_FRAME = MOSS_RUNAWAY_CAP + 1;
export const MOSS_RUNAWAY_CELLS = Array.from({ length: MOSS_RUNAWAY_CAP }, (_, index) => index + 1);
if (MOSS_RUNAWAY_FRAMES !== 30 || MOSS_RUNAWAY_NEXT_FRAME !== 31 || MOSS_RUNAWAY_FRAMES >= MOSS_DURATION_TOKENS) {
  throw new Error('MOSS runaway example must stop at its hard cap rather than its duration hint or audio_end');
}
export const MOSS_AUDIO_FRAME_RATE = 12.5;
export const MOSS_DEFAULT_CAP_NOMINAL_SECONDS = MOSS_DEFAULT_MAX_NEW_TOKENS / MOSS_AUDIO_FRAME_RATE;
export const MOSS_STREAMING_ROPE_SECONDS = 30 * 60;
export const MOSS_STREAMING_ROPE_MINUTES = MOSS_STREAMING_ROPE_SECONDS / 60;
export const MOSS_STREAMING_MAX_NEW_TOKENS = Math.trunc(MOSS_STREAMING_ROPE_SECONDS * MOSS_AUDIO_FRAME_RATE);
export const MOSS_STREAMING_OVER_MAX_NEW_TOKENS = MOSS_STREAMING_MAX_NEW_TOKENS + 1;
if (MOSS_DEFAULT_CAP_NOMINAL_SECONDS !== 327.68 || MOSS_STREAMING_ROPE_MINUTES !== 30
  || MOSS_STREAMING_MAX_NEW_TOKENS !== 22500 || MOSS_STREAMING_OVER_MAX_NEW_TOKENS !== 22501) {
  throw new Error('MOSS default and streaming cap arithmetic must match the public fixtures');
}

// Chapter 31's constructed multi-request schedule. The implementation uses persistent state slots,
// equal prefix lengths per participant, a short-tail branch, and a slotless full-sequence fallback.
export const MOSS_STREAM_SLOT_COUNT = 2;
export const MOSS_STREAM_R_SLOT = 1;
export const MOSS_STREAM_S_SLOT = 0;
export const MOSS_STREAM_DEFAULT_INITIAL_FRAMES = MOSS_VOCODER_INITIAL_FRAMES;
export const MOSS_STREAM_STEADY_FRAMES = MOSS_VOCODER_TEST_STEADY_FRAMES;
export const MOSS_STREAM_JOIN_FLOOR_FRAMES = 5;
export const MOSS_STREAM_R_FIRST_OVERRIDE = 2;
export const MOSS_STREAM_ZERO_OVERRIDE = 0;
export const MOSS_STREAM_LARGE_OVERRIDE = 99;
export const MOSS_STREAM_S_FRAME_COUNT = 13;
export const MOSS_STREAM_U_FRAME_COUNT = 8;
export const MOSS_STREAM_SHARED_FRAMES = Math.min(
  MOSS_STREAM_STEADY_FRAMES,
  MOSS_STREAM_JOIN_FLOOR_FRAMES,
  MOSS_STREAM_STEADY_FRAMES,
);
export const MOSS_STREAM_R_CHUNKS = [
  MOSS_STREAM_R_FIRST_OVERRIDE,
  MOSS_STREAM_SHARED_FRAMES,
  MOSS_STREAM_STEADY_FRAMES,
  MOSS_R_FRAME_COUNT - MOSS_STREAM_R_FIRST_OVERRIDE - MOSS_STREAM_SHARED_FRAMES - MOSS_STREAM_STEADY_FRAMES,
] as const;
export const MOSS_STREAM_S_CHUNKS = [
  MOSS_STREAM_DEFAULT_INITIAL_FRAMES,
  MOSS_STREAM_SHARED_FRAMES,
  MOSS_STREAM_S_FRAME_COUNT - MOSS_STREAM_DEFAULT_INITIAL_FRAMES - MOSS_STREAM_SHARED_FRAMES,
] as const;
export const MOSS_STREAM_U_CHUNKS = [MOSS_STREAM_U_FRAME_COUNT] as const;
export const MOSS_STREAM_R_FINAL_FRAMES = MOSS_STREAM_R_CHUNKS[MOSS_STREAM_R_CHUNKS.length - 1];
export const MOSS_STREAM_S_SHORT_TAIL = MOSS_STREAM_S_CHUNKS[MOSS_STREAM_S_CHUNKS.length - 1];
export const MOSS_STREAM_R_EMITTED_AFTER_SHARED = MOSS_STREAM_R_FIRST_OVERRIDE + MOSS_STREAM_SHARED_FRAMES;
export const MOSS_STREAM_S_EMITTED_AFTER_SHARED = MOSS_STREAM_DEFAULT_INITIAL_FRAMES + MOSS_STREAM_SHARED_FRAMES;
export const MOSS_STREAM_R_PENDING_BEFORE_SHARED = MOSS_STREAM_STEADY_FRAMES;
export const MOSS_STREAM_S_PENDING_BEFORE_SHARED = MOSS_STREAM_JOIN_FLOOR_FRAMES;
export const MOSS_STREAM_R_PENDING_AFTER_SHARED = MOSS_STREAM_R_PENDING_BEFORE_SHARED - MOSS_STREAM_SHARED_FRAMES;
export const MOSS_STREAM_R_PENDING_AT_TAIL = MOSS_STREAM_R_PENDING_AFTER_SHARED + MOSS_STREAM_JOIN_FLOOR_FRAMES;
export const MOSS_STREAM_U_INPUT_SHAPE = [MOSS_STREAM_U_FRAME_COUNT, MOSS_CODEBOOK_COUNT] as const;
if (MOSS_STREAM_R_CHUNKS.join(',') !== '2,5,10,6' || MOSS_STREAM_S_CHUNKS.join(',') !== '5,5,3'
  || MOSS_STREAM_U_CHUNKS.join(',') !== '8' || mossChunkSum(MOSS_STREAM_R_CHUNKS) !== MOSS_R_FRAME_COUNT
  || mossChunkSum(MOSS_STREAM_S_CHUNKS) !== MOSS_STREAM_S_FRAME_COUNT
  || mossChunkSum(MOSS_STREAM_U_CHUNKS) !== MOSS_STREAM_U_FRAME_COUNT
  || MOSS_STREAM_R_PENDING_AFTER_SHARED !== 5 || MOSS_STREAM_R_PENDING_AT_TAIL !== 10
  || MOSS_STREAM_R_EMITTED_AFTER_SHARED !== 7 || MOSS_STREAM_S_EMITTED_AFTER_SHARED !== 10
  || MOSS_STREAM_S_SHORT_TAIL >= MOSS_STREAM_JOIN_FLOOR_FRAMES
  || MOSS_STREAM_R_FINAL_FRAMES < MOSS_STREAM_JOIN_FLOOR_FRAMES
  || MOSS_STREAM_U_INPUT_SHAPE.join(',') !== '8,12') {
  throw new Error('MOSS streaming must preserve R=23, S=13 and U=8 through shared, short-tail, starved and final paths');
}

export const HIGGS_SAMPLE_RATE = 24000;
export const HIGGS_FRAME_RATE = 25;
export const HIGGS_REAL_CODEBOOKS = 8;
export const HIGGS_CODEBOOK_VOCAB = 1026;
export const HIGGS_BOC = 1024;
export const HIGGS_EOC = 1025;
export const HIGGS_FRAME_MS = 1000 / HIGGS_FRAME_RATE;
export const HIGGS_SAMPLES_PER_FRAME = HIGGS_SAMPLE_RATE / HIGGS_FRAME_RATE;
export const HIGGS_CODES_PER_SECOND = HIGGS_REAL_CODEBOOKS * HIGGS_FRAME_RATE;
export const HIGGS_MINI_CODEBOOKS = 3;
export const HIGGS_MINI_FRAMES = 6;
export const HIGGS_RAW_CODES = [
  [1, 2, 3],
  [4, 5, 6],
  [7, 8, 9],
  [10, 11, 12],
  [13, 14, 15],
  [16, 17, 18],
] as const;
if (HIGGS_FRAME_MS !== 40 || HIGGS_SAMPLES_PER_FRAME !== 960 || HIGGS_CODES_PER_SECOND !== 200 || HIGGS_CODEBOOK_VOCAB !== HIGGS_EOC + 1) {
  throw new Error('Higgs media units and special-code vocabulary must match the public configuration');
}
if (HIGGS_RAW_CODES.length !== HIGGS_MINI_FRAMES || HIGGS_RAW_CODES.some((row) => row.length !== HIGGS_MINI_CODEBOOKS) || HIGGS_RAW_CODES.flat().length !== 18) {
  throw new Error('The Higgs teaching grid must contain six time rows and 18 real codes');
}
export const HIGGS_DELAYED_ROWS = HIGGS_MINI_FRAMES + HIGGS_MINI_CODEBOOKS - 1;
export const HIGGS_DELAYED_CODES = Array.from({ length: HIGGS_DELAYED_ROWS }, (_, row) =>
  Array.from({ length: HIGGS_MINI_CODEBOOKS }, (_, codebook) =>
    row < codebook ? HIGGS_BOC : row - codebook < HIGGS_MINI_FRAMES ? HIGGS_RAW_CODES[row - codebook][codebook] : HIGGS_EOC));
export const HIGGS_DELAYED_REAL_CELLS = HIGGS_MINI_FRAMES * HIGGS_MINI_CODEBOOKS;
export const HIGGS_DELAYED_BOC_CELLS = HIGGS_MINI_CODEBOOKS * (HIGGS_MINI_CODEBOOKS - 1) / 2;
export const HIGGS_DELAYED_EOC_CELLS = HIGGS_DELAYED_BOC_CELLS;
if (HIGGS_DELAYED_ROWS !== 8 || HIGGS_DELAYED_CODES.flat().length !== 24 || HIGGS_DELAYED_REAL_CELLS + HIGGS_DELAYED_BOC_CELLS + HIGGS_DELAYED_EOC_CELLS !== 24) {
  throw new Error('The Higgs delay grid must have eight rows and 24 cells');
}
if (HIGGS_DELAYED_CODES[0].join(',') !== `1,${HIGGS_BOC},${HIGGS_BOC}` || HIGGS_DELAYED_CODES[7].join(',') !== `${HIGGS_EOC},${HIGGS_EOC},18` || HIGGS_DELAYED_CODES.flat().filter((code) => code !== HIGGS_BOC && code !== HIGGS_EOC).length !== HIGGS_DELAYED_REAL_CELLS) {
  throw new Error('Higgs delay must preserve every real code on its diagonal');
}
export const HIGGS_FUSED_OFFSETS = Array.from({ length: HIGGS_MINI_CODEBOOKS }, (_, codebook) => codebook * HIGGS_CODEBOOK_VOCAB);
export const HIGGS_FIRST_FUSED_IDS = HIGGS_DELAYED_CODES[0].map((code, codebook) => code + HIGGS_FUSED_OFFSETS[codebook]);
export const HIGGS_TEACHING_VECTORS = [[1, 2], [10, 20], [100, 200]] as const;
export const HIGGS_TEACHING_EMBEDDING = HIGGS_TEACHING_VECTORS.reduce((sum, vector) => [sum[0] + vector[0], sum[1] + vector[1]], [0, 0]);
export const HIGGS_HEAD_SCORE_SHAPE = [1, HIGGS_MINI_CODEBOOKS, HIGGS_CODEBOOK_VOCAB] as const;
if (HIGGS_FUSED_OFFSETS.join(',') !== '0,1026,2052' || HIGGS_FIRST_FUSED_IDS.join(',') !== '1,2050,3076' || HIGGS_TEACHING_EMBEDDING.join(',') !== '111,222' || HIGGS_HEAD_SCORE_SHAPE.join(',') !== '1,3,1026') {
  throw new Error('Higgs fused lookup, teaching embedding and head shape must stay consistent');
}
export const HIGGS_GREEDY_TEMPERATURE = 0;
export const HIGGS_SHOWN_CANDIDATES = 3;
export const HIGGS_UNSHOWN_CANDIDATES = HIGGS_CODEBOOK_VOCAB - HIGGS_SHOWN_CANDIDATES;
export const HIGGS_GREEDY_SCORE_ROWS = [
  [{ code: 1, score: 0.8 }, { code: HIGGS_EOC, score: 0.4 }, { code: 4, score: 2.4 }],
  [{ code: 5, score: 1.4 }, { code: HIGGS_BOC, score: 0.6 }, { code: 2, score: 2.1 }],
  [{ code: 6, score: 1.1 }, { code: HIGGS_BOC, score: 0.5 }, { code: 3, score: 2.8 }],
] as const;
export const HIGGS_GREEDY_RAW_ROW = HIGGS_GREEDY_SCORE_ROWS.map((row) =>
  row.reduce((best, candidate) => candidate.score > best.score ? candidate : best).code);
export const HIGGS_GREEDY_SCAN_BESTS = HIGGS_GREEDY_SCORE_ROWS.map((row) => row.map((_, index) =>
  row.slice(0, index + 1).reduce((best, candidate) => candidate.score > best.score ? candidate : best).code));
export const HIGGS_NEXT_DELAY_COUNT = 1;
export const HIGGS_GREEDY_DELAYED_ROW = HIGGS_GREEDY_RAW_ROW.map((code, codebook) => codebook > HIGGS_NEXT_DELAY_COUNT ? HIGGS_BOC : code);
if (HIGGS_UNSHOWN_CANDIDATES !== 1023 || HIGGS_GREEDY_SCORE_ROWS.some((row) => row.length !== HIGGS_SHOWN_CANDIDATES)) {
  throw new Error('The Higgs greedy example must show three of 1,026 scores per codebook');
}
if (HIGGS_GREEDY_RAW_ROW.join(',') !== '4,2,3' || HIGGS_GREEDY_DELAYED_ROW.join(',') !== `4,2,${HIGGS_BOC}` || HIGGS_GREEDY_SCAN_BESTS.map((row) => row.join(',')).join('|') !== '1,1,4|5,5,2|6,6,3') {
  throw new Error('Higgs greedy scans must update the current best and produce [4,2,3], then [4,2,B] after the delay mask');
}

// Post-delay EOC wind-down: the final sampled row is retained before the runner reports EOC.
export const HIGGS_FINAL_DELAY_COUNT = HIGGS_MINI_CODEBOOKS;
export const HIGGS_WINDDOWN_ROW_COUNT = HIGGS_MINI_CODEBOOKS - 2;
export const HIGGS_EOC_ROW_INDEX = HIGGS_MINI_FRAMES;
export const HIGGS_WINDDOWN_ROW_INDEX = HIGGS_MINI_FRAMES + HIGGS_WINDDOWN_ROW_COUNT;
export const HIGGS_EOC_ROW = HIGGS_DELAYED_CODES[HIGGS_EOC_ROW_INDEX];
export const HIGGS_WINDDOWN_ROW = HIGGS_DELAYED_CODES[HIGGS_WINDDOWN_ROW_INDEX];
export const HIGGS_STOP_CODE = -1;
export const HIGGS_EOC_TRACE: readonly {
  delayedRows: number;
  outputRows: number;
  countdown: number | null;
  done: boolean;
  lastCodes: readonly number[];
  finish: string | null;
}[] = [
  { delayedRows: 6, outputRows: 6, countdown: null, done: false, lastCodes: HIGGS_DELAYED_CODES[5], finish: null },
  { delayedRows: 7, outputRows: 7, countdown: HIGGS_WINDDOWN_ROW_COUNT, done: false, lastCodes: HIGGS_EOC_ROW, finish: null },
  { delayedRows: 8, outputRows: 7, countdown: 0, done: true, lastCodes: HIGGS_EOC_ROW, finish: null },
  { delayedRows: 8, outputRows: 8, countdown: 0, done: true, lastCodes: HIGGS_EOC_ROW, finish: null },
  { delayedRows: 8, outputRows: 8, countdown: 0, done: true, lastCodes: HIGGS_EOC_ROW, finish: 'matched_token(EOC)' },
];
if (HIGGS_WINDDOWN_ROW_COUNT !== 1 || HIGGS_WINDDOWN_ROW_INDEX !== HIGGS_DELAYED_ROWS - 1 || HIGGS_EOC_ROW.join(',') !== `${HIGGS_EOC},17,15` || HIGGS_WINDDOWN_ROW.join(',') !== `${HIGGS_EOC},${HIGGS_EOC},18`) {
  throw new Error('Three codebooks need one wind-down row after cb0 EOC, ending at [E,E,18]');
}
if (HIGGS_EOC_TRACE[1].countdown !== 1 || HIGGS_EOC_TRACE[2].lastCodes.join(',') !== HIGGS_EOC_TRACE[3].lastCodes.join(',') || HIGGS_EOC_TRACE[3].outputRows !== HIGGS_DELAYED_ROWS) {
  throw new Error('The done-producing Higgs row must be appended without replacing last_codes');
}

// Reverse-delay takes one staggered column slice per codebook and restores the original time rows.
export const HIGGS_REVERSED_ROWS = HIGGS_DELAYED_ROWS - (HIGGS_MINI_CODEBOOKS - 1);
export const HIGGS_REVERSE_SLICES = Array.from({ length: HIGGS_MINI_CODEBOOKS }, (_, codebook) =>
  HIGGS_DELAYED_CODES.slice(codebook, codebook + HIGGS_REVERSED_ROWS).map((row) => row[codebook]));
export const HIGGS_REVERSED_CODES = Array.from({ length: HIGGS_REVERSED_ROWS }, (_, time) =>
  Array.from({ length: HIGGS_MINI_CODEBOOKS }, (_, codebook) => HIGGS_REVERSE_SLICES[codebook][time]));
if (HIGGS_REVERSED_ROWS !== HIGGS_MINI_FRAMES || HIGGS_REVERSED_CODES.flat().length !== HIGGS_DELAYED_REAL_CELLS) {
  throw new Error('Higgs reverse-delay must restore six time rows and 18 real codes');
}
if (HIGGS_REVERSED_CODES.some((row, time) => row.some((code, codebook) => code !== HIGGS_RAW_CODES[time][codebook])) || HIGGS_REVERSED_CODES.flat().some((code) => code === HIGGS_BOC || code === HIGGS_EOC)) {
  throw new Error('Higgs reverse-delay slices must reproduce Step 1 without BOC or EOC markers');
}

// A one-frame initial chunk emits the first sound as soon as its three delayed rows exist.
export const HIGGS_STREAM_TEACHING_INITIAL_FRAMES = 1;
export const HIGGS_STREAM_FIRST_DECODE_ROWS = Math.max(
  HIGGS_MINI_CODEBOOKS,
  HIGGS_STREAM_TEACHING_INITIAL_FRAMES + HIGGS_MINI_CODEBOOKS - 1,
);
export const HIGGS_STREAM_FIRST_TIME_ROW = HIGGS_REVERSED_CODES[0];
export const HIGGS_STREAM_FAKE_SAMPLES_PER_FRAME = 4;
export const HIGGS_STREAM_FIRST_SAMPLES = Array.from(
  { length: HIGGS_STREAM_TEACHING_INITIAL_FRAMES * HIGGS_STREAM_FAKE_SAMPLES_PER_FRAME },
  (_, index) => index,
);
export const HIGGS_STREAM_ROWS_REMAINING = HIGGS_DELAYED_ROWS - HIGGS_STREAM_FIRST_DECODE_ROWS;
if (HIGGS_STREAM_FIRST_DECODE_ROWS !== 3 || HIGGS_STREAM_FIRST_TIME_ROW.join(',') !== '1,2,3' || HIGGS_STREAM_FIRST_SAMPLES.join(',') !== '0,1,2,3' || HIGGS_STREAM_ROWS_REMAINING !== 5) {
  throw new Error('The Higgs first stream chunk must follow three delayed rows and contain four constructed samples');
}

// Overlap trimming: each later window rereads one old frame, but only new samples leave.
export const HIGGS_TRIM_SAMPLES_PER_FRAME = 5;
export const HIGGS_TRIM_SAMPLE_OFFSETS = [0, 0.1, 0.2, 0.3, 0.4];
export const HIGGS_TRIM_TAIL_SAMPLES = [10000, 10001, 10002];
export const HIGGS_TRIM_FRAME_SAMPLES = HIGGS_REVERSED_CODES.map((row) => {
  const sum = row.reduce((total, code) => total + code, 0);
  return HIGGS_TRIM_SAMPLE_OFFSETS.map((offset) => sum + offset);
});
export const HIGGS_TRIM_FULL_SAMPLES = [...HIGGS_TRIM_FRAME_SAMPLES.flat(), ...HIGGS_TRIM_TAIL_SAMPLES];
export const HIGGS_TRIM_DECODE_ROWS = [3, 5, 7, HIGGS_DELAYED_ROWS];
export const HIGGS_TRIM_RAW_TOTALS = HIGGS_TRIM_DECODE_ROWS.map((rows) => rows - HIGGS_MINI_CODEBOOKS + 1);
export const HIGGS_TRIM_PREVIOUS_FRAMES = HIGGS_TRIM_RAW_TOTALS.map((_, index) => index === 0 ? 0 : HIGGS_TRIM_RAW_TOTALS[index - 1]);
export const HIGGS_TRIM_NEW_SAMPLES = HIGGS_TRIM_RAW_TOTALS.map((emitUntil, index) => {
  const newFrames = emitUntil - HIGGS_TRIM_PREVIOUS_FRAMES[index];
  return newFrames * HIGGS_TRIM_SAMPLES_PER_FRAME + (index === HIGGS_TRIM_RAW_TOTALS.length - 1 ? HIGGS_TRIM_TAIL_SAMPLES.length : 0);
});
export const HIGGS_TRIM_OVERLAP_FRAMES = 1;
export const HIGGS_TRIM_EVENTS = HIGGS_TRIM_DECODE_ROWS.map((delayedRows, index) => {
  const previousFrames = HIGGS_TRIM_PREVIOUS_FRAMES[index];
  const windowStart = Math.max(0, previousFrames - HIGGS_TRIM_OVERLAP_FRAMES);
  const windowEnd = HIGGS_TRIM_RAW_TOTALS[index];
  return {
    delayedRows,
    windowStart,
    windowEnd,
    trimFrames: previousFrames - windowStart,
    newFrames: windowEnd - previousFrames,
    newSamples: HIGGS_TRIM_NEW_SAMPLES[index],
    totalSamples: HIGGS_TRIM_NEW_SAMPLES.slice(0, index + 1).reduce((sum, count) => sum + count, 0),
    final: index === HIGGS_TRIM_DECODE_ROWS.length - 1,
  };
});
if (HIGGS_TRIM_FULL_SAMPLES.length !== 33 || HIGGS_TRIM_EVENTS.map((event) => event.newSamples).join(',') !== '5,10,10,8' || HIGGS_TRIM_EVENTS.map((event) => event.totalSamples).join(',') !== '5,15,25,33') {
  throw new Error('Higgs overlap trimming must emit 5, 10, 10 and 8 samples, matching all 33 full-decode samples');
}
if (HIGGS_TRIM_EVENTS.map((event) => `${event.windowStart}:${event.windowEnd}:${event.trimFrames}`).join('|') !== '0:1:0|0:3:1|2:5:1|4:6:1') {
  throw new Error('Each later Higgs decode window must reread and trim exactly one old frame');
}

// Real defaults: rows 27, 102 and 177 produce 20, 71 and 75 new frames after holdback.
export const HIGGS_DEFAULT_STREAM_ROWS = 75;
export const HIGGS_DEFAULT_INITIAL_FRAMES = 20;
export const HIGGS_DEFAULT_HOLDBACK_FRAMES = 4;
export const HIGGS_DEFAULT_FLUSH_ROWS = [0, 1, 2].map((index) =>
  HIGGS_DEFAULT_INITIAL_FRAMES + HIGGS_REAL_CODEBOOKS - 1 + index * HIGGS_DEFAULT_STREAM_ROWS);
export const HIGGS_DEFAULT_RAW_TOTALS = HIGGS_DEFAULT_FLUSH_ROWS.map((rows) => rows - HIGGS_REAL_CODEBOOKS + 1);
export const HIGGS_DEFAULT_EMIT_UNTIL = HIGGS_DEFAULT_RAW_TOTALS.map((rawTotal, index) =>
  index === 0 ? HIGGS_DEFAULT_INITIAL_FRAMES : rawTotal - HIGGS_DEFAULT_HOLDBACK_FRAMES);
export const HIGGS_DEFAULT_EVENTS = HIGGS_DEFAULT_FLUSH_ROWS.map((delayedRows, index) => {
  const previousFrames = index === 0 ? 0 : HIGGS_DEFAULT_EMIT_UNTIL[index - 1];
  return {
    delayedRows,
    rawTotal: HIGGS_DEFAULT_RAW_TOTALS[index],
    emitUntil: HIGGS_DEFAULT_EMIT_UNTIL[index],
    newFrames: HIGGS_DEFAULT_EMIT_UNTIL[index] - previousFrames,
  };
});
if (HIGGS_DEFAULT_FLUSH_ROWS.join(',') !== '27,102,177' || HIGGS_DEFAULT_EVENTS.map((event) => event.newFrames).join(',') !== '20,71,75') {
  throw new Error('The real Higgs default schedule must flush at rows 27, 102 and 177 with 20, 71 and 75 new frames');
}

// MOSS-TTS seeded sampling, pinned to sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00.
export const MOSS_DELAY_SOURCE_SHA = 'a91bcac9d550c41491746de7773efa9432ee2c00';
export const MOSS_DELAY_AUDIO_CODEBOOKS = 32;
export const MOSS_DELAY_CHANNELS = MOSS_DELAY_AUDIO_CODEBOOKS + 1;
export const MOSS_DELAY_GENERATION_STEP = 5;
export const MOSS_DELAY_TEXT_POSITION = MOSS_DELAY_GENERATION_STEP * MOSS_DELAY_CHANNELS;
export const MOSS_DELAY_AUDIO_POSITIONS = Array.from(
  { length: MOSS_DELAY_AUDIO_CODEBOOKS },
  (_, codebook) => MOSS_DELAY_TEXT_POSITION + codebook + 1,
);
export const MOSS_DELAY_FIRST_AUDIO_POSITION = MOSS_DELAY_AUDIO_POSITIONS[0];
export const MOSS_DELAY_LAST_AUDIO_POSITION = MOSS_DELAY_AUDIO_POSITIONS[MOSS_DELAY_AUDIO_POSITIONS.length - 1];
export const MOSS_DELAY_ALONE_POSITION_COUNT = MOSS_DELAY_CHANNELS;
export const MOSS_DELAY_BATCH_POSITION_COUNT = 2 * MOSS_DELAY_CHANNELS;
if (MOSS_DELAY_CHANNELS !== 33 || MOSS_DELAY_TEXT_POSITION !== 165
  || MOSS_DELAY_FIRST_AUDIO_POSITION !== 166 || MOSS_DELAY_LAST_AUDIO_POSITION !== 197
  || MOSS_DELAY_ALONE_POSITION_COUNT !== 33 || MOSS_DELAY_BATCH_POSITION_COUNT !== 66) {
  throw new Error('MOSS-TTS Step 5 must map text to 165 and 32 audio codebooks to 166 through 197');
}
export const MOSS_DELAY_PUBLIC_SEED = 7;
export const MOSS_DELAY_NAMESPACE_INPUT = `moss-tts:${MOSS_DELAY_PUBLIC_SEED}`;
export const MOSS_DELAY_DIGEST_BYTES = [0x24, 0xe6, 0x50, 0xca, 0x31, 0xf1, 0x33, 0x15] as const;
export const MOSS_DELAY_DIGEST_HEX = MOSS_DELAY_DIGEST_BYTES.map((byte) => byte.toString(16).padStart(2, '0'));
export const MOSS_DELAY_DIGEST_INTEGER = MOSS_DELAY_DIGEST_BYTES.reduce(
  (value, byte, index) => value | (BigInt(byte) << BigInt(index * 8)),
  0n,
);
export const MOSS_DELAY_SEED_MASK = 0x7fffffffn;
export const MOSS_DELAY_SAMPLING_SEED = Number(MOSS_DELAY_DIGEST_INTEGER & MOSS_DELAY_SEED_MASK);
export const MOSS_DELAY_DIGEST_INTEGER_HEX = MOSS_DELAY_DIGEST_INTEGER.toString(16);
export const MOSS_DELAY_SAMPLING_SEED_HEX = MOSS_DELAY_SAMPLING_SEED.toString(16);
if (MOSS_DELAY_NAMESPACE_INPUT !== 'moss-tts:7' || MOSS_DELAY_DIGEST_HEX.join(' ') !== '24 e6 50 ca 31 f1 33 15'
  || MOSS_DELAY_DIGEST_INTEGER_HEX !== '1533f131ca50e624'
  || MOSS_DELAY_SAMPLING_SEED !== 1246815780 || MOSS_DELAY_SAMPLING_SEED_HEX !== '4a50e624') {
  throw new Error('BLAKE2b(moss-tts:7) must produce sampling_seed 1246815780 after the low-31-bit mask');
}
export const MOSS_DELAY_NEIGHBOR_SEED_BEFORE = 22;
export const MOSS_DELAY_NEIGHBOR_SEED_AFTER = 999;
export const MOSS_DELAY_CONSTRUCTED_SCORES = [0, 0] as const;
export const MOSS_DELAY_CANDIDATE_TOKEN_IDS = [12, 13] as const;
export const MOSS_DELAY_TEXT_TEMPERATURE = 1.5;
export const MOSS_DELAY_TEXT_TOP_P = 1.0;
export const MOSS_DELAY_TEXT_TOP_K = 50;
export const MOSS_DELAY_UINT32_MAX = 0xffffffff;
const mossDelayRotateLeft = (value: number, shift: number) => ((value << shift) | (value >>> (32 - shift))) >>> 0;
function mossDelayMurmurMix(hash: number, key: number): number {
  let mixed = Math.imul(key, 0xcc9e2d51) >>> 0;
  mixed = mossDelayRotateLeft(mixed, 15);
  mixed = Math.imul(mixed, 0x1b873593) >>> 0;
  let next = (hash ^ mixed) >>> 0;
  next = mossDelayRotateLeft(next, 13);
  return (Math.imul(next, 5) + 0xe6546b64) >>> 0;
}
function mossDelayFmix(hash: number): number {
  let next = (hash ^ (hash >>> 16)) >>> 0;
  next = Math.imul(next, 0x85ebca6b) >>> 0;
  next = (next ^ (next >>> 13)) >>> 0;
  next = Math.imul(next, 0xc2b2ae35) >>> 0;
  return (next ^ (next >>> 16)) >>> 0;
}
function mossDelayHash(seed: number, position: number, tokenId: number): number {
  let hash = 0;
  const blocks = [seed >>> 0, Math.floor(seed / 0x100000000) >>> 0, position >>> 0, tokenId >>> 0];
  for (const block of blocks) hash = mossDelayMurmurMix(hash, block);
  return mossDelayFmix((hash ^ 16) >>> 0);
}
export const MOSS_DELAY_CANDIDATES = MOSS_DELAY_CANDIDATE_TOKEN_IDS.map((tokenId, column) => {
  const hash = mossDelayHash(MOSS_DELAY_SAMPLING_SEED, MOSS_DELAY_TEXT_POSITION, tokenId);
  const uniform = hash / MOSS_DELAY_UINT32_MAX;
  const logUniform = Math.min(Math.max(Math.log(uniform), -Number.MAX_VALUE), -(2.0 ** -32));
  const gumbel = -Math.log(-logUniform);
  return {
    tokenId,
    column,
    score: MOSS_DELAY_CONSTRUCTED_SCORES[column],
    hash,
    uniform,
    gumbel,
    adjusted: MOSS_DELAY_CONSTRUCTED_SCORES[column] + gumbel,
  };
});
export const MOSS_DELAY_WINNER = MOSS_DELAY_CANDIDATES.reduce((best, candidate) =>
  candidate.adjusted > best.adjusted ? candidate : best,
);
if (MOSS_DELAY_CANDIDATES[0].hash !== 1661044230 || MOSS_DELAY_CANDIDATES[1].hash !== 1716934050
  || Math.abs(MOSS_DELAY_CANDIDATES[0].gumbel - 0.051295944996) > 1e-12
  || Math.abs(MOSS_DELAY_CANDIDATES[1].gumbel - 0.086752752713) > 1e-12
  || MOSS_DELAY_WINNER.tokenId !== 13) {
  throw new Error('The pinned MOSS-TTS seeded Gumbel example must select original token ID 13');
}
export const MOSS_DELAY_GRAPH_BUCKET = 2;
export const MOSS_DELAY_ALONE_PAD_ROWS = MOSS_DELAY_GRAPH_BUCKET - 1;
export const MOSS_DELAY_BESIDE_PAD_ROWS = MOSS_DELAY_GRAPH_BUCKET - 2;
export const MOSS_DELAY_ALONE_SEED_BUFFER = [MOSS_DELAY_SAMPLING_SEED, 0] as const;
export const MOSS_DELAY_BESIDE_SEED_BUFFER = [MOSS_DELAY_NEIGHBOR_SEED_AFTER, MOSS_DELAY_SAMPLING_SEED] as const;
export const MOSS_DELAY_ALONE_STEP_BUFFER = [MOSS_DELAY_GENERATION_STEP, 0] as const;
export const MOSS_DELAY_BESIDE_STEP_BUFFER = [MOSS_DELAY_GENERATION_STEP, MOSS_DELAY_GENERATION_STEP] as const;
if (MOSS_DELAY_ALONE_PAD_ROWS !== 1 || MOSS_DELAY_BESIDE_PAD_ROWS !== 0
  || MOSS_DELAY_ALONE_SEED_BUFFER.join(',') !== '1246815780,0'
  || MOSS_DELAY_BESIDE_SEED_BUFFER.join(',') !== '999,1246815780'
  || MOSS_DELAY_ALONE_STEP_BUFFER.join(',') !== '5,0' || MOSS_DELAY_BESIDE_STEP_BUFFER.join(',') !== '5,5') {
  throw new Error('Bucket-2 replay must pad A alone once and preserve B then A in physical order');
}

// MOSS-TTS delayed rows to streamed sound, pinned to sglang-omni@b9a4ef4367e8d896cea10eed74acccd4f7afa485.
export const MOSS_STREAM_SOURCE_SHA = 'b9a4ef4367e8d896cea10eed74acccd4f7afa485';
export const MOSS_STREAM_REAL_CODEBOOKS = 32;
export const MOSS_STREAM_MINI_CODEBOOKS = 2;
export const MOSS_STREAM_PAD = 99;
export const MOSS_STREAM_FIRST_FRAME_ROWS = MOSS_STREAM_REAL_CODEBOOKS;
export const MOSS_STREAM_MINI_FIRST_FRAME_ROWS = MOSS_STREAM_MINI_CODEBOOKS;
export const MOSS_STREAM_MINI_FIRST_CODES = [2, 4] as const;
export const MOSS_STREAM_MINI_SECOND_CODES = [3, 5] as const;
export const MOSS_STREAM_MINI_DELAYED_CODES = [
  [MOSS_STREAM_MINI_FIRST_CODES[0], MOSS_STREAM_PAD],
  [MOSS_STREAM_MINI_SECOND_CODES[0], MOSS_STREAM_MINI_FIRST_CODES[1]],
  [MOSS_STREAM_PAD, MOSS_STREAM_MINI_SECOND_CODES[1]],
] as const;
export const MOSS_STREAM_MINI_CONTROL_ROWS = [
  { token: 'G', codes: MOSS_STREAM_MINI_DELAYED_CODES[0], a: 2, d: '∞', active: 1 },
  { token: 'D', codes: MOSS_STREAM_MINI_DELAYED_CODES[1], a: 3, d: '1', active: 1 },
  { token: 'D', codes: MOSS_STREAM_MINI_DELAYED_CODES[2], a: 4, d: '2', active: 1 },
  { token: 'E', codes: [MOSS_STREAM_PAD, MOSS_STREAM_PAD], a: 0, d: '∞', active: 0 },
] as const;
export const MOSS_STREAM_RESTORED_CODES = MOSS_STREAM_MINI_FIRST_CODES.length === MOSS_STREAM_MINI_CODEBOOKS
  ? Array.from({ length: MOSS_STREAM_MINI_DELAYED_CODES.length - (MOSS_STREAM_MINI_CODEBOOKS - 1) }, (_, time) =>
      Array.from({ length: MOSS_STREAM_MINI_CODEBOOKS }, (_, codebook) => MOSS_STREAM_MINI_DELAYED_CODES[time + codebook][codebook]))
  : [];
if (MOSS_STREAM_FIRST_FRAME_ROWS !== 32 || MOSS_STREAM_MINI_FIRST_FRAME_ROWS !== 2) {
  throw new Error('The first restored frame needs one delayed row per codebook');
}
if (MOSS_STREAM_MINI_FIRST_CODES.length !== MOSS_STREAM_MINI_CODEBOOKS
  || MOSS_STREAM_MINI_SECOND_CODES.length !== MOSS_STREAM_MINI_CODEBOOKS
  || [...MOSS_STREAM_MINI_FIRST_CODES, ...MOSS_STREAM_MINI_SECOND_CODES].some((code) => code < 0 || code >= MOSS_STREAM_PAD)) {
  throw new Error('The two miniature frames must contain two valid codes each');
}
if (MOSS_STREAM_MINI_DELAYED_CODES.length !== 3
  || MOSS_STREAM_MINI_DELAYED_CODES[0].join(',') !== `2,${MOSS_STREAM_PAD}`
  || MOSS_STREAM_MINI_DELAYED_CODES[1].join(',') !== '3,4'
  || MOSS_STREAM_MINI_DELAYED_CODES[2].join(',') !== `${MOSS_STREAM_PAD},5`
  || MOSS_STREAM_MINI_CONTROL_ROWS.map((row) => `${row.token}:${row.a}:${row.d}:${row.active}`).join('|') !== 'G:2:∞:1|D:3:1:1|D:4:2:1|E:0:∞:0') {
  throw new Error('The two-codebook control sequence must write three delayed rows, then force audio_end');
}
if (MOSS_STREAM_RESTORED_CODES.length !== 2
  || MOSS_STREAM_RESTORED_CODES[0].join(',') !== MOSS_STREAM_MINI_FIRST_CODES.join(',')
  || MOSS_STREAM_RESTORED_CODES[1].join(',') !== MOSS_STREAM_MINI_SECOND_CODES.join(',')) {
  throw new Error('Reverse delay must restore [2,4] and [3,5] from the three delayed rows');
}
export const MOSS_STREAM_TEST_CHUNK_FRAMES = 2;
export const MOSS_STREAM_FAKE_SAMPLES_PER_FRAME = 4;
export const MOSS_STREAM_CODEC_OFFSET_COST = 1000;
export const MOSS_STREAM_FIRST_PCM_VALUES = MOSS_STREAM_RESTORED_CODES.map((frame, time) =>
  frame.reduce((sum, code) => sum + code, 0) + MOSS_STREAM_CODEC_OFFSET_COST * time);
export const MOSS_STREAM_FIRST_SAMPLE_COUNT = MOSS_STREAM_RESTORED_CODES.length * MOSS_STREAM_FAKE_SAMPLES_PER_FRAME;
export const MOSS_STREAM_FIRST_PCM = MOSS_STREAM_FIRST_PCM_VALUES.flatMap((value) =>
  Array.from({ length: MOSS_STREAM_FAKE_SAMPLES_PER_FRAME }, () => value));
export const MOSS_STREAM_OFFSET_AFTER_FIRST = MOSS_STREAM_RESTORED_CODES.length;
export const MOSS_STREAM_FIRST_DECODE_ROWS = MOSS_STREAM_MINI_CODEBOOKS + MOSS_STREAM_RESTORED_CODES.length - 1;
if (MOSS_STREAM_FIRST_PCM_VALUES.join(',') !== '6,1008' || MOSS_STREAM_FIRST_SAMPLE_COUNT !== 8
  || MOSS_STREAM_FIRST_PCM.join(',') !== '6,6,6,6,1008,1008,1008,1008'
  || MOSS_STREAM_OFFSET_AFTER_FIRST !== 2 || MOSS_STREAM_FIRST_DECODE_ROWS !== 3) {
  throw new Error('Two restored frames must emit eight fake samples with values 6 and 1008 before done');
}

// A separate constructed stream: one valid frame, one all-pad frame, then one valid frame.
export const MOSS_STREAM_SEGMENTED_TIME_FRAMES = [
  MOSS_STREAM_MINI_FIRST_CODES,
  [MOSS_STREAM_PAD, MOSS_STREAM_PAD],
  MOSS_STREAM_MINI_SECOND_CODES,
] as const;
export const MOSS_STREAM_SEGMENT_A_FRAME = MOSS_STREAM_SEGMENTED_TIME_FRAMES[0];
export const MOSS_STREAM_SEGMENT_B_FRAME = MOSS_STREAM_SEGMENTED_TIME_FRAMES[2];
export const MOSS_STREAM_SEGMENT_OFFSET_AFTER_A = 1;
export const MOSS_STREAM_SEGMENT_OFFSET_RESET = 0;
export const MOSS_STREAM_SEGMENT_A_VALUE = MOSS_STREAM_SEGMENT_A_FRAME.reduce((sum, code) => sum + code, 0)
  + MOSS_STREAM_CODEC_OFFSET_COST * MOSS_STREAM_SEGMENT_OFFSET_RESET;
export const MOSS_STREAM_SEGMENT_B_VALUE = MOSS_STREAM_SEGMENT_B_FRAME.reduce((sum, code) => sum + code, 0)
  + MOSS_STREAM_CODEC_OFFSET_COST * MOSS_STREAM_SEGMENT_OFFSET_RESET;
export const MOSS_STREAM_SEGMENT_A_PCM = Array.from({ length: MOSS_STREAM_FAKE_SAMPLES_PER_FRAME }, () => MOSS_STREAM_SEGMENT_A_VALUE);
export const MOSS_STREAM_SEGMENT_B_PCM = Array.from({ length: MOSS_STREAM_FAKE_SAMPLES_PER_FRAME }, () => MOSS_STREAM_SEGMENT_B_VALUE);
export const MOSS_STREAM_SEGMENT_SAMPLE_COUNT = MOSS_STREAM_SEGMENT_A_PCM.length + MOSS_STREAM_SEGMENT_B_PCM.length;
if (MOSS_STREAM_SEGMENTED_TIME_FRAMES.length !== 3
  || MOSS_STREAM_SEGMENTED_TIME_FRAMES[1].some((code) => code !== MOSS_STREAM_PAD)
  || MOSS_STREAM_SEGMENT_A_VALUE !== 6 || MOSS_STREAM_SEGMENT_B_VALUE !== 8
  || MOSS_STREAM_SEGMENT_A_PCM.join(',') !== '6,6,6,6'
  || MOSS_STREAM_SEGMENT_B_PCM.join(',') !== '8,8,8,8'
  || MOSS_STREAM_SEGMENT_SAMPLE_COUNT !== 8) {
  throw new Error('Pad must drain A at offset 0 and reset B to offset 0 for fresh values 6 and 8');
}

// MOSS-Transcribe-Diarize, pinned to sglang-omni@867003445d86fd83cfa543b5fb546e1b35681cfe.
export const MOSS_DIA_SOURCE_SHA = '867003445d86fd83cfa543b5fb546e1b35681cfe';
export const MOSS_DIA_SAMPLE_RATE = 16_000;
export const MOSS_DIA_DURATION_S = 360;
export const MOSS_DIA_SHORT_DURATION_S = 6;
export const MOSS_DIA_MIN_TOKENS = 512;
export const MOSS_DIA_TOKENS_PER_AUDIO_SECOND = 10;
export const MOSS_DIA_DEFAULT_BUDGET = Math.max(
  MOSS_DIA_MIN_TOKENS,
  Math.ceil(MOSS_DIA_DURATION_S * MOSS_DIA_TOKENS_PER_AUDIO_SECOND),
);
export const MOSS_DIA_SHORT_BUDGET = Math.max(
  MOSS_DIA_MIN_TOKENS,
  Math.ceil(MOSS_DIA_SHORT_DURATION_S * MOSS_DIA_TOKENS_PER_AUDIO_SECOND),
);
if (MOSS_DIA_DEFAULT_BUDGET !== 3600 || MOSS_DIA_SHORT_BUDGET !== 512) {
  throw new Error('Duration-scaled budgets must be 3600 tokens for 360 seconds and 512 for 6 seconds');
}
export const MOSS_DIA_WINDOW_S = 30;
export const MOSS_DIA_WINDOW_COUNT = MOSS_DIA_DURATION_S / MOSS_DIA_WINDOW_S;
export const MOSS_DIA_TOTAL_SAMPLES = MOSS_DIA_DURATION_S * MOSS_DIA_SAMPLE_RATE;
export const MOSS_DIA_WINDOW_SAMPLES = MOSS_DIA_WINDOW_S * MOSS_DIA_SAMPLE_RATE;
export const MOSS_DIA_FEATURE_STRIDE = 160 * 2 * 4;
export const MOSS_DIA_WINDOW_EMBEDDINGS = Math.floor((MOSS_DIA_WINDOW_SAMPLES - 1) / MOSS_DIA_FEATURE_STRIDE) + 1;
export const MOSS_DIA_AUDIO_EMBEDDINGS = MOSS_DIA_WINDOW_COUNT * MOSS_DIA_WINDOW_EMBEDDINGS;
export const MOSS_DIA_HIDDEN_SIZE = 1024;
export const MOSS_DIA_MEL_BINS = 80;
export const MOSS_DIA_WINDOW_MEL_FRAMES = 3000;
export const MOSS_DIA_WINDOW_ENCODER_FRAMES = 1500;
export const MOSS_DIA_MERGED_WIDTH = 4096;
if (MOSS_DIA_WINDOW_COUNT !== 12 || MOSS_DIA_TOTAL_SAMPLES !== 5_760_000
  || MOSS_DIA_WINDOW_SAMPLES !== 480_000 || MOSS_DIA_FEATURE_STRIDE !== 1280
  || MOSS_DIA_WINDOW_EMBEDDINGS !== 375 || MOSS_DIA_AUDIO_EMBEDDINGS !== 4500
  || MOSS_DIA_HIDDEN_SIZE * 4 !== MOSS_DIA_MERGED_WIDTH) {
  throw new Error('Twelve 30-second windows must produce 4500 continuous embeddings of width 1024');
}
export const MOSS_DIA_PREFILL_CHUNK_SIZE = 4096;
export const MOSS_DIA_PREFILL_CHUNKS = [
  MOSS_DIA_PREFILL_CHUNK_SIZE,
  MOSS_DIA_AUDIO_EMBEDDINGS - MOSS_DIA_PREFILL_CHUNK_SIZE,
] as const;
export const MOSS_DIA_PARSER_FIXTURE_DURATION_S = 3;
export const MOSS_DIA_MARKUP = '[0.00][S01] Hello there.[1.20][1.30][S02] How are you.[3.00]' as const;
export const MOSS_DIA_MARKUP_ROWS = [
  '[0.00][S01] Hello there.[1.20]',
  '[1.30][S02] How are you.[3.00]',
] as const;
export const MOSS_DIA_SEGMENTS = [
  { id: 0, start: 0, end: 1.2, text: '[S01]Hello there.' },
  { id: 1, start: 1.3, end: 3, text: '[S02]How are you.' },
] as const;
if (MOSS_DIA_PREFILL_CHUNKS[0] + MOSS_DIA_PREFILL_CHUNKS[1] !== MOSS_DIA_AUDIO_EMBEDDINGS
  || MOSS_DIA_PREFILL_CHUNKS[1] !== 404 || MOSS_DIA_MARKUP_ROWS.join('') !== MOSS_DIA_MARKUP
  || MOSS_DIA_SEGMENTS.length !== 2 || MOSS_DIA_SEGMENTS[1].end !== MOSS_DIA_PARSER_FIXTURE_DURATION_S) {
  throw new Error('The 4500-position prompt needs chunks 4096 and 404 before two parser-faithful segments');
}
export const MOSS_DIA_STREAM_DEFAULT_INTERVAL_MS = 50;
export const MOSS_DIA_STREAM_TEST_INTERVAL_MS = 10;
export const MOSS_DIA_STREAM_TEST_WAIT_MS = 20;
export const MOSS_DIA_STREAM_TEST_TOKENS = ['A', 'B', 'C'] as const;
export const MOSS_DIA_STREAM_TEST_BATCH = `${MOSS_DIA_STREAM_TEST_TOKENS[1]}${MOSS_DIA_STREAM_TEST_TOKENS[2]}`;
export const MOSS_DIA_STREAM_INCOMPLETE_HEX = '80';
export const MOSS_DIA_STREAM_COMPLETION_HEX = '6f 6b';
export const MOSS_DIA_STREAM_COMPLETION_TEXT = '�ok';
if (MOSS_DIA_STREAM_TEST_WAIT_MS !== 2 * MOSS_DIA_STREAM_TEST_INTERVAL_MS
  || MOSS_DIA_STREAM_TEST_BATCH !== 'BC' || MOSS_DIA_STREAM_COMPLETION_TEXT.length !== 3) {
  throw new Error('The public stream fixtures must flush BC after 20 ms and replacement+ok after completion bytes');
}
export const MOSS_DIA_HOTWORD_PROMPT = 'Transcribe the audio.';
export const MOSS_DIA_HOTWORDS = ['RadixArk', '赵晨阳'] as const;
export const MOSS_DIA_HOTWORD_SUFFIX = ` Hotwords: ${MOSS_DIA_HOTWORDS.join(', ')}`;
export const MOSS_DIA_HOTWORD_INSTRUCTION = `${MOSS_DIA_HOTWORD_PROMPT}${MOSS_DIA_HOTWORD_SUFFIX}`;
export const MOSS_DIA_HOTWORD_COUNT = MOSS_DIA_HOTWORDS.length;
if (MOSS_DIA_HOTWORD_INSTRUCTION !== 'Transcribe the audio. Hotwords: RadixArk, 赵晨阳'
  || MOSS_DIA_HOTWORD_COUNT !== 2) {
  throw new Error('The public hotword fixture must append two terms to the English instruction');
}
export const MOSS_DIA_COMPARE_DURATION_S = 60;
export const MOSS_DIA_COMPARE_REQUEST_BUDGET = 64;
export const MOSS_DIA_COMPARE_OPERATOR_BUDGET = 32;
export const MOSS_DIA_COMPARE_DURATION_BUDGET = Math.max(
  MOSS_DIA_MIN_TOKENS,
  Math.ceil(MOSS_DIA_COMPARE_DURATION_S * MOSS_DIA_TOKENS_PER_AUDIO_SECOND),
);
export const MOSS_DIA_COMPARE_REMAINING_CONTEXT = 50;
export const MOSS_DIA_COMPARE_OPERATOR_FINAL = Math.min(
  MOSS_DIA_COMPARE_OPERATOR_BUDGET,
  MOSS_DIA_COMPARE_REMAINING_CONTEXT,
);
export const MOSS_DIA_COMPARE_REQUEST_FINAL = Math.min(
  MOSS_DIA_COMPARE_REQUEST_BUDGET,
  MOSS_DIA_COMPARE_REMAINING_CONTEXT,
);
export const MOSS_DIA_COMPARE_DURATION_FINAL = Math.min(
  MOSS_DIA_COMPARE_DURATION_BUDGET,
  MOSS_DIA_COMPARE_REMAINING_CONTEXT,
);
if (MOSS_DIA_COMPARE_DURATION_BUDGET !== 600 || MOSS_DIA_COMPARE_OPERATOR_FINAL !== 32
  || MOSS_DIA_COMPARE_REQUEST_FINAL !== 50 || MOSS_DIA_COMPARE_DURATION_FINAL !== 50) {
  throw new Error('The 60-second comparison must select 32, 64 and 600, then clamp to 32, 50 and 50');
}

// Voxtral TTS, pinned to sglang-omni@188e164f0786ff38021d8c8a769c69587e40a498.
export const VOXTRAL_SOURCE_SHA = '188e164f0786ff38021d8c8a769c69587e40a498';
export const VOXTRAL_SAMPLE_RATE = 24_000;
export const VOXTRAL_PRETRANSFORM_PATCH = 240;
export const VOXTRAL_ENCODER_STRIDES = [2, 2, 2, 1] as const;
export const VOXTRAL_FRAME_RATE = VOXTRAL_SAMPLE_RATE / (
  VOXTRAL_PRETRANSFORM_PATCH * VOXTRAL_ENCODER_STRIDES.reduce((product, stride) => product * stride, 1)
);
export const VOXTRAL_SAMPLES_PER_FRAME = VOXTRAL_SAMPLE_RATE / VOXTRAL_FRAME_RATE;
export const VOXTRAL_FRAME_MS = 1000 / VOXTRAL_FRAME_RATE;
export const VOXTRAL_CODEBOOKS = 37;
export const VOXTRAL_TRANSPORT_FRAMES = 5;
export const VOXTRAL_PENDING_TRANSPORT_FRAMES = VOXTRAL_TRANSPORT_FRAMES - 1;
export const VOXTRAL_PENDING_TRANSPORT_CODES = VOXTRAL_PENDING_TRANSPORT_FRAMES * VOXTRAL_CODEBOOKS;
export const VOXTRAL_TRANSPORT_CODES = VOXTRAL_TRANSPORT_FRAMES * VOXTRAL_CODEBOOKS;
export const VOXTRAL_TRANSPORT_AUDIO_MS = VOXTRAL_TRANSPORT_FRAMES * VOXTRAL_FRAME_MS;
if (VOXTRAL_FRAME_RATE !== 12.5 || VOXTRAL_SAMPLES_PER_FRAME !== 1920 || VOXTRAL_FRAME_MS !== 80
  || VOXTRAL_PENDING_TRANSPORT_CODES !== 148 || VOXTRAL_TRANSPORT_CODES !== 185
  || VOXTRAL_TRANSPORT_AUDIO_MS !== 400) {
  throw new Error('Five 37-code frames must carry 185 codes and represent 400 ms at 12.5 frames/s');
}

// Step 2: the public voice-cache fixture.
export const VOXTRAL_VOICE_IDS = [1, 25, 24, 24, 24, 36, 100, 25] as const;
export const VOXTRAL_AUDIO_TOKEN_ID = 24;
export const VOXTRAL_VOICE_PLACEHOLDERS = VOXTRAL_VOICE_IDS.filter((id) => id === VOXTRAL_AUDIO_TOKEN_ID).length;
export const VOXTRAL_DEFAULT_VOICE = 'cheerful_female';
export const VOXTRAL_OTHER_VOICE = 'neutral_female';
export const VOXTRAL_VOICE_CACHE_PREFIX = 'voxtral_voice:';
if (VOXTRAL_VOICE_PLACEHOLDERS !== 3 || VOXTRAL_DEFAULT_VOICE === VOXTRAL_OTHER_VOICE) {
  throw new Error('The public voice fixture must have three ID-24 positions and two distinct voices');
}

// Step 3: one semantic codebook, 36 acoustic codebooks and seven Euler updates.
export const VOXTRAL_SEMANTIC_CODEBOOKS = 1;
export const VOXTRAL_ACOUSTIC_CODEBOOKS = 36;
export const VOXTRAL_FLOW_TIMESTEPS = 8;
export const VOXTRAL_EULER_UPDATES = VOXTRAL_FLOW_TIMESTEPS - 1;
export const VOXTRAL_ACOUSTIC_LEVELS = 21;
export const VOXTRAL_SPECIAL_TOKEN_OFFSET = 2;
export const VOXTRAL_SEMANTIC_SCORE_IDS = [2, 3, 4] as const;
export const VOXTRAL_SEMANTIC_SCORES = [0.1, 0.9, 0.2] as const;
export const VOXTRAL_SEMANTIC_EXAMPLE_CODE = VOXTRAL_SEMANTIC_SCORE_IDS[
  VOXTRAL_SEMANTIC_SCORES.indexOf(Math.max(...VOXTRAL_SEMANTIC_SCORES))
];
export const VOXTRAL_SAMPLED_EXAMPLE = [0.35, -0.6] as const;
export const VOXTRAL_ACOUSTIC_EXAMPLE_CODES = VOXTRAL_SAMPLED_EXAMPLE.map((value) =>
  Math.round(((value + 1) / 2) * (VOXTRAL_ACOUSTIC_LEVELS - 1)) + VOXTRAL_SPECIAL_TOKEN_OFFSET);
if (VOXTRAL_SEMANTIC_CODEBOOKS + VOXTRAL_ACOUSTIC_CODEBOOKS !== VOXTRAL_CODEBOOKS
  || VOXTRAL_EULER_UPDATES !== 7 || VOXTRAL_SEMANTIC_EXAMPLE_CODE !== 3
  || VOXTRAL_ACOUSTIC_EXAMPLE_CODES.join(',') !== '16,6') {
  throw new Error('The constructed frame must select semantic code 3 and two offset acoustic codes 16 and 6');
}

// Step 4: the public async fixture and a two-of-37 constructed embedding sum.
export const VOXTRAL_ACTIVE_SEMANTIC_CODES = [11, 22, 33] as const;
export const VOXTRAL_SKIPPED_REQUESTS = 2;
export const VOXTRAL_FEEDBACK_EMBEDDINGS = [
  { code: 11, values: [1, 2] },
  { code: 12, values: [3, 4] },
] as const;
export const VOXTRAL_FEEDBACK_SUM = [0, 1].map((index) =>
  VOXTRAL_FEEDBACK_EMBEDDINGS.reduce((sum, embedding) => sum + embedding.values[index], 0));
if (VOXTRAL_ACTIVE_SEMANTIC_CODES.length !== 3 || VOXTRAL_SKIPPED_REQUESTS !== 2
  || VOXTRAL_FEEDBACK_SUM.join(',') !== '4,6') {
  throw new Error('The active fixture must emit 11, 22 and 33 while two requests skip output; toy embeddings sum to 4 and 6');
}

// Step 5: the public transport fixture sends five rows, then a two-row tail.
export const VOXTRAL_TRANSPORT_MAIN_VALUES = [0, 1, 2, 3, 4] as const;
export const VOXTRAL_TRANSPORT_TAIL_VALUES = [5, 6] as const;
export const VOXTRAL_TRANSPORT_TAIL_CODES = VOXTRAL_TRANSPORT_TAIL_VALUES.length * VOXTRAL_CODEBOOKS;
if (VOXTRAL_TRANSPORT_MAIN_VALUES.length !== VOXTRAL_TRANSPORT_FRAMES
  || VOXTRAL_TRANSPORT_MAIN_VALUES[0] !== 0 || VOXTRAL_TRANSPORT_MAIN_VALUES[4] !== 4
  || VOXTRAL_TRANSPORT_TAIL_VALUES.join(',') !== '5,6' || VOXTRAL_TRANSPORT_TAIL_CODES !== 74) {
  throw new Error('The public transport fixture must send 0 through 4, then tail rows 5 and 6 with 74 codes');
}

// Step 6: production readiness and the public bounded-backlog fixture.
export const VOXTRAL_INITIAL_CHUNK_FRAMES = 5;
export const VOXTRAL_CHUNK_FRAMES = 25;
export const VOXTRAL_LEFT_CONTEXT_FRAMES = 25;
export const VOXTRAL_MAX_NEW_FRAMES = 2 * VOXTRAL_CHUNK_FRAMES;
export const VOXTRAL_MAX_WINDOW_FRAMES = VOXTRAL_LEFT_CONTEXT_FRAMES + VOXTRAL_MAX_NEW_FRAMES;
export const VOXTRAL_BACKLOG_FRAMES = 20;
export const VOXTRAL_TEST_INITIAL_FRAMES = 2;
export const VOXTRAL_TEST_CHUNK_FRAMES = 3;
export const VOXTRAL_TEST_CONTEXT_FRAMES = 2;
export const VOXTRAL_BACKLOG_WINDOWS = [8, 6, 8, 6] as const;
export const VOXTRAL_BACKLOG_NEW_FRAMES = VOXTRAL_BACKLOG_WINDOWS.map((size) => size - VOXTRAL_TEST_CONTEXT_FRAMES);
if (VOXTRAL_MAX_NEW_FRAMES !== 50 || VOXTRAL_MAX_WINDOW_FRAMES !== 75
  || VOXTRAL_BACKLOG_NEW_FRAMES.join(',') !== '6,4,6,4'
  || VOXTRAL_BACKLOG_NEW_FRAMES.reduce((sum, count) => sum + count, 0) !== VOXTRAL_BACKLOG_FRAMES) {
  throw new Error('Production windows allow 25 old plus 50 new; public backlog windows emit 6,4,6,4 of 20 frames');
}

// Step 7: the public causal fake-codec fixture proves streamed/full equality.
export const VOXTRAL_FAKE_FRAME_VALUES = Array.from({ length: 10 }, (_, index) => index + 3);
export const VOXTRAL_FAKE_CODEBOOKS = 2;
export const VOXTRAL_FAKE_SAMPLES_PER_FRAME = 3;
export const VOXTRAL_FAKE_ARRIVALS = [1, 3, 5, 1] as const;
export const VOXTRAL_FAKE_CHUNK_FRAMES = [4, 5, 1] as const;
export const VOXTRAL_FAKE_CHUNK_SAMPLES = VOXTRAL_FAKE_CHUNK_FRAMES.map((count) => count * VOXTRAL_FAKE_SAMPLES_PER_FRAME);
export const VOXTRAL_FAKE_TOTAL_SAMPLES = VOXTRAL_FAKE_FRAME_VALUES.length * VOXTRAL_FAKE_SAMPLES_PER_FRAME;
export const VOXTRAL_FAKE_FIRST_SAMPLE = 10 * VOXTRAL_FAKE_FRAME_VALUES[0] + VOXTRAL_FAKE_FRAME_VALUES[0];
export const VOXTRAL_FAKE_SAMPLE_RATE = 1000;
export const VOXTRAL_FADE_IN_MS = 10;
export const VOXTRAL_FAKE_FADE_SAMPLES = VOXTRAL_FADE_IN_MS * VOXTRAL_FAKE_SAMPLE_RATE / 1000;
export const VOXTRAL_FADE_SAMPLES = VOXTRAL_FADE_IN_MS * VOXTRAL_SAMPLE_RATE / 1000;
if (VOXTRAL_FAKE_CHUNK_SAMPLES.join(',') !== '12,15,3'
  || VOXTRAL_FAKE_CHUNK_SAMPLES.reduce((sum, count) => sum + count, 0) !== VOXTRAL_FAKE_TOTAL_SAMPLES
  || VOXTRAL_FAKE_TOTAL_SAMPLES !== 30 || VOXTRAL_FAKE_FIRST_SAMPLE !== 33
  || VOXTRAL_FAKE_FADE_SAMPLES !== 10 || VOXTRAL_FADE_SAMPLES !== 240) {
  throw new Error('The public fake codec must emit chunks 12,15,3 totaling 30 samples; first sample 33 and fade lengths 10 and 240');
}

// Step 8: a separate one-second constructed byte comparison.
export const VOXTRAL_PCM_BYTES_PER_SAMPLE = 2;
export const VOXTRAL_CHANNELS = 1;
export const VOXTRAL_BIT_DEPTH = 16;
export const VOXTRAL_WAV_HEADER_BYTES = 44;
export const VOXTRAL_BYTE_EXAMPLE_SAMPLES = VOXTRAL_SAMPLE_RATE;
export const VOXTRAL_BYTE_EXAMPLE_PCM_BYTES = VOXTRAL_BYTE_EXAMPLE_SAMPLES * VOXTRAL_PCM_BYTES_PER_SAMPLE * VOXTRAL_CHANNELS;
export const VOXTRAL_BYTE_EXAMPLE_WAV_BYTES = VOXTRAL_BYTE_EXAMPLE_PCM_BYTES + VOXTRAL_WAV_HEADER_BYTES;
if (VOXTRAL_BYTE_EXAMPLE_PCM_BYTES !== 48_000 || VOXTRAL_BYTE_EXAMPLE_WAV_BYTES !== 48_044
  || VOXTRAL_BIT_DEPTH !== 8 * VOXTRAL_PCM_BYTES_PER_SAMPLE) {
  throw new Error('One second of mono PCM16 must be 48000 bytes and 48044 bytes with the 44-byte WAV header');
}

// Ming-Omni, pinned to sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb.
export const MING_SOURCE_SHA = '21b825252fb3b6735c2d5a24b4aed743210102eb';
export const MING_SAMPLE_RATE = 44_100;

// Step 1: one historical paired H100-class measurement at concurrency one.
export const MING_C1_STREAM_FIRST_S = 0.236;
export const MING_C1_NONSTREAM_FULL_S = 0.509;
export const MING_C1_STREAM_QPS = 1.206;
export const MING_C1_NONSTREAM_QPS = 1.956;
export const MING_C1_FIRST_DELTA_S = MING_C1_NONSTREAM_FULL_S - MING_C1_STREAM_FIRST_S;
export const MING_C1_FIRST_RATIO = MING_C1_NONSTREAM_FULL_S / MING_C1_STREAM_FIRST_S;
export const MING_C1_THROUGHPUT_COST_PERCENT = (
  MING_C1_NONSTREAM_QPS - MING_C1_STREAM_QPS
) / MING_C1_NONSTREAM_QPS * 100;
export const MING_BENCHMARK_TIME_SCALE_S = 0.55;
export const MING_BENCHMARK_QPS_SCALE = 2;
if (MING_C1_FIRST_DELTA_S.toFixed(3) !== '0.273' || MING_C1_FIRST_RATIO.toFixed(2) !== '2.16'
  || MING_C1_THROUGHPUT_COST_PERCENT.toFixed(2) !== '38.34') {
  throw new Error('The historical c=1 row must give 0.273 s, 2.16× and 38.34%');
}

// Step 2: launch-time graph selection is separate from request-time output and wire controls.
export const MING_SHARED_STREAMING_STAGES = [
  'preprocessing', 'audio_encoder', 'image_encoder', 'mm_aggregate', 'thinker', 'decode',
] as const;
export const MING_DEFAULT_TERMINAL_STAGE = 'talker';
export const MING_STREAMING_TERMINAL_STAGES = ['segmenter', 'talker_stream'] as const;
export const MING_DEFAULT_STAGE_COUNT = MING_SHARED_STREAMING_STAGES.length + 1;
export const MING_STREAMING_STAGE_COUNT = MING_SHARED_STREAMING_STAGES.length + MING_STREAMING_TERMINAL_STAGES.length;
export const MING_DEFAULT_AGGREGATE_WAV_COUNT = 1;
if (MING_DEFAULT_STAGE_COUNT !== 7 || MING_STREAMING_STAGE_COUNT !== 8 || MING_DEFAULT_AGGREGATE_WAV_COUNT !== 1) {
  throw new Error('Default speech has seven stages and one aggregate WAV; streaming speech has eight stages');
}

// Step 3: the public streaming tokenizer fixture forks each token into two payload types.
export const MING_TOKEN_IDS = [5, 6, 7, 8] as const;
export const MING_TOKEN_DELTAS = ['Hello', ' world', '.', ' Tail'] as const;
export const MING_TOKEN_UTF8_BYTES = MING_TOKEN_DELTAS.map((text) => text.length);
export const MING_TOKEN_FULL_TEXT = MING_TOKEN_DELTAS.join('');
if (MING_TOKEN_IDS.length !== MING_TOKEN_DELTAS.length || MING_TOKEN_UTF8_BYTES.join(',') !== '5,6,1,5'
  || MING_TOKEN_FULL_TEXT !== 'Hello world. Tail') {
  throw new Error('The public token fixture must decode 5,6,7,8 to Hello world. Tail');
}

// Step 4: the public segmenter fixture and the separate production defaults.
export const MING_SEGMENT_FIXTURE = { min: 2, max: 20, firstMin: 2, firstWaitMs: 10_000 } as const;
export const MING_SEGMENT_PRODUCTION = { min: 8, max: 40, firstMin: 4, firstWaitMs: 450 } as const;
export const MING_SEGMENT_FIRST_TEXT = 'Hello world.';
export const MING_SEGMENT_TAIL_TEXT = ' Tail piece';
export const MING_SEGMENT_FIRST_WORDS = MING_SEGMENT_FIRST_TEXT.trim().split(/\s+/).length;
export const MING_SEGMENT_TAIL_WORDS = MING_SEGMENT_TAIL_TEXT.trim().split(/\s+/).length;
export const MING_SEGMENT_COUNT = 2;
if (MING_SEGMENT_FIRST_WORDS !== MING_SEGMENT_FIXTURE.min || MING_SEGMENT_TAIL_WORDS !== 2
  || MING_SEGMENT_COUNT !== 2 || MING_SEGMENT_PRODUCTION.firstWaitMs !== 450) {
  throw new Error('The public segmenter fixture must emit Hello world. and a final Tail piece, totaling two segments');
}

// Step 5: public FakeTalker emits two synthetic float32 waveforms per segment.
export const MING_FAKE_CHUNKS_PER_SEGMENT = 2;
export const MING_FAKE_SAMPLES_PER_CHUNK = 512;
export const MING_FAKE_BYTES_PER_SAMPLE = 4;
export const MING_FAKE_BYTES_PER_CHUNK = MING_FAKE_SAMPLES_PER_CHUNK * MING_FAKE_BYTES_PER_SAMPLE;
export const MING_FAKE_AUDIO_CHUNK_COUNT = MING_SEGMENT_COUNT * MING_FAKE_CHUNKS_PER_SEGMENT;
export const MING_FAKE_SEGMENT_IDS = [0, 0, 1, 1] as const;
if (MING_FAKE_BYTES_PER_CHUNK !== 2048 || MING_FAKE_AUDIO_CHUNK_COUNT !== 4
  || MING_FAKE_SEGMENT_IDS.length !== MING_FAKE_AUDIO_CHUNK_COUNT) {
  throw new Error('Two FakeTalker segments must produce four 2048-byte chunks with IDs 0,0,1,1');
}

// Step 6: WAV encoding turns each fixture waveform into an independent PCM16 container.
export const MING_PCM_BYTES_PER_SAMPLE = 2;
export const MING_WAV_HEADER_BYTES = 44;
export const MING_FAKE_PCM_BYTES_PER_CHUNK = MING_FAKE_SAMPLES_PER_CHUNK * MING_PCM_BYTES_PER_SAMPLE;
export const MING_FAKE_WAV_BYTES_PER_CHUNK = MING_FAKE_PCM_BYTES_PER_CHUNK + MING_WAV_HEADER_BYTES;
if (MING_FAKE_PCM_BYTES_PER_CHUNK !== 1024 || MING_FAKE_WAV_BYTES_PER_CHUNK !== 1068
  || MING_PCM_BYTES_PER_SAMPLE * 8 !== 16) {
  throw new Error('Each 512-sample fixture chunk must encode as 1024 PCM16 bytes plus a 44-byte WAV header');
}

// Step 7: the paired historical row at concurrency four removes streaming's timing advantage.
export const MING_C4_STREAM_FIRST_S = 1.269;
export const MING_C4_NONSTREAM_FULL_S = 1.260;
export const MING_C4_STREAM_QPS = 1.368;
export const MING_C4_NONSTREAM_QPS = 2.990;
export const MING_C4_FIRST_DELAY_S = MING_C4_STREAM_FIRST_S - MING_C4_NONSTREAM_FULL_S;
export const MING_C4_THROUGHPUT_COST_PERCENT = (
  MING_C4_NONSTREAM_QPS - MING_C4_STREAM_QPS
) / MING_C4_NONSTREAM_QPS * 100;
export const MING_C4_BENCHMARK_TIME_SCALE_S = 1.4;
export const MING_C4_BENCHMARK_QPS_SCALE = 3;
if (MING_C4_FIRST_DELAY_S.toFixed(3) !== '0.009'
  || MING_C4_THROUGHPUT_COST_PERCENT.toFixed(2) !== '54.25') {
  throw new Error('The historical c=4 row must give 0.009 s later and 54.25% lower throughput');
}

// VoxCPM, pinned to sglang-omni@21b825252fb3b6735c2d5a24b4aed743210102eb.
export const VOXCPM_SOURCE_SHA = '21b825252fb3b6735c2d5a24b4aed743210102eb';
export const VOXCPM_DEFAULT_MAX_NEW_TOKENS = 4096;
export const VOXCPM_AUDIO_TEXT_RATIO = 6;
export const VOXCPM_AUDIO_TEXT_SLACK = 10;
export const VOXCPM_CAP_FIXTURES = [
  { targetTokens: 681, requested: VOXCPM_DEFAULT_MAX_NEW_TOKENS, requestLabel: 'default 4096' },
  { targetTokens: 682, requested: VOXCPM_DEFAULT_MAX_NEW_TOKENS, requestLabel: 'default 4096' },
  { targetTokens: 682, requested: 5000, requestLabel: '5000' },
  { targetTokens: 682, requested: 512, requestLabel: '512' },
].map((fixture) => ({
  ...fixture,
  relativeBound: fixture.targetTokens * VOXCPM_AUDIO_TEXT_RATIO + VOXCPM_AUDIO_TEXT_SLACK,
  cap: Math.min(fixture.requested, fixture.targetTokens * VOXCPM_AUDIO_TEXT_RATIO + VOXCPM_AUDIO_TEXT_SLACK),
}));
export const VOXCPM_MOTIVATION_EXTRA_PATCHES = VOXCPM_CAP_FIXTURES[2].requested - VOXCPM_CAP_FIXTURES[2].relativeBound;
if (VOXCPM_CAP_FIXTURES.map((fixture) => fixture.relativeBound).join(',') !== '4096,4102,4102,4102'
  || VOXCPM_CAP_FIXTURES.map((fixture) => fixture.cap).join(',') !== '4096,4096,4102,512'
  || VOXCPM_MOTIVATION_EXTRA_PATCHES !== 898) {
  throw new Error('The public VoxCPM cap fixtures must choose 4096, 4096, 4102 and 512; the 5000 request is 898 higher');
}

// Step 2: two pipeline configs produce the same two-stage layout for three documented model paths.
export const VOXCPM_MODEL_VERSIONS = [
  { version: '1.0', checkpoint: 'openbmb/VoxCPM-0.5B', config: 'VoxCPMPipelineConfig', decoder: 'AudioVAE' },
  { version: '1.5', checkpoint: 'OpenBMB/VoxCPM1.5', config: 'VoxCPMPipelineConfig', decoder: 'AudioVAE' },
  { version: '2.0', checkpoint: 'openbmb/VoxCPM2', config: 'VoxCPM2PipelineConfig', decoder: 'AudioVAEV2' },
] as const;
export const VOXCPM_SHARED_STAGES = ['preprocessing', 'tts_engine'] as const;
export const VOXCPM_CONFIG_COUNT = new Set(VOXCPM_MODEL_VERSIONS.map((model) => model.config)).size;
export const VOXCPM_ROUTE_EXAMPLE = VOXCPM_CAP_FIXTURES[2];
if (VOXCPM_MODEL_VERSIONS.length !== 3 || VOXCPM_CONFIG_COUNT !== 2
  || VOXCPM_SHARED_STAGES.join('→') !== 'preprocessing→tts_engine'
  || VOXCPM_MODEL_VERSIONS.map((model) => model.decoder).join(',') !== 'AudioVAE,AudioVAE,AudioVAEV2'
  || VOXCPM_ROUTE_EXAMPLE.cap !== 4102) {
  throw new Error('Three VoxCPM model paths use two configs, one two-stage layout and versioned sound decoders');
}

// Step 3: one constructed VoxCPM2 recording, with the transcript's trailing space preserved.
export const VOXCPM_REFERENCE_EXAMPLE = {
  recordingText: 'A red door.',
  referenceText: 'A red door. ',
  targetText: 'It opens now.',
} as const;
export const VOXCPM_REFERENCE_COMBINED_TEXT = `${VOXCPM_REFERENCE_EXAMPLE.referenceText}${VOXCPM_REFERENCE_EXAMPLE.targetText}`;
export const VOXCPM_REFERENCE_DISPLAY_TEXT = `${VOXCPM_REFERENCE_EXAMPLE.referenceText.slice(0, -1)}␣`;
export const VOXCPM_REFERENCE_DISPLAY_COMBINED = `${VOXCPM_REFERENCE_DISPLAY_TEXT}${VOXCPM_REFERENCE_EXAMPLE.targetText}`;
export const VOXCPM_REFERENCE_BRANCH_COUNT = 2;
if (VOXCPM_REFERENCE_COMBINED_TEXT !== 'A red door. It opens now.'
  || VOXCPM_REFERENCE_DISPLAY_TEXT !== 'A red door.␣'
  || VOXCPM_REFERENCE_DISPLAY_COMBINED !== 'A red door.␣It opens now.'
  || VOXCPM_REFERENCE_BRANCH_COUNT !== 2) {
  throw new Error('VoxCPM2 continuation must preserve the reference trailing space without adding a separator');
}

// Step 4: the public decode test's tiny latent and retained feedback, assigned to a new constructed request C.
export const VOXCPM_FEEDBACK_EXAMPLE = {
  latentRows: 2,
  latentColumns: 2,
  latentValue: 9,
  feedback: [1, 2, 3, 4],
  v2TestFusionWeights: [1, 3],
} as const;
export const VOXCPM_FEEDBACK_V2_TEST_FACTOR = VOXCPM_FEEDBACK_EXAMPLE.v2TestFusionWeights.reduce(
  (sum, weight) => sum + weight, 0,
);
export const VOXCPM_FEEDBACK_V2_TEST_RESIDUAL = VOXCPM_FEEDBACK_EXAMPLE.feedback.map(
  (value) => value * VOXCPM_FEEDBACK_V2_TEST_FACTOR,
);
if (VOXCPM_FEEDBACK_EXAMPLE.latentRows * VOXCPM_FEEDBACK_EXAMPLE.latentColumns !== 4
  || VOXCPM_FEEDBACK_V2_TEST_FACTOR !== 4
  || VOXCPM_FEEDBACK_V2_TEST_RESIDUAL.join(',') !== '4,8,12,16') {
  throw new Error('The V2 test double must derive residual input [4,8,12,16] from fusion weights 1 and 3');
}

// Step 5: public advance-step rows D, E0 and F, a constructed E continuation, and a both-true counterfactual D′.
export const VOXCPM_STOP_TOKEN_ID = 2;
export const VOXCPM_CONTINUE_TOKEN_ID = 101;
export const VOXCPM_STOP_ROWS = [
  { id: 'D', i: 1, stopFlag: 1, minLen: 0, maxNewTokens: 10, source: 'public' },
  { id: 'E0', i: 0, stopFlag: 1, minLen: 2, maxNewTokens: 10, source: 'public' },
  { id: 'E2', i: 2, stopFlag: 1, minLen: 2, maxNewTokens: 10, source: 'constructed' },
  { id: 'E3', i: 3, stopFlag: 1, minLen: 2, maxNewTokens: 10, source: 'constructed' },
  { id: 'F', i: 0, stopFlag: 0, minLen: 0, maxNewTokens: 1, source: 'public' },
  { id: 'D′', i: 1, stopFlag: 1, minLen: 0, maxNewTokens: 2, source: 'counterfactual' },
].map((row) => {
  const stepCount = row.i + 1;
  const modelStop = row.stopFlag === 1 && row.i > row.minLen;
  const reachedLimit = stepCount >= row.maxNewTokens;
  const finished = modelStop || reachedLimit;
  return { ...row, stepCount, modelStop, reachedLimit, finished,
    nextTokenId: finished ? VOXCPM_STOP_TOKEN_ID : VOXCPM_CONTINUE_TOKEN_ID };
});
if (VOXCPM_STOP_ROWS.map((row) => row.modelStop).join(',') !== 'true,false,false,true,false,true'
  || VOXCPM_STOP_ROWS.map((row) => row.reachedLimit).join(',') !== 'false,false,false,false,true,true'
  || VOXCPM_STOP_ROWS.map((row) => row.nextTokenId).join(',') !== '2,101,101,2,2,2'
  || VOXCPM_STOP_ROWS[2].i !== VOXCPM_STOP_ROWS[2].minLen
  || VOXCPM_STOP_ROWS[2].modelStop) {
  throw new Error('Stop rows must separate model gate, equality, hard limit and one both-true stop');
}

// Step 6: a constructed three-cell toy sum makes V1's bounded window and V2's generated layer history visible.
export const VOXCPM_V1_DEFAULT_PREFIX_PATCHES = 3;
export const VOXCPM_V2_DEFAULT_PREFIX_PATCHES = 4;
export const VOXCPM_V1_DEFAULT_RETAINED_PATCHES = VOXCPM_V1_DEFAULT_PREFIX_PATCHES - 1;
export const VOXCPM_HISTORY_TOY = {
  reference: [10, 20],
  generated: [1, 2, 3],
  cells: VOXCPM_V1_DEFAULT_RETAINED_PATCHES,
} as const;
const historySum = (values: readonly number[]) => values.reduce((sum, value) => sum + value, 0);
let v1History: number[] = [...VOXCPM_HISTORY_TOY.reference];
let v2History: number[] = Array(VOXCPM_HISTORY_TOY.cells).fill(0);
export const VOXCPM_HISTORY_ROWS = VOXCPM_HISTORY_TOY.generated.map((value, index) => {
  const v1Input = [...v1History, value];
  const v2Input = [...v2History, value];
  v1History = v1Input.slice(-VOXCPM_HISTORY_TOY.cells);
  v2History = v2Input.slice(-VOXCPM_HISTORY_TOY.cells);
  return {
    id: `g${index + 1}`,
    value,
    v1: { input: v1Input, result: historySum(v1Input), saved: [...v1History] },
    v2: { input: v2Input, result: historySum(v2Input), saved: [...v2History] },
  };
});
if (VOXCPM_V1_DEFAULT_RETAINED_PATCHES !== 2 || VOXCPM_V2_DEFAULT_PREFIX_PATCHES !== 4
  || VOXCPM_HISTORY_ROWS.map((row) => row.v1.input.join(',')).join('|') !== '10,20,1|20,1,2|1,2,3'
  || VOXCPM_HISTORY_ROWS.map((row) => row.v1.result).join(',') !== '31,23,6'
  || VOXCPM_HISTORY_ROWS.map((row) => row.v1.saved.join(',')).join('|') !== '20,1|1,2|2,3'
  || VOXCPM_HISTORY_ROWS.map((row) => row.v2.input.join(',')).join('|') !== '0,0,1|0,1,2|1,2,3'
  || VOXCPM_HISTORY_ROWS.map((row) => row.v2.result).join(',') !== '1,3,6'
  || VOXCPM_HISTORY_ROWS.map((row) => row.v2.saved.join(',')).join('|') !== '0,1|1,2|2,3') {
  throw new Error('The toy decoder must show V1 reference eviction and V2 generated history after zero warm-up');
}

// Step 7: public runner values, composed side by side, and the separate full-causal decode fixture.
export const VOXCPM_DECODE_DEFAULT_PATCH_COUNT = 1;
export const VOXCPM_DECODE_TEST_OVERRIDE_PATCH_COUNT = 3;
export const VOXCPM_SCHEDULE_PATCHES = [1, 2, 3, 4] as const;
export const VOXCPM_SCHEDULE_ROWS = VOXCPM_SCHEDULE_PATCHES.map((value, index) => ({
  id: `g${index + 1}`,
  value,
  defaultEmit: [value],
  overrideHold: index < 2 ? VOXCPM_SCHEDULE_PATCHES.slice(0, index + 1) : [],
  overrideEmit: index === 2 ? VOXCPM_SCHEDULE_PATCHES.slice(0, 3) : index === 3 ? [value] : null,
  overrideStop: index === 3,
}));
if (VOXCPM_SCHEDULE_ROWS.map((row) => row.defaultEmit.join(',')).join('|') !== '1|2|3|4'
  || VOXCPM_SCHEDULE_ROWS.map((row) => row.overrideHold.join(',')).join('|') !== '1|1,2||'
  || VOXCPM_SCHEDULE_ROWS.map((row) => row.overrideEmit?.join(',') ?? 'none').join('|') !== 'none|none|1,2,3|4'
  || VOXCPM_SCHEDULE_ROWS.map((row) => row.overrideStop).join(',') !== 'false,false,false,true') {
  throw new Error('The public schedule must emit every patch by default, group three under the test override, and flush on stop');
}

export const VOXCPM_STREAM_WHOLE_EXAMPLE = {
  input: [1, 2, 3, 4, 5],
  chunks: [[1, 2], [3, 4, 5]],
  output: [1, 2, 3, 4, 5].map((value, index, input) => value + (index ? input[index - 1] : 0) + (index > 1 ? input[index - 2] : 0)),
} as const;
if (VOXCPM_STREAM_WHOLE_EXAMPLE.chunks.flat().join(',') !== VOXCPM_STREAM_WHOLE_EXAMPLE.input.join(',')
  || VOXCPM_STREAM_WHOLE_EXAMPLE.output.join(',') !== '1,3,6,9,12') {
  throw new Error('The public TinyDecoder fixture must join [1,2] and [3,4,5] into [1,3,6,9,12]');
}

// Step 8: a new constructed delivery example uses real PCM16 byte layout, not Step 7's float32 values.
const pcm16Bytes = (samples: readonly number[]) => samples.flatMap((value) => [value & 0xff, (value >> 8) & 0xff]);
const byteHex = (bytes: readonly number[]) => bytes.map((value) => value.toString(16).padStart(2, '0').toUpperCase()).join(' ');

export const VOXCPM_DELIVERY_CHUNKS = [[0, 1], [-1]].map((samples, index) => {
  const bytes = pcm16Bytes(samples);
  return { id: `C${index + 1}`, samples, bytes, hex: byteHex(bytes) };
});
export const VOXCPM_DELIVERY_RAW_BYTES = VOXCPM_DELIVERY_CHUNKS.flatMap((chunk) => chunk.bytes);
export const VOXCPM_DELIVERY_RAW_HEX = byteHex(VOXCPM_DELIVERY_RAW_BYTES);
export const VOXCPM_PCM16_SAMPLE_BYTES = 2;
export const VOXCPM_WAV_HEADER_BYTES = 44;
export const VOXCPM_WAV_TOTAL_BYTES = VOXCPM_WAV_HEADER_BYTES + VOXCPM_DELIVERY_RAW_BYTES.length;
export const VOXCPM_DELIVERY_FINISH_REASON = 'stop';
if (VOXCPM_DELIVERY_CHUNKS.map((chunk) => chunk.hex).join('|') !== '00 00 01 00|FF FF'
  || VOXCPM_DELIVERY_RAW_HEX !== '00 00 01 00 FF FF'
  || VOXCPM_DELIVERY_RAW_BYTES.length !== 3 * VOXCPM_PCM16_SAMPLE_BYTES
  || VOXCPM_WAV_TOTAL_BYTES !== 50) {
  throw new Error('The delivery example must encode three PCM16 samples as six bytes and wrap them in a 50-byte WAV file');
}

// Fish Audio Drama 3, Step 1: documented engine-weight costs and the default stage route.
export const DRAMA3_FP8_ENGINE_WEIGHT_GB = 37.0;
export const DRAMA3_INT4_ENGINE_WEIGHT_GB = 20.8;
export const DRAMA3_WEIGHT_SAVING_GB = Number((DRAMA3_FP8_ENGINE_WEIGHT_GB - DRAMA3_INT4_ENGINE_WEIGHT_GB).toFixed(1));
export const DRAMA3_WEIGHT_SAVING_PERCENT = DRAMA3_WEIGHT_SAVING_GB / DRAMA3_FP8_ENGINE_WEIGHT_GB * 100;
export const DRAMA3_WEIGHT_BAR_SCALE_GB = 40;
export const DRAMA3_DEFAULT_STAGES = ['preprocessing', 'tts_engine', 'vocoder'] as const;
if (DRAMA3_WEIGHT_SAVING_GB !== 16.2 || DRAMA3_DEFAULT_STAGES.length !== 3) {
  throw new Error('Drama 3 must compare 37.0 GB with 20.8 GB across three stages');
}

// Step 2: the cookbook names sixteen tag spellings; the pinned speech preprocessor accepts only speaker 0.
export const DRAMA3_SPEAKER_COOKBOOK_COUNT = 16;
export const DRAMA3_SPEAKER_SERVER_COUNT = 1;
export const DRAMA3_SPEAKER_ACCEPTED_ID = 0;
export const DRAMA3_SPEAKER_REJECTED_ID = 1;
if (DRAMA3_SPEAKER_ACCEPTED_ID >= DRAMA3_SPEAKER_REJECTED_ID || DRAMA3_SPEAKER_SERVER_COUNT !== 1) {
  throw new Error('Drama 3 must contrast accepted speaker 0 with rejected speaker 1');
}

// Step 3: documented reference-rate and prompt limits, with a constructed two-second example.
export const DRAMA3_REFERENCE_SAMPLE_RATE = 44100;
export const DRAMA3_REFERENCE_SAMPLES_PER_FRAME = 2048;
export const DRAMA3_REFERENCE_ROWS_PER_SECOND = 21.5;
export const DRAMA3_REFERENCE_EXAMPLE_SECONDS = 2;
export const DRAMA3_REFERENCE_EXAMPLE_ROWS = Math.round(DRAMA3_REFERENCE_EXAMPLE_SECONDS * DRAMA3_REFERENCE_ROWS_PER_SECOND);
export const DRAMA3_REFERENCE_MAX_SECONDS = 60;
export const DRAMA3_REFERENCE_OVER_SECONDS = 61;
export const DRAMA3_MAX_PROMPT_ROWS = 8192;
export const DRAMA3_REMAINING_PROMPT_ROWS = DRAMA3_MAX_PROMPT_ROWS - DRAMA3_REFERENCE_EXAMPLE_ROWS;
if (DRAMA3_REFERENCE_EXAMPLE_ROWS !== 43 || DRAMA3_REMAINING_PROMPT_ROWS !== 8149 || DRAMA3_REFERENCE_OVER_SECONDS <= DRAMA3_REFERENCE_MAX_SECONDS) {
  throw new Error('Drama 3 must derive about 43 reference rows and reject 61 seconds');
}

// Step 4: a constructed two-codebook row layout, using the same transformation as the public prompt tests.
export const DRAMA3_TOY_CODEBOOK_COUNT = 2;
export const DRAMA3_TOY_ROW_WIDTH = DRAMA3_TOY_CODEBOOK_COUNT + 1;
export const DRAMA3_TOY_SEMANTIC_BEGIN = 100;
export const DRAMA3_TOY_TEXT_ROWS = [[7, 0, 0], [8, 0, 0]] as const;
export const DRAMA3_TOY_AUDIO_CODES = [[11, 12], [21, 22]] as const;
export const DRAMA3_TOY_AUDIO_ROWS = [0, 1].map((frame) => [
  DRAMA3_TOY_SEMANTIC_BEGIN + DRAMA3_TOY_AUDIO_CODES[0][frame],
  DRAMA3_TOY_AUDIO_CODES[0][frame],
  DRAMA3_TOY_AUDIO_CODES[1][frame],
] as const);
if (DRAMA3_TOY_ROW_WIDTH !== 3 || DRAMA3_TOY_AUDIO_ROWS.map((row) => row.join(',')).join('|') !== '111,11,21|112,12,22') {
  throw new Error('Drama 3 toy audio rows must be [111,11,21] and [112,12,22]');
}

// Step 5: public context and generation-cap rules, evaluated with constructed prompt and request sizes.
export const DRAMA3_CONTEXT_LENGTH = 16384;
export const DRAMA3_MAX_NEW_FRAMES = 2048;
export const DRAMA3_GENERATION_ROWS = [
  { id: 'A', prompt: 100, request: null },
  { id: 'B', prompt: 100, request: 50 },
  { id: 'C', prompt: 100, request: 3000 },
  { id: 'D', prompt: 16000, request: null },
].map((row) => {
  const remaining = DRAMA3_CONTEXT_LENGTH - row.prompt;
  const rejected = row.request !== null && (row.request > remaining || row.request > DRAMA3_MAX_NEW_FRAMES);
  const selected = row.request === null ? Math.min(DRAMA3_MAX_NEW_FRAMES, remaining) : row.request;
  return { ...row, remaining, rejected, selected };
});
if (DRAMA3_GENERATION_ROWS.map((row) => row.rejected ? 'HTTP 400' : String(row.selected)).join(',') !== '2048,50,HTTP 400,384') {
  throw new Error('Drama 3 generation rows must select 2048, 50, HTTP 400 and 384');
}

// Step 6: the streamer sends the first four frames separately, then waits for complete windows.
export const DRAMA3_STREAM_FIRST_STRIDE = 4;
export const DRAMA3_STREAM_FOLLOWUP_STRIDE = 64;
export const DRAMA3_STREAM_RAMP = [DRAMA3_STREAM_FIRST_STRIDE, 10, 12, 32] as const;
export const DRAMA3_STREAM_SCHEDULE = [...DRAMA3_STREAM_RAMP, DRAMA3_STREAM_FOLLOWUP_STRIDE] as const;
export const DRAMA3_STREAM_EVENT_COUNTS = [1, 2, 3, 4, 10, 14, 22, 26, 58, 122] as const;
const drama3CompleteWindowEnd = (frameCount: number) => {
  let windowEnd = 0;
  for (const stride of DRAMA3_STREAM_RAMP) {
    if (windowEnd + stride > frameCount) return windowEnd;
    windowEnd += stride;
  }
  return windowEnd + Math.floor((frameCount - windowEnd) / DRAMA3_STREAM_FOLLOWUP_STRIDE) * DRAMA3_STREAM_FOLLOWUP_STRIDE;
};
const drama3StreamedEnd = (frameCount: number) => frameCount <= DRAMA3_STREAM_FIRST_STRIDE
  ? frameCount
  : drama3CompleteWindowEnd(frameCount);
export const DRAMA3_STREAM_EVENTS = DRAMA3_STREAM_EVENT_COUNTS.map((generated, index) => {
  const streamed = drama3StreamedEnd(generated);
  const previousStreamed = index === 0 ? 0 : drama3StreamedEnd(DRAMA3_STREAM_EVENT_COUNTS[index - 1]);
  return {
    generated,
    streamed,
    waiting: generated - streamed,
    delivered: streamed - previousStreamed,
    firstDelivered: previousStreamed + 1,
  };
});
const drama3StreamSignature = DRAMA3_STREAM_EVENTS.map((event) => [
  event.generated, event.delivered, event.streamed, event.waiting,
].join(':')).join('|');
if (drama3StreamSignature !== '1:1:1:0|2:1:2:0|3:1:3:0|4:1:4:0|10:0:4:6|14:10:14:0|22:0:14:8|26:12:26:0|58:32:58:0|122:64:122:0'
  || drama3CompleteWindowEnd(185) !== 122
  || drama3CompleteWindowEnd(186) !== 186) {
  throw new Error('Drama 3 must stream frames 1–4 separately, wait for partial later windows, and repeat 64-frame windows');
}

// LLaDA2.0-Uni normal text-to-image, pinned to sglang-omni@20474df472baf517a77ded5119b028265617a262.
export const LLADA_SOURCE_SHA = '20474df472baf517a77ded5119b028265617a262';
export const LLADA_DEFAULT_IMAGE_WIDTH = 1024;
export const LLADA_DEFAULT_IMAGE_HEIGHT = 1024;
export const LLADA_PIXELS_PER_GRID_CELL = 32;
export const LLADA_GRID_WIDTH = LLADA_DEFAULT_IMAGE_WIDTH / LLADA_PIXELS_PER_GRID_CELL;
export const LLADA_GRID_HEIGHT = LLADA_DEFAULT_IMAGE_HEIGHT / LLADA_PIXELS_PER_GRID_CELL;
export const LLADA_IMAGE_TOKEN_COUNT = LLADA_GRID_WIDTH * LLADA_GRID_HEIGHT;
if (LLADA_GRID_WIDTH !== 32 || LLADA_GRID_HEIGHT !== 32 || LLADA_IMAGE_TOKEN_COUNT !== 1024) {
  throw new Error('LLaDA default 1024×1024 output must need a 32×32 grid and 1,024 image tokens');
}

// Step 2 uses six constructed code labels; Step 5 will explain their output-ID offset.
export const LLADA_IMAGE_TOKEN_OFFSET = 157184;
export const LLADA_TOY_GRID_WIDTH = 3;
export const LLADA_TOY_GRID_HEIGHT = 2;
export const LLADA_TOY_CELL_COUNT = LLADA_TOY_GRID_WIDTH * LLADA_TOY_GRID_HEIGHT;
export const LLADA_TOY_CODES = Array.from({ length: LLADA_TOY_CELL_COUNT }, (_, code) => code);
export const LLADA_TOY_OUTPUT_IDS = LLADA_TOY_CODES.map((code) => LLADA_IMAGE_TOKEN_OFFSET + code);
if (LLADA_TOY_CELL_COUNT !== 6 || LLADA_TOY_CODES.join(',') !== '0,1,2,3,4,5'
  || LLADA_TOY_OUTPUT_IDS[0] !== 157184 || LLADA_TOY_OUTPUT_IDS[5] !== 157189) {
  throw new Error('LLaDA must keep six constructed codes aligned with their output IDs');
}

// Step 3 constructs six confidence values to show the union of a top-q quota and a strict threshold.
export const LLADA_CONFIDENCE_THRESHOLD = 0.95;
export const LLADA_DLLM_STEPS = 4;
export const LLADA_CONFIDENCES = [0.99, 0.97, 0.96, 0.40, 0.30, 0.20] as const;
const lladaQuotaBase = Math.floor(LLADA_TOY_CELL_COUNT / LLADA_DLLM_STEPS);
const lladaQuotaRemainder = LLADA_TOY_CELL_COUNT % LLADA_DLLM_STEPS;
export const LLADA_UNMASK_QUOTAS = Array.from({ length: LLADA_DLLM_STEPS }, (_, round) =>
  lladaQuotaBase + (round < lladaQuotaRemainder ? 1 : 0));
const lladaRemaining = new Set(LLADA_TOY_CODES);
export const LLADA_SELECTION_ROUNDS: number[][] = [];
for (const quota of LLADA_UNMASK_QUOTAS) {
  if (!lladaRemaining.size) break;
  const ranked = [...lladaRemaining].sort((a, b) => LLADA_CONFIDENCES[b] - LLADA_CONFIDENCES[a]);
  const selected = [...new Set([
    ...ranked.slice(0, quota),
    ...ranked.filter((code) => LLADA_CONFIDENCES[code] > LLADA_CONFIDENCE_THRESHOLD),
  ])];
  selected.forEach((code) => lladaRemaining.delete(code));
  LLADA_SELECTION_ROUNDS.push(selected);
}
if (LLADA_UNMASK_QUOTAS.join(',') !== '2,2,1,1' || LLADA_UNMASK_QUOTAS.reduce((a, b) => a + b, 0) !== LLADA_TOY_CELL_COUNT
  || LLADA_SELECTION_ROUNDS.map((round) => round.join(',')).join('|') !== '0,1,2|3,4|5'
  || lladaRemaining.size !== 0 || LLADA_SELECTION_ROUNDS.length >= LLADA_DLLM_STEPS
  || LLADA_CONFIDENCES.filter((confidence) => confidence > LLADA_CONFIDENCE_THRESHOLD).length !== 3) {
  throw new Error('LLaDA Step 3 must commit 3, 2, then 1 cell and stop before the fourth round');
}

// Step 4 constructs one CFG logit and reuses Step 3's first keep set on both branches.
export const LLADA_CFG_CONDITIONAL_LOGIT = 3;
export const LLADA_CFG_NO_TEXT_LOGIT = 1;
export const LLADA_CFG_SCALE = 4;
export const LLADA_CFG_RESCALE = 0;
export const LLADA_CFG_GUIDED_LOGIT = LLADA_CFG_NO_TEXT_LOGIT + LLADA_CFG_SCALE * (LLADA_CFG_CONDITIONAL_LOGIT - LLADA_CFG_NO_TEXT_LOGIT);
export const LLADA_CFG_KEEP = LLADA_SELECTION_ROUNDS[0];
if (LLADA_CFG_GUIDED_LOGIT !== 9 || LLADA_CFG_RESCALE !== 0 || LLADA_CFG_KEEP.join(',') !== '0,1,2') {
  throw new Error('LLaDA Step 4 must derive guided logit 9 and share the same three-cell keep set');
}

// Step 5 uses the public stub decoder's codes [1,2] and constructs their output IDs.
export const LLADA_PUBLIC_TOY_CODES = [1, 2] as const;
export const LLADA_PUBLIC_OUTPUT_IDS = LLADA_PUBLIC_TOY_CODES.map((code) => LLADA_IMAGE_TOKEN_OFFSET + code);
export const LLADA_UPSAMPLE_FACTOR = 2;
export const LLADA_UPSAMPLED_ROWS = Array.from({ length: LLADA_UPSAMPLE_FACTOR }, () =>
  LLADA_PUBLIC_TOY_CODES.flatMap((code) => Array.from({ length: LLADA_UPSAMPLE_FACTOR }, () => code)));
export const LLADA_UPSAMPLED_FLAT = LLADA_UPSAMPLED_ROWS.flat();
export const LLADA_VQ_VOCAB_SIZE = 16384;
export const LLADA_SIGVQ_GRID_WIDTH = LLADA_GRID_WIDTH * LLADA_UPSAMPLE_FACTOR;
export const LLADA_SIGVQ_GRID_HEIGHT = LLADA_GRID_HEIGHT * LLADA_UPSAMPLE_FACTOR;
export const LLADA_UPSAMPLED_ID_COUNT = LLADA_SIGVQ_GRID_WIDTH * LLADA_SIGVQ_GRID_HEIGHT;
if (LLADA_PUBLIC_OUTPUT_IDS.join(',') !== '157185,157186'
  || LLADA_UPSAMPLED_FLAT.join(',') !== '1,1,2,2,1,1,2,2'
  || LLADA_SIGVQ_GRID_WIDTH !== 64 || LLADA_SIGVQ_GRID_HEIGHT !== 64 || LLADA_UPSAMPLED_ID_COUNT !== 4096) {
  throw new Error('LLaDA Step 5 must restore codes [1,2], upsample to eight values and derive 4,096 default ID positions');
}

// Step 6 contrasts the public stub's repeated values with SigVQ's real feature mapping.
export const LLADA_SIGVQ_INNER_DIM = 4096;
export const LLADA_PUBLIC_STUB_FEATURE_DIM = 16;
export const LLADA_STUB_FEATURE_ROWS = LLADA_UPSAMPLED_FLAT.map((id) => ({
  id,
  values: Array.from({ length: LLADA_PUBLIC_STUB_FEATURE_DIM }, () => id),
}));
if (LLADA_STUB_FEATURE_ROWS.length !== LLADA_UPSAMPLED_FLAT.length
  || LLADA_STUB_FEATURE_ROWS.some((row) => row.values.length !== LLADA_PUBLIC_STUB_FEATURE_DIM || row.values.some((value) => value !== row.id))) {
  throw new Error('LLaDA Step 6 must preserve all eight IDs and derive only the stub feature rows');
}

// Step 7 uses a scalar Euler example on the normal sampler's warped three-point time grid.
export const LLADA_DECODER_DEFAULT_TIME_POINTS = 50;
export const LLADA_DECODER_DEFAULT_UPDATES = LLADA_DECODER_DEFAULT_TIME_POINTS - 1;
export const LLADA_SAMPLER_TOY_VELOCITY = 7;
const lladaSamplerRawTimes = [0, 1 / 2, 1] as const;
const lladaSamplerTimes = lladaSamplerRawTimes.map((time) => time / (time + 6 - 6 * time));
const lladaSamplerTimeLabels = ['0', '1/7', '1'] as const;
const lladaSamplerDeltaLabels = ['1/7', '6/7'] as const;
const lladaSamplerWorkingValues = [0];
for (let index = 0; index < lladaSamplerTimes.length - 1; index++) {
  lladaSamplerWorkingValues.push(
    lladaSamplerWorkingValues[index]
      + (lladaSamplerTimes[index + 1] - lladaSamplerTimes[index]) * LLADA_SAMPLER_TOY_VELOCITY,
  );
}
export const LLADA_SAMPLER_TOY_POINTS = lladaSamplerTimes.map((time, index) => ({
  raw: lladaSamplerRawTimes[index],
  rawLabel: index === 1 ? '1/2' : String(lladaSamplerRawTimes[index]),
  time,
  timeLabel: lladaSamplerTimeLabels[index],
  z: lladaSamplerWorkingValues[index],
}));
export const LLADA_SAMPLER_TOY_UPDATES = lladaSamplerDeltaLabels.map((deltaLabel, index) => ({
  index,
  from: LLADA_SAMPLER_TOY_POINTS[index],
  to: LLADA_SAMPLER_TOY_POINTS[index + 1],
  delta: lladaSamplerTimes[index + 1] - lladaSamplerTimes[index],
  deltaLabel,
  velocity: LLADA_SAMPLER_TOY_VELOCITY,
  next: lladaSamplerWorkingValues[index + 1],
}));
if (LLADA_DECODER_DEFAULT_UPDATES !== 49
  || Math.abs(lladaSamplerTimes[1] - 1 / 7) > 1e-12
  || Math.abs(lladaSamplerWorkingValues[1] - 1) > 1e-12
  || Math.abs(lladaSamplerWorkingValues[2] - 7) > 1e-12) {
  throw new Error('LLaDA Step 7 must derive two Euler updates, z=0→1→7, and 49 default updates');
}

// Step 8 carries Step 7's constructed sample through the public stub VAE's arithmetic.
export const LLADA_VAE_CONSTRUCTED_SAMPLE = LLADA_SAMPLER_TOY_POINTS[2].z;
export const LLADA_VAE_STUB_SCALING_FACTOR = 2;
export const LLADA_VAE_STUB_SHIFT_FACTOR = 3;
export const LLADA_VAE_CONSTRUCTED_INPUT = LLADA_VAE_CONSTRUCTED_SAMPLE / LLADA_VAE_STUB_SCALING_FACTOR
  + LLADA_VAE_STUB_SHIFT_FACTOR;
export const LLADA_VAE_STUB_SECOND_INPUT = 99;
export const LLADA_VAE_STUB_RAW_CHANNELS = [-2, 0, 2] as const;
export const LLADA_VAE_NORMALIZED_CHANNELS = LLADA_VAE_STUB_RAW_CHANNELS.map((value) =>
  Math.min(1, Math.max(0, (value + 1) / 2)));
export const LLADA_VAE_PIXEL_BYTES = LLADA_VAE_NORMALIZED_CHANNELS.map((value) => Math.trunc(value * 255));
export const LLADA_VAE_GRID_TO_PIXELS = 16;
export const LLADA_VAE_TOY_RESOLUTION_MULTIPLIER = 1;
export const LLADA_VAE_DEFAULT_RESOLUTION_MULTIPLIER = 2;
export const LLADA_VAE_TOY_GRID_HEIGHT = 1;
export const LLADA_VAE_TOY_GRID_WIDTH = LLADA_PUBLIC_TOY_CODES.length;
export const LLADA_VAE_TOY_IMAGE_HEIGHT = LLADA_VAE_TOY_GRID_HEIGHT * LLADA_VAE_GRID_TO_PIXELS
  * LLADA_VAE_TOY_RESOLUTION_MULTIPLIER;
export const LLADA_VAE_TOY_IMAGE_WIDTH = LLADA_VAE_TOY_GRID_WIDTH * LLADA_VAE_GRID_TO_PIXELS
  * LLADA_VAE_TOY_RESOLUTION_MULTIPLIER;
export const LLADA_VAE_DEFAULT_IMAGE_HEIGHT = LLADA_GRID_HEIGHT * LLADA_VAE_GRID_TO_PIXELS
  * LLADA_VAE_DEFAULT_RESOLUTION_MULTIPLIER;
export const LLADA_VAE_DEFAULT_IMAGE_WIDTH = LLADA_GRID_WIDTH * LLADA_VAE_GRID_TO_PIXELS
  * LLADA_VAE_DEFAULT_RESOLUTION_MULTIPLIER;
if (LLADA_VAE_CONSTRUCTED_SAMPLE !== 7 || LLADA_VAE_CONSTRUCTED_INPUT !== 6.5
  || LLADA_VAE_STUB_SECOND_INPUT === LLADA_VAE_CONSTRUCTED_INPUT
  || LLADA_VAE_NORMALIZED_CHANNELS.join(',') !== '0,0.5,1'
  || LLADA_VAE_PIXEL_BYTES.join(',') !== '0,127,255'
  || LLADA_VAE_TOY_IMAGE_WIDTH !== 32 || LLADA_VAE_TOY_IMAGE_HEIGHT !== 16
  || LLADA_VAE_DEFAULT_IMAGE_WIDTH !== LLADA_DEFAULT_IMAGE_WIDTH
  || LLADA_VAE_DEFAULT_IMAGE_HEIGHT !== LLADA_DEFAULT_IMAGE_HEIGHT) {
  throw new Error('LLaDA Step 8 must derive the stub VAE input, pixel bytes and both image sizes');
}

// LLaDA2.0-Uni interleaved public fixture, pinned to sglang-omni@a91bcac9d550c41491746de7773efa9432ee2c00.
export const LLADA_INTERLEAVED_SOURCE_SHA = 'a91bcac9d550c41491746de7773efa9432ee2c00';
export const LLADA_INTERLEAVED_DEFAULT_MAX_FRAMES = 10;
export const LLADA_INTERLEAVED_REJECT_MAX_FRAMES = 11;
export const LLADA_INTERLEAVED_FIXTURE_MAX_FRAMES = 3;
export const LLADA_INTERLEAVED_DISPATCH_CAP = 32;
export const lladaInterleavedPhasesNeeded = (frames: number) => 3 * frames + 2;
export const LLADA_INTERLEAVED_FIXTURE_ESTIMATE = lladaInterleavedPhasesNeeded(LLADA_INTERLEAVED_FIXTURE_MAX_FRAMES);
export const LLADA_INTERLEAVED_DEFAULT_ESTIMATE = lladaInterleavedPhasesNeeded(LLADA_INTERLEAVED_DEFAULT_MAX_FRAMES);
export const LLADA_INTERLEAVED_REJECT_ESTIMATE = lladaInterleavedPhasesNeeded(LLADA_INTERLEAVED_REJECT_MAX_FRAMES);
export const LLADA_INTERLEAVED_GRID_H = 2;
export const LLADA_INTERLEAVED_GRID_W = 3;
export const LLADA_INTERLEAVED_GRID_TOKENS = LLADA_INTERLEAVED_GRID_H * LLADA_INTERLEAVED_GRID_W;
export const LLADA_INTERLEAVED_MAX_IMAGE_TOKENS = 4096;
export const LLADA_INTERLEAVED_IMAGE_MAX_NEW_TOKENS = 1500;
export const LLADA_INTERLEAVED_SOI_ID = 10;
export const LLADA_INTERLEAVED_EOI_ID = 11;
export const LLADA_INTERLEAVED_BOI_ID = 12;
export const LLADA_INTERLEAVED_H_ID = 22;
export const LLADA_INTERLEAVED_W_ID = 23;
export const LLADA_INTERLEAVED_EOS_ID = 2;
export const LLADA_INTERLEAVED_HEADER = [
  LLADA_INTERLEAVED_SOI_ID,
  LLADA_INTERLEAVED_H_ID,
  LLADA_INTERLEAVED_W_ID,
  LLADA_INTERLEAVED_BOI_ID,
] as const;
export const LLADA_INTERLEAVED_TEXT_IDS = [71, 72, 75] as const;
export const LLADA_INTERLEAVED_FIRST_THINK = [LLADA_INTERLEAVED_TEXT_IDS[0], ...LLADA_INTERLEAVED_HEADER] as const;
export const LLADA_INTERLEAVED_SECOND_THINK = [LLADA_INTERLEAVED_TEXT_IDS[1], ...LLADA_INTERLEAVED_HEADER] as const;
export const LLADA_INTERLEAVED_CLOSING_THINK = [LLADA_INTERLEAVED_TEXT_IDS[2], LLADA_INTERLEAVED_EOS_ID] as const;
export const LLADA_INTERLEAVED_IMAGE_TOKEN_OFFSET = 157184;
export const LLADA_INTERLEAVED_FRAME_IDS = Array.from(
  { length: LLADA_INTERLEAVED_GRID_TOKENS },
  (_, code) => LLADA_INTERLEAVED_IMAGE_TOKEN_OFFSET + code,
);
export const LLADA_INTERLEAVED_COMPLETED_FRAMES = 2;
export const LLADA_INTERLEAVED_FINAL_SEGMENTS = [
  { kind: 'text', label: '71' },
  { kind: 'image', label: 'image 1', payload: 'first' },
  { kind: 'text', label: '72' },
  { kind: 'image', label: 'image 2', payload: 'second' },
  { kind: 'text', label: '75' },
] as const;
export const LLADA_INTERLEAVED_MESSAGE_CONTENT = LLADA_INTERLEAVED_FINAL_SEGMENTS
  .filter((segment) => segment.kind === 'text')
  .map((segment) => segment.label)
  .join('');
export const LLADA_INTERLEAVED_EMISSION_BATCHES = [
  [LLADA_INTERLEAVED_FINAL_SEGMENTS[0]],
  [LLADA_INTERLEAVED_FINAL_SEGMENTS[1], LLADA_INTERLEAVED_FINAL_SEGMENTS[2]],
  [LLADA_INTERLEAVED_FINAL_SEGMENTS[3], LLADA_INTERLEAVED_FINAL_SEGMENTS[4]],
] as const;
if (LLADA_INTERLEAVED_FIXTURE_ESTIMATE !== 11
  || LLADA_INTERLEAVED_DEFAULT_ESTIMATE !== LLADA_INTERLEAVED_DISPATCH_CAP
  || LLADA_INTERLEAVED_REJECT_ESTIMATE !== 35
  || LLADA_INTERLEAVED_GRID_TOKENS !== 6
  || LLADA_INTERLEAVED_GRID_TOKENS > LLADA_INTERLEAVED_MAX_IMAGE_TOKENS
  || LLADA_INTERLEAVED_GRID_TOKENS + 1 > LLADA_INTERLEAVED_IMAGE_MAX_NEW_TOKENS
  || LLADA_INTERLEAVED_FIRST_THINK.join(',') !== '71,10,22,23,12'
  || LLADA_INTERLEAVED_SECOND_THINK.join(',') !== '72,10,22,23,12'
  || LLADA_INTERLEAVED_CLOSING_THINK.join(',') !== '75,2'
  || LLADA_INTERLEAVED_FRAME_IDS.join(',') !== '157184,157185,157186,157187,157188,157189'
  || LLADA_INTERLEAVED_COMPLETED_FRAMES >= LLADA_INTERLEAVED_FIXTURE_MAX_FRAMES
  || LLADA_INTERLEAVED_FINAL_SEGMENTS.length !== 5
  || LLADA_INTERLEAVED_MESSAGE_CONTENT !== '717275'
  || LLADA_INTERLEAVED_EMISSION_BATCHES.map((batch) => batch.map((segment) => segment.label).join('+')).join('|') !== '71|image 1+72|image 2+75') {
  throw new Error('LLaDA interleaved fixture must preserve admission, headers, frames, emission order and text-only content');
}

// LLaDA2.0-Uni image-editing public fixture, pinned to sglang-omni@57ee4bc02f7374133b087ce653362c378c68421e.
export const LLADA_EDIT_SOURCE_SHA = '57ee4bc02f7374133b087ce653362c378c68421e';
export const LLADA_EDIT_SOURCE_WIDTH = 1600;
export const LLADA_EDIT_SOURCE_HEIGHT = 200;
export const LLADA_EDIT_PROMPT = 'make it green';
export const LLADA_EDIT_SOURCE_ASPECT = LLADA_EDIT_SOURCE_WIDTH / LLADA_EDIT_SOURCE_HEIGHT;
export const LLADA_EDIT_CANDIDATE_ASPECT_LIMIT = 4;
export const LLADA_EDIT_RESPONSE_IMAGE_COUNT = 1;
if (LLADA_EDIT_SOURCE_ASPECT !== 8
  || LLADA_EDIT_SOURCE_ASPECT <= LLADA_EDIT_CANDIDATE_ASPECT_LIMIT
  || LLADA_EDIT_RESPONSE_IMAGE_COUNT !== 1) {
  throw new Error('LLaDA edit must keep the 8:1 source beyond the 4:1 candidate limit and return one image');
}
