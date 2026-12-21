<script lang="ts">
  import { untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    COLOCATED_STAGE_SHARES,
    COLOCATED_USED_PERCENT,
    COLOCATED_FREE_PERCENT,
    COLOCATED_PROCESS_GROUPS,
    COLOCATED_STAGE_COUNT,
    COLOCATED_PROCESS_COUNT,
    COLOCATED_GPU_PROCESS_GROUPS,
    COLOCATED_CPU_PROCESS_GROUPS,
    COLOCATED_GPU_PROCESS_COUNT,
    COLOCATED_CPU_PROCESS_COUNT,
    COLOCATED_MAIN_REQUEST_EDGES,
    COLOCATED_REQUEST_EDGE_COUNT,
    COLOCATED_MAIN_REQUEST_EDGE_COUNT,
    COLOCATED_OMITTED_REQUEST_EDGE_COUNT,
    COLOCATED_CROSS_PROCESS_EDGE_COUNT,
    COLOCATED_INTERNAL_EDGE_COUNT,
    COLOCATED_PRUNED_IMAGE_EDGE_COUNT,
    COLOCATED_PRUNED_AUDIO_EDGE_COUNT,
    COLOCATED_PRUNED_REQUEST_EDGE_COUNT,
    COLOCATED_PRUNED_REQUEST_EDGE_COUNTS,
    QWEN_CONFIG_CLASS_NAME,
    QWEN_CONFIG_THINKER_PATCH,
    QWEN_CONFIG_DEFAULT_PRESERVED,
    QWEN_CLASS_STAGE_NAMES,
    QWEN_UNKNOWN_STAGE_NAME,
    QWEN_UNKNOWN_STAGE_MODEL_PATH,
    QWEN_UNKNOWN_STAGE_FRACTION,
    QWEN_UNKNOWN_STAGE_MATCH_COUNT,
    QWEN_UNKNOWN_STAGE_PATCH_COUNT,
    QWEN_UNKNOWN_STAGE_ERROR,
    MODEL_PATH_PUBLIC_CONFIG_CLASS,
    MODEL_PATH_PUBLIC_FILE_VALUE,
    MODEL_PATH_PUBLIC_FLAG_VALUE,
    MODEL_PATH_RESOLVED_NAME,
    MODEL_PATH_YAML_LAYER,
    MODEL_PATH_CLI_LAYER,
    MODEL_PATH_RESOLVER_YAML_PATCH,
    MODEL_PATH_RESOLVER_CLI_PATCH,
    MODEL_PATH_RESOLVER_FILE_FIRST,
    MODEL_PATH_RESOLVER_FLAG_FIRST,
    MODEL_PATH_RESOLVER_FILE_FIRST_APPLICATION,
    MODEL_PATH_RESOLVER_FLAG_FIRST_APPLICATION,
    MODEL_PATH_RESOLVER_FILE_FIRST_WINNER,
    MODEL_PATH_RESOLVER_FLAG_FIRST_WINNER,
    RESOLVER_BROADCAST_PATCH,
    RESOLVER_DOTTED_PATCH,
    RESOLVER_DOTTED_APPLICATION,
    RESOLVER_DOTTED_WINNER,
    RESOLVER_CONFLICT_DOTTED_PATCH,
    RESOLVER_CONFLICT_FLAG_PATCH,
    RESOLVER_NESTED_ENV_PATCH,
    RESOLVER_CONTAINER_ENV_PATCH,
    RESOLVER_PATH_DEPTH_APPLICATION,
    QWEN_THINKER_WAIT_SOURCE_CASES,
    QWEN_THINKER_WAIT_SOURCE_CASE_COUNT,
    QWEN_THINKER_WAIT_SOURCE_COUNTS,
    QWEN_SKIP_RESULT_STAGE,
    QWEN_SKIP_RESULT_EMPTY_DICT,
    QWEN_SKIP_RESULT_OUTPUT_STORES,
    QWEN_SKIP_RESULT_OUTPUT_STORE_COUNT,
    QWEN_SKIP_RESULT_MODEL_CALL_COUNT,
    UNKNOWN_FACTORY_KEY,
    UNKNOWN_FACTORY_VALUE,
    TP_SIZE_FLOAT_TEXT,
    TP_SIZE_INT_TEXT,
    TP_SIZE_FLOAT_ERROR,
    INTERNAL_NEXT_PATH,
    INTERNAL_NEXT_VALUE,
    INTERNAL_NEXT_ERROR,
    INTERNAL_NEXT_PATCH_COUNT,
    UNKNOWN_NEXT_FIELD,
    UNKNOWN_NEXT_ERROR,
    WRITABLE_CONTROL_PATCH_COUNT,
    PLACEMENT_GPU_ID,
    FACTORY_GPU_ID,
    PLACEMENT_CONFLICT_NAMES,
    PLACEMENT_CONFLICT_COUNT,
    MISSING_GPU_ID_TEST_GPU_ID,
    MISSING_GPU_ID_MODEL_PATH,
    ENGINE_AUTHOR_SERVER_ARGS,
    ENGINE_FILE_SERVER_ARGS,
    ENGINE_AUTHOR_SERVER_ARG_COUNT,
    ENGINE_FILE_SERVER_ARG_COUNT,
    ENGINE_MERGED_SERVER_ARG_COUNT,
    WEIGHT_SHARE_STARTUP_WAVES,
    WEIGHT_SHARE_STARTUP_WAVE_COUNT,
    WEIGHT_SHARE_STARTUP_PROCESS_COUNT,
    WEIGHT_SHARE_STARTUP_TIMEOUT_S,
    MPS_VERIFY_EXPECTED_PROCESSES,
    MPS_VERIFY_SNAPSHOTS,
    MPS_VERIFY_TEST_TIMEOUT_S,
    MPS_VERIFY_MISSING_PROCESS,
    MPS_CLEANUP_PROCESS_NAME,
    MPS_CLEANUP_PROCESS_START_ATTEMPTS,
    MPS_CLEANUP_PROCESS_COUNT,
    MPS_CLEANUP_ORIGINAL_ERROR,
    MPS_CLEANUP_CLOSE_ERROR,
    MPS_CLEANUP_FINAL_LEASE_COUNT,
    MPS_CLEANUP_EVENT_KEYS,
    MPS_CLEANUP_EVENT_COUNT,
    MPS_NORMAL_STOP_INITIAL_LEASE_COUNT,
    MPS_NORMAL_STOP_FINAL_LEASE_COUNT,
    MPS_NORMAL_STOP_CANCEL_ERROR,
    MPS_NORMAL_STOP_EVENT_KEYS,
    MPS_NORMAL_STOP_EVENT_COUNT,
    MPS_REPEAT_STOP_TEARDOWN_CALL_COUNT,
    MPS_REPEAT_STOP_RESOURCE_CLOSE_COUNT,
    WEIGHT_SHARE_SHUTDOWN_WAVES,
    WEIGHT_SHARE_SHUTDOWN_WAVE_COUNT,
    READY_GROUP_STARTUP_GROUPS,
    READY_GROUP_STARTUP_GROUP_COUNT,
    READY_GROUP_STARTUP_READY_COUNT,
    READY_GROUP_STARTUP_REPORTED_FAILURE_MESSAGE,
    FAILED_START_CLEANUP_GROUPS,
    FAILED_START_CLEANUP_GROUP_COUNT,
    FAILED_START_CLEANUP_CHILD_COUNT,
    FAILED_START_STUBBORN_CHILD_COUNT,
    FAILED_START_FIRST_JOIN_TIMEOUT_S,
    FAILED_START_SECOND_JOIN_TIMEOUT_S,
    FAILED_START_ORIGINAL_ERROR,
    FAILED_START_CLEANUP_ERROR,
    FAILED_START_ERROR_COUNT,
    FAILED_START_DELIVERED_ERROR_COUNT,
    FAILED_START_SUPPRESSED_ERROR_COUNT,
  } from '../../omni/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const startupTimeoutText = WEIGHT_SHARE_STARTUP_TIMEOUT_S.toFixed(1);
  const steps = [{
    caption: `Five GPU stages put their memory budgets on one card. The budgets total ${COLOCATED_USED_PERCENT}%; ${COLOCATED_FREE_PERCENT}% is unassigned.`,
    captionZh: `五个 GPU stage 的显存预算放在同一张卡上。合计 ${COLOCATED_USED_PERCENT}%，还有 ${COLOCATED_FREE_PERCENT}% 未分配。`,
  }, {
    caption: `The model class supplies ${COLOCATED_STAGE_COUNT} stages; one file change sets thinker's budget to ${QWEN_CONFIG_THINKER_PATCH.after}. Can the file add a stage?`,
    captionZh: `模型类给 ${COLOCATED_STAGE_COUNT} 个 stage，文件改 thinker 预算。文件能新增 stage 吗？`,
  }, {
    caption: `The program rejects the file's ${QWEN_UNKNOWN_STAGE_NAME} before making a patch. What if the command supplies a model path?`,
    captionZh: `文件新增 ${QWEN_UNKNOWN_STAGE_NAME}，程序拒绝，不生成补丁。命令行再给模型路径会怎样？`,
  }, {
    caption: `--model-path ${MODEL_PATH_PUBLIC_FLAG_VALUE} beats the file's ${MODEL_PATH_PUBLIC_FILE_VALUE}; rebuilding updates name too. Does swapping input order change the winner?`,
    captionZh: `命令行覆盖文件的 ${MODEL_PATH_PUBLIC_FILE_VALUE}，name 也改成新路径。交换输入顺序会改变结果吗？`,
  }, {
    caption: `Input order does not change the layer winner: CLI applies after YAML. What if both patches share CLI?`,
    captionZh: `输入顺序不改结果：CLI 后于 YAML 应用。两个补丁同在 CLI 层呢？`,
  }, {
    caption: `A broadcast flag and a dotted path become patches at CLI layer 20. 0.6 replaces 0.3 without conflict; what if ranks tie but values differ?`,
    captionZh: `广播参数和点式路径都成为 CLI 第 20 层补丁。rank 不同，0.6 覆盖 0.3 且不冲突；rank 相同但值不同呢？`,
  }, {
    caption: `Equal ranks with different values stop with DuplicatePatchError. How are container and nested patches ordered?`,
    captionZh: `同 rank 不同值报 DuplicatePatchError。容器和嵌套补丁谁先应用？`,
  }, {
    caption: `A container applies before its nested key. The resolved config can now start processes.`,
    captionZh: `容器先于嵌套键应用。解析后的配置可以启动进程了。`,
  }, {
    caption: `The ${COLOCATED_STAGE_COUNT} stages run in ${COLOCATED_PROCESS_COUNT} processes. talker_ar and code2wav share one.`,
    captionZh: `${COLOCATED_STAGE_COUNT} 个 stage 跑在 ${COLOCATED_PROCESS_COUNT} 个进程里。talker_ar 和 code2wav 共用一个。`,
  }, {
    caption: `${COLOCATED_GPU_PROCESS_COUNT} processes use GPU 0; ${COLOCATED_CPU_PROCESS_COUNT} use only CPU. ${COLOCATED_GPU_PROCESS_COUNT} + ${COLOCATED_CPU_PROCESS_COUNT} = ${COLOCATED_PROCESS_COUNT} processes.`,
    captionZh: `${COLOCATED_GPU_PROCESS_COUNT} 个进程用 GPU 0，另外 ${COLOCATED_CPU_PROCESS_COUNT} 个只用 CPU。${COLOCATED_GPU_PROCESS_COUNT} + ${COLOCATED_CPU_PROCESS_COUNT} = ${COLOCATED_PROCESS_COUNT} 个进程。`,
  }, {
    caption: `The runner spawns processes, waits for readiness, registers stages, then sets started = true. If thinker dies first, no request route opens.`,
    captionZh: `runner 启动进程，等待就绪，注册 stage，再设 started = true。thinker 若先退出，请求路线不会开放。`,
  }, {
    caption: `One process becomes ready, then dies while the other is still starting. The check reports an error, stops the other wait, and skips registration.`,
    captionZh: `一个进程就绪后又退出，另一个还在启动。检查发现第一个已退出并报错，停止等待第二个，不执行注册。`,
  }, {
    caption: `A ready process reports failure; its exit check stays false. The check raises, cancels the other wait, and skips registration.`,
    captionZh: `一个进程就绪后报告失败，退出检查仍是 false。检查报错，停止另一个等待，不执行注册。`,
  }, {
    caption: `In this example, the failed runner stops five live children and closes its resources. The code that called start() then receives the original error.`,
    captionZh: `本例中，runner 清理五个存活的子进程和自己的资源。调用 start() 的程序随后收到原报错。`,
  }, {
    caption: `Group 0 stops two children and closes its channels before group 1 starts. Parent resources wait for all five children; what if one stays alive?`,
    captionZh: `第 0 组先清理 2 个子进程和通道，第 1 组再开始。两组结束后才清理父资源；有一个不退出怎么办？`,
  }, {
    caption: `In a new failed start, one child is alive after join(timeout=${FAILED_START_FIRST_JOIN_TIMEOUT_S}). The runner kills it, waits again, then closes that group's channels.`,
    captionZh: `另一次失败启动中，一个子进程在 join(timeout=${FAILED_START_FIRST_JOIN_TIMEOUT_S}) 后仍存活。runner 调用 kill，再等一次，随后关闭这组控制通道。`,
  }, {
    caption: `coordinator.stop() fails during cleanup, but the runtime directory still closes. The caller receives the original startup error.`,
    captionZh: `coordinator.stop() 也报错，运行目录仍会关闭。调用 start() 的程序收到原启动报错。`,
  }, {
    caption: `Weight sharing starts the first process, then the second. Registration waits for both waves.`,
    captionZh: `共享权重时，第一个进程先启动，第二个后启动。注册要等两批都就绪。`,
  }, {
    caption: `The ready list follows the leader into wave 2. The leader dies there, cancelling the other wait and blocking registration.`,
    captionZh: `就绪名单跟着 leader 进入第 2 批。leader 此时退出，另一等待被取消，注册不会执行。`,
  }, {
    caption: `MPS starts before both waves, then checks the two processes. Registration waits for that check; what does the check compare?`,
    captionZh: `MPS 先于两批启动，再检查两个进程。注册要等这项检查；它到底比较什么？`,
  }, {
    caption: `One list has a, the next has b; the manager never combines them. Process a is missing at the deadline; how does MPS clean up?`,
    captionZh: `第 1 份有 a，第 2 份有 b，manager 不合并。到期缺 a，start() 报错；MPS 怎样清理？`,
  }, {
    caption: `MPS clears the child's GPU state before terminate and closes after other cleanup. The original error survives; what if clearing fails?`,
    captionZh: `MPS 先清理再 terminate，最后关闭。原报错保留；清理失败怎么办？`,
  }, {
    caption: `Retirement fails, so the runner logs the error and stops retiring. It still terminates the child; next, each wave's timeout.`,
    captionZh: `MPS 退役报错，runner 记录日志后返回。子进程仍会收到 terminate；下步看 timeout。`,
  }, {
    caption: `start(timeout=${startupTimeoutText}) reaches each wave unchanged. Both processes receive ${startupTimeoutText} seconds, with nothing subtracted; how do those waves shut down?`,
    captionZh: `start(timeout=${startupTimeoutText}) 原样交给每一批。两个进程都收到 ${startupTimeoutText} 秒，谁也不扣减；这些批次怎样关闭？`,
  }, {
    caption: `The public test shuts down follower gen@r1 before leader gen@r0. Next: what if stop itself is cancelled?`,
    captionZh: `公开测试先关 follower，再关 leader。stop 自己被取消会怎样？`,
  }, {
    caption: `A second interrupt cancels stop(), but cleanup still closes MPS and releases its resources. What does another stop() do now?`,
    captionZh: `再次中断会取消 stop()，但清理仍关闭 MPS 并释放资源。现在再调用 stop() 会怎样？`,
  }, {
    caption: `Cleanup leaves started = false. A second stop() returns immediately, so no resource closes twice; next, the request route.`,
    captionZh: `清理后 started = false。再次 stop() 直接返回，不重复关闭资源；下步看请求路线。`,
  }, {
    caption: `After started = true, one file supplies ${COLOCATED_REQUEST_EDGE_COUNT} hand-offs. Does every request use them all?`,
    captionZh: `started = true 后，这 ${COLOCATED_REQUEST_EDGE_COUNT} 次交接来自同一份文件。每个请求都会全用吗？`,
  }, {
    caption: `R-A drops image input and keeps ${COLOCATED_REQUEST_EDGE_COUNT - COLOCATED_PRUNED_IMAGE_EDGE_COUNT} hand-offs; R-B drops both and keeps ${COLOCATED_PRUNED_REQUEST_EDGE_COUNT}. What if audio stays but its encoder is marked inactive?`,
    captionZh: `R-A 无图像剩 ${COLOCATED_REQUEST_EDGE_COUNT - COLOCATED_PRUNED_IMAGE_EDGE_COUNT} 次；R-B 无图像和音频剩 ${COLOCATED_PRUNED_REQUEST_EDGE_COUNT} 次。音频还在，encoder 却标成不用会怎样？`,
  }, {
    caption: `audio_encoder._active = false removes ${COLOCATED_PRUNED_AUDIO_EDGE_COUNT} hand-offs even with input_features present. ${COLOCATED_REQUEST_EDGE_COUNT - COLOCATED_PRUNED_AUDIO_EDGE_COUNT} remain; what if the branch is marked _skip?`,
    captionZh: `audio_encoder._active = false 时，即使 input_features 还在也会少 ${COLOCATED_PRUNED_AUDIO_EDGE_COUNT} 次交接。只剩 ${COLOCATED_REQUEST_EDGE_COUNT - COLOCATED_PRUNED_AUDIO_EDGE_COUNT} 次；这个分支标了 _skip 又会怎样？`,
  }, {
    caption: `audio_encoder._skip = true removes ${COLOCATED_PRUNED_AUDIO_EDGE_COUNT} hand-offs even with input_features present. ${COLOCATED_REQUEST_EDGE_COUNT - COLOCATED_PRUNED_AUDIO_EDGE_COUNT} remain; which results does thinker still need?`,
    captionZh: `audio_encoder._skip = true 时，即使 input_features 还在也会少 ${COLOCATED_PRUNED_AUDIO_EDGE_COUNT} 次交接。只剩 ${COLOCATED_REQUEST_EDGE_COUNT - COLOCATED_PRUNED_AUDIO_EDGE_COUNT} 次；thinker 还需要哪些结果？`,
  }, {
    caption: `With _active unset, missing input leaves preprocessing on thinker's wait list; both markers do too. What does a skipped encoder do with its stored _result?`,
    captionZh: `未设 _active 时，thinker 缺输入只等 preprocessing；两个标记也一样。跳过的 encoder 怎样使用保存的 _result？`,
  }, {
    caption: `A direct encoder call uses the saved _result without running the model. Two result lists receive ${QWEN_SKIP_RESULT_EMPTY_DICT}; what field belongs to the model?`,
    captionZh: `直接调用 encoder 时使用保存的 _result，不运行模型。两份结果名单都收到 ${QWEN_SKIP_RESULT_EMPTY_DICT}；哪个字段归模型管？`,
  }, {
    caption: `Gate 1 refuses model-owned next even when its value matches the route. No patch forms; what do gates 2 and 3 check?`,
    captionZh: `next 照抄现有路线也会被拒，因为它由模型持有。补丁不会生成；第二、三关检查什么？`,
  }, {
    caption: `A wrong-name example fails at gate 1; a separate valid example passes all three. What if factory writes placement-owned gpu_id?`,
    captionZh: `错名例停在第一关，另一个合法例通过三关。factory 写 placement 的 gpu_id 呢？`,
  }, {
    caption: `factory.gpu_id: 4 passes two file checks; validation refuses it because placement owns that name. Without that line, placement supplies gpu_id = 0; what if the factory does not declare gpu_id?`,
    captionZh: `factory.gpu_id: 4 过了两关，配置校验却拒绝它；placement 持有这个名字。删掉后，placement 注入 gpu_id = 0；工厂没有这个参数会怎样？`,
  }, {
    caption: `One factory accepts only model_path. GPU placement fails; CPU resolution omits gpu_id; how do engine settings join code?`,
    captionZh: `这个工厂只收 model_path。GPU placement 会失败，CPU 则不注入 gpu_id；engine 设置怎样并入程序？`,
  }, {
    caption: `Code and the file each add one row to the same engine-settings bag. What if a value has the wrong type?`,
    captionZh: `程序和文件各往同一包引擎设置里加一行。值类型写错会怎样？`,
  }, {
    caption: `tp_size: ${TP_SIZE_FLOAT_TEXT} names a real field, but gate 2 refuses its float type. No patch forms; what does gate 3 refuse before the factory runs?`,
    captionZh: `tp_size: ${TP_SIZE_FLOAT_TEXT} 字段存在，第二关却拒绝 float 类型。补丁不会生成；第三关会在工厂运行前拒绝什么？`,
  }, {
    caption: `factory.${UNKNOWN_FACTORY_KEY}: ${UNKNOWN_FACTORY_VALUE} passes two file checks; gate 3 rejects it before the factory runs. What if talker_ar and code2wav first run separately, then get copies?`,
    captionZh: `factory.${UNKNOWN_FACTORY_KEY}: ${UNKNOWN_FACTORY_VALUE} 过了前两关，第三关却在工厂运行前拒绝。先把 talker_ar 和 code2wav 拆开，再各复制一份，会怎样？`,
  }];
  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  const SCENE_ORDER = [0, 1, 30, 26, 34, 38, 39, 40, 2, 3, 4, 5, 6, 7, 29, 8, 9, 10, 35, 28, 31, 32, 36, 11, 12, 33, 37, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25];
  const scene = $derived(SCENE_ORDER[step]);
  const cur = $derived(steps[step]);
  const guideAreas = [
    { id: 'config', range: '1–8', name: 'CONFIG', nameZh: '配置', now: 'The model class and your file become one checked config. Side tests change one rule.', nowZh: '模型类和文件合成一份检查后的配置。旁例每次只改一条规则。' },
    { id: 'processes', range: '9–27', name: 'START', nameZh: '进程', now: 'That config starts processes; separate runs test readiness, failure and cleanup.', nowZh: '这份配置启动进程；不同运行分别测试就绪、失败和清理。' },
    { id: 'request', range: '28–33', name: 'ROUTE', nameZh: '请求', now: 'Request R uses the same deployment; its inputs choose which hand-offs remain.', nowZh: '请求 R 使用同一部署；输入决定保留哪些交接。' },
    { id: 'gates', range: '34–40', name: 'GATES', nameZh: '字段', now: 'Zoom back to the file: three checks decide whether a value reaches its factory.', nowZh: '回到文件：三关决定一个值能否交给工厂。' },
  ];
  const guideAreaIndex = $derived(step <= 7 ? 0 : step <= 26 ? 1 : step <= 32 ? 2 : 3);
  const guideArea = $derived(guideAreas[guideAreaIndex]);
  const guideNow = $derived.by(() => {
    if (guideAreaIndex !== 1) return t(guideArea.now, guideArea.nowZh);
    if (step <= 10) return t('FORM · config → process groups → started = true', 'FORM · 配置 → 进程组 → started = true');
    if (step <= 16) return t('FAIL · readiness error → cleanup → original error', 'FAIL · 就绪报错 → 清理 → 原报错');
    return t('SHARE + STOP · weight waves → MPS → cleanup', 'SHARE + STOP · 权重批次 → MPS → 清理');
  });
  const processGuideName = $derived(step <= 10 ? 'FORM' : step <= 16 ? 'FAIL' : 'SHARE');
  const PHASE_COUNTS = [7, 6, 4, 6, 5, 3, 3, 3, 8, 8, 7, 5, 5, 8, 9, 7, 6, 7, 6, 8, 7, MPS_CLEANUP_EVENT_COUNT + 3, 5, 5, 6, MPS_NORMAL_STOP_EVENT_COUNT + 3, 3, COLOCATED_MAIN_REQUEST_EDGE_COUNT + 2, 5, 4, 4, QWEN_THINKER_WAIT_SOURCE_CASE_COUNT, 4, 6, 5, 6, 6, 6, 5, 5];
  const NO_LOOP_BADGE_STEPS = new Set([6, 7, 8, 33]);
  const mergeOrderPanels = [
    { id: 'file-first', input: MODEL_PATH_RESOLVER_FILE_FIRST, application: MODEL_PATH_RESOLVER_FILE_FIRST_APPLICATION, winner: MODEL_PATH_RESOLVER_FILE_FIRST_WINNER, sortAt: 1, resultAt: 3 },
    { id: 'flag-first', input: MODEL_PATH_RESOLVER_FLAG_FIRST, application: MODEL_PATH_RESOLVER_FLAG_FIRST_APPLICATION, winner: MODEL_PATH_RESOLVER_FLAG_FIRST_WINNER, sortAt: 2, resultAt: 4 },
  ];
  const specificityCase = {
      id: 'specificity',
      title: 'SAME LAYER · DIFFERENT SPECIFICITY',
      titleZh: '同一层 · specificity 不同',
      inputs: [RESOLVER_BROADCAST_PATCH, RESOLVER_DOTTED_PATCH],
      comparison: `specificity ${RESOLVER_DOTTED_PATCH.specificityRank} > ${RESOLVER_BROADCAST_PATCH.specificityRank} → ${RESOLVER_BROADCAST_PATCH.value} first, ${RESOLVER_DOTTED_PATCH.value} last`,
      comparisonZh: `specificity ${RESOLVER_DOTTED_PATCH.specificityRank} > ${RESOLVER_BROADCAST_PATCH.specificityRank} → 先 ${RESOLVER_BROADCAST_PATCH.value}，后 ${RESOLVER_DOTTED_PATCH.value}`,
      result: `winner = ${RESOLVER_DOTTED_WINNER} · no conflict`,
      resultZh: `胜出 = ${RESOLVER_DOTTED_WINNER} · 无冲突`,
      application: RESOLVER_DOTTED_APPLICATION,
  };
  const conflictCase = {
    inputs: [RESOLVER_CONFLICT_DOTTED_PATCH, RESOLVER_CONFLICT_FLAG_PATCH],
    comparison: `same layer ${RESOLVER_CONFLICT_DOTTED_PATCH.layer} · specificity ${RESOLVER_CONFLICT_DOTTED_PATCH.specificityRank} · path`,
    comparisonZh: `同层 ${RESOLVER_CONFLICT_DOTTED_PATCH.layer} · 同 specificity ${RESOLVER_CONFLICT_DOTTED_PATCH.specificityRank} · 同路径`,
  };
  const resolverSlides = [
    {
      titleEn: 'TEST INPUT → PATCH FIELDS · CLI LAYER 20',
      titleZh: '测试输入 → 补丁字段 · CLI 第 20 层',
      inputs: specificityCase.inputs,
      comparison: specificityCase.comparison,
      comparisonZh: specificityCase.comparisonZh,
      checkLines: [
        { en: 'rank = (layer,specificity,depth)', zh: 'rank = (layer,specificity,depth)' },
        { en: 'depth = path segment count', zh: 'depth = 路径段数' },
        { en: '20 > 0 → conflicts() = 0', zh: '20 > 0 → conflicts() = 0' },
        { en: 'require_no_conflicts() passes', zh: 'require_no_conflicts() 通过' },
      ],
      outcome: specificityCase.result,
      outcomeZh: specificityCase.resultZh,
      outcomeLines: [
        { en: `ordered(): ${RESOLVER_BROADCAST_PATCH.value} → ${RESOLVER_DOTTED_PATCH.value}`, zh: `ordered()：${RESOLVER_BROADCAST_PATCH.value} → ${RESOLVER_DOTTED_PATCH.value}` },
        { en: `winner: mem_fraction_static = ${RESOLVER_DOTTED_WINNER}`, zh: `胜出：mem_fraction_static = ${RESOLVER_DOTTED_WINNER}` },
      ],
      summary: `full path = ${RESOLVER_DOTTED_PATCH.path} · ordered ${RESOLVER_BROADCAST_PATCH.value} → ${RESOLVER_DOTTED_WINNER} · no conflict`,
      summaryZh: `完整路径 = ${RESOLVER_DOTTED_PATCH.path} · 顺序 ${RESOLVER_BROADCAST_PATCH.value} → ${RESOLVER_DOTTED_WINNER} · 无冲突`,
    },
    {
      titleEn: 'EQUAL RANKS · DIFFERENT VALUES',
      titleZh: '同 rank · 值不同',
      inputs: conflictCase.inputs,
      comparison: conflictCase.comparison,
      comparisonZh: conflictCase.comparisonZh,
      checkLines: [
        { en: 'conflicts() = 1 pair', zh: 'conflicts() = 1 对' },
        { en: 'same path + rank · values differ', zh: '路径和 rank 相同 · 值不同' },
        { en: 'require_no_conflicts() raises', zh: 'require_no_conflicts() 报错' },
      ],
      outcome: 'DuplicatePatchError · before apply',
      outcomeZh: 'DuplicatePatchError · 应用前报错',
      outcomeLines: [
        { en: 'DuplicatePatchError', zh: 'DuplicatePatchError' },
        { en: 'ordered() + apply: not run', zh: 'ordered() + apply：不运行' },
      ],
      summary: `same layer ${RESOLVER_CONFLICT_DOTTED_PATCH.layer} · same specificity ${RESOLVER_CONFLICT_DOTTED_PATCH.specificityRank} · same path → DuplicatePatchError`,
      summaryZh: `同层 ${RESOLVER_CONFLICT_DOTTED_PATCH.layer} · 同 specificity ${RESOLVER_CONFLICT_DOTTED_PATCH.specificityRank} · 同路径 → DuplicatePatchError`,
    },
    {
      titleEn: 'DEPTH = PATH SEGMENTS',
      titleZh: '深度 = 路径段数',
      inputs: [RESOLVER_NESTED_ENV_PATCH, RESOLVER_CONTAINER_ENV_PATCH],
      comparison: `depth ${RESOLVER_CONTAINER_ENV_PATCH.depth} < ${RESOLVER_NESTED_ENV_PATCH.depth} → container first`,
      comparisonZh: `深度 ${RESOLVER_CONTAINER_ENV_PATCH.depth} < ${RESOLVER_NESTED_ENV_PATCH.depth} → 容器先应用`,
      checkLines: [
        { en: 'order key: layer · specificity · depth', zh: '排序键：层级 · specificity · 深度' },
        { en: `(10,20,${RESOLVER_CONTAINER_ENV_PATCH.depth}) < (10,20,${RESOLVER_NESTED_ENV_PATCH.depth})`, zh: `(10,20,${RESOLVER_CONTAINER_ENV_PATCH.depth}) < (10,20,${RESOLVER_NESTED_ENV_PATCH.depth})` },
        { en: 'ordered(): container first', zh: 'ordered()：容器先应用' },
      ],
      outcome: 'env → env.OMP_NUM_THREADS',
      outcomeZh: 'env → env.OMP_NUM_THREADS',
      outcomeLines: [
        { en: RESOLVER_CONTAINER_ENV_PATCH.path, zh: RESOLVER_CONTAINER_ENV_PATCH.path },
        { en: '→ env.OMP_NUM_THREADS', zh: '→ env.OMP_NUM_THREADS' },
      ],
      summary: `depth ${RESOLVER_CONTAINER_ENV_PATCH.depth} < ${RESOLVER_NESTED_ENV_PATCH.depth} → container env before nested env.OMP_NUM_THREADS`,
      summaryZh: `深度 ${RESOLVER_CONTAINER_ENV_PATCH.depth} < ${RESOLVER_NESTED_ENV_PATCH.depth} → 容器 env 先于嵌套 env.OMP_NUM_THREADS`,
    },
  ];
  const resolverSlide = $derived(resolverSlides[scene - 38]);
  const THINKER_FRACTION = COLOCATED_STAGE_SHARES.find((stage) => stage.name === 'thinker')!.percent / 100;
  const correctGate = $derived(phase >= 4 ? 3 : phase >= 3 ? 2 : phase >= 2 ? 1 : 0);
  const gateValueOffset = $derived([0, 160, 326][Math.max(0, correctGate - 1)]);
  let phase = $state(0);
  let reducedMotion = $state(false);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = PHASE_COUNTS[step];
    phase = 0;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    reducedMotion = reduce;
    if (reduce) { phase = count - 1; return; }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      phase = 0;
      for (let i = 1; i < count; i++) timers.push(setTimeout(() => (phase = i), i * 1400));
      const ms = count * 1400 + 1800;
      timers.push(setTimeout(run, ms));
      nextLap(ms);
    };
    run();
    return () => timers.forEach(clearTimeout);
  });
  let phone = $state(false);
  $effect(() => {
    const query = window.matchMedia('(max-width: 900px)');
    const update = () => (phone = query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  });
  const W = $derived(phone ? 300 : 720), H = $derived(phone ? (scene === 0 ? 304 : scene === 30 ? 620 : scene === 26 ? 680 : scene === 34 ? (phase >= 5 ? 310 : 780) : scene === 1 ? 680 : scene === 2 ? 304 : scene === 3 ? 580 : scene === 4 ? 692 : scene === 5 || scene === 6 ? 660 : scene === 20 ? 304 : scene === 35 ? 320 : scene === 7 || scene === 8 ? 680 : scene === 29 ? 560 : scene === 9 ? 700 : scene === 10 ? 660 : scene === 28 ? 690 : scene === 31 ? 620 : scene === 38 ? 304 : scene === 39 || scene === 40 ? 302 : scene >= 38 || scene === 36 || scene === 37 ? 320 : scene === 32 || scene === 33 ? 800 : scene === 11 ? 580 : scene === 12 ? 620 : scene === 13 || scene === 14 || scene === 15 || scene === 16 ? 304 : scene >= 15 && scene <= 17 ? 560 : scene === 18 ? 760 : scene === 19 ? 304 : scene === 21 || scene === 24 ? 700 : scene === 22 ? 640 : scene >= 20 ? 660 : 520) : scene === 32 || scene === 33 ? 440 : 400);
  const assignedCount = $derived(COLOCATED_STAGE_SHARES.slice(0, phase).reduce((sum, stage) => sum + stage.percent, 0));
  const cells = $derived(Array.from({ length: 100 }, (_, i) => ({ assigned: i < assignedCount })));
  const rowY = (i: number) => (phone ? 83 : 100) + i * (phone ? 24 : 36);
  const gridX = $derived(phone ? 188 : 460), gridY = $derived(phone ? 100 : 80);
  const cell = $derived(phone ? 9 : 20);
  const runtimeStages = COLOCATED_PROCESS_GROUPS.flatMap((group) => group.stages);
  const stageFormation = COLOCATED_PROCESS_GROUPS.flatMap((group, groupIndex) => group.stages.map((name, memberIndex) => ({ name, phase: groupIndex + memberIndex + 1 })));
  const formedProcessCount = $derived(Math.min(phase, COLOCATED_PROCESS_COUNT));
  const placedGpuCount = $derived(Math.max(0, Math.min(COLOCATED_GPU_PROCESS_COUNT, phase)));
  const placedCpuCount = $derived(Math.max(0, Math.min(COLOCATED_CPU_PROCESS_COUNT, phase - COLOCATED_GPU_PROCESS_COUNT)));
  const formedEdgeCount = $derived(Math.min(phase, COLOCATED_MAIN_REQUEST_EDGE_COUNT));
  const singleStageProcessCount = COLOCATED_PROCESS_GROUPS.filter((group) => group.stages.length === 1).length;
  const startupPanel = (failure: boolean) => phone
    ? { x: 8, y: failure ? 360 : 76, w: 284 }
    : { x: failure ? 364 : 12, y: 64, w: 344 };
  const startupStroke = (state: string) => state === 'failed' ? 'var(--eos)' : state === 'current' ? 'var(--gen)' : state === 'cancelled' ? 'var(--muted)' : state === 'pending' ? 'var(--faint)' : 'var(--accent)';
  const startupFill = (state: string) => state === 'failed' ? 'var(--eos-soft)' : state === 'current' ? 'var(--gen-soft)' : state === 'done' ? 'var(--accent-soft)' : 'var(--bg)';
  const successStartupRows = $derived([
    { event: 'spawn', code: 'spawn', detail: phase >= 1 ? t(`${COLOCATED_PROCESS_COUNT} processes start`, `${COLOCATED_PROCESS_COUNT} 个进程已启动`) : t('not started yet', '尚未启动'), state: phase >= 1 ? 'done' : 'pending' },
    { event: 'wait_wave_ready', code: 'wait_wave_ready', detail: phase >= 2 ? t(`all ${COLOCATED_PROCESS_COUNT} report ready`, `${COLOCATED_PROCESS_COUNT} 个进程都报告就绪`) : phase === 1 ? t('waiting for every process', '等待每个进程') : t('not reached', '尚未走到'), state: phase >= 2 ? 'done' : phase === 1 ? 'current' : 'pending' },
    { event: 'register_stage', code: 'register_stage', detail: phase >= 3 ? t('request coordinator stores addresses', '请求 coordinator 记下地址') : t('not reached', '尚未走到'), state: phase >= 3 ? 'done' : 'pending' },
    { event: 'started', code: `started = ${phase >= 4}`, detail: phase >= 4 ? t('request route: OPEN', '请求路线：开放') : t('request route: closed', '请求路线：关闭'), state: phase >= 4 ? 'done' : 'pending' },
  ]);
  const failurePhase = $derived(phase - 4);
  const failureStartupRows = $derived([
    { event: 'spawn', code: 'spawn', detail: t('thinker and the others start', 'thinker 和其他进程启动'), state: 'done' },
    { event: 'wait_wave_ready', code: 'wait_wave_ready', detail: failurePhase >= 2 ? t('thinker process died · start() raises', 'thinker 进程退出 · start() 报错') : t('waiting; thinker is alive', '等待中；thinker 仍存活'), state: failurePhase >= 2 ? 'failed' : 'current' },
    { event: 'register_stage', code: 'register_stage', detail: failurePhase >= 2 ? t('not reached after the error', '报错后不会走到') : t('not reached', '尚未走到'), state: 'pending' },
    { event: 'started', code: 'started = false', detail: failurePhase >= 2 ? t('request route: BLOCKED', '请求路线：阻止') : t('request route: closed', '请求路线：关闭'), state: failurePhase >= 2 ? 'failed' : 'pending' },
  ]);
  const hasFailurePanel = $derived(phase >= 5);
  const showDoneLegend = $derived(successStartupRows.some((row) => row.state === 'done') || (hasFailurePanel && failureStartupRows.some((row) => row.state === 'done')));
  const showCurrentLegend = $derived(successStartupRows.some((row) => row.state === 'current') || (hasFailurePanel && failureStartupRows.some((row) => row.state === 'current')));
  const showFailedLegend = $derived(hasFailurePanel && failureStartupRows.some((row) => row.state === 'failed'));
  const showPendingLegend = $derived(successStartupRows.some((row) => row.state === 'pending') || (hasFailurePanel && failureStartupRows.some((row) => row.state === 'pending')));
  const cleanupRows = $derived([
    { key: 'children', label: t('other child processes', '其他子进程'), before: t(`${COLOCATED_PROCESS_COUNT - 1} alive`, `${COLOCATED_PROCESS_COUNT - 1} 个存活`), after: t('0 alive · exits awaited', '0 个存活 · 已等退出') },
    { key: 'channels', label: t('control channels', '控制通道'), before: t('open', '开着'), after: t('closed', '已关闭') },
    { key: 'groups', label: t('process list', '进程名单'), before: t(`${COLOCATED_PROCESS_COUNT} listed`, `列出 ${COLOCATED_PROCESS_COUNT} 个`), after: t('empty', '已清空') },
    { key: 'completion', label: 'completion task', before: t('running', '运行中'), after: t('cancelled', '已取消') },
    { key: 'coordinator', label: 'request coordinator', before: t('running', '运行中'), after: t('stop() returned', 'stop() 已返回') },
    { key: 'directory', label: t('runtime directory', '运行目录'), before: t('open', '开着'), after: t('close() returned', 'close() 已返回') },
  ].map((row, index) => ({ ...row, done: phase > index })));
  const cleanupParentEvent = FAILED_START_CLEANUP_GROUP_COUNT * 3 + 1;
  const cleanupEventState = (event: number) => phase > event ? 'done' : phase === event ? 'current' : 'pending';
  const cleanupGroups = $derived(FAILED_START_CLEANUP_GROUPS.map((group, groupIndex) => {
    const firstEvent = groupIndex * 3 + 1;
    const rows = [
      { key: 'terminate', code: `terminate() × ${group.childCount}`, active: t('sending exit signals', '正在发送退出信号'), done: t(`${group.childCount} exit signals sent`, `已发送 ${group.childCount} 个退出信号`) },
      { key: 'join', code: `join(timeout=${FAILED_START_FIRST_JOIN_TIMEOUT_S}) × ${group.childCount}`, active: t(`waiting for ${group.childCount} exits`, `等待 ${group.childCount} 个子进程退出`), done: t(`${group.childCount} exits awaited`, `已等待 ${group.childCount} 个子进程退出`) },
      { key: 'channels', code: 'close_control_channels()', active: t("closing this group's channels", '正在关闭本组通道'), done: t("this group's channels closed", '本组通道已关闭') },
    ].map((row, rowIndex) => {
      const event = firstEvent + rowIndex;
      const state = cleanupEventState(event);
      return { ...row, event, state, detail: state === 'done' ? row.done : state === 'current' ? row.active : t('not reached', '尚未走到') };
    });
    return { ...group, groupIndex, rows };
  }));
  const cleanupParentState = $derived(cleanupEventState(cleanupParentEvent));
  const cleanupParentLine1 = $derived(cleanupParentState === 'done'
    ? t('process list empty · completion task cancelled', '进程名单已空 · completion task 已取消')
    : cleanupParentState === 'current'
      ? t('both groups finished · parent cleanup running', '两组已结束 · 正在清理父资源')
      : t('both groups and their channels must finish first', '两组子进程和通道都要先清理完'));
  const cleanupParentLine2 = $derived(cleanupParentState === 'done'
    ? phone
      ? t('coordinator stop() returned', 'coordinator stop() 已返回')
      : t('coordinator stop() returned · directory close() returned', 'coordinator stop() 已返回 · 运行目录 close() 已返回')
    : t("runner's list, task, coordinator and directory", 'runner 的名单、任务、coordinator 和运行目录'));
  const cleanupParentLine3 = $derived(phone && cleanupParentState === 'done' ? t('runtime directory close() returned', '运行目录 close() 已返回') : '');
  const cleanupLegend = $derived([
    { state: 'done', label: t('finished', '已完成') },
    { state: 'current', label: t('running', '进行中') },
    { state: 'pending', label: t('not reached', '未走到') },
  ].filter((item) => cleanupGroups.some((group) => group.rows.some((row) => row.state === item.state)) || cleanupParentState === item.state));
  const stageY = (i: number) => 82 + i * 40;
  const processY = (i: number) => 230 + i * 34;
  type RouteNode = { name: string; x: number; y: number; w: number; h: number; device: string };
  const desktopRoute: RouteNode[] = [
    { name: 'preprocessing', x: 16, y: 140, w: 100, h: 52, device: 'CPU' },
    { name: 'image_encoder', x: 162, y: 84, w: 100, h: 52, device: 'GPU 0' },
    { name: 'audio_encoder', x: 162, y: 210, w: 100, h: 52, device: 'GPU 0' },
    { name: 'thinker', x: 308, y: 140, w: 100, h: 52, device: 'GPU 0' },
    { name: 'decode', x: 454, y: 72, w: 100, h: 52, device: 'CPU' },
    { name: 'talker_ar', x: 454, y: 192, w: 100, h: 52, device: 'GPU 0' },
    { name: 'code2wav', x: 602, y: 192, w: 100, h: 52, device: 'GPU 0' },
  ];
  const phoneRoute: RouteNode[] = [
    { name: 'preprocessing', x: 100, y: 70, w: 100, h: 34, device: 'CPU' },
    { name: 'image_encoder', x: 15, y: 130, w: 125, h: 34, device: 'GPU 0' },
    { name: 'audio_encoder', x: 160, y: 130, w: 125, h: 34, device: 'GPU 0' },
    { name: 'thinker', x: 100, y: 195, w: 100, h: 34, device: 'GPU 0' },
    { name: 'decode', x: 15, y: 260, w: 125, h: 34, device: 'CPU' },
    { name: 'talker_ar', x: 160, y: 260, w: 125, h: 34, device: 'GPU 0' },
    { name: 'code2wav', x: 160, y: 325, w: 125, h: 34, device: 'GPU 0' },
  ];
  const compactPhoneRoute: RouteNode[] = [
    { name: 'preprocessing', x: 100, y: 58, w: 100, h: 24, device: 'CPU' },
    { name: 'image_encoder', x: 15, y: 90, w: 125, h: 24, device: 'GPU 0' },
    { name: 'audio_encoder', x: 160, y: 90, w: 125, h: 24, device: 'GPU 0' },
    { name: 'thinker', x: 100, y: 122, w: 100, h: 24, device: 'GPU 0' },
    { name: 'decode', x: 15, y: 154, w: 125, h: 24, device: 'CPU' },
    { name: 'talker_ar', x: 160, y: 154, w: 125, h: 24, device: 'GPU 0' },
    { name: 'code2wav', x: 160, y: 186, w: 125, h: 24, device: 'GPU 0' },
  ];
  const routeNodes = $derived(phone ? (scene === 13 || scene === 14 || scene === 15 || scene === 16 ? compactPhoneRoute : phoneRoute) : desktopRoute);
  const routeNode = (name: string) => routeNodes.find((node) => node.name === name)!;
  const sharedRouteBox = $derived.by(() => {
    const talker = routeNode('talker_ar');
    const code2wav = routeNode('code2wav');
    const compact = phone && (scene === 13 || scene === 14 || scene === 15 || scene === 16);
    return {
      x: Math.min(talker.x, code2wav.x) - 6,
      y: Math.min(talker.y, code2wav.y) - (compact ? 6 : 26),
      w: Math.max(talker.x + talker.w, code2wav.x + code2wav.w) - Math.min(talker.x, code2wav.x) + 12,
      h: Math.max(talker.y + talker.h, code2wav.y + code2wav.h) - Math.min(talker.y, code2wav.y) + (compact ? 12 : 46),
    };
  });
  const routePath = (from: string, to: string) => {
    const a = routeNode(from), b = routeNode(to);
    if (phone) {
      const ax = a.x + a.w / 2, ay = a.y + a.h;
      const bx = b.x + b.w / 2, by = b.y;
      const compact = scene === 13 || scene === 14 || scene === 15 || scene === 16;
      const startPad = compact ? 2 : 8, endPad = compact ? 2 : 6;
      return `M ${ax} ${ay + startPad} C ${ax} ${(ay + by) / 2}, ${bx} ${(ay + by) / 2}, ${bx} ${by - endPad}`;
    }
    const ax = a.x + a.w, ay = a.y + a.h / 2;
    const bx = b.x, by = b.y + b.h / 2;
    return `M ${ax + 9} ${ay} C ${ax + 20} ${ay}, ${bx - 30} ${by}, ${bx - 24} ${by} L ${bx - 10} ${by}`;
  };
  const pruningRoutePath = (from: string, to: string) => {
    if (from === 'preprocessing' && to === 'talker_ar') return phone
      ? 'M 200 70 C 246 70 292 78 292 108 L 292 150 C 292 162 291 166 285 166'
      : 'M 66 192 C 66 222 20 236 20 270 L 420 270 C 470 270 490 264 504 244';
    return routePath(from, to);
  };
  const prunedForRequest = (from: string, to: string, at: number) =>
    ((at === 1 || at >= 3) && (from === 'image_encoder' || to === 'image_encoder')) ||
    (at >= 3 && (from === 'audio_encoder' || to === 'audio_encoder'));
  const prunedEdgeCount = $derived(COLOCATED_PRUNED_REQUEST_EDGE_COUNTS[phase === 1 ? 1 : phase >= 3 ? 2 : 0]);
  const inactiveAudioEdgeCount = $derived(phase >= 2 ? COLOCATED_REQUEST_EDGE_COUNT - COLOCATED_PRUNED_AUDIO_EDGE_COUNT : COLOCATED_REQUEST_EDGE_COUNT);
  const waitCaseIndex = $derived(Math.min(phase, QWEN_THINKER_WAIT_SOURCE_CASE_COUNT - 1));
  const waitCase = $derived(QWEN_THINKER_WAIT_SOURCE_CASES[waitCaseIndex]);
  const waitSourceCount = $derived(QWEN_THINKER_WAIT_SOURCE_COUNTS[waitCaseIndex]);
  const waitRequestLines = $derived.by(() => {
    if (waitCase.id === 'audio-input') return [t('image input: absent', '图像输入：缺失'), `input_features = ${t('present', '保留')}`, t('_active and _skip: not set', '_active 和 _skip：未设置')];
    if (waitCase.id === 'missing-audio') return [t('image input: absent', '图像输入：缺失'), `input_features = ${t('absent', '缺失')}`, t('_active and _skip: not set', '_active 和 _skip：未设置')];
    if (waitCase.id === 'inactive-audio') return [t('image input: absent', '图像输入：缺失'), `input_features = ${t('present', '保留')}`, '_active = false'];
    return ['image_encoder._skip = true', 'audio_encoder._skip = true', t('a fresh case, not the previous request', '另起一例，不是上一个请求')];
  });
  const waitSummaryRows = $derived(QWEN_THINKER_WAIT_SOURCE_CASES.map((item) => ({
    ...item,
    title: item.id === 'audio-input' ? t('audio input only', '只有音频输入') : item.id === 'missing-audio' ? t('audio input absent', '没有音频输入') : item.id === 'inactive-audio' ? t('_active = false', '_active = false') : t('both encoders _skip = true', '两个 encoder _skip = true'),
    input: item.id === 'audio-input' ? t('input_features present · no image · no markers', 'input_features 保留 · 无图像 · 未设标记') : item.id === 'missing-audio' ? t('input_features absent · _active/_skip unset', 'input_features 缺失 · 未设 _active/_skip') : item.id === 'inactive-audio' ? t('input_features present · _active = false', 'input_features 保留 · _active = false') : t('image_encoder + audio_encoder · _skip = true', 'image_encoder + audio_encoder · _skip = true'),
  })));
  const weightShareWaves = $derived(WEIGHT_SHARE_STARTUP_WAVES.map((wave, index) => ({
    ...wave,
    wave: index + 1,
    action: wave.role === 'leader' ? t('loads the weights', '加载权重') : t("uses the first process's weights", '使用第一个进程的权重'),
    state: phase >= (index + 1) * 2 ? 'done' : phase === index * 2 + 1 ? 'current' : 'pending',
  })));
  const weightShareWaveReadyCount = $derived(weightShareWaves.filter((wave) => wave.state === 'done').length);
  const weightShareRegisterState = $derived(phase >= 5 ? 'done' : 'pending');
  const sharedReadyGroupCount = $derived(phase >= 1 ? READY_GROUP_STARTUP_READY_COUNT : 0);
  const sharedReadyGroupRows = $derived(WEIGHT_SHARE_STARTUP_WAVES.map((wave, index) => {
    const leader = index === 0;
    const name = READY_GROUP_STARTUP_GROUPS[index];
    const state = leader
      ? phase >= 3 ? 'failed' : phase >= 1 ? 'done' : 'current'
      : phase <= 1 ? 'pending' : 'current';
    const waitState = leader
      ? state
      : phase >= 5 ? 'cancelled' : phase >= 4 ? 'failed' : phase <= 1 ? 'pending' : 'current';
    return {
      name,
      title: `WAVE ${index + 1} · ${name} ${wave.role}`,
      state,
      waitState,
      processStatus: leader
        ? phase >= 3 ? t('process: exited', '进程：已退出') : phase >= 1 ? t('process: ready', '进程：已就绪') : t('process: starting', '进程：启动中')
        : phase <= 1 ? t('process: not spawned', '进程：尚未启动') : t('process: still starting', '进程：仍在启动'),
      code: leader
        ? phase >= 3 ? 'ready ✓ → exited' : phase >= 1 ? 'ready ✓ → ready_groups' : 'spawn → wait_wave_ready'
        : phase >= 5 ? 'wait cancelled' : phase >= 4 ? 'wait_wave_ready(): ERROR' : phase >= 3 ? `${READY_GROUP_STARTUP_GROUPS[0]}.dead = true` : phase >= 2 ? 'spawn → wait_wave_ready' : 'spawn: not reached',
      detail: leader
        ? phase >= 5 ? t(`${READY_GROUP_STARTUP_GROUPS[0]} exited · still listed`, `${READY_GROUP_STARTUP_GROUPS[0]} exited · 仍在名单`) : phase >= 3 ? t('still listed · exit found in wave 2', '仍在名单 · 第 2 批检查发现退出') : phase >= 1 ? t('appended · kept for later waves', '加入名单 · 后续批次继续检查') : t('the runner is waiting', 'runner 正在等待')
        : phase >= 5 ? t('cancelled wait · process keeps starting', '已取消等待 · 进程继续启动') : phase >= 4 ? t(`startup error · ${READY_GROUP_STARTUP_GROUPS[0]} exited`, `启动报错 · ${READY_GROUP_STARTUP_GROUPS[0]} exited`) : phase >= 3 ? t('still waiting · leader already dead', '仍在等待 · leader 已退出') : phase >= 2 ? t('the runner is waiting', 'runner 正在等待') : t('wave 1 must finish first', '第 1 批必须先就绪'),
    };
  }));
  const mpsState = (doneAt: number) => phase >= doneAt ? 'done' : 'pending';
  const mpsStartupWaves = $derived(WEIGHT_SHARE_STARTUP_WAVES.map((wave, index) => ({
    ...wave,
    wave: index + 1,
    groupName: `gen@r${index}`,
    doneAt: index + 3,
  })));
  const mpsVerifyPresent = $derived(phase === 0 ? [] : MPS_VERIFY_SNAPSHOTS[phase <= 2 ? 0 : 1]);
  const mpsVerifyProcessForToken = (token: string) => MPS_VERIFY_EXPECTED_PROCESSES.find((expected) => expected.token === token)!.process;
  const mpsVerifyMissing = $derived(MPS_VERIFY_EXPECTED_PROCESSES.filter((expected) => !mpsVerifyPresent.some((present) => present.token === expected.token)));
  const startupTimeoutWaves = $derived(WEIGHT_SHARE_STARTUP_WAVES.map((wave, index) => {
    const currentAt = index * 2 + 1;
    const doneAt = (index + 1) * 2;
    const state = phase >= doneAt ? 'done' : phase === currentAt ? 'current' : 'pending';
    return {
      ...wave,
      wave: index + 1,
      state,
      waiting: phase >= currentAt,
      recorded: phase >= doneAt,
      spawnText: phase >= doneAt ? 'ready ✓' : phase === currentAt ? 'spawn → wait_ready' : 'spawn: not reached',
      waitText: phase >= currentAt ? `wait_ready(timeout=${startupTimeoutText})` : 'wait_ready: not reached',
      detail: phase >= doneAt
        ? `ready_timeout = ${startupTimeoutText} s`
        : phase >= currentAt
          ? t('the full start() argument', '完整的 start() 参数')
          : wave.role === 'leader' ? t('not started yet', '尚未启动') : t('previous wave not ready', '前一批尚未就绪'),
    };
  }));
  const shutdownWaves = $derived(WEIGHT_SHARE_SHUTDOWN_WAVES.map((wave, index) => {
    const currentAt = index * 2 + 1;
    const doneAt = index * 2 + 2;
    const state = phase >= doneAt ? 'done' : phase === currentAt ? 'current' : 'pending';
    return {
      ...wave,
      wave: index + 1,
      state,
      called: phase >= currentAt,
      stopped: phase >= doneAt,
      detail: phase >= doneAt
        ? `shutdown ${wave.groupName} ✓`
        : phase >= currentAt
          ? `coordinator → ['${wave.stageName}']`
          : index === 0 ? t('waiting to start shutdown', '等待开始关闭') : t('follower still running', 'follower 仍在运行'),
    };
  }));
  const shutdownCoordinatorCallCount = $derived(shutdownWaves.filter((wave) => wave.called).length);
  const shutdownGroupCount = $derived(shutdownWaves.filter((wave) => wave.stopped).length);
  const reportedFailure = $derived(scene === 6);
  const readyGroupFailurePhase = $derived(reportedFailure ? 2 : 1);
  const readyGroupCount = $derived(phase >= 2 ? READY_GROUP_STARTUP_READY_COUNT : 0);
  const readyGroupRows = $derived(READY_GROUP_STARTUP_GROUPS.map((name, index) => ({
    name,
    title: t(index === 0 ? 'FIRST TEST PROCESS' : 'SECOND TEST PROCESS', index === 0 ? '第一个测试进程' : '第二个测试进程'),
    state: index === 0 ? (phase >= readyGroupFailurePhase ? 'failed' : phase === 1 ? 'done' : 'current') : 'current',
    waitState: index === 0 ? (phase >= readyGroupFailurePhase ? 'failed' : phase === 1 ? 'done' : 'current') : (phase >= 4 ? 'pending' : 'current'),
    processStatus: index === 0
      ? (phase >= readyGroupFailurePhase
        ? reportedFailure ? t('any_dead() = false · no exit seen', 'any_dead() = false · 没看到退出') : t('process: exited', '进程：已退出')
        : phase >= 1 ? t('process: ready', '进程：已就绪') : t('process: starting', '进程：启动中'))
      : t('process: still starting', '进程：仍在启动'),
    code: index === 0
      ? (phase >= 3
        ? t('wait_wave_ready(): ERROR', 'wait_wave_ready()：报错')
        : phase >= readyGroupFailurePhase
          ? reportedFailure ? t('ready ✓ → failure reported', '就绪 ✓ → 报告失败') : t('ready ✓ → exited', '就绪 ✓ → 已退出')
          : phase >= 1 ? t('ready ✓', '就绪 ✓') : t('waiting for ready', '等待就绪'))
      : (phase >= 4 ? t('wait cancelled', '已取消等待') : t('waiting for ready', '等待就绪')),
    detail: index === 0
      ? (phase >= 3
        ? reportedFailure ? t(`startup error · ${READY_GROUP_STARTUP_REPORTED_FAILURE_MESSAGE}`, `启动报错 · ${READY_GROUP_STARTUP_REPORTED_FAILURE_MESSAGE}`) : t(`startup error · ${name} exited`, `启动报错 · ${name} 已退出`)
        : phase >= 2
          ? reportedFailure ? `failure_summary(): ${READY_GROUP_STARTUP_REPORTED_FAILURE_MESSAGE}` : t('appended after the exit · still listed', '退出已标记才加入名单 · 仍保留')
          : phase >= 1
            ? reportedFailure ? t('wait_ready() returned · not appended yet', 'wait_ready() 已返回 · 尚未加入名单') : t('wait_ready() returned · exit already set', 'wait_ready() 已返回 · 退出已标记')
            : t('the runner is waiting', 'runner 正在等待'))
      : (phase >= 4 ? t('runner stops waiting; process keeps starting', 'runner 停止等待；进程继续启动') : t('runner is waiting', 'runner 正在等待')),
  })));
  const stubbornRows = $derived([
    { key: 'terminate', code: 'terminate()', doneAt: 1, activeAt: -1, alertAt: -1, done: t('signal sent', '已发退出信号'), active: '', alert: '', pending: t('not called', '尚未调用') },
    { key: 'join5', code: `join(timeout=${FAILED_START_FIRST_JOIN_TIMEOUT_S})`, doneAt: 99, activeAt: 2, alertAt: 3, done: t('returned', '已返回'), active: t(`waiting up to ${FAILED_START_FIRST_JOIN_TIMEOUT_S} s`, `最多等 ${FAILED_START_FIRST_JOIN_TIMEOUT_S} 秒`), alert: t('returned · alive at that check', '已返回 · 当时检查仍存活'), pending: t('not called', '尚未调用') },
    { key: 'kill', code: 'kill()', doneAt: 4, activeAt: -1, alertAt: -1, done: t('signal sent', '已发强制停止信号'), active: '', alert: '', pending: t('not called', '尚未调用') },
    { key: 'join2', code: `join(timeout=${FAILED_START_SECOND_JOIN_TIMEOUT_S})`, doneAt: 5, activeAt: -1, alertAt: -1, done: t('returned · no later exit check', '已返回 · 不再检查是否退出'), active: '', alert: '', pending: t('not called', '尚未调用') },
    { key: 'channels', code: 'close_control_channels()', doneAt: 6, activeAt: -1, alertAt: -1, done: t('channels closed', '控制通道已关闭'), active: '', alert: '', pending: t('not reached · channels open', '尚未走到 · 通道开着') },
  ].map((row) => ({
    ...row,
    state: phase >= row.alertAt && row.alertAt >= 0 ? 'failed' : phase >= row.doneAt ? 'done' : phase === row.activeAt ? 'current' : 'pending',
    detail: phase >= row.alertAt && row.alertAt >= 0 ? row.alert : phase >= row.doneAt ? row.done : phase === row.activeAt ? row.active : row.pending,
  })));
  const stubbornChild = $derived(phase >= 5
    ? { state: 'neutral', title: t(`exit NOT PROVED after join ${FAILED_START_SECOND_JOIN_TIMEOUT_S}`, `join ${FAILED_START_SECOND_JOIN_TIMEOUT_S} 后仍未证明退出`), detail: t('no new is_alive() check', '不再调用 is_alive()') }
    : phase === 4
      ? { state: 'current', title: t('kill() sent', '已调用 kill()'), detail: t('the second wait comes next', '接下来进行第二次等待') }
      : phase >= 3
        ? { state: 'failed', title: t(`STILL ALIVE after join ${FAILED_START_FIRST_JOIN_TIMEOUT_S}`, `join ${FAILED_START_FIRST_JOIN_TIMEOUT_S} 后仍存活`), detail: t('this is what is_alive() reports', '这是 is_alive() 检查的结果') }
        : phase >= 1
          ? { state: 'current', title: t(`${FAILED_START_STUBBORN_CHILD_COUNT} child alive`, `${FAILED_START_STUBBORN_CHILD_COUNT} 个子进程存活`), detail: t('terminate() sent', '已调用 terminate()') }
          : { state: 'neutral', title: t(`${FAILED_START_STUBBORN_CHILD_COUNT} child alive`, `${FAILED_START_STUBBORN_CHILD_COUNT} 个子进程存活`), detail: t('before child cleanup', '子进程清理前') });
  const cleanupStopState = $derived(phase >= 3 ? 'done' : phase === 2 ? 'failed' : phase === 1 ? 'current' : 'pending');
  const cleanupStopDetail = $derived(phase >= 3
    ? t('error ignored · saved way to coordinator cleared', '忽略报错 · 清空保存的 coordinator 联系方式')
    : phase === 2 ? `ERROR · ${FAILED_START_CLEANUP_ERROR}` : phase === 1 ? t('calling…', '调用中…') : t('not called yet', '尚未调用'));
  const cleanupDirectoryState = $derived(phase >= 4 ? 'done' : 'pending');
  const cleanupCallerState = $derived(phase >= 5 ? 'done' : 'pending');
  const mpsCleanupEvents = $derived(MPS_CLEANUP_EVENT_KEYS.map((key, index) => {
    const doneAt = index + 1;
    const state = phase >= doneAt ? 'done' : 'pending';
    const base = { key, doneAt, state, pending: t('not reached', '尚未走到') };
    switch (key) {
      case 'attempts': return { ...base, title: t('1 · START ATTEMPTS', '1 · 启动尝试'), code: 'process_start_attempts', done: `{"${MPS_CLEANUP_PROCESS_NAME}"}` };
      case 'retire': return { ...base, title: t('2 · CLEAR GPU STATE', '2 · 清理 GPU 状态'), code: 'retire_mps_clients', done: `MPS retire ${MPS_CLEANUP_PROCESS_NAME}` };
      case 'terminate': return { ...base, title: t('3 · TERMINATE', '3 · 退出信号'), code: 'terminate()', done: t('after MPS retire ✓', '在 MPS 退役之后 ✓') };
      case 'reap': return { ...base, title: t('4 · JOIN + CHANNELS', '4 · 等待 + 通道'), code: 'join + close channels', done: t('joined · channels closed', '已等待 · 通道已关闭') };
      case 'parent': return { ...base, title: t('5 · PARENT CLEANUP', '5 · 父资源清理'), code: 'parent resources', done: t('completion · coordinator · directory', 'completion · coordinator · 目录') };
      case 'close': return { ...base, title: t('6 · CLOSE MPS', '6 · 关闭 MPS'), code: 'close_mps', done: `attempts = {"${MPS_CLEANUP_PROCESS_NAME}"}` };
      case 'raise': return { ...base, title: t('7 · ORIGINAL ERROR', '7 · 原报错'), code: 'start() raises', done: MPS_CLEANUP_ORIGINAL_ERROR };
    }
  }));
  const mpsRetireFailureEvents = $derived([
    {
      key: 'retire',
      title: t('1 · TRY TO CLEAR GPU STATE', '1 · 尝试清理 GPU 状态'),
      code: 'retire_mps_clients',
      state: phase >= 2 ? 'failed' : phase === 1 ? 'current' : 'pending',
      detail: phase >= 2 ? 'RuntimeError("retire failed")' : phase === 1 ? t('trying…', '尝试中…') : t('not called', '尚未调用'),
    },
    {
      key: 'log',
      title: t('2 · LOG AND RETURN', '2 · 记录日志并返回'),
      code: 'logger.error(...)',
      state: phase >= 3 ? 'done' : 'pending',
      detail: phase >= 3 ? t('error recorded · helper returns', '记录报错 · 清理函数返回') : t('not reached', '尚未走到'),
    },
    {
      key: 'terminate',
      title: t('3 · TERMINATE THE SAME CHILD', '3 · 终止同一个子进程'),
      code: 'terminate()',
      state: phase >= 4 ? 'done' : 'pending',
      detail: phase >= 4 ? t('still called', '仍然调用') : t('not reached', '尚未走到'),
    },
  ]);
  const normalStopEvents = $derived(MPS_NORMAL_STOP_EVENT_KEYS.map((key) => {
    const doneAt = { started: 1, shutdown: 4, interrupt: 3, mps: 5, completion: 6, coordinator: 7, resources: 8 }[key];
    const currentAt = key === 'shutdown' ? 2 : -1;
    const alertAt = key === 'interrupt' ? 3 : -1;
    const state = phase >= alertAt && alertAt >= 0 ? 'failed' : phase >= doneAt ? 'done' : phase >= currentAt && currentAt >= 0 ? 'current' : 'pending';
    const base = { key, doneAt, state, pending: t('not reached', '尚未走到') };
    const detail = key === 'shutdown' && phase === 3
      ? t('cancel arrived · cleanup continues', '取消到达 · 清理继续')
      : key === 'shutdown' && phase === 2
        ? t('waiting in shutdown_stages', '等待 shutdown_stages')
        : null;
    switch (key) {
      case 'started': return { ...base, title: t('1 · STOP ENTRY', '1 · 进入 stop'), code: 'stop()', done: t('started = false · monitor cancelled', 'started = false · monitor 已取消'), detail };
      case 'shutdown': return { ...base, title: t('2 · SHUTDOWN WAVES', '2 · 关闭各批'), code: 'shutdown_stages', done: t('waves + groups returned', '各批和进程组已返回'), detail };
      case 'interrupt': return { ...base, title: t('3 · SECOND INTERRUPT', '3 · 再次中断'), code: 'stop() cancelled', done: t('cancel · cleanup continues', '取消 · 清理继续'), detail };
      case 'mps': return { ...base, title: t('4 · CLOSE MPS', '4 · 关闭 MPS'), code: 'close_mps()', done: t(`has_leases = false · ${MPS_NORMAL_STOP_FINAL_LEASE_COUNT} held`, `has_leases = false · 剩 ${MPS_NORMAL_STOP_FINAL_LEASE_COUNT} 份`), detail };
      case 'completion': return { ...base, title: t('5 · COMPLETION TASK', '5 · completion task'), code: 'cancel_completion_task()', done: t('completion_task = None', 'completion_task = None'), detail };
      case 'coordinator': return { ...base, title: t('6 · COORDINATOR', '6 · coordinator'), code: 'coordinator.stop()', done: t('returned after MPS close', '在 MPS 关闭后返回'), detail };
      case 'resources': return { ...base, title: t('7 · PARENT RESOURCES', '7 · 父资源'), code: 'groups.clear + close_runtime_dir', done: t('groups = [] · runtime dir closed', 'groups = [] · 运行目录已关闭'), detail };
    }
  }));
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <div class="chapter-guide" data-chapter-guide data-guide-current={guideArea.id} aria-label={t(`Chapter map: ${guideArea.name}, Steps ${guideArea.range}`, `本章地图：${guideArea.nameZh}，第 ${guideArea.range} 步`)}>
      <div class="guide-thread" data-guide-request="R">
        <span class="guide-thread-title">{t(phone ? 'R' : 'MAIN EXAMPLE · REQUEST R', phone ? 'R' : '主线例 · 请求 R')}</span>
        <span class="guide-route">{t('image + audio + question → text + speech', '图像 + 音频 + 问题 → 文本 + 语音')}</span>
      </div>
      <div class="guide-areas">
        {#each guideAreas as item, i}
          <div class="guide-area" class:current={i === guideAreaIndex} data-guide-area={item.id} aria-current={i === guideAreaIndex ? 'step' : undefined}>
            <span class="guide-range">{i === guideAreaIndex ? t('NOW', '当前') : item.range}</span>
            <span class="guide-name">{item.id === 'processes' && phone ? processGuideName : t(item.name, item.nameZh)}</span>
          </div>
        {/each}
      </div>
      <div class="guide-now" data-guide-now><span class="guide-current-range">{guideArea.range}</span> · {guideNow}</div>
    </div>
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(cur.caption, cur.captionZh)} data-scene-label={scene === 37 ? t(`After successful cleanup, started is false and no MPS resources remain held. A second stop call checks if not started, returns immediately, and performs zero teardown or resource-close calls. The cleaned-up state stays unchanged`, `第一次 stop 成功清理后，started 为 false，MPS 资源占用为 0。第二次调用 stop 时，if not started 判断为 true，于是直接返回；这次调用不执行 teardown，也不重复关闭资源，清理后的状态不变`) : scene === 36 ? t(`One live pipeline child reaches MPS retirement. The retirement raises RuntimeError("retire failed"), so the runner logs the error and returns from the helper. The same child still receives terminate. CUDA cleanup is not proved and later cleanup is not drawn`, `一个存活的 pipeline 子进程进入 MPS 退役。退役抛出 RuntimeError("retire failed")，runner 记录日志后从清理函数返回。同一个子进程仍收到 terminate。GPU 清理是否成功尚未证明，后续清理不画`) : scene === 35 ? t(`With weight sharing on, gen@r0 leads wave 1 and enters the persistent ready list. During wave 2, gen@r1 marks the leader dead while still starting. The runner raises gen@r0 exited, cancels the remaining wait, skips registration and keeps started false`, `开启共享权重后，gen@r0 是第 1 批的 leader，就绪后进入持续检查的名单。第 2 批中，gen@r1 仍在启动，同时把 leader 标为退出。runner 报 gen@r0 exited，取消剩余等待，不注册，started 保持 false`) : scene === 33 ? t(`A public normal-stop test cancels stop while shutdown_stages is waiting. Teardown still finishes the wave shutdown, closes MPS, cancels the completion task, stops the coordinator, clears groups and closes the runtime directory. The caller receives CancelledError and zero MPS resources remain held`, `公开正常停止测试在等待 shutdown_stages 时取消 stop。清理仍完成各批关闭，关闭 MPS，取消 completion task，停止 coordinator，清空进程组并关闭运行目录。调用方收到 CancelledError，MPS 资源占用为 0`) : scene === 32 ? t(`Public failed-start tests keep one pipeline child alive. The runner records process start attempts, clears the child's GPU state before terminate, joins and closes channels, cleans parent resources, then closes MPS with the same attempts. A successful close leaves zero MPS resources held. A failed close becomes the attached reason while the original CancelledError stays primary`, `公开失败启动测试保留一个存活的 pipeline 子进程。runner 先记录启动尝试，在 terminate 前清理子进程的 GPU 状态，再等待并关闭通道、清理父资源，最后用同一份启动尝试关闭 MPS。成功关闭后 MPS 资源占用为 0；关闭失败成为附带原因，原 CancelledError 仍是主报错`) : scene === 31 ? t(`The public manager test expects owner-a for process a and owner-b for process b. Snapshot 1 has client 101 mapped to owner-a; snapshot 2 replaces it with client 202 mapped to owner-b. The snapshots do not accumulate. MpsError reports process a missing at the test deadline. Step 17's runner order then raises before registration`, `公开 manager 测试预期进程 a 使用 owner-a，进程 b 使用 owner-b。第 1 份快照把 client 101 映射为 owner-a，第 2 份替换为 client 202 映射的 owner-b，两份不会累加。MpsError 在测试期限报告缺进程 a；按第 17 步的 runner 顺序，随后在注册前报错`) : scene === 28 ? t(`Runner code and public tests show MPS starting and per-process settings before two startup waves. The MPS check follows both ready waves and precedes registration and started = true. The 2 of 2 attached result is an example; no model or GPU runs`, `runner 代码和公开测试展示 MPS 先启动、每个进程拿到设置，再启动两批进程。两批就绪后先做 MPS 检查，再注册并设 started = true。2 / 2 接入是举例，没有运行模型或 GPU`) : scene === 30 ? t(`The Qwen config example writes ${QWEN_UNKNOWN_STAGE_NAME} with gpu_memory_fraction ${QWEN_UNKNOWN_STAGE_FRACTION}. That name is absent from the model class's ${COLOCATED_STAGE_COUNT} stages, so the program raises no stage named before this entry can change settings. Startup is not reached`, `Qwen 配置例写入 ${QWEN_UNKNOWN_STAGE_NAME} 和 gpu_memory_fraction ${QWEN_UNKNOWN_STAGE_FRACTION}。这个名字不在模型类的 ${COLOCATED_STAGE_COUNT} 个 stage 里，所以程序在这项改动生效前报 no stage named，不会继续启动`) : scene === 34 ? t(`Public resolver tests sort different layers before applying patches. Within one CLI layer, an explicit dotted 0.6 beats broadcast 0.3 without conflict. An independent equal-rank disagreement between /models/a and /models/b raises DuplicatePatchError before application. A container env patch applies before its nested OMP_NUM_THREADS patch. No model runs`, `公开解析器测试先按层级排序。同一 CLI 层里，显式点式的 0.6 胜过广播的 0.3，且不冲突。独立的同 rank 分歧 /models/a 与 /models/b 在应用前抛出 DuplicatePatchError。容器 env 补丁先于嵌套的 OMP_NUM_THREADS 应用。不运行模型`) : scene === 26 ? t(`A separate public config test uses ${MODEL_PATH_PUBLIC_CONFIG_CLASS}. The YAML file sets model_path to ${MODEL_PATH_PUBLIC_FILE_VALUE} at layer ${MODEL_PATH_YAML_LAYER}; --model-path ${MODEL_PATH_PUBLIC_FLAG_VALUE} creates a CLI patch at layer ${MODEL_PATH_CLI_LAYER}. The resolver applies YAML first and CLI last, so model_path becomes ${MODEL_PATH_PUBLIC_FLAG_VALUE}. The public diff also lists name: ${MODEL_PATH_PUBLIC_FILE_VALUE} → ${MODEL_PATH_RESOLVED_NAME}, the display name derived from the path. No model runs`, `另一个公开配置测试使用 ${MODEL_PATH_PUBLIC_CONFIG_CLASS}。YAML 文件把 model_path 写成 ${MODEL_PATH_PUBLIC_FILE_VALUE}，位于第 ${MODEL_PATH_YAML_LAYER} 层；--model-path ${MODEL_PATH_PUBLIC_FLAG_VALUE} 生成第 ${MODEL_PATH_CLI_LAYER} 层的 CLI 补丁。解析器先应用 YAML、后应用 CLI，所以 model_path 变成 ${MODEL_PATH_PUBLIC_FLAG_VALUE}。公开差异还列出 name：${MODEL_PATH_PUBLIC_FILE_VALUE} → ${MODEL_PATH_RESOLVED_NAME}，它是由路径生成的显示名。没有运行模型`) : scene === 29 ? t(`Step 11's five remaining children are cleaned by group. Group 0 terminates and joins two children, then closes its channels. Group 1 repeats with three children. Parent cleanup follows both groups`, `第 11 步剩下的五个子进程按组清理。第 0 组先让两个子进程退出并等待，再关闭本组通道。第 1 组用同样顺序清理三个子进程。两组结束后才清理父资源`) : scene === 9 ? t(`A separate failed start raises ${FAILED_START_CLEANUP_ERROR} during cleanup. The runner ignores that second error, clears its saved way to reach the coordinator, closes the runtime directory, and rethrows the original ${FAILED_START_ORIGINAL_ERROR} startup error`, `另一次失败启动在清理时报 ${FAILED_START_CLEANUP_ERROR}。runner 忽略这个清理报错，清空保存的 coordinator 联系方式并关闭运行目录，再把原来的 ${FAILED_START_ORIGINAL_ERROR} 启动报错交给调用方`) : scene === 12 ? t('The public test starts gen@r0 then gen@r1, but shuts down gen@r1 then gen@r0. The follower stops before the leader whose weights it uses', '公开测试先启动 gen@r0、再启动 gen@r1，关闭时先停 gen@r1、再停 gen@r0。follower 先于自己所用权重的 leader 停止') : scene === 0 ? "Five GPU stages declare 94 percent of one card's memory budget" : scene === 1 ? t('config_cls selects the model class. Its defaults supply seven stages. One file change updates thinker memory from None (not set) to 0.78; rebuilding preserves next and process', 'config_cls 选择模型类，类的默认设置给出 7 个 stage。一项文件改动把 thinker 显存从 None（未设置）改成 0.78，重建保留 next 和 process') : scene === 2 ? t('The 7 stages run in 6 processes; talker_ar and code2wav share one', '7 个 stage 跑在 6 个进程里，talker_ar 和 code2wav 共用一个') : scene === 3 ? `${COLOCATED_GPU_PROCESS_COUNT} processes use GPU 0 and ${COLOCATED_CPU_PROCESS_COUNT} use only CPU` : scene === 4 ? 'A successful start spawns, waits, registers and marks started; a separate thinker death blocks the request route' : scene === 5 ? t('gen@r0 becomes ready, then gen@r1 marks it dead before the runner appends it to the ready list. wait_wave_ready() appends the group, finds the exit, and raises. Its finally block cancels the remaining wait without stopping the second process. Registration is not reached and started stays false', 'gen@r0 先就绪，随后 gen@r1 在 runner 把它加入就绪名单前，先把它标成已退出。wait_wave_ready() 加入这个组，发现退出并报错。finally 取消剩余等待，但不停止第二个进程。不会执行注册，started 保持 false') : scene === 6 ? t('gen@r0 becomes ready, then reports failure while gen@r1 is still starting. any_dead() stays false, but failure_summary() returns gen@r0 failed. wait_wave_ready() raises, cancels the other wait, and skips registration', 'gen@r0 先就绪，随后在 gen@r1 仍启动时报告失败。any_dead() 保持 false，但 failure_summary() 返回 gen@r0 failed。wait_wave_ready() 报错，取消另一个等待，不执行注册') : scene === 7 ? 'A failed start reaps five children, closes control and parent resources, then rethrows the original error' : scene === 8 ? t(`A separate failed start has one child alive after join(timeout=${FAILED_START_FIRST_JOIN_TIMEOUT_S}). The runner calls kill(), waits with join(timeout=${FAILED_START_SECOND_JOIN_TIMEOUT_S}), then closes the group's control channels. The second join can return without proving the child exited`, `另一次失败启动中，一个子进程在 join(timeout=${FAILED_START_FIRST_JOIN_TIMEOUT_S}) 后仍存活。runner 调用 kill()，再用 join(timeout=${FAILED_START_SECOND_JOIN_TIMEOUT_S}) 等待，随后关闭这组控制通道。第二次 join 返回也不能证明子进程退出`) : scene === 10 ? t('Weight sharing starts the first process, then the second. Both waves finish before stage registration and started = true', '共享权重先启动第一个进程，再启动第二个。两批都就绪后才注册 stage 并设 started = true') : scene === 11 ? t(`start(timeout=${startupTimeoutText}) passes ${startupTimeoutText} seconds to the leader's wait and the same ${startupTimeoutText} seconds to the follower's wait. The first wait does not reduce the second. These are test arguments, not measured durations`, `start(timeout=${startupTimeoutText}) 把 ${startupTimeoutText} 秒交给 leader 的等待，也把同样的 ${startupTimeoutText} 秒交给 follower 的等待。第一批不会扣减第二批。这些是测试参数，不是实测耗时`) : scene === 13 ? `${COLOCATED_REQUEST_EDGE_COUNT} hand-offs connect ${COLOCATED_STAGE_COUNT} stages in ${COLOCATED_PROCESS_COUNT} processes after started becomes true` : scene === 14 ? t('One deployment keeps seven stages and six processes. Removing image input prunes three request edges, then removing audio input prunes three more, leaving five. Text and sound output stay enabled', '部署仍有 7 个 stage 和 6 个进程。去掉图像输入少 3 条请求边，再去掉音频输入又少 3 条，最后剩 5 条；文本和声音输出不变') : scene === 15 ? t(`audio_encoder keeps input_features but _active changes from true to false. Its three hand-offs disappear, leaving ${COLOCATED_REQUEST_EDGE_COUNT - COLOCATED_PRUNED_AUDIO_EDGE_COUNT}. All ${COLOCATED_STAGE_COUNT} stages and ${COLOCATED_PROCESS_COUNT} processes stay deployed`, `audio_encoder 保留 input_features，但 _active 从 true 变为 false。它的 3 次交接消失，剩 ${COLOCATED_REQUEST_EDGE_COUNT - COLOCATED_PRUNED_AUDIO_EDGE_COUNT} 次；${COLOCATED_STAGE_COUNT} 个 stage 和 ${COLOCATED_PROCESS_COUNT} 个进程都不变`) : scene === 16 ? t(`audio_encoder keeps _active = true and input_features, but _skip changes from false to true. Its three hand-offs disappear, leaving ${COLOCATED_REQUEST_EDGE_COUNT - COLOCATED_PRUNED_AUDIO_EDGE_COUNT}. All ${COLOCATED_STAGE_COUNT} stages and ${COLOCATED_PROCESS_COUNT} processes stay deployed`, `audio_encoder 保持 _active = true 和 input_features，但 _skip 从 false 变为 true。它的 3 次交接消失，剩 ${COLOCATED_REQUEST_EDGE_COUNT - COLOCATED_PRUNED_AUDIO_EDGE_COUNT} 次；${COLOCATED_STAGE_COUNT} 个 stage 和 ${COLOCATED_PROCESS_COUNT} 个进程都不变`) : scene === 17 ? t('Four independent public cases select thinker wait lists. Audio input requires preprocessing and audio_encoder. With _active unset, missing audio leaves preprocessing alone; _active = false and _skip = true do too', '四个独立公开例选择 thinker 的等待名单。有音频输入时需要 preprocessing 和 audio_encoder；未设 _active 时，缺音频只留下 preprocessing，_active = false 和 _skip = true 也一样') : scene === 18 ? t('A separate direct encoder call selects the result saved in the request. It skips cache lookup and the model, then saves that result in two result lists', '另起一次直接 encoder 调用，选用请求里保存的结果。它不查缓存、不调用模型，把结果保存到两份结果名单里') : scene === 19 ? t(`The model owns thinker's route to ${INTERNAL_NEXT_VALUE}. YAML next: ${INTERNAL_NEXT_VALUE} names a real field, but gate 1 refuses it as internal. Gates 2 and 3 are not reached, so no patch forms`, `模型持有 thinker 到 ${INTERNAL_NEXT_VALUE} 的路线。YAML 的 next: ${INTERNAL_NEXT_VALUE} 字段存在，第一关却以内部字段为由拒绝。第二、三关不会走到，补丁不会生成`) : scene === 20 ? t('The file gets load-time checks, then explicit factory kwargs get a signature check; placement values are injected only when declared', '文件先做加载检查，显式 factory kwargs 再检查签名；placement 值只在声明时注入') : scene === 21 ? t(`factory.gpu_id: ${FACTORY_GPU_ID} passes two file checks, but configuration validation refuses the placement-owned name before the worker. Removing that line lets placement inject gpu_id = ${PLACEMENT_GPU_ID} into the declared factory parameter`, `factory.gpu_id: ${FACTORY_GPU_ID} 通过前两关，配置校验却在 worker 前拒绝这个 placement 持有的名字。删掉该行后，placement 向工厂声明的参数注入 gpu_id = ${PLACEMENT_GPU_ID}`) : scene === 22 ? t(`A factory accepting only model_path is refused with gpu = ${MISSING_GPU_ID_TEST_GPU_ID} because placement cannot deliver gpu_id. With gpu = None, argument resolution returns model_path = ${MISSING_GPU_ID_MODEL_PATH} and leaves gpu_id absent`, `只接受 model_path 的工厂在 gpu = ${MISSING_GPU_ID_TEST_GPU_ID} 时被拒，因为 placement 无法交付 gpu_id。gpu = None 时，参数解析返回 model_path = ${MISSING_GPU_ID_MODEL_PATH}，不包含 gpu_id`) : scene === 23 ? t('The author supplies disable_cuda_graph and the file adds mem_fraction_static. Gate 3 accepts the outer server_args_overrides name, then the factory receives both entries in one mapping', '作者提供 disable_cuda_graph，文件加入 mem_fraction_static。第三关接受外层 server_args_overrides 名称，工厂随后在同一映射里收到两项') : scene === 24 ? t(`tp_size: ${TP_SIZE_FLOAT_TEXT} passes field lookup, but gate 2 rejects the file's float type. No coerced value returns, so gate 3 and the factory are not reached`, `tp_size: ${TP_SIZE_FLOAT_TEXT} 通过字段检查，第二关拒绝文件里的 float 类型。没有转换后的值返回，第三关和工厂都不会走到`) : scene === 25 ? t(`factory.${UNKNOWN_FACTORY_KEY}: ${UNKNOWN_FACTORY_VALUE} passes the file checks and reaches gate 3. The thinker factory rejects the unknown parameter before _invoke() can call it`, `factory.${UNKNOWN_FACTORY_KEY}: ${UNKNOWN_FACTORY_VALUE} 通过文件检查并到达第三关。thinker 工厂在 _invoke() 调用前拒绝这个未声明参数`) : 'The file passes load-time checks, then explicit factory kwargs get a signature check; placement values are injected only when declared'}>
      {#if scene === 0}
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={phone ? 40 : 16} />
      <text data-request-r="deployment" x={phone ? 16 : 35} y={phone ? 18 : 30} class="rowlabel">{t(phone ? 'R · review Ch.19 Step 3' : 'R deployment · review first book, Ch.19 Step 3', phone ? 'R · 复习 Ch.19 Step 3' : 'R 的部署 · 复习第 1 本 Ch.19 Step 3')}</text>
      <text x={phone ? 16 : 35} y={phone ? 36 : 50} class="tag">{t(phone ? 'config file = startup list' : 'config file = the program’s startup list', '配置文件 = 程序启动时读的清单')}</text>
      <rect x={phone ? 12 : 25} y={phone ? 46 : 64} width={phone ? 164 : 350} height={phone ? 168 : 200} rx="10" fill="var(--bg)" stroke="var(--line)" />
      {#if phone}
        <text x="20" y="64" class="mono">gpu_memory_fraction</text>
        <text x="20" y="82" class="tag">{t('memory share', '显存占比')}</text>
      {:else}
        <text x="35" y="82" class="tag">gpu_memory_fraction = {t('memory share', '显存占比')}</text>
      {/if}
      {#each COLOCATED_STAGE_SHARES as stage, i}
        {#if phase > i}
          <text x={phone ? 20 : 35} y={rowY(i) + 13} class="mono">{stage.name}</text>
          <text x={phone ? 168 : 365} y={rowY(i) + 13} text-anchor="end" class="mono strong">{stage.percent / 100} = {stage.percent}%</text>
        {/if}
      {/each}
      <text x={gridX + cell * 5} y={phone ? 62 : 35} text-anchor="middle" class="rowlabel">{t(phone ? 'one GPU' : 'one GPU · memory budget', phone ? '一块 GPU' : '一块 GPU · 显存预算')}</text>
      <text x={gridX + cell * 5} y={phone ? 78 : 58} text-anchor="middle" class="legend">{t(phone ? '100 squares' : '100 squares · 1% each · five shares together', phone ? '100 格' : '100 格 · 每格 1% · 五项合起来')}</text>
      {#if phone}<text x={gridX + cell * 5} y="92" text-anchor="middle" class="legend">{t('1% each · 5 shares', '每格 1% · 共 5 项')}</text>{/if}
      {#each cells as square, i}
        <rect data-budget-cell data-assigned={square.assigned} x={gridX + (i % 10) * cell} y={gridY + Math.floor(i / 10) * cell} width={cell - 2} height={cell - 2} rx="2"
          fill={square.assigned ? 'var(--accent)' : 'white'} stroke={square.assigned ? 'var(--accent)' : 'var(--faint)'} />
      {/each}
      {#if phase >= 5}
        <text x={phone ? W / 2 : gridX + cell * 5} y={phone ? 234 : 322} text-anchor="middle" class="legend strong">2 + 2 + 78 + 10 + 2 = {COLOCATED_USED_PERCENT}%</text>
      {/if}
      {#if phase >= 6}
        <rect x={phone ? 55 : gridX} y={phone ? 252 : 340} width="12" height="12" rx="2" fill="var(--accent)" />
        <text x={phone ? 73 : gridX + 18} y={phone ? 262 : 350} class="tag strong">{t(`assigned: ${COLOCATED_USED_PERCENT}%`, `已分：${COLOCATED_USED_PERCENT}%`)}</text>
        <rect x={phone ? 175 : gridX + cell * 5 + 12} y={phone ? 252 : 340} width="12" height="12" rx="2" fill="white" stroke="var(--faint)" />
        <text x={phone ? 193 : gridX + cell * 5 + 30} y={phone ? 262 : 350} class="tag strong">{t(`unassigned: ${COLOCATED_FREE_PERCENT}%`, `未分：${COLOCATED_FREE_PERCENT}%`)}</text>
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Unassigned in this file, not measured free memory.', '配置文件未分配，不代表实际空闲。')}</text>
      {:else if scene === 1}
      <defs>
        <marker id="resolution-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 z" fill="var(--muted)" />
        </marker>
      </defs>
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={phone ? 14 : 16} />
      <text data-request-r="config" x={phone ? 12 : 20} y={phone ? 22 : 24} class="rowlabel">{t(phone ? 'R config · Step 1 file → defaults' : 'R config · same file as Step 1 · class defaults + file changes', phone ? 'R 的配置 · 第 1 步文件 → 默认设置' : 'R 的配置 · 接着第 1 步的同一份文件 · 模型默认设置 + 文件改动')}</text>
      <rect data-resolution-legend="current" x={phone ? 12 : 20} y={phone ? 34 : 36} width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 30 : 38} y={phone ? 43 : 45} class="tag">{t('blue = current change', '蓝色 = 本相改动')}</text>
      <text x={phone ? 12 : 230} y={phone ? 62 : 45} class="tag">{t('class defaults = model’s starting settings', 'class defaults = 模型给的初始设置')}</text>
      {#if !phone}
        <g data-resolution-file>
          <rect x="20" y="64" width="240" height="166" rx="10" fill="var(--bg)" stroke={phase === 0 || phase === 3 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 0 || phase === 3 ? 2 : 1} />
          <text x="32" y="84" class="rowlabel">{t('CONFIG FILE', '配置文件')}</text>
          <text x="32" y="106" class="tag">{t('config_cls = model class name', 'config_cls = 模型类名')}</text>
          <text x="32" y="128" class="mono">{QWEN_CONFIG_CLASS_NAME.replace('PipelineConfig', '')}</text>
          <text x="32" y="148" class="mono">PipelineConfig</text>
          {#if phase >= 3}
            <rect x="28" y="160" width="224" height="58" rx="7" fill="var(--accent-soft)" />
            <g data-resolution-patch data-patch-path={QWEN_CONFIG_THINKER_PATCH.path}>
              <text x="36" y="178" class="tag strong">{t('one file change = a patch', '一项文件改动 = 一个 patch')}</text>
              <text x="36" y="198" class="mono">stages.thinker:</text>
              <text x="48" y="214" class="mono">gpu_memory_fraction: {QWEN_CONFIG_THINKER_PATCH.after}</text>
            </g>
          {:else}
            <text x="32" y="184" class="tag">{t('File change: not read yet', '文件改动：尚未读取')}</text>
          {/if}
        </g>
        <line x1="260" y1="146" x2="292" y2="146" stroke="var(--muted)" marker-end="url(#resolution-arrow)" />
        <g data-resolution-defaults data-default-stage-count={phase >= 2 ? COLOCATED_STAGE_COUNT : 0} data-default-budget="None">
          <rect x="300" y="64" width="400" height="166" rx="10" fill="var(--bg)" stroke={phase === 1 || phase === 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 || phase === 2 ? 2 : 1} />
          <text x="312" y="84" class="rowlabel">{t('MODEL CLASS · STARTING SETTINGS', '模型类 · 初始设置')}</text>
          {#if phase === 0}
            <text x="312" y="110" class="tag">{t('not selected yet', '尚未选中')}</text>
          {:else}
            <text data-resolution-registry="selected" x="312" y="106" class="tag strong">{phase === 1 ? t('class found', '找到类') : t('starting settings made', '初始设置已生成')}</text>
          {/if}
          {#if phase >= 2}
            <text x="312" y="130" class="mono">preprocessing · image_encoder · audio_encoder</text>
            <text x="312" y="152" class="mono">thinker · decode · talker_ar · code2wav</text>
            <text x="312" y="176" class="mono">thinker.next = {QWEN_CONFIG_DEFAULT_PRESERVED.thinkerNext}</text>
            <text x="312" y="198" class="mono">code2wav.process = {QWEN_CONFIG_DEFAULT_PRESERVED.codecProcess}</text>
            <text x="312" y="218" class="mono">thinker budget = None ({t('not set', '未设置')})</text>
          {/if}
        </g>
        {#if phase >= 4}
          <line x1="500" y1="230" x2="500" y2="246" stroke="var(--muted)" marker-end="url(#resolution-arrow)" />
          <g data-resolution-resolved data-resolved-stage-count={COLOCATED_STAGE_COUNT} data-resolved-budget={QWEN_CONFIG_THINKER_PATCH.after} data-preserved-next={QWEN_CONFIG_DEFAULT_PRESERVED.thinkerNext} data-preserved-process={QWEN_CONFIG_DEFAULT_PRESERVED.codecProcess} data-resolution-validation={phase >= 5 ? 'checked' : 'not-yet'}>
            <rect x="20" y="250" width="680" height="94" rx="10" fill="var(--bg)" stroke="var(--accent)" stroke-width="2" />
            <text x="36" y="272" class="rowlabel">{phase >= 5 ? t('RESOLVED CONFIG · rebuilt + checked', '解析后的配置 · 重建并检查') : t('RESOLVED CONFIG · apply the file change', '解析后的配置 · 应用文件改动')}
</text>
            <text x="36" y="296" class="mono">{COLOCATED_STAGE_COUNT} {t('stages kept', '个 stage 保留')}</text>
            <text x="36" y="320" class="mono">thinker.next = {QWEN_CONFIG_DEFAULT_PRESERVED.thinkerNext}</text>
            <text x="380" y="296" class="mono strong">thinker budget: None → {QWEN_CONFIG_THINKER_PATCH.after}</text>
            <text x="380" y="320" class="mono">code2wav.process = {QWEN_CONFIG_DEFAULT_PRESERVED.codecProcess}</text>
          </g>
        {:else}
          <rect x="20" y="250" width="680" height="94" rx="10" fill="var(--bg)" stroke="var(--faint)" stroke-dasharray="4 3" />
          <text x="360" y="302" text-anchor="middle" class="tag">{t('resolved config: not formed yet', '解析后的配置：尚未形成')}</text>
        {/if}
      {:else}
        <g data-resolution-file>
          <rect x="12" y="76" width="276" height="140" rx="10" fill="var(--bg)" stroke={phase === 0 || phase === 3 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 0 || phase === 3 ? 2 : 1} />
          <text x="24" y="96" class="rowlabel">{t('CONFIG FILE', '配置文件')}</text>
          <text x="24" y="116" class="tag">config_cls = {t('model class name', '模型类名')}</text>
          <text x="24" y="136" class="mono">{QWEN_CONFIG_CLASS_NAME.replace('PipelineConfig', '')}</text>
          <text x="24" y="154" class="mono">PipelineConfig</text>
          {#if phase >= 3}
            <g data-resolution-patch data-patch-path={QWEN_CONFIG_THINKER_PATCH.path}>
              <text x="24" y="176" class="tag strong">{t('one file change = a patch', '一项文件改动 = 一个 patch')}</text>
              <text x="24" y="194" class="mono">stages.thinker:</text>
              <text x="36" y="210" class="mono">gpu_memory_fraction: {QWEN_CONFIG_THINKER_PATCH.after}</text>
            </g>
          {:else}
            <text x="24" y="184" class="tag">{t('File change: not read yet', '文件改动：尚未读取')}</text>
          {/if}
        </g>
        <line x1="150" y1="216" x2="150" y2="236" stroke="var(--muted)" marker-end="url(#resolution-arrow)" />
        <g data-resolution-defaults data-default-stage-count={phase >= 2 ? COLOCATED_STAGE_COUNT : 0} data-default-budget="None">
          <rect x="12" y="240" width="276" height="178" rx="10" fill="var(--bg)" stroke={phase === 1 || phase === 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 || phase === 2 ? 2 : 1} />
          <text x="24" y="262" class="rowlabel">{t('MODEL CLASS · DEFAULTS', '模型类 · 默认设置')}</text>
          {#if phase === 0}
            <text x="24" y="286" class="tag">{t('not selected yet', '尚未选中')}</text>
          {:else}
            <text data-resolution-registry="selected" x="24" y="284" class="tag strong">{phase === 1 ? t('class found', '找到类') : t('starting settings made', '初始设置已生成')}</text>
          {/if}
          {#if phase >= 2}
            <text x="24" y="306" class="mono">preprocessing · image_encoder</text>
            <text x="24" y="326" class="mono">audio_encoder · thinker · decode</text>
            <text x="24" y="346" class="mono">talker_ar · code2wav</text>
            <text x="24" y="370" class="mono">thinker.next = {QWEN_CONFIG_DEFAULT_PRESERVED.thinkerNext}</text>
            <text x="24" y="390" class="mono">code2wav.process = {QWEN_CONFIG_DEFAULT_PRESERVED.codecProcess}</text>
            <text x="24" y="410" class="mono">thinker budget = None ({t('not set', '未设置')})</text>
          {/if}
        </g>
        {#if phase >= 4}
          <line x1="150" y1="418" x2="150" y2="442" stroke="var(--muted)" marker-end="url(#resolution-arrow)" />
          <g data-resolution-resolved data-resolved-stage-count={COLOCATED_STAGE_COUNT} data-resolved-budget={QWEN_CONFIG_THINKER_PATCH.after} data-preserved-next={QWEN_CONFIG_DEFAULT_PRESERVED.thinkerNext} data-preserved-process={QWEN_CONFIG_DEFAULT_PRESERVED.codecProcess} data-resolution-validation={phase >= 5 ? 'checked' : 'not-yet'}>
            <rect x="12" y="446" width="276" height="150" rx="10" fill="var(--bg)" stroke="var(--accent)" stroke-width="2" />
            <text x="24" y="468" class="rowlabel">{phase >= 5 ? t('RESOLVED · rebuilt + checked', '解析完成 · 重建并检查') : t('RESOLVED · apply the change', '解析配置 · 应用改动')}</text>
            <text x="24" y="492" class="mono">{COLOCATED_STAGE_COUNT} {t('stages kept', '个 stage 保留')}</text>
            <text x="24" y="516" class="mono strong">thinker budget: None → {QWEN_CONFIG_THINKER_PATCH.after}</text>
            <text x="24" y="540" class="mono">thinker.next = {QWEN_CONFIG_DEFAULT_PRESERVED.thinkerNext}</text>
            <text x="24" y="564" class="mono">code2wav.process = {QWEN_CONFIG_DEFAULT_PRESERVED.codecProcess}</text>
            <text x="24" y="586" class="tag">{t('the route and shared process stay', '路线和共用进程保留')}</text>
          </g>
        {:else}
          <rect x="12" y="446" width="276" height="150" rx="10" fill="var(--bg)" stroke="var(--faint)" stroke-dasharray="4 3" />
          <text x="150" y="526" text-anchor="middle" class="tag">{t('resolved config: not formed yet', '解析后的配置：尚未形成')}</text>
        {/if}
      {/if}
      {#if phase >= 5}
        <text data-resolution-question x={W / 2} y={phone ? 626 : 366} text-anchor="middle" class="legend strong">{t('Next: can the file add a stage?', '下一步：文件能新增 stage 吗？')}</text>
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'One file change; model loading not drawn.' : 'This picture follows one file change; other file patches and model loading are not drawn.', '只跟踪一项文件改动；其他文件补丁和模型加载不画。')}</text>
      {:else if scene === 30}
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={16} />
      <text x={phone ? 16 : 20} y={phone ? 24 : 26} class="rowlabel">{t(phone ? 'QWEN CONFIG EXAMPLE' : 'QWEN CONFIG EXAMPLE · no model run', phone ? 'Qwen 配置例' : 'Qwen 配置例 · 不运行模型')}</text>
      <text x={phone ? 16 : 20} y={phone ? 44 : 46} class="tag">{t(phone ? 'no model run · stages: existing stages only' : 'stages: changes existing stages; it cannot add one', phone ? '不运行模型 · stages: 只能改已有 stage' : 'stages: 只能改已有 stage，不能新增')}</text>
      {#if !phone}
        <g data-unknown-stage-known data-match-count={phase >= 1 ? QWEN_UNKNOWN_STAGE_MATCH_COUNT : null}>
          <rect x="16" y="66" width="300" height="190" rx="10" fill="var(--bg)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 ? 2 : 1} />
          <text x="28" y="88" class="rowlabel">{t(`MODEL CLASS · ${COLOCATED_STAGE_COUNT} KNOWN STAGES`, `模型类 · ${COLOCATED_STAGE_COUNT} 个已有 stage`)}</text>
          {#each QWEN_CLASS_STAGE_NAMES as name, i}
            <text x={28 + (i % 2) * 142} y={116 + Math.floor(i / 2) * 26} class="mono">{name}</text>
          {/each}
          {#if phase >= 1}
            <text data-unknown-stage-match x="28" y="230" class="tag strong">{QWEN_UNKNOWN_STAGE_NAME}: {QWEN_UNKNOWN_STAGE_MATCH_COUNT} / {COLOCATED_STAGE_COUNT} {t('names match', '个名字匹配')}</text>
          {:else}
            <text x="28" y="230" class="tag">{t('thinker is one of the seven', 'thinker 是这七个之一')}</text>
          {/if}
        </g>
        <g data-unknown-stage-entry data-state={phase >= 2 ? 'refused' : phase === 1 ? 'checking' : 'input'}>
          <rect x="340" y="66" width="364" height="190" rx="10" fill="var(--bg)" stroke={phase >= 2 ? 'var(--eos)' : phase === 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 || phase >= 2 ? 2 : 1} />
          <text x="352" y="88" class="rowlabel">{t('CONFIG FILE INPUT', '配置文件输入')}</text>
          <text x="352" y="112" class="mono">config_cls = {QWEN_CONFIG_CLASS_NAME.replace('PipelineConfig', '')}</text>
          <text x="352" y="132" class="mono">PipelineConfig</text>
          <text x="352" y="154" class="mono">model_path: {QWEN_UNKNOWN_STAGE_MODEL_PATH}</text>
          <text x="352" y="178" class="mono">stages:</text>
          <text x="364" y="202" class="mono strong" fill={phase >= 1 ? 'var(--eos)' : null}>{QWEN_UNKNOWN_STAGE_NAME}:</text>
          <text x="376" y="226" class="mono">gpu_memory_fraction: {QWEN_UNKNOWN_STAGE_FRACTION}</text>
        </g>
        <g data-unknown-stage-check data-state={phase >= 2 ? 'refused' : phase === 1 ? 'checking' : 'pending'}>
          <rect x="16" y="276" width="688" height="92" rx="10" fill="var(--bg)" stroke={phase >= 2 ? 'var(--eos)' : phase === 1 ? 'var(--accent)' : 'var(--faint)'} stroke-width={phase === 1 || phase >= 2 ? 2 : 1} stroke-dasharray={phase >= 1 ? null : '4 3'} />
          {#if phase === 0}
            <text x="360" y="324" text-anchor="middle" class="tag">{t('name check: not run yet', '名字检查：尚未运行')}</text>
          {:else if phase === 1}
            <text x="28" y="302" class="rowlabel">{t('PROGRAM · CHECK THE STAGE NAME', '程序 · 检查 stage 名字')}</text>
            <text x="28" y="330" class="tag strong">{t(`Is ${QWEN_UNKNOWN_STAGE_NAME} in the model’s list?`, `${QWEN_UNKNOWN_STAGE_NAME} 在模型名单里吗？`)}</text>
            <text x="28" y="352" class="tag">{t('the name must match before settings can change', '名字先匹配，设置才能改变')}</text>
          {:else}
            <text x="28" y="298" class="mono strong" fill="var(--eos)">{QWEN_UNKNOWN_STAGE_ERROR}</text>
            <text data-unknown-stage-patch-count={QWEN_UNKNOWN_STAGE_PATCH_COUNT} x="28" y="324" class="tag strong">{QWEN_UNKNOWN_STAGE_PATCH_COUNT} {t('patches from this entry · settings not changed', '个补丁来自这一项 · 设置没有改变')}</text>
            <text x="28" y="348" class="tag">{phase >= 3 ? t('startup not reached · no new stage', '不会继续启动 · 没有新增 stage') : t('this entry cannot change settings', '这一项不能改变设置')}</text>
          {/if}
        </g>
        {#if phase >= 3}
          <text data-unknown-stage-next x="360" y="388" text-anchor="middle" class="legend strong">{t('Next: what if the command supplies a model path?', '下一步：命令行再给一个模型路径会怎样？')}</text>
        {/if}
      {:else}
        <g data-unknown-stage-known data-match-count={phase >= 1 ? QWEN_UNKNOWN_STAGE_MATCH_COUNT : null}>
          <rect x="12" y="60" width="276" height="176" rx="10" fill="var(--bg)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 ? 2 : 1} />
          <text x="24" y="82" class="rowlabel">{t(`MODEL CLASS · ${COLOCATED_STAGE_COUNT} STAGES`, `模型类 · ${COLOCATED_STAGE_COUNT} 个 stage`)}</text>
          {#each QWEN_CLASS_STAGE_NAMES as name, i}
            <text x={24 + (i % 2) * 132} y={108 + Math.floor(i / 2) * 25} class="mono">{name}</text>
          {/each}
          {#if phase >= 1}
            <text data-unknown-stage-match x="24" y="214" class="tag strong">{QWEN_UNKNOWN_STAGE_NAME}: {QWEN_UNKNOWN_STAGE_MATCH_COUNT} / {COLOCATED_STAGE_COUNT}</text>
          {:else}
            <text x="24" y="214" class="tag">{t('thinker is in this list', 'thinker 在这份名单里')}</text>
          {/if}
        </g>
        <g data-unknown-stage-entry data-state={phase >= 2 ? 'refused' : phase === 1 ? 'checking' : 'input'}>
          <rect x="12" y="252" width="276" height="164" rx="10" fill="var(--bg)" stroke={phase >= 2 ? 'var(--eos)' : phase === 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 || phase >= 2 ? 2 : 1} />
          <text x="24" y="274" class="rowlabel">{t('CONFIG FILE INPUT', '配置文件输入')}</text>
          <text x="24" y="296" class="mono">config_cls = {QWEN_CONFIG_CLASS_NAME.replace('PipelineConfig', '')}</text>
          <text x="24" y="316" class="mono">PipelineConfig</text>
          <text x="24" y="338" class="mono">model_path: {QWEN_UNKNOWN_STAGE_MODEL_PATH}</text>
          <text x="24" y="360" class="mono">stages:</text>
          <text x="36" y="382" class="mono strong" fill={phase >= 1 ? 'var(--eos)' : null}>{QWEN_UNKNOWN_STAGE_NAME}:</text>
          <text x="48" y="404" class="mono">gpu_memory_fraction: {QWEN_UNKNOWN_STAGE_FRACTION}</text>
        </g>
        <g data-unknown-stage-check data-state={phase >= 2 ? 'refused' : phase === 1 ? 'checking' : 'pending'}>
          <rect x="12" y="424" width="276" height="138" rx="10" fill="var(--bg)" stroke={phase >= 2 ? 'var(--eos)' : phase === 1 ? 'var(--accent)' : 'var(--faint)'} stroke-width={phase === 1 || phase >= 2 ? 2 : 1} stroke-dasharray={phase >= 1 ? null : '4 3'} />
          {#if phase === 0}
            <text x="150" y="500" text-anchor="middle" class="tag">{t('name check: not run yet', '名字检查：尚未运行')}</text>
          {:else if phase === 1}
            <text x="24" y="450" class="rowlabel">{t('PROGRAM · NAME CHECK', '程序 · 名字检查')}</text>
            <text x="24" y="478" class="tag strong">{t(`Is ${QWEN_UNKNOWN_STAGE_NAME} in the list?`, `${QWEN_UNKNOWN_STAGE_NAME} 在名单里吗？`)}</text>
            <text x="24" y="504" class="tag">{t('the name must match first', '名字必须先匹配')}</text>
            <text x="24" y="528" class="tag">{t('then settings can change', '设置随后才能改变')}</text>
          {:else}
            <text x="24" y="450" class="mono strong" fill="var(--eos)">stages.{QWEN_UNKNOWN_STAGE_NAME}</text>
            <text data-unknown-stage-error x="24" y="476" class="tag strong" fill="var(--eos)">no stage named '{QWEN_UNKNOWN_STAGE_NAME}'</text>
            <text data-unknown-stage-patch-count={QWEN_UNKNOWN_STAGE_PATCH_COUNT} x="24" y="502" class="tag">{QWEN_UNKNOWN_STAGE_PATCH_COUNT} {t('patches from this entry', '个补丁来自这一项')}</text>
            <text x="24" y="526" class="tag">{phase >= 3 ? t('startup not reached · no new stage', '不会继续启动 · 没有新增 stage') : t('settings not changed', '设置没有改变')}</text>
            {#if phase < 3}<text x="24" y="550" class="tag">{t('this entry cannot apply', '这一项不能生效')}</text>{/if}
          {/if}
        </g>
        {#if phase >= 3}
          <text data-unknown-stage-next x="150" y="586" text-anchor="middle" class="legend strong">{t('Next: the command supplies', '下一步：命令行提供')}</text>
          <text x="150" y="606" text-anchor="middle" class="legend strong">{t('a model path; what wins?', '模型路径，哪个值胜出？')}</text>
        {/if}
      {/if}
      {:else if scene === 26}
      <defs>
        <marker id="model-path-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 z" fill="var(--muted)" />
        </marker>
      </defs>
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={phone ? 66 : 16} />
      <text x={phone ? 12 : 20} y={phone ? 20 : 24} class="rowlabel">{t(phone ? `PUBLIC TEST · ${MODEL_PATH_PUBLIC_CONFIG_CLASS}` : `SEPARATE PUBLIC CONFIG TEST · ${MODEL_PATH_PUBLIC_CONFIG_CLASS} · no model run`, phone ? `公开测试 · ${MODEL_PATH_PUBLIC_CONFIG_CLASS}` : `另一个公开配置测试 · ${MODEL_PATH_PUBLIC_CONFIG_CLASS} · 不运行模型`)}</text>
      {#if phone}
        <text x="12" y="40" class="tag">{t('another model’s config class · no model run', '另一个模型的配置类 · 不运行模型')}</text>
        <rect data-model-path-legend="current" x="12" y="50" width="9" height="9" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="27" y="58" class="tag">{t('blue = current change', '蓝色 = 本相改动')}</text>
        <text x="166" y="58" class="tag">{t('layer: higher wins', '层级：大的优先')}</text>
      {:else}
        <text x="20" y="46" class="tag">{t('layer = source rank · higher number wins', 'layer = 来源层级 · 数字大的优先')}</text>
        <rect data-model-path-legend="current" x="500" y="37" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="516" y="46" class="tag">{t('blue = current change', '蓝色 = 本相改动')}</text>
      {/if}

      <g data-model-path-file data-layer={phase >= 1 ? MODEL_PATH_YAML_LAYER : null} transform={`translate(${phone ? 12 : 20} ${phone ? 82 : 64})`}>
        <rect width={phone ? 276 : 300} height="100" rx="10" fill="var(--bg)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 ? 2 : 1} />
        <text x="12" y="20" class="rowlabel">YAML FILE</text>
        <text x={phone ? 264 : 288} y="20" text-anchor="end" class="tag">{t('no stages: entries', '没有 stages: 项')}</text>
        <text x="12" y="46" class="mono">model_path: {MODEL_PATH_PUBLIC_FILE_VALUE}</text>
        {#if phase >= 1}
          <text data-model-path-file-patch x="12" y="76" class="tag strong">YAML_FILE patch · layer {MODEL_PATH_YAML_LAYER}{phase >= 4 ? t(' → superseded', ' → 被覆盖') : ''}</text>
        {:else}
          <text x="12" y="76" class="tag">{t('patch not formed yet', '补丁尚未形成')}</text>
        {/if}
      </g>

      <g data-model-path-cli data-layer={phase >= 2 ? MODEL_PATH_CLI_LAYER : null} transform={`translate(${phone ? 12 : 400} ${phone ? 202 : 64})`}>
        <rect width={phone ? 276 : 300} height="100" rx="10" fill="var(--bg)" stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 2 ? 2 : 1} />
        <text x="12" y="20" class="rowlabel">{t('COMMAND LINE', '命令行')}</text>
        <text x="12" y="46" class="mono">--model-path {MODEL_PATH_PUBLIC_FLAG_VALUE}</text>
        {#if phase >= 2}
          <text data-model-path-cli-patch x="12" y="76" class="tag strong">CLI_FLAG patch · layer {MODEL_PATH_CLI_LAYER}{phase >= 4 ? t(' → winner', ' → 胜出') : ''}</text>
        {:else}
          <text x="12" y="76" class="tag">{t('patch not formed yet', '补丁尚未形成')}</text>
        {/if}
      </g>

      {#if !phone && phase >= 3}
        <line x1="170" y1="164" x2="170" y2="186" stroke="var(--muted)" marker-end="url(#model-path-arrow)" />
        <line x1="550" y1="164" x2="550" y2="186" stroke="var(--muted)" marker-end="url(#model-path-arrow)" />
      {/if}
      <g data-model-path-resolver data-order={phase >= 3 ? `${MODEL_PATH_YAML_LAYER}→${MODEL_PATH_CLI_LAYER}` : null} transform={`translate(${phone ? 12 : 20} ${phone ? 324 : 190})`}>
        <rect width={phone ? 276 : 680} height={phone ? 96 : 70} rx="10" fill="var(--bg)" stroke={phase === 3 ? 'var(--accent)' : phase >= 3 ? 'var(--line)' : 'var(--faint)'} stroke-width={phase === 3 ? 2 : 1} stroke-dasharray={phase >= 3 ? null : '4 3'} />
        {#if phase >= 3}
          <text x="12" y="22" class="rowlabel">{t('RESOLVER · weakest first', '解析器 · 弱的先应用')}</text>
          <text x="12" y="50" class="mono strong">{MODEL_PATH_YAML_LAYER} YAML → {MODEL_PATH_CLI_LAYER} CLI</text>
          <text x={phone ? 12 : 330} y={phone ? 76 : 50} class="tag">{MODEL_PATH_CLI_LAYER} &gt; {MODEL_PATH_YAML_LAYER}, {t('so CLI applies last', '所以 CLI 后应用')}</text>
        {:else}
          <text x={phone ? 138 : 340} y="42" text-anchor="middle" class="tag">{t('resolver: not reached yet', '解析器：尚未走到')}</text>
        {/if}
      </g>

      <g data-model-path-resolved data-value={phase >= 4 ? MODEL_PATH_PUBLIC_FLAG_VALUE : null} data-diff={phase >= 5 ? 'config resolve --show diff' : null} transform={`translate(${phone ? 12 : 20} ${phone ? 444 : 274})`}>
        <rect width={phone ? 276 : 680} height={phone ? 160 : 86} rx="10" fill="var(--bg)" stroke={phase >= 4 ? 'var(--accent)' : 'var(--faint)'} stroke-width={phase >= 4 ? 2 : 1} stroke-dasharray={phase >= 4 ? null : '4 3'} />
        {#if phase >= 4}
          <text x="12" y="20" class="rowlabel">{phase >= 5 ? t('PUBLIC DIFF · config resolve --show diff', '公开差异 · config resolve --show diff') : t('RESOLVED model_path', '解析后的 model_path')}</text>
          <text x="12" y={phone ? 48 : 46} class="mono strong" fill={phase === 4 ? 'var(--accent)' : null}>model_path: {MODEL_PATH_PUBLIC_FILE_VALUE} → {MODEL_PATH_PUBLIC_FLAG_VALUE}</text>
          <text x={phone ? 12 : 410} y={phone ? 70 : 46} class="tag">{t('CLI wins', 'CLI 胜出')}</text>
          {#if phase >= 5}
            <text data-model-path-name x="12" y={phone ? 100 : 72} class="mono strong" fill="var(--accent)">name: {MODEL_PATH_PUBLIC_FILE_VALUE} → {MODEL_PATH_RESOLVED_NAME}</text>
            <text x={phone ? 12 : 410} y={phone ? 122 : 72} class="tag">{t('name = display name derived from path', 'name = 由路径生成的显示名')}</text>
          {/if}
        {:else}
          <text x={phone ? 138 : 340} y="44" text-anchor="middle" class="tag">{t('resolved config: not formed yet', '解析后的配置：尚未形成')}</text>
        {/if}
      </g>
      {#if phase >= 5}
        <text data-model-path-next x={W / 2} y={phone ? 632 : 382} text-anchor="middle" class="legend strong">{t(phone ? 'Next: swap the input order' : 'Next: swap the input order · does the winner change?', phone ? '下一步：交换输入顺序' : '下一步：交换输入顺序 · 结果会变吗？')}</text>
        {#if phone}<text x={W / 2} y="652" text-anchor="middle" class="legend strong">{t('Does the winner change?', '结果会变吗？')}</text>{/if}
      {/if}
      {:else if scene === 34}
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={phone ? 14 : 16} />
      <text x={phone ? 12 : 20} y={phone ? 20 : 24} class="rowlabel">{t(phone ? 'PUBLIC RESOLVER TESTS' : 'PUBLIC RESOLVER TESTS · different layers, then one layer', phone ? '公开解析器测试' : '公开解析器测试 · 先看不同层，再看同一层')}</text>
      {#if (phase >= 1 && phase <= 2) || (phase >= 5 && phase <= 6) || ((phase >= 8 && phase <= 9) || (phase >= 11 && phase <= 12))}
        <rect x={phone ? 12 : 20} y={phone ? 32 : 36} width="10" height="10" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x={phone ? 28 : 36} y={phone ? 41 : 45} class="tag">{phase <= 2 ? t('orange = current sort', '橙色 = 本相排序') : t('orange = current precedence', '橙色 = 本相优先级')}</text>
      {:else if phase === 10}
        <rect x={phone ? 12 : 20} y={phone ? 32 : 36} width="10" height="10" rx="2" fill="var(--eos-soft)" stroke="var(--eos)" />
        <text x={phone ? 28 : 36} y={phone ? 41 : 45} class="tag">{t('red = refused conflict', '红色 = 冲突被拒绝')}</text>
      {:else if phase === 13}
        <rect x={phone ? 12 : 20} y={phone ? 32 : 36} width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 28 : 36} y={phone ? 41 : 45} class="tag">{t('blue = resolved order', '蓝色 = 解析顺序')}</text>
      {:else if phase >= 3}
        <rect x={phone ? 12 : 20} y={phone ? 32 : 36} width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 28 : 36} y={phone ? 41 : 45} class="tag">{t('blue = resolved value', '蓝色 = 解析结果')}</text>
      {/if}
      {#each mergeOrderPanels as panel, panelIndex}
        {@const sorted = phase >= panel.sortAt}
        {@const panelX = phone ? 12 : panelIndex === 0 ? 20 : 368}
        {@const panelY = phone ? 60 + panelIndex * 320 : 60}
        <g
          data-merge-order-panel={panel.id}
          data-merge-order-input={panel.input.map((patch) => `${patch.layer} ${patch.source}`).join(' → ')}
          data-merge-order-application={sorted ? panel.application.map((patch) => `${patch.layer} ${patch.source}`).join(' → ') : null}
          data-merge-order-result={phase >= panel.resultAt ? panel.winner : null}
          transform={`translate(${panelX} ${panelY})`}
          opacity={phase <= 4 ? 1 : 0}
          style="transition: opacity 300ms"
        >
          <rect width={phone ? 276 : 332} height="284" rx="10" fill="var(--bg)" stroke={phase === panel.sortAt ? 'var(--gen)' : 'var(--line)'} stroke-width={phase === panel.sortAt ? 2 : 1} />
          <text x="12" y="22" class="rowlabel">{panel.id === 'file-first' ? t('INPUT · file patch → flag', '输入 · 文件补丁 → 参数补丁') : t('INPUT · flag → file patch', '输入 · 参数补丁 → 文件补丁')}</text>
          {#each panel.input as patch, inputIndex (patch.source)}
            {@const applicationIndex = panel.application.findIndex((candidate) => candidate.source === patch.source)}
            <g
              data-merge-order-patch={patch.source}
              data-layer={patch.layer}
              data-value={patch.value}
              data-input-position={inputIndex + 1}
              data-application-position={sorted ? applicationIndex + 1 : null}
              transform={`translate(${12 + (sorted ? applicationIndex : inputIndex) * (phone ? 132 : 160)} 40)`}
              style="transition: transform 700ms ease"
            >
              <rect width={phone ? 120 : 144} height="92" rx="7" fill="var(--bg)" stroke={phase === panel.sortAt ? 'var(--gen)' : 'var(--line)'} stroke-width={phase === panel.sortAt ? 2 : 1} />
              <text x="10" y="18" class="tag">{t(`input ${inputIndex + 1}`, `输入 ${inputIndex + 1}`)}</text>
              <text x="10" y="42" class="mono strong">{patch.layer} {patch.source}</text>
              <text x="10" y="62" class="mono">{patch.path}</text>
              <text x="10" y="81" class="mono">{patch.value}</text>
            </g>
          {/each}
          <text x="12" y="158" class="rowlabel">{t('APPLICATION · weakest first', '应用顺序 · 弱的先应用')}</text>
          <text x="12" y="182" class="mono strong">{sorted ? panel.application.map((patch) => `${patch.layer} ${patch.source}`).join(' → ') : t('not sorted yet', '尚未排序')}</text>
          <g data-merge-order-result-card>
            <rect x="12" y="202" width={phone ? 252 : 308} height="62" rx="8" fill="var(--bg)" stroke={phase >= panel.resultAt ? 'var(--accent)' : 'var(--faint)'} stroke-width={phase >= panel.resultAt ? 2 : 1} stroke-dasharray={phase >= panel.resultAt ? null : '4 3'} />
            {#if phase >= panel.resultAt}
              <text x="24" y="224" class="rowlabel">{t('RESOLVED model_path', '解析后的 model_path')}</text>
              <text x="24" y="250" class="mono strong">{panel.winner}</text>
            {:else}
              <text x={phone ? 138 : 166} y="238" text-anchor="middle" class="tag">{t('result: not resolved yet', '结果：尚未解析')}</text>
            {/if}
          </g>
        </g>
      {/each}
      {#if phase >= 5 && phase <= 7}
        {@const item = specificityCase}
          {@const panelX = phone ? 12 : 20}
          {@const panelY = phone ? 40 : 60}
          <g data-same-layer-case={item.id} transform={`translate(${panelX} ${panelY})`}>
            <rect width={phone ? 276 : 332} height="240" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="12" y="22" class="rowlabel">{t(item.title, item.titleZh)}</text>
            {#each item.inputs as patch, inputIndex}
              <g data-same-layer-input={patch.source} data-value={patch.value} data-layer={patch.layer} data-specificity={patch.specificityRank}>
                <rect x="12" y={phone ? 34 + inputIndex * 58 : 38 + inputIndex * 72} width={phone ? 252 : 308} height={phone ? 54 : 70} rx="7" fill="var(--bg)" stroke={phase === 5 ? 'var(--gen)' : 'var(--faint)'} stroke-width={phase === 5 ? 2 : 1} />
                <text x="22" y={phone ? 48 + inputIndex * 58 : 52 + inputIndex * 72} class="tag strong">{patch.source} · layer {patch.layer}</text>
                <text x="22" y={phone ? 60 + inputIndex * 58 : 68 + inputIndex * 72} class="tag">{patch.specificity} {patch.specificityRank} · {patch.specificity === 'BROADCAST' ? t('every engine stage', '每个 engine stage') : item.id === 'specificity' ? t('thinker only', '只指定 thinker') : t('one named path', '一个指定路径')}</text>
                {#each patch.pathLines as line, lineIndex}
                  <text x="22" y={phone ? 72 + inputIndex * 58 + lineIndex * 12 : 85 + inputIndex * 72 + lineIndex * 14} class="mono">{line}{lineIndex === patch.pathLines.length - 1 ? ` = ${patch.value}` : ''}</text>
                {/each}
              </g>
            {/each}
            {#if phase >= 6}
              <text data-same-layer-comparison x="12" y={phone ? 160 : 194} class="mono strong" style="fill:var(--gen)">{phone && item.id === 'specificity' ? t(`${RESOLVER_DOTTED_PATCH.specificityRank} > ${RESOLVER_BROADCAST_PATCH.specificityRank} → ${RESOLVER_BROADCAST_PATCH.value} first, ${RESOLVER_DOTTED_PATCH.value} last`, `${RESOLVER_DOTTED_PATCH.specificityRank} > ${RESOLVER_BROADCAST_PATCH.specificityRank} → 先 ${RESOLVER_BROADCAST_PATCH.value}，后 ${RESOLVER_DOTTED_PATCH.value}`) : t(item.comparison, item.comparisonZh)}</text>
            {/if}
            {#if phase >= 7}
              <rect x="12" y={phone ? 168 : 204} width={phone ? 252 : 308} height="28" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text data-same-layer-outcome={RESOLVER_DOTTED_WINNER} x={phone ? 138 : 166} y={phone ? 187 : 223} text-anchor="middle" class="tag strong">{t(item.result, item.resultZh)}</text>
            {/if}
          </g>
        {#if item.id === 'specificity' && phase >= 7}
          <text x={W / 2} y={phone ? 254 : 324} text-anchor="middle" class="legend strong">{t(phone ? `both orders: ${MODEL_PATH_YAML_LAYER} YAML → ${MODEL_PATH_CLI_LAYER} CLI` : `both orders: ${MODEL_PATH_YAML_LAYER} YAML /models/file → ${MODEL_PATH_CLI_LAYER} CLI /models/flag → ${MODEL_PATH_RESOLVER_FILE_FIRST_WINNER}`, phone ? `两种顺序：${MODEL_PATH_YAML_LAYER} YAML → ${MODEL_PATH_CLI_LAYER} CLI` : `两种顺序：${MODEL_PATH_YAML_LAYER} YAML /models/file → ${MODEL_PATH_CLI_LAYER} CLI /models/flag → ${MODEL_PATH_RESOLVER_FILE_FIRST_WINNER}`)}</text>
          {#if phone}<text x={W / 2} y="272" text-anchor="middle" class="legend strong">{item.id === 'specificity' ? t(`/models/file → ${MODEL_PATH_RESOLVER_FILE_FIRST_WINNER} = winner`, `/models/file → ${MODEL_PATH_RESOLVER_FILE_FIRST_WINNER} = 胜出值`) : t(`specificity: ${RESOLVER_BROADCAST_PATCH.value} → ${RESOLVER_DOTTED_WINNER}`, `specificity：${RESOLVER_BROADCAST_PATCH.value} → ${RESOLVER_DOTTED_WINNER}`)}</text>{/if}
          {#if !phone && item.id === 'conflict'}<text x={W / 2} y="342" text-anchor="middle" class="legend strong">{t(`specificity: broadcast ${RESOLVER_BROADCAST_PATCH.value} → explicit ${RESOLVER_DOTTED_WINNER}`, `specificity：广播 ${RESOLVER_BROADCAST_PATCH.value} → 显式 ${RESOLVER_DOTTED_WINNER}`)}</text>{/if}
          {#if !phone}
            <text x={W / 2} y={item.id === 'conflict' ? 366 : 352} text-anchor="middle" class="legend strong">{t(`Next: Step 2’s Qwen config · why do ${COLOCATED_STAGE_COUNT} stages use ${COLOCATED_PROCESS_COUNT} processes?`, `下一步：回到第 2 步的 Qwen 配置 · ${COLOCATED_STAGE_COUNT} 个 stage 为何只用 ${COLOCATED_PROCESS_COUNT} 个进程？`)}</text>
          {/if}
        {/if}
      {:else if phase >= 8 && phase <= 10}
        <g data-same-layer-case="conflict" transform={`translate(${phone ? 12 : 20} ${phone ? 40 : 60})`}>
          <rect width={phone ? 276 : 332} height="240" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="12" y="22" class="rowlabel">{t('SAME RANK · DIFFERENT VALUES', '同 rank · 值不同')}</text>
          {#each conflictCase.inputs as patch, inputIndex}
            <g data-same-layer-input={patch.source} data-value={patch.value} data-layer={patch.layer} data-specificity={patch.specificityRank}>
              <rect x="12" y={phone ? 34 + inputIndex * 58 : 38 + inputIndex * 72} width={phone ? 252 : 308} height={phone ? 54 : 70} rx="7" fill="var(--bg)" stroke={phase === 8 ? 'var(--gen)' : 'var(--faint)'} stroke-width={phase === 8 ? 2 : 1} />
              <text x="22" y={phone ? 48 + inputIndex * 58 : 52 + inputIndex * 72} class="tag strong">{patch.source} · layer {patch.layer}</text>
              <text x="22" y={phone ? 60 + inputIndex * 58 : 68 + inputIndex * 72} class="tag">EXPLICIT {patch.specificityRank} · {t('one named path', '一个指定路径')}</text>
              <text x="22" y={phone ? 72 + inputIndex * 58 : 85 + inputIndex * 72} class="mono">{patch.pathLines[0]} = {patch.value}</text>
            </g>
          {/each}
          {#if phase >= 9}<text data-same-layer-comparison x="12" y={phone ? 160 : 194} class="mono strong" style="fill:var(--gen)">{t(conflictCase.comparison, conflictCase.comparisonZh)}</text>{/if}
          {#if phase >= 10}
            <rect x="12" y={phone ? 168 : 204} width={phone ? 252 : 308} height="28" rx="7" fill="var(--eos-soft)" stroke="var(--eos)" />
            <text data-same-layer-outcome="DuplicatePatchError" x={phone ? 138 : 166} y={phone ? 187 : 223} text-anchor="middle" class="tag strong" style="fill:var(--eos)">{t('DuplicatePatchError · before apply', 'DuplicatePatchError · 应用前报错')}</text>
          {/if}
        </g>
        {#if phase >= 10}
          <text x={W / 2} y={phone ? 254 : 324} text-anchor="middle" class="legend strong">{t(phone ? `both: ${MODEL_PATH_YAML_LAYER} YAML → ${MODEL_PATH_CLI_LAYER} CLI → ${MODEL_PATH_RESOLVER_FILE_FIRST_WINNER}` : `both orders: ${MODEL_PATH_YAML_LAYER} YAML /models/file → ${MODEL_PATH_CLI_LAYER} CLI /models/flag → ${MODEL_PATH_RESOLVER_FILE_FIRST_WINNER}`, phone ? `两种顺序：${MODEL_PATH_YAML_LAYER} YAML → ${MODEL_PATH_CLI_LAYER} CLI → ${MODEL_PATH_RESOLVER_FILE_FIRST_WINNER}` : `两种顺序：${MODEL_PATH_YAML_LAYER} YAML /models/file → ${MODEL_PATH_CLI_LAYER} CLI /models/flag → ${MODEL_PATH_RESOLVER_FILE_FIRST_WINNER}`)}</text>
          <text x={W / 2} y={phone ? 272 : 342} text-anchor="middle" class="legend strong">{t(phone ? `/models/file · specificity ${RESOLVER_BROADCAST_PATCH.value} → ${RESOLVER_DOTTED_WINNER}` : `specificity: broadcast ${RESOLVER_BROADCAST_PATCH.value} → explicit ${RESOLVER_DOTTED_WINNER}`, phone ? `/models/file · specificity ${RESOLVER_BROADCAST_PATCH.value} → ${RESOLVER_DOTTED_WINNER}` : `specificity：广播 ${RESOLVER_BROADCAST_PATCH.value} → 显式 ${RESOLVER_DOTTED_WINNER}`)}</text>
          {#if !phone}<text x={W / 2} y="366" text-anchor="middle" class="legend strong">{t(`Next: Step 2’s Qwen config · why do ${COLOCATED_STAGE_COUNT} stages use ${COLOCATED_PROCESS_COUNT} processes?`, `下一步：回到第 2 步的 Qwen 配置 · ${COLOCATED_STAGE_COUNT} 个 stage 为何只用 ${COLOCATED_PROCESS_COUNT} 个进程？`)}</text>{/if}
        {/if}
      {:else if phase >= 11}
        <g data-same-layer-case="path-depth" transform={`translate(${phone ? 12 : 20} ${phone ? 40 : 60})`}>
          <rect width={phone ? 276 : 332} height="240" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="12" y="22" class="rowlabel">{t(phone ? 'depth = segments · stages.preprocessing' : 'DEPTH = PATH SEGMENTS · stages.preprocessing', '深度 = 路径段数 · stages.preprocessing')}</text>
          {#each [RESOLVER_NESTED_ENV_PATCH, RESOLVER_CONTAINER_ENV_PATCH] as patch, inputIndex}
            <g data-same-layer-input={patch.path} data-value={patch.value} data-layer={patch.layer} data-specificity={patch.specificityRank} data-depth={patch.depth}>
              <rect x="12" y={phone ? 34 + inputIndex * 58 : 38 + inputIndex * 72} width={phone ? 252 : 308} height={phone ? 54 : 70} rx="7" fill="var(--bg)" stroke={phase === 11 ? 'var(--gen)' : 'var(--faint)'} stroke-width={phase === 11 ? 2 : 1} />
              <text x="22" y={phone ? 48 + inputIndex * 58 : 52 + inputIndex * 72} class="tag strong">{patch.source} · layer {patch.layer} · depth {patch.depth}</text>
              <text x="22" y={phone ? 60 + inputIndex * 58 : 68 + inputIndex * 72} class="tag">EXPLICIT {patch.specificityRank} · {inputIndex === 0 ? t('nested key', '嵌套键') : t('container object', '容器对象')}</text>
              <text x="22" y={phone ? 72 + inputIndex * 58 : 85 + inputIndex * 72} class="mono">{patch.pathLines[0]} = {typeof patch.value === 'object' ? '{ EXTRA_FLAG: 1 }' : patch.value}</text>
            </g>
          {/each}
          {#if phase >= 12}<text data-same-layer-comparison x="12" y={phone ? 160 : 194} class="mono strong" style="fill:var(--gen)">{t(`depth ${RESOLVER_CONTAINER_ENV_PATCH.depth} < ${RESOLVER_NESTED_ENV_PATCH.depth} → container first`, `深度 ${RESOLVER_CONTAINER_ENV_PATCH.depth} < ${RESOLVER_NESTED_ENV_PATCH.depth} → 容器先应用`)}</text>{/if}
          {#if phase >= 13}
            <rect x="12" y={phone ? 168 : 204} width={phone ? 252 : 308} height="28" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text data-same-layer-outcome={RESOLVER_PATH_DEPTH_APPLICATION.join(' → ')} x={phone ? 138 : 166} y={phone ? 187 : 223} text-anchor="middle" class="tag strong">env → env.OMP_NUM_THREADS</text>
          {/if}
        </g>
        {#if phase >= 13}
          <text x={W / 2} y={phone ? 254 : 324} text-anchor="middle" class="legend strong">{t(phone ? `both: ${MODEL_PATH_YAML_LAYER} YAML → ${MODEL_PATH_CLI_LAYER} CLI → ${MODEL_PATH_RESOLVER_FILE_FIRST_WINNER}` : `both orders: ${MODEL_PATH_YAML_LAYER} YAML /models/file → ${MODEL_PATH_CLI_LAYER} CLI /models/flag → ${MODEL_PATH_RESOLVER_FILE_FIRST_WINNER}`, phone ? `两种顺序：${MODEL_PATH_YAML_LAYER} YAML → ${MODEL_PATH_CLI_LAYER} CLI → ${MODEL_PATH_RESOLVER_FILE_FIRST_WINNER}` : `两种顺序：${MODEL_PATH_YAML_LAYER} YAML /models/file → ${MODEL_PATH_CLI_LAYER} CLI /models/flag → ${MODEL_PATH_RESOLVER_FILE_FIRST_WINNER}`)}</text>
          <text x={W / 2} y={phone ? 272 : 342} text-anchor="middle" class="legend strong">{t(phone ? `/models/file · 0.3 → 0.6 · conflict rejected` : `specificity: broadcast ${RESOLVER_BROADCAST_PATCH.value} → explicit ${RESOLVER_DOTTED_WINNER} · equal rank → DuplicatePatchError`, phone ? `/models/file · 0.3 → 0.6 · 同 rank 被拒绝` : `specificity：广播 ${RESOLVER_BROADCAST_PATCH.value} → 显式 ${RESOLVER_DOTTED_WINNER} · 同 rank → DuplicatePatchError`)}</text>
          {#if !phone}<text x={W / 2} y="366" text-anchor="middle" class="legend strong">{t(`Next: Step 2’s Qwen config · why do ${COLOCATED_STAGE_COUNT} stages use ${COLOCATED_PROCESS_COUNT} processes?`, `下一步：回到第 2 步的 Qwen 配置 · ${COLOCATED_STAGE_COUNT} 个 stage 为何只用 ${COLOCATED_PROCESS_COUNT} 个进程？`)}</text>{/if}
        {/if}
      {:else if phase === 4}
        <text x={W / 2} y={phone ? 704 : 366} text-anchor="middle" class="legend strong">{t(phone ? 'Next: both patches share CLI' : 'Next: both patches share CLI · does specificity change the winner?', phone ? '下一步：两个补丁同在 CLI 层' : '下一步：两个补丁同在 CLI 层 · specificity 会改变结果吗？')}</text>
        {#if phone}<text x={W / 2} y="726" text-anchor="middle" class="legend strong">{t('Does specificity change the winner?', 'specificity 会改变结果吗？')}</text>{/if}
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Public precedence tests · no model run.' : 'Public precedence tests read, not run · no model run.', phone ? '公开优先级测试 · 不运行模型' : '公开优先级测试只读未跑 · 不运行模型')}</text>
      {:else if scene === 38}
      {@const slide = resolverSlide}
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 226 : 640} y={phone ? 14 : 16} />
      <text x={phone ? 12 : 20} y={phone ? 22 : 24} class="rowlabel">{phone ? t('TEST INPUT → PATCH · CLI 20', '测试输入 → 补丁 · CLI 20') : t(slide.titleEn, slide.titleZh)}</text>
      <rect data-legend="check" x={phone ? 200 : 500} y={phone ? 7 : 12} width="7" height="7" fill="var(--gen)" />
      <text x={phone ? 211 : 511} y={phone ? 14 : 20} class="tag">{t(phone ? 'check' : 'input + check', phone ? '检查' : '输入 + 检查')}</text>
      {#if phase >= 2}
        <rect data-legend="outcome" x={phone ? 256 : 610} y={phone ? 7 : 12} width="7" height="7" fill="var(--accent)" />
        <text x={phone ? 267 : 621} y={phone ? 14 : 20} class="tag">{t(phone ? 'order' : 'ordered outcome', phone ? '排序' : '排序结果')}</text>
      {/if}
      <g data-resolver-slide={scene} transform={`translate(${phone ? 12 : 20} ${phone ? 40 : 50})`}>
        <rect width={phone ? 276 : 332} height={phone ? 242 : 304} rx="10" fill="var(--bg)" stroke="var(--line)" />
        {#each slide.inputs as patch, inputIndex}
          {@const cardY = phone ? 4 + inputIndex * 68 : 10 + inputIndex * 98}
          <g data-resolver-input={patch.source} data-value={patch.value} data-path={patch.path} data-layer={patch.layer} data-specificity={patch.specificityRank} data-depth={patch.depth}>
            <rect x="12" y={cardY} width={phone ? 252 : 308} height={phone ? 62 : 88} rx="7" fill="var(--bg)" stroke={phase === 0 ? 'var(--gen)' : 'var(--faint)'} stroke-width={phase === 0 ? 2 : 1} />
            <text x="22" y={cardY + (phone ? 10 : 14)} class="tag strong">{patch.source} · layer {patch.layer}</text>
            <text x="22" y={cardY + (phone ? 24 : 30)} class="tag">{patch.specificity} {patch.specificityRank} · {scene === 38 ? (inputIndex === 0 ? t('every engine stage', '每个 engine stage') : t('thinker only', '只指定 thinker')) : scene === 39 ? t('one named path', '一个指定路径') : (inputIndex === 0 ? t('nested key', '嵌套键') : t('container object', '容器对象'))} · depth {patch.depth}</text>
            <text x="22" y={cardY + (phone ? 38 : 46)} class="mono">{t('input', '输入')}: {patch.input}</text>
            {#if phone}
              <text x="22" y={cardY + 52} class="mono" style="font-size: 9.5px">{patch.path}</text>
            {:else}
              {#each patch.pathLines as line, lineIndex}
                <text x="22" y={cardY + 62 + lineIndex * 16} class="mono">{lineIndex === 0 ? '→ ' : '  '}{line}</text>
              {/each}
            {/if}
          </g>
        {/each}
        {#if phase >= 1}
          <g data-resolver-check>
            {#each slide.checkLines as line, lineIndex}
              <text x="12" y={(phone ? 146 : 208) + lineIndex * (phone ? 14 : 13)} class="mono strong" style="fill:var(--gen)">{t(line.en, line.zh)}</text>
            {/each}
          </g>
        {/if}
        {#if phase >= 2}
          <rect x="12" y={phone ? 194 : 260} width={phone ? 252 : 308} height={phone ? 40 : 44} rx="7" fill={scene === 39 ? 'var(--eos-soft)' : 'var(--accent-soft)'} stroke={scene === 39 ? 'var(--eos)' : 'var(--accent)'} />
          <g data-resolver-outcome={slide.outcome}>
            {#each slide.outcomeLines as line, lineIndex}
              <text x="22" y={(phone ? 210 : 276) + lineIndex * (phone ? 15 : 16)} class="mono strong" style:fill={scene === 39 ? 'var(--eos)' : null}>{t(line.en, line.zh)}</text>
            {/each}
          </g>
        {/if}
      </g>
      {#if !phone && phase >= 2}
        <text x={W / 2} y="370" text-anchor="middle" class="legend strong">{t(slide.summary, slide.summaryZh)}</text>
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Public precedence test read, not run · no model run.', '公开优先级测试只读未跑 · 不运行模型')}</text>
      {:else if scene >= 39 && scene <= 40}
      {@const slide = resolverSlide}
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 226 : 640} y={phone ? 14 : 16} />
      <text x={phone ? 12 : 20} y={phone ? 22 : 24} class="rowlabel">{t(slide.titleEn, slide.titleZh)}</text>
      <g data-resolver-slide={scene} transform={`translate(${phone ? 12 : 20} ${phone ? 40 : 50})`}>
        <rect width={phone ? 276 : 332} height="240" rx="10" fill="var(--bg)" stroke="var(--line)" />
        {#each slide.inputs as patch, inputIndex}
          <g data-resolver-input={patch.source} data-value={patch.value} data-layer={patch.layer} data-specificity={patch.specificityRank} data-depth={patch.depth}>
            <rect x="12" y={phone ? 20 + inputIndex * 58 : 28 + inputIndex * 72} width={phone ? 252 : 308} height={phone ? 54 : 70} rx="7" fill="var(--bg)" stroke={phase === 0 ? 'var(--gen)' : 'var(--faint)'} stroke-width={phase === 0 ? 2 : 1} />
            <text x="22" y={phone ? 32 + inputIndex * 58 : 42 + inputIndex * 72} class="tag strong">{patch.source} · layer {patch.layer}{scene === 40 ? ` · depth ${patch.depth}` : ''}</text>
            <text x="22" y={phone ? 48 + inputIndex * 58 : 58 + inputIndex * 72} class="tag">{patch.specificity} {patch.specificityRank} · {scene === 40 ? (inputIndex === 0 ? t('nested key', '嵌套键') : t('container object', '容器对象')) : scene === 38 ? (inputIndex === 0 ? t('every engine stage', '每个 engine stage') : t('thinker only', '只指定 thinker')) : t('one named path', '一个指定路径')}</text>
            <text x="22" y={phone ? 62 + inputIndex * 58 : 75 + inputIndex * 72} class="mono">{scene === 40 ? (inputIndex === 0 ? 'env.OMP_NUM_THREADS = 8' : 'env = { EXTRA_FLAG: 1 }') : `${patch.pathLines[0]} = ${patch.value}`}</text>
          </g>
        {/each}
        {#if phase >= 1}
          <text data-resolver-comparison x="12" y={phone ? 146 : 184} class="mono strong" style="fill:var(--gen)">{t(slide.comparison, slide.comparisonZh)}</text>
        {/if}
        {#if phase >= 2}
          <rect x="12" y={phone ? 158 : 194} width={phone ? 252 : 308} height="28" rx="7" fill={scene === 39 ? 'var(--eos-soft)' : 'var(--accent-soft)'} stroke={scene === 39 ? 'var(--eos)' : 'var(--accent)'} />
          <text data-resolver-outcome={slide.outcome} x={phone ? 138 : 166} y={phone ? 177 : 213} text-anchor="middle" class="tag strong" style:fill={scene === 39 ? 'var(--eos)' : null}>{t(slide.outcome, slide.outcomeZh)}</text>
        {/if}
      </g>
      {#if !phone && phase >= 2}
        <text x={W / 2} y="324" text-anchor="middle" class="legend strong">{t(slide.summary, slide.summaryZh)}</text>
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Public precedence test read, not run · no model run.', '公开优先级测试只读未跑 · 不运行模型')}</text>
      {:else if scene === 2}
      <defs>
        <marker id="process-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 z" fill="var(--muted)" />
        </marker>
      </defs>
      {#if !phone}
        <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={640} y={16} />
        <text data-request-r="processes" x="20" y="26" class="rowlabel">{t('R config · back to Step 2 · review Ch.17 Step 3', 'R 的配置 · 回到第 2 步 · 复习 Ch.17 Step 3')}</text>
        <text x="20" y="55" class="tag strong">{COLOCATED_STAGE_COUNT} {t('stages', '个 stage')}</text>
        <text x="340" y="55" class="tag strong">{formedProcessCount} {t('stage processes', '个 stage 进程')}</text>
        <rect x="20" y="66" width="260" height="276" rx="10" fill="var(--bg)" stroke="var(--line)" />
        {#each runtimeStages as name, i}
          <text x="40" y={stageY(i)} class="mono">{name}</text>
        {/each}
        {#each runtimeStages as name, i}
          {#if phase >= stageFormation[i].phase}
            <line x1="280" y1={stageY(i) - 4} x2="330" y2={i < 5 ? stageY(i) - 4 : i === 5 ? 296 : 320} stroke="var(--muted)" marker-end="url(#process-arrow)" />
          {/if}
        {/each}
        {#each COLOCATED_PROCESS_GROUPS as group, i}
          {#if phase >= i + 1}
            {#if i < 5}
              <g data-process-card>
                <rect x="340" y={stageY(i) - 20} width="340" height="30" rx="7" fill="var(--bg)" stroke="var(--line)" />
                <text x="355" y={stageY(i)} class="tag">{t('process', '进程')}: {group.name}</text>
                <text x="660" y={stageY(i)} text-anchor="end" class="tag strong">{group.device}</text>
              </g>
            {:else}
              <g data-process-card>
                <rect x="340" y="262" width="340" height={phase >= 7 ? 80 : 52} rx="9" fill="var(--bg)" stroke="var(--accent)" stroke-width="2" />
                <text x="355" y="280" class="tag strong">{t('shared process', '共用进程')}: {group.name}</text>
                <text x="660" y="280" text-anchor="end" class="tag strong">{group.device}</text>
                <text data-process-member x="365" y="304" class="mono">stage: {group.stages[0]}</text>
                {#if phase >= 7}<text data-process-member x="365" y="328" class="mono">stage: {group.stages[1]}</text>{/if}
              </g>
            {/if}
          {/if}
        {/each}
        {#if phase >= 7}<text x={W / 2} y="366" text-anchor="middle" class="legend strong">{t(`${singleStageProcessCount} one-stage processes + 1 shared process = ${COLOCATED_PROCESS_COUNT} processes`, `${singleStageProcessCount} 个单 stage 进程 + 1 个共用进程 = ${COLOCATED_PROCESS_COUNT} 个进程`)}</text>{/if}
      {:else}
        <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={230} y={16} />
        <text data-request-r="processes" x="16" y="18" class="rowlabel">{t('R config · back to Step 2', 'R 的配置 · 回到第 2 步')}</text>
        <text x="16" y="36" class="tag">{t('Ch.17 Step 3: stages can share a process', 'Ch.17 Step 3：stage 可共用进程')}</text>
        <rect x="12" y="46" width="276" height="86" rx="10" fill="var(--bg)" stroke="var(--line)" />
        <text x="24" y="62" class="tag strong">{COLOCATED_STAGE_COUNT} {t('stages', '个 stage')}</text>
        {#each runtimeStages as name, i}
          <text x={i < 4 ? 24 : 160} y={80 + (i % 4) * 16} class="mono">{name}</text>
        {/each}
        {#if phase >= 1}
          <text x={W / 2} y="143" text-anchor="middle" class="tag strong">{t(`start ${formedProcessCount} / ${COLOCATED_PROCESS_COUNT} processes`, `启动 ${formedProcessCount} / ${COLOCATED_PROCESS_COUNT} 个进程`)}</text>
        {/if}
        {#each COLOCATED_PROCESS_GROUPS as group, i}
          {#if phase >= i + 1}
            {@const cardX = i % 2 === 0 ? 12 : 153}
            {@const cardY = 148 + Math.floor(i / 2) * 36}
            {#if i < 5}
              <g data-process-card>
                <rect x={cardX} y={cardY} width="135" height="30" rx="7" fill="var(--bg)" stroke="var(--line)" />
                <text x={cardX + 8} y={cardY + 12} class="tag strong">{group.name}</text>
                <text x={cardX + 8} y={cardY + 24} class="tag">1 stage · {group.device}</text>
              </g>
            {:else}
              <g data-process-card>
                <rect x={cardX} y={cardY} width="135" height="44" rx="9" fill="var(--bg)" stroke="var(--accent)" stroke-width="2" />
                <text x={cardX + 8} y={cardY + 12} class="tag strong">{group.name} · {group.device}</text>
                <text data-process-member x={cardX + 8} y={cardY + 27} class="mono">stage: {group.stages[0]}</text>
                {#if phase >= 7}<text data-process-member x={cardX + 8} y={cardY + 40} class="mono">+ {group.stages[1]}</text>{/if}
              </g>
            {/if}
          {/if}
        {/each}
        {#if phase >= 7}
          <text x={W / 2} y={phone ? 278 : 282} text-anchor="middle" class="legend strong">{t(`${singleStageProcessCount} one-stage + 1 shared = ${COLOCATED_PROCESS_COUNT} processes`, `${singleStageProcessCount} 个单 stage + 1 个共用 = ${COLOCATED_PROCESS_COUNT} 个进程`)}</text>
        {/if}
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(`This counts only the ${COLOCATED_PROCESS_COUNT} stage processes above.`, `这里只数上面 ${COLOCATED_PROCESS_COUNT} 个 stage 进程。`)}</text>
      {:else if scene === 3}
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={16} />
      <text data-request-r="devices" x={phone ? 16 : 20} y="26" class="rowlabel">{t(phone ? 'R · Step 9 · devices' : `R · same ${COLOCATED_PROCESS_COUNT} processes as Step 9 · device = GPU or CPU`, phone ? `R · 第 9 步 · 设备` : `R · 第 9 步的 ${COLOCATED_PROCESS_COUNT} 个进程 · 设备 = GPU 或 CPU`)}</text>
      <rect x={phone ? 12 : 20} y={phone ? 48 : 52} width={phone ? 276 : 420} height={phone ? 282 : 278} rx="10" fill="var(--bg)" stroke="var(--accent)" stroke-width="2" />
      <text x={phone ? 24 : 36} y={phone ? 72 : 78} class="rowlabel">GPU 0 · {t('one card', '同一张卡')}</text>
      <rect x={phone ? 12 : 460} y={phone ? 346 : 52} width={phone ? 276 : 240} height={phone ? 160 : 278} rx="10" fill="var(--bg)" stroke="var(--line)" />
      <text x={phone ? 24 : 476} y={phone ? 370 : 78} class="rowlabel">{t('CPU only', '只用 CPU')}</text>
      <text x={phone ? 276 : 424} y={phone ? 72 : 78} text-anchor="end" class="tag strong">{placedGpuCount} {t('processes', '个进程')}</text>
      {#each COLOCATED_GPU_PROCESS_GROUPS as group, i}
        {#if i < placedGpuCount}
          <g data-device-process>
            <rect x={phone ? 24 : 36} y={(phone ? 86 : 92) + i * (phone ? 58 : 56)} width={phone ? 252 : 388} height="46" rx="7" fill="var(--bg)" stroke="var(--accent)" />
            <text x={phone ? 36 : 50} y={(phone ? 86 : 92) + i * (phone ? 58 : 56) + 18} class="tag strong">{t('process', '进程')}: {group.name}</text>
            <text x={phone ? 36 : 50} y={(phone ? 86 : 92) + i * (phone ? 58 : 56) + 36} class="mono">{group.stages.length > 1 ? 'stages' : 'stage'}: {group.stages.join(' + ')}</text>
          </g>
        {/if}
      {/each}
      <text x={phone ? 276 : 684} y={phone ? 370 : 78} text-anchor="end" class="tag strong">{placedCpuCount} {t('processes', '个进程')}</text>
      {#each COLOCATED_CPU_PROCESS_GROUPS as group, i}
        {#if i < placedCpuCount}
          <g data-device-process>
            <rect x={phone ? 24 : 476} y={(phone ? 386 : 110) + i * (phone ? 52 : 80)} width={phone ? 252 : 208} height="46" rx="7" fill="var(--bg)" stroke="var(--line)" />
            <text x={phone ? 36 : 490} y={(phone ? 386 : 110) + i * (phone ? 52 : 80) + 18} class="tag strong">{t('process', '进程')}: {group.name}</text>
            <text x={phone ? 36 : 490} y={(phone ? 386 : 110) + i * (phone ? 52 : 80) + 36} class="mono">stage: {group.stages[0]}</text>
          </g>
        {/if}
      {/each}
      {#if phase >= 7}<text x={W / 2} y={phone ? 532 : 360} text-anchor="middle" class="legend strong">{COLOCATED_GPU_PROCESS_COUNT} + {COLOCATED_CPU_PROCESS_COUNT} = {COLOCATED_PROCESS_COUNT} {t('processes', '个进程')}</text>{/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'One box = one process; shared counts once.' : 'One box is one process; the shared process still counts once.', '一框一个进程；共用进程仍只算一次。')}</text>
      {:else if scene === 4}
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={16} />
      <text data-request-r="startup" x={phone ? 16 : 20} y="26" class="rowlabel">{t(phone ? 'R · Step 10 placed 6 processes' : 'R · Step 10 placed 6 processes · startup comes next', phone ? 'R · 第 10 步摆好 6 个进程' : 'R · 第 10 步摆好 6 个进程 · 接下来启动')}</text>
      {#if phone}
        <text x="16" y="44" class="tag">{t('wave = processes spawned together', 'wave = 一起启动的进程')}</text>
        <text x="16" y="60" class="tag">{t('ready = finished starting', 'ready = 启动完成')}</text>
      {:else}
        <text x="20" y="46" class="tag">{t('wave = processes spawned together · ready = finished starting', 'wave = 一起启动的进程 · ready = 启动完成')}</text>
      {/if}
      {@const successPanel = startupPanel(false)}
      <g data-startup-panel="success" data-request-route={phase >= 4 ? 'open' : 'closed'}>
        <rect x={successPanel.x} y={successPanel.y} width={successPanel.w} height="250" rx="10" fill="var(--bg)" stroke="var(--line)" />
        <text x={successPanel.x + 12} y={successPanel.y + 22} class="rowlabel">{t('R START THAT WORKS · thinker', 'R 的成功启动 · thinker')}</text>
        <text x={successPanel.x + 12} y={successPanel.y + 40} class="tag">{t('same thinker process as Step 10', '沿用第 10 步的 thinker 进程')}</text>
        {#each successStartupRows as row, i}
          <g data-startup-event={row.event} data-state={row.state}>
            <rect x={successPanel.x + 10} y={successPanel.y + 50 + i * 48} width={successPanel.w - 20} height="40" rx="7" fill={startupFill(row.state)} stroke={startupStroke(row.state)} />
            <text x={successPanel.x + 20} y={successPanel.y + 65 + i * 48} class="mono strong">{row.code}</text>
            <text x={successPanel.x + 20} y={successPanel.y + 82 + i * 48} class="tag">{row.detail}</text>
          </g>
        {/each}
      </g>
      {#if phase >= 5}
        {@const failedPanel = startupPanel(true)}
        <g data-startup-panel="failure" data-request-route={failurePhase >= 2 ? 'blocked' : 'closed'}>
          <rect x={failedPanel.x} y={failedPanel.y} width={failedPanel.w} height="250" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x={failedPanel.x + 12} y={failedPanel.y + 22} class="rowlabel">{t('SEPARATE START · thinker process dies', '另一次启动 · thinker 进程退出')}</text>
          <text x={failedPanel.x + 12} y={failedPanel.y + 40} class="tag">{t('a separate run, not the successful one', '另跑一次，不与成功启动同时发生')}</text>
          {#each failureStartupRows as row, i}
            <g data-startup-event={row.event} data-state={row.state}>
              <rect x={failedPanel.x + 10} y={failedPanel.y + 50 + i * 48} width={failedPanel.w - 20} height="40" rx="7" fill={startupFill(row.state)} stroke={startupStroke(row.state)} />
              <text x={failedPanel.x + 20} y={failedPanel.y + 65 + i * 48} class="mono strong">{row.code}</text>
              <text x={failedPanel.x + 20} y={failedPanel.y + 82 + i * 48} class="tag">{row.detail}</text>
            </g>
          {/each}
        </g>
      {/if}
      {#if showDoneLegend}
        <g data-legend-swatch="done">
          <rect x={phone ? 6 : 60} y={phone ? 630 : 334} width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 22 : 76} y={phone ? 639 : 343} class="tag">{t('finished', '已完成')}</text>
        </g>
      {/if}
      {#if showCurrentLegend}
        <g data-legend-swatch="current">
          <rect x={phone ? 72 : 230} y={phone ? 630 : 334} width="10" height="10" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={phone ? 88 : 246} y={phone ? 639 : 343} class="tag">{t('in progress', '进行中')}</text>
        </g>
      {/if}
      {#if showFailedLegend}
        <g data-legend-swatch="failed">
          <rect x={phone ? 162 : 410} y={phone ? 630 : 334} width="10" height="10" rx="2" fill="var(--eos-soft)" stroke="var(--eos)" />
          <text x={phone ? 178 : 426} y={phone ? 639 : 343} class="tag">{t('failed', '失败')}</text>
        </g>
      {/if}
      {#if showPendingLegend}
        <g data-legend-swatch="pending">
          <rect x={phone ? 218 : 540} y={phone ? 630 : 334} width="10" height="10" rx="2" fill="var(--bg)" stroke="var(--faint)" />
          <text x={phone ? 234 : 556} y={phone ? 639 : 343} class="tag">{t('not reached', '尚未走到')}</text>
        </g>
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Two separate starts · code order, not a local model launch.', '两次独立启动 · 展示代码顺序，不是本机模型运行。')}</text>
      {:else if scene === 5 || scene === 6}
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={16} />
      <text x={phone ? 16 : 20} y={phone ? 24 : 26} class="rowlabel">{reportedFailure ? t(phone ? 'reported_failure = true' : 'Public test branch · reported_failure = true', phone ? 'reported_failure = true' : '公开测试分支 · reported_failure = true') : t(phone ? 'New example · two test processes' : 'New constructed example · two test processes in one startup wave', phone ? '新构造的示例 · 两个测试进程' : '新构造的示例 · 两个测试进程在同一个启动批次')}</text>
      {#if phone}
        <text x="16" y="42" class="tag">{t('ready list = groups the runner added', '就绪名单 = runner 加入的进程组')}</text>
        <text x="16" y="60" class="tag">{reportedFailure ? t('failure_summary() = the group’s error', 'failure_summary() = 进程组的报错') : t('a memory, not a live count', '只是记录，不是存活计数')}</text>
        <text x="16" y="78" class="tag">{t('wait_wave_ready() = readiness check', 'wait_wave_ready() = 就绪检查')}</text>
        <text data-ready-group-count x="16" y="100" class="tag strong">{t(`ready-list entries = ${readyGroupCount} / ${READY_GROUP_STARTUP_GROUP_COUNT}`, `名单条目 = ${readyGroupCount} / ${READY_GROUP_STARTUP_GROUP_COUNT}`)}</text>
      {:else}
        <text x="20" y="46" class="tag">{reportedFailure ? t('ready list = groups the runner added after their waits returned · failure_summary() = the group’s own error message', '就绪名单 = 等待返回后由 runner 加入的进程组 · failure_summary() = 进程组自己报告的报错') : t('ready list = groups the runner added after their waits returned · a memory, not a live count', '就绪名单 = 等待返回后由 runner 加入的进程组 · 只是记录，不是存活计数')}</text>
        <text x="20" y="64" class="tag">{t('wait_wave_ready() = the readiness check · stopping its wait leaves the process running', 'wait_wave_ready() = 就绪检查 · 停止等待不会让进程停止')}</text>
        <text data-ready-group-count x="20" y="82" class="tag strong">{t(`ready-list entries = ${readyGroupCount} / ${READY_GROUP_STARTUP_GROUP_COUNT}`, `名单条目 = ${readyGroupCount} / ${READY_GROUP_STARTUP_GROUP_COUNT}`)}</text>
      {/if}
      {#each readyGroupRows as row, i}
        {@const panel = phone ? { x: 8, y: 116 + i * 166, w: 284, h: 146 } : { x: 16 + i * 352, y: 96, w: 336, h: 142 }}
        <g data-ready-group={row.name} data-state={row.state}>
          <rect x={panel.x} y={panel.y} width={panel.w} height={panel.h} rx="10" fill="var(--bg)" stroke={startupStroke(row.state)} />
          <text x={panel.x + 12} y={panel.y + 22} class="rowlabel">{row.title}</text>
          <text data-ready-group-process x={panel.x + 12} y={panel.y + 42} class="tag">{row.processStatus}</text>
          <rect data-ready-group-wait-state={row.waitState} x={panel.x + 10} y={panel.y + 54} width={panel.w - 20} height="56" rx="7" fill={startupFill(row.waitState)} stroke={startupStroke(row.waitState)} stroke-dasharray={row.waitState === 'cancelled' ? '3 2' : null} />
          <text data-ready-group-status x={panel.x + 20} y={panel.y + 75} class="mono strong">{row.code}</text>
          <rect data-legend-swatch={row.waitState} x={panel.x + 20} y={panel.y + 87} width="10" height="10" rx="2" fill={startupFill(row.waitState)} stroke={startupStroke(row.waitState)} stroke-dasharray={row.waitState === 'cancelled' ? '3 2' : null} />
          <text data-ready-group-detail x={panel.x + 36} y={panel.y + 97} class="tag">{row.detail}</text>
          <text x={panel.x + 12} y={panel.y + 130} class="mono">{t('code name', '代码名')}: {row.name}</text>
        </g>
      {/each}
      {@const registerPanel = phone ? { x: 8, y: 448, w: 284, h: 82 } : { x: 16, y: 258, w: 336, h: 108 }}
      {@const startedPanel = phone ? { x: 8, y: 540, w: 284, h: 84 } : { x: 368, y: 258, w: 336, h: 108 }}
      <g data-ready-group-registration data-state="unreached">
        <rect x={registerPanel.x} y={registerPanel.y} width={registerPanel.w} height={registerPanel.h} rx="10" fill="var(--bg)" stroke={startupStroke('pending')} />
        <text x={registerPanel.x + 12} y={registerPanel.y + 20} class="rowlabel">{t('REGISTRATION', '注册')}</text>
        <rect x={registerPanel.x + 10} y={registerPanel.y + 30} width={registerPanel.w - 20} height={phone ? 40 : 60} rx="7" fill={startupFill('pending')} stroke={startupStroke('pending')} />
        <text x={registerPanel.x + 20} y={registerPanel.y + 47} class="mono strong">register_stage</text>
        <rect data-legend-swatch="pending" x={registerPanel.x + 20} y={registerPanel.y + 54} width="10" height="10" rx="2" fill={startupFill('pending')} stroke={startupStroke('pending')} />
        <text x={registerPanel.x + 36} y={registerPanel.y + 64} class="tag">{phase >= 3 ? t('not reached · no addresses stored', '不会执行，也不保存地址') : t('not reached', '尚未执行')}</text>
      </g>
      <g data-ready-group-started data-state="unreached" data-request-route="closed">
        <rect x={startedPanel.x} y={startedPanel.y} width={startedPanel.w} height={startedPanel.h} rx="10" fill="var(--bg)" stroke={startupStroke('pending')} />
        <text x={startedPanel.x + 12} y={startedPanel.y + 20} class="rowlabel">{t('RUNNER START', 'runner 启动')}</text>
        <rect x={startedPanel.x + 10} y={startedPanel.y + 30} width={startedPanel.w - 20} height={phone ? 40 : 60} rx="7" fill={startupFill('pending')} stroke={startupStroke('pending')} />
        <text x={startedPanel.x + 20} y={startedPanel.y + 47} class="mono strong">started = false</text>
        <rect data-legend-swatch="pending" x={startedPanel.x + 20} y={startedPanel.y + 54} width="10" height="10" rx="2" fill={startupFill('pending')} stroke={startupStroke('pending')} />
        <text x={startedPanel.x + 36} y={startedPanel.y + 64} class="tag">{t('request route: closed', '请求路线：未开放')}</text>
      </g>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{reportedFailure ? t('Public test branch · no exit is reported; cleanup omitted.', '公开测试分支 · 没有进程退出报告，不画清理。') : t('Public code test · no model launch; cleanup omitted.', '根据公开代码测试构造的示例 · 不启动模型，不画清理。')}</text>
      {:else if scene === 7}
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={phone ? 16 : 16} />
      {#if phone}
        <text x="16" y="24" class="rowlabel">{t("Step 11's failed start", '第 11 步的失败启动')}</text>
        <text x="16" y="42" class="tag">{t('thinker is already dead', 'thinker 已经退出')}</text>
        <text x="16" y="60" class="tag">{t("cleanup = return start's resources", '清理 = 归还启动已拿的资源')}</text>
        <text x="16" y="78" class="tag">{t('channels = process message paths', '控制通道 = 进程传消息的路')}</text>
        <text x="16" y="96" class="tag">{t('completion task = result collector', 'completion task = 收集结果的工作')}</text>
        <text x="16" y="114" class="tag">{t('runtime directory = shared process folder', '运行目录 = 进程共用文件夹')}</text>
      {:else}
        <text x="20" y="26" class="rowlabel">{t("Step 11's failed start · thinker is already dead", '第 11 步的失败启动 · thinker 已经退出')}</text>
        <text x="20" y="46" class="tag">{t("cleanup = return the resources start already created", '清理 = 归还启动已经创建的资源')}</text>
        <text x="20" y="64" class="tag">{t('channels = process message paths · completion task = result collector · runtime directory = shared folder', '控制通道 = 进程传消息的路 · completion task = 收集结果的工作 · 运行目录 = 共用文件夹')}</text>
      {/if}
      <rect x={phone ? 8 : 16} y={phone ? 126 : 78} width={phone ? 284 : 464} height={phone ? 324 : 282} rx="10" fill="var(--bg)" stroke="var(--line)" />
      <text x={phone ? 20 : 28} y={phone ? 144 : 100} class="rowlabel">{t(phone ? 'RESOURCES AT THE ERROR' : 'RESOURCES HELD WHEN start() CATCHES THE ERROR', 'start() 接住报错时持有的资源')}</text>
      {#each cleanupRows as row, i}
        {@const y = phone ? 150 + i * 48 : 114 + i * 40}
        <g data-cleanup-row={row.key} data-state={row.done ? 'done' : 'held'}>
          <rect x={phone ? 16 : 26} y={y} width={phone ? 268 : 444} height={phone ? 40 : 32} rx="7" fill={row.done ? 'var(--accent-soft)' : 'var(--bg)'} stroke={row.done ? 'var(--accent)' : 'var(--faint)'} />
          <text x={phone ? 26 : 36} y={y + (phone ? 16 : 20)} class="mono strong">{row.label}</text>
          <text x={phone ? 26 : 460} y={y + (phone ? 32 : 20)} text-anchor={phone ? 'start' : 'end'} class="tag strong">{row.done ? row.after : row.before}</text>
        </g>
      {/each}
      <rect x={phone ? 8 : 496} y={phone ? 464 : 78} width={phone ? 284 : 208} height={phone ? 150 : 282} rx="10" fill="var(--bg)" stroke="var(--line)" />
      <text x={phone ? 20 : 508} y={phone ? 484 : 100} class="rowlabel">{t('THE ORIGINAL ERROR', '原来的报错')}</text>
      <text x={phone ? 20 : 508} y={phone ? 506 : 126} class="mono strong">started = false</text>
      <text x={phone ? 20 : 508} y={phone ? 526 : 148} class="tag">{t('request route: BLOCKED', '请求路线：阻止')}</text>
      <text x={phone ? 20 : 508} y={phone ? 550 : 182} class="mono">{t('original startup error', '原启动报错')}</text>
      <text x={phone ? 20 : 508} y={phone ? 568 : 204} class="tag">{t('the thinker death from Step 11', '第 11 步的 thinker 退出')}</text>
      <g data-cleanup-result data-state={phase >= 7 ? 'done' : 'held'}>
        <rect x={phone ? 16 : 506} y={phone ? 580 : 218} width={phone ? 268 : 188} height={phone ? 34 : 48} rx="7" fill={phase >= 7 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 7 ? 'var(--accent)' : 'var(--faint)'} />
        {#if phase >= 7}
          <text x={phone ? 150 : 600} y={phone ? 594 : 238} text-anchor="middle" class="tag strong">{t('the code that called start()', '调用 start() 的程序')}</text>
          <text x={phone ? 150 : 600} y={phone ? 608 : 256} text-anchor="middle" class="tag strong">{t('receives the original error', '收到原报错')}</text>
        {:else}
          <text x={phone ? 150 : 600} y={phone ? 602 : 247} text-anchor="middle" class="tag strong">{t('start() is still handling it', 'start() 仍在处理')}</text>
        {/if}
      </g>
      {#if !phone}
        {#if phase >= 1}
          <rect data-cleanup-legend="changed" x="510" y="292" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="526" y="301" class="tag">{t('changed', '已变化')}</text>
        {/if}
        {#if phase < 7}
          <rect data-cleanup-legend="held" x="510" y="324" width="10" height="10" rx="2" fill="var(--bg)" stroke="var(--faint)" />
          <text x="526" y="333" class="tag">{t('not yet changed', '尚未变化')}</text>
        {/if}
      {:else}
        {#if phase >= 1}
          <rect data-cleanup-legend="changed" x="20" y="630" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="36" y="639" class="tag">{t('changed', '已变化')}</text>
        {/if}
        {#if phase < 7}
          <rect data-cleanup-legend="held" x="160" y="630" width="10" height="10" rx="2" fill="var(--bg)" stroke="var(--faint)" />
          <text x="176" y="639" class="tag">{t('not yet changed', '尚未变化')}</text>
        {/if}
      {/if}
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'Rows group work by type; all five exit; calls return.' : 'Rows group work by resource type; all five children exit and every call returns.', '按资源类型分相；五个子进程都退出，调用都返回。')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Next: the same cleanup, one group at a time.', '下一步：同一次清理，按组展开。')}</text>
      {:else if scene === 29}
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={phone ? 14 : 16} />
      <text x={phone ? 16 : 20} y={phone ? 22 : 26} class="rowlabel">{t(phone ? "STEP 14'S FAILED START" : "STEP 14'S FAILED START · SAME FIVE CHILDREN", phone ? '第 14 步 · 五个子进程' : '第 14 步的失败启动 · 同样五个子进程')}</text>
      <text x={phone ? 16 : 20} y={phone ? 42 : 46} class="tag">{t(`join(timeout=${FAILED_START_FIRST_JOIN_TIMEOUT_S}) = wait up to ${FAILED_START_FIRST_JOIN_TIMEOUT_S} s for each child`, `join(timeout=${FAILED_START_FIRST_JOIN_TIMEOUT_S}) = 每个子进程最多等 ${FAILED_START_FIRST_JOIN_TIMEOUT_S} 秒`)}</text>
      <text x={phone ? 16 : 20} y={phone ? 60 : 64} class="tag">{t('one group = its children + message channels', '一组 = 本组子进程 + 传消息的通道')}</text>
      {#each cleanupLegend as item, i}
        <rect data-cleanup-order-legend={item.state} x={phone ? 16 + i * 96 : 440 + i * 100} y={phone ? 70 : 60} width="10" height="10" rx="2" fill={startupFill(item.state)} stroke={startupStroke(item.state)} />
        <text x={phone ? 32 + i * 96 : 456 + i * 100} y={phone ? 79 : 69} class="tag">{item.label}</text>
      {/each}
      {#each cleanupGroups as group}
        {@const panel = phone ? { x: 8, y: 96 + group.groupIndex * 152, w: 284, h: 144 } : { x: 16 + group.groupIndex * 352, y: 86, w: 336, h: 190 }}
        <g data-cleanup-group={group.id}>
          <rect x={panel.x} y={panel.y} width={panel.w} height={panel.h} rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x={panel.x + 12} y={panel.y + 20} class="rowlabel">{t(`GROUP ${group.groupIndex}`, `第 ${group.groupIndex} 组`)} · {group.childCount} {t('children', '个子进程')}</text>
          {#each group.rows as row, rowIndex}
            {@const y = panel.y + (phone ? 30 + rowIndex * 37 : 34 + rowIndex * 47)}
            <g data-cleanup-event={row.key} data-event-order={row.event} data-state={row.state}>
              <rect x={panel.x + 8} y={y} width={panel.w - 16} height={phone ? 32 : 38} rx="7" fill={startupFill(row.state)} stroke={startupStroke(row.state)} />
              <text x={panel.x + 18} y={y + (phone ? 13 : 15)} class="tag strong">{row.event}</text>
              <text x={panel.x + 32} y={y + (phone ? 13 : 15)} class="mono strong">{row.code}</text>
              <text data-cleanup-event-detail x={panel.x + 32} y={y + (phone ? 26 : 30)} class="tag">{row.detail}</text>
            </g>
          {/each}
        </g>
      {/each}
      {@const parentPanel = phone ? { x: 8, y: 400, w: 284, h: 116 } : { x: 16, y: 290, w: 688, h: 80 }}
      <g data-cleanup-parent data-state={cleanupParentState} data-event-order={cleanupParentEvent}>
        <rect x={parentPanel.x} y={parentPanel.y} width={parentPanel.w} height={parentPanel.h} rx="10" fill="var(--bg)" stroke={startupStroke(cleanupParentState)} />
        <text x={parentPanel.x + 12} y={parentPanel.y + 20} class="rowlabel">{cleanupParentEvent} · {t('PARENT RESOURCES', '父资源')}</text>
        <text x={parentPanel.x + parentPanel.w - 12} y={parentPanel.y + 20} text-anchor="end" class="tag strong">{FAILED_START_CLEANUP_GROUPS.map((group) => group.childCount).join(' + ')} = {FAILED_START_CLEANUP_CHILD_COUNT}</text>
        <rect x={parentPanel.x + 10} y={parentPanel.y + 30} width={parentPanel.w - 20} height={phone ? 74 : 40} rx="7" fill={startupFill(cleanupParentState)} stroke={startupStroke(cleanupParentState)} />
        <text data-cleanup-parent-line="1" x={parentPanel.x + 20} y={parentPanel.y + 49} class="tag strong">{cleanupParentLine1}</text>
        <text data-cleanup-parent-line="2" x={parentPanel.x + 20} y={parentPanel.y + (phone ? 65 : 67)} class="tag">{cleanupParentLine2}</text>
        {#if cleanupParentLine3}<text data-cleanup-parent-line="3" x={parentPanel.x + 20} y={parentPanel.y + 81} class="tag">{cleanupParentLine3}</text>{/if}
      </g>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Constructed 2 + 3 · five exits · no model run.' : 'Constructed 2 + 3 partition · source cleanup order · no model run.', phone ? '构造 2 + 3 分组 · 五个退出 · 不运行模型。' : '2 + 3 分组是构造 · 清理顺序来自源码 · 不运行模型。')}</text>
      {:else if scene === 8}
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={16} />
      <text x={phone ? 16 : 20} y={phone ? 24 : 26} class="rowlabel">{t(phone ? 'NEW RUN · one live child' : 'NEW RUN · one group, one live child', phone ? '新例 · 一个存活子进程' : '另一次失败启动 · 一组一个存活子进程')}</text>
      {#if phone}
        <text x="16" y="42" class="tag">{t('terminate() = ask the child to exit', 'terminate() = 让子进程退出')}</text>
        <text x="16" y="60" class="tag">{t('kill() = force the child to stop', 'kill() = 强制子进程停止')}</text>
        <text x="16" y="78" class="tag">{t('join(timeout=N) = wait up to N seconds', 'join(timeout=N) = 最多等 N 秒')}</text>
      {:else}
        <text x="20" y="46" class="tag">{t('terminate() = ask the child to exit · kill() = force it to stop', 'terminate() = 让子进程退出 · kill() = 强制它停止')}</text>
        <text x="20" y="64" class="tag">{t('join(timeout=N) = wait up to N seconds for the child to exit', 'join(timeout=N) = 等子进程退出，最多等 N 秒')}</text>
      {/if}
      <rect x={phone ? 8 : 16} y={phone ? 94 : 88} width={phone ? 284 : 208} height={phone ? 142 : 256} rx="10" fill="var(--bg)" stroke="var(--line)" />
      <text x={phone ? 20 : 28} y={phone ? 116 : 110} class="rowlabel">{t('THE CHILD', '这个子进程')}</text>
      <g data-stubborn-child data-state={stubbornChild.state}>
        <rect x={phone ? 16 : 28} y={phone ? 128 : 124} width={phone ? 268 : 184} height={phone ? 88 : 100} rx="8" fill={stubbornChild.state === 'neutral' ? 'var(--bg)' : startupFill(stubbornChild.state)} stroke={stubbornChild.state === 'neutral' ? 'var(--line)' : startupStroke(stubbornChild.state)} />
        {#if stubbornChild.state !== 'neutral'}
          <rect data-legend-swatch={stubbornChild.state} x={phone ? 26 : 38} y={phone ? 140 : 136} width="10" height="10" rx="2" fill={startupFill(stubbornChild.state)} stroke={startupStroke(stubbornChild.state)} />
        {/if}
        <text data-stubborn-child-title x={stubbornChild.state === 'neutral' ? (phone ? 26 : 38) : (phone ? 44 : 56)} y={phone ? 150 : 148} class="tag strong">{stubbornChild.title}</text>
        <text data-stubborn-child-detail x={phone ? 26 : 38} y={phone ? 174 : 174} class="tag">{stubbornChild.detail}</text>
        <text x={phone ? 26 : 38} y={phone ? 198 : 204} class="tag">{t('join() can return before exit', 'join() 可能在子进程退出前返回')}</text>
      </g>
      <rect x={phone ? 8 : 240} y={phone ? 250 : 88} width={phone ? 284 : 464} height={phone ? 336 : 256} rx="10" fill="var(--bg)" stroke="var(--line)" />
      <text x={phone ? 20 : 252} y={phone ? 272 : 110} class="rowlabel">{t('CLEANUP IN THIS GROUP', '这一组里的清理')}</text>
      {#each stubbornRows as row, i}
        {@const y = phone ? 286 + i * 58 : 122 + i * 42}
        <g data-stubborn-row={row.key} data-state={row.state}>
          <rect x={phone ? 16 : 250} y={y} width={phone ? 268 : 444} height={phone ? 48 : 34} rx="7" fill={startupFill(row.state)} stroke={startupStroke(row.state)} />
          <text x={phone ? 26 : 260} y={y + (phone ? 17 : 14)} class="mono strong">{row.code}</text>
          <rect data-legend-swatch={row.state} x={phone ? 26 : 260} y={y + (phone ? 27 : 21)} width="8" height="8" rx="2" fill={startupFill(row.state)} stroke={startupStroke(row.state)} />
          <text data-stubborn-detail x={phone ? 42 : 274} y={y + (phone ? 39 : 29)} class="tag">{row.detail}</text>
        </g>
      {/each}
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? `${FAILED_START_FIRST_JOIN_TIMEOUT_S} and ${FAILED_START_SECOND_JOIN_TIMEOUT_S} are wait limits, not measured times.` : `Source-derived branch; ${FAILED_START_FIRST_JOIN_TIMEOUT_S} and ${FAILED_START_SECOND_JOIN_TIMEOUT_S} are timeout arguments, not measured durations.`, `${FAILED_START_FIRST_JOIN_TIMEOUT_S} 和 ${FAILED_START_SECOND_JOIN_TIMEOUT_S} 是等待上限，不是实测耗时。`)}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Next: a cleanup call fails after startup fails.', '下一步：启动失败后，一个清理调用也失败。')}</text>
      {:else if scene === 9}
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={16} />
      <text x={phone ? 16 : 20} y={phone ? 24 : 26} class="rowlabel">{t(phone ? 'NEW FAILED START' : 'NEW FAILED START · coordinator.stop() also fails', phone ? '新的失败启动 · 停止也失败' : '另一次失败启动 · coordinator.stop() 也失败')}</text>
      <text x={phone ? 16 : 20} y={phone ? 44 : 46} class="tag">{t('cleanup error = a second error while returning resources', '清理报错 = 归还资源时出现的第二个报错')}</text>
      <text x={phone ? 16 : 20} y={phone ? 62 : 64} class="tag">{t('original error = why startup failed · start() keeps it', '原启动报错 = 启动失败的原因 · start() 保留它')}</text>
      {#if phone}<text x="16" y="80" class="tag">{t('Two errors in this run; only one reaches the caller', '本例有两个报错，只有一个交给调用方')}</text>{/if}
      <rect x={phone ? 8 : 16} y={phone ? 94 : 84} width={phone ? 284 : 430} height={phone ? 280 : 232} rx="10" fill="var(--bg)" stroke="var(--line)" />
      <text x={phone ? 20 : 28} y={phone ? 116 : 106} class="rowlabel">{t('CLEANUP AFTER THE STARTUP ERROR', '启动报错后的清理')}</text>
      <g data-cleanup-error="completion" data-state="done">
        <rect x={phone ? 16 : 26} y={phone ? 128 : 118} width={phone ? 268 : 410} height={phone ? 48 : 36} rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 26 : 36} y={phone ? 148 : 140} class="mono strong">completion task</text>
        <text x={phone ? 26 : 424} y={phone ? 166 : 140} text-anchor={phone ? 'start' : 'end'} class="tag">{t('cancelled before this step', '本步之前已取消')}</text>
      </g>
      <g data-cleanup-error="stop" data-state={cleanupStopState}>
        <rect x={phone ? 16 : 26} y={phone ? 188 : 164} width={phone ? 268 : 410} height={phone ? 94 : 64} rx="7" fill={startupFill(cleanupStopState)} stroke={startupStroke(cleanupStopState)} />
        <text x={phone ? 26 : 36} y={phone ? 210 : 186} class="mono strong">coordinator.stop()</text>
        <rect data-legend-swatch={cleanupStopState} x={phone ? 26 : 36} y={phone ? 220 : 196} width="10" height="10" rx="2" fill={startupFill(cleanupStopState)} stroke={startupStroke(cleanupStopState)} />
        <text data-cleanup-stop-detail x={phone ? 44 : 54} y={phone ? 231 : 207} class="tag strong">{cleanupStopDetail}</text>
        {#if phase >= 3}<text x={phone ? 26 : 36} y={phone ? 263 : 220} class="tag">{t('cleanup continues', '继续清理')}</text>{/if}
      </g>
      <g data-cleanup-error="directory" data-state={cleanupDirectoryState}>
        <rect x={phone ? 16 : 26} y={phone ? 294 : 238} width={phone ? 268 : 410} height={phone ? 68 : 54} rx="7" fill={startupFill(cleanupDirectoryState)} stroke={startupStroke(cleanupDirectoryState)} />
        <text x={phone ? 26 : 36} y={phone ? 316 : 260} class="mono strong">runtime directory</text>
        <rect data-legend-swatch={cleanupDirectoryState} x={phone ? 26 : 36} y={phone ? 326 : 268} width="10" height="10" rx="2" fill={startupFill(cleanupDirectoryState)} stroke={startupStroke(cleanupDirectoryState)} />
        <text data-cleanup-directory-detail x={phone ? 44 : 54} y={phone ? 338 : 280} class="tag strong">{phase >= 4 ? t('close() returned in this example', '本例中 close() 已返回') : t('open · close not reached', '仍开着 · 尚未关闭')}</text>
      </g>
      <rect x={phone ? 8 : 462} y={phone ? 386 : 84} width={phone ? 284 : 242} height={phone ? 160 : 232} rx="10" fill="var(--bg)" stroke="var(--line)" />
      <text x={phone ? 20 : 474} y={phone ? 408 : 106} class="rowlabel">{FAILED_START_ERROR_COUNT} {t('ERRORS IN THIS RUN', '个报错')}</text>
      <text x={phone ? 20 : 474} y={phone ? 430 : 130} class="tag strong">1 · {t('ORIGINAL STARTUP ERROR', '原启动报错')}</text>
      <text data-cleanup-original-message x={phone ? 20 : 474} y={phone ? 452 : 152} class="mono strong">{FAILED_START_ORIGINAL_ERROR}</text>
      <text x={phone ? 20 : 474} y={phone ? 472 : 172} class="tag">{t('why start() failed', 'start() 失败的原因')}</text>
      <text x={phone ? 20 : 474} y={phone ? 494 : 204} class="tag strong">2 · {t('CLEANUP ERROR', '清理报错')}</text>
      <text data-cleanup-error-message x={phone ? 20 : 474} y={phone ? 516 : 226} class="mono strong">{phase >= 2 ? FAILED_START_CLEANUP_ERROR : t('not raised yet', '尚未出现')}</text>
      <text x={phone ? 20 : 474} y={phone ? 536 : 246} class="tag">{t('constructed second error', '构造的第二个报错')}</text>
      {#if !phone && phase >= 5}
        <text x="474" y="282" class="tag strong">{FAILED_START_DELIVERED_ERROR_COUNT} {t('original delivered', '个原报错交给调用方')}</text>
        <text x="474" y="302" class="tag strong">{FAILED_START_SUPPRESSED_ERROR_COUNT} {t('cleanup error ignored', '个清理报错被忽略')}</text>
      {/if}
      <g data-cleanup-error="caller" data-state={cleanupCallerState}>
        <rect x={phone ? 8 : 16} y={phone ? 558 : 328} width={phone ? 284 : 688} height={phone ? 88 : 34} rx="8" fill={startupFill(cleanupCallerState)} stroke={startupStroke(cleanupCallerState)} />
        <text x={phone ? 20 : 28} y={phone ? 580 : 350} class="rowlabel">{t('CALLER OF start()', '调用 start() 的程序')}</text>
        <text x={phone ? 20 : 170} y={phone ? 600 : 350} class="mono strong">started = false</text>
        <text x={phone ? 20 : 304} y={phone ? 620 : 350} class="tag">{t('request route: BLOCKED', '请求路线：阻止')}</text>
        <text data-cleanup-caller-detail x={phone ? 20 : 490} y={phone ? 640 : 350} class="tag strong">{phase >= 5 ? t('original received · cleanup ignored', '收到原报错 · 清理报错已忽略') : t('waiting for start() to finish', '等待 start() 结束')}</text>
      </g>
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'Source-derived · no test · close() returns here.' : 'Source-derived branch · no public test or model run; directory close returns here.', '按源码构造 · 没有公开测试或模型运行 · 本例目录关闭正常返回。')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Next: a shared-weight start uses two waves.', '下一步：共享权重的启动分两批。')}</text>
      {:else if scene === 10}
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={16} />
      <text x={phone ? 16 : 20} y="26" class="rowlabel">{t(phone ? 'One GPU · two waves' : 'Constructed · one GPU · two processes share weights', '同一块 GPU · 两批启动')}</text>
      <text x={phone ? 16 : 20} y={phone ? 44 : 46} class="tag">{t('weight sharing = processes use the same model weights', '共享权重 = 多个进程使用同一份模型权重')}</text>
      {#if phone}
        <text x="16" y="62" class="tag">{t('wave = processes spawned together', 'wave = 一起启动的进程')}</text>
        <text data-weight-share="wave-count" x="16" y="84" class="tag strong">waves ready = {weightShareWaveReadyCount} / {WEIGHT_SHARE_STARTUP_WAVE_COUNT}</text>
      {:else}
        <text x="20" y="64" class="tag">{t('wave = processes spawned together · ready = finished starting', 'wave = 一起启动的进程 · ready = 启动完成')}</text>
        <text data-weight-share="wave-count" x="20" y="82" class="tag strong">waves ready = {weightShareWaveReadyCount} / {WEIGHT_SHARE_STARTUP_WAVE_COUNT} · {WEIGHT_SHARE_STARTUP_WAVES.map((wave) => wave.processCount).join(' + ')} = {WEIGHT_SHARE_STARTUP_PROCESS_COUNT} {t('processes', '个进程')}</text>
      {/if}
      {#each weightShareWaves as wave, i}
        {@const panel = phone ? { x: 8, y: 104 + i * 166, w: 284, h: 146 } : { x: 16 + i * 352, y: 96, w: 336, h: 142 }}
        <g data-weight-share-wave={wave.role} data-state={wave.state}>
          <rect x={panel.x} y={panel.y} width={panel.w} height={panel.h} rx="10" fill="var(--bg)" stroke={startupStroke(wave.state)} />
          <text x={panel.x + 12} y={panel.y + 22} class="rowlabel">WAVE {wave.wave} · {t(wave.role === 'leader' ? 'first process' : 'second process', wave.role === 'leader' ? '第一个进程' : '第二个进程')}</text>
          <text x={panel.x + 12} y={panel.y + 42} class="tag">{wave.processCount} {t('process', '个进程')} · {wave.action}</text>
          <rect x={panel.x + 10} y={panel.y + 54} width={panel.w - 20} height="56" rx="7" fill={startupFill(wave.state)} stroke={startupStroke(wave.state)} />
          <text x={panel.x + 20} y={panel.y + 75} class="mono strong">{wave.state === 'pending' ? 'spawn: not reached' : wave.state === 'current' ? 'spawn → wait_wave_ready' : 'ready ✓'}</text>
          <rect data-legend-swatch={wave.state} x={panel.x + 20} y={panel.y + 87} width="10" height="10" rx="2" fill={startupFill(wave.state)} stroke={startupStroke(wave.state)} />
          <text x={panel.x + 36} y={panel.y + 97} class="tag">{wave.state === 'done' ? t('this wave finished', '这一批已就绪') : wave.state === 'current' ? t('starting…', '启动中…') : wave.role === 'leader' ? t('not started yet', '尚未启动') : t('waiting for the previous wave', '等待前一批')}</text>
          <text x={panel.x + 12} y={panel.y + 130} class="tag strong">wave {wave.wave} / {WEIGHT_SHARE_STARTUP_WAVE_COUNT}</text>
        </g>
      {/each}
      {@const registerPanel = phone ? { x: 8, y: 448, w: 284, h: 82 } : { x: 16, y: 258, w: 336, h: 108 }}
      {@const startedPanel = phone ? { x: 8, y: 540, w: 284, h: 84 } : { x: 368, y: 258, w: 336, h: 108 }}
      <g data-weight-share-registration data-state={weightShareRegisterState}>
        <rect x={registerPanel.x} y={registerPanel.y} width={registerPanel.w} height={registerPanel.h} rx="10" fill="var(--bg)" stroke={startupStroke(weightShareRegisterState)} />
        <text x={registerPanel.x + 12} y={registerPanel.y + 20} class="rowlabel">{t('AFTER BOTH WAVES', '两批都就绪以后')}</text>
        <rect x={registerPanel.x + 10} y={registerPanel.y + 30} width={registerPanel.w - 20} height={phone ? 40 : 60} rx="7" fill={startupFill(weightShareRegisterState)} stroke={startupStroke(weightShareRegisterState)} />
        <text x={registerPanel.x + 20} y={registerPanel.y + 47} class="mono strong">register_stage</text>
        <rect data-legend-swatch={weightShareRegisterState} x={registerPanel.x + 20} y={registerPanel.y + 54} width="10" height="10" rx="2" fill={startupFill(weightShareRegisterState)} stroke={startupStroke(weightShareRegisterState)} />
        <text x={registerPanel.x + 36} y={registerPanel.y + 64} class="tag">{phase >= 5 ? t('all stage addresses stored', '记下所有 stage 地址') : t('not reached', '尚未走到')}</text>
        {#if !phone}<text x={registerPanel.x + 20} y={registerPanel.y + 82} class="tag">{WEIGHT_SHARE_STARTUP_WAVES.map((wave) => wave.processCount).join(' + ')} = {WEIGHT_SHARE_STARTUP_PROCESS_COUNT} {t('processes', '个进程')}</text>{/if}
      </g>
      <g data-weight-share-started data-state={phase >= 6 ? 'done' : 'pending'} data-request-route={phase >= 6 ? 'open' : 'closed'}>
        <rect x={startedPanel.x} y={startedPanel.y} width={startedPanel.w} height={startedPanel.h} rx="10" fill="var(--bg)" stroke={startupStroke(phase >= 6 ? 'done' : 'pending')} />
        <text x={startedPanel.x + 12} y={startedPanel.y + 20} class="rowlabel">{t('THEN THE RUNNER STARTS', '随后 runner 完成启动')}</text>
        <rect x={startedPanel.x + 10} y={startedPanel.y + 30} width={startedPanel.w - 20} height={phone ? 40 : 60} rx="7" fill={startupFill(phase >= 6 ? 'done' : 'pending')} stroke={startupStroke(phase >= 6 ? 'done' : 'pending')} />
        <text x={startedPanel.x + 20} y={startedPanel.y + 47} class="mono strong">started = {phase >= 6}</text>
        <rect data-legend-swatch={phase >= 6 ? 'done' : 'pending'} x={startedPanel.x + 20} y={startedPanel.y + 54} width="10" height="10" rx="2" fill={startupFill(phase >= 6 ? 'done' : 'pending')} stroke={startupStroke(phase >= 6 ? 'done' : 'pending')} />
        <text x={startedPanel.x + 36} y={startedPanel.y + 64} class="tag">{phase >= 6 ? t('request route: OPEN', '请求路线：开放') : t('request route: closed', '请求路线：关闭')}</text>
        {#if !phone}<text x={startedPanel.x + 20} y={startedPanel.y + 82} class="tag">{phase >= 6 ? t('next: the leader dies in wave 2', '下一步：leader 在第 2 批退出') : t('registration comes first', '先完成注册')}</text>{/if}
      </g>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Constructed example · code order, not a model launch.', '构造例 · 展示代码顺序，不是本机模型运行。')}</text>
      {:else if scene === 35}
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={16} />
      <text x={phone ? 16 : 20} y={phone ? 20 : 26} class="rowlabel">{t(phone ? 'weight_share = on · test' : 'PUBLIC TEST · weight_share = on · reported_failure = false', phone ? '公开测试 · weight_share = on' : '公开测试 · weight_share = on · reported_failure = false')}</text>
      {#if phone}
        <text x="16" y="34" class="tag">reported_failure = false</text>
        <text x="16" y="47" class="tag">{t('leader wave → follower wave', 'leader 批 → follower 批')}</text>
        <text x="16" y="60" class="tag">{t('ready list checks across waves', '就绪名单跨批次检查')}</text>
        <text data-shared-ready-count x="16" y="74" class="tag strong">{t(`ready-list entries = ${sharedReadyGroupCount} / ${READY_GROUP_STARTUP_GROUP_COUNT}`, `名单条目 = ${sharedReadyGroupCount} / ${READY_GROUP_STARTUP_GROUP_COUNT}`)}</text>
      {:else}
        <text x="20" y="46" class="tag">{t('Two waves: leader, then follower · ready list = groups kept for checks in later waves', '两批：先 leader，后 follower · 就绪名单 = 后续批次继续检查的进程组')}</text>
        <text x="20" y="64" class="tag">{t('wait_wave_ready() checks that list · cancelling a wait does not stop its process', 'wait_wave_ready() 检查这份名单 · 取消等待不会让进程停止')}</text>
        <text data-shared-ready-count x="20" y="82" class="tag strong">{t(`ready-list entries = ${sharedReadyGroupCount} / ${READY_GROUP_STARTUP_GROUP_COUNT}`, `名单条目 = ${sharedReadyGroupCount} / ${READY_GROUP_STARTUP_GROUP_COUNT}`)}</text>
      {/if}
      {#each sharedReadyGroupRows as row, i}
        {@const panel = phone ? { x: 8, y: 84 + i * 68, w: 284, h: 64 } : { x: 16 + i * 352, y: 96, w: 336, h: 142 }}
        <g data-shared-ready-group={row.name} data-wave={i + 1} data-state={row.state}>
          <rect x={panel.x} y={panel.y} width={panel.w} height={panel.h} rx="10" fill="var(--bg)" stroke={startupStroke(row.state)} />
          {#if phone}
            <text x={panel.x + 12} y={panel.y + 14} class="rowlabel">{row.title}</text>
            <text data-shared-ready-process x={panel.x + 12} y={panel.y + 27} class="tag">{row.processStatus}</text>
            <rect data-shared-ready-wait-state={row.waitState} x={panel.x + 10} y={panel.y + 32} width={panel.w - 20} height="28" rx="7" fill={startupFill(row.waitState)} stroke={startupStroke(row.waitState)} stroke-dasharray={row.waitState === 'cancelled' ? '3 2' : null} />
            <rect data-legend-swatch={row.waitState} x={panel.x + 18} y={panel.y + 38} width="8" height="8" rx="2" fill={startupFill(row.waitState)} stroke={startupStroke(row.waitState)} stroke-dasharray={row.waitState === 'cancelled' ? '3 2' : null} />
            <text data-shared-ready-status x={panel.x + 32} y={panel.y + 46} class="mono strong">{row.code}</text>
            <text data-shared-ready-detail x={panel.x + 32} y={panel.y + 58} class="tag">{row.detail}</text>
          {:else}
            <text x={panel.x + 12} y={panel.y + 22} class="rowlabel">{row.title}</text>
            <text data-shared-ready-process x={panel.x + 12} y={panel.y + 42} class="tag">{row.processStatus}</text>
            <rect data-shared-ready-wait-state={row.waitState} x={panel.x + 10} y={panel.y + 54} width={panel.w - 20} height="56" rx="7" fill={startupFill(row.waitState)} stroke={startupStroke(row.waitState)} stroke-dasharray={row.waitState === 'cancelled' ? '3 2' : null} />
            <text data-shared-ready-status x={panel.x + 20} y={panel.y + 75} class="mono strong">{row.code}</text>
            <rect data-legend-swatch={row.waitState} x={panel.x + 20} y={panel.y + 87} width="10" height="10" rx="2" fill={startupFill(row.waitState)} stroke={startupStroke(row.waitState)} stroke-dasharray={row.waitState === 'cancelled' ? '3 2' : null} />
            <text data-shared-ready-detail x={panel.x + 36} y={panel.y + 97} class="tag">{row.detail}</text>
            <text x={panel.x + 12} y={panel.y + 130} class="tag">{i === 0 ? t('ready in wave 1 · checked again in wave 2', '第 1 批就绪 · 第 2 批继续检查') : t('wave 2 · the other wait', '第 2 批 · 另一个等待')}</text>
          {/if}
        </g>
      {/each}
      {@const registerPanel = phone ? { x: 8, y: 224, w: 138, h: 66 } : { x: 16, y: 258, w: 336, h: 108 }}
      {@const startedPanel = phone ? { x: 154, y: 224, w: 138, h: 66 } : { x: 368, y: 258, w: 336, h: 108 }}
      <g data-shared-ready-registration data-state="unreached">
        <rect x={registerPanel.x} y={registerPanel.y} width={registerPanel.w} height={registerPanel.h} rx="10" fill="var(--bg)" stroke={startupStroke('pending')} />
        <text x={registerPanel.x + 12} y={registerPanel.y + (phone ? 16 : 20)} class="rowlabel">{t('REGISTRATION', '注册')}</text>
        <rect x={registerPanel.x + 10} y={registerPanel.y + (phone ? 24 : 30)} width={registerPanel.w - 20} height={phone ? 34 : 60} rx="7" fill={startupFill('pending')} stroke={startupStroke('pending')} />
        <text x={registerPanel.x + 20} y={registerPanel.y + (phone ? 38 : 47)} class="mono strong">register_stage</text>
        <rect data-legend-swatch="pending" x={registerPanel.x + 20} y={registerPanel.y + (phone ? 42 : 54)} width="10" height="10" rx="2" fill={startupFill('pending')} stroke={startupStroke('pending')} />
        <text x={registerPanel.x + 36} y={registerPanel.y + (phone ? 53 : 64)} class="tag">{phase >= 4 ? t(phone ? 'skipped' : 'not reached after the error', phone ? '已跳过' : '报错后不会执行') : t('not reached', '尚未执行')}</text>
      </g>
      <g data-shared-ready-started data-state="unreached" data-request-route="closed">
        <rect x={startedPanel.x} y={startedPanel.y} width={startedPanel.w} height={startedPanel.h} rx="10" fill="var(--bg)" stroke={startupStroke('pending')} />
        <text x={startedPanel.x + 12} y={startedPanel.y + (phone ? 16 : 20)} class="rowlabel">{t('RUNNER START', 'runner 启动')}</text>
        <rect x={startedPanel.x + 10} y={startedPanel.y + (phone ? 24 : 30)} width={startedPanel.w - 20} height={phone ? 34 : 60} rx="7" fill={startupFill('pending')} stroke={startupStroke('pending')} />
        <text x={startedPanel.x + 20} y={startedPanel.y + (phone ? 38 : 47)} class="mono strong">started = false</text>
        <rect data-legend-swatch="pending" x={startedPanel.x + 20} y={startedPanel.y + (phone ? 42 : 54)} width="10" height="10" rx="2" fill={startupFill('pending')} stroke={startupStroke('pending')} />
        <text x={startedPanel.x + 36} y={startedPanel.y + (phone ? 53 : 64)} class="tag">{t(phone ? 'route: closed' : 'request route: closed', phone ? '路线：关闭' : '请求路线：未开放')}</text>
      </g>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Test: error; rest: source · no model; cleanup omitted.' : 'Public test · error asserted; intermediate states from source · no model run; cleanup omitted.', phone ? '报错来自测试 · 其余来自源码 · 不运行模型，不画清理。' : '公开测试断言报错 · 中间状态来自源码 · 不运行模型，不画清理。')}</text>
      {:else if scene === 36}
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={phone ? 14 : 16} />
      <text x={phone ? 12 : 20} y={phone ? 20 : 26} class="rowlabel">{t(phone ? 'RETIREMENT FAILURE' : 'SOURCE-DERIVED · retirement failure in a failed start', phone ? '退役失败' : '按源码构造 · 失败启动中的退役失败')}</text>
      <text x={phone ? 12 : 20} y={phone ? 40 : 48} class="tag">{t("retire = try to clear the child's GPU state", '退役 = 尝试清理子进程的 GPU 状态')}</text>
      <text x={phone ? 12 : 20} y={phone ? 56 : 66} class="tag">{t('return = end this helper, not the whole runner', '返回 = 只结束这个清理函数，不是整个 runner')}</text>
      <rect x={phone ? 8 : 16} y={phone ? 60 : 82} width={phone ? 284 : 688} height={phone ? 32 : 56} rx="9" fill="var(--bg)" stroke="var(--line)" />
      <text x={phone ? 20 : 28} y={phone ? 82 : 105} class="mono strong">MPS enabled · {MPS_CLEANUP_PROCESS_COUNT} {t('live child', '个存活子进程')}: {MPS_CLEANUP_PROCESS_NAME}</text>
      {#if !phone}<text x="28" y="125" class="tag">{t('The same child continues through every card.', '每张卡都在处理同一个子进程。')}</text>{/if}
      {#each mpsRetireFailureEvents as event, i}
        {@const panel = phone ? { x: 8, y: 100 + i * 50, w: 284, h: 42 } : { x: 16 + i * 232, y: 158, w: 224, h: 116 }}
        <g data-mps-retire-failure-event={event.key} data-state={event.state}>
          <rect x={panel.x} y={panel.y} width={panel.w} height={panel.h} rx="9" fill={startupFill(event.state)} stroke={startupStroke(event.state)} />
          <text x={panel.x + 10} y={panel.y + (phone ? 13 : 20)} class="rowlabel">{event.title}</text>
          <text data-mps-retire-failure-code x={panel.x + 10} y={panel.y + (phone ? 26 : 43)} class="mono">{event.code}</text>
          <rect data-legend-swatch={event.state} x={panel.x + 10} y={panel.y + (phone ? 30 : 61)} width={phone ? 8 : 10} height={phone ? 8 : 10} rx="2" fill={startupFill(event.state)} stroke={startupStroke(event.state)} />
          <text data-mps-retire-failure-detail x={panel.x + (phone ? 24 : 26)} y={panel.y + (phone ? 38 : 72)} class="tag strong">{event.detail}</text>
        </g>
      {/each}
      <text x={phone ? 8 : 18} y={phone ? 258 : 314} class="pt">·</text>
      <text x={phone ? 22 : 36} y={phone ? 258 : 314} class="tag strong">{t('terminate still runs after a failed retirement.', '退役失败后，terminate 仍会执行。')}</text>
      <text x={phone ? 8 : 18} y={phone ? 274 : 336} class="pt">·</text>
      <text x={phone ? 22 : 36} y={phone ? 274 : 336} class="tag">{t('CUDA state: not proved · later cleanup: not drawn', 'GPU 状态：尚未证明 · 后续清理：不画')}</text>
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'Source-derived · no matching public test.' : 'Source-derived failure branch · no specific public test is claimed.', phone ? '按源码构造 · 没有对应的公开测试。' : '按源码构造的失败分支 · 不声称有对应的公开测试。')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'No model run · next: each wave’s timeout.' : 'No model or GPU run · next: each wave’s start timeout.', phone ? '没有运行模型 · 下一步：每批 timeout。' : '没有运行模型或 GPU · 下一步：每批的启动 timeout。')}</text>
      {:else if scene === 33}
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={phone ? 14 : 16} />
      <text x={phone ? 12 : 20} y={phone ? 22 : 26} class="rowlabel">{t(phone ? 'PUBLIC TEST · normal stop' : 'PUBLIC TEST · normal stop with a second interrupt', phone ? '公开测试 · 正常停止' : '公开测试 · 正常停止时再次中断')}</text>
      <text x={phone ? 10 : 10} y={phone ? 43 : 48} class="pt">·</text>
      <text x={phone ? 22 : 28} y={phone ? 43 : 48} class="tag">{t(phone ? 'second interrupt = cancel during stop' : 'second interrupt = another cancel while stop is running', phone ? '再次中断 = stop 运行时取消' : '再次中断 = stop 正在运行时又收到取消')}</text>
      <text x={phone ? 10 : 10} y={phone ? 63 : 66} class="pt">·</text>
      <text x={phone ? 22 : 28} y={phone ? 63 : 66} class="tag">{t(phone ? 'helper = finish cleanup despite cancel' : 'finish_despite_cancellation = let cleanup finish first', phone ? 'helper = 收到取消也完成清理' : 'finish_despite_cancellation = 收到取消也先完成清理')}</text>
      <rect x={phone ? 8 : 16} y={phone ? 82 : 80} width={phone ? 284 : 688} height={phone ? 52 : 46} rx="10" fill="var(--bg)" stroke="var(--line)" />
      <text data-normal-stop-held={phase >= 5 ? MPS_NORMAL_STOP_FINAL_LEASE_COUNT : MPS_NORMAL_STOP_INITIAL_LEASE_COUNT} x={phone ? 20 : 28} y={phone ? 103 : 100} class="mono strong">MPS enabled · {phase >= 5 ? `${MPS_NORMAL_STOP_FINAL_LEASE_COUNT} ${t('resources held', '份资源占用')}` : `${MPS_NORMAL_STOP_INITIAL_LEASE_COUNT} ${t('resource held', '份资源占用')}`}</text>
      <text data-normal-stop-started={phase >= 1 ? 'false' : 'true'} x={phone ? 20 : 692} y={phone ? 123 : 120} text-anchor={phone ? 'start' : 'end'} class="tag strong">started = {phase >= 1 ? 'false' : 'true'}</text>
      {#each normalStopEvents as event, i}
        {@const panel = phone
          ? { x: 8, y: 154 + i * 68, w: 284, h: 58 }
          : i < 4
            ? { x: 11 + i * 176, y: 140, w: 170, h: 74 }
            : { x: 11 + (i - 4) * 232, y: 230, w: 222, h: 74 }}
        <g data-normal-stop-event={event.key} data-state={event.state} data-order={event.doneAt}>
          <rect x={panel.x} y={panel.y} width={panel.w} height={panel.h} rx="9" fill={startupFill(event.state)} stroke={startupStroke(event.state)} />
          <text x={panel.x + 10} y={panel.y + 18} class="rowlabel">{event.title}</text>
          <text data-normal-stop-code x={panel.x + 10} y={panel.y + (phone ? 36 : 39)} class="mono">{event.code}</text>
          <rect data-legend-swatch={event.state} x={panel.x + 10} y={panel.y + (phone ? 43 : 48)} width="9" height="9" rx="2" fill={startupFill(event.state)} stroke={startupStroke(event.state)} />
          <text data-normal-stop-detail x={panel.x + 25} y={panel.y + (phone ? 51 : 57)} class="tag strong">{event.detail ?? (phase >= event.doneAt ? event.done : event.pending)}</text>
        </g>
      {/each}
      {@const outcome = phone ? { x: 8, y: 636, w: 284, h: 96 } : { x: 11, y: 320, w: 686, h: 78 }}
      <g data-normal-stop-outcome={phase >= 9 ? 'done' : 'pending'}>
        <rect x={outcome.x} y={outcome.y} width={outcome.w} height={outcome.h} rx="10" fill={phase >= 9 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 9 ? 'var(--accent)' : 'var(--line)'} />
        <text data-normal-stop-outcome-title={phase >= 9 ? 'finished' : 'pending'} x={outcome.x + 12} y={outcome.y + 20} class="rowlabel">{phase >= 9 ? t('OUTCOME · CLEANUP FINISHED', '结果 · 清理完成') : t('CLEANUP OUTCOME', '清理结果')}</text>
        {#if phase >= 9}
          <text data-normal-stop-error={MPS_NORMAL_STOP_CANCEL_ERROR} data-normal-stop-final-leases={MPS_NORMAL_STOP_FINAL_LEASE_COUNT} x={outcome.x + 12} y={outcome.y + 48} class="tag strong">{MPS_NORMAL_STOP_CANCEL_ERROR} {t('to caller', '交给调用方')} · {MPS_NORMAL_STOP_FINAL_LEASE_COUNT} {t('MPS resources held', '份 MPS 资源占用')}</text>
        {:else}
          <text x={outcome.x + 12} y={outcome.y + 44} class="tag">{t('not finished yet', '尚未完成')}</text>
        {/if}
      </g>
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'Public test · cancel during shutdown_stages.' : 'Public test · stop is cancelled while shutdown_stages is waiting.', phone ? '公开测试 · 等待 shutdown_stages 时取消。' : '公开测试 · 等待 shutdown_stages 时取消 stop。')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'No model run · next: another stop.' : 'No model or GPU run · next: another stop() after cleanup.', phone ? '没有运行模型 · 下一步：再次 stop。' : '没有运行模型或 GPU · 下一步：清理后再次 stop。')}</text>
      {:else if scene === 37}
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={phone ? 14 : 16} />
      <text x={phone ? 12 : 20} y={phone ? 18 : 26} class="rowlabel">{t(phone ? 'AFTER SUCCESSFUL CLEANUP' : 'SOURCE-DERIVED · a second call after successful cleanup', phone ? '成功清理之后' : '按源码构造 · 成功清理后再次调用')}</text>
      <text x={phone ? 12 : 20} y={phone ? 34 : 48} class="tag">{t('second stop = call stop() again after cleanup', '再次停止 = 清理完成后又调用一次 stop()')}</text>
      <g data-repeat-stop-initial="cleaned">
        <rect x={phone ? 8 : 16} y={phone ? 46 : 66} width={phone ? 284 : 688} height={phone ? 46 : 70} rx="9" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 20 : 28} y={phone ? 64 : 88} class="mono strong">started = false · MPS held = {MPS_NORMAL_STOP_FINAL_LEASE_COUNT}</text>
        <text x={phone ? 20 : 28} y={phone ? 82 : 112} class="tag">groups = [] · {t('runtime dir closed', '运行目录已关闭')}</text>
      </g>
      {#each [
        { key: 'call', title: t('1 · SECOND stop()', '1 · 第二次 stop()') },
        { key: 'guard', title: t('2 · if not started', '2 · if not started') },
        { key: 'return', title: t('3 · RETURN', '3 · 返回') },
      ] as event, i}
        {@const state = event.key === 'call' ? (phase >= 1 ? 'done' : 'current') : event.key === 'guard' ? (phase >= 2 ? 'done' : phase === 1 ? 'current' : 'pending') : (phase >= 2 ? 'done' : 'pending')}
        {@const detail = event.key === 'call'
          ? (phase >= 1 ? t('call received', '收到调用') : t('call arrives', '调用到达'))
          : event.key === 'guard'
            ? (phase >= 2 ? t('true · skip teardown', 'true · 跳过 teardown') : phase === 1 ? t('not started = true', 'not started = true') : t('not checked', '尚未检查'))
            : (phase >= 2 ? t('leave stop() now', '立即离开 stop()') : t('not reached', '尚未走到'))}
        {@const panel = phone ? { x: 8, y: 102 + i * 44, w: 284, h: 38 } : { x: 16 + i * 232, y: 156, w: 224, h: 96 }}
        <g data-repeat-stop-event={event.key} data-state={state}>
          <rect x={panel.x} y={panel.y} width={panel.w} height={panel.h} rx="9" fill={startupFill(state)} stroke={startupStroke(state)} />
          <text x={panel.x + 10} y={panel.y + (phone ? 12 : 20)} class="rowlabel">{event.title}</text>
          <rect data-legend-swatch={state} x={panel.x + 10} y={panel.y + (phone ? 20 : 36)} width={phone ? 8 : 10} height={phone ? 8 : 10} rx="2" fill={startupFill(state)} stroke={startupStroke(state)} />
          <text data-repeat-stop-detail x={panel.x + (phone ? 23 : 28)} y={panel.y + (phone ? 29 : 47)} class="tag strong">{detail}</text>
          {#if !phone}<text x={panel.x + 12} y={panel.y + 72} class="tag">{event.key === 'call' ? t('the same runner', '同一个 runner') : event.key === 'guard' ? t('the first line of stop()', 'stop() 的第一行') : t('no cleanup below this line', '不执行这行之后的清理')}</text>{/if}
        </g>
      {/each}
      <g data-repeat-stop-outcome={phase >= 2 ? 'returned' : 'pending'}>
        <rect x={phone ? 8 : 16} y={phone ? 238 : 272} width={phone ? 284 : 688} height={phone ? 28 : 58} rx="9" fill={phase >= 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
        {#if !phone}<text x="28" y="290" class="rowlabel">{t('THIS SECOND CALL', '这一次调用')}</text>{/if}
        <text data-repeat-stop-teardowns={MPS_REPEAT_STOP_TEARDOWN_CALL_COUNT} data-repeat-stop-closes={MPS_REPEAT_STOP_RESOURCE_CLOSE_COUNT} x={phone ? 20 : 28} y={phone ? 256 : 315} class="tag strong">{MPS_REPEAT_STOP_TEARDOWN_CALL_COUNT} {t('teardowns', '次 teardown')} · {MPS_REPEAT_STOP_RESOURCE_CLOSE_COUNT} {t('resource closes', '次资源关闭')} · {t('state unchanged', '状态不变')}</text>
      </g>
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'Source guard · no matching public test.' : 'Source-derived guard after successful cleanup · no specific public test is claimed.', phone ? '源码里的判断 · 没有对应的公开测试。' : '成功清理后的源码判断 · 不声称有对应的公开测试。')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'No model run · next: request route.' : 'No model or GPU run · next: the request route.', phone ? '没有运行模型 · 下一步：请求路线。' : '没有运行模型或 GPU · 下一步：请求路线。')}</text>
      {:else if scene === 32}
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={phone ? 14 : 16} />
      <text x={phone ? 12 : 20} y={phone ? 22 : 26} class="rowlabel">{t(phone ? 'PUBLIC MPS TESTS' : 'PUBLIC MPS TESTS · failed start with one live child', phone ? '公开 MPS 测试 · 失败启动' : '公开 MPS 测试 · 一个存活子进程的失败启动')}</text>
      <text x={phone ? 12 : 20} y={phone ? 42 : 48} class="tag">{t('retire = clear the child’s GPU state before terminate', '退役 = 在 terminate 前清理子进程的 GPU 状态')}</text>
      <text x={phone ? 12 : 20} y={phone ? 62 : 66} class="tag">{t('attempts = processes the runner tried to start', '启动尝试 = runner 试过启动的进程')}</text>
      <rect x={phone ? 8 : 16} y={phone ? 82 : 80} width={phone ? 284 : 688} height={phone ? 52 : 46} rx="10" fill="var(--bg)" stroke="var(--line)" />
      <text x={phone ? 20 : 28} y={phone ? 103 : 100} class="mono strong">MPS enabled · {MPS_CLEANUP_PROCESS_COUNT} {t('live child', '个存活子进程')}: {MPS_CLEANUP_PROCESS_NAME}</text>
      <text data-mps-cleanup-original={MPS_CLEANUP_ORIGINAL_ERROR} x={phone ? 20 : 692} y={phone ? 123 : 120} text-anchor={phone ? 'start' : 'end'} class="tag strong">{t('original error', '原报错')} = {MPS_CLEANUP_ORIGINAL_ERROR}</text>
      {#each mpsCleanupEvents as event, i}
        {@const panel = phone
          ? { x: 8, y: 154 + i * 68, w: 284, h: 58 }
          : i < 4
            ? { x: 11 + i * 176, y: 140, w: 170, h: 74 }
            : { x: 11 + (i - 4) * 232, y: 230, w: 222, h: 74 }}
        <g data-mps-cleanup-event={event.key} data-state={event.state} data-order={event.doneAt}>
          <rect x={panel.x} y={panel.y} width={panel.w} height={panel.h} rx="9" fill={startupFill(event.state)} stroke={startupStroke(event.state)} />
          <text x={panel.x + 10} y={panel.y + 18} class="rowlabel">{event.title}</text>
          <text data-mps-cleanup-code x={panel.x + 10} y={panel.y + (phone ? 36 : 39)} class="mono">{event.code}</text>
          <rect data-legend-swatch={event.state} x={panel.x + 10} y={panel.y + (phone ? 43 : 48)} width="9" height="9" rx="2" fill={startupFill(event.state)} stroke={startupStroke(event.state)} />
          <text data-mps-cleanup-detail x={panel.x + 25} y={panel.y + (phone ? 51 : 57)} class="tag strong">{phase >= event.doneAt ? event.done : event.pending}</text>
        </g>
      {/each}
      {@const outcome = phone ? { x: 8, y: 636, w: 284, h: 96 } : { x: 11, y: 320, w: 686, h: 78 }}
      <g data-mps-cleanup-outcomes={phase >= 9 ? 'both' : phase >= 8 ? 'success' : 'pending'}>
        <rect x={outcome.x} y={outcome.y} width={outcome.w} height={outcome.h} rx="10" fill={phase >= 8 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 8 ? 'var(--accent)' : 'var(--line)'} />
        <text x={outcome.x + 12} y={outcome.y + 20} class="rowlabel">{t('SEPARATE RUNS · FIRST ERROR STAYS PRIMARY', '不同运行 · 原报错仍是主报错')}</text>
        {#if phase >= 8}
          <text data-mps-cleanup-success x={outcome.x + 12} y={outcome.y + 42} class="tag strong">{t(`success: ${MPS_CLEANUP_FINAL_LEASE_COUNT} MPS resources held · original kept`, `成功：${MPS_CLEANUP_FINAL_LEASE_COUNT} 份 MPS 资源占用 · 保留原报错`)}</text>
        {/if}
        {#if phase >= 9}
          <text data-mps-cleanup-cause={MPS_CLEANUP_CLOSE_ERROR} x={outcome.x + 12} y={outcome.y + 64} class="tag strong">{t('close failed: MpsDirtyStateError → attached reason', '关闭失败：MpsDirtyStateError → 附带原因')}</text>
        {:else if phase < 8}
          <text x={outcome.x + 12} y={outcome.y + 44} class="tag">{t('no outcome shown yet', '尚未展示结果')}</text>
        {/if}
      </g>
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'Public tests · success and failed close are separate runs.' : 'Public tests · successful and failed closes are separate runs with the same base fixture.', phone ? '公开测试 · 成功与关闭失败是不同运行。' : '公开测试 · 成功和关闭失败使用同一基础 fixture，但属于不同运行。')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'No model run · next: retirement fails.' : 'No model or GPU run · next: a failed retirement.', phone ? '没有运行模型 · 下一步：退役失败。' : '没有运行模型或 GPU · 下一步：退役失败。')}</text>
      {:else if scene === 31}
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={phone ? 14 : 16} />
      <text x={phone ? 12 : 20} y={phone ? 22 : 26} class="rowlabel">{t(phone ? 'PUBLIC MPS TEST' : 'PUBLIC TEST · manager = the program checking MPS', phone ? '公开 MPS 测试' : '公开测试 · manager = 检查 MPS 的程序')}</text>
      <text x={phone ? 12 : 20} y={phone ? 42 : 48} class="tag">{phone ? t(`manager = MPS checker · ${MPS_VERIFY_TEST_TIMEOUT_S} s deadline`, `manager = 检查 MPS 的程序 · ${MPS_VERIFY_TEST_TIMEOUT_S} 秒`) : t(`test deadline = ${MPS_VERIFY_TEST_TIMEOUT_S} s`, `测试期限 = ${MPS_VERIFY_TEST_TIMEOUT_S} 秒`)}</text>
      {#if phone}
        <text x="12" y="60" class="tag">{t('snapshot = clients (connected programs)', '快照 = 此刻接入的程序名单')}</text>
        <text x="12" y="78" class="tag">{t('token = a process name tag', 'token = 进程的名字牌')}</text>
      {:else}
        <text x="20" y="66" class="tag">{t('snapshot = clients (connected programs) · token = process name tag', '快照 = 此刻接入的程序 · token = 进程名字牌')}</text>
      {/if}
      {@const expectedPanel = phone ? { x: 8, y: 96, w: 284, h: 106 } : { x: 16, y: 84, w: 336, h: 116 }}
      <g data-mps-verify-expected>
        <rect x={expectedPanel.x} y={expectedPanel.y} width={expectedPanel.w} height={expectedPanel.h} rx="10" fill="var(--bg)" stroke="var(--line)" />
        <text x={expectedPanel.x + 12} y={expectedPanel.y + 20} class="rowlabel">{t('EXPECTED · TWO PROCESSES', '预期 · 两个进程')}</text>
        {#each MPS_VERIFY_EXPECTED_PROCESSES as expected, i}
          <text data-mps-verify-expected-token={expected.process} x={expectedPanel.x + 12} y={expectedPanel.y + 44 + i * 22} class="mono">{expected.process} → token {expected.token}</text>
        {/each}
        <text x={expectedPanel.x + 12} y={expectedPanel.y + 94} class="tag">{t('one CURRENT snapshot needs both', '一份当前快照要同时有两者')}</text>
      </g>
      {@const snapshotPanel = phone ? { x: 8, y: 214, w: 284, h: 112 } : { x: 368, y: 84, w: 336, h: 116 }}
      <g data-mps-verify-snapshot={phase === 0 ? 0 : phase <= 2 ? 1 : 2} data-deadline={phase >= 6}>
        <rect x={snapshotPanel.x} y={snapshotPanel.y} width={snapshotPanel.w} height={snapshotPanel.h} rx="10" fill={phase >= 6 ? 'var(--eos-soft)' : phase >= 1 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 6 ? 'var(--eos)' : phase >= 1 ? 'var(--gen)' : 'var(--line)'} />
        <text x={snapshotPanel.x + 12} y={snapshotPanel.y + 20} class="rowlabel">{t('CURRENT SNAPSHOT · RIGHT NOW', '当前快照 · 此时此刻')}</text>
        {#if phase === 0}
          <text x={snapshotPanel.x + 12} y={snapshotPanel.y + 52} class="tag">{t('not read yet', '还没有读取')}</text>
        {:else}
          <text data-mps-verify-snapshot-number x={snapshotPanel.x + 12} y={snapshotPanel.y + 42} class="mono strong">{phase >= 6 ? t('latest snapshot · deadline', '最后一份快照 · 已到期') : `snapshot ${phase <= 2 ? 1 : 2} / 2`}</text>
          {#each mpsVerifyPresent as present, i}
            <text data-mps-verify-present={mpsVerifyProcessForToken(present.token)} data-client-pid={present.clientPid} data-observed-token={present.token} x={snapshotPanel.x + 12} y={snapshotPanel.y + 60 + i * 36} class="mono">client {present.clientPid} → {present.token}</text>
            <text x={snapshotPanel.x + 12} y={snapshotPanel.y + 80 + i * 36} class="tag">{t('process', '进程')} {mpsVerifyProcessForToken(present.token)} {t('is present', '在名单里')}</text>
          {/each}
          <text data-mps-verify-missing={mpsVerifyMissing.map((missing) => missing.process).join(',')} x={snapshotPanel.x + 12} y={snapshotPanel.y + 104} class="tag strong">{t('missing', '缺少')}: {mpsVerifyMissing.map((missing) => `${missing.process} (${missing.token})`).join(', ')}</text>
        {/if}
      </g>
      {@const comparePanel = phone ? { x: 8, y: 338, w: 284, h: 140 } : { x: 16, y: 218, w: 688, h: 92 }}
      <g data-mps-verify-comparison={phase === 0 ? 'not-started' : phase <= 2 ? 'first-incomplete' : phase <= 4 ? 'second-incomplete' : phase === 5 ? 'not-accumulated' : 'error'}>
        <rect x={comparePanel.x} y={comparePanel.y} width={comparePanel.w} height={comparePanel.h} rx="10" fill="var(--bg)" stroke="var(--line)" />
        <text x={comparePanel.x + 12} y={comparePanel.y + 20} class="rowlabel">{t('COMPARE ONE SNAPSHOT AT A TIME', '每次只比较一份快照')}</text>
        {#if phase === 0}
          <text x={comparePanel.x + 12} y={comparePanel.y + 48} class="tag">{t('The expected list is ready; polling has not started.', '预期名单已准备好，轮询还没开始。')}</text>
        {:else if phase <= 2}
          <text x={comparePanel.x + 12} y={comparePanel.y + 46} class="mono">{'{owner-a}'} → {t('missing b', '缺 b')}</text>
          <text x={comparePanel.x + 12} y={comparePanel.y + 70} class="tag">{t('Incomplete, but no error yet: keep checking.', '还不完整，但先不报错：继续检查。')}</text>
        {:else if phase <= 4}
          <text x={comparePanel.x + 12} y={comparePanel.y + 46} class="mono">{'{owner-b}'} → {t('missing a', '缺 a')}</text>
          <text x={comparePanel.x + 12} y={comparePanel.y + 70} class="tag">{t('Snapshot 2 replaces snapshot 1; owner-a is gone.', '第 2 份替换第 1 份，owner-a 不在了。')}</text>
        {:else if phase === 5}
          <text x={comparePanel.x + 12} y={comparePanel.y + 46} class="mono">{'{owner-a}'} + {'{owner-b}'} ≠ {t('success', '成功')}</text>
          <text x={comparePanel.x + 12} y={comparePanel.y + 70} class="tag">{t(phone ? 'Later reads still lack owner-a; no merging.' : 'Later snapshots still lack owner-a; the two reads never merge.', phone ? '后续仍缺 owner-a，两次读取不合并。' : '后续快照仍缺 owner-a，两次读取不会合并。')}</text>
        {:else}
          <text x={comparePanel.x + 12} y={comparePanel.y + 46} class="mono strong">{phone ? '1 {owner-a} → 2 {owner-b}' : 'snapshot 1 {owner-a} → snapshot 2 {owner-b}'}</text>
          <text x={comparePanel.x + 12} y={comparePanel.y + 70} class="tag strong">{t(phone ? `MpsError = check failed · ${MPS_VERIFY_MISSING_PROCESS} missing at deadline` : `MpsError = verification failed · process ${MPS_VERIFY_MISSING_PROCESS} missing at deadline`, phone ? `MpsError = 检查失败 · 到期缺 ${MPS_VERIFY_MISSING_PROCESS}` : `MpsError = 验证失败 · 到期缺进程 ${MPS_VERIFY_MISSING_PROCESS}`)}</text>
        {/if}
        {#if phone && phase >= 1 && phase < 6}<text x={comparePanel.x + 12} y={comparePanel.y + 96} class="tag">{t('Snapshots do not accumulate.', '快照不会累加。')}</text>{/if}
      </g>
      {@const verifyResultPanel = phone ? { x: 8, y: 490, w: 284, h: 84 } : { x: 16, y: 316, w: 688, h: 42 }}
      <g data-mps-verify-result={phase >= 6 ? 'error' : 'waiting'}>
        <rect x={verifyResultPanel.x} y={verifyResultPanel.y} width={verifyResultPanel.w} height={verifyResultPanel.h} rx="10" fill={phase >= 6 ? 'var(--eos-soft)' : 'var(--accent-soft)'} stroke={phase >= 6 ? 'var(--eos)' : 'var(--accent)'} />
        <text x={verifyResultPanel.x + 12} y={verifyResultPanel.y + 20} class="tag strong">{phase >= 6 ? t('Step 20 runner order: start() raises · no register_stage', '按第 20 步 runner 顺序：start() 报错，不注册') : t('Success needs owner-a and owner-b in one snapshot.', '成功需要同一份快照有 owner-a 和 owner-b。')}</text>
        {#if phone}<text x={verifyResultPanel.x + 12} y={verifyResultPanel.y + 46} class="tag">{phase >= 6 ? t('This consequence comes from Step 20, not the unit test.', '这个后果来自第 20 步，不是这个单元测试。') : t('One incomplete snapshot does not raise yet.', '一份不完整快照还不会报错。')}</text>{/if}
      </g>
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'Public test · snapshots never accumulate.' : 'Public test · snapshots do not accumulate; 0.02 s is the test deadline.', phone ? '公开测试 · 快照不累加。' : '公开测试 · 快照不累加，0.02 秒是测试期限。')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? '0.02 s deadline · next: MPS cleanup.' : 'No model or GPU run · next: failed-start MPS cleanup.', phone ? '0.02 秒期限 · 下一步：MPS 清理。' : '没有运行模型或 GPU · 下一步：失败启动的 MPS 清理。')}</text>
      {:else if scene === 28}
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={phone ? 14 : 16} />
      <text x={phone ? 16 : 20} y={phone ? 24 : 26} class="rowlabel">{t(phone ? 'PUBLIC TESTS · mps=on' : 'RUNNER CODE + PUBLIC TESTS · mps=on', phone ? '公开测试 · mps=on' : 'runner 代码 + 公开测试 · mps=on')}</text>
      <text x={phone ? 16 : 20} y={phone ? 44 : 48} class="tag">{t("MPS = NVIDIA's shared-GPU service", 'MPS = NVIDIA 的共享 GPU 服务')}</text>
      <text x={phone ? 16 : 20} y={phone ? 62 : 66} class="tag">{t('MPS check = both processes are present', 'MPS 检查 = 两个进程都在')}</text>
      {@const acquirePanel = phone ? { x: 8, y: 82, w: 284, h: 60 } : { x: 16, y: 82, w: 336, h: 72 }}
      <g data-mps-startup="acquire" data-state={mpsState(1)}>
        <rect x={acquirePanel.x} y={acquirePanel.y} width={acquirePanel.w} height={acquirePanel.h} rx="10" fill={startupFill(mpsState(1))} stroke={startupStroke(mpsState(1))} />
        <text x={acquirePanel.x + 12} y={acquirePanel.y + 19} class="rowlabel">{t('1 · START MPS', '1 · 启动 MPS')}</text>
        <text x={acquirePanel.x + 12} y={acquirePanel.y + 39} class="mono strong">mps.start()</text>
        <rect data-legend-swatch={mpsState(1)} x={acquirePanel.x + 12} y={acquirePanel.y + 47} width="9" height="9" rx="2" fill={startupFill(mpsState(1))} stroke={startupStroke(mpsState(1))} />
        <text data-mps-detail="acquire" x={acquirePanel.x + 28} y={acquirePanel.y + 55} class="tag">{phase >= 1 ? t('MPS ready · before either wave', 'MPS 就绪 · 先于两批') : t('not reached', '尚未走到')}</text>
      </g>
      {@const envPanel = phone ? { x: 8, y: 152, w: 284, h: 82 } : { x: 368, y: 82, w: 336, h: 72 }}
      <g data-mps-startup="environment" data-state={mpsState(2)}>
        <rect x={envPanel.x} y={envPanel.y} width={envPanel.w} height={envPanel.h} rx="10" fill={startupFill(mpsState(2))} stroke={startupStroke(mpsState(2))} />
        <text x={envPanel.x + 12} y={envPanel.y + 19} class="rowlabel">{t('2 · MPS CONTACT FOLDER + ROLE', '2 · MPS 联系目录 + 角色')}</text>
        {#if phase >= 2}
          {#each mpsStartupWaves as wave}
            <text data-mps-env={wave.role} x={envPanel.x + 12} y={envPanel.y + 40 + (wave.wave - 1) * 20} class="mono">{wave.groupName}: {t('MPS folder', 'MPS 目录')} + {wave.role}</text>
          {/each}
        {:else}
          <rect data-legend-swatch="pending" x={envPanel.x + 12} y={envPanel.y + 33} width="9" height="9" rx="2" fill="var(--bg)" stroke="var(--faint)" />
          <text data-mps-detail="environment" x={envPanel.x + 28} y={envPanel.y + 41} class="tag">{t('not merged yet', '尚未合并')}</text>
        {/if}
      </g>
      {#each mpsStartupWaves as wave, i}
        {@const panel = phone ? { x: 8, y: 244 + i * 86, w: 284, h: 76 } : { x: 16 + i * 352, y: 166, w: 336, h: 80 }}
        <g data-mps-startup-wave={wave.role} data-state={mpsState(wave.doneAt)}>
          <rect x={panel.x} y={panel.y} width={panel.w} height={panel.h} rx="10" fill={startupFill(mpsState(wave.doneAt))} stroke={startupStroke(mpsState(wave.doneAt))} />
          <text x={panel.x + 12} y={panel.y + 19} class="rowlabel">{wave.doneAt} · WAVE {wave.wave}</text>
          <text x={panel.x + 12} y={panel.y + 39} class="mono strong">{wave.groupName} · {wave.role} · {wave.processCount} {t('process', '个进程')}</text>
          <rect data-legend-swatch={mpsState(wave.doneAt)} x={panel.x + 12} y={panel.y + 49} width="9" height="9" rx="2" fill={startupFill(mpsState(wave.doneAt))} stroke={startupStroke(mpsState(wave.doneAt))} />
          <text data-mps-wave-detail={wave.role} x={panel.x + 28} y={panel.y + 57} class="tag">{phase >= wave.doneAt ? t('spawn → ready ✓', '启动 → 就绪 ✓') : t('not reached', '尚未走到')}</text>
        </g>
      {/each}
      {@const verifyPanel = phone ? { x: 8, y: 416, w: 284, h: 60 } : { x: 16, y: 258, w: 220, h: 88 }}
      <g data-mps-startup="verify" data-state={mpsState(5)}>
        <rect x={verifyPanel.x} y={verifyPanel.y} width={verifyPanel.w} height={verifyPanel.h} rx="10" fill={startupFill(mpsState(5))} stroke={startupStroke(mpsState(5))} />
        <text x={verifyPanel.x + 12} y={verifyPanel.y + 20} class="mono strong">{t('5 · MPS CHECK', '5 · MPS 检查')}</text>
        <text data-mps-verify-count x={verifyPanel.x + 12} y={verifyPanel.y + 40} class="mono strong">{phase >= 5 ? `${WEIGHT_SHARE_STARTUP_PROCESS_COUNT} / ${WEIGHT_SHARE_STARTUP_PROCESS_COUNT} ${t('present', '已接入')}` : t('waiting for both waves', '等待两批就绪')}</text>
        <rect data-legend-swatch={mpsState(5)} x={verifyPanel.x + 12} y={verifyPanel.y + 47} width="9" height="9" rx="2" fill={startupFill(mpsState(5))} stroke={startupStroke(mpsState(5))} />
        <text data-mps-detail="verify" x={verifyPanel.x + 28} y={verifyPanel.y + 55} class="tag">{phase >= 5 ? t('constructed success', '构造的成功结果') : t('not reached', '尚未走到')}</text>
      </g>
      {@const registerPanel = phone ? { x: 8, y: 486, w: 284, h: 60 } : { x: 250, y: 258, w: 220, h: 88 }}
      <g data-mps-startup="register" data-state={mpsState(6)}>
        <rect x={registerPanel.x} y={registerPanel.y} width={registerPanel.w} height={registerPanel.h} rx="10" fill={startupFill(mpsState(6))} stroke={startupStroke(mpsState(6))} />
        <text x={registerPanel.x + 12} y={registerPanel.y + 20} class="mono strong">6 · register_stage</text>
        <text x={registerPanel.x + 12} y={registerPanel.y + 40} class="tag">{t('stage addresses', 'stage 地址')}</text>
        <rect data-legend-swatch={mpsState(6)} x={registerPanel.x + 12} y={registerPanel.y + 47} width="9" height="9" rx="2" fill={startupFill(mpsState(6))} stroke={startupStroke(mpsState(6))} />
        <text data-mps-detail="register" x={registerPanel.x + 28} y={registerPanel.y + 55} class="tag">{phase >= 6 ? t('stored', '已记下') : t('not reached', '尚未走到')}</text>
      </g>
      {@const startedPanel = phone ? { x: 8, y: 556, w: 284, h: 68 } : { x: 484, y: 258, w: 220, h: 88 }}
      <g data-mps-startup="started" data-state={mpsState(7)} data-request-route={phase >= 7 ? 'open' : 'closed'}>
        <rect x={startedPanel.x} y={startedPanel.y} width={startedPanel.w} height={startedPanel.h} rx="10" fill={startupFill(mpsState(7))} stroke={startupStroke(mpsState(7))} />
        <text x={startedPanel.x + 12} y={startedPanel.y + 20} class="mono strong">7 · started = {phase >= 7}</text>
        <text x={startedPanel.x + 12} y={startedPanel.y + 40} class="tag">{t('request route', '请求路线')}</text>
        <rect data-legend-swatch={mpsState(7)} x={startedPanel.x + 12} y={startedPanel.y + 47} width="9" height="9" rx="2" fill={startupFill(mpsState(7))} stroke={startupStroke(mpsState(7))} />
        <text data-mps-detail="started" x={startedPanel.x + 28} y={startedPanel.y + 55} class="tag strong">{phase >= 7 ? t('OPEN', '开放') : t('closed', '关闭')}</text>
      </g>
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'Runner + public tests · no real GPU.' : 'Runner code + public tests · 2 / 2 is an example.', phone ? 'runner + 公开测试 · 没有真实 GPU。' : 'runner 代码 + 公开测试 · 2 / 2 是举例。')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? '2 / 2 is an example · next: real snapshots.' : 'No model or GPU run · next: the real current snapshots.', phone ? '2 / 2 是举例 · 下一步：真实快照。' : '没有运行模型或 GPU · 下一步：真实的当前快照。')}</text>
      {:else if scene === 11}
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={16} />
      <text x={phone ? 16 : 20} y={phone ? 24 : 26} class="rowlabel">{t(phone ? 'Step 18 layout · public test' : 'Same two-wave layout as Step 18 · public test', phone ? '第 18 步布局 · 公开测试' : '沿用第 18 步的两批布局 · 公开测试')}</text>
      <text x={phone ? 16 : 20} y={phone ? 44 : 46} class="tag">{t(phone ? 'timeout = no-progress wait limit' : "timeout = each starting process's no-progress wait limit", phone ? 'timeout = 无进展等待上限' : 'timeout = 每个启动中进程的无进展等待上限')}</text>
      {#if phone}<text x="16" y="62" class="tag">{t('for each starting process', '每个启动中的进程各自计算')}</text>{/if}
      <rect x={phone ? 8 : 16} y={phone ? 78 : 66} width={phone ? 284 : 688} height={phone ? 58 : 52} rx="10" fill="var(--bg)" stroke="var(--line)" />
      <text x={phone ? 20 : 28} y={phone ? 100 : 88} class="rowlabel">{t('ONE ARGUMENT ENTERS start()', '一个参数进入 start()')}</text>
      <text data-startup-timeout="runner" x={phone ? 20 : 28} y={phone ? 124 : 108} class="mono strong">runner.start(timeout={startupTimeoutText})</text>
      {#each startupTimeoutWaves as wave, i}
        {@const panel = phone ? { x: 8, y: 154 + i * 148, w: 284, h: 134 } : { x: 16 + i * 352, y: 136, w: 336, h: 154 }}
        <g data-startup-timeout-wave={wave.role} data-state={wave.state} data-waiting={wave.waiting} data-recorded={wave.recorded}>
          <rect x={panel.x} y={panel.y} width={panel.w} height={panel.h} rx="10" fill="var(--bg)" stroke={startupStroke(wave.state)} />
          <text x={panel.x + 12} y={panel.y + 20} class="rowlabel">WAVE {wave.wave} · {wave.role} = {t(wave.role === 'leader' ? 'first process' : 'second process', wave.role === 'leader' ? '第一个进程' : '第二个进程')}</text>
          <text data-startup-timeout-spawn x={panel.x + 12} y={panel.y + 42} class="mono strong">{wave.spawnText}</text>
          <text data-startup-timeout-wait x={panel.x + 12} y={panel.y + 66} class="mono">{wave.waitText}</text>
          <rect x={panel.x + 10} y={panel.y + 78} width={panel.w - 20} height="42" rx="7" fill={startupFill(wave.state)} stroke={startupStroke(wave.state)} />
          <rect data-legend-swatch={wave.state} x={panel.x + 20} y={panel.y + 88} width="10" height="10" rx="2" fill={startupFill(wave.state)} stroke={startupStroke(wave.state)} />
          <text data-startup-timeout-detail x={panel.x + 38} y={panel.y + 98} class="tag strong">{wave.detail}</text>
          <text x={panel.x + 38} y={panel.y + 114} class="tag">{wave.state === 'done' ? t('ready and recorded', '已就绪并记录') : wave.state === 'current' ? t('starting with this timeout', '用这个 timeout 启动') : t('waiting', '等待中')}</text>
        </g>
      {/each}
      {#if phase >= 4}
        {@const summary = phone ? { x: 8, y: 452, w: 284, h: 78 } : { x: 16, y: 306, w: 688, h: 52 }}
        <g data-startup-timeout-summary data-state="done">
          <rect x={summary.x} y={summary.y} width={summary.w} height={summary.h} rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={summary.x + 12} y={summary.y + 20} class="rowlabel">{t('PUBLIC TEST CHECKS · BOTH FULL ARGUMENTS', '公开测试检查 · 两次都是完整参数')}</text>
          <text data-startup-timeout-assertions x={summary.x + 12} y={summary.y + 40} class="mono strong">leader: {startupTimeoutText} s · follower: {startupTimeoutText} s</text>
          {#if phone}<text x={summary.x + 12} y={summary.y + 62} class="tag">{t('same argument · no subtraction', '同一个参数 · 没有扣减')}</text>{/if}
        </g>
      {/if}
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'Public test · arguments, not measured time.' : 'Public code test · timeout arguments, not measured durations.', '公开代码测试 · timeout 参数，不是实测耗时。')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'No model launch · next: reverse shutdown.' : 'No model launch · next: reverse the shutdown waves.', '没有运行模型 · 下一步：反序关闭两批。')}</text>
      {:else if scene === 12}
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={16} />
      <text x={phone ? 16 : 20} y={phone ? 24 : 26} class="rowlabel">{t(phone ? 'Public shutdown test' : 'Same public fixture · startup order is reversed for shutdown', phone ? '公开关闭测试' : '同一组公开测试数据 · 关闭顺序与启动相反')}</text>
      {#if phone}
        <text x="16" y="44" class="tag">{t('coordinator = sends stop calls', 'coordinator = 发送关闭调用')}</text>
        <text x="16" y="62" class="tag">{t('stage_names = stages in that call', 'stage_names = 这次调用的 stage 名单')}</text>
        <text x="16" y="80" class="tag">{t("follower uses leader's weights · stop it first", 'follower 使用 leader 的权重 · 先停它')}</text>
      {:else}
        <text x="20" y="48" class="tag">{t('coordinator = sends stop calls · stage_names = stages named in one call', 'coordinator = 发送关闭调用 · stage_names = 这次调用点名的 stage')}</text>
        <text x="20" y="66" class="tag">{t("follower uses leader's weights · stop the user before its weight source", 'follower 使用 leader 的权重 · 先停使用者，再停权重来源')}</text>
      {/if}
      <rect x={phone ? 8 : 16} y={phone ? 94 : 78} width={phone ? 284 : 688} height={phone ? 76 : 72} rx="10" fill="var(--bg)" stroke="var(--line)" />
      <text data-shutdown-startup-order x={phone ? 20 : 28} y={phone ? 116 : 100} class="mono strong">START · leader gen@r0 → follower gen@r1</text>
      <text data-shutdown-stop-order x={phone ? 20 : 28} y={phone ? 138 : 122} class="mono strong">STOP · follower gen@r1 → leader gen@r0</text>
      {#if !phone}<text x="28" y="140" class="tag">shutdown_waves() = reverse(spawn_waves())</text>{/if}
      {#each shutdownWaves as wave, i}
        {@const panel = phone ? { x: 8, y: 184 + i * 132, w: 284, h: 118 } : { x: 16 + i * 352, y: 164, w: 336, h: 132 }}
        <g data-shutdown-wave={wave.role} data-state={wave.state} data-called={wave.called} data-stopped={wave.stopped}>
          <rect x={panel.x} y={panel.y} width={panel.w} height={panel.h} rx="10" fill="var(--bg)" stroke={startupStroke(wave.state)} />
          <text x={panel.x + 12} y={panel.y + 22} class="rowlabel">{wave.wave} · {wave.role.toUpperCase()} · {wave.groupName}</text>
          <text x={panel.x + 12} y={panel.y + 42} class="tag">{wave.role === 'follower' ? t("uses the leader's weights", '使用 leader 的权重') : t("supplies the follower's weights", '提供 follower 使用的权重')}</text>
          {#if wave.called}<text data-shutdown-stage-name={wave.stageName} x={panel.x + 12} y={panel.y + 62} class="mono">stage_names = ['{wave.stageName}']</text>{/if}
          <rect x={panel.x + 10} y={panel.y + 74} width={panel.w - 20} height="44" rx="7" fill={startupFill(wave.state)} stroke={startupStroke(wave.state)} />
          <rect data-legend-swatch={wave.state} x={panel.x + 20} y={panel.y + 84} width="10" height="10" rx="2" fill={startupFill(wave.state)} stroke={startupStroke(wave.state)} />
          <text data-shutdown-detail x={panel.x + 38} y={panel.y + 94} class="tag strong">{wave.detail}</text>
          <text x={panel.x + 38} y={panel.y + 110} class="tag">{wave.stopped ? t('group shutdown returned', '进程组关闭已返回') : wave.called ? t('waiting for group shutdown', '等待进程组关闭') : t('not reached', '尚未走到')}</text>
        </g>
      {/each}
      {@const summary = phone ? { x: 8, y: 448, w: 284, h: 100 } : { x: 16, y: 304, w: 688, h: 56 }}
      <g data-shutdown-summary data-complete={phase >= 5}>
        <rect x={summary.x} y={summary.y} width={summary.w} height={summary.h} rx="10" fill={phase >= 5 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 5 ? 'var(--accent)' : 'var(--line)'} />
        <text x={summary.x + 12} y={summary.y + 18} class="rowlabel">{t('PUBLIC TEST RECORD', '公开测试记录')}</text>
        <text data-shutdown-counts x={summary.x + 12} y={summary.y + 38} class="tag strong">coordinator calls = {shutdownCoordinatorCallCount} / {WEIGHT_SHARE_SHUTDOWN_WAVE_COUNT} · group shutdowns = {shutdownGroupCount} / {WEIGHT_SHARE_SHUTDOWN_WAVE_COUNT}</text>
        {#if phase >= 5}
          <text data-shutdown-assertions x={summary.x + 12} y={summary.y + (phone ? 62 : 52)} class="mono strong">['engine@r1'] → ['engine@r0']</text>
          {#if phone}<text x={summary.x + 12} y={summary.y + 84} class="tag strong">shutdown gen@r1 &lt; shutdown gen@r0 ✓</text>{/if}
        {/if}
      </g>
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'Public test · calls, not measured time.' : 'Public code test · calls and order, not measured time.', '公开代码测试 · 调用与顺序，不是实测耗时。')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Next: cancel during cleanup.' : 'Next: a second interrupt cancels stop during cleanup.', phone ? '下一步：清理时再次取消。' : '下一步：清理途中再次取消 stop。')}</text>
      {:else if scene === 13}
      <defs>
        <marker id="route-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 z" fill="var(--muted)" />
        </marker>
        <marker id="route-inside-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 z" fill="var(--gen)" />
        </marker>
      </defs>
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 236 : 640} y={phone ? 0 : 16} />
      <text data-request-r="route" x={W / 2} y={phone ? 20 : 24} text-anchor="middle" class="rowlabel">{t(phone ? 'R · Step 11 started = true' : 'Request R · Step 11 started = true · image + audio in; text + sound out', phone ? 'R · 第 11 步 started = true' : '请求 R · 第 11 步成功启动 · 图像和音频输入，文本和声音输出')}</text>
      {#if phone}
        <text x={W / 2} y="36" text-anchor="middle" class="tag">{t('image + audio → text + speech · arrow = hand-off', '图像 + 音频 → 文本 + 语音 · 箭头 = 交接')}</text>
        <text x={W / 2} y="52" text-anchor="middle" class="tag">{t('dashed box = one process', '虚线框 = 一个进程')}</text>
      {:else}
        <text x={W / 2} y="44" text-anchor="middle" class="tag">{t('started = true · arrow = data hand-off · dashed box = one process', 'started = true · 箭头 = 交接数据 · 虚线框 = 一个进程')}</text>
      {/if}
      {#each COLOCATED_MAIN_REQUEST_EDGES as edge, i}
        {#if phase > i}
          <path data-request-edge d={routePath(edge.from, edge.to)} fill="none" stroke={edge.from === 'talker_ar' ? 'var(--gen)' : 'var(--muted)'} stroke-width={edge.from === 'talker_ar' ? 2 : 1.4} marker-end={edge.from === 'talker_ar' ? 'url(#route-inside-arrow)' : 'url(#route-arrow)'} />
        {/if}
      {/each}
      {#each routeNodes.filter((node) => node.name !== 'talker_ar' && node.name !== 'code2wav') as node}
        <rect x={node.x - 6} y={node.y - 20} width={node.w + 12} height={node.h + 28} rx="9" fill="none" stroke="var(--faint)" stroke-dasharray="4 3" />
        {#if !phone}<text x={node.x + 2} y={node.y - 7} class="tag">{t('process', '进程')} · {node.device}</text>{/if}
      {/each}
      <rect x={sharedRouteBox.x} y={sharedRouteBox.y} width={sharedRouteBox.w} height={sharedRouteBox.h} rx="9" fill="none" stroke="var(--faint)" stroke-dasharray="4 3" />
      {#if !phone}<text x={sharedRouteBox.x + 6} y={sharedRouteBox.y + 17} class="tag strong">{t('shared process', '共用进程')} · GPU 0</text>{/if}
      {#each routeNodes as node}
        <rect x={node.x} y={node.y} width={node.w} height={node.h} rx="8" fill="white" stroke="var(--line)" />
        <text x={node.x + node.w / 2} y={node.y + (phone ? 7 : 32)} text-anchor="middle" class="mono strong">{node.name}</text>
        {#if phone}<text x={node.x + node.w / 2} y={node.y + 21} text-anchor="middle" class="tag">{node.device}</text>{/if}
      {/each}
      {#if !phone || phase <= COLOCATED_MAIN_REQUEST_EDGE_COUNT}
        <text x={W / 2} y={phone ? 224 : 282} text-anchor="middle" class="legend strong">{t(`request route = ${formedEdgeCount} / ${COLOCATED_MAIN_REQUEST_EDGE_COUNT} main hand-offs`, `请求路线 · 主图交接形成 = ${formedEdgeCount} / ${COLOCATED_MAIN_REQUEST_EDGE_COUNT}`)}</text>
      {/if}
      {#if phase > COLOCATED_MAIN_REQUEST_EDGE_COUNT}
        {#if phone}
          <line x1="30" x2="55" y1="220" y2="220" stroke="var(--muted)" stroke-width="1.4" />
          <text x="65" y="224" class="legend strong">{t(`${COLOCATED_MAIN_REQUEST_EDGE_COUNT} shown + ${COLOCATED_OMITTED_REQUEST_EDGE_COUNT} below = ${COLOCATED_REQUEST_EDGE_COUNT} · ${COLOCATED_CROSS_PROCESS_EDGE_COUNT} cross-process`, `主图 ${COLOCATED_MAIN_REQUEST_EDGE_COUNT} + 下列 ${COLOCATED_OMITTED_REQUEST_EDGE_COUNT} = ${COLOCATED_REQUEST_EDGE_COUNT} · 跨进程 ${COLOCATED_CROSS_PROCESS_EDGE_COUNT}`)}</text>
          <line x1="30" x2="55" y1="240" y2="240" stroke="var(--gen)" stroke-width="2" />
          <text x="65" y="244" class="legend">{t(`${COLOCATED_INTERNAL_EDGE_COUNT} inside talker_ar process`, `${COLOCATED_INTERNAL_EDGE_COUNT} 次留在 talker_ar 进程内`)}</text>
        {:else}
          <text x={W / 2} y="306" text-anchor="middle" class="legend strong">{t(`${COLOCATED_MAIN_REQUEST_EDGE_COUNT} shown + ${COLOCATED_OMITTED_REQUEST_EDGE_COUNT} below = ${COLOCATED_REQUEST_EDGE_COUNT} hand-offs`, `主图 ${COLOCATED_MAIN_REQUEST_EDGE_COUNT} 条 + 下列 ${COLOCATED_OMITTED_REQUEST_EDGE_COUNT} 条 = ${COLOCATED_REQUEST_EDGE_COUNT} 次交接`)}</text>
          <line x1="170" x2="200" y1="325" y2="325" stroke="var(--muted)" stroke-width="1.4" />
          <text x="210" y="329" class="legend">{t(`${COLOCATED_CROSS_PROCESS_EDGE_COUNT} cross processes = ${COLOCATED_MAIN_REQUEST_EDGE_COUNT - COLOCATED_INTERNAL_EDGE_COUNT} shown + ${COLOCATED_OMITTED_REQUEST_EDGE_COUNT} below`, `${COLOCATED_CROSS_PROCESS_EDGE_COUNT} 次跨进程 = 主图 ${COLOCATED_MAIN_REQUEST_EDGE_COUNT - COLOCATED_INTERNAL_EDGE_COUNT} 次 + 下列 ${COLOCATED_OMITTED_REQUEST_EDGE_COUNT} 次`)}</text>
          <line x1="170" x2="200" y1="350" y2="350" stroke="var(--gen)" stroke-width="2" />
          <text x="210" y="354" class="legend">{t(`${COLOCATED_INTERNAL_EDGE_COUNT} inside the shared talker_ar process`, `${COLOCATED_INTERNAL_EDGE_COUNT} 次留在 talker_ar 进程内`)}</text>
        {/if}
      {/if}
      {#if phone}
        <text x={W / 2} y={H - 42} text-anchor="middle" class="footnote">{t('3 more input hand-offs to talker_ar:', '另外 3 条输入交接都到 talker_ar：')}</text>
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">preprocessing · image_encoder · audio_encoder</text>
      {:else}
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('3 more input hand-offs to talker_ar: preprocessing, image_encoder, audio_encoder', '另外 3 条输入交接都到 talker_ar：preprocessing、image_encoder、audio_encoder')}</text>
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Arrows show data flow, not strict timing.', '箭头表示数据流向，不代表严格先后。')}</text>
      {:else if scene === 14}
      <defs>
        <marker id="prune-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 z" fill="var(--muted)" />
        </marker>
        <marker id="prune-inside-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 z" fill="var(--gen)" />
        </marker>
      </defs>
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 236 : 640} y={phone ? 4 : 16} />
      <text data-request-variants="R-A R-B" x={W / 2} y="24" text-anchor="middle" class="rowlabel">{t('R-A / R-B = independent variants of R', 'R-A／R-B = R 的独立变化例')}</text>
      {#if phone}
        <text data-request-variant={phase === 0 ? 'R' : phase === 1 ? 'R-A' : 'R-B'} x={W / 2} y="40" text-anchor="middle" class="tag">{phase === 0 ? t('R · image + audio', 'R · 图像 + 音频') : phase === 1 ? t('R-A · no image', 'R-A · 没有图像') : phase === 2 ? t('R-B restarts from R · image + audio', 'R-B 从 R 重新开始 · 图像 + 音频') : t('R-B · no image or audio', 'R-B · 没有图像或音频')}</text>
      {:else}
        <text x={W / 2} y="44" text-anchor="middle" class="tag">{t('dimmed encoder = unused for this request · its stage and process stay', '变暗的 encoder = 本请求不用 · 它的 stage 和进程仍保留')}</text>
        <text data-request-variant={phase === 0 ? 'R' : phase === 1 ? 'R-A' : 'R-B'} x={W / 2} y="62" text-anchor="middle" class="tag">{phase === 0 ? t('R · image + audio', 'R · 图像 + 音频') : phase === 1 ? t('R-A · no image', 'R-A · 没有图像') : phase === 2 ? t('R-B restarts from R · image + audio', 'R-B 从 R 重新开始 · 图像 + 音频') : t('R-B · no image or audio', 'R-B · 没有图像或音频')}</text>
      {/if}
      {#each [...COLOCATED_MAIN_REQUEST_EDGES, { from: 'preprocessing', to: 'talker_ar' }] as edge}
        {@const pruned = prunedForRequest(edge.from, edge.to, phase)}
        <path data-pruning-edge data-from={edge.from} data-to={edge.to} data-active={!pruned} d={pruningRoutePath(edge.from, edge.to)} fill="none" stroke={edge.from === 'talker_ar' ? 'var(--gen)' : 'var(--muted)'} stroke-width={edge.from === 'talker_ar' ? 2 : 1.4} marker-end={edge.from === 'talker_ar' ? 'url(#prune-inside-arrow)' : 'url(#prune-arrow)'} opacity={pruned ? 0 : 1} style="transition: opacity 300ms" />
      {/each}
      {#each routeNodes.filter((node) => node.name !== 'talker_ar' && node.name !== 'code2wav') as node}
        <rect x={node.x - 6} y={node.y - 20} width={node.w + 12} height={node.h + 28} rx="9" fill="none" stroke="var(--faint)" stroke-dasharray="4 3" />
        {#if !phone}<text x={node.x + 2} y={node.y - 7} class="tag">{t('process', '进程')} · {node.device}</text>{/if}
      {/each}
      <rect x={sharedRouteBox.x} y={sharedRouteBox.y} width={sharedRouteBox.w} height={sharedRouteBox.h} rx="9" fill="none" stroke="var(--faint)" stroke-dasharray="4 3" />
      {#if !phone}<text x={sharedRouteBox.x + 6} y={sharedRouteBox.y + 17} class="tag strong">{t('shared process', '共用进程')} · GPU 0</text>{/if}
      {#each routeNodes as node}
        {@const unused = (node.name === 'image_encoder' && (phase === 1 || phase >= 3)) || (node.name === 'audio_encoder' && phase >= 3)}
        <g data-pruning-node={node.name} data-unused={unused} opacity={unused ? 0.35 : 1} style="transition: opacity 300ms">
          <rect x={node.x} y={node.y} width={node.w} height={node.h} rx="8" fill="white" stroke="var(--line)" />
          <text x={node.x + node.w / 2} y={node.y + (phone ? 7 : 32)} text-anchor="middle" class="mono strong">{node.name}</text>
          {#if phone}<text data-dim-legend={unused ? 'unused here' : undefined} x={node.x + node.w / 2} y={node.y + 21} text-anchor="middle" class="tag">{unused ? `${node.device} · ${t('unused here', '本例不用')}` : node.device}</text>{/if}
        </g>
      {/each}
      {#if phase < 4}
        <text data-pruning="edge-count" x={W / 2} y={phone ? 224 : 282} text-anchor="middle" class="legend strong">{t(`request hand-offs = ${prunedEdgeCount} / ${COLOCATED_REQUEST_EDGE_COUNT}`, `本请求交接 = ${prunedEdgeCount} / ${COLOCATED_REQUEST_EDGE_COUNT}`)}</text>
        <text data-pruning="count-rule" x={W / 2} y={phone ? 240 : 306} text-anchor="middle" class="legend strong">{phase === 0 ? t(`${COLOCATED_REQUEST_EDGE_COUNT} = 8 main + 3 below`, `${COLOCATED_REQUEST_EDGE_COUNT} = 主图 8 + 下列 3`) : phase === 1 ? t(`${COLOCATED_REQUEST_EDGE_COUNT} − ${COLOCATED_PRUNED_IMAGE_EDGE_COUNT} image = ${prunedEdgeCount}`, `${COLOCATED_REQUEST_EDGE_COUNT} − ${COLOCATED_PRUNED_IMAGE_EDGE_COUNT} 条图像输入边 = ${prunedEdgeCount}`) : phase === 2 ? t(`R-B restarts from R · ${COLOCATED_REQUEST_EDGE_COUNT} hand-offs`, `R-B 从 R 重新开始 · ${COLOCATED_REQUEST_EDGE_COUNT} 次交接`) : t(`${COLOCATED_REQUEST_EDGE_COUNT} − ${COLOCATED_PRUNED_IMAGE_EDGE_COUNT} − ${COLOCATED_PRUNED_AUDIO_EDGE_COUNT} = ${prunedEdgeCount}`, `${COLOCATED_REQUEST_EDGE_COUNT} − ${COLOCATED_PRUNED_IMAGE_EDGE_COUNT} − ${COLOCATED_PRUNED_AUDIO_EDGE_COUNT} = ${prunedEdgeCount}`)}</text>
        {#if phone}
          <text data-pruning-input={phase === 1 ? 'preprocessing,audio_encoder' : phase === 3 ? 'preprocessing' : 'preprocessing,image_encoder,audio_encoder'} data-active="true" x={W / 2} y="252" text-anchor="middle" class="tag">{phase === 1 ? 'preprocessing + audio_encoder' : phase === 3 ? 'preprocessing' : 'preprocessing + image_encoder + audio_encoder'}</text>
          <text x={W / 2} y="268" text-anchor="middle" class="tag">→ talker_ar</text>
        {:else}
          <text x={W / 2} y="330" text-anchor="middle" class="legend">{t('input hand-offs to talker_ar:', '进入 talker_ar 的输入交接：')}</text>
          {#each [
            { name: 'preprocessing', active: true, x: 170 },
            { name: 'image_encoder', active: phase !== 1 && phase < 3, x: 360 },
            { name: 'audio_encoder', active: phase < 3, x: 550 },
          ] as input}
            <text data-pruning-input={input.name} data-active={input.active} x={input.x} y="354" text-anchor="middle" class="tag" opacity={input.active ? 1 : 0} style="transition: opacity 300ms">{input.name} → talker_ar</text>
          {/each}
        {/if}
      {:else}
        {#each [
          { id: 'R-A', condition: t('no image', '无图像'), formula: `${COLOCATED_REQUEST_EDGE_COUNT} − ${COLOCATED_PRUNED_IMAGE_EDGE_COUNT} = ${COLOCATED_REQUEST_EDGE_COUNT - COLOCATED_PRUNED_IMAGE_EDGE_COUNT}` },
          { id: 'R-B', condition: t('no image or audio', '无图像和音频'), formula: `${COLOCATED_REQUEST_EDGE_COUNT} − ${COLOCATED_PRUNED_IMAGE_EDGE_COUNT} − ${COLOCATED_PRUNED_AUDIO_EDGE_COUNT} = ${COLOCATED_PRUNED_REQUEST_EDGE_COUNT}` },
        ] as variant, i}
          {@const x = phone ? 8 + i * 146 : 16 + i * 352}
          {@const y = phone ? 216 : 282}
          <g data-pruning-final={variant.id}>
            <rect x={x} y={y} width={phone ? 138 : 336} height={phone ? 32 : 52} rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x={x + (phone ? 8 : 12)} y={y + (phone ? 13 : 20)} class="tag strong">{variant.id} · {variant.condition}</text>
            <text data-pruning-final-count={variant.id} x={x + (phone ? 8 : 12)} y={y + (phone ? 26 : 40)} class="tag">{variant.formula}{!phone ? ` · ${t('hand-offs left', '次交接仍在')}` : ''}</text>
          </g>
        {/each}
        <text data-pruning-survivors="preprocessing" x={W / 2} y={phone ? 262 : 350} text-anchor="middle" class="legend strong">{t(phone ? `${COLOCATED_PRUNED_REQUEST_EDGE_COUNT} SURVIVING ARROWS SHOWN` : `${COLOCATED_PRUNED_REQUEST_EDGE_COUNT} SURVIVORS · preprocessing → thinker · preprocessing → talker_ar`, phone ? `图中保留 ${COLOCATED_PRUNED_REQUEST_EDGE_COUNT} 条箭头` : `${COLOCATED_PRUNED_REQUEST_EDGE_COUNT} 条保留 · preprocessing → thinker · preprocessing → talker_ar`)}</text>
        <text data-pruning-survivors="thinker,code2wav" data-pruning="deployment-summary" x={W / 2} y={phone ? 278 : 370} text-anchor="middle" class="legend">{t(phone ? `${COLOCATED_STAGE_COUNT} stages + ${COLOCATED_PROCESS_COUNT} processes stay` : `thinker → decode · thinker → talker_ar · talker_ar → code2wav · ${COLOCATED_STAGE_COUNT} stages + ${COLOCATED_PROCESS_COUNT} processes stay`, phone ? `${COLOCATED_STAGE_COUNT} 个 stage + ${COLOCATED_PROCESS_COUNT} 个进程不变` : `thinker → decode · thinker → talker_ar · talker_ar → code2wav · ${COLOCATED_STAGE_COUNT} 个 stage + ${COLOCATED_PROCESS_COUNT} 个进程不变`)}</text>
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Arrows show request dependencies, not strict timing.', '箭头表示本请求的数据依赖，不代表严格先后。')}</text>
      {:else if scene === 15}
      <defs>
        <marker id="active-false-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 z" fill="var(--muted)" />
        </marker>
        <marker id="active-false-inside-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 z" fill="var(--gen)" />
        </marker>
      </defs>
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 226 : 640} y={phone ? 5 : 16} />
      <text data-request-variant="R-C" x={W / 2} y="24" text-anchor="middle" class="rowlabel">{t(phone ? 'R-C · independent variant of R' : 'R-C = independent variant of R · only the audio marker changes', phone ? 'R-C = R 的独立变化例' : 'R-C = R 的独立变化例 · 只改音频标记')}</text>
      {#if phone}
        <text data-active-false-input x={W / 2} y="40" text-anchor="middle" class="tag">{t('input_features = audio data · stays present', 'input_features = 音频数据 · 仍然保留')}</text>
      {:else}
        <text x={W / 2} y="44" text-anchor="middle" class="tag">{t('_active = false = do not use this encoder branch', '_active = false = 不使用这个 encoder 分支')}</text>
        <text x="20" y="62" class="tag">{t('input_features = audio data · it stays present', 'input_features = 音频数据 · 仍然保留')}</text>
      {/if}
      {#each COLOCATED_MAIN_REQUEST_EDGES as edge}
        {@const pruned = phase >= 2 && (edge.from === 'audio_encoder' || edge.to === 'audio_encoder')}
        <path data-active-false-edge data-from={edge.from} data-to={edge.to} data-active={!pruned} d={routePath(edge.from, edge.to)} fill="none" stroke={edge.from === 'talker_ar' ? 'var(--gen)' : 'var(--muted)'} stroke-width={edge.from === 'talker_ar' ? 2 : 1.4} marker-end={edge.from === 'talker_ar' ? 'url(#active-false-inside-arrow)' : 'url(#active-false-arrow)'} opacity={pruned ? 0 : 1} style="transition: opacity 300ms" />
      {/each}
      {#each routeNodes.filter((node) => node.name !== 'talker_ar' && node.name !== 'code2wav') as node}
        <rect x={node.x - 6} y={node.y - 20} width={node.w + 12} height={node.h + 28} rx="9" fill="none" stroke="var(--faint)" stroke-dasharray="4 3" />
        {#if !phone}<text x={node.x + 2} y={node.y - 7} class="tag">{t('process', '进程')} · {node.device}</text>{/if}
      {/each}
      <rect x={sharedRouteBox.x} y={sharedRouteBox.y} width={sharedRouteBox.w} height={sharedRouteBox.h} rx="9" fill="none" stroke="var(--faint)" stroke-dasharray="4 3" />
      {#if !phone}<text x={sharedRouteBox.x + 6} y={sharedRouteBox.y + 17} class="tag strong">{t('shared process', '共用进程')} · GPU 0</text>{/if}
      {#each routeNodes as node}
        {@const audio = node.name === 'audio_encoder'}
        <g data-active-false-node={node.name}>
          <rect x={node.x} y={node.y} width={node.w} height={node.h} rx="8" fill="white" stroke="var(--line)" />
          <text x={node.x + node.w / 2} y={node.y + (audio ? (phone ? 7 : 18) : (phone ? 7 : 32))} text-anchor="middle" class="mono strong">{node.name}</text>
          {#if audio}
            <text data-active-false-marker x={node.x + node.w / 2} y={node.y + (phone ? 21 : 42)} text-anchor="middle" class="tag strong">{phase >= 1 ? '_active = false' : '_active = true'}</text>
            {#if !phone}<text data-active-false-input x={node.x + node.w / 2} y={node.y + 72} text-anchor="middle" class="tag">input_features = {t('present', '保留')}</text>{/if}
          {:else if phone}
            <text x={node.x + node.w / 2} y={node.y + 21} text-anchor="middle" class="tag">{node.device}</text>
          {/if}
        </g>
      {/each}
      <text data-active-false="edge-count" x={phone ? W / 2 : 520} y={phone ? 224 : 282} text-anchor="middle" class="legend strong">{t(`request hand-offs = ${inactiveAudioEdgeCount} / ${COLOCATED_REQUEST_EDGE_COUNT}`, `本请求交接 = ${inactiveAudioEdgeCount} / ${COLOCATED_REQUEST_EDGE_COUNT}`)}</text>
      <text data-active-false="count-rule" x={phone ? W / 2 : 520} y={phone ? 240 : 306} text-anchor="middle" class="legend strong">{phase >= 2 ? t(`${COLOCATED_REQUEST_EDGE_COUNT} − ${COLOCATED_PRUNED_AUDIO_EDGE_COUNT} audio = ${inactiveAudioEdgeCount}`, `${COLOCATED_REQUEST_EDGE_COUNT} − ${COLOCATED_PRUNED_AUDIO_EDGE_COUNT} 条音频边 = ${inactiveAudioEdgeCount}`) : t(`${COLOCATED_REQUEST_EDGE_COUNT} = 8 main + 3 below`, `${COLOCATED_REQUEST_EDGE_COUNT} = 主图 8 + 下列 3`)}</text>
      {#if phone}
        {#if phase >= 3}
          <text data-active-false-input-edge="preprocessing,image_encoder" data-active="true" x={W / 2} y="256" text-anchor="middle" class="tag">preprocessing + image_encoder → talker_ar</text>
        {:else}
          {#each ['preprocessing', 'image_encoder', 'audio_encoder'] as name, i}
            {@const pruned = phase >= 2 && name === 'audio_encoder'}
            {#if !pruned}<text data-active-false-input-edge={name} data-active="true" x={W / 2} y={256 + i * 16} text-anchor="middle" class="tag">{name} → talker_ar</text>{/if}
          {/each}
        {/if}
      {:else}
        <text x={W / 2} y="330" text-anchor="middle" class="legend">{t('input hand-offs to talker_ar:', '进入 talker_ar 的输入交接：')}</text>
        {#each [
          { name: 'preprocessing', x: 170 },
          { name: 'image_encoder', x: 360 },
          { name: 'audio_encoder', x: 550 },
        ] as input}
          {@const pruned = phase >= 2 && input.name === 'audio_encoder'}
          {#if !pruned}<text data-active-false-input-edge={input.name} data-active="true" x={input.x} y="354" text-anchor="middle" class="tag">{input.name} → talker_ar</text>{/if}
        {/each}
      {/if}
      {#if phase >= 3}
        <text data-active-false="deployment-summary" x={W / 2} y={H - 26} text-anchor="middle" class="legend strong">{t(`${COLOCATED_STAGE_COUNT} stages · ${COLOCATED_PROCESS_COUNT} processes · unchanged`, `${COLOCATED_STAGE_COUNT} 个 stage · ${COLOCATED_PROCESS_COUNT} 个进程 · 都不变`)}</text>
      {/if}
      {#if !phone || phase >= 2}<text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(`Public code test · the map gives ${COLOCATED_REQUEST_EDGE_COUNT} − ${COLOCATED_PRUNED_AUDIO_EDGE_COUNT} = ${COLOCATED_REQUEST_EDGE_COUNT - COLOCATED_PRUNED_AUDIO_EDGE_COUNT}.`, `公开代码测试 · 本图推出 ${COLOCATED_REQUEST_EDGE_COUNT} − ${COLOCATED_PRUNED_AUDIO_EDGE_COUNT} = ${COLOCATED_REQUEST_EDGE_COUNT - COLOCATED_PRUNED_AUDIO_EDGE_COUNT}。`)}</text>{/if}
      {:else if scene === 16}
      <defs>
        <marker id="skip-marker-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 z" fill="var(--muted)" />
        </marker>
        <marker id="skip-marker-inside-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 z" fill="var(--gen)" />
        </marker>
      </defs>
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 226 : 640} y={phone ? 5 : 16} />
      <text data-request-variant="R-D" x={W / 2} y="24" text-anchor="middle" class="rowlabel">{t(phone ? 'R-D · Step 28 route · only _skip changes' : 'R-D = independent variant of R · Step 28 route · only _skip changes', phone ? 'R-D · 第 28 步路线 · 只改 _skip' : 'R-D = R 的独立变化例 · 第 28 步路线 · 只改 _skip 标记')}</text>
      {#if phone}
        <text data-skip-marker-input x={W / 2} y="40" text-anchor="middle" class="tag">{t('_active = true · input_features = audio data', '_active = true · input_features = 音频数据')}</text>
      {:else}
        <text x={W / 2} y="44" text-anchor="middle" class="tag">{t('_skip = true = do not run this audio-to-number encoder', '_skip = true = 不运行这个把声音变成数字的 encoder')}</text>
        <text x="20" y="62" class="tag">{t('_active = true · input_features = audio data · both stay', '_active = true · input_features = 音频数据 · 两者都保留')}</text>
      {/if}
      {#each COLOCATED_MAIN_REQUEST_EDGES as edge}
        {@const pruned = phase >= 2 && (edge.from === 'audio_encoder' || edge.to === 'audio_encoder')}
        <path data-skip-marker-edge data-from={edge.from} data-to={edge.to} data-active={!pruned} d={routePath(edge.from, edge.to)} fill="none" stroke={edge.from === 'talker_ar' ? 'var(--gen)' : 'var(--muted)'} stroke-width={edge.from === 'talker_ar' ? 2 : 1.4} marker-end={edge.from === 'talker_ar' ? 'url(#skip-marker-inside-arrow)' : 'url(#skip-marker-arrow)'} opacity={pruned ? 0 : 1} style="transition: opacity 300ms" />
      {/each}
      {#each routeNodes.filter((node) => node.name !== 'talker_ar' && node.name !== 'code2wav') as node}
        <rect x={node.x - 6} y={node.y - 20} width={node.w + 12} height={node.h + 28} rx="9" fill="none" stroke="var(--faint)" stroke-dasharray="4 3" />
        {#if !phone}<text x={node.x + 2} y={node.y - 7} class="tag">{t('process', '进程')} · {node.device}</text>{/if}
      {/each}
      <rect x={sharedRouteBox.x} y={sharedRouteBox.y} width={sharedRouteBox.w} height={sharedRouteBox.h} rx="9" fill="none" stroke="var(--faint)" stroke-dasharray="4 3" />
      {#if !phone}<text x={sharedRouteBox.x + 6} y={sharedRouteBox.y + 17} class="tag strong">{t('shared process', '共用进程')} · GPU 0</text>{/if}
      {#each routeNodes as node}
        {@const audio = node.name === 'audio_encoder'}
        <g data-skip-marker-node={node.name}>
          <rect x={node.x} y={node.y} width={node.w} height={node.h} rx="8" fill="white" stroke="var(--line)" />
          <text x={node.x + node.w / 2} y={node.y + (audio ? (phone ? 7 : 18) : (phone ? 7 : 32))} text-anchor="middle" class="mono strong">{node.name}</text>
          {#if audio}
            <text data-skip-marker-marker x={node.x + node.w / 2} y={node.y + (phone ? 21 : 42)} text-anchor="middle" class="tag strong">{phase >= 1 ? '_skip = true' : '_skip = false'}</text>
            {#if !phone}<text data-skip-marker-input x={node.x + node.w / 2} y={node.y + 72} text-anchor="middle" class="tag">input_features = {t('present', '保留')}</text>{/if}
          {:else if phone}
            <text x={node.x + node.w / 2} y={node.y + 21} text-anchor="middle" class="tag">{node.device}</text>
          {/if}
        </g>
      {/each}
      <text data-skip-marker="edge-count" x={phone ? W / 2 : 520} y={phone ? 224 : 282} text-anchor="middle" class="legend strong">{t(`request hand-offs = ${inactiveAudioEdgeCount} / ${COLOCATED_REQUEST_EDGE_COUNT}`, `本请求交接 = ${inactiveAudioEdgeCount} / ${COLOCATED_REQUEST_EDGE_COUNT}`)}</text>
      <text data-skip-marker="count-rule" x={phone ? W / 2 : 520} y={phone ? 240 : 306} text-anchor="middle" class="legend strong">{phase >= 2 ? t(`${COLOCATED_REQUEST_EDGE_COUNT} − ${COLOCATED_PRUNED_AUDIO_EDGE_COUNT} audio = ${inactiveAudioEdgeCount}`, `${COLOCATED_REQUEST_EDGE_COUNT} − ${COLOCATED_PRUNED_AUDIO_EDGE_COUNT} 条音频边 = ${inactiveAudioEdgeCount}`) : t(`${COLOCATED_REQUEST_EDGE_COUNT} = 8 main + 3 below`, `${COLOCATED_REQUEST_EDGE_COUNT} = 主图 8 + 下列 3`)}</text>
      {#if phone}
        {#if phase >= 3}
          <text data-skip-marker-input-edge="preprocessing,image_encoder" data-active="true" x={W / 2} y="256" text-anchor="middle" class="tag">preprocessing + image_encoder → talker_ar</text>
        {:else}
          {#each ['preprocessing', 'image_encoder', 'audio_encoder'] as name, i}
            {@const pruned = phase >= 2 && name === 'audio_encoder'}
            {#if !pruned}<text data-skip-marker-input-edge={name} data-active="true" x={W / 2} y={256 + i * 16} text-anchor="middle" class="tag">{name} → talker_ar</text>{/if}
          {/each}
        {/if}
      {:else}
        <text x={W / 2} y="330" text-anchor="middle" class="legend">{t('input hand-offs to talker_ar:', '进入 talker_ar 的输入交接：')}</text>
        {#each [
          { name: 'preprocessing', x: 170 },
          { name: 'image_encoder', x: 360 },
          { name: 'audio_encoder', x: 550 },
        ] as input}
          {@const pruned = phase >= 2 && input.name === 'audio_encoder'}
          {#if !pruned}<text data-skip-marker-input-edge={input.name} data-active="true" x={input.x} y="354" text-anchor="middle" class="tag">{input.name} → talker_ar</text>{/if}
        {/each}
      {/if}
      {#if phase >= 3}
        <text data-skip-marker="deployment-summary" x={W / 2} y={H - 26} text-anchor="middle" class="legend strong">{t(`${COLOCATED_STAGE_COUNT} stages · ${COLOCATED_PROCESS_COUNT} processes · unchanged`, `${COLOCATED_STAGE_COUNT} 个 stage · ${COLOCATED_PROCESS_COUNT} 个进程 · 都不变`)}</text>
      {/if}
      {#if !phone || phase >= 2}<text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Public route test · precedence from source.' : 'Public _skip route test + source-derived precedence; no model run.', '公开路线测试 + 源码推演的优先顺序；没有运行模型。')}</text>{/if}
      {:else if scene === 17}
      <defs>
        <marker id="wait-source-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 z" fill="var(--muted)" />
        </marker>
      </defs>
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 200 : 640} y={phone ? 506 : 16} />
      <text x={W / 2} y="24" text-anchor="middle" class="rowlabel">{t(phone ? '4 independent cases · not R · wait list' : 'Four independent public cases · not R · thinker’s wait list', phone ? '4 个独立公开例 · 不是 R · 等待名单' : '四个独立公开例 · 不是 R · thinker 的等待名单')}</text>
      {#if phone}
        <text x={W / 2} y="44" text-anchor="middle" class="tag">{t('wait list = results thinker needs', '等待名单 = thinker 需要的结果')}</text>
        <text x={W / 2} y="60" text-anchor="middle" class="tag">{t('before it can use the request', '到齐后才能使用这个请求')}</text>
      {:else}
        <text x={W / 2} y="46" text-anchor="middle" class="tag">{t('wait list = the source results thinker needs before using the request', '等待名单 = thinker 使用请求前必须收到的来源结果')}</text>
      {/if}

      {#if phase < 3}
      {@const leftX = phone ? 12 : 16}
      {@const leftY = phone ? 78 : 70}
      {@const leftW = phone ? 276 : 280}
      {@const leftH = phone ? 180 : 240}
      {@const rightX = phone ? 12 : 336}
      {@const rightY = phone ? 280 : 70}
      {@const rightW = phone ? 276 : 368}
      {@const rightH = phone ? 220 : 240}
      <rect x={leftX} y={leftY} width={leftW} height={leftH} rx="10" fill="var(--bg)" stroke="var(--line)" />
      <text data-wait-case={waitCase.id} x={leftX + 12} y={leftY + 22} class="tag strong">{waitCase.id === 'audio-input' ? t('PUBLIC CASE · audio input only', '公开例 · 只有音频输入') : waitCase.id === 'missing-audio' ? t('FRESH PUBLIC CASE · no audio input', '另起公开例 · 没有音频输入') : waitCase.id === 'inactive-audio' ? t('FRESH PUBLIC CASE · _active = false', '另起公开例 · _active = false') : t('FRESH PUBLIC CASE · both _skip = true', '另起公开例 · 两个 _skip = true')}</text>
      {#each waitRequestLines as line, i}
        <text data-wait-request-line={i} x={leftX + 12} y={leftY + 58 + i * 26} class={line.includes('_') ? 'mono' : 'tag'}>{line}</text>
      {/each}

      {#if phone}
        <line x1="150" y1="262" x2="150" y2="274" stroke="var(--muted)" stroke-width="1.4" marker-end="url(#wait-source-arrow)" />
      {:else}
        <line x1="302" y1="180" x2="328" y2="180" stroke="var(--muted)" stroke-width="1.4" marker-end="url(#wait-source-arrow)" />
      {/if}

      <rect x={rightX} y={rightY} width={rightW} height={rightH} rx="10" fill="var(--bg)" stroke="var(--line)" />
      <text x={rightX + 12} y={rightY + 22} class="tag strong">{t('THINKER · REQUIRED SOURCE RESULTS', 'THINKER · 必须收到的来源结果')}</text>
      {#each waitCase.waitSources as source (source)}
        <rect data-wait-source-row={source} x={rightX + 12} y={rightY + 46 + waitCase.waitSources.indexOf(source) * 62} width={rightW - 24} height="48" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text data-wait-source={source} x={rightX + 24} y={rightY + 76 + waitCase.waitSources.indexOf(source) * 62} class="mono strong">{source}</text>
      {/each}
      <text data-wait-count={waitSourceCount} x={rightX + rightW / 2} y={rightY + (phone ? 196 : 220)} text-anchor="middle" class="legend strong">{t(`required results = ${waitSourceCount}`, `需要的结果 = ${waitSourceCount}`)}</text>

      {:else}
        {#each waitSummaryRows as row, i}
          <g data-wait-final-case={row.id} data-wait-count={row.waitSources.length} transform={`translate(${phone ? 12 : 16} ${phone ? 78 + i * 105 : 70 + i * 62})`}>
            <rect width={phone ? 276 : 688} height={phone ? 96 : 54} rx="9" fill="var(--bg)" stroke={i === 0 ? 'var(--accent)' : 'var(--line)'} />
            <text x="12" y="20" class="tag strong">{row.title}</text>
            <text x="12" y={phone ? 42 : 40} class="tag">{row.input}</text>
            <text data-wait-final-sources x={phone ? 12 : 400} y={phone ? 82 : 40} class="mono strong">wait = {row.waitSources.join(' + ')}</text>
          </g>
        {/each}
      {/if}
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Public test expectations · no model run.', '公开测试的预期名单；没有运行模型。')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Selection only · arrivals and starting work: Ch. 4 Step 1.', '只讲名单选择；到达和开始工作见第 4 章第 1 步。')}</text>
      {:else if scene === 18}
      <defs>
        <marker id="stored-result-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 z" fill="var(--accent)" />
        </marker>
      </defs>
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 236 : 640} y={phone ? 82 : 16} />
      <text x={W / 2} y="24" text-anchor="middle" class="rowlabel">{t(phone ? 'DIRECT CALL · not R · public input' : 'SEPARATE DIRECT CALL · not R · public _skip input', phone ? '直接调用 · 不是 R · 公开输入' : '另起一次直接调用 · 不是 R · 公开 _skip 输入')}</text>
      <text x={W / 2} y="46" text-anchor="middle" class="tag">{t('_result = an answer saved in the request', '_result = 请求里保存的一份结果')}</text>
      <text x={W / 2} y="66" text-anchor="middle" class="tag">{t(phone ? 'this function only · not Step 31’s route' : 'direct call = run this function, not Step 31’s pruned route', phone ? '只调用这个函数 · 不走第 31 步路线' : '直接调用 = 运行这个函数，不走第 31 步裁剪后的路线')}</text>
      {#each ['fixture', 'request', 'branch', 'stores'] as part, i}
        {@const panelX = phone ? 12 : 16 + i * 176}
        {@const panelY = phone ? 106 + i * 124 : 86}
        {@const panelW = phone ? 276 : 160}
        {@const panelH = phone ? (part === 'stores' ? 156 : 112) : 204}
        <rect data-stored-result={part} data-revealed={phase >= i} x={panelX} y={panelY} width={panelW} height={panelH} rx="10" fill="var(--bg)" stroke={phase >= i ? 'var(--accent)' : 'var(--line)'} />
        <text x={panelX + 12} y={panelY + 22} class="tag strong">{part === 'fixture' ? t('1 · PUBLIC INPUT', '1 · 公开输入') : part === 'request' ? t('2 · BUILD REQUEST', '2 · 构造请求') : part === 'branch' ? t('3 · CHOOSE RESULT', '3 · 选择结果') : t('4 · SAVE RESULT', '4 · 保存结果')}</text>
        {#if phase >= i}
          {#if part === 'fixture'}
            <text data-stored-result-stage x={panelX + 12} y={panelY + 52} class="mono strong">{QWEN_SKIP_RESULT_STAGE}</text>
            <text data-stored-result-skip x={panelX + 12} y={panelY + 80} class="mono">_skip: true</text>
            <text data-stored-result-value x={panelX + 12} y={panelY + 108} class="mono">_result: {QWEN_SKIP_RESULT_EMPTY_DICT}</text>
          {:else if part === 'request'}
            <text data-stored-result-model-inputs x={panelX + 12} y={panelY + 40} class="mono">model_inputs = {QWEN_SKIP_RESULT_EMPTY_DICT}</text>
            <text x={panelX + 12} y={panelY + 60} class="tag">{t('values the model would read', '模型本来要读的值')}</text>
            <text data-stored-result-request x={panelX + 12} y={panelY + 84} class="mono">skip_result = {QWEN_SKIP_RESULT_EMPTY_DICT}</text>
            <text x={panelX + 12} y={panelY + 104} class="tag">{t('the saved result to use', '这里要用的保存结果')}</text>
          {:else if part === 'branch'}
            <text data-stored-result-branch x={panelX + 12} y={panelY + 40} class="mono strong">result = skip_result</text>
            <text x={panelX + 12} y={panelY + 60} class="tag">{t('use the saved answer', '使用保存的结果')}</text>
            <text data-stored-result-cache x={panelX + 12} y={panelY + 82} class="tag" fill="var(--muted)">{t('cache lookup: not called', '缓存查询：没有调用')}</text>
            <text data-stored-result-model x={panelX + 12} y={panelY + 104} class="tag" fill="var(--muted)">{t('model(...): not called', 'model(...)：没有调用')}</text>
          {:else}
            {#each QWEN_SKIP_RESULT_OUTPUT_STORES as store, j}
              <text data-stored-result-store={store} x={panelX + 12} y={panelY + (phone ? 44 : 48) + j * (phone ? 58 : 62)} class="mono strong">{store}</text>
              <text data-stored-result-store-value={store} x={panelX + 12} y={panelY + (phone ? 66 : 70) + j * (phone ? 58 : 62)} class="mono">[{QWEN_SKIP_RESULT_STAGE}] = {QWEN_SKIP_RESULT_EMPTY_DICT}</text>
              <text x={panelX + 12} y={panelY + (phone ? 86 : 90) + j * (phone ? 58 : 62)} class="tag">{store === 'encoder_outs' ? t('encoder results for thinker', '给 thinker 的 encoder 结果') : t('results for a later stage', '给后续 stage 的结果')}</text>
            {/each}
            {#if !phone}
              <text data-stored-result-state x={panelX + 12} y={panelY + 174} class="tag" style="fill: var(--accent)">store_state ✓</text>
              <text x={panelX + 12} y={panelY + 192} class="tag">{t('save the updated request', '保存更新后的请求')}</text>
            {/if}
          {/if}
        {:else}
          <text x={panelX + 12} y={panelY + 52} class="tag">? · {t('not reached', '尚未走到')}</text>
        {/if}
        {#if i < 3 && phase > i}
          {#if phone}
            <line x1="150" y1={panelY + panelH + 1} x2="150" y2={panelY + panelH + 9} stroke="var(--accent)" stroke-width="1.4" marker-end="url(#stored-result-arrow)" />
          {:else}
            <line x1={panelX + panelW + 2} y1="188" x2={panelX + panelW + 13} y2="188" stroke="var(--accent)" stroke-width="1.4" marker-end="url(#stored-result-arrow)" />
          {/if}
        {/if}
      {/each}
      {#if phase >= 3}
        <text data-stored-result-summary x={W / 2} y={phone ? 650 : 320} text-anchor="middle" class="legend strong">model calls = {QWEN_SKIP_RESULT_MODEL_CALL_COUNT} · {t(`result lists = ${QWEN_SKIP_RESULT_OUTPUT_STORE_COUNT}`, `结果名单 = ${QWEN_SKIP_RESULT_OUTPUT_STORE_COUNT}`)}</text>
        {#if phone}<text data-stored-result-state x={W / 2} y="672" text-anchor="middle" class="legend strong">store_state = {t('save the updated request ✓', '保存更新后的请求 ✓')}</text>{/if}
      {/if}
      <rect x={phone ? 38 : 210} y={phone ? 700 : 336} width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 54 : 226} y={phone ? 710 : 346} class="legend">{t('saved result', '保存的结果')}</text>
      <rect x={phone ? 170 : 420} y={phone ? 700 : 336} width="10" height="10" rx="2" fill="var(--bg)" stroke="var(--muted)" />
      <text x={phone ? 186 : 436} y={phone ? 710 : 346} class="legend">{t('not called', '没有调用')}</text>
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'Public input · source-derived direct call.' : 'Public input; direct execution follows source, not that route test.', phone ? '公开输入 · 直接调用按源码推演' : '输入来自公开测试；直接执行按源码推演，不是那个路线测试。')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Step 31’s route is separate · no model run.' : 'Step 31’s pruned route is separate; no model run here.', phone ? '第 31 步路线是另一回事 · 没有运行模型' : '第 31 步裁剪后的路线是另一回事；这里没有运行模型。')}</text>
      {:else if scene === 19}
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 226 : 640} y={phone ? 14 : 16} />
      <text x={phone ? 16 : 20} y={phone ? 18 : 26} class="rowlabel">{t(phone ? 'Gate 1 · owner check' : 'Gate 1 also checks who owns the field', phone ? '第一关 · 归谁管' : '第一关还检查字段归谁管')}</text>
      <text x={phone ? 16 : 20} y={phone ? 36 : 46} class="tag">{t(phone ? 'next = request destination · model-owned' : 'next = where a request goes next · the model owns this route', phone ? 'next = 请求去向 · 模型持有' : 'next = 请求接下来去哪里 · 路线由模型持有')}</text>
      <rect data-internal-next="route" x={phone ? 12 : 16} y={phone ? 46 : 62} width={phone ? 276 : 196} height={phone ? 76 : 148} rx="10" fill="var(--bg)" stroke="var(--line)" />
      <text x={phone ? 24 : 28} y={phone ? 62 : 82} class="tag">{t('patch = accepted path = value change', 'patch = 一项被接受的改动')}</text>
      <text x={phone ? 24 : 28} y={phone ? 82 : 106} class="mono strong">thinker → {INTERNAL_NEXT_VALUE}</text>
      <text x={phone ? 24 : 28} y={phone ? 98 : 130} class="mono">thinker:</text>
      <text data-internal-next="yaml" x={phone ? 40 : 44} y={phone ? 116 : 154} class="mono">next: {INTERNAL_NEXT_VALUE}</text>
      {#if !phone}
        {#each [
          { x: 232, title: t('1 · field writable?', '1 · 字段可写吗'), sub: t('when the file loads', '读文件时') },
          { x: 392, title: t('2 · value fits?', '2 · 值装得下吗'), sub: t('when the file loads', '读文件时') },
          { x: 552, title: t('3 · factory takes it?', '3 · 工厂接受吗'), sub: t('before the stage starts', 'stage 启动前') },
        ] as gate}
          <rect x={gate.x} y="62" width={gate.x === 552 ? 152 : 140} height="64" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x={gate.x + (gate.x === 552 ? 76 : 70)} y="82" text-anchor="middle" class="tag strong">{gate.title}</text>
          <text x={gate.x + (gate.x === 552 ? 76 : 70)} y="100" text-anchor="middle" class="tag">{gate.sub}</text>
        {/each}
        <line x1="374" y1="94" x2="390" y2="94" stroke="var(--muted)" stroke-width="1.4" />
        <line x1="534" y1="94" x2="550" y2="94" stroke="var(--muted)" stroke-width="1.4" />
        {#if phase >= 1 && phase < 2}
          <text data-internal-next="gate1" x="302" y="150" text-anchor="middle" class="tag" style="fill: var(--accent)">✓ next {t('exists', '存在')}</text>
          <text x="302" y="170" text-anchor="middle" class="tag">{t('one name, a list, or none', '一个名字、名单或空')}</text>
        {/if}
        {#if phase >= 2}<text data-internal-next="gate1-refused" x="302" y="158" text-anchor="middle" class="tag strong" style="fill: var(--eos)">✗ internal · {t('model-owned', '模型持有')}</text>{/if}
        {#if phase >= 3}
          <text data-internal-next="gate2" x="462" y="158" text-anchor="middle" class="tag">{t('not reached', '尚未走到')}</text>
          <text data-internal-next="gate3" x="628" y="158" text-anchor="middle" class="tag">{t('not reached', '尚未走到')}</text>
        {/if}
        {#if phase >= 2}
          <g data-internal-next="refusal" data-error={INTERNAL_NEXT_ERROR}>
            <rect x="16" y="224" width="336" height="140" rx="10" fill="var(--bg)" stroke="var(--eos)" />
            <text x="28" y="244" class="tag strong" style="fill: var(--eos)">next · ConfigPathError</text>
            <text x="28" y="266" class="mono">{INTERNAL_NEXT_PATH}</text>
            <text x="28" y="288" class="tag">{t('internal · the model owns the route', '内部字段 · 路线由模型持有')}</text>
            <text x="28" y="310" class="tag">{t('even the existing value is refused', '即使照抄现有值也会被拒绝')}</text>
            <text data-internal-next="patch-count" x="28" y="332" class="tag strong">{INTERNAL_NEXT_PATCH_COUNT} {t('patches formed · gates 2 + 3 skipped', '个补丁生成 · 跳过第二、三关')}</text>
          </g>
        {/if}
        {#if phase === 4}
          <g data-internal-next="unknown" data-error={UNKNOWN_NEXT_ERROR}>
            <rect x="368" y="224" width="336" height="140" rx="10" fill="var(--bg)" stroke="var(--eos)" />
            <text x="380" y="244" class="tag strong" style="fill: var(--eos)">{UNKNOWN_NEXT_FIELD} · ConfigPathError</text>
            <text x="380" y="266" class="mono">no field '{UNKNOWN_NEXT_FIELD}'</text>
            <text x="380" y="288" class="mono">did you mean: {INTERNAL_NEXT_PATH}</text>
            <text x="380" y="310" class="tag">{t('unknown field · also stopped at gate 1', '未知字段 · 同样停在第一关')}</text>
            <text x="380" y="332" class="tag">{t('different reason from internal next', '与内部字段 next 的原因不同')}</text>
          </g>
        {/if}
        {#if phase >= 5}
          <g data-internal-next="control">
            <rect x="368" y="224" width="336" height="140" rx="10" fill="var(--bg)" stroke="var(--accent)" />
            <text x="380" y="244" class="tag strong" style="fill: var(--accent)">{t('writable control', '可写对照')}</text>
            <text x="380" y="266" class="mono">gpu_memory_fraction: {THINKER_FRACTION}</text>
            <text x="380" y="288" class="tag">{t('gates 1 + 2 pass', '第一、二关通过')}</text>
            <text data-internal-next="control-count" x="380" y="310" class="tag strong">{WRITABLE_CONTROL_PATCH_COUNT} {t('patch formed', '个补丁生成')}</text>
            <text x="380" y="332" class="tag">{t('gate 3 runs later', '第三关随后继续检查')}</text>
            <text data-internal-next="unknown-summary" x="380" y="352" class="tag">{t('Earlier: nexxt = no field · suggested next', '前例：nexxt = 无此字段 · 建议 next')}</text>
          </g>
        {/if}
      {:else}
        {#each [
          { x: 12, title: t('1 · writable?', '1 · 可写吗'), sub: t('on file load', '读文件时') },
          { x: 106, title: t('2 · value fits?', '2 · 值合法吗'), sub: t('on file load', '读文件时') },
          { x: 200, title: t('3 · factory?', '3 · 工厂接受吗'), sub: t('builds a stage', '搭 stage 的函数') },
        ] as gate}
          <rect x={gate.x} y="130" width="88" height="66" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x={gate.x + 44} y="146" text-anchor="middle" class="tag strong">{gate.title}</text>
          <text x={gate.x + 44} y="162" text-anchor="middle" class="tag">{gate.sub}</text>
        {/each}
        {#if phase >= 1 && phase < 2}
          <text data-internal-next="gate1" x="56" y="176" text-anchor="middle" class="tag" style="fill: var(--accent)">✓ next {t('exists', '存在')}</text>
          <text x="56" y="190" text-anchor="middle" class="tag">{t('name / list / none', '名字／名单／空')}</text>
        {/if}
        {#if phase >= 2}<text data-internal-next="gate1-refused" x="56" y="176" text-anchor="middle" class="tag strong" style="fill: var(--eos)">✗ {t('model-owned', '模型持有')}</text>{/if}
        {#if phase >= 3}
          <text data-internal-next="gate2" x="150" y="176" text-anchor="middle" class="tag">{t('not reached', '尚未走到')}</text>
          <text data-internal-next="gate3" x="244" y="176" text-anchor="middle" class="tag">{t('not reached', '尚未走到')}</text>
        {/if}
        {#if phase >= 2 && phase < 4}
          <g data-internal-next="refusal" data-error={INTERNAL_NEXT_ERROR}>
            <rect x="12" y="204" width="276" height="64" rx="10" fill="var(--bg)" stroke="var(--eos)" />
            <text x="24" y="220" class="tag strong" style="fill: var(--eos)">next · ConfigPathError</text>
            <text x="24" y="238" class="mono">{INTERNAL_NEXT_PATH}</text>
            <text data-internal-next="patch-count" x="24" y="256" class="tag strong">{INTERNAL_NEXT_PATCH_COUNT} {t('patches · gates 2 + 3 skipped', '个补丁 · 跳过第二、三关')}</text>
          </g>
        {/if}
        {#if phase === 4}
          <g data-internal-next="unknown" data-error={UNKNOWN_NEXT_ERROR}>
            <rect x="12" y="204" width="276" height="64" rx="10" fill="var(--bg)" stroke="var(--eos)" />
            <text x="24" y="220" class="tag strong" style="fill: var(--eos)">{UNKNOWN_NEXT_FIELD} · ConfigPathError</text>
            <text data-internal-next="patch-count" x="24" y="238" class="mono">next: {INTERNAL_NEXT_PATCH_COUNT} patches · no field '{UNKNOWN_NEXT_FIELD}'</text>
            <text x="24" y="256" class="mono">did you mean: {INTERNAL_NEXT_PATH}</text>
          </g>
        {/if}
        {#if phase >= 5}
          <g data-internal-next="control">
            <rect x="12" y="204" width="276" height="64" rx="10" fill="var(--bg)" stroke="var(--accent)" />
            <text data-internal-next="patch-count" x="24" y="220" class="tag strong" style="fill: var(--accent)">next ConfigPathError · {INTERNAL_NEXT_PATCH_COUNT} {t('patches', '个补丁')}</text>
            <text data-internal-next="control-count" x="24" y="238" class="tag">gpu_memory_fraction: {THINKER_FRACTION} · {WRITABLE_CONTROL_PATCH_COUNT} {t('patch', '个补丁')}</text>
            <text data-internal-next="unknown-summary" x="24" y="256" class="tag">{t('gates 1 + 2 ✓ · nexxt = no field → next', '第一、二关通过 · nexxt = 无此字段 → next')}</text>
          </g>
        {/if}
      {/if}
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'Constructed next/nexxt examples.' : 'Constructed next/nexxt examples from source; no model run.', 'next／nexxt 是按源码构造的例子；没有运行模型。')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Public visibility test uses .name.' : 'The public internal-visibility test uses stages.thinker.name.', '公开内部字段可见性测试使用 stages.thinker.name。')}</text>
      {:else if scene === 20}
      <defs>
        <marker id="check-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 z" fill="var(--accent)" />
        </marker>
      </defs>
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 226 : 640} y={phone ? 14 : 16} />
      <text x={phone ? 16 : 20} y={phone ? 24 : 26} class="rowlabel">{t(phone ? 'Two inputs · two results' : 'Two independent input → expected result examples', '两个独立例子：各自输入 → 预期结果')}</text>
      <text x={phone ? 16 : 20} y={phone ? 44 : 46} class="tag">{t(phone ? 'two constructed examples · factory = builds a stage' : 'not two lines in one run · factory = the function that builds a stage', phone ? '两个构造例 · factory = 搭建 stage 的函数' : '不是同一文件的先后结果 · factory = 搭建 stage 的函数')}</text>
      <g data-gate-fixture="a" data-expect="ConfigPathError">
        <rect x={phone ? 12 : 16} y={phone ? 48 : 62} width={phone ? 276 : 196} height={phone ? 48 : 68} rx="10" fill="var(--bg)" stroke="var(--line)" />
        {#if phase >= 1}<rect x={phone ? 12 : 16} y={phone ? 48 : 62} width={phone ? 276 : 196} height={phone ? 48 : 68} rx="10" fill="var(--eos-soft)" stroke="var(--eos)" />{/if}
        <text x={phone ? 24 : 28} y={phone ? 64 : 78} class="tag strong">A · stages.thinker · {t('wrong name', '错名')}</text>
        <text x={phone ? 24 : 28} y={phone ? 79 : 96} class="tag">{t('expected: ConfigPathError', '预期：ConfigPathError')}</text>
        <text x={phone ? 24 : 28} y={phone ? 92 : 118} class="mono">gpu_memory_fractions: {THINKER_FRACTION}</text>
      </g>
      <g data-gate-fixture="b" data-expect="factory argument">
        <rect x={phone ? 12 : 16} y={phone ? 102 : 140} width={phone ? 276 : 196} height={phone ? 48 : 70} rx="10" fill="var(--bg)" stroke="var(--line)" />
        {#if phase >= 2}<rect x={phone ? 12 : 16} y={phone ? 102 : 140} width={phone ? 276 : 196} height={phone ? 48 : 70} rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />{/if}
        <text x={phone ? 24 : 28} y={phone ? 118 : 156} class="tag strong">B · stages.thinker · {t('valid line', '合法行')}</text>
        <text x={phone ? 24 : 28} y={phone ? 133 : 174} class="tag">{t(`expected: ${THINKER_FRACTION} reaches factory`, `预期：${THINKER_FRACTION} 进入工厂`)}</text>
        <text x={phone ? 24 : 28} y={phone ? 146 : 198} class="mono">gpu_memory_fraction: {THINKER_FRACTION}</text>
      </g>
      {#if phase >= 1}<line data-wrong-strike x1={phone ? 24 : 28} x2={phone ? 200 : 204} y1={phone ? 86 : 112} y2={phone ? 86 : 112} stroke="var(--eos)" stroke-width="1.4" />{/if}
      {#if phase >= 2}
        <text data-gate-value data-gate={correctGate} x={phone ? [56, 150, 244][correctGate - 1] : 340} y={phone ? 190 : 119} text-anchor="middle" class="mono strong" fill="var(--accent)"
          style={`transform: translate(${phone ? 0 : gateValueOffset}px, 0px); transition: transform 500ms;`}>{THINKER_FRACTION}</text>
      {/if}
      {#if !phone}
        {#each [
          { x: 232, title: t('1 · real field?', '1 · 字段存在吗'), sub: t('when the file loads', '读文件时') },
          { x: 392, title: t('2 · value fits?', '2 · 值装得下吗'), sub: t('when the file loads', '读文件时') },
          { x: 552, title: t('3 · factory takes it?', '3 · 工厂接受吗'), sub: t('before the stage starts', 'stage 启动前') },
        ] as gate}
          <rect x={gate.x} y="62" width={gate.x === 552 ? 152 : 140} height="64" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x={gate.x + (gate.x === 552 ? 76 : 70)} y="82" text-anchor="middle" class="tag strong">{gate.title}</text>
          <text x={gate.x + (gate.x === 552 ? 76 : 70)} y="100" text-anchor="middle" class="tag">{gate.sub}</text>
        {/each}
        <line x1="374" y1="94" x2="390" y2="94" stroke="var(--muted)" stroke-width="1.4" />
        <line x1="534" y1="94" x2="550" y2="94" stroke="var(--muted)" stroke-width="1.4" />
        {#if phase >= 1}
          <text x="302" y="118" text-anchor="middle" class="tag strong" style="fill: var(--eos)">✗</text>
          <text x="302" y="142" text-anchor="middle" class="tag" style="fill: var(--eos)">{t('✗ example A · refused', '✗ 例子 A · 拒绝')}</text>
        {/if}
        {#if phase >= 2}<text x="302" y="158" text-anchor="middle" class="tag" style="fill: var(--accent)">{t('✓ example B · found', '✓ 例子 B · 字段存在')}</text>{/if}
        {#if phase >= 3}<text x="462" y="158" text-anchor="middle" class="tag" style="fill: var(--accent)">{t(`✓ ${THINKER_FRACTION} stays ${THINKER_FRACTION}`, `✓ ${THINKER_FRACTION} 还是 ${THINKER_FRACTION}`)}</text>{/if}
        {#if phase >= 4}
          <text x="628" y="158" text-anchor="middle" class="tag" style="fill: var(--accent)">{t('✓ factory has it', '✓ 工厂有它')}</text>
          <text x="628" y="174" text-anchor="middle" class="tag" style="fill: var(--accent)">total_gpu_memory_fraction</text>
        {/if}
        {#if phase >= 1}
          <rect data-gate-error x="16" y="224" width="356" height="88" rx="10" fill="var(--bg)" stroke="var(--eos)" />
          <text x="28" y="244" class="tag strong" style="fill: var(--eos)">{t('example A · expected ConfigPathError', '例子 A · 预期 ConfigPathError')}</text>
          <text x="28" y="266" class="mono">no field 'gpu_memory_fractions'</text>
          <text x="28" y="288" class="mono">did you mean: stages.thinker.gpu_memory_fraction</text>
        {/if}
        {#if phase >= 4}
          <line x1="628" y1="180" x2="628" y2="216" stroke="var(--accent)" stroke-width="1.6" marker-end="url(#check-arrow)" />
          <rect data-factory-value x="392" y="224" width="312" height="88" rx="10" fill="var(--bg)" stroke="var(--accent)" />
          <text x="404" y="244" class="tag strong" style="fill: var(--accent)">{t('example B · expected factory argument', '例子 B · 预期工厂参数')}</text>
          <text x="404" y="268" class="mono">total_gpu_memory_fraction = {THINKER_FRACTION}</text>
          <text x="404" y="288" class="tag">{t('injected because the factory declares it', '工厂声明了这个参数，值才被注入')}</text>
        {/if}
      {:else}
        {#each [
          { x: 12, title: t('1 · real field?', '1 · 字段存在吗') },
          { x: 106, title: t('2 · value fits?', '2 · 值装得下吗') },
          { x: 200, title: t('3 · factory?', '3 · 工厂?') },
        ] as gate}
          <rect x={gate.x} y="154" width="88" height="44" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x={gate.x + 44} y="174" text-anchor="middle" class="tag strong">{gate.title}</text>
        {/each}
        {#if phase === 1}<text x="56" y="190" text-anchor="middle" class="tag strong" style="fill: var(--eos)">{t('✗ A', '✗ A')}</text>{/if}
        {#if phase >= 1}
          <rect data-gate-error x="12" y="206" width="276" height="40" rx="10" fill="var(--bg)" stroke="var(--eos)" />
          <text x="24" y="222" class="tag strong" style="fill: var(--eos)">{t('example A · expected ConfigPathError', '例子 A · 预期 ConfigPathError')}</text>
          <text x="24" y="238" class="tag">{t('A stops at gate 1 · later gates skipped', 'A 停在第一关 · 后两关跳过')}</text>
        {/if}
        {#if phase >= 4}
          <rect data-factory-value x="12" y="252" width="276" height="40" rx="10" fill="var(--bg)" stroke="var(--accent)" />
          <text x="24" y="268" class="tag strong" style="fill: var(--accent)">{t('example B · expected factory argument', '例子 B · 预期工厂参数')}</text>
          <text x="24" y="286" class="mono">total_gpu_memory_fraction = {THINKER_FRACTION}</text>
        {/if}
      {/if}
      {#if !phone}<text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('An explicit factory kwarg the factory does not declare is refused; optional placement defaults are injected only when declared.', '显式 factory kwarg 若未声明会被拒绝；placement 可选默认值只在声明时注入。')}</text>{/if}
      {#if !phone}<text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Two independent source-derived examples; no public test or model run.', '两个独立构造例；未运行公开测试或模型。')}</text>{/if}
      {:else if scene === 21}
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 226 : 640} y={phone ? 14 : 16} />
      <text x={phone ? 16 : 20} y={phone ? 24 : 26} class="rowlabel">{t(phone ? 'Who owns gpu_id?' : 'Placement owns the GPU number', phone ? 'gpu_id 归谁管？' : 'GPU 编号由 placement 持有')}</text>
      <text x={phone ? 16 : 20} y={phone ? 44 : 46} class="tag">{t(phone ? 'placement = picks the GPU · factory.* = factory values' : 'placement = chooses each stage’s GPU · factory.* = values for the stage factory', phone ? 'placement = 选 GPU · factory.* = 给工厂的值' : 'placement = 给每个 stage 选 GPU · factory.* = 交给 stage 工厂的值')}</text>
      {#if !phone}
        <g data-placement="stage">
          <rect x="16" y="62" width="220" height="150" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y="82" class="tag strong">{t('constructed stage', '构造的 stage')}</text>
          <rect x="28" y="94" width="10" height="10" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="44" y="104" class="mono">gpu: {PLACEMENT_GPU_ID} · placement</text>
          <text x="28" y="122" class="mono">model_path: dummy-model</text>
          <text x="28" y="140" class="mono">process: pipeline</text>
          <text x="28" y="158" class="mono">factory:</text>
          {#if phase >= 1 && phase < 4}<text data-placement="factory-line" x="44" y="180" class="mono strong" style="fill: var(--eos)">gpu_id: {FACTORY_GPU_ID}</text>{/if}
          {#if phase >= 4}<text data-placement="removed" x="28" y="200" class="tag strong">{t('factory.gpu_id removed', '已删掉 factory.gpu_id')}</text>{/if}
        </g>
        <g data-placement="checks-card">
          <rect x="256" y="62" width="200" height="150" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="268" y="82" class="tag strong">{t('file checks + validation', '文件检查 + 配置校验')}</text>
          {#if phase >= 2}
            <text data-placement="checks" x="268" y="112" class="tag" style="fill: var(--accent)">✓ free-form path · Any</text>
            <text x="268" y="138" class="tag" style="fill: var(--accent)">✓ int {FACTORY_GPU_ID} stays {FACTORY_GPU_ID}</text>
          {/if}
          {#if phase === 3}
            <text x="268" y="170" class="tag strong" style="fill: var(--eos)">{t('validation refuses', '配置校验拒绝')}</text>
            <text x="268" y="194" class="mono">{PLACEMENT_CONFLICT_NAMES.join(', ')} = reserved</text>
          {/if}
          {#if phase >= 4}
            <text data-placement="validation-pass" x="268" y="170" class="tag strong" style="fill: var(--accent)">{t('✓ validation passes', '✓ 配置校验通过')}</text>
            <text x="268" y="194" class="tag">0 {t('reserved names', '个保留名')}</text>
          {/if}
        </g>
        <g data-placement="signature">
          <rect x="496" y="62" width="208" height="150" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="508" y="82" class="tag strong">runtime_factory</text>
          <text x="508" y="110" class="mono">gpu_id: DECLARED</text>
          {#if phase === 3}<text data-placement="signature-status" x="508" y="148" class="tag strong" style="fill: var(--eos)">{t('worker not reached', 'worker 不会走到')}</text>{/if}
          {#if phase === 4}<text data-placement="signature-status" x="508" y="148" class="tag strong" style="fill: var(--accent)">{t('validation passed', '配置校验已通过')}</text>{/if}
          {#if phase >= 5}<text data-placement="signature-status" x="508" y="148" class="tag strong" style="fill: var(--gen)">gpu_id = {PLACEMENT_GPU_ID}</text>{/if}
          {#if phase >= 5}<text x="508" y="176" class="tag">{t('injected by placement', '由 placement 注入')}</text>{/if}
        </g>
        {#if phase >= 3}
          <g data-placement="refusal">
            <rect x="16" y="240" width="336" height="120" rx="10" fill="var(--bg)" stroke="var(--eos)" />
            <text data-placement="refusal-title" x="28" y="260" class="tag strong" style="fill: var(--eos)">WITH factory.gpu_id · ValueError</text>
            <text x="28" y="286" class="mono">{PLACEMENT_CONFLICT_COUNT} reserved name: {PLACEMENT_CONFLICT_NAMES.join(', ')}</text>
            <text x="28" y="312" class="mono">stage 's' sets ['gpu_id'] under factory.*</text>
            <text x="28" y="338" class="tag">{t('worker starts = 0 · factory calls = 0', 'worker 启动 = 0 · 工厂调用 = 0')}</text>
          </g>
        {/if}
        {#if phase >= 5}
          <g data-placement="success">
            <rect x="368" y="240" width="336" height="120" rx="10" fill="var(--bg)" stroke="var(--gen)" />
            <text data-placement="success-title" x="380" y="260" class="tag strong" style="fill: var(--gen)">{t('WITHOUT factory.gpu_id · VALID', '删掉 factory.gpu_id 后通过')}</text>
            <text x="380" y="292" class="mono">stage.gpu = {PLACEMENT_GPU_ID} → gpu_id = {PLACEMENT_GPU_ID}</text>
            <text x="380" y="318" class="tag">{t('the declared factory parameter receives it', '工厂声明的参数收到这个值')}</text>
            <text x="380" y="340" class="tag">{t('injected values = 1 · gpu_id = 0, not 4', '注入值 = 1 个 · gpu_id 是 0，不是 4')}</text>
          </g>
        {/if}
      {:else}
        <g data-placement="stage">
          <rect x="12" y="60" width="276" height="140" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="24" y="80" class="tag strong">{t('constructed stage', '构造的 stage')}</text>
          <rect x="24" y="86" width="10" height="10" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="40" y="96" class="mono">gpu: {PLACEMENT_GPU_ID} · placement</text>
          <text x="24" y="114" class="mono">model_path: dummy-model</text>
          <text x="24" y="132" class="mono">process: pipeline</text>
          <text x="24" y="150" class="mono">factory:</text>
          {#if phase >= 1 && phase < 4}<text data-placement="factory-line" x="40" y="172" class="mono strong" style="fill: var(--eos)">gpu_id: {FACTORY_GPU_ID}</text>{/if}
          {#if phase >= 4}<text data-placement="removed" x="24" y="190" class="tag strong">{t('factory.gpu_id removed', '已删掉 factory.gpu_id')}</text>{/if}
        </g>
        <g data-placement="checks-card">
          <rect x="12" y="216" width="276" height="110" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="24" y="236" class="tag strong">{t('file checks + validation', '文件检查 + 配置校验')}</text>
          {#if phase >= 2}
            <text data-placement="checks" x="24" y="262" class="tag" style="fill: var(--accent)">✓ free-form path · Any</text>
            <text x="24" y="286" class="tag" style="fill: var(--accent)">✓ int {FACTORY_GPU_ID} stays {FACTORY_GPU_ID}</text>
          {/if}
          {#if phase === 3}<text x="24" y="312" class="tag strong" style="fill: var(--eos)">{t(`validation refuses · ${PLACEMENT_CONFLICT_NAMES.join(', ')} reserved`, `配置校验拒绝 · ${PLACEMENT_CONFLICT_NAMES.join(', ')} 为保留名`)}</text>{/if}
          {#if phase >= 4}<text data-placement="validation-pass" x="24" y="312" class="tag strong" style="fill: var(--accent)">{t('✓ validation passes · 0 reserved', '✓ 配置校验通过 · 0 个保留名')}</text>{/if}
        </g>
        <g data-placement="signature">
          <rect x="12" y="342" width="276" height="100" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="24" y="362" class="tag strong">runtime_factory</text>
          <text x="24" y="388" class="mono">gpu_id: DECLARED</text>
          {#if phase === 3}<text data-placement="signature-status" x="24" y="424" class="tag strong" style="fill: var(--eos)">{t('worker not reached', 'worker 不会走到')}</text>{/if}
          {#if phase === 4}<text data-placement="signature-status" x="24" y="424" class="tag strong" style="fill: var(--accent)">{t('validation passed', '配置校验已通过')}</text>{/if}
          {#if phase >= 5}<text data-placement="signature-status" x="24" y="424" class="tag strong" style="fill: var(--gen)">gpu_id = {PLACEMENT_GPU_ID} · {t('injected', '已注入')}</text>{/if}
        </g>
        {#if phase >= 3}
          <g data-placement="refusal">
            <rect x="12" y="458" width="276" height="96" rx="10" fill="var(--bg)" stroke="var(--eos)" />
            <text data-placement="refusal-title" x="24" y="478" class="tag strong" style="fill: var(--eos)">WITH factory.gpu_id · ValueError</text>
            <text x="24" y="502" class="mono">stage 's' sets ['gpu_id'] under factory.*</text>
            <text x="24" y="530" class="tag">{t('worker starts = 0 · factory calls = 0', 'worker 启动 = 0 · 工厂调用 = 0')}</text>
          </g>
        {/if}
        {#if phase >= 5}
          <g data-placement="success">
            <rect x="12" y="570" width="276" height="92" rx="10" fill="var(--bg)" stroke="var(--gen)" />
            <text data-placement="success-title" x="24" y="590" class="tag strong" style="fill: var(--gen)">{t('WITHOUT factory.gpu_id · VALID', '删掉 factory.gpu_id 后通过')}</text>
            <text x="24" y="618" class="mono">stage.gpu = {PLACEMENT_GPU_ID} → gpu_id = {PLACEMENT_GPU_ID}</text>
            <text x="24" y="646" class="tag">{t('injected values = 1 · gpu_id = 0, not 4', '注入值 = 1 个 · gpu_id 是 0，不是 4')}</text>
          </g>
        {/if}
      {/if}
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'Other reserved names: see the deep dive.' : 'Only gpu_id is drawn; two other placement-owned names stay in the deep dive.', '图上只画 gpu_id；另外两个 placement 保留名写在深入讲解。')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Positive control is source-derived; no launch.' : 'Public refusal test + source-derived positive control; no model launch.', '公开拒绝测试 + 源码推演的通过对照；没有启动模型。')}</text>
      {:else if scene === 22}
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 226 : 640} y={phone ? 14 : 16} />
      <text x={phone ? 16 : 20} y={phone ? 24 : 26} class="rowlabel">{t(phone ? 'One signature, two placements' : 'GPU placement needs a gpu_id destination', phone ? '一个签名，两种摆放' : 'GPU placement 需要接收 gpu_id 的参数')}</text>
      <text x={phone ? 16 : 20} y={phone ? 44 : 46} class="tag">{t('The factory declares model_path, not gpu_id', '工厂声明了 model_path，没有 gpu_id')}</text>
      {#if !phone}
        <g data-missing-gpu="fixture">
          <rect x="16" y="62" width="688" height="100" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y="82" class="tag strong">{t('public test pair · shared fixture', '公开测试对照 · 共用 fixture')}</text>
          <text x="28" y="106" class="mono">model_path: {MISSING_GPU_ID_MODEL_PATH} · process: pipeline · terminal: true</text>
          <text x="28" y="128" class="mono">factory.* and engine.* unset</text>
          <text x="28" y="150" class="mono">runtime_factory_without_gpu_id(model_path)</text>
        </g>
        {#if phase >= 1}
          <g data-missing-gpu="gpu-case">
            <rect x="16" y="180" width="336" height="180" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="28" y="200" class="tag strong">GPU · gpu = {MISSING_GPU_ID_TEST_GPU_ID}</text>
            {#if phase >= 2}<text data-missing-gpu="gpu-defaults" x="28" y="228" class="mono">placement offers model_path + gpu_id = {MISSING_GPU_ID_TEST_GPU_ID}</text>{/if}
            {#if phase >= 3}
              <text data-missing-gpu="gpu-signature" x="28" y="254" class="mono">signature: model_path only</text>
              <text x="28" y="280" class="tag strong" style="fill: var(--eos)">gpu_id has no destination</text>
            {/if}
            {#if phase >= 4}
              <text data-missing-gpu="gpu-refusal" x="28" y="306" class="tag strong" style="fill: var(--eos)">ValueError · no gpu_id parameter</text>
              <text x="28" y="332" class="tag" style="fill: var(--eos)">_invoke() not reached</text>
            {/if}
          </g>
          <g data-missing-gpu="cpu-case">
            <rect x="368" y="180" width="336" height="180" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="380" y="200" class="tag strong">CPU · gpu = None</text>
            {#if phase >= 2}<text data-missing-gpu="cpu-defaults" x="380" y="228" class="mono">placement offers model_path only</text>{/if}
            {#if phase >= 3}<text data-missing-gpu="cpu-signature" x="380" y="254" class="mono">signature: model_path only</text>{/if}
            {#if phase >= 5}
              <text data-missing-gpu="cpu-resolution" x="380" y="280" class="tag strong" style="fill: var(--accent)">resolved args:</text>
              <text x="380" y="306" class="mono">model_path = {MISSING_GPU_ID_MODEL_PATH}</text>
              <text x="380" y="332" class="tag strong" style="fill: var(--accent)">gpu_id ABSENT</text>
            {/if}
          </g>
        {/if}
      {:else}
        <g data-missing-gpu="fixture">
          <rect x="12" y="56" width="276" height="140" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="24" y="76" class="tag strong">{t('public test pair · shared fixture', '公开测试对照 · 共用 fixture')}</text>
          <text x="24" y="96" class="mono">model_path: {MISSING_GPU_ID_MODEL_PATH}</text>
          <text x="24" y="116" class="mono">process: pipeline · terminal: true</text>
          <text x="24" y="136" class="mono">factory.* and engine.* unset</text>
          <text x="24" y="156" class="mono">runtime_factory_without_gpu_id</text>
          <text x="24" y="176" class="tag">(model_path only)</text>
        </g>
        {#if phase >= 1}
          <g data-missing-gpu="gpu-case">
            <rect x="12" y="216" width="276" height="168" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="24" y="236" class="tag strong">GPU · gpu = {MISSING_GPU_ID_TEST_GPU_ID}</text>
            {#if phase >= 2}<text data-missing-gpu="gpu-defaults" x="24" y="264" class="mono">offers model_path + gpu_id = {MISSING_GPU_ID_TEST_GPU_ID}</text>{/if}
            {#if phase >= 3}
              <text data-missing-gpu="gpu-signature" x="24" y="290" class="mono">signature: model_path only</text>
              <text x="24" y="316" class="tag strong" style="fill: var(--eos)">gpu_id has no destination</text>
            {/if}
            {#if phase >= 4}
              <text data-missing-gpu="gpu-refusal" x="24" y="342" class="tag strong" style="fill: var(--eos)">ValueError · no gpu_id parameter</text>
              <text x="24" y="364" class="tag" style="fill: var(--eos)">_invoke() not reached</text>
            {/if}
          </g>
          <g data-missing-gpu="cpu-case">
            <rect x="12" y="400" width="276" height="150" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="24" y="420" class="tag strong">CPU · gpu = None</text>
            {#if phase >= 2}<text data-missing-gpu="cpu-defaults" x="24" y="448" class="mono">offers model_path only</text>{/if}
            {#if phase >= 3}<text data-missing-gpu="cpu-signature" x="24" y="474" class="mono">signature: model_path only</text>{/if}
            {#if phase >= 5}
              <text data-missing-gpu="cpu-resolution" x="24" y="500" class="tag strong" style="fill: var(--accent)">resolved args:</text>
              <text x="24" y="524" class="mono">model_path = {MISSING_GPU_ID_MODEL_PATH}</text>
              <text x="24" y="548" class="tag strong" style="fill: var(--accent)">gpu_id ABSENT</text>
            {/if}
          </g>
        {/if}
      {/if}
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'No replica_devices in this pair.' : 'No replica_devices in this pair; that separate guard is not drawn.', '本例没有 replica_devices；另一项检查不在图中。')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Argument resolution only; no factory invocation.' : 'Public argument-resolution tests; no factory invocation or model launch.', '只解析参数，不调用工厂或启动模型。')}</text>
      {:else if scene === 23}
      <defs>
        <marker id="engine-author-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 z" fill="var(--gen)" />
        </marker>
        <marker id="engine-file-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 z" fill="var(--accent)" />
        </marker>
      </defs>
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 226 : 640} y={phone ? 14 : 16} />
      <text x={phone ? 16 : 20} y={phone ? 24 : 26} class="rowlabel">{t(phone ? 'Two sources, one engine bag' : 'Code and file feed one factory argument', phone ? '两个来源，一包引擎设置' : '程序和文件进入同一个工厂参数')}</text>
      <text x={phone ? 16 : 20} y={phone ? 44 : 46} class="tag">server_args_overrides = {t('one bag of engine settings', '一包引擎设置')}</text>
      {#if !phone}
        <g data-engine-source="author">
          <rect x="16" y="64" width="208" height="128" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y="84" class="tag strong">{t("pipeline author's code", '流水线作者的程序')}</text>
          <text x="28" y="104" class="tag">base_factory_kwargs</text>
          <text x="28" y="128" class="mono">server_args_overrides</text>
          <rect x="28" y="140" width="10" height="10" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="44" y="150" class="mono">disable_cuda_graph: {ENGINE_AUTHOR_SERVER_ARGS.disable_cuda_graph}</text>
        </g>
        <g data-engine-source="file">
          <rect x="256" y="64" width="208" height="128" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="268" y="84" class="tag strong">{t('edited YAML file', '改过的 YAML 文件')}</text>
          <text x="268" y="106" class="mono">thinker.engine</text>
          <rect x="268" y="126" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="284" y="136" class="mono">mem_fraction_static: {ENGINE_FILE_SERVER_ARGS.mem_fraction_static}</text>
          {#if phase >= 1}<text data-engine-file-check x="268" y="170" class="tag">{t('gates 1 + 2 passed', '前两关已通过')}</text>{/if}
        </g>
        {#if phase >= 1}
          <line x1="466" y1="128" x2="490" y2="128" stroke="var(--accent)" stroke-width="1.6" marker-end="url(#engine-file-arrow)" />
          <g data-engine-source="typed">
            <rect x="496" y="64" width="208" height="128" rx="10" fill="var(--bg)" stroke="var(--accent)" />
            <text x="508" y="84" class="tag strong">{t('packed from the file', '从文件打包')}</text>
            <text x="508" y="104" class="tag">typed_kwargs</text>
            <text x="508" y="128" class="mono">server_args_overrides</text>
            <rect x="508" y="140" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="524" y="150" class="mono">mem_fraction_static: {ENGINE_FILE_SERVER_ARGS.mem_fraction_static}</text>
          </g>
        {/if}
        {#if phase >= 2}
          <line x1="120" y1="194" x2="238" y2="228" stroke="var(--gen)" stroke-width="1.6" marker-end="url(#engine-author-arrow)" />
          <line x1="600" y1="194" x2="482" y2="228" stroke="var(--accent)" stroke-width="1.6" marker-end="url(#engine-file-arrow)" />
          <g data-engine-source="merged">
            <rect x="160" y="232" width="400" height="132" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="176" y="252" class="tag strong">factory · server_args_overrides</text>
            <text data-engine-gate x="176" y="272" class="tag">{t('gate 3 ✓ factory accepts the outer name', '第三关 ✓ 工厂接受外层名称')}</text>
            {#if phase >= 3}
              <rect data-engine-author-swatch x="176" y="288" width="10" height="10" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
              <text data-engine-author-row x="192" y="298" class="mono">disable_cuda_graph: {ENGINE_AUTHOR_SERVER_ARGS.disable_cuda_graph}</text>
              <text x="544" y="298" text-anchor="end" class="tag">{t('kept from code', '保留程序项')}</text>
            {/if}
            {#if phase >= 4}
              <rect data-engine-file-swatch x="176" y="316" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text data-engine-file-row x="192" y="326" class="mono">mem_fraction_static: {ENGINE_FILE_SERVER_ARGS.mem_fraction_static}</text>
              <text x="544" y="326" text-anchor="end" class="tag">{t('added from file', '加入文件项')}</text>
            {/if}
            {#if phase >= 5}<text data-engine-count x="360" y="352" text-anchor="middle" class="legend strong">{ENGINE_AUTHOR_SERVER_ARG_COUNT} {t('kept', '保留')} + {ENGINE_FILE_SERVER_ARG_COUNT} {t('added', '加入')} = {ENGINE_MERGED_SERVER_ARG_COUNT} {t('entries', '项')}</text>{/if}
          </g>
        {/if}
      {:else}
        <g data-engine-source="author">
          <rect x="12" y="56" width="276" height="112" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="24" y="76" class="tag strong">{t("pipeline author's code", '流水线作者的程序')}</text>
          <text x="24" y="96" class="tag">base_factory_kwargs</text>
          <text x="24" y="120" class="mono">server_args_overrides</text>
          <rect x="24" y="136" width="10" height="10" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="40" y="146" class="mono">disable_cuda_graph: {ENGINE_AUTHOR_SERVER_ARGS.disable_cuda_graph}</text>
        </g>
        <g data-engine-source="file">
          <rect x="12" y="184" width="276" height="112" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="24" y="204" class="tag strong">{t('edited YAML file', '改过的 YAML 文件')}</text>
          <text x="24" y="226" class="mono">thinker.engine</text>
          <rect x="24" y="240" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="40" y="250" class="mono">mem_fraction_static: {ENGINE_FILE_SERVER_ARGS.mem_fraction_static}</text>
          {#if phase >= 1}<text data-engine-file-check x="24" y="278" class="tag">{t('gates 1 + 2 passed', '前两关已通过')}</text>{/if}
        </g>
        {#if phase >= 1}
          <line x1="150" y1="298" x2="150" y2="308" stroke="var(--accent)" stroke-width="1.6" marker-end="url(#engine-file-arrow)" />
          <g data-engine-source="typed">
            <rect x="12" y="312" width="276" height="112" rx="10" fill="var(--bg)" stroke="var(--accent)" />
            <text x="24" y="332" class="tag strong">{t('packed from the file', '从文件打包')}</text>
            <text x="24" y="352" class="tag">typed_kwargs</text>
            <text x="24" y="376" class="mono">server_args_overrides</text>
            <rect x="24" y="392" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="40" y="402" class="mono">mem_fraction_static: {ENGINE_FILE_SERVER_ARGS.mem_fraction_static}</text>
          </g>
        {/if}
        {#if phase >= 2}
          <text x="150" y="442" text-anchor="middle" class="tag">base_factory_kwargs + typed_kwargs</text>
          <g data-engine-source="merged">
            <rect x="12" y="452" width="276" height="166" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="24" y="472" class="tag strong">factory · server_args_overrides</text>
            <text data-engine-gate x="24" y="492" class="tag">{t('gate 3 ✓ outer name accepted', '第三关 ✓ 接受外层名称')}</text>
            {#if phase >= 3}
              <rect data-engine-author-swatch x="24" y="508" width="10" height="10" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
              <text data-engine-author-row x="40" y="518" class="mono">disable_cuda_graph: {ENGINE_AUTHOR_SERVER_ARGS.disable_cuda_graph}</text>
              <text x="276" y="536" text-anchor="end" class="tag">{t('kept from code', '保留程序项')}</text>
            {/if}
            {#if phase >= 4}
              <rect data-engine-file-swatch x="24" y="546" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text data-engine-file-row x="40" y="556" class="mono">mem_fraction_static: {ENGINE_FILE_SERVER_ARGS.mem_fraction_static}</text>
              <text x="276" y="574" text-anchor="end" class="tag">{t('added from file', '加入文件项')}</text>
            {/if}
            {#if phase >= 5}<text data-engine-count x="150" y="602" text-anchor="middle" class="legend strong">{ENGINE_AUTHOR_SERVER_ARG_COUNT} {t('kept', '保留')} + {ENGINE_FILE_SERVER_ARG_COUNT} {t('added', '加入')} = {ENGINE_MERGED_SERVER_ARG_COUNT} {t('entries', '项')}</text>{/if}
          </g>
        {/if}
      {/if}
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Mappings merge by key; this example has no duplicate key.', '映射按设置名合并；本例没有重名设置。')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Constructed from the public unit test; no model launch.', '取自公开单元测试的构造例，没有启动模型。')}</text>
      {:else if scene === 24}
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 226 : 640} y={phone ? 14 : 16} />
      <text x={phone ? 16 : 20} y={phone ? 24 : 26} class="rowlabel">{t(phone ? 'Gate 2 · value type' : "Gate 2 checks the file's value type", phone ? '第二关 · 值类型' : '第二关检查文件里的值类型')}</text>
      <text x={phone ? 16 : 20} y={phone ? 44 : 46} class="tag">{t('int = whole numbers · float = decimals · bool = true/false', 'int = 整数 · float = 小数 · bool = 真／假')}</text>
      <rect x={phone ? 12 : 16} y={phone ? 56 : 62} width={phone ? 276 : 196} height="112" rx="10" fill="var(--bg)" stroke="var(--line)" />
      <text x={phone ? 24 : 28} y={phone ? 76 : 82} class="tag">{t('edited config file', '改过的配置文件')}</text>
      <text x={phone ? 24 : 28} y={phone ? 98 : 106} class="mono">thinker:</text>
      <text data-type-input x={phone ? 40 : 44} y={phone ? 130 : 130} class="mono strong">tp_size: {TP_SIZE_FLOAT_TEXT}</text>
      {#if phase >= 1}
        <text data-type-value x={phone ? 260 : 302} y={phone ? 198 : 119} text-anchor="middle" class="mono strong" fill={phase >= 3 ? 'var(--eos)' : 'var(--accent)'} style={`transform: translate(${!phone && phase >= 2 ? 160 : 0}px, ${phone && phase >= 2 ? 90 : 0}px); transition: transform 500ms;`}>{TP_SIZE_FLOAT_TEXT}</text>
      {/if}
      {#if !phone}
        {#each [
          { x: 232, title: t('1 · real field?', '1 · 字段存在吗'), sub: t('when the file loads', '读文件时') },
          { x: 392, title: t('2 · value fits?', '2 · 值装得下吗'), sub: t('when the file loads', '读文件时') },
          { x: 552, title: t('3 · factory takes it?', '3 · 工厂接受吗'), sub: t('before the stage starts', 'stage 启动前') },
        ] as gate}
          <rect x={gate.x} y="62" width={gate.x === 552 ? 152 : 140} height="64" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x={gate.x + (gate.x === 552 ? 76 : 70)} y="82" text-anchor="middle" class="tag strong">{gate.title}</text>
          <text x={gate.x + (gate.x === 552 ? 76 : 70)} y="100" text-anchor="middle" class="tag">{gate.sub}</text>
        {/each}
        <line x1="374" y1="94" x2="390" y2="94" stroke="var(--muted)" stroke-width="1.4" />
        <line x1="534" y1="94" x2="550" y2="94" stroke="var(--muted)" stroke-width="1.4" />
        {#if phase >= 1}<text data-type-gate="gate1" x="302" y="158" text-anchor="middle" class="tag" style="fill: var(--accent)">{t('✓ tp_size exists · declared int', '✓ tp_size 存在 · 声明为 int')}</text>{/if}
        {#if phase === 2}<text data-type-gate="gate2" x="462" y="158" text-anchor="middle" class="tag strong">{TP_SIZE_FLOAT_TEXT} = float · tp_size = int</text>{/if}
        {#if phase >= 3}
          <text data-type-gate="gate2-refused" x="462" y="158" text-anchor="middle" class="tag" style="fill: var(--eos)">{t('✗ float refused', '✗ 拒绝 float')}</text>
          <text data-type-gate="gate3" x="628" y="158" text-anchor="middle" class="tag">{t('not reached', '尚未走到')}</text>
          <rect data-type-refusal x="16" y="224" width="356" height="88" rx="10" fill="var(--bg)" stroke="var(--eos)" />
          <text x="28" y="244" class="tag strong" style="fill: var(--eos)">ConfigPathError · {t('no patch returned', '没有补丁返回')}</text>
          <text x="28" y="266" class="mono">stages.thinker.tp_size</text>
          <text x="28" y="288" class="mono">expects an integer, got a float ({TP_SIZE_FLOAT_TEXT})</text>
        {/if}
        {#if phase >= 4}
          <rect data-type-comparison x="392" y="224" width="312" height="88" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="404" y="244" class="tag strong">{t('Same field, different value types', '同一字段，不同的值类型')}</text>
          <rect x="404" y="255" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text data-type-accepted x="420" y="265" class="tag">{TP_SIZE_INT_TEXT} · int → {t('accepted', '接受')}</text>
          <rect x="404" y="277" width="10" height="10" rx="2" fill="var(--eos-soft)" stroke="var(--eos)" />
          <text data-type-boolean-refused x="420" y="287" class="tag">true · bool → {t('rejected', '拒绝')}</text>
        {/if}
      {:else}
        {#each [
          { y: 178, title: t('1 · real field?', '1 · 字段存在吗'), sub: t('when the file loads', '读文件时') },
          { y: 268, title: t('2 · value fits?', '2 · 值装得下吗'), sub: t('when the file loads', '读文件时') },
          { y: 358, title: t('3 · factory takes it?', '3 · 工厂接受吗'), sub: t('before the stage starts', 'stage 启动前') },
        ] as gate}
          <rect x="12" y={gate.y} width="276" height="52" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="150" y={gate.y + 20} text-anchor="middle" class="tag strong">{gate.title}</text>
          <text x="150" y={gate.y + 38} text-anchor="middle" class="tag">{gate.sub}</text>
        {/each}
        {#if phase >= 1}<text data-type-gate="gate1" x="150" y="248" text-anchor="middle" class="tag" style="fill: var(--accent)">{t('✓ tp_size exists · declared int', '✓ tp_size 存在 · 声明为 int')}</text>{/if}
        {#if phase === 2}<text data-type-gate="gate2" x="150" y="338" text-anchor="middle" class="tag strong">{TP_SIZE_FLOAT_TEXT} = float · tp_size = int</text>{/if}
        {#if phase >= 3}
          <text data-type-gate="gate2-refused" x="150" y="338" text-anchor="middle" class="tag" style="fill: var(--eos)">{t('✗ float refused', '✗ 拒绝 float')}</text>
          <text data-type-gate="gate3" x="150" y="428" text-anchor="middle" class="tag">{t('not reached', '尚未走到')}</text>
          <rect data-type-refusal x="12" y="440" width="276" height="88" rx="10" fill="var(--bg)" stroke="var(--eos)" />
          <text x="24" y="458" class="tag strong" style="fill: var(--eos)">ConfigPathError · {t('no patch returned', '没有补丁返回')}</text>
          <text x="24" y="480" class="mono">stages.thinker.tp_size</text>
          <text x="24" y="502" class="mono">expects an integer, got a float ({TP_SIZE_FLOAT_TEXT})</text>
        {/if}
        {#if phase >= 4}
          <rect data-type-comparison x="12" y="538" width="276" height="88" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="24" y="556" class="tag strong">{t('Same field, different value types', '同一字段，不同的值类型')}</text>
          <rect x="24" y="568" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text data-type-accepted x="40" y="578" class="tag">{TP_SIZE_INT_TEXT} · int → {t('accepted', '接受')}</text>
          <rect x="24" y="600" width="10" height="10" rx="2" fill="var(--eos-soft)" stroke="var(--eos)" />
          <text data-type-boolean-refused x="40" y="610" class="tag">true · bool → {t('rejected', '拒绝')}</text>
        {/if}
      {/if}
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Integer 32 passes gate 2 only; later validation still applies.', '整数 32 只通过第二关；后续校验仍会执行。')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Bool is refused on this int field; bool-enabled fields differ.', '这个 int 字段拒绝 bool；允许 bool 的字段另算。')}</text>
      {:else if scene === 25}
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 226 : 640} y={phone ? 14 : 16} />
      <text x={phone ? 16 : 20} y={phone ? 24 : 26} class="rowlabel">{t('One set key reaches gate 3', '同一个设置键走到第三关')}</text>
      <text x={phone ? 16 : 20} y={phone ? 44 : 46} class="tag">{t('factory.* = values meant for the stage factory', 'factory.* = 准备交给 stage 工厂的值')}</text>
      <rect x={phone ? 12 : 16} y={phone ? 56 : 62} width={phone ? 276 : 196} height={phone ? 112 : 148} rx="10" fill="var(--bg)" stroke="var(--line)" />
      <text x={phone ? 24 : 28} y={phone ? 76 : 82} class="tag">{t('edited config file', '改过的配置文件')}</text>
      <text x={phone ? 24 : 28} y={phone ? 98 : 106} class="mono">stages:</text>
      <text x={phone ? 40 : 44} y={phone ? 120 : 130} class="mono">thinker:</text>
      <text x={phone ? 56 : 60} y={phone ? 142 : 154} class="mono">factory:</text>
      <text data-factory-refusal="key" x={phone ? 72 : 76} y={phone ? 164 : 178} class="mono strong">{UNKNOWN_FACTORY_KEY}: {UNKNOWN_FACTORY_VALUE}</text>

      {#if !phone}
        {#each [
          { x: 232, title: t('1 · real field?', '1 · 字段存在吗'), sub: t('when the file loads', '读文件时') },
          { x: 392, title: t('2 · value fits?', '2 · 值装得下吗'), sub: t('when the file loads', '读文件时') },
          { x: 552, title: t('3 · factory takes it?', '3 · 工厂接受吗'), sub: t('before the stage starts', 'stage 启动前') },
        ] as gate}
          <rect x={gate.x} y="62" width={gate.x === 552 ? 152 : 140} height="64" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x={gate.x + (gate.x === 552 ? 76 : 70)} y="82" text-anchor="middle" class="tag strong">{gate.title}</text>
          <text x={gate.x + (gate.x === 552 ? 76 : 70)} y="100" text-anchor="middle" class="tag">{gate.sub}</text>
        {/each}
        {#if phase >= 1}
          <text data-factory-refusal="gate1" x="302" y="158" text-anchor="middle" class="tag" style="fill: var(--accent)">{t('✓ free-form path · Any', '✓ 自由路径 · Any')}</text>
        {/if}
        {#if phase >= 2}
          <text data-factory-refusal="gate2" x="462" y="158" text-anchor="middle" class="tag" style="fill: var(--accent)">{t(`✓ int ${UNKNOWN_FACTORY_VALUE} stays ${UNKNOWN_FACTORY_VALUE}`, `✓ 整数 ${UNKNOWN_FACTORY_VALUE} 原样保留`)}</text>
        {/if}
        {#if phase >= 3}
          <text data-factory-refusal="gate3" x="628" y="158" text-anchor="middle" class="tag" style="fill: var(--eos)">{t(`✗ no '${UNKNOWN_FACTORY_KEY}' parameter`, `✗ 没有 '${UNKNOWN_FACTORY_KEY}' 参数`)}</text>
          <rect x="16" y="224" width="356" height="88" rx="10" fill="var(--bg)" stroke="var(--eos)" />
          <text x="28" y="244" class="tag strong" style="fill: var(--eos)">ValueError · Stage 'thinker'</text>
          <text x="28" y="266" class="mono">factory.{UNKNOWN_FACTORY_KEY}</text>
          <text x="28" y="288" class="mono">does not accept a '{UNKNOWN_FACTORY_KEY}' parameter</text>
        {/if}
        {#if phase >= 4}
          <rect data-factory-refusal="not-invoked" x="392" y="224" width="312" height="88" rx="10" fill="var(--bg)" stroke="var(--eos)" />
          <text x="404" y="244" class="tag strong" style="fill: var(--eos)">{t('factory body NOT INVOKED', '工厂函数体没有运行')}</text>
          <text x="404" y="268" class="mono">_invoke() not reached</text>
          <text x="404" y="290" class="tag">{t('factory(**factory_args) not called · stage start stops', 'factory(**factory_args) 未调用 · stage 启动停止')}</text>
        {/if}
      {:else}
        {#each [
          { y: 178, title: t('1 · real field?', '1 · 字段存在吗'), sub: t('when the file loads', '读文件时') },
          { y: 268, title: t('2 · value fits?', '2 · 值装得下吗'), sub: t('when the file loads', '读文件时') },
          { y: 358, title: t('3 · factory takes it?', '3 · 工厂接受吗'), sub: t('before the stage starts', 'stage 启动前') },
        ] as gate}
          <rect x="12" y={gate.y} width="276" height="52" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="150" y={gate.y + 20} text-anchor="middle" class="tag strong">{gate.title}</text>
          <text x="150" y={gate.y + 38} text-anchor="middle" class="tag">{gate.sub}</text>
        {/each}
        {#if phase >= 1}<text data-factory-refusal="gate1" x="150" y="248" text-anchor="middle" class="tag" style="fill: var(--accent)">{t('✓ free-form path · Any', '✓ 自由路径 · Any')}</text>{/if}
        {#if phase >= 2}<text data-factory-refusal="gate2" x="150" y="338" text-anchor="middle" class="tag" style="fill: var(--accent)">{t(`✓ int ${UNKNOWN_FACTORY_VALUE} stays ${UNKNOWN_FACTORY_VALUE}`, `✓ 整数 ${UNKNOWN_FACTORY_VALUE} 原样保留`)}</text>{/if}
        {#if phase >= 3}
          <text data-factory-refusal="gate3" x="150" y="428" text-anchor="middle" class="tag" style="fill: var(--eos)">{t(`✗ no '${UNKNOWN_FACTORY_KEY}' parameter`, `✗ 没有 '${UNKNOWN_FACTORY_KEY}' 参数`)}</text>
          <rect x="12" y="440" width="276" height="88" rx="10" fill="var(--bg)" stroke="var(--eos)" />
          <text x="24" y="458" class="tag strong" style="fill: var(--eos)">ValueError · Stage 'thinker'</text>
          <text x="24" y="480" class="mono">factory.{UNKNOWN_FACTORY_KEY}</text>
          <text x="24" y="502" class="mono">does not accept a '{UNKNOWN_FACTORY_KEY}' parameter</text>
        {/if}
        {#if phase >= 4}
          <rect data-factory-refusal="not-invoked" x="12" y="538" width="276" height="88" rx="10" fill="var(--bg)" stroke="var(--eos)" />
          <text x="24" y="556" class="tag strong" style="fill: var(--eos)">{t('factory body NOT INVOKED', '工厂函数体没有运行')}</text>
          <text x="24" y="580" class="mono">_invoke() not reached</text>
          <text x="24" y="604" class="tag">{t('factory(**factory_args) not called · stage start stops', 'factory(**factory_args) 未调用 · stage 启动停止')}</text>
        {/if}
      {/if}
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .canvas { display: flex; flex-direction: column; gap: 0.45rem; }
  .canvas > svg { flex: 1 1 auto; min-height: 0; }
  .chapter-guide { flex: 0 0 auto; display: grid; gap: 0.3rem; padding-bottom: 0.45rem; border-bottom: 1px solid var(--line); color: var(--fg); font-family: var(--sans); }
  .guide-thread { display: flex; flex-wrap: wrap; gap: 0.15rem 0.55rem; align-items: baseline; font-size: 11px; line-height: 1.3; }
  .guide-thread-title, .guide-range { color: var(--muted); font-family: var(--mono); }
  .guide-thread-title { font-size: 10px; }
  .guide-areas { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px; }
  .guide-area { display: flex; min-width: 0; align-items: center; justify-content: space-between; gap: 4px; padding: 4px 6px; border: 1px solid var(--line); border-radius: 6px; font-family: var(--mono); font-size: 10px; line-height: 1.2; white-space: nowrap; }
  .guide-area.current { border-color: var(--accent); background: var(--accent-soft); }
  .guide-name { min-width: 0; }
  .guide-now { color: var(--muted); font-size: 10px; line-height: 1.35; }
  .guide-current-range { font-family: var(--mono); }
  @media (max-width: 900px) {
    .canvas { gap: 0.35rem; }
    .chapter-guide { position: sticky; top: 0; z-index: 2; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 0.3rem; padding-bottom: 0.25rem; background: white; }
    .guide-thread { font-size: 10px; }
    .guide-route, .guide-now { display: none; }
    .guide-area { padding: 3px 4px; font-size: 10px; }
  }
</style>
