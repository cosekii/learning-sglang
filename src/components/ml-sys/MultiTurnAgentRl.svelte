<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { fade, fly } from 'svelte/transition';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import * as N from '../../ml-sys/numbers';

  type Tone = 'plain' | 'blue' | 'orange';
  type Cell = { label: string; tone: Tone; dashed?: boolean };
  type Line = { en: string; zh: string };
  type Node = { title: string; titleZh: string; result: string; resultZh: string; body: string; bodyZh: string; tone: Tone; dashed?: boolean };
  type MobileText = { title: string; titleZh: string; subtitle: string; subtitleZh: string; foot: string; footZh: string; legend: string; legendZh: string; formulas?: Line[] };
  type Step = { caption: string; captionZh: string; title: string; titleZh: string; subtitle: string; subtitleZh: string; foot: string; footZh: string; legend: string; legendZh: string; nodes: Node[]; formulas: Line[]; flow?: boolean; compare?: boolean; mobile?: MobileText };

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const fill = (tone: Tone) => tone === 'blue' ? 'var(--accent-soft)' : tone === 'orange' ? 'var(--gen-soft)' : 'var(--bg)';
  const stroke = (tone: Tone) => tone === 'blue' ? 'var(--accent)' : tone === 'orange' ? 'var(--gen)' : 'var(--line)';
  const tokenCells = (label: string, count: number, tone: Tone = 'plain', dashed = false): Cell[] =>
    Array.from({ length: count }, () => ({ label, tone, dashed }));
  const steps: Step[] = [{
    caption: 'The second call needs nine context tokens. Giving it only the prompt drops seven response tokens.',
    captionZh: '第二次调用需要 9 个上下文 token。只给 prompt 会少 7 个响应 token。',
    title: 'Keep the whole interaction in order', titleZh: '按顺序保存完整交互',
    subtitle: 'Sample = this implementation’s ordered token record', subtitleZh: 'Sample = 这个实现按顺序保存的 token 记录',
    foot: 'Constructed token counts; P, A, O and B are spans, not tokenizer output.', footZh: '构造的 token 数；P、A、O、B 是片段，不是 tokenizer 输出。',
    legend: 'Orange = missing context · blue = preserved record · red = current', legendZh: '橙 = 丢失的上下文 · 蓝 = 保留的记录 · 红 = 当前',
    compare: true,
    nodes: [
      { title: 'CALL GIVEN ONLY P', titleZh: '只给第二次调用 P', result: 'input: P = 2', resultZh: '输入：P = 2', body: 'missing A(4) + O(3) = 7', bodyZh: '缺少 A(4) + O(3) = 7', tone: 'orange', dashed: true },
      { title: 'ONE ORDERED SAMPLE', titleZh: '一个有序 SAMPLE', result: 'second call: P+A+O = 9', resultZh: '第二次调用：P+A+O = 9', body: 'then B(5) · response = 12', bodyZh: '再写 B(5) · 响应 = 12', tone: 'blue' },
    ],
    formulas: [
      { en: 'P = prompt (2) · A = model’s tool instruction (4)', zh: 'P = prompt（2）· A = 模型发给工具的指令（4）' },
      { en: 'O = encoded observation delta (3) · B = later action (5)', zh: 'O = 编码后的观察增量（3）· B = 后续动作（5）' },
      { en: 'missing response context: 4 + 3 = 7 tokens', zh: '丢失的响应上下文：4 + 3 = 7 token' },
      { en: 'one Sample response: 4 + 3 + 5 = 12 tokens', zh: '一个 Sample 的响应：4 + 3 + 5 = 12 token' },
      { en: 'Next: which response tokens should teach the model?', zh: '下一步：哪些响应 token 用来训练模型？' },
    ],
    mobile: {
      title: 'Keep the interaction in order', titleZh: '按顺序保存完整交互',
      subtitle: 'Sample = this implementation’s ordered record', subtitleZh: 'Sample = 这个实现的有序记录',
      foot: 'Constructed spans, not real tokenizer output.', footZh: '构造片段，不是真实 tokenizer 输出。',
      legend: 'Orange = missing · blue = kept · red = current', legendZh: '橙 = 丢失 · 蓝 = 保留 · 红 = 当前',
      formulas: [
        { en: 'P = prompt (2) · A = first action (4)', zh: 'P = prompt（2）· A = 第一次动作（4）' },
        { en: 'O = observation delta (3) · B = next action (5)', zh: 'O = 观察增量（3）· B = 后续动作（5）' },
        { en: 'Missing response context: 4 + 3 = 7', zh: '丢失的响应上下文：4 + 3 = 7' },
        { en: 'One Sample response: 4 + 3 + 5 = 12', zh: '一个 Sample 的响应：4 + 3 + 5 = 12' },
        { en: 'Next: which tokens teach the model?', zh: '下一步：哪些 token 训练模型？' },
      ],
    },
  }, {
    caption: 'Mask 1 selects model actions for training; mask 0 skips tool replies. Nine of twelve response tokens teach the model.',
    captionZh: 'mask 1 选择模型动作参与训练，mask 0 跳过工具回复。12 个响应 token 中有 9 个参与训练。',
    title: 'Give each response token a loss mask', titleZh: '给每个响应 token 一个 loss mask',
    subtitle: 'loss mask: 1 = learn from this token · 0 = skip it', subtitleZh: 'loss mask：1 = 学习这个 token · 0 = 跳过',
    foot: 'The mask selects training tokens; it does not remove context.', footZh: 'mask 只选择训练 token，不会删掉上下文。',
    legend: 'Blue = learn · orange = skip · red = current', legendZh: '蓝 = 学习 · 橙 = 跳过 · 红 = 当前',
    compare: true,
    nodes: [
      { title: 'MODEL ACTIONS', titleZh: '模型动作', result: `A(4) + B(5) = ${N.AGENT_MODEL_ACTION_TOKENS}`, resultZh: `A(4) + B(5) = ${N.AGENT_MODEL_ACTION_TOKENS}`, body: 'action tokens: mask 1', bodyZh: '动作 token：mask 1', tone: 'blue' },
      { title: 'TOOL REPLY', titleZh: '工具回复', result: 'O = 3', resultZh: 'O = 3', body: 'observation tokens: mask 0', bodyZh: '观察 token：mask 0', tone: 'orange' },
      { title: 'FOR TRAINING', titleZh: '用于训练', result: `${N.AGENT_MODEL_ACTION_TOKENS} of ${N.AGENT_RESPONSE_TOKENS}`, resultZh: `${N.AGENT_RESPONSE_TOKENS} 个中的 ${N.AGENT_MODEL_ACTION_TOKENS} 个`, body: 'O stays context; loss skipped', bodyZh: 'O 留作上下文，不参与学习', tone: 'blue' },
    ],
    formulas: [
      { en: 'response order: A(4) → O(3) → B(5)', zh: '响应顺序：A(4) → O(3) → B(5)' },
      { en: 'mask order: 1×4 → 0×3 → 1×5', zh: 'mask 顺序：1×4 → 0×3 → 1×5' },
      { en: `learn: 4 + 5 = ${N.AGENT_MODEL_ACTION_TOKENS} · skip: 3`, zh: `学习：4 + 5 = ${N.AGENT_MODEL_ACTION_TOKENS} · 跳过：3` },
      { en: 'O enters the next call; only its training loss is skipped', zh: 'O 仍进入下次调用，只是不计算它的训练损失' },
      { en: 'Next: encode O without repeating the prompt preamble', zh: '下一步：编码 O 时不重复 prompt 前缀' },
    ],
    mobile: {
      title: 'Mark tokens to learn', titleZh: '标出要学习的 token',
      subtitle: 'loss mask: 1 = learn · 0 = skip', subtitleZh: 'loss mask：1 = 学习 · 0 = 跳过',
      foot: 'The mask does not remove context.', footZh: 'mask 不会删掉上下文。',
      legend: 'Blue = learn · orange = skip · red = current', legendZh: '蓝 = 学习 · 橙 = 跳过 · 红 = 当前',
      formulas: [
        { en: 'Response: A(4) → O(3) → B(5)', zh: '响应：A(4) → O(3) → B(5)' },
        { en: 'Mask: 1×4 → 0×3 → 1×5', zh: 'mask：1×4 → 0×3 → 1×5' },
        { en: 'Learn: 4 + 5 = 9 · skip: 3', zh: '学习：4 + 5 = 9 · 跳过：3' },
        { en: 'O stays as context, not a lesson', zh: 'O 留作上下文，不参与学习' },
        { en: 'Next: encode only the new observation', zh: '下一步：只编码新的观察' },
      ],
    },
  }, {
    caption: 'The chat template adds six preamble tokens again. Keep only the three-token observation delta.',
    captionZh: 'chat template 又加了 6 个前缀 token。只保留 3 个观察 delta token。',
    title: 'Append only the observation delta', titleZh: '只追加观察带来的新 token',
    subtitle: 'chat template = roles to model tokens · delta = tokens after the prefix', subtitleZh: 'chat template = 把角色消息变成模型 token · delta = 前缀后的 token',
    foot: 'Constructed counts; the real trim length comes from the tokenizer.', footZh: '构造数量；真实裁剪长度由 tokenizer 算出。',
    legend: 'Orange = repeated prefix · blue = appended observation · red = current', legendZh: '橙 = 重复前缀 · 蓝 = 追加的观察 · 红 = 当前',
    flow: true,
    nodes: [
      { title: 'DUMMY TEMPLATE', titleZh: '空观察模板', result: `prefix = ${N.AGENT_DUMMY_PREFIX_TOKENS}`, resultZh: `前缀 = ${N.AGENT_DUMMY_PREFIX_TOKENS}`, body: 'encode fixed dummy messages', bodyZh: '编码固定的空观察消息', tone: 'orange' },
      { title: 'FULL TEMPLATE', titleZh: '完整模板', result: `${N.AGENT_DUMMY_PREFIX_TOKENS} + ${N.AGENT_OBSERVATION_TOKENS} = ${N.AGENT_FORMATTED_OBSERVATION_TOKENS}`, resultZh: `${N.AGENT_DUMMY_PREFIX_TOKENS} + ${N.AGENT_OBSERVATION_TOKENS} = ${N.AGENT_FORMATTED_OBSERVATION_TOKENS}`, body: 'content, then reply prompt', bodyZh: '观察内容，再是回答提示', tone: 'orange' },
      { title: 'APPEND DELTA', titleZh: '追加 DELTA', result: `${N.AGENT_FORMATTED_OBSERVATION_TOKENS} − ${N.AGENT_DUMMY_PREFIX_TOKENS} = ${N.AGENT_OBSERVATION_TOKENS}`, resultZh: `${N.AGENT_FORMATTED_OBSERVATION_TOKENS} − ${N.AGENT_DUMMY_PREFIX_TOKENS} = ${N.AGENT_OBSERVATION_TOKENS}`, body: 'only Δ joins Sample.tokens', bodyZh: '只有 Δ 加入 Sample.tokens', tone: 'blue' },
    ],
    formulas: [
      { en: 'trim = tokens(dummy) = 6', zh: '裁剪长度 = dummy 的 token 数 = 6' },
      { en: 'formatted = tokens(dummy + observation + assistant generation prompt) = 9', zh: '完整编码 = dummy + 观察 + assistant generation prompt 的 token 数 = 9' },
      { en: 'prompt_ids = formatted[6:] → Δ Δ Δ', zh: 'prompt_ids = formatted[6:] → Δ Δ Δ' },
      { en: 'Δ = observation content + assistant generation prompt', zh: 'Δ = 观察内容 + assistant generation prompt' },
      { en: 'assistant generation prompt = tokens requesting an assistant reply', zh: 'assistant generation prompt = 要求模型以助手身份回答的 token' },
      { en: 'Next: what if O also carries an image?', zh: '下一步：如果 O 还有图片呢？' },
    ],
    mobile: {
      title: 'Keep only the new observation', titleZh: '只保留新的观察 token',
      subtitle: 'chat template = roles → tokens · delta = rest', subtitleZh: 'chat template = 角色转 token · delta = 剩余',
      foot: 'Constructed counts; real trimming uses the tokenizer.', footZh: '构造数量；真实裁剪由 tokenizer 计算。',
      legend: 'Orange = prefix · blue = observation · red = current', legendZh: '橙 = 前缀 · 蓝 = 观察 · 红 = 当前',
      formulas: [
        { en: 'trim = tokens(dummy) = 6', zh: '裁剪长度 = dummy 的 token 数 = 6' },
        { en: 'formatted = dummy + observation + prompt = 9', zh: '完整编码 = dummy + 观察 + 提示 = 9' },
        { en: 'formatted[6:] → Δ Δ Δ', zh: 'formatted[6:] → Δ Δ Δ' },
        { en: 'Δ = content + assistant generation prompt', zh: 'Δ = 内容 + assistant generation prompt' },
        { en: 'That prompt requests an assistant reply', zh: '这个提示要求模型以助手身份回答' },
        { en: 'Next: add an image to O', zh: '下一步：O 里加入图片' },
      ],
    },
  }, {
    caption: 'One observation image takes two forms. Rollout gets encoded image data; training gets processor tensors.',
    captionZh: '一张观察图片有两份表示。rollout 收图片数据，训练收 processor 张量。',
    title: 'Send a VLM observation down two paths', titleZh: 'VLM 观察图片走两条路径',
    subtitle: 'VLM = a model that reads images and text', subtitleZh: 'VLM = 同时读取图片和文字的模型',
    foot: 'Constructed image counts; processor means the image-and-text input preparer.', footZh: '构造图片数量；processor 负责把图片和文字整理成模型输入。',
    legend: 'Orange = observation · blue = model inputs · red = current', legendZh: '橙 = 观察 · 蓝 = 模型输入 · 红 = 当前',
    compare: true,
    nodes: [
      { title: 'NEW OBSERVATION', titleZh: '新观察', result: '1 image', resultZh: '1 张图片', body: 'initial image is new here', bodyZh: '本例新增初始图片', tone: 'orange' },
      { title: 'FOR NEXT ROLLOUT CALL', titleZh: '给下一次 ROLLOUT 调用', result: `image_data = ${N.AGENT_TOTAL_IMAGES}`, resultZh: `image_data = ${N.AGENT_TOTAL_IMAGES} 张`, body: 'two encoded images', bodyZh: '两张编码后的图片', tone: 'blue' },
      { title: 'FOR TRAINING', titleZh: '给训练', result: 'Q = 2 bundles', resultZh: 'Q = 2 份输入包', body: 'named processor tensor grids', bodyZh: '按字段命名的 processor 张量', tone: 'blue' },
    ],
    formulas: [
      { en: `rollout images: ${N.AGENT_INITIAL_IMAGES} + ${N.AGENT_OBSERVATION_IMAGES} = ${N.AGENT_TOTAL_IMAGES}`, zh: `rollout 图片：${N.AGENT_INITIAL_IMAGES} + ${N.AGENT_OBSERVATION_IMAGES} = ${N.AGENT_TOTAL_IMAGES} 张` },
      { en: 'training buffer Q = [initial bundle, observation bundle]', zh: '训练 buffer Q = [初始输入包，观察输入包]' },
      { en: 'bundle = dictionary: field name → tensor (number grid)', zh: '输入包 = 字典：字段名 → tensor（数字网格）' },
      { en: 'D0/D1 exclude input_ids, attention_mask', zh: 'D0/D1 都排除 input_ids、attention_mask' },
      { en: 'Step 3 saved O in the separate token record', zh: '第 3 步已把 O 单独存入 token 记录' },
      { en: 'the next call receives accumulated tokens + both images', zh: '下次调用收到累积 token 和两张图片' },
      { en: 'Next: merge the two training tensor chunks', zh: '下一步：合并两份训练张量' },
    ],
    mobile: {
      title: 'One image, two input paths', titleZh: '一张图片，两条输入路径',
      subtitle: 'VLM = a model reading images and text', subtitleZh: 'VLM = 读取图片和文字的模型',
      foot: 'Constructed counts; processor prepares model inputs.', footZh: '构造数量；processor 整理模型输入。',
      legend: 'Orange = observation · blue = inputs · red = current', legendZh: '橙 = 观察 · 蓝 = 输入 · 红 = 当前',
      formulas: [
        { en: 'Rollout images: 1 + 1 = 2', zh: 'rollout 图片：1 + 1 = 2 张' },
        { en: 'Training Q: initial + observation bundles', zh: '训练 Q：初始 + 观察输入包' },
        { en: 'bundle: field name → tensor grid', zh: '输入包：字段名 → 张量网格' },
        { en: 'D0/D1 exclude input_ids, attention_mask', zh: 'D0/D1 都排除 input_ids、attention_mask' },
        { en: 'Step 3 saved O in the separate token record', zh: '第 3 步已把 O 单独存入 token 记录' },
        { en: 'Next call: accumulated tokens + 2 images', zh: '下次调用：累积 token + 两张图片' },
        { en: 'Next: merge the training chunks', zh: '下一步：合并训练张量' },
      ],
    },
  }, {
    caption: 'Concatenating every turn recopies old rows; buffering first copies them once. Peak savings are unmeasured.',
    captionZh: '每轮都拼接会重复复制旧行，先存片段只复制一次。峰值是否下降未测量。',
    title: 'Buffer chunks, then concat once', titleZh: '先存片段，再拼接一次',
    subtitle: 'concat = copy rows into one new tensor on dimension 0', subtitleZh: 'concat = 沿第 0 维把行复制到一个新张量',
    foot: 'Constructed rows; key k names the same tensor field in both bundles.', footZh: '构造行数；key k 是两份输入包里同一个张量字段的名字。',
    legend: 'Orange = input chunks · blue = new output · red = current', legendZh: '橙 = 输入片段 · 蓝 = 新输出 · 红 = 当前',
    compare: true,
    nodes: [
      { title: 'CONCAT EVERY TURN', titleZh: '每轮都拼接', result: `k: ${N.AGENT_INITIAL_TENSOR_ROWS} + ${N.AGENT_OBSERVATION_TENSOR_ROWS} → ${N.AGENT_MERGED_TENSOR_ROWS} rows`, resultZh: `k：${N.AGENT_INITIAL_TENSOR_ROWS} + ${N.AGENT_OBSERVATION_TENSOR_ROWS} → ${N.AGENT_MERGED_TENSOR_ROWS} 行`, body: `next turn recopies all ${N.AGENT_MERGED_TENSOR_ROWS}`, bodyZh: `下一轮又复制这 ${N.AGENT_MERGED_TENSOR_ROWS} 行`, tone: 'plain' },
      { title: 'BUFFER, THEN CONCAT', titleZh: '先存片段再拼接', result: `k: ${N.AGENT_INITIAL_TENSOR_ROWS} + ${N.AGENT_OBSERVATION_TENSOR_ROWS} → ${N.AGENT_MERGED_TENSOR_ROWS} rows`, resultZh: `k：${N.AGENT_INITIAL_TENSOR_ROWS} + ${N.AGENT_OBSERVATION_TENSOR_ROWS} → ${N.AGENT_MERGED_TENSOR_ROWS} 行`, body: 'old rows copied this once', bodyZh: '旧行只在这里复制一次', tone: 'plain' },
      { title: 'WHILE CONCAT RUNS', titleZh: '拼接进行时', result: `${N.AGENT_INITIAL_TENSOR_ROWS} + ${N.AGENT_OBSERVATION_TENSOR_ROWS} + ${N.AGENT_MERGED_TENSOR_ROWS} = ${N.AGENT_CONCAT_LIVE_ROWS} rows`, resultZh: `${N.AGENT_INITIAL_TENSOR_ROWS} + ${N.AGENT_OBSERVATION_TENSOR_ROWS} + ${N.AGENT_MERGED_TENSOR_ROWS} = ${N.AGENT_CONCAT_LIVE_ROWS} 行`, body: 'inputs + output coexist', bodyZh: '输入和输出同时保留', tone: 'plain' },
    ],
    formulas: [
      { en: `repeat: copy ${N.AGENT_MERGED_TENSOR_ROWS} rows now; recopy them next turn`, zh: `每轮拼接：现在复制 ${N.AGENT_MERGED_TENSOR_ROWS} 行，下一轮再复制它们` },
      { en: `buffer: torch.cat([T0, T1], dim=0) copies ${N.AGENT_MERGED_TENSOR_ROWS} rows once`, zh: `先存片段：torch.cat([T0, T1], dim=0) 只复制 ${N.AGENT_MERGED_TENSOR_ROWS} 行一次` },
      { en: `both: ${N.AGENT_INITIAL_TENSOR_ROWS} + ${N.AGENT_OBSERVATION_TENSOR_ROWS} inputs + ${N.AGENT_MERGED_TENSOR_ROWS} output = ${N.AGENT_CONCAT_LIVE_ROWS} rows alive`, zh: `两种做法：${N.AGENT_INITIAL_TENSOR_ROWS} + ${N.AGENT_OBSERVATION_TENSOR_ROWS} 行输入 + ${N.AGENT_MERGED_TENSOR_ROWS} 行输出 = 同时保留 ${N.AGENT_CONCAT_LIVE_ROWS} 行` },
      { en: 'peak = most rows alive at once · reduction not measured', zh: '峰值 = 同时保留的最多行数 · 是否下降未测量' },
      { en: 'merge a key only when every value is a tensor', zh: '只有 key 下的值全是张量才合并' },
      { en: 'Next: when does the interaction stop?', zh: '下一步：交互什么时候停止？' },
    ],
    mobile: {
      title: 'Buffer, then concat once', titleZh: '先存片段，再拼接一次',
      subtitle: 'concat = copy rows into a new tensor', subtitleZh: 'concat = 把行复制到新张量',
      foot: 'Constructed row counts, not bytes.', footZh: '构造行数，不是字节数。',
      legend: 'Orange = inputs · blue = output · red = current', legendZh: '橙 = 输入 · 蓝 = 输出 · 红 = 当前',
      formulas: [
        { en: `Repeat: copy ${N.AGENT_MERGED_TENSOR_ROWS} now; recopy ${N.AGENT_MERGED_TENSOR_ROWS} next turn`, zh: `每轮拼接：现在复制 ${N.AGENT_MERGED_TENSOR_ROWS} 行，下轮再复制` },
        { en: `Buffer: torch.cat([T0,T1], dim=0) copies ${N.AGENT_MERGED_TENSOR_ROWS} once`, zh: `先存片段：torch.cat([T0,T1], dim=0) 复制 ${N.AGENT_MERGED_TENSOR_ROWS} 行一次` },
        { en: `Both: ${N.AGENT_INITIAL_TENSOR_ROWS} + ${N.AGENT_OBSERVATION_TENSOR_ROWS} + ${N.AGENT_MERGED_TENSOR_ROWS} = ${N.AGENT_CONCAT_LIVE_ROWS} rows alive`, zh: `两种做法都同时保留 ${N.AGENT_CONCAT_LIVE_ROWS} 行` },
        { en: 'Peak reduction: not measured', zh: '峰值是否下降：未测量' },
        { en: 'Merge only all-tensor keys', zh: '只合并全为张量的 key' },
        { en: 'Next: when does interaction stop?', zh: '下一步：交互何时停止？' },
      ],
    },
  }, {
    caption: 'Three conditions can end the loop. Token exhaustion truncates; the other two complete.',
    captionZh: '三个条件都能结束循环。token 耗尽会截断，另外两种会完成。',
    title: 'Three exits in the slime interaction loop', titleZh: 'slime 交互循环的三个出口',
    subtitle: 'alternative exits, not a check order or one run’s path', subtitleZh: '备选出口，不表示检查顺序或一次运行的路径',
    foot: 'Constructed alternatives; finish=length also truncates, and abort means cancelled.', footZh: '构造备选情形；finish=length 也会截断，abort 表示被取消。',
    legend: 'Orange = TRUNCATED · blue = COMPLETED · red = example', legendZh: '橙 = TRUNCATED · 蓝 = COMPLETED · 红 = 示例',
    compare: true,
    nodes: [
      { title: 'MAX TURNS', titleZh: '最大轮数', result: `turn ${N.AGENT_EXAMPLE_MAX_TURNS} of ${N.AGENT_EXAMPLE_MAX_TURNS}`, resultZh: `第 ${N.AGENT_EXAMPLE_MAX_TURNS} / ${N.AGENT_EXAMPLE_MAX_TURNS} 轮`, body: 'finish after this turn', bodyZh: '本轮结束后停止', tone: 'blue' },
      { title: 'TOKEN BUDGET', titleZh: 'TOKEN 预算', result: `${N.AGENT_EXAMPLE_TOKEN_BUDGET} − ${N.AGENT_RESPONSE_TOKENS} = 0`, resultZh: `${N.AGENT_EXAMPLE_TOKEN_BUDGET} − ${N.AGENT_RESPONSE_TOKENS} = 0`, body: 'no response room left', bodyZh: '没有响应余量', tone: 'orange' },
      { title: 'ENV DONE', titleZh: '环境完成', result: 'done = True', resultZh: 'done = True', body: 'do not append O', bodyZh: '不追加 O', tone: 'blue' },
    ],
    formulas: [
      { en: 'max_turns reached → COMPLETED', zh: '达到 max_turns → COMPLETED' },
      { en: 'remaining token budget ≤ 0 → TRUNCATED', zh: '剩余 token 预算 ≤ 0 → TRUNCATED' },
      { en: 'env done = True → COMPLETED; O is not appended', zh: 'env done = True → COMPLETED；不追加 O' },
      { en: 'TRUNCATED = cut off by a limit · COMPLETED = finished', zh: 'TRUNCATED = 被限制截断 · COMPLETED = 已完成' },
      { en: 'Next: switch to verl’s ToolAgentLoop and its own stop rules', zh: '下一步：改用 verl ToolAgentLoop 及其停止规则' },
    ],
    mobile: {
      title: 'Three exits from the loop', titleZh: '交互循环的三个出口',
      subtitle: 'Alternative exits, not a check order', subtitleZh: '备选出口，不表示检查顺序',
      foot: 'Constructed alternatives; abort means cancelled.', footZh: '构造备选情形；abort 表示被取消。',
      legend: 'Orange = cut off · blue = done · red = example', legendZh: '橙 = 截断 · 蓝 = 完成 · 红 = 示例',
      formulas: [
        { en: 'max_turns reached → COMPLETED', zh: '达到 max_turns → COMPLETED' },
        { en: 'Token budget ≤ 0 → TRUNCATED', zh: 'token 预算 ≤ 0 → TRUNCATED' },
        { en: 'done=True → COMPLETED; O not appended', zh: 'done=True → COMPLETED；不追加 O' },
        { en: 'TRUNCATED = limited · COMPLETED = finished', zh: 'TRUNCATED = 被截断 · COMPLETED = 已完成' },
        { en: 'Next: switch to verl’s own stop rules', zh: '下一步：改用 verl 的停止规则' },
      ],
    },
  }, {
    caption: 'ToolAgentLoop owns the model–tool loop. The server only turns input tokens into action tokens.',
    captionZh: 'ToolAgentLoop 管理模型与工具的循环。server 只把输入 token 变成动作 token。',
    title: 'Separate interaction logic from token generation', titleZh: '把交互管理与 token 生成分开',
    subtitle: 'ToolAgentLoop = owner of model calls, tool calls and stop rules', subtitleZh: 'ToolAgentLoop = 管理模型调用、工具调用和停止规则',
    foot: 'Switching to verl: stops use length, turn limits, no tool call, or tool error.', footZh: '改用 verl：长度、轮数上限、无工具调用或工具错误会停止。',
    legend: 'Blue = ToolAgentLoop · orange = server or environment · red = current', legendZh: '蓝 = ToolAgentLoop · 橙 = server 或环境 · 红 = 当前',
    flow: true,
    nodes: [
      { title: 'TOOLAGENTLOOP', titleZh: 'TOOLAGENTLOOP', result: 'P → server', resultZh: 'P → server', body: 'same request_id u', bodyZh: '同一个 request_id u', tone: 'blue' },
      { title: 'SERVER MANAGER', titleZh: 'SERVER MANAGER', result: 'P → action A', resultZh: 'P → 动作 A', body: 'no tool decisions here', bodyZh: '这里不决定工具调用', tone: 'orange' },
      { title: 'TOOLAGENTLOOP', titleZh: 'TOOLAGENTLOOP', result: 'A has a tool call', resultZh: 'A 含有工具调用', body: 'A gets mask 1', bodyZh: 'A 的 mask 为 1', tone: 'blue' },
      { title: 'TOOL / ENV', titleZh: '工具 / 环境', result: 'reply O', resultZh: '回复 O', body: 'mask not set yet', bodyZh: '此时还没标 mask', tone: 'orange' },
    ],
    formulas: [
      { en: 'u = request_id on every model call', zh: 'u = 每次模型调用的 request_id' },
      { en: 'server.generate(prompt_ids) → response_ids', zh: 'server.generate(prompt_ids) → response_ids' },
      { en: 'ToolAgentLoop parses the action and calls the tool', zh: 'ToolAgentLoop 解析动作并调用工具' },
      { en: 'valid call + O fits + turns left: ToolAgentLoop adds O + mask 0, then repeats', zh: '调用有效、O 有余量且轮数未满：ToolAgentLoop 追加 O 和 mask 0，再循环' },
      { en: 'history: one blocking call can stop continuous batching during a tool wait', zh: '历史动机：一次阻塞调用会在工具等待时卡住 continuous batching' },
      { en: 'moving generation to a server lets other requests use the engine', zh: '把生成放到 server 后，其他请求可以继续使用引擎' },
      { en: 'Next: pack different-length responses for training', zh: '下一步：把不同长度的响应装进训练 batch' },
    ],
    mobile: {
      title: 'Separate loop logic from generation', titleZh: '分开循环管理与 token 生成',
      subtitle: 'ToolAgentLoop owns model and tool calls', subtitleZh: 'ToolAgentLoop 管理模型和工具调用',
      foot: 'Switching to verl; its stop rules differ from slime.', footZh: '改用 verl；它的停止规则与 slime 不同。',
      legend: 'Blue = ToolAgentLoop · orange = server/env', legendZh: '蓝 = ToolAgentLoop · 橙 = server/环境',
      formulas: [
        { en: 'u = request_id on each model call', zh: 'u = 每次模型调用的 request_id' },
        { en: 'generate(prompt_ids) → response_ids', zh: 'generate(prompt_ids) → response_ids' },
        { en: 'ToolAgentLoop parses A and calls the tool', zh: 'ToolAgentLoop 解析 A 并调用工具' },
        { en: 'O fits + turns left: ToolAgentLoop adds mask 0', zh: 'O 有余量且轮数未满：ToolAgentLoop 加 mask 0' },
        { en: 'history: tool waits can block batching', zh: '历史动机：工具等待会卡住 batch' },
        { en: 'server generation lets other requests run', zh: 'server 让其他请求继续生成' },
        { en: 'Next: pack responses for training', zh: '下一步：把响应装进训练 batch' },
      ],
    },
  }, {
    caption: 'Right padding aligns seven-token and twelve-token responses. Padding gets zero response and attention masks.',
    captionZh: '右侧 padding 对齐 7 和 12 个 token 的响应。padding 的两种 mask 都是 0。',
    title: 'Pad responses into one training batch', titleZh: '把响应 padding 成训练 batch',
    subtitle: `configured response_length = ${N.AGENT_CONFIGURED_RESPONSE_LENGTH} · padding aligns empty cells`, subtitleZh: `配置的 response_length = ${N.AGENT_CONFIGURED_RESPONSE_LENGTH} · padding 用来对齐空格`,
    foot: 'Constructed config, not the longest response in this batch. Padding is not real.', footZh: '构造的配置长度，不是本 batch 的最长响应。padding 不是真 token。',
    legend: 'Blue = real data · orange = padding · red = current', legendZh: '蓝 = 真实数据 · 橙 = padding · 红 = 当前',
    compare: true,
    nodes: [
      { title: 'TWO SAMPLES', titleZh: '两个样本', result: 'S1: 12 · S2: 7 + 5', resultZh: 'S1：12 · S2：7 + 5', body: 'right-pad S2 to configured 12', bodyZh: 'S2 右侧补齐到配置的 12 格', tone: 'orange' },
      { title: 'RESPONSE MASK', titleZh: 'RESPONSE MASK', result: 'S2: 1×4, 0×8', resultZh: 'S2：1×4，0×8', body: 'skip O and padding', bodyZh: '跳过 O 和 padding', tone: 'blue' },
      { title: 'RESPONSE ATTENTION MASK', titleZh: '响应 ATTENTION MASK', result: 'S2: 1×7, 0×5', resultZh: 'S2：1×7，0×5', body: 'real responses only', bodyZh: '只保留真实响应', tone: 'blue' },
    ],
    formulas: [
      { en: `S2 response: ${N.AGENT_SHORT_RESPONSE_TOKENS} real + ${N.AGENT_SHORT_PADDING_TOKENS} pad = ${N.AGENT_RESPONSE_TOKENS} cells`, zh: `S2 响应：${N.AGENT_SHORT_RESPONSE_TOKENS} 真实 + ${N.AGENT_SHORT_PADDING_TOKENS} padding = ${N.AGENT_RESPONSE_TOKENS} 格` },
      { en: 'S2 response_mask: 1×4 → 0×3 → 0×5', zh: 'S2 response_mask：1×4 → 0×3 → 0×5' },
      { en: 'S2 attention_mask: 1×7 → 0×5', zh: 'S2 attention_mask：1×7 → 0×5' },
      { en: 'raw padding value = 0 in this constructed example', zh: '本构造例的原始 padding 值 = 0' },
      { en: 'response_mask = raw mask × response attention mask', zh: 'response_mask = 原始 mask × 响应 attention mask' },
      { en: 'Next: what if a response arrives with 13 tokens?', zh: '下一步：如果响应已有 13 个 token 呢？' },
    ],
    mobile: {
      title: 'Pad responses for training', titleZh: '把响应 padding 成训练 batch',
      subtitle: 'configured response_length = 12', subtitleZh: '配置的 response_length = 12',
      foot: 'Constructed config, not the batch maximum.', footZh: '构造的配置长度，不是 batch 最大值。',
      legend: 'Blue = real · orange = padding · red = current', legendZh: '蓝 = 真实 · 橙 = padding · 红 = 当前',
      formulas: [
        { en: 'S2 response: 7 real + 5 pad = 12', zh: 'S2 响应：7 真实 + 5 padding = 12 格' },
        { en: 'response_mask: 1×4 → 0×3 → 0×5', zh: 'response_mask：1×4 → 0×3 → 0×5' },
        { en: 'attention_mask: 1×7 → 0×5', zh: 'attention_mask：1×7 → 0×5' },
        { en: 'raw padding value = 0 in this example', zh: '本例的原始 padding 值 = 0' },
        { en: 'response_mask = raw mask × attention', zh: 'response_mask = 原始 mask × attention' },
        { en: 'Next: a response with 13 tokens', zh: '下一步：13 个 token 的响应' },
      ],
    },
  }, {
    caption: 'The response has 13 tokens, one over the budget. Keep the first 12 tokens and mask values.',
    captionZh: '响应有 13 个 token，超出预算 1 个。保留前 12 个 token 和 mask 值。',
    title: 'Slice an overlong response to fit', titleZh: '把过长响应截到预算内',
    subtitle: 'response_ids[:12] · response_mask[:12] · slice = keep the left prefix', subtitleZh: 'response_ids[:12] · response_mask[:12] · slice = 保留左侧前缀',
    foot: 'Alternative run: C is one extra action token. Slicing happens when the output is built.', footZh: '备选运行：C 是多出的一个动作 token。切片发生在构造输出时。',
    legend: 'Blue = kept IDs · grey = mask values · orange = dropped C · red = current', legendZh: '蓝 = 保留的 ID · 灰 = mask 值 · 橙 = 丢弃的 C · 红 = 当前',
    compare: true,
    nodes: [
      { title: 'LONGER RESPONSE', titleZh: '更长的响应', result: `4 + 3 + 5 + 1 = ${N.AGENT_OVERLONG_RESPONSE_TOKENS}`, resultZh: `4 + 3 + 5 + 1 = ${N.AGENT_OVERLONG_RESPONSE_TOKENS}`, body: 'C pushes the response over 12', bodyZh: 'C 让响应超过 12 格', tone: 'plain' },
      { title: 'SLICE AT 12', titleZh: '在第 12 格切片', result: '[:12] → 12 tokens', resultZh: '[:12] → 12 个 token', body: 'C is outside the kept prefix', bodyZh: 'C 不在保留的前缀里', tone: 'plain' },
      { title: 'FOR TRAINING', titleZh: '交给训练', result: '12 tokens · 12 mask values', resultZh: '12 个 token · 12 个 mask 值', body: 'no padding needed here', bodyZh: '这里不需要 padding', tone: 'plain' },
    ],
    formulas: [
      { en: 'alternative run: A(4) → O(3) → B(5) → C(1)', zh: '备选运行：A(4) → O(3) → B(5) → C(1)' },
      { en: `input: 4 + 3 + 5 + 1 = ${N.AGENT_OVERLONG_RESPONSE_TOKENS} > ${N.AGENT_CONFIGURED_RESPONSE_LENGTH}`, zh: `输入：4 + 3 + 5 + 1 = ${N.AGENT_OVERLONG_RESPONSE_TOKENS} > ${N.AGENT_CONFIGURED_RESPONSE_LENGTH}` },
      { en: 'response_ids = response_ids[:12] → drop C', zh: 'response_ids = response_ids[:12] → 丢弃 C' },
      { en: 'response_mask = response_mask[:12] → 1×4, 0×3, 1×5', zh: 'response_mask = response_mask[:12] → 1×4、0×3、1×5' },
      { en: 'output: 12 = configured response_length from Step 8', zh: '输出：12 = 第 8 步配置的 response_length' },
      { en: 'Next: where does one rollout step wait?', zh: '下一步：一步 rollout 在哪里等待？' },
    ],
    mobile: {
      title: 'Slice the response to 12', titleZh: '把响应截到 12 格',
      subtitle: 'ids[:12] · mask[:12] · keep the left prefix', subtitleZh: 'ids[:12] · mask[:12] · 保留左侧前缀',
      foot: 'Alternative run: C extra · output slices both', footZh: '备选运行：C 是多出的。构造输出时切两个数组。',
      legend: 'Blue = kept IDs · grey = mask · orange = dropped C', legendZh: '蓝 = 保留 ID · 灰 = mask · 橙 = 丢弃 C',
      formulas: [
        { en: 'response_length = 12 · input = 13', zh: 'response_length = 12 · 输入 = 13' },
        { en: 'ids[:12] + mask[:12] → drop C · no pad', zh: 'ids[:12] + mask[:12] → 丢弃 C · 无补格' },
        { en: 'Next: where does the rollout step wait?', zh: '下一步：rollout 步在哪里等待？' },
      ],
    },
  }];
  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  let phone = $state(false);
  let reduceMotion = $state(false);
  const motion = (ms: number) => reduceMotion ? 0 : ms;
  onMount(() => {
    const query = window.matchMedia('(max-width: 600px)');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => (phone = query.matches);
    const updateMotion = () => (reduceMotion = motion.matches);
    update();
    updateMotion();
    query.addEventListener('change', update);
    motion.addEventListener('change', updateMotion);
    return () => {
      query.removeEventListener('change', update);
      motion.removeEventListener('change', updateMotion);
    };
  });
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const s = step;
    phase = 0;
    const count = steps[s].nodes.length + 1;
    if (reduceMotion) { phase = count - 1; return; }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      timers.length = 0;
      phase = 0;
      for (let i = 1; i < count; i++) timers.push(setTimeout(() => (phase = i), i * 1400));
      const ms = count * 1400 + 4500;
      timers.push(setTimeout(run, ms));
      nextLap(ms);
    };
    run();
    return () => timers.forEach(clearTimeout);
  });
  const cur = $derived(steps[step]);
  const W = $derived(phone ? 300 : 720);
  const start = 80;
  const phoneStride = 136;
  const mobileNodes = $derived(step === 8 ? cur.nodes.slice(0, 2) : cur.nodes);
  const mobileStart = $derived(step === 8 ? 60 : start);
  const mobileStride = $derived(step === 8 ? 88 : phoneStride);
  const formulas = $derived(phone && cur.mobile?.formulas ? cur.mobile.formulas : cur.formulas);
  const formulaStart = 315;
  const phoneFormulaStart = $derived(step === 8 ? mobileStart + mobileNodes.length * mobileStride + 5 : start + cur.nodes.length * phoneStride + 10);
  const legendY = $derived(phone ? phoneFormulaStart + (formulas.length - 1) * (step === 8 ? 18 : 27) + (step === 8 ? 18 : 30) : formulaStart + (cur.formulas.length - 1) * 29 + 45);
  const H = $derived(phone ? legendY + (step === 8 ? 25 : 55) : Math.max(500, legendY + 55));
  const nodeW = (count: number) => count === 2 ? 260 : count === 3 ? 200 : 155;
  const nodeX = (i: number, count: number) => count === 2 ? 65 + i * 330 : count === 3 ? 35 + i * 225 : 25 + i * 175;
  const shown = (i: number) => cur.compare || i <= phase;
  const isCurrentCard = (i: number) => step === 7 ? (phase <= 1 ? i === 0 : phase === i + 1) : phase === i;
  const resultFor = (i: number) => {
    if (step === 6 && i === 0) return t(phase >= 4 ? 'P+A+O → server' : 'P → server', phase >= 4 ? 'P+A+O → server' : 'P → server');
    if (step === 8 && i === 1) {
      if (phone && phase >= 3) return t('12 IDs + mask · no pad', '12 ID + mask · 无补格');
      return t(phase >= 2 ? '[:12] → 12 tokens' : '13 tokens + 13 mask values', phase >= 2 ? '[:12] → 12 个 token' : '13 个 token + 13 个 mask 值');
    }
    return t(cur.nodes[i].result, cur.nodes[i].resultZh);
  };
  const aria = $derived([
    $lang === 'zh' ? cur.captionZh : cur.caption,
    phone ? t(cur.mobile?.subtitle ?? cur.subtitle, cur.mobile?.subtitleZh ?? cur.subtitleZh) : t(cur.subtitle, cur.subtitleZh),
    ...cur.nodes.map((node) => `${t(node.title, node.titleZh)}: ${t(node.result, node.resultZh)}. ${t(node.body, node.bodyZh)}`),
    ...formulas.map((line) => t(line.en, line.zh)),
    phone ? t(cur.mobile?.foot ?? cur.foot, cur.mobile?.footZh ?? cur.footZh) : t(cur.foot, cur.footZh),
  ].join(' '));
