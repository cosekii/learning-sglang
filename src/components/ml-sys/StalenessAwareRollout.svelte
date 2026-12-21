<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { STALENESS_AREAL_COMMIT, STALENESS_BATCH_SIZE, STALENESS_HANDOFF_TASK_ID, STALENESS_HANDOFF_TOKEN_ID, STALENESS_MAX_CONCURRENT, STALENESS_MAX_VERSION_LAG, STALENESS_SELECTED_PERMUTATION, STALENESS_VERSION_TRACE, stalenessTerms, type StalenessState } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  type Localized = { en: string; zh: string };
  type Tone = 'blue' | 'orange' | 'red' | 'grey';
  type Lane = { key: string; label: string; labelZh: string; ids: readonly string[]; tone: Tone };
  type Frame = StalenessState & {
    action: string;
    actionZh: string;
    phoneAction?: string;
    phoneActionZh?: string;
    lanes: readonly Lane[];
    notes?: readonly Localized[];
    phoneNotes?: readonly Localized[];
    paused: boolean;
    showFormula?: boolean;
    resultCount?: number;
    selectedOrder?: readonly string[];
    requeuedOrder?: readonly string[];
    consumerOrder?: readonly string[];
  };
  type StepSpec = {
    caption: string;
    captionZh: string;
    title: string;
    titleZh: string;
    mobileTitle: string;
    mobileTitleZh: string;
    desktopH: number;
    phoneH: number;
    toneKey?: boolean;
    before: Frame;
    frames: readonly [Frame, ...Frame[]];
  };
  const lane = (key: string, label: string, labelZh: string, ids: readonly string[], tone: Tone): Lane => ({ key, label, labelZh, ids, tone });
  const frame = (accepted: number, running: number, action: string, actionZh: string, lanes: readonly Lane[], extra: Partial<Frame> = {}): Frame => ({
    accepted, running, rejected: 0, enqueued: 0, version: 0, paused: false, action, actionZh, lanes, ...extra,
  });
  const selectedFour = ['t1', 't2', 't3', 't4'];
  const shuffledFour = STALENESS_SELECTED_PERMUTATION.map((index) => selectedFour[index]);
  const secondSelectedFour = ['t5', 't6', 't7', 't8'];
  const secondShuffledFour = STALENESS_SELECTED_PERMUTATION.map((index) => secondSelectedFour[index]);
  const stepSevenPhoneActions: readonly Localized[] = [
    { en: '13 results wait · v1 capacity 0', zh: '13 份待取 · v1 capacity 0' },
    { en: 'sort 13 by create_time', zh: '按 create_time 排序 13 份' },
    { en: 'select t5–t8 · requeue 9', zh: '选 t5–t8 · 放回 9 份' },
    { en: 'shuffle selected: t7,t5,t8,t6', zh: '只打乱选中项：t7,t5,t8,t6' },
    { en: 'wait(4) returns 4 · A=16', zh: 'wait(4) 返回 4 份 · A=16' },
    { en: 'ppo_update consumes 4 · A=16', zh: 'ppo_update 消费 4 份 · A=16' },
    { en: 'pause + update weights · still v1', zh: '暂停并更新权重 · 仍为 v1' },
    { en: 'set_version(2): 16→20 · paused', zh: 'set_version(2)：16→20 · 仍暂停' },
    { en: 'resume: submit open · 4 slots · 9 pending', zh: 'resume：开放提交 · 4 格 · 9 份待取' },
  ];
  const rejectedT12 = lane('rejected', 'None = no usable training result · t12', 'None = 无可用训练结果 · t12', ['t12'], 'red');
  const start = frame(0, 0, 'Ch. 6 Step 8 waits for weights before rollout.', '第 6 章第 8 步等权重更新后才进入下一轮。', [], { showFormula: false });
  const steps: StepSpec[] = [{
    caption: 'Producer and trainer work together. Eight admitted tasks leave four slots.',
    captionZh: 'producer 和 trainer 同时工作。5＋3＝8 个任务已准入，12 格还剩 4 格。',
    title: 'Generation and training overlap', titleZh: '生成和训练同时工作',
    mobileTitle: 'Both work at once', mobileTitleZh: '两者同时工作',
    desktopH: 640, phoneH: 302, before: start,
    frames: [
      start,
      frame(0, 5, 'The producer submits t1–t5 while the trainer is still working.', 'trainer 还在工作时，producer 提交了 t1–t5。', [lane('running', 'running · submitted, unfinished', 'running · 已提交，未完成', ['t1', 't2', 't3', 't4', 't5'], 'blue')], { showFormula: false }),
      frame(5, 0, 'All five finish accepted. accepted is a cumulative count.', '5 个任务都被接受。accepted 是累计计数。', [lane('accepted', 'accepted · completed and kept', 'accepted · 已完成并保留', ['t1', 't2', 't3', 't4', 't5'], 'orange')], { showFormula: false }),
      frame(5, 3, 't6–t8 start under v0. A + R = 5 + 3 = 8.', 't6–t8 在 v0 下启动。A + R = 5 + 3 = 8。', [lane('accepted', 'accepted · cumulative', 'accepted · 累计', ['t1', 't2', 't3', 't4', 't5'], 'orange'), lane('running', 'running · still generating', 'running · 仍在生成', ['t6', 't7', 't8'], 'blue')], { showFormula: false }),
      frame(5, 3, 'The two limits leave four slots: min(10−3, 12−8) = 4.', '两项限制取较小值：min(10−3, 12−8) = 4。', [lane('accepted', 'accepted · cumulative', 'accepted · 累计', ['t1', 't2', 't3', 't4', 't5'], 'orange'), lane('running', 'running · still generating', 'running · 仍在生成', ['t6', 't7', 't8'], 'blue')], { showFormula: true }),
      frame(5, 3, 't9 is only incoming. It has not entered pending input.', 't9 只是新请求，尚未进入 pending 输入。', [lane('accepted', 'accepted · cumulative', 'accepted · 累计', ['t1', 't2', 't3', 't4', 't5'], 'orange'), lane('running', 'running · still generating', 'running · 仍在生成', ['t6', 't7', 't8'], 'blue'), lane('incoming', 'incoming · not enqueued', '新请求 · 尚未入队', ['t9'], 'grey')], { showFormula: true }),
    ],
  }, {
    caption: 'Only successful runner submission moves a task into running. Four successes spend the remaining four slots.',
    captionZh: '只有 submit 成功才进入 running。四次成功提交用完剩余 4 格。',
    title: 'Successful submission spends the slots', titleZh: '提交成功才会占用名额',
    mobileTitle: 'Four tasks submitted', mobileTitleZh: '四次成功提交',
    desktopH: 600, phoneH: 302,
    before: frame(5, 3, 'A = 5, R = 3 leaves four slots for new submissions.', 'A = 5、R = 3，还剩 4 个提交名额。', [lane('accepted', 'accepted · 5', 'accepted · 5', ['t1', 't2', 't3', 't4', 't5'], 'orange'), lane('running', 'running · 3', 'running · 3', ['t6', 't7', 't8'], 'blue'), lane('incoming', 'incoming · not enqueued', '新请求 · 尚未入队', ['t9'], 'grey')], { showFormula: true }),
    frames: [
      frame(5, 3, 'A = 5, R = 3 leaves four slots for new submissions.', 'A = 5、R = 3，还剩 4 个提交名额。', [lane('accepted', 'accepted · 5', 'accepted · 5', ['t1', 't2', 't3', 't4', 't5'], 'orange'), lane('running', 'running · 3', 'running · 3', ['t6', 't7', 't8'], 'blue'), lane('incoming', 'incoming · not enqueued', '新请求 · 尚未入队', ['t9'], 'grey')], { showFormula: true }),
      frame(5, 3, 'submit_task_input(t9) enqueues it; capacity does not change.', 't9 入队，capacity 不变。', [lane('pending', 'pending input · E = 1', 'pending 输入 · E = 1', ['t9'], 'grey')], { enqueued: 1, showFormula: true, phoneAction: 't9 enqueued · capacity unchanged', phoneActionZh: 't9 已入队 · capacity 不变' }),
      frame(5, 3, 'The constructed input queue is full. t9 returns to the front.', '构造的输入队列已满。t9 回到队首。', [lane('pending', 'appendleft(t9) · E = 1, R = 3', 'appendleft(t9) · E = 1、R = 3', ['t9'], 'red')], { enqueued: 1, showFormula: true, phoneAction: 'Constructed queue full · t9 returns', phoneActionZh: '构造队列已满 · t9 回到队首', notes: [{ en: 'max_queue_size ≠ C · no submitted callback · R=3', zh: 'max_queue_size ≠ C · 不执行 submitted 回调 · R=3' }] }),
      frame(5, 4, 'The retry succeeds, then on_rollout_submitted runs.', '重试成功，随后执行 on_rollout_submitted。', [lane('running', 'runner.submit succeeded → R = 4', 'runner.submit 成功 → R = 4', ['t9'], 'blue')], { showFormula: true }),
      frame(5, 4, 't10 enters pending input. R and capacity stay unchanged.', 't10 进入 pending 输入。R 和 capacity 不变。', [lane('pending', 'pending input · E = 1', 'pending 输入 · E = 1', ['t10'], 'grey'), lane('running', 'running · t9', 'running · t9', ['t9'], 'blue')], { enqueued: 1, showFormula: true, phoneAction: 't10 pending · R, capacity unchanged', phoneActionZh: 't10 待提交 · R、capacity 不变' }),
      frame(5, 5, 't10 submits successfully. R = 5 and capacity = 2.', 't10 提交成功。R = 5，capacity = 2。', [lane('running', 'running · t9, t10', 'running · t9、t10', ['t9', 't10'], 'blue')], { showFormula: true }),
      frame(5, 5, 't11 enters pending input.', 't11 进入 pending 输入。', [lane('pending', 'pending input · E = 1', 'pending 输入 · E = 1', ['t11'], 'grey'), lane('running', 'running · t9, t10', 'running · t9、t10', ['t9', 't10'], 'blue')], { enqueued: 1, showFormula: true }),
      frame(5, 6, 't11 submits successfully. R = 6 and capacity = 1.', 't11 提交成功。R = 6，capacity = 1。', [lane('running', 'running · t9–t11', 'running · t9–t11', ['t9', 't10', 't11'], 'blue')], { showFormula: true }),
      frame(5, 6, 't12 enters pending input.', 't12 进入 pending 输入。', [lane('pending', 'pending input · E = 1', 'pending 输入 · E = 1', ['t12'], 'grey'), lane('running', 'running · t9–t11', 'running · t9–t11', ['t9', 't10', 't11'], 'blue')], { enqueued: 1, showFormula: true }),
      frame(5, 7, 't12 submits successfully. All four slots are now spent.', 't12 提交成功。剩余 4 个名额已全部用完。', [lane('running', 'running · t9–t12 · R = 7', 'running · t9–t12 · R = 7', ['t9', 't10', 't11', 't12'], 'blue')], { showFormula: true, phoneAction: 't12 submitted · all four slots spent', phoneActionZh: 't12 已提交 · 4 格用完', notes: [{ en: 't12 is running, not accepted · A stays 5', zh: 't12 仍在 running，尚未 accepted · A 仍为 5' }] }),
    ],
  }, {
    caption: 'Rejection frees one slot for t13. Later acceptances only move tasks from running to accepted.',
    captionZh: '拒绝 t12 为 t13 释放 1 格。后续接受只把任务从 running 移到 accepted。',
    title: 'Rejection frees one slot', titleZh: '拒绝释放一个名额',
    mobileTitle: 'Reject t12 · refill t13', mobileTitleZh: '拒绝 t12 · 补上 t13',
    desktopH: 600, phoneH: 302,
    before: frame(5, 7, 'All seven running tasks occupy the v0 allowance.', '7 个 running 任务已占满 v0 额度。', [lane('running', 'running · t6–t12', 'running · t6–t12', ['t6', 't7', 't8', 't9', 't10', 't11', 't12'], 'blue')], { showFormula: true }),
    frames: [
      frame(5, 7, 'All seven running tasks occupy the v0 allowance.', '7 个 running 任务已占满 v0 额度。', [lane('running', 'running · t6–t12', 'running · t6–t12', ['t6', 't7', 't8', 't9', 't10', 't11', 't12'], 'blue')], { showFormula: true }),
      frame(5, 6, 'Reject t12: R decreases and J increases, opening one slot.', '拒绝 t12：R 减 1、J 加 1，释放 1 格。', [lane('running', 'running · 6 remain', 'running · 还剩 6 个', ['t6', 't7', 't8', 't9', 't10', 't11'], 'blue'), rejectedT12], { rejected: 1, showFormula: true, phoneAction: 't12 rejected · one slot open', phoneActionZh: 't12 被拒 · 释放 1 格', notes: [{ en: 'A = 5 · R = 6 · J = 1 · capacity = 1', zh: 'A = 5 · R = 6 · J = 1 · capacity = 1' }, { en: 'None = no usable training result was returned', zh: 'None = 没有返回可用于训练的结果' }], phoneNotes: [{ en: 'A = 5 · R = 6 · J = 1 · capacity = 1', zh: 'A = 5 · R = 6 · J = 1 · capacity = 1' }, { en: 'None = no usable training result', zh: 'None = 没有可用于训练的结果' }] }),
      frame(5, 6, 't13 enters pending input; the open slot remains available.', 't13 进入 pending 输入，释放的名额仍在。', [lane('running', 'running · 6 remain', 'running · 还剩 6 个', ['t6', 't7', 't8', 't9', 't10', 't11'], 'blue'), lane('pending', 'pending input · E = 1', 'pending 输入 · E = 1', ['t13'], 'grey'), rejectedT12], { rejected: 1, enqueued: 1, showFormula: true, phoneAction: 't13 pending · slot still open', phoneActionZh: 't13 待提交 · 名额仍空着' }),
      frame(5, 7, 't13 submits successfully and takes the open slot.', 't13 提交成功，占上释放的名额。', [lane('running', 'running · t6–t11, t13', 'running · t6–t11、t13', ['t6', 't7', 't8', 't9', 't10', 't11', 't13'], 'blue'), rejectedT12], { rejected: 1, showFormula: true, phoneAction: 't13 submitted · slot filled', phoneActionZh: 't13 已提交 · 补上 1 格' }),
      frame(6, 6, 'Accept t6. A + R stays 12 and capacity stays 0.', '接受 t6。A + R 仍为 12，capacity 仍为 0。', [lane('accepted', 'accepted · latest first', 'accepted · 最新在前', ['t6'], 'orange'), lane('running', 'running · 6 remain', 'running · 还剩 6 个', ['t7', 't8', 't9', 't10', 't11', 't13'], 'blue'), rejectedT12], { rejected: 1, showFormula: true, phoneAction: 'Accept t6 · A+R = 12', phoneActionZh: '接受 t6 · A+R = 12' }),
      frame(7, 5, 'Accept t7. Only the task location changes.', '接受 t7。只有任务所在位置改变。', [lane('accepted', 'accepted · latest first', 'accepted · 最新在前', ['t7', 't6'], 'orange'), lane('running', 'running · 5 remain', 'running · 还剩 5 个', ['t8', 't9', 't10', 't11', 't13'], 'blue'), rejectedT12], { rejected: 1, showFormula: true, phoneAction: 'Accept t7 · only its lane changes', phoneActionZh: '接受 t7 · 只改变所在栏' }),
      frame(8, 4, 'Accept t8. A + R = 12.', '接受 t8。A + R = 12。', [lane('accepted', 'accepted · latest first', 'accepted · 最新在前', ['t8', 't7', 't6'], 'orange'), lane('running', 'running · 4 remain', 'running · 还剩 4 个', ['t9', 't10', 't11', 't13'], 'blue'), rejectedT12], { rejected: 1, showFormula: true }),
      frame(9, 3, 'Accept t9. A + R = 12.', '接受 t9。A + R = 12。', [lane('accepted', 'accepted · latest first', 'accepted · 最新在前', ['t9', 't8', 't7', 't6'], 'orange'), lane('running', 'running · 3 remain', 'running · 还剩 3 个', ['t10', 't11', 't13'], 'blue'), rejectedT12], { rejected: 1, showFormula: true }),
      frame(10, 2, 'Accept t10. A = 10 and R = 2, with no new slot.', '接受 t10。A = 10、R = 2，没有新增名额。', [lane('accepted', 'accepted · latest first', 'accepted · 最新在前', ['t10', 't9', 't8', 't7', 't6'], 'orange'), lane('running', 'running · t11, t13', 'running · t11、t13', ['t11', 't13'], 'blue'), rejectedT12], { rejected: 1, showFormula: true, phoneAction: 'Accept t10 · A = 10, R = 2', phoneActionZh: '接受 t10 · A = 10、R = 2', notes: [{ en: 't12 submitted → rejected None → t13 refilled the slot', zh: 't12 提交成功 → 拒绝并返回 None → t13 补入' }], phoneNotes: [{ en: 't12 submit ✓ → rejected None → t13', zh: 't12 提交 ✓ → 拒绝 None → t13 补入' }] }),
    ],
  }, {
    caption: 'The dispatcher selects the oldest four and shuffles only those four. Consuming them leaves accepted unchanged.',
    captionZh: 'dispatcher 取最早创建的 4 个结果，只打乱这 4 个。消费后 accepted 不变。',
    title: 'Oldest first, shuffle only the batch', titleZh: '先取最老，只打乱本批',
    mobileTitle: 'Oldest 4 · shuffle 4', mobileTitleZh: '最老 4 个 · 打乱 4 个',
    desktopH: 620, phoneH: 302,
    before: frame(10, 2, 'Eleven results arrive in completion order.', '11 份结果按完成顺序到达。', [lane('results', 'arrival · t3,t1,t5,t2,t4,t12,t6–t10', '到达 · t3,t1,t5,t2,t4,t12,t6–t10', ['t3', 't1', 't5', 't2', 't4', 't12', 't6', 't7', 't8', 't9', 't10'], 'blue')], { rejected: 1, showFormula: true, resultCount: 11 }),
    frames: [
      frame(10, 2, 'Eleven results arrive in completion order.', '11 份结果按完成顺序到达。', [lane('results', 'arrival · t3,t1,t5,t2,t4,t12,t6–t10', '到达 · t3,t1,t5,t2,t4,t12,t6–t10', ['t3', 't1', 't5', 't2', 't4', 't12', 't6', 't7', 't8', 't9', 't10'], 'blue')], { rejected: 1, showFormula: true, resultCount: 11 }),
      frame(10, 2, 'Sort by create_time, the task creation tick.', '按 create_time 排序，也就是任务创建刻度。', [lane('sorted', 'sorted · t1–t10,t12', '排序 · t1–t10,t12', ['t1', 't2', 't3', 't4', 't5', 't6', 't7', 't8', 't9', 't10', 't12'], 'blue')], { rejected: 1, showFormula: true, resultCount: 11, notes: [{ en: 'create_time ≠ completion order', zh: 'create_time ≠ 完成顺序' }] }),
      frame(10, 2, 'Select t1–t4 and requeue the other seven in sorted order.', '选择 t1–t4，其余 7 份按排序放回。', [lane('selected', 'selected · oldest 4', '选中 · 最早 4 个', selectedFour, 'orange'), lane('requeued', 'requeued · 7 results', '放回 · 7 份结果', ['t5', 't6', 't7', 't8', 't9', 't10', 't12'], 'grey')], { rejected: 1, showFormula: true, resultCount: 7, selectedOrder: selectedFour, requeuedOrder: ['t5', 't6', 't7', 't8', 't9', 't10', 't12'], phoneAction: 'Select t1–t4 · requeue 7', phoneActionZh: '选 t1–t4 · 放回 7 份' }),
      frame(10, 2, 'Shuffle only the selected four to t3,t1,t4,t2.', '只打乱选中的 4 个，得到 t3、t1、t4、t2。', [lane('selected', 'selected shuffle · [2,0,3,1]', '选中项打乱 · [2,0,3,1]', shuffledFour, 'orange'), lane('requeued', 'requeued · unchanged', '放回 · 顺序不变', ['t5', 't6', 't7', 't8', 't9', 't10', 't12'], 'grey')], { rejected: 1, showFormula: true, resultCount: 7, selectedOrder: shuffledFour, requeuedOrder: ['t5', 't6', 't7', 't8', 't9', 't10', 't12'] }),
      frame(10, 2, 'rollout.wait(4) returns the selected four. A stays 10.', 'rollout.wait(4) 返回选中的 4 个。A 仍为 10。', [lane('consumer', 'direct wait · selected results', 'direct wait · 选中的结果', shuffledFour, 'orange'), lane('requeued', 'pending results · 7', '待取结果 · 7', ['t5', 't6', 't7', 't8', 't9', 't10', 't12'], 'grey')], { rejected: 1, showFormula: true, resultCount: 7, selectedOrder: shuffledFour, requeuedOrder: ['t5', 't6', 't7', 't8', 't9', 't10', 't12'], consumerOrder: shuffledFour, phoneAction: 'wait(4) returns 4 · A = 10', phoneActionZh: 'wait(4) 返回 4 份 · A = 10', notes: [{ en: '11 results = 10 accepted + t12 None · select 4 → 7 pending · A = 10', zh: '11 份结果 = 10 份 accepted + t12 None · 选 4 份 → 剩 7 份 · A = 10' }, { en: 'Oldest first chooses members · shuffle changes only their order', zh: '最老优先决定选谁 · 只打乱选中项的顺序' }, { en: 'Constructed direct wait · trainer normally waits one at a time and skips None', zh: '构造 direct wait · trainer 通常每次取 1 份并跳过 None' }], phoneNotes: [{ en: '11 = 10 accepted + t12 None · 7 left · A = 10', zh: '11 = 10 份 accepted + t12 None · 剩 7 份 · A = 10' }, { en: 'Oldest first selects · shuffle selected only', zh: '最老优先选结果 · 只打乱选中项' }, { en: 'Direct wait demo · trainer waits 1, skips None', zh: 'direct wait 构造例 · trainer 取 1 份并跳过 None' }] }),
    ],
  }, {
    caption: 'set_version(1) raises the cumulative allowance by four. resume reopens submission, then results drain.',
    captionZh: 'set_version(1) 把累计额度提高 4 格。resume 重新开放提交，随后才取出结果。',
    title: 'Set the version, then resume', titleZh: '先设版本，再恢复提交',
    mobileTitle: 'set v1 → resume', mobileTitleZh: '设 v1 → resume',
    desktopH: 620, phoneH: 302, toneKey: true,
    before: frame(10, 2, 'The constructed trainer input is t3,t1,t4,t2.', '构造的 trainer 输入是 t3、t1、t4、t2。', [lane('consumer', 'constructed input · accepted results', '构造输入 · accepted 结果', shuffledFour, 'orange'), lane('requeued', 'pending results · 7', '待取结果 · 7', ['t5', 't6', 't7', 't8', 't9', 't10', 't12'], 'grey')], { rejected: 1, showFormula: true, resultCount: 7, consumerOrder: shuffledFour }),
    frames: [
      frame(10, 2, 'The constructed trainer input is t3,t1,t4,t2.', '构造的 trainer 输入是 t3、t1、t4、t2。', [lane('consumer', 'constructed input · accepted results', '构造输入 · accepted 结果', shuffledFour, 'orange'), lane('requeued', 'pending results · 7', '待取结果 · 7', ['t5', 't6', 't7', 't8', 't9', 't10', 't12'], 'grey')], { rejected: 1, showFormula: true, resultCount: 7, consumerOrder: shuffledFour, phoneAction: 'input: t3,t1,t4,t2 · 7 pending', phoneActionZh: '输入：t3,t1,t4,t2 · 7 份待取' }),
      frame(10, 2, 'actor.ppo_update consumes that input. A stays 10.', 'actor.ppo_update 消费这批输入。A 仍为 10。', [lane('consumer', 'actor.ppo_update · input consumed', 'actor.ppo_update · 输入已消费', shuffledFour, 'orange'), lane('requeued', 'pending results · 7', '待取结果 · 7', ['t5', 't6', 't7', 't8', 't9', 't10', 't12'], 'grey')], { rejected: 1, showFormula: true, resultCount: 7, consumerOrder: shuffledFour, phoneAction: 'ppo_update used 4 · A=10 · 7 left', phoneActionZh: 'ppo_update 消费 4 份 · 剩 7 份' }),
      frame(10, 2, 'rollout.pause stops new submissions; t11 and t13 keep running.', 'rollout.pause 停止新提交，t11 和 t13 继续运行。', [lane('running', 'running · not cancelled', 'running · 未取消', ['t11', 't13'], 'blue')], { rejected: 1, paused: true, showFormula: true, resultCount: 7, phoneAction: 'pause: no new submit · t11,t13 running', phoneActionZh: 'pause：停止新提交 · t11,t13 继续' }),
      frame(10, 2, 'actor.update_weights finishes. v, A, R, and pending results stay fixed.', 'actor.update_weights 完成。v、A、R 和待取结果都不变。', [lane('weights', 'weights updated · still v0', '权重已更新 · 仍为 v0', ['v0'], 'red'), lane('running', 'running · t11, t13', 'running · t11、t13', ['t11', 't13'], 'blue')], { rejected: 1, paused: true, showFormula: true, resultCount: 7, phoneAction: 'actor.update_weights · still v0 · 7 left', phoneActionZh: 'actor.update_weights · 仍为 v0 · 剩 7' }),
      frame(11, 1, 't11 finishes accepted and waits for result draining.', 't11 被接受，等待结果被取出。', [lane('done', 'done-awaiting-drain · t11', '完成待取出 · t11', ['t11'], 'orange'), lane('running', 'running · t13', 'running · t13', ['t13'], 'blue')], { rejected: 1, paused: true, showFormula: true, resultCount: 7, phoneAction: 't11 accepted · A=11,R=1 · not drained', phoneActionZh: '接受 t11 · A=11,R=1 · 未取出', notes: [{ en: 'Manager updated · result not queued yet', zh: 'manager 已更新 · 结果尚未入队' }] }),
      frame(12, 0, 't13 also finishes. v0 still gives zero capacity.', 't13 也完成。v0 的 capacity 仍为 0。', [lane('done', 'done-awaiting-drain · t11, t13', '完成待取出 · t11、t13', ['t11', 't13'], 'orange')], { rejected: 1, paused: true, showFormula: true, resultCount: 7, phoneAction: 't13 accepted · A=12,R=0 · zero capacity', phoneActionZh: '接受 t13 · A=12,R=0 · capacity 仍为 0', notes: [{ en: 'A = 12 · R = 0 · no result drained during pause', zh: 'A = 12 · R = 0 · 暂停期间不取出结果' }] }),
      frame(12, 0, 'set_version(1) raises the cumulative allowance to 16. Submission stays paused.', 'set_version(1) 把累计额度升至 16。提交仍暂停。', [lane('version', 'version provider · v1', 'version provider · v1', ['v1'], 'red'), lane('done', 'done-awaiting-drain · t11, t13', '完成待取出 · t11、t13', ['t11', 't13'], 'orange'), lane('requeued', 'pending results · 7', '待取结果 · 7', ['t5', 't6', 't7', 't8', 't9', 't10', 't12'], 'grey')], { rejected: 1, version: 1, paused: true, showFormula: true, resultCount: 7, phoneAction: 'set_version(1): 12→16 · still paused', phoneActionZh: 'set_version(1)：12→16 · 仍暂停', notes: [{ en: 'capacity = 4 · submission is still paused', zh: 'capacity = 4 · 提交仍暂停' }] }),
      frame(12, 0, 'resume reopens submission. t11 and t13 are not drained yet.', 'resume 重新开放提交。t11 和 t13 尚未取出。', [lane('version', 'version provider · v1', 'version provider · v1', ['v1'], 'red'), lane('done', 'done-awaiting-drain · t11, t13', '完成待取出 · t11、t13', ['t11', 't13'], 'orange'), lane('requeued', 'pending results · 7', '待取结果 · 7', ['t5', 't6', 't7', 't8', 't9', 't10', 't12'], 'grey')], { rejected: 1, version: 1, showFormula: true, resultCount: 7, phoneAction: 'resume: submit open · still 7 pending', phoneActionZh: 'resume：开放提交 · 仍有 7 份待取', notes: [{ en: 'capacity = 4 came from set_version(1), not resume', zh: 'capacity = 4 来自 set_version(1)，不是 resume' }], phoneNotes: [{ en: 'capacity 4 came from set v1', zh: 'capacity 4 来自 set v1' }] }),
      frame(12, 0, 'After resume, draining makes 7 + 2 = 9 pending results.', 'resume 后取出结果，7＋2＝9 份待取。', [lane('consumer', 'earlier input · consumed by ppo_update', '早前输入 · 已被 ppo_update 消费', shuffledFour, 'orange'), lane('version', 'version provider · v1 · allowance 16', 'version provider · v1 · 额度 16', ['v1'], 'red'), lane('results', 'pending results · 7 old + t11,t13 new = 9', '待取结果 · 7 旧＋t11,t13 新增＝9', ['t5', 't6', 't7', 't8', 't9', 't10', 't12', 't11', 't13'], 'grey')], { rejected: 1, version: 1, showFormula: true, resultCount: 9, consumerOrder: shuffledFour, phoneAction: 'after resume: 7+2=9 pending', phoneActionZh: 'resume 后：7+2=9 份待取', notes: [{ en: 'First direct wait: 11 → 7 pending · ppo_update consumed four', zh: '第一次 direct wait：11→7 份待取 · ppo_update 消费 4 份' }, { en: 'update_weights kept v0 · completions: A=12,R=0 · set_version(1): 12 → 16', zh: 'update_weights 仍为 v0 · 完成后 A=12,R=0 · set_version(1)：12→16' }], phoneNotes: [{ en: 'direct wait: 11→7 · update: still v0 · set v1: 12→16', zh: 'direct wait：11→7 · update：仍为 v0 · set v1：12→16' }] }),
    ],
  }, {
    caption: 'Version 1 admits four more rollouts. Submissions fill the allowance; completions keep it full.',
    captionZh: 'version 1 再接纳 4 个 rollout。提交占满额度，完成只把任务移到 accepted。',
    title: 'Four new tasks fill the version-1 allowance', titleZh: '四个新任务占满 v1 额度',
    mobileTitle: 'A = 16 · capacity = 0', mobileTitleZh: 'A = 16 · capacity = 0',
    desktopH: 600, phoneH: 302, toneKey: true,
    before: frame(12, 0, 'Version 1 has four new slots; nine old results wait.', 'v1 新增 4 个名额，9 份旧结果待取。', [lane('results', 'old pending results · 9', '旧待取结果 · 9', ['t5', 't6', 't7', 't8', 't9', 't10', 't12', 't11', 't13'], 'grey')], { rejected: 1, version: 1, showFormula: true, resultCount: 9 }),
    frames: [
      frame(12, 0, 'Version 1 has four new slots; nine old results wait.', 'v1 新增 4 个名额，9 份旧结果待取。', [lane('results', 'old pending results · 9', '旧待取结果 · 9', ['t5', 't6', 't7', 't8', 't9', 't10', 't12', 't11', 't13'], 'grey')], { rejected: 1, version: 1, showFormula: true, resultCount: 9 }),
      frame(12, 1, 'Submit t14. A stays 12 and capacity falls to 3.', '提交 t14。A 仍为 12，capacity 降为 3。', [lane('running', 'running · t14', 'running · t14', ['t14'], 'blue')], { rejected: 1, version: 1, showFormula: true, resultCount: 9 }),
      frame(12, 2, 'Submit t15. Capacity falls to 2.', '提交 t15。capacity 降为 2。', [lane('running', 'running · t14, t15', 'running · t14、t15', ['t14', 't15'], 'blue')], { rejected: 1, version: 1, showFormula: true, resultCount: 9 }),
      frame(12, 3, 'Submit t16. Capacity falls to 1.', '提交 t16。capacity 降为 1。', [lane('running', 'running · t14–t16', 'running · t14–t16', ['t14', 't15', 't16'], 'blue')], { rejected: 1, version: 1, showFormula: true, resultCount: 9 }),
      frame(12, 4, 'Submit t17. All four version-1 slots are spent.', '提交 t17。v1 的 4 个名额已用完。', [lane('running', 'running · t14–t17', 'running · t14–t17', ['t14', 't15', 't16', 't17'], 'blue')], { rejected: 1, version: 1, showFormula: true, resultCount: 9 }),
      frame(13, 3, 'Accept t14. A + R stays 16 and capacity stays 0.', '接受 t14。A + R 仍为 16，capacity 仍为 0。', [lane('accepted', 'accepted · t14', 'accepted · t14', ['t14'], 'orange'), lane('running', 'running · t15–t17', 'running · t15–t17', ['t15', 't16', 't17'], 'blue')], { rejected: 1, version: 1, showFormula: true, resultCount: 10 }),
      frame(14, 2, 'Accept t15. A + R = 16.', '接受 t15。A + R = 16。', [lane('accepted', 'accepted · t15', 'accepted · t15', ['t15'], 'orange'), lane('running', 'running · t16, t17', 'running · t16、t17', ['t16', 't17'], 'blue')], { rejected: 1, version: 1, showFormula: true, resultCount: 11 }),
      frame(15, 1, 'Accept t16. A + R = 16.', '接受 t16。A + R = 16。', [lane('accepted', 'accepted · t16', 'accepted · t16', ['t16'], 'orange'), lane('running', 'running · t17', 'running · t17', ['t17'], 'blue')], { rejected: 1, version: 1, showFormula: true, resultCount: 12 }),
      frame(16, 0, 'Accept t17. A = 16 and thirteen results wait.', '接受 t17。A = 16，13 份结果待取。', [lane('accepted', 'accepted · t14–t17', 'accepted · t14–t17', ['t14', 't15', 't16', 't17'], 'orange')], { rejected: 1, version: 1, showFormula: true, resultCount: 13, notes: [{ en: 'A + R = 16 · capacity = 0', zh: 'A + R = 16 · capacity = 0' }] }),
    ],
  }, {
    caption: "Consumption does not open slots. Pending t9 supplies Ch. 37's token x at v2.",
    captionZh: '消费结果不会释放名额。v2 待取的 t9 把 token x 交给第 37 章。',
    title: 'Consumption does not open slots', titleZh: '消费结果不会释放名额',
    mobileTitle: 'v2 opens 4 slots', mobileTitleZh: 'v2 打开 4 格',
    desktopH: 680, phoneH: 294, toneKey: true,
    before: frame(16, 0, 'Thirteen results wait; v1 still gives zero capacity.', '13 份结果待取，v1 的 capacity 仍为 0。', [lane('results', 'pending results · 13', '待取结果 · 13', ['t5', 't6', 't7', 't8', 't9', 't10', 't12', 't11', 't13', 't14', 't15', 't16', 't17'], 'grey')], { rejected: 1, version: 1, showFormula: true, resultCount: 13 }),
    frames: [
      frame(16, 0, 'Thirteen results wait; v1 still gives zero capacity.', '13 份结果待取，v1 的 capacity 仍为 0。', [lane('results', 'pending results · 13', '待取结果 · 13', ['t5', 't6', 't7', 't8', 't9', 't10', 't12', 't11', 't13', 't14', 't15', 't16', 't17'], 'grey')], { rejected: 1, version: 1, showFormula: true, resultCount: 13 }),
      frame(16, 0, 'The second direct wait sorts all thirteen by create_time.', '第二次 direct wait 按 create_time 排序全部 13 份。', [lane('sorted', 'sorted · t5–t17', '排序 · t5–t17', ['t5', 't6', 't7', 't8', 't9', 't10', 't11', 't12', 't13', 't14', 't15', 't16', 't17'], 'blue')], { rejected: 1, version: 1, showFormula: true, resultCount: 13 }),
      frame(16, 0, 'Select t5–t8 and requeue the other nine in sorted order.', '选择 t5–t8，其余 9 份按排序放回。', [lane('selected', 'selected · oldest 4', '选中 · 最早 4 个', secondSelectedFour, 'orange'), lane('requeued', 'requeued · 9 results', '放回 · 9 份结果', ['t9', 't10', 't11', 't12', 't13', 't14', 't15', 't16', 't17'], 'grey')], { rejected: 1, version: 1, showFormula: true, resultCount: 9, selectedOrder: secondSelectedFour, requeuedOrder: ['t9', 't10', 't11', 't12', 't13', 't14', 't15', 't16', 't17'] }),
      frame(16, 0, 'Shuffle only the selected four to t7, t5, t8, t6.', '只打乱选中的 4 个，得到 t7、t5、t8、t6。', [lane('selected', 'selected shuffle · [2,0,3,1]', '选中项打乱 · [2,0,3,1]', secondShuffledFour, 'orange'), lane('requeued', 'requeued · unchanged', '放回 · 顺序不变', ['t9', 't10', 't11', 't12', 't13', 't14', 't15', 't16', 't17'], 'grey')], { rejected: 1, version: 1, showFormula: true, resultCount: 9, selectedOrder: secondShuffledFour, requeuedOrder: ['t9', 't10', 't11', 't12', 't13', 't14', 't15', 't16', 't17'] }),
      frame(16, 0, 'rollout.wait(4) returns the batch. A and capacity stay fixed.', 'rollout.wait(4) 返回这批。A 和 capacity 不变。', [lane('consumer', 'direct wait · selected results', 'direct wait · 选中的结果', secondShuffledFour, 'orange'), lane('requeued', 'pending results · 9', '待取结果 · 9', ['t9', 't10', 't11', 't12', 't13', 't14', 't15', 't16', 't17'], 'grey')], { rejected: 1, version: 1, showFormula: true, resultCount: 9, selectedOrder: secondShuffledFour, requeuedOrder: ['t9', 't10', 't11', 't12', 't13', 't14', 't15', 't16', 't17'], consumerOrder: secondShuffledFour }),
      frame(16, 0, 'actor.ppo_update consumes the constructed input. A stays 16.', 'actor.ppo_update 消费构造输入。A 仍为 16。', [lane('consumer', 'actor.ppo_update · input consumed', 'actor.ppo_update · 输入已消费', secondShuffledFour, 'orange'), lane('requeued', 'pending results · 9', '待取结果 · 9', ['t9', 't10', 't11', 't12', 't13', 't14', 't15', 't16', 't17'], 'grey')], { rejected: 1, version: 1, showFormula: true, resultCount: 9, consumerOrder: secondShuffledFour, notes: [{ en: 'Consumption leaves A + R = 16 and capacity = 0', zh: '消费后 A + R = 16，capacity 仍为 0' }] }),
      frame(16, 0, 'Pause and update weights. Version 1 still gives zero capacity.', '暂停并更新权重。v1 的 capacity 仍为 0。', [lane('weights', 'weights updated · still v1', '权重已更新 · 仍为 v1', ['v1'], 'red'), lane('requeued', 'pending results · 9', '待取结果 · 9', ['t9', 't10', 't11', 't12', 't13', 't14', 't15', 't16', 't17'], 'grey')], { rejected: 1, version: 1, paused: true, showFormula: true, resultCount: 9 }),
      frame(16, 0, 'set_version(2) adds four slots while submission stays paused.', 'set_version(2) 增加 4 格，提交仍暂停。', [lane('version', 'version provider · v2', 'version provider · v2', ['v2'], 'red'), lane('requeued', 'pending results · 9', '待取结果 · 9', ['t9', 't10', 't11', 't12', 't13', 't14', 't15', 't16', 't17'], 'grey')], { rejected: 1, version: 2, paused: true, showFormula: true, resultCount: 9, notes: [{ en: '(eta + v + 1) × B = (2 + 2 + 1) × 4 = 20', zh: '(eta + v + 1) × B = (2 + 2 + 1) × 4 = 20' }] }),
      frame(16, 0, 'resume reopens submission with four slots and nine pending results.', 'resume 重新打开提交，剩余 4 格、9 份待取结果。', [lane('consumer', 'trainer input · t7, t5, t8, t6', 'trainer 输入 · t7、t5、t8、t6', secondShuffledFour, 'orange'), lane('version', 'version 2 · four new slots', 'version 2 · 新增 4 格', ['v2'], 'red'), lane('requeued', 'pending results · 9', '待取结果 · 9', ['t9', 't10', 't11', 't12', 't13', 't14', 't15', 't16', 't17'], 'grey')], { rejected: 1, version: 2, showFormula: true, resultCount: 9, consumerOrder: secondShuffledFour, notes: [
        { en: 'A = cumulative accepted · consumption reduces pending only', zh: 'A 是累计 accepted · 消费只减少待取结果' },
        { en: 'v0: 12 · v1: 16 · v2: 20 · each update adds B = 4', zh: 'v0：12 · v1：16 · v2：20 · 每次更新增加 B = 4' },
        { en: 't12 = rejected None · the trainer path skips None', zh: 't12 是被拒绝的 None · trainer 路径会跳过 None' },
      ] }),
    ],
  }];
  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  let phone = $state(false);
  let reduceMotion = $state(false);
  onMount(() => {
    const query = window.matchMedia('(max-width: 600px)');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => (phone = query.matches);
    const updateMotion = () => (reduceMotion = motion.matches);
    update(); updateMotion();
    query.addEventListener('change', update);
    motion.addEventListener('change', updateMotion);
    return () => { query.removeEventListener('change', update); motion.removeEventListener('change', updateMotion); };
  });
  const PHASE_MS = 1100, REST_MS = 2800;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = steps[step].frames.length;
    phase = 0;
    if (reduceMotion) { phase = count - 1; return; }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      timers.length = 0;
      phase = 0;
      for (let i = 1; i < count; i++) timers.push(setTimeout(() => (phase = i), i * PHASE_MS));
      const ms = count * PHASE_MS + REST_MS;
      timers.push(setTimeout(run, ms));
      nextLap(ms);
    };
    run();
    return () => timers.forEach(clearTimeout);
  });
  const cur = $derived(steps[step]);
  const current = $derived(cur.frames[phase]);
  const currentTerms = $derived(stalenessTerms(current));
  const beforeTerms = $derived(stalenessTerms(cur.before));
  const traceRows = $derived(STALENESS_VERSION_TRACE.map((row, index) => {
    const rollout = row.pending ? current.version : row.rollout;
    return { ...row, rollout, lag: rollout - row.generated, visible: phase >= [0, 5, 0][index] };
  }));
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? cur.phoneH : cur.desktopH);
  const ledgerPosition = (after: boolean) => phone
    ? { x: 15, y: after ? 278 : 76, w: 270, h: 188 }
    : { x: after ? 365 : 20, y: step === 0 ? 178 : 78, w: 335, h: step === 0 ? 176 : 196 };
  const mechanismY = $derived(phone ? 492 : step === 0 ? 382 : 302);
  const toneFill = (tone: Tone) => tone === 'blue' ? 'var(--accent-soft)' : tone === 'orange' ? 'var(--gen-soft)' : tone === 'red' ? 'var(--eos-soft)' : 'var(--panel)';
  const toneStroke = (tone: Tone) => tone === 'blue' ? 'var(--accent)' : tone === 'orange' ? 'var(--gen)' : tone === 'red' ? 'var(--eos)' : 'var(--line)';
  const activeTones = $derived([...new Set(current.lanes.map((item) => item.tone))]);
  const toneKeyLabel = (tone: Tone) => (step === 4 || step === 5) ? t(
    tone === 'blue' ? 'running tasks' : tone === 'orange' ? 'completed results' : tone === 'red' ? 'weights / version' : 'pending results',
    tone === 'blue' ? '运行任务' : tone === 'orange' ? '完成结果' : tone === 'red' ? '权重 / 版本' : '待取结果',
  ) : t(
    tone === 'blue' ? 'sorted results' : tone === 'orange' ? 'trainer results' : tone === 'red' ? 'weights / version' : 'queued results',
    tone === 'blue' ? '排序结果' : tone === 'orange' ? '训练结果' : tone === 'red' ? '权重 / 版本' : '待取结果',
  );
  const shortCommit = STALENESS_AREAL_COMMIT.slice(0, 7);
  const asyncMap = [
    { key: 'producer', label: '1 producer', labelZh: '1 producer' },
    { key: 'gate', label: '2 admission gate', labelZh: '2 准入闸门' },
    { key: 'runner', label: '3 runner', labelZh: '3 runner' },
    { key: 'results', label: '4 results', labelZh: '4 结果' },
    { key: 'trainer', label: '5 trainer', labelZh: '5 trainer' },
    { key: 'update', label: '6 weight update', labelZh: '6 权重更新' },
  ];
  const mapPosition = (index: number) => phone
    ? { x: [15, 110, 205, 205, 110, 15][index], y: index < 3 ? 44 : 72, w: 80, h: 22 }
    : { x: [20, 130, 260, 370, 480, 590][index], y: 86, w: [80, 100, 80, 80, 80, 110][index], h: 32 };
  const mapLink = (index: number) => {
    const from = mapPosition(index), to = mapPosition(index + 1);
    if (phone && index === 2) return { x1: from.x + from.w / 2, y1: from.y + from.h, x2: to.x + to.w / 2, y2: to.y };
    if (phone && index > 2) return { x1: from.x, y1: from.y + from.h / 2, x2: to.x + to.w, y2: to.y + to.h / 2 };
    return { x1: from.x + from.w, y1: from.y + from.h / 2, x2: to.x, y2: to.y + to.h / 2 };
  };
  const phoneLaneLabel = (item: Lane) => t(
    item.key === 'incoming' ? 'incoming' : item.key === 'pending' ? 'pending input' : item.key,
    item.key === 'incoming' ? '新请求' : item.key === 'pending' ? 'pending 输入' : item.key,
  );
  const phoneTraceLane = (item: Lane) => {
    const label = item.key === 'consumer' ? 'trainer' : item.key === 'requeued' || item.key === 'results' ? t('pending', '待取') : item.key;
    const visibleIds = item.ids.slice(0, item.ids.length > 4 ? 1 : 4).join(',');
    const omitted = item.ids.length > 4 ? ` +${item.ids.length - 1}` : '';
    const none = item.ids.includes('t12') ? t(' · t12=None skipped', ' · t12=None 跳过') : '';
    return `${label}: ${visibleIds}${omitted}${none}`;
  };