</script>

{#snippet tokenStrip(x: number, y: number, w: number, items: Cell[])}
  {@const gap = 2}
  {@const cw = Math.min(18, (w - gap * (items.length - 1)) / items.length)}
  {@const sx = x + (w - (cw * items.length + gap * (items.length - 1))) / 2}
  {#each items as item, j (j)}
    <g data-cell={item.label} data-tone={item.tone} in:fly={{ y: -5, duration: motion(300), delay: motion(j * 25) }} out:fade={{ duration: motion(120) }}>
      <rect x={sx + j * (cw + gap)} {y} width={cw} height="18" rx="3" fill={fill(item.tone)} stroke={stroke(item.tone)} stroke-dasharray={item.dashed ? '3 2' : '0'} />
      {#if cw >= 11 && item.label}<text x={sx + j * (cw + gap) + cw / 2} y={y + 13} text-anchor="middle" class="celltext">{item.label}</text>{/if}
    </g>
  {/each}
{/snippet}

{#snippet tensorRows(x: number, y: number, w: number, count: number, tone: Tone, pitch = 12, height = 8)}
  <g in:fly={{ y: -6, duration: motion(350) }} out:fade={{ duration: motion(120) }}>
    {#each Array(count) as _, j}
      <rect data-row={j} {x} y={y + j * pitch} width={w} {height} rx="3" fill={fill(tone)} stroke={stroke(tone)} />
    {/each}
  </g>
{/snippet}

{#snippet statusPill(x: number, y: number, w: number, label: string, tone: Tone)}
  <g data-status={label} in:fly={{ y: -6, duration: motion(350) }} out:fade={{ duration: motion(120) }}>
    <rect {x} {y} width={w} height="26" rx="7" fill={fill(tone)} stroke={stroke(tone)} stroke-width="2" />
    <text x={x + w / 2} y={y + 18} text-anchor="middle" class="small strong">{label}</text>
  </g>
{/snippet}

{#snippet imageIcon(x: number, y: number, label: string)}
  <g data-image={label} in:fly={{ y: -6, duration: motion(350) }} out:fade={{ duration: motion(120) }}>
    <rect {x} {y} width="44" height="28" rx="5" fill="var(--gen-soft)" stroke="var(--gen)" />
    <circle cx={x + 12} cy={y + 9} r="3" fill="var(--gen)" />
    <path d={`M${x + 5} ${y + 23} L${x + 17} ${y + 13} L${x + 25} ${y + 19} L${x + 32} ${y + 14} L${x + 39} ${y + 23}`} fill="none" stroke="var(--gen)" stroke-width="2" />
    <text x={x + 22} y={y + 42} text-anchor="middle" class="tiny">{label}</text>
  </g>
{/snippet}

{#snippet mechanism(i: number, x: number, y: number, w: number)}
  <g data-mechanism={step + 1} data-node={i}>
  {#if step === 0}
    {#if i === 0}
      {@render tokenStrip(x + 10, y + 67, w - 20, [...tokenCells('P', N.AGENT_PROMPT_TOKENS), ...tokenCells('?', N.AGENT_CONTEXT_BEFORE_SECOND_TOKENS, 'orange', true)])}
    {:else}
      {@const all = [...tokenCells('P', N.AGENT_PROMPT_TOKENS), ...tokenCells('A', N.AGENT_FIRST_ACTION_TOKENS), ...tokenCells('O', N.AGENT_OBSERVATION_TOKENS), ...tokenCells('B', N.AGENT_SECOND_ACTION_TOKENS)]}
      {@const visible = phase === 0 ? N.AGENT_PROMPT_TOKENS : phase === 1 ? N.AGENT_SECOND_CALL_INPUT_TOKENS : all.length}
      {@render tokenStrip(x + 10, y + 67, w - 20, all.slice(0, visible))}
    {/if}
  {:else if step === 1}
    {#if i === 0}
      {@render tokenStrip(x + 12, y + 58, w - 24, [...tokenCells('A', N.AGENT_FIRST_ACTION_TOKENS, 'blue'), ...tokenCells('B', N.AGENT_SECOND_ACTION_TOKENS, 'blue')])}
      {@render tokenStrip(x + 12, y + 82, w - 24, tokenCells('1', N.AGENT_MODEL_ACTION_TOKENS, 'blue'))}
    {:else if i === 1}
      {@render tokenStrip(x + 12, y + 58, w - 24, tokenCells('O', N.AGENT_OBSERVATION_TOKENS, 'orange'))}
      {#if phase >= 1}{@render tokenStrip(x + 12, y + 82, w - 24, tokenCells('0', N.AGENT_OBSERVATION_TOKENS, 'orange'))}{/if}
    {:else if phase >= 2}
      {@render tokenStrip(x + 10, y + 67, w - 20, [...tokenCells('1', N.AGENT_FIRST_ACTION_TOKENS, 'blue'), ...tokenCells('0', N.AGENT_OBSERVATION_TOKENS, 'orange'), ...tokenCells('1', N.AGENT_SECOND_ACTION_TOKENS, 'blue')])}
    {/if}
  {:else if step === 2}
    {#if i === 0}
      {@render tokenStrip(x + 12, y + 67, w - 24, tokenCells('', N.AGENT_DUMMY_PREFIX_TOKENS, 'orange'))}
    {:else if i === 1}
      {@render tokenStrip(x + 12, y + 67, w - 24, [...tokenCells('', N.AGENT_DUMMY_PREFIX_TOKENS, 'orange'), ...tokenCells('Δ', N.AGENT_OBSERVATION_TOKENS, 'blue')])}
    {:else if phase >= 2}
      {@render tokenStrip(x + 12, y + 67, w - 24, tokenCells('Δ', N.AGENT_OBSERVATION_TOKENS, 'blue'))}
    {/if}
  {:else if step === 3}
    {#if i === 0}
      {@render imageIcon(x + w / 2 - 22, y + 58, 'O')}
    {:else if i === 1 && phase >= 1}
      {@render imageIcon(x + w / 2 - 53, y + 58, 'initial')}
      {@render imageIcon(x + w / 2 + 9, y + 58, 'O')}
    {:else if i === 2 && phase >= 2}
      {#each ['D0', 'D1'] as label, j}
        <g data-bundle={label} in:fly={{ y: -6, duration: motion(350), delay: motion(j * 100) }} out:fade={{ duration: motion(120) }}>
          <rect x={x + w / 2 - 55 + j * 62} y={y + 62} width="48" height="28" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={x + w / 2 - 31 + j * 62} y={y + 81} text-anchor="middle" class="celltext">{label}</text>
        </g>
      {/each}
    {/if}
  {:else if step === 4}
    {@const rowY = y + (phone ? 50 : 58)}
    {@const pitch = phone ? 8 : 12}
    {@const rowHeight = phone ? 6 : 8}
    {#if i < 2}
      {@render tensorRows(x + 25, rowY, w - 50, N.AGENT_INITIAL_TENSOR_ROWS, 'orange', pitch, rowHeight)}
      {@render tensorRows(x + 25, rowY + 2 * pitch, w - 50, N.AGENT_OBSERVATION_TENSOR_ROWS, 'orange', pitch, rowHeight)}
      {#if phase >= i + 1}
        {@render tensorRows(x + 25, rowY + 3 * pitch, w - 50, N.AGENT_MERGED_TENSOR_ROWS, 'blue', pitch, rowHeight)}
      {/if}
    {:else if phase >= 3}
      {@render tensorRows(x + 25, rowY, w - 50, N.AGENT_INITIAL_TENSOR_ROWS, 'orange', pitch, rowHeight)}
      {@render tensorRows(x + 25, rowY + 2 * pitch, w - 50, N.AGENT_OBSERVATION_TENSOR_ROWS, 'orange', pitch, rowHeight)}
      {@render tensorRows(x + 25, rowY + 3 * pitch, w - 50, N.AGENT_MERGED_TENSOR_ROWS, 'blue', pitch, rowHeight)}
    {/if}
  {:else if step === 5}
    {#if i === 0}
      {@render statusPill(x + 22, y + 63, w - 44, 'COMPLETED', 'blue')}
    {:else if i === 1 && phase >= 1}
      {@render statusPill(x + 22, y + 63, w - 44, 'TRUNCATED', 'orange')}
    {:else if i === 2 && phase >= 2}
      {@render statusPill(x + 22, y + 63, w - 44, 'COMPLETED', 'blue')}
    {/if}
  {:else if step === 6}
    {#if i === 0}
      {@const all = [...tokenCells('P', N.AGENT_PROMPT_TOKENS), ...tokenCells('A', N.AGENT_FIRST_ACTION_TOKENS), ...tokenCells('O', N.AGENT_OBSERVATION_TOKENS)]}
      {@render tokenStrip(x + 10, y + 67, w - 20, phase >= 4 ? all : all.slice(0, N.AGENT_PROMPT_TOKENS))}
    {:else if i === 1 && phase >= 1}
      {@render tokenStrip(x + 12, y + 67, w - 24, tokenCells('A', N.AGENT_FIRST_ACTION_TOKENS))}
    {:else if i === 2 && phase >= 2}
      {@render tokenStrip(x + 12, y + 67, w - 24, tokenCells('1', N.AGENT_FIRST_ACTION_TOKENS, 'blue'))}
    {:else if i === 3 && phase >= 3}
      {@render tokenStrip(x + 12, y + 67, w - 24, tokenCells('O', N.AGENT_OBSERVATION_TOKENS, 'orange'))}
    {/if}
  {:else if step === 7}
    {#if i === 0}
      <text x={x + 10} y={y + 72} class="tiny">S1</text>
      {@render tokenStrip(x + 26, y + 58, w - 36, tokenCells('', N.AGENT_RESPONSE_TOKENS, 'blue'))}
      <text x={x + 10} y={y + 98} class="tiny">S2</text>
      {@const real = [...tokenCells('A', N.AGENT_FIRST_ACTION_TOKENS, 'blue'), ...tokenCells('O', N.AGENT_OBSERVATION_TOKENS, 'blue')]}
      {@render tokenStrip(x + 26, y + 84, w - 36, phase >= 1 ? [...real, ...tokenCells('', N.AGENT_SHORT_PADDING_TOKENS, 'orange')] : real)}
    {:else if i === 1 && phase >= 2}
      {@render tokenStrip(x + 10, y + 67, w - 20, [...tokenCells('1', N.AGENT_FIRST_ACTION_TOKENS, 'blue'), ...tokenCells('0', N.AGENT_OBSERVATION_TOKENS, 'blue'), ...tokenCells('0', N.AGENT_SHORT_PADDING_TOKENS, 'orange')])}
    {:else if i === 2 && phase >= 3}
      {@render tokenStrip(x + 10, y + 67, w - 20, [...tokenCells('1', N.AGENT_SHORT_RESPONSE_TOKENS, 'blue'), ...tokenCells('0', N.AGENT_SHORT_PADDING_TOKENS, 'orange')])}
    {/if}
  {:else if step === 8}
    {#if i < 2}
      {@const response = [...tokenCells('A', N.AGENT_FIRST_ACTION_TOKENS, 'blue'), ...tokenCells('O', N.AGENT_OBSERVATION_TOKENS, 'blue'), ...tokenCells('B', N.AGENT_SECOND_ACTION_TOKENS, 'blue'), ...tokenCells('C', N.AGENT_EXTRA_ACTION_TOKENS, 'orange', true)]}
      {@const mask = [...tokenCells('1', N.AGENT_FIRST_ACTION_TOKENS), ...tokenCells('0', N.AGENT_OBSERVATION_TOKENS), ...tokenCells('1', N.AGENT_SECOND_ACTION_TOKENS), ...tokenCells('1', N.AGENT_EXTRA_ACTION_TOKENS, 'orange', true)]}
      {#if i === 0 || phase >= 1}
        {#if phone}
          <text x={x + 4} y={y + 48} class="tiny">ids</text>
          <text x={x + 4} y={y + 66} class="tiny">mask</text>
          {@render tokenStrip(x + 34, y + 35, w - 44, i === 1 && phase >= 2 ? response.slice(0, N.AGENT_CONFIGURED_RESPONSE_LENGTH) : response)}
          {@render tokenStrip(x + 34, y + 53, w - 44, i === 1 && phase >= 2 ? mask.slice(0, N.AGENT_CONFIGURED_RESPONSE_LENGTH) : mask)}
        {:else}
          <text x={x + 10} y={y + 59} class="tiny">response_ids</text>
          <text x={x + 10} y={y + 90} class="tiny">response_mask</text>
          {@render tokenStrip(x + 10, y + 63, w - 20, i === 1 && phase >= 2 ? response.slice(0, N.AGENT_CONFIGURED_RESPONSE_LENGTH) : response)}
          {@render tokenStrip(x + 10, y + 94, w - 20, i === 1 && phase >= 2 ? mask.slice(0, N.AGENT_CONFIGURED_RESPONSE_LENGTH) : mask)}
        {/if}
      {/if}
    {:else if phase >= 3}
      <text x={x + 10} y={y + 59} class="tiny">response_ids</text>
      <text x={x + 10} y={y + 90} class="tiny">response_mask</text>
      {@render tokenStrip(x + 10, y + 63, w - 20, [...tokenCells('A', N.AGENT_FIRST_ACTION_TOKENS, 'blue'), ...tokenCells('O', N.AGENT_OBSERVATION_TOKENS, 'blue'), ...tokenCells('B', N.AGENT_SECOND_ACTION_TOKENS, 'blue')])}
      {@render tokenStrip(x + 10, y + 94, w - 20, [...tokenCells('1', N.AGENT_FIRST_ACTION_TOKENS), ...tokenCells('0', N.AGENT_OBSERVATION_TOKENS), ...tokenCells('1', N.AGENT_SECOND_ACTION_TOKENS)])}
    {/if}
  {/if}
  </g>
{/snippet}

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.nodes.length}>
  <div class="canvas">
    <svg class:history-step={step === 6} class:slice-step={step === 8} viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={aria}>
      <defs><marker id="agent-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--line)" /></marker></defs>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} label={step === 5 ? t('loops · red = example', '循环 · 红 = 示例') : t('loops · red = current', '循环 · 红 = 当前')} />{/if}
      <text x={phone ? 18 : 36} y="30" class="title">{phone ? t(cur.mobile?.title ?? cur.title, cur.mobile?.titleZh ?? cur.titleZh) : t(cur.title, cur.titleZh)}</text>
      <text x={phone ? 18 : 36} y="55" class="label">{phone ? t(cur.mobile?.subtitle ?? cur.subtitle, cur.mobile?.subtitleZh ?? cur.subtitleZh) : t(cur.subtitle, cur.subtitleZh)}</text>
      {#if !phone && step === 3}
        {#if phase >= 1}<path data-fork="rollout" d="M135 105 V84 H360 V105" fill="none" stroke="var(--accent)" stroke-width="2" marker-end="url(#agent-arrow)" transition:fade={{ duration: motion(300) }} />{/if}
        {#if phase >= 2}<path data-fork="training" d="M135 105 V84 H585 V105" fill="none" stroke="var(--accent)" stroke-width="2" marker-end="url(#agent-arrow)" transition:fade={{ duration: motion(300) }} />{/if}
      {/if}
      {#if !phone && step === 6 && phase >= 4}
        <path data-return="next-call" d="M627 105 V86 H103 V105" fill="none" stroke="var(--accent)" stroke-width="2" marker-end="url(#agent-arrow)" transition:fade={{ duration: motion(300) }} />
        <text x="360" y="76" text-anchor="middle" class="small" transition:fade={{ duration: motion(300) }}>{t('ToolAgentLoop adds mask 0', 'ToolAgentLoop 加 mask 0')}</text>
      {/if}
      {#if phone}
        {#if step === 3}
          {#if phase >= 1}<path data-fork="rollout" d="M150 200 V212" fill="none" stroke="var(--accent)" stroke-width="2" marker-end="url(#agent-arrow)" transition:fade={{ duration: motion(300) }} />{/if}
          {#if phase >= 2}<path data-fork="training" d="M275 140 H288 V352 H275" fill="none" stroke="var(--accent)" stroke-width="2" marker-end="url(#agent-arrow)" transition:fade={{ duration: motion(300) }} />{/if}
        {/if}
        {#if step === 6 && phase >= 4}<path data-return="next-call" d="M25 548 H10 V140 H25" fill="none" stroke="var(--accent)" stroke-width="2" marker-end="url(#agent-arrow)" transition:fade={{ duration: motion(300) }} />{/if}
        {#each mobileNodes as node, i}
          {@const y = mobileStart + i * mobileStride}
          <g data-card={i} opacity={shown(i) ? 1 : 0.3} class="reveal">
            <rect x="25" y={y} width="250" height={step === 8 ? 78 : 120} rx="11" fill={fill(node.tone)} stroke={isCurrentCard(i) ? 'var(--eos)' : stroke(node.tone)} stroke-width={isCurrentCard(i) ? 3 : 1} stroke-dasharray={node.dashed ? '5 4' : '0'} />
            <text x="150" y={y + (step === 8 ? 13 : 20)} text-anchor="middle" class={node.title === 'RESPONSE ATTENTION MASK' || step === 8 ? 'tiny strong' : 'small strong'}>{step === 8 && i === 1 ? t('SLICE → TRAINING', '切片 → 训练') : t(node.title, node.titleZh)}</text>
            <text x="150" y={y + (step === 8 ? 31 : 43)} text-anchor="middle" class="result">{resultFor(i)}</text>
            {@render mechanism(i, 25, y, 250)}
            {#if step !== 8}<text x="150" y={y + 114} text-anchor="middle" class="small">{t(node.body, node.bodyZh)}</text>{/if}
            {#if cur.flow && i < mobileNodes.length - 1}<line x1="150" y1={y + 120} x2="150" y2={y + 132} stroke="var(--line)" stroke-width="2.5" marker-end="url(#agent-arrow)" />{/if}
          </g>
        {/each}
        {#each formulas as line, i}<text x="150" y={phoneFormulaStart + i * (step === 8 ? 18 : 27)} text-anchor="middle" class={i === 0 ? 'result' : 'small'}>{t(line.en, line.zh)}</text>{/each}
        <text x="150" y={legendY} text-anchor="middle" class="small">{t(cur.mobile?.legend ?? cur.legend, cur.mobile?.legendZh ?? cur.legendZh)}</text>
      {:else}
        {#each cur.nodes as node, i}
          {@const w = nodeW(cur.nodes.length)}
          {@const x = nodeX(i, cur.nodes.length)}
          <g data-card={i} opacity={shown(i) ? 1 : 0.3} class="reveal">
            <rect x={x} y="105" width={w} height="160" rx="12" fill={fill(node.tone)} stroke={isCurrentCard(i) ? 'var(--eos)' : stroke(node.tone)} stroke-width={isCurrentCard(i) ? 3 : 1} stroke-dasharray={node.dashed ? '5 4' : '0'} />
            <text x={x + w / 2} y="129" text-anchor="middle" class={node.title === 'RESPONSE ATTENTION MASK' ? 'tiny strong' : 'small strong'}>{t(node.title, node.titleZh)}</text>
            <text x={x + w / 2} y={step === 8 ? 150 : 155} text-anchor="middle" class="result">{resultFor(i)}</text>
            {@render mechanism(i, x, 105, w)}
            <text x={x + w / 2} y="250" text-anchor="middle" class="small">{t(node.body, node.bodyZh)}</text>
            {#if cur.flow && i < cur.nodes.length - 1}<line x1={x + w} y1="185" x2={nodeX(i + 1, cur.nodes.length)} y2="185" stroke="var(--line)" stroke-width="2.5" marker-end="url(#agent-arrow)" />{/if}
          </g>
        {/each}
        {#each cur.formulas as line, i}<text x="360" y={formulaStart + i * 29} text-anchor="middle" class={i === 0 ? 'result' : 'small'}>{t(line.en, line.zh)}</text>{/each}
        <text x="360" y={H - 55} text-anchor="middle" class="small">{t(cur.legend, cur.legendZh)}</text>
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t(cur.mobile?.foot ?? cur.foot, cur.mobile?.footZh ?? cur.footZh) : t(cur.foot, cur.footZh)}</text>
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh} deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .label, .small { font-size: 13px; fill: var(--fg); }
  .tiny { font-size: 11px; fill: var(--fg); }
  .celltext { font-family: var(--mono); font-size: 10px; font-weight: 650; fill: var(--fg); pointer-events: none; }
  .strong { font-weight: 650; }
  .result { font-family: var(--mono); font-size: 14px; font-weight: 650; fill: var(--fg); }
  .history-step .celltext, .history-step .footnote { font-size: 12px; }
  .slice-step .celltext { font-size: 11px; }
  .reveal { transition: opacity 450ms; }
  @media (max-width: 600px) { .title { font-size: 16px; } .label, .small { font-size: 12px; } .tiny { font-size: 10px; } .result { font-size: 12px; } .history-step .celltext { font-size: 10px; } .history-step .footnote { font-size: 11px; } }
  @media (prefers-reduced-motion: reduce) { .reveal { transition: none; } }
</style>