</script>

<figure class="viz" class:step-seven={step === 6} data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.frames.length - 1}
  data-accepted={current.accepted} data-running={current.running} data-rejected={current.rejected} data-enqueued={current.enqueued}
  data-version={current.version} data-capacity={currentTerms.capacity} data-concurrency-capacity={currentTerms.concurrency}
  data-staleness-capacity={currentTerms.staleness} data-paused={current.paused} data-before-capacity={beforeTerms.capacity}
  data-result-count={current.resultCount} data-selected-order={current.selectedOrder?.join(',')}
  data-requeued-order={current.requeuedOrder?.join(',')} data-consumer-order={current.consumerOrder?.join(',')}
  data-version-trace={step === 6 ? traceRows.filter((row) => row.visible).map((row) => `${row.ids}:${row.generated}:${row.rollout}:${row.lag}`).join('|') : undefined}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={12} />{/if}
      <text x={phone ? 15 : 20} y={phone ? 18 : 30} class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>
      <text x={phone ? 15 : 20} y={phone ? 34 : 54} class="label">{phone
        ? t(`B=batch ${STALENESS_BATCH_SIZE} · C=concurrent cap ${STALENESS_MAX_CONCURRENT} · eta=version lag ${STALENESS_MAX_VERSION_LAG}`, `B=批大小 ${STALENESS_BATCH_SIZE} · C=并发上限 ${STALENESS_MAX_CONCURRENT} · eta=版本差 ${STALENESS_MAX_VERSION_LAG}`)
        : `${step === 0 ? 'one manager' : 'one manager/rank'} · B=batch ${STALENESS_BATCH_SIZE} · C=concurrent cap ${STALENESS_MAX_CONCURRENT} · eta=version lag ${STALENESS_MAX_VERSION_LAG}`}</text>
      {#if step === 0}
        <defs>
          <marker id="async-arrow" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto"><path d="M0,0 L5,2.5 L0,5 z" fill="var(--muted)" /></marker>
        </defs>
        {#if !phone}<text x="20" y="76" class="small strong">{t('WITHOUT THE GATE · A + R CAN KEEP GROWING BEFORE A WEIGHT UPDATE', '没有闸门 · A + R 会在权重更新前不断增长')}</text>{/if}
        {#each asyncMap as node, i}
          {@const p = mapPosition(i)}
          {#if i < asyncMap.length - 1}
            {@const link = mapLink(i)}
            <line x1={link.x1} y1={link.y1} x2={link.x2} y2={link.y2} stroke="var(--muted)" stroke-width="1.5" marker-end="url(#async-arrow)" />
          {/if}
          <rect data-map-node={node.key} x={p.x} y={p.y} width={p.w} height={p.h} rx="6" fill="var(--panel)" stroke="var(--line)" />
          <text x={p.x + p.w / 2} y={p.y + p.h / 2 + 4} text-anchor="middle" class="maplabel">{t(node.label, node.labelZh)}</text>
        {/each}
        {#if phone}
          <text x="15" y="106" class="small">A accepted = {t('completed and kept, cumulative', '累计已接受的完成结果')}</text>
          <text x="15" y="122" class="small">R running = {t('submitted, unfinished', '已提交，未完成')}</text>
          <text x="15" y="138" class="small">E enqueued = {t('pending input, not running', '待提交输入，尚未运行')}</text>
        {:else}
          <text x="20" y="140" class="small">A accepted = {t('completed and kept, cumulative', '累计已接受的完成结果')} · R running = {t('submitted, unfinished', '已提交，未完成')}</text>
          <text x="20" y="160" class="small">E enqueued = {t('pending input, not running yet', '待提交输入，尚未运行')}</text>
        {/if}
      {/if}
      {#if phone && step === 0}
        <rect x="15" y="150" width="270" height="72" rx="10" fill="var(--bg)" stroke="var(--accent)" stroke-width="2" />
        <text x="28" y="164" class="small">{t('start', '开始')}: A={cur.before.accepted}, R={cur.before.running} · capacity={beforeTerms.capacity}</text>
        <text x="28" y="180" class="mono">{t('now', '现在')}: A={current.accepted}, R={current.running}, E={current.enqueued} · A+R={current.accepted + current.running}</text>
        {#if current.showFormula}
          <text x="28" y="196" class="small">{t(`concurrent left=${currentTerms.concurrency} · version left=${currentTerms.staleness}`, `并发剩 ${currentTerms.concurrency} · 版本剩 ${currentTerms.staleness}`)}</text>
        {:else}
          <text x="28" y="196" class="small">{t(`version limit=${(STALENESS_MAX_VERSION_LAG + current.version + 1) * STALENESS_BATCH_SIZE}`, `版本额度=${(STALENESS_MAX_VERSION_LAG + current.version + 1) * STALENESS_BATCH_SIZE}`)}</text>
        {/if}
        <text x="28" y="212" class="result">capacity = {currentTerms.capacity}</text>
        <text data-phone-action x="15" y="232" class="phoneAction">{t(`no gate: A+R grows · ${current.accepted + current.running}/${(STALENESS_MAX_VERSION_LAG + current.version + 1) * STALENESS_BATCH_SIZE} admitted · ${currentTerms.capacity} left`, `无闸门：A+R 增长 · 已准入 ${current.accepted + current.running}/${(STALENESS_MAX_VERSION_LAG + current.version + 1) * STALENESS_BATCH_SIZE} · 剩 ${currentTerms.capacity}`)}</text>
        {#each current.lanes as item, i}
          <text data-phone-lane={item.key} x="15" y={246 + i * 15} class="small">{phoneLaneLabel(item)}: {item.ids.join(',')}</text>
        {/each}
      {:else if phone && step === 6}
        <rect x="15" y="46" width="270" height="82" rx="10" fill="var(--bg)" stroke="var(--accent)" stroke-width="2" />
        <text x="26" y="60" class="small">{t('start', '开始')}: v={cur.before.version} · A={cur.before.accepted} · R={cur.before.running} · capacity={beforeTerms.capacity}</text>
        <text x="26" y="74" class="small">{t('now', '现在')}: A={current.accepted} · R={current.running} · J={current.rejected} · results={current.resultCount}</text>
        <text x="26" y="88" class="mono">A+R={current.accepted + current.running} · capacity=min({currentTerms.concurrency},{currentTerms.staleness})={currentTerms.capacity}</text>
        <text x="26" y="102" class="small">concurrent left = {currentTerms.concurrency}</text>
        <text x="26" y="116" class="small">version left = {currentTerms.staleness}</text>
        <text data-phone-action x="15" y="146" class="small strong">{t(stepSevenPhoneActions[phase].en, stepSevenPhoneActions[phase].zh)}</text>
        {#each current.lanes as item, i}
          <text data-lane-label={item.key} data-lane-ids={item.ids.join(',')} x="15" y={162 + i * 15} class="small">{phoneTraceLane(item)}</text>
        {/each}
        <text x="15" y="216" class="small strong">{t('CONSTRUCTED TRACE · lag = rollout v − generated v', '构造 trace · lag = rollout v − 生成 v')}</text>
        {#each traceRows as row, i}
          {#if row.visible}
            <g data-trace-row={row.ids} data-trace-generated={row.generated} data-trace-rollout={row.rollout} data-trace-lag={row.lag} data-trace-pending={row.pending}>
              <text x="15" y={232 + i * 16} class="small">{row.pending
                ? phase === cur.frames.length - 1
                  ? t(`${STALENESS_HANDOFF_TASK_ID} → token ${STALENESS_HANDOFF_TOKEN_ID} · v${row.generated} → pending at rollout v${row.rollout} · lag ${row.lag}`, `${STALENESS_HANDOFF_TASK_ID} → token ${STALENESS_HANDOFF_TOKEN_ID} · v${row.generated} → 待取时 rollout v${row.rollout} · lag ${row.lag}`)
                  : t(`${row.ids} · gen v${row.generated} → pending at rollout v${row.rollout} · lag ${row.lag}`, `${row.ids} · 生成 v${row.generated} → 待取时 rollout v${row.rollout} · lag ${row.lag}`)
                : t(`${row.ids} · gen v${row.generated} → train at rollout v${row.rollout} · lag ${row.lag}`, `${row.ids} · 生成 v${row.generated} → 训练时 rollout v${row.rollout} · lag ${row.lag}`)}</text>
            </g>
          {/if}
        {/each}
      {:else if phone && step >= 1 && step <= 5}
        {@const compactNotes = current.phoneNotes ?? current.notes ?? []}
        <rect x="15" y="46" width="270" height="82" rx="10" fill="var(--bg)" stroke="var(--accent)" stroke-width="2" />
        <text x="26" y="60" class="small">{t('start', '开始')}: v={cur.before.version} · A={cur.before.accepted} · R={cur.before.running} · capacity={beforeTerms.capacity}</text>
        <text x="26" y="74" class="small">{t('now', '现在')}: A={current.accepted} · R={current.running} · E={current.enqueued}{#if step >= 2} · J={current.rejected}{/if}{#if current.resultCount !== undefined} · results={current.resultCount}{/if}</text>
        <text x="26" y="88" class="mono">A+R={current.accepted + current.running} · capacity=min({currentTerms.concurrency},{currentTerms.staleness})={currentTerms.capacity}</text>
        <text x="26" y="102" class="small">concurrent left = {currentTerms.concurrency}</text>
        <text x="26" y="116" class="small">version left = {currentTerms.staleness}</text>
        <text data-phone-action x="15" y="146" class="small strong">{current.phoneAction ? t(current.phoneAction, current.phoneActionZh ?? current.actionZh) : t(current.action, current.actionZh)}</text>
        {#each compactNotes as note, i}
          <text x="7" y={162 + i * 15} class="pt">·</text>
          <text x="15" y={162 + i * 15} class="small">{t(note.en, note.zh)}</text>
        {/each}
        {#each current.lanes as item, i}
          {@const laneY = 170 + compactNotes.length * 15 + i * 32}
          {@const visibleIds = item.ids.slice(0, 4)}
          {#if step >= 4}<rect data-tone-key={item.tone} x="2" y={laneY - 9} width="8" height="8" rx="2" fill={toneFill(item.tone)} stroke={toneStroke(item.tone)} />{/if}
          <text data-lane-label={item.key} data-lane-ids={item.ids.join(',')} x="15" y={laneY} class="small strong">{t(item.label, item.labelZh)}</text>
          {#each visibleIds as id, j}
            {@const x = 15 + j * 56}
            <rect data-lane={item.key} data-task-id={id} data-task-state={item.tone} x={x} y={laneY + 5} width="48" height="18" rx="4" fill={toneFill(item.tone)} stroke={toneStroke(item.tone)} />
            <text x={x + 24} y={laneY + 18} text-anchor="middle" class="mono">{id}</text>
          {/each}
          {#if visibleIds.length < item.ids.length}
            <text x="239" y={laneY + 18} class="small">+{item.ids.length - visibleIds.length}</text>
          {/if}
        {/each}
      {:else}
        {#each [false, true] as after}
          {@const model = after ? current : cur.before}
          {@const terms = after ? currentTerms : beforeTerms}
          {@const p = ledgerPosition(after)}
          <rect x={p.x} y={p.y} width={p.w} height={p.h} rx="12" fill="var(--bg)" stroke={after ? 'var(--accent)' : 'var(--line)'} stroke-width={after ? 2 : 1} />
          <text x={p.x + 14} y={p.y + 25} class="boxtitle">{after ? t('AFTER THIS PHASE', '当前相位') : t('BEFORE THIS STEP', '本步开始时')}</text>
          <text x={p.x + 14} y={p.y + 51} class="mono">v={model.version} · A={model.accepted} · R={model.running}</text>
          <text x={p.x + 14} y={p.y + 73} class="mono">{step <= 1 ? `E(enqueued)=${model.enqueued} · A+R=${model.accepted + model.running}` : `E(enqueued)=${model.enqueued} · J(rejected None)=${model.rejected} · A+R=${model.accepted + model.running}`}</text>
          {#if model.showFormula}
            <text x={p.x + 14} y={p.y + 99} class="mono">concurrent left = C − R = {terms.concurrency}</text>
            <text x={p.x + 14} y={p.y + 121} class="mono">version left = (eta+v+1) × B − (A+R)</text>
            <text x={p.x + 14} y={p.y + 143} class="mono">= {terms.staleness}</text>
          {:else}
            <text x={p.x + 14} y={p.y + 105} class="mono">limit = (eta+v+1) × B = {(STALENESS_MAX_VERSION_LAG + model.version + 1) * STALENESS_BATCH_SIZE}</text>
            <text x={p.x + 14} y={p.y + 127} class="small">{t('count first · formula comes next', '先数对象 · 下一步写出公式')}</text>
          {/if}
          <text x={p.x + 14} y={p.y + p.h - 14} class="result">{model.showFormula ? `capacity = min(${terms.concurrency}, ${terms.staleness}) = ${terms.capacity}` : `capacity = ${terms.capacity}`}</text>
        {/each}
        {#if (current.notes?.length ?? 0) > 0}<text x={phone ? 7 : 12} y={mechanismY} class="pt">·</text>{/if}
        <text x={phone ? 15 : 20} y={mechanismY} class="small strong">{phone && current.phoneAction ? t(current.phoneAction, current.phoneActionZh ?? current.actionZh) : t(current.action, current.actionZh)}</text>
        {#each current.notes ?? [] as note, i}
          <text x={phone ? 7 : 12} y={mechanismY + 22 * (i + 1)} class="pt">·</text>
          <text x={phone ? 15 : 20} y={mechanismY + 22 * (i + 1)} class="small">{t(note.en, note.zh)}</text>
        {/each}
        {#each current.lanes as item, i}
          {@const y = mechanismY + 36 + (current.notes?.length ?? 0) * 22 + i * 50}
          <text data-lane-label={item.key} data-lane-ids={item.ids.join(',')} x={phone ? 15 : 20} y={y} class="small strong">{t(item.label, item.labelZh)}</text>
          {@const visibleIds = item.ids.slice(0, phone ? 3 : 4)}
          {#each visibleIds as id, j}
            {@const cardW = phone ? 48 : 62}
            {@const x = (phone ? 15 : 20) + j * (cardW + 8)}
            <rect data-lane={item.key} data-task-id={id} data-task-state={item.tone} x={x} y={y + 9} width={cardW} height="28" rx="5" fill={toneFill(item.tone)} stroke={toneStroke(item.tone)} />
            <text x={x + cardW / 2} y={y + 28} text-anchor="middle" class="mono">{id}</text>
          {/each}
          {#if visibleIds.length < item.ids.length}
            <text x={(phone ? 15 : 20) + visibleIds.length * ((phone ? 48 : 62) + 8)} y={y + 28} class="small">+{item.ids.length - visibleIds.length}</text>
          {/if}
        {/each}
        {#if step === 6}
          <text x="20" y="556" class="small strong">{t('CONSTRUCTED TRACE · lag = rollout v − generated v', '构造 trace · lag = rollout v − 生成 v')}</text>
          {#each traceRows as row, i}
            {#if row.visible}
              <g data-trace-row={row.ids} data-trace-generated={row.generated} data-trace-rollout={row.rollout} data-trace-lag={row.lag} data-trace-pending={row.pending}>
                <text x="20" y={578 + i * 22} class="small">{row.pending
                  ? phase === cur.frames.length - 1
                    ? t(`${STALENESS_HANDOFF_TASK_ID} → token ${STALENESS_HANDOFF_TOKEN_ID} · generated v${row.generated} → pending at rollout v${row.rollout} · lag ${row.lag}`, `${STALENESS_HANDOFF_TASK_ID} → token ${STALENESS_HANDOFF_TOKEN_ID} · 生成 v${row.generated} → 待取时 rollout v${row.rollout} · lag ${row.lag}`)
                    : t(`${row.ids} · generated v${row.generated} → pending at rollout v${row.rollout} · lag ${row.lag}`, `${row.ids} · 生成 v${row.generated} → 待取时 rollout v${row.rollout} · lag ${row.lag}`)
                  : t(`${row.ids} · generated v${row.generated} → trainer at rollout v${row.rollout} · lag ${row.lag}`, `${row.ids} · 生成 v${row.generated} → 训练时 rollout v${row.rollout} · lag ${row.lag}`)}</text>
              </g>
            {/if}
          {/each}
        {/if}
      {/if}
      {#if cur.toneKey && !phone}
        {#each activeTones as tone, i}
          {@const x = (phone ? 15 : 20) + i * (phone ? 92 : 140)}
          <rect data-tone-key={tone} x={x} y={H - 42} width="8" height="8" rx="2" fill={toneFill(tone)} stroke={toneStroke(tone)} />
          <text x={x + 12} y={H - 34} class="tonekey">{toneKeyLabel(tone)}</text>
        {/each}
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{step === 6 && phase === cur.frames.length - 1
        ? t(`Ch. 37 Step 1 · ${STALENESS_HANDOFF_TASK_ID}→${STALENESS_HANDOFF_TOKEN_ID} · v0→v2 loss?`, `第 37 章第 1 步 · ${STALENESS_HANDOFF_TASK_ID}→${STALENESS_HANDOFF_TOKEN_ID} · v0→v2 的 loss？`)
        : `AReaL ${shortCommit} · ${step === 6
          ? phone ? t('constructed trace · no general proof', '仅构造 trace · 不证明一般 staleness') : t('constructed trace only · no general staleness proof', '仅构造 trace · 不证明一般 staleness')
          : phone ? t('constructed counts · one rank', '构造计数 · 单 rank') : t('constructed counts on one manager/rank · no wall-clock timing', '单 manager/rank 的构造计数 · 不表示实际耗时')}`}</text>
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 19px; font-weight: 650; fill: var(--fg); }
  .label, .small { font-size: 13px; fill: var(--fg); }
  .maplabel { font-size: 11px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .mono { font-family: var(--mono); font-size: 12px; fill: var(--fg); }
  .result { font-family: var(--mono); font-size: 16px; font-weight: 650; fill: var(--fg); }
  .tonekey { font-size: 11px; fill: var(--fg); }
  .phoneAction { font-size: 10px; fill: var(--fg); font-weight: 650; }
  @media (min-width: 601px) {
    .footnote, .boxtitle, .pt, .tonekey { font-size: 12px; }
    .maplabel { font-size: 12px; }
    .step-seven .mono, .step-seven .footnote, .step-seven .boxtitle, .step-seven .pt, .step-seven .tonekey { font-size: 12.75px; }
  }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 11px; }
    .mono { font-size: 10px; }
    .result { font-size: 13px; }
  }
</style>
