<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    TENSOR_PATH_AMPERE_CD_LANE, TENSOR_PATH_AMPERE_EXAMPLE_COLUMNS,
    TENSOR_PATH_AMPERE_EXAMPLE_COORDINATES, TENSOR_PATH_AMPERE_EXAMPLE_GROUP,
    TENSOR_PATH_AMPERE_EXAMPLE_LANE, TENSOR_PATH_AMPERE_EXAMPLE_POSITION,
    TENSOR_PATH_AMPERE_EXAMPLE_ROWS, TENSOR_PATH_AMPERE_GROUP_COUNT,
    TENSOR_PATH_AMPERE_GROUP_SIZE, TENSOR_PATH_AMPERE_LANES,
    TENSOR_PATH_AMPERE_LOCAL_ROWS, TENSOR_PATH_AMPERE_OUTPUT_COLUMNS,
    TENSOR_PATH_AMPERE_OUTPUT_ROWS, TENSOR_PATH_AMPERE_OUTPUT_VALUES,
    TENSOR_PATH_AMPERE_VALUES_PER_LANE, TENSOR_PATH_GENERATION_COUNT,
    TENSOR_PATH_AMPERE_A_EXAMPLE_REGISTERS, TENSOR_PATH_AMPERE_B_EXAMPLE_REGISTERS,
    TENSOR_PATH_AMPERE_A_EXAMPLE_COORDINATES, TENSOR_PATH_AMPERE_B_EXAMPLE_COORDINATES,
    TENSOR_PATH_LDMATRIX_X1_ADDRESS_ROW, TENSOR_PATH_LDMATRIX_X1_VALUE_ROW,
    TENSOR_PATH_LDMATRIX_X1_VALUE_COLUMNS, TENSOR_PATH_A0, TENSOR_PATH_B0,
    TENSOR_PATH_C0, TENSOR_PATH_D0,
    TENSOR_PATH_HOPPER_DESCRIPTOR_BITS, TENSOR_PATH_HOPPER_ADDRESS_UNIT_BYTES,
    TENSOR_PATH_HOPPER_GROUP_ROWS, TENSOR_PATH_HOPPER_ROW_BYTES, TENSOR_PATH_HOPPER_GROUP_BYTES,
    TENSOR_PATH_HOPPER_START_TEXT, TENSOR_PATH_HOPPER_LDO, TENSOR_PATH_HOPPER_SDO,
    TENSOR_PATH_HOPPER_BASE_OFFSET, TENSOR_PATH_HOPPER_SWIZZLE_BYTES,
    TENSOR_PATH_HOPPER_NEXT_GROUP_TEXT, TENSOR_PATH_HOPPER_TMA_ROW,
    TENSOR_PATH_HOPPER_TMA_LOGICAL_CHUNK, TENSOR_PATH_HOPPER_TMA_SLOT,
    TENSOR_PATH_HOPPER_MISMATCH_SLOT, TENSOR_PATH_HOPPER_MISMATCH_CHUNK,
    TENSOR_PATH_HOPPER_MISMATCH_B0, TENSOR_PATH_HOPPER_MISMATCH_D0,
    WGMMA_WARPGROUP_WARPS, WGMMA_WARP_THREADS, WGMMA_WARPGROUP_THREADS,
    TENSOR_PATH_BLACKWELL_MMA_WAITS, TENSOR_PATH_BLACKWELL_LOAD_WAITS,
    TENSOR_PATH_BLACKWELL_WAIT_COUNT,
    TENSOR_PATH_SFA0, TENSOR_PATH_SFB0, TENSOR_PATH_SCALED_A0,
    TENSOR_PATH_SCALED_B0, TENSOR_PATH_SCALED_D0,
  } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  type Localized = { en: string; phoneEn: string; zh: string; phoneZh: string };
  const actions: Localized[] = [
    {
      en: 'One equation and one numeric record come first.',
      phoneEn: `A0=${TENSOR_PATH_A0} · B0=${TENSOR_PATH_B0} · C0=${TENSOR_PATH_C0}`,
      zh: '先看一个公式和同一组数。',
      phoneZh: `A0=${TENSOR_PATH_A0} · B0=${TENSOR_PATH_B0} · C0=${TENSOR_PATH_C0}`,
    },
    {
      en: `Ampere reads A0=${TENSOR_PATH_A0}, B0=${TENSOR_PATH_B0} and C0=${TENSOR_PATH_C0} from registers.`,
      phoneEn: 'Ampere: A0,B0,C0 ← registers',
      zh: `Ampere 从 register 读取 A0=${TENSOR_PATH_A0}、B0=${TENSOR_PATH_B0}、C0=${TENSOR_PATH_C0}。`,
      phoneZh: 'Ampere：A0、B0、C0 ← register',
    },
    {
      en: `mma.sync computes ${TENSOR_PATH_A0} × ${TENSOR_PATH_B0} + ${TENSOR_PATH_C0} = ${TENSOR_PATH_D0}, then writes D0=${TENSOR_PATH_D0} to registers.`,
      phoneEn: `mma.sync: D0=${TENSOR_PATH_D0} → registers`,
      zh: `mma.sync 算出 ${TENSOR_PATH_A0} × ${TENSOR_PATH_B0} + ${TENSOR_PATH_C0} = ${TENSOR_PATH_D0}，把 D0=${TENSOR_PATH_D0} 写回 register。`,
      phoneZh: `mma.sync：D0=${TENSOR_PATH_D0} → register`,
    },
    {
      en: 'Hopper reads B0 from SMEM, A0 from registers or SMEM, and C0 from registers.',
      phoneEn: 'Hopper: B0 ← SMEM · C0 ← registers',
      zh: 'Hopper 从 SMEM 读取 B0，A0 可来自 register 或 SMEM，C0 来自 register。',
      phoneZh: 'Hopper：B0 ← SMEM · C0 ← register',
    },
    {
      en: `wgmma.mma_async computes the same D0=${TENSOR_PATH_D0} and keeps it in registers.`,
      phoneEn: `wgmma: D0=${TENSOR_PATH_D0} → registers`,
      zh: `wgmma.mma_async 算出同一个 D0=${TENSOR_PATH_D0}，并把它留在 register。`,
      phoneZh: `wgmma：D0=${TENSOR_PATH_D0} → register`,
    },
    {
      en: 'Blackwell reads A0 and B0 from SMEM, and C0 from TMEM.',
      phoneEn: 'Blackwell: A0+B0 ← SMEM · C0 ← TMEM',
      zh: 'Blackwell 从 SMEM 读取 A0、B0，从 TMEM 读取 C0。',
      phoneZh: 'Blackwell：A0+B0 ← SMEM · C0 ← TMEM',
    },
    {
      en: `tcgen05.mma computes the same D0=${TENSOR_PATH_D0} and writes it to TMEM.`,
      phoneEn: `tcgen05.mma: D0=${TENSOR_PATH_D0} → TMEM`,
      zh: `tcgen05.mma 算出同一个 D0=${TENSOR_PATH_D0}，并把它写入 TMEM。`,
      phoneZh: `tcgen05.mma：D0=${TENSOR_PATH_D0} → TMEM`,
    },
    {
      en: `tcgen05.ld moves D0=${TENSOR_PATH_D0} from TMEM to registers for output.`,
      phoneEn: `tcgen05.ld: D0=${TENSOR_PATH_D0} → registers`,
      zh: `tcgen05.ld 把 D0=${TENSOR_PATH_D0} 从 TMEM 装入 register，交给输出处理。`,
      phoneZh: `tcgen05.ld：D0=${TENSOR_PATH_D0} → register`,
    },
    {
      en: `Next: on Ampere, which lane owns each of the ${TENSOR_PATH_AMPERE_OUTPUT_VALUES} result values?`,
      phoneEn: `Next: which lane owns each of ${TENSOR_PATH_AMPERE_OUTPUT_VALUES} results?`,
      zh: `下一步：Ampere 的 ${TENSOR_PATH_AMPERE_OUTPUT_VALUES} 个结果值分别属于哪个 lane？`,
      phoneZh: `下一步：${TENSOR_PATH_AMPERE_OUTPUT_VALUES} 个结果各属哪个 lane？`,
    },
  ];
  const fragmentActions: Localized[] = [
    {
      en: `Each grid number names the lane that owns that C/D value.`,
      phoneEn: 'grid number = owner lane',
      zh: '每个格子里的数字，就是持有这个 C/D 值的 lane。',
      phoneZh: '格中数字 = 持有该值的 lane',
    },
    {
      en: `Group lane ${TENSOR_PATH_AMPERE_EXAMPLE_LANE}: ${TENSOR_PATH_AMPERE_EXAMPLE_LANE} // ${TENSOR_PATH_AMPERE_GROUP_SIZE} = ${TENSOR_PATH_AMPERE_EXAMPLE_GROUP}, so group ${TENSOR_PATH_AMPERE_EXAMPLE_GROUP} owns rows ${TENSOR_PATH_AMPERE_EXAMPLE_ROWS.join(' and ')}.`,
      phoneEn: `${TENSOR_PATH_AMPERE_EXAMPLE_LANE} // ${TENSOR_PATH_AMPERE_GROUP_SIZE} = ${TENSOR_PATH_AMPERE_EXAMPLE_GROUP} → rows ${TENSOR_PATH_AMPERE_EXAMPLE_ROWS.join(', ')}`,
      zh: `给 lane ${TENSOR_PATH_AMPERE_EXAMPLE_LANE} 分组：${TENSOR_PATH_AMPERE_EXAMPLE_LANE} // ${TENSOR_PATH_AMPERE_GROUP_SIZE} = ${TENSOR_PATH_AMPERE_EXAMPLE_GROUP}，所以第 ${TENSOR_PATH_AMPERE_EXAMPLE_GROUP} 组持有第 ${TENSOR_PATH_AMPERE_EXAMPLE_ROWS.join('、')} 行。`,
      phoneZh: `${TENSOR_PATH_AMPERE_EXAMPLE_LANE} // ${TENSOR_PATH_AMPERE_GROUP_SIZE} = ${TENSOR_PATH_AMPERE_EXAMPLE_GROUP} → 第 ${TENSOR_PATH_AMPERE_EXAMPLE_ROWS.join('、')} 行`,
    },
    {
      en: `Find its position: ${TENSOR_PATH_AMPERE_EXAMPLE_LANE} % ${TENSOR_PATH_AMPERE_GROUP_SIZE} = ${TENSOR_PATH_AMPERE_EXAMPLE_POSITION}, so position ${TENSOR_PATH_AMPERE_EXAMPLE_POSITION} owns columns ${TENSOR_PATH_AMPERE_EXAMPLE_COLUMNS.join(' and ')}.`,
      phoneEn: `${TENSOR_PATH_AMPERE_EXAMPLE_LANE} % ${TENSOR_PATH_AMPERE_GROUP_SIZE} = ${TENSOR_PATH_AMPERE_EXAMPLE_POSITION} → columns ${TENSOR_PATH_AMPERE_EXAMPLE_COLUMNS.join(', ')}`,
      zh: `找组内位置：${TENSOR_PATH_AMPERE_EXAMPLE_LANE} % ${TENSOR_PATH_AMPERE_GROUP_SIZE} = ${TENSOR_PATH_AMPERE_EXAMPLE_POSITION}，所以位置 ${TENSOR_PATH_AMPERE_EXAMPLE_POSITION} 持有第 ${TENSOR_PATH_AMPERE_EXAMPLE_COLUMNS.join('、')} 列。`,
      phoneZh: `${TENSOR_PATH_AMPERE_EXAMPLE_LANE} % ${TENSOR_PATH_AMPERE_GROUP_SIZE} = ${TENSOR_PATH_AMPERE_EXAMPLE_POSITION} → 第 ${TENSOR_PATH_AMPERE_EXAMPLE_COLUMNS.join('、')} 列`,
    },
    {
      en: `The row and column rules meet at lane ${TENSOR_PATH_AMPERE_EXAMPLE_LANE}'s four coordinates.`,
      phoneEn: `rows + columns → lane ${TENSOR_PATH_AMPERE_EXAMPLE_LANE}'s 4 cells`,
      zh: `行规则和列规则相交，得到 lane ${TENSOR_PATH_AMPERE_EXAMPLE_LANE} 的四个坐标。`,
      phoneZh: `行 + 列 → lane ${TENSOR_PATH_AMPERE_EXAMPLE_LANE} 的 4 格`,
    },
    {
      en: `Next: which eight A values and four B values belong to lane ${TENSOR_PATH_AMPERE_EXAMPLE_LANE}?`,
      phoneEn: `next: 8 A + 4 B values for lane ${TENSOR_PATH_AMPERE_EXAMPLE_LANE}`,
      zh: `下一步：lane ${TENSOR_PATH_AMPERE_EXAMPLE_LANE} 持有哪八个 A 值和四个 B 值？`,
      phoneZh: `下一步：lane ${TENSOR_PATH_AMPERE_EXAMPLE_LANE} 的 8 个 A、4 个 B`,
    },
  ];
  const inputActions: Localized[] = [
    {
      en: 'A uses two rows and two K pairs: eight values for lane 5.',
      phoneEn: 'A: 2 rows × 2 K pairs = 8 values',
      zh: 'A 用两行和两段 K：lane 5 共持有八个值。',
      phoneZh: 'A：2 行 × 2 段 K = 8 个值',
    },
    {
      en: 'B uses two K pairs in one N column: four values for lane 5.',
      phoneEn: 'B: 2 K pairs × 1 N column = 4 values',
      zh: 'B 在同一 N 列中用两段 K：lane 5 共持有四个值。',
      phoneZh: 'B：2 段 K × 1 个 N 列 = 4 个值',
    },
    {
      en: `For ldmatrix.x1, lanes 0–7 supply row addresses. Lane 5 supplies row ${TENSOR_PATH_LDMATRIX_X1_ADDRESS_ROW}'s address.`,
      phoneEn: `address: lane 5 → row ${TENSOR_PATH_LDMATRIX_X1_ADDRESS_ROW}`,
      zh: `ldmatrix.x1 让 lane 0–7 提供行地址，lane 5 提供第 ${TENSOR_PATH_LDMATRIX_X1_ADDRESS_ROW} 行的地址。`,
      phoneZh: `地址：lane 5 → 第 ${TENSOR_PATH_LDMATRIX_X1_ADDRESS_ROW} 行`,
    },
    {
      en: `Receiving values is a separate role: lane 5 gets row ${TENSOR_PATH_LDMATRIX_X1_VALUE_ROW}, columns ${TENSOR_PATH_LDMATRIX_X1_VALUE_COLUMNS.join(' and ')}.`,
      phoneEn: `receive: lane 5 → row ${TENSOR_PATH_LDMATRIX_X1_VALUE_ROW}, cols ${TENSOR_PATH_LDMATRIX_X1_VALUE_COLUMNS.join(',')}`,
      zh: `接收值是另一件事：lane 5 收到第 ${TENSOR_PATH_LDMATRIX_X1_VALUE_ROW} 行、第 ${TENSOR_PATH_LDMATRIX_X1_VALUE_COLUMNS.join('、')} 列。`,
      phoneZh: `接收：lane 5 → 第 ${TENSOR_PATH_LDMATRIX_X1_VALUE_ROW} 行，第 ${TENSOR_PATH_LDMATRIX_X1_VALUE_COLUMNS.join('、')} 列`,
    },
  ];
  const hopperActions: Localized[] = [
    {
      en: `B0=${TENSOR_PATH_B0} is in SMEM. WGMMA needs its address and layout.`,
      phoneEn: `B0=${TENSOR_PATH_B0} in SMEM · find its tile`,
      zh: `B0=${TENSOR_PATH_B0} 在 SMEM。WGMMA 需要地址和布局。`,
      phoneZh: `B0=${TENSOR_PATH_B0} 在 SMEM · 找到它的 tile`,
    },
    {
      en: `Its ${TENSOR_PATH_HOPPER_SWIZZLE_BYTES} B swizzle must match the TMA tile from Ch. 46 Step 5.`,
      phoneEn: `match Ch. 46 Step 5 · ${TENSOR_PATH_HOPPER_SWIZZLE_BYTES} B`,
      zh: `它的 ${TENSOR_PATH_HOPPER_SWIZZLE_BYTES} B swizzle 必须与第 46 章第 5 步的 TMA tile 一致。`,
      phoneZh: `匹配第 46 章第 5 步 · ${TENSOR_PATH_HOPPER_SWIZZLE_BYTES} B`,
    },
    {
      en: `sdo=${TENSOR_PATH_HOPPER_SDO} means ${TENSOR_PATH_HOPPER_SDO} × ${TENSOR_PATH_HOPPER_ADDRESS_UNIT_BYTES} B = ${TENSOR_PATH_HOPPER_GROUP_BYTES.toLocaleString('en-US')} B: the next eight-row group.`,
      phoneEn: `${TENSOR_PATH_HOPPER_SDO}×${TENSOR_PATH_HOPPER_ADDRESS_UNIT_BYTES} B = ${TENSOR_PATH_HOPPER_GROUP_BYTES.toLocaleString('en-US')} B = ${TENSOR_PATH_HOPPER_NEXT_GROUP_TEXT}`,
      zh: `sdo=${TENSOR_PATH_HOPPER_SDO} 表示 ${TENSOR_PATH_HOPPER_SDO}×${TENSOR_PATH_HOPPER_ADDRESS_UNIT_BYTES} B=${TENSOR_PATH_HOPPER_GROUP_BYTES.toLocaleString('en-US')} B，即下一组八行。`,
      phoneZh: `${TENSOR_PATH_HOPPER_SDO}×${TENSOR_PATH_HOPPER_ADDRESS_UNIT_BYTES} B = ${TENSOR_PATH_HOPPER_GROUP_BYTES.toLocaleString('en-US')} B = ${TENSOR_PATH_HOPPER_NEXT_GROUP_TEXT}`,
    },
    {
      en: `Wrong mode: slot ${TENSOR_PATH_HOPPER_MISMATCH_SLOT} holds logical chunk ${TENSOR_PATH_HOPPER_MISMATCH_CHUNK} = ${TENSOR_PATH_HOPPER_MISMATCH_B0}, so D = ${TENSOR_PATH_HOPPER_MISMATCH_D0}.`,
      phoneEn: `wrong: slot ${TENSOR_PATH_HOPPER_MISMATCH_SLOT} → logical ${TENSOR_PATH_HOPPER_MISMATCH_CHUNK} = ${TENSOR_PATH_HOPPER_MISMATCH_B0} → D=${TENSOR_PATH_HOPPER_MISMATCH_D0}`,
      zh: `错用无 swizzle：${TENSOR_PATH_HOPPER_MISMATCH_SLOT} 号槽是逻辑 ${TENSOR_PATH_HOPPER_MISMATCH_CHUNK} 号块的 ${TENSOR_PATH_HOPPER_MISMATCH_B0}，所以 D=${TENSOR_PATH_HOPPER_MISMATCH_D0}。`,
      phoneZh: `错读：${TENSOR_PATH_HOPPER_MISMATCH_SLOT} 号槽 → 逻辑 ${TENSOR_PATH_HOPPER_MISMATCH_CHUNK} = ${TENSOR_PATH_HOPPER_MISMATCH_B0} → D=${TENSOR_PATH_HOPPER_MISMATCH_D0}`,
    },
    {
      en: `Matching ${TENSOR_PATH_HOPPER_SWIZZLE_BYTES} B mode reads slot ${TENSOR_PATH_HOPPER_TMA_SLOT} and recovers B0=${TENSOR_PATH_B0}.`,
      phoneEn: `match: slot ${TENSOR_PATH_HOPPER_TMA_SLOT} → logical ${TENSOR_PATH_HOPPER_TMA_LOGICAL_CHUNK} = B0=${TENSOR_PATH_B0}`,
      zh: `匹配的 ${TENSOR_PATH_HOPPER_SWIZZLE_BYTES} B 模式读 ${TENSOR_PATH_HOPPER_TMA_SLOT} 号槽，取回 B0=${TENSOR_PATH_B0}。`,
      phoneZh: `匹配：${TENSOR_PATH_HOPPER_TMA_SLOT} 号槽 → 逻辑 ${TENSOR_PATH_HOPPER_TMA_LOGICAL_CHUNK} = B0=${TENSOR_PATH_B0}`,
    },
    {
      en: `${WGMMA_WARPGROUP_THREADS} threads execute WGMMA together. D0=${TENSOR_PATH_D0} stays in their registers.`,
      phoneEn: `${WGMMA_WARPGROUP_WARPS}×${WGMMA_WARP_THREADS}=${WGMMA_WARPGROUP_THREADS} threads · D0=${TENSOR_PATH_D0} in registers`,
      zh: `${WGMMA_WARPGROUP_WARPS}×${WGMMA_WARP_THREADS}=${WGMMA_WARPGROUP_THREADS} 个线程一起执行 WGMMA。D0=${TENSOR_PATH_D0} 分布在它们的 register 中。`,
      phoneZh: `${WGMMA_WARPGROUP_WARPS}×${WGMMA_WARP_THREADS}=${WGMMA_WARPGROUP_THREADS} 线程 · D0=${TENSOR_PATH_D0} 在 register`,
    },
  ];
  const blackwellActions: Localized[] = [
    {
      en: `${TENSOR_PATH_BLACKWELL_WAIT_COUNT} waits separate starting work from using D0.`,
      phoneEn: `${TENSOR_PATH_BLACKWELL_WAIT_COUNT} waits before D0 can be used`,
      zh: `${TENSOR_PATH_BLACKWELL_WAIT_COUNT} 次等待之后，才能使用 D0。`,
      phoneZh: `${TENSOR_PATH_BLACKWELL_WAIT_COUNT} 次等待后才能用 D0`,
    },
    {
      en: 'The MMA starts now and finishes later. Wait before loading D0.',
      phoneEn: 'MMA running · wait before the load',
      zh: 'MMA 现在开始，稍后完成。先等它，再装 D0。',
      phoneZh: 'MMA 运行中 · 先等它再装入',
    },
    {
      en: `The MMA is complete. D0=${TENSOR_PATH_D0} is ready in TMEM; the load may start.`,
      phoneEn: `MMA done · D0=${TENSOR_PATH_D0} ready in TMEM`,
      zh: `MMA 完成。D0=${TENSOR_PATH_D0} 已在 TMEM，可以开始装入。`,
      phoneZh: `MMA 完成 · D0=${TENSOR_PATH_D0} 已在 TMEM`,
    },
    {
      en: 'The load starts. Its destination registers are not usable yet.',
      phoneEn: 'load running · registers not usable yet',
      zh: '开始装入。目的地 register 还不能用。',
      phoneZh: '装入中 · register 还不能用',
    },
    {
      en: `The load wait is complete. Output may read D0=${TENSOR_PATH_D0} from registers.`,
      phoneEn: `load wait done · output reads D0=${TENSOR_PATH_D0}`,
      zh: `装入等待完成。输出可以读取 register 中的 D0=${TENSOR_PATH_D0}。`,
      phoneZh: `装入等待完成 · 输出读取 D0=${TENSOR_PATH_D0}`,
    },
  ];
  const scaleActions: Localized[] = [
    {
      en: 'One scale factor multiplies every K element in its block.',
      phoneEn: '1 multiplier per K block',
      zh: '一个 scale factor 乘遍所属 K 块中的每个元素。',
      phoneZh: '一个乘数用于一个 K 块',
    },
    {
      en: 'A, B and both scale factors start in global memory.',
      phoneEn: 'A,B,SFA,SFB @ GMEM',
      zh: 'A、B 和两个 scale factor 起初都在 global memory。',
      phoneZh: 'A、B、SFA、SFB 在 GMEM',
    },
    {
      en: 'TMA copies all four records to SMEM, then stops there.',
      phoneEn: 'TMA: GMEM → SMEM',
      zh: 'TMA 把四份记录搬到 SMEM，然后停下。',
      phoneZh: 'TMA：GMEM → SMEM',
    },
    {
      en: 'A and B can enter the MMA. The scales need tcgen05.cp into TMEM.',
      phoneEn: 'A,B direct · tcgen05.cp → TMEM',
      zh: 'A、B 可进入 MMA，scale factor 还需 tcgen05.cp 到 TMEM。',
      phoneZh: 'A、B 直接读 · tcgen05.cp → TMEM',
    },
    {
      en: `The MMA reads scales from TMEM: ${TENSOR_PATH_SCALED_A0} × ${TENSOR_PATH_SCALED_B0} + ${TENSOR_PATH_C0} = ${TENSOR_PATH_SCALED_D0}.`,
      phoneEn: `tcgen05.mma: ${TENSOR_PATH_SCALED_A0}×${TENSOR_PATH_SCALED_B0}+${TENSOR_PATH_C0}=${TENSOR_PATH_SCALED_D0} → TMEM`,
      zh: `MMA 从 TMEM 读取乘数，算出 ${TENSOR_PATH_SCALED_A0}×${TENSOR_PATH_SCALED_B0}+${TENSOR_PATH_C0}=${TENSOR_PATH_SCALED_D0}。`,
      phoneZh: `tcgen05.mma：${TENSOR_PATH_SCALED_A0}×${TENSOR_PATH_SCALED_B0}+${TENSOR_PATH_C0}=${TENSOR_PATH_SCALED_D0} → TMEM`,
    },
    {
      en: 'The three paths differ; Blackwell keeps scales and D in TMEM.',
      phoneEn: 'Blackwell: scales + D @ TMEM',
      zh: '三代路径不同，Blackwell 把乘数和 D 放在 TMEM。',
      phoneZh: 'Blackwell：乘数 + D 在 TMEM',
    },
  ];
  const steps = [{
    caption: `The same A0=${TENSOR_PATH_A0}, B0=${TENSOR_PATH_B0} and C0=${TENSOR_PATH_C0} make D0=${TENSOR_PATH_D0}. ${TENSOR_PATH_GENERATION_COUNT} GPU generations use different storage paths.`,
    captionZh: `同样 A0=${TENSOR_PATH_A0}、B0=${TENSOR_PATH_B0}、C0=${TENSOR_PATH_C0} 算出 D0=${TENSOR_PATH_D0}。${TENSOR_PATH_GENERATION_COUNT} 代 GPU 使用不同的存储路径。`,
    actions, desktopH: 600, phoneH: 384,
  }, {
    caption: `Lane ${TENSOR_PATH_AMPERE_EXAMPLE_LANE} owns four C/D values. Its group picks two rows; its position picks two columns.`,
    captionZh: `lane ${TENSOR_PATH_AMPERE_EXAMPLE_LANE} 持有 4 个 C/D 值。所在组选两行，组内位置选两列。`,
    actions: fragmentActions, desktopH: 600, phoneH: 360,
  }, {
    caption: `Lane ${TENSOR_PATH_AMPERE_EXAMPLE_LANE} holds eight A values and four B values. ldmatrix separates supplying an address from receiving values.`,
    captionZh: `lane ${TENSOR_PATH_AMPERE_EXAMPLE_LANE} 持有 8 个 A 值、4 个 B 值。ldmatrix 把提供地址和接收值分开。`,
    actions: inputActions, desktopH: 660, phoneH: 400,
  }, {
    caption: `WGMMA's descriptor must match TMA's ${TENSOR_PATH_HOPPER_SWIZZLE_BYTES} B swizzle, or the result changes. Its warpgroup has ${WGMMA_WARPGROUP_WARPS} × ${WGMMA_WARP_THREADS} = ${WGMMA_WARPGROUP_THREADS} threads executing together.`,
    captionZh: `WGMMA 的 descriptor 必须匹配 TMA 的 ${TENSOR_PATH_HOPPER_SWIZZLE_BYTES} B swizzle，否则结果会错。它的 warpgroup 有 ${WGMMA_WARPGROUP_WARPS}×${WGMMA_WARP_THREADS}=${WGMMA_WARPGROUP_THREADS} 个线程一起执行。`,
    actions: hopperActions, desktopH: 680, phoneH: 400,
  }, {
    caption: 'Blackwell writes D0 to TMEM. Two waits keep output from reading it too early.',
    captionZh: 'Blackwell 把 D0 写入 TMEM。两次等待防止输出过早读取。',
    actions: blackwellActions, desktopH: 560, phoneH: 400,
  }, {
    caption: 'A and B enter the MMA directly. Their scale factors take one extra copy into TMEM.',
    captionZh: 'A、B 直接进入指令。scale factor 多复制一次到 TMEM。',
    actions: scaleActions, desktopH: 680, phoneH: 400,
  }];
  const generations = [
    {
      id: 'ampere', name: 'AMPERE', subtitleEn: 'earlier GPU generation', subtitleZh: '较早的 GPU 代',
      start: 1, end: 2, instruction: 'mma.sync', phoneInstruction: 'mma.sync',
      sourceEn: 'A,B,C: registers', sourceZh: 'A、B、C：register',
      sourceSecondEn: 'each lane’s small storage', sourceSecondZh: '每个 lane 的小存储', result: 'registers',
    },
    {
      id: 'hopper', name: 'HOPPER', subtitleEn: 'H100’s GPU generation', subtitleZh: 'H100 的 GPU 代',
      start: 3, end: 4, instruction: 'wgmma.mma_async', phoneInstruction: 'wgmma',
      sourceEn: 'A: registers or SMEM', sourceZh: 'A：register 或 SMEM',
      sourceSecondEn: 'B: SMEM · C: registers', sourceSecondZh: 'B：SMEM · C：register', result: 'registers',
    },
    {
      id: 'blackwell', name: 'BLACKWELL', subtitleEn: 'newer GPU generation', subtitleZh: '较新的 GPU 代',
      start: 5, end: 7, instruction: 'tcgen05.mma', phoneInstruction: 'tcgen05.mma',
      sourceEn: 'A,B: SMEM', sourceZh: 'A、B：SMEM',
      sourceSecondEn: 'C: TMEM = lane + column storage', sourceSecondZh: 'C：TMEM = lane + column 存储', result: 'TMEM',
    },
  ] as const;
  const inputText = `A0=${TENSOR_PATH_A0} B0=${TENSOR_PATH_B0} C0=${TENSOR_PATH_C0}`;
  const resultText = `D0=${TENSOR_PATH_D0}`;
  const calculationText = `D0 = ${TENSOR_PATH_A0} × ${TENSOR_PATH_B0} + ${TENSOR_PATH_C0} = ${TENSOR_PATH_D0}`;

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

  const PHASE_MS = 1800, REST_MS = 6000;
  const cur = $derived(steps[step]);
  const FINAL_PHASE = $derived(cur.actions.length - 1);
  const caption = $derived(cur.caption);
  const captionZh = $derived(cur.captionZh);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? cur.phoneH : cur.desktopH);
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = cur.actions.length;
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

  const current = $derived(cur.actions[Math.min(phase, FINAL_PHASE)]);
  const actionText = $derived(phone ? t(current.phoneEn, current.phoneZh) : t(current.en, current.zh));
  const generationState = (index: number) => {
    const generation = generations[index];
    return phase < generation.start ? 'waiting' : phase <= generation.end ? 'current' : 'complete';
  };
  const generationValues = (id: string) => {
    const generation = id === 'ampere' ? generations[0] : id === 'hopper' ? generations[1] : generations[2];
    return `${inputText};${resultText};A=${generation.id === 'ampere' ? 'registers' : generation.id === 'hopper' ? 'registers|SMEM' : 'SMEM'};B=${generation.id === 'ampere' ? 'registers' : 'SMEM'};C,D=${generation.result}`;
  };
  const inputState = (start: number) => phase < start ? 'waiting' : phase === start ? 'source' : 'instruction';
  const resultState = (generation: (typeof generations)[number]) => {
    if (phase < generation.start + 1) return 'waiting';
    if (phase === generation.start + 1) return generation.id === 'blackwell' ? 'tmem' : 'registers';
    if (generation.id === 'blackwell' && phase === generation.end) return 'registers';
    return 'complete';
  };
  const resultLocation = (generation: (typeof generations)[number]) =>
    generation.id === 'blackwell' && phase >= generation.end ? 'registers' : generation.result;
  const gridCells = Array.from({ length: TENSOR_PATH_AMPERE_OUTPUT_ROWS * TENSOR_PATH_AMPERE_OUTPUT_COLUMNS }, (_, index) => ({
    row: Math.floor(index / TENSOR_PATH_AMPERE_OUTPUT_COLUMNS),
    column: index % TENSOR_PATH_AMPERE_OUTPUT_COLUMNS,
  }));
  const gridX = (row: number, column: number) => phone
    ? (row < TENSOR_PATH_AMPERE_LOCAL_ROWS ? 16 : 164) + column * 15
    : 40 + column * 34;
  const gridY = (row: number) => phone ? 90 + (row % TENSOR_PATH_AMPERE_LOCAL_ROWS) * 14 : 132 + row * 20;
  const exampleCoordinateText = TENSOR_PATH_AMPERE_EXAMPLE_COORDINATES.map(({ row, column }) => `(${row},${column})`).join(' ');
  const aCoordinateText = TENSOR_PATH_AMPERE_A_EXAMPLE_COORDINATES.join(' ');
  const bCoordinateText = TENSOR_PATH_AMPERE_B_EXAMPLE_COORDINATES.join(' ');
  const cellState = (row: number, column: number) => {
    if (phase >= 3 && TENSOR_PATH_AMPERE_CD_LANE(row, column) === TENSOR_PATH_AMPERE_EXAMPLE_LANE) return 'value';
    if (phase === 1 && TENSOR_PATH_AMPERE_EXAMPLE_ROWS.includes(row)) return 'rows';
    if (phase === 2 && TENSOR_PATH_AMPERE_EXAMPLE_COLUMNS.includes(column)) return 'columns';
    return 'idle';
  };
  const ruleState = (at: number) => phase < at ? 'waiting' : phase === at ? 'current' : 'complete';
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={FINAL_PHASE}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? captionZh : caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 230 : 640} y={8} />{/if}
      {#if step === 0}
      {#if phone}
        <text x="8" y="20" class="title">{t('Wrong slot → another element', '放错位置 → 读成另一元素')}</text>
        <text x="8" y="34" class="title">{t('→ wrong result', '→ 结果出错')}</text>
      {:else}
        <text x="20" y="32" class="title">{t(`1 equation, ${TENSOR_PATH_GENERATION_COUNT} data paths`, `1 个公式，${TENSOR_PATH_GENERATION_COUNT} 条数据路径`)}</text>
        <text x="20" y="56" class="label">{t('One value in the wrong place is read as another matrix element and yields a wrong result.', '一个值放错位置，就会被读成另一个矩阵元素，结果也会算错。')}</text>
      {/if}
      <text x={phone ? 8 : 20} y={phone ? 52 : 82} class="action">{actionText}</text>

      <g data-mech="equation" data-state={phase === 0 ? 'current' : 'complete'} class:current-field={phase === 0}>
        <rect x={phone ? 6 : 20} y={phone ? 58 : 102} width={phone ? 288 : 680} height={phone ? 46 : 78} rx="10" fill={phase === 0 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 0 ? 2 : 1} />
        <text x={phone ? 150 : 360} y={phone ? 77 : 128} class="total" text-anchor="middle">D = A × B + C</text>
        <text x={phone ? 150 : 360} y={phone ? 96 : 150} class="small" text-anchor="middle">{phone ? t(`A,B = inputs · C = old · D = new · ${TENSOR_PATH_A0}×${TENSOR_PATH_B0}+${TENSOR_PATH_C0}=${TENSOR_PATH_D0}`, `A,B = 输入 · C = 原结果 · D = 新结果 · ${TENSOR_PATH_A0}×${TENSOR_PATH_B0}+${TENSOR_PATH_C0}=${TENSOR_PATH_D0}`) : t('A, B = input number blocks · C = old running result · D = updated result', 'A、B = 输入的小块数 · C = 原累计结果 · D = 更新后的结果')}</text>
        {#if !phone}<text x="360" y="170" class="small" text-anchor="middle">{calculationText}</text>{/if}
      </g>

      {#if !phone}
        {#each generations as generation, index}
          {@const x = 20 + index * 236}
          {@const state = generationState(index)}
          {@const inputs = inputState(generation.start)}
          {@const result = resultState(generation)}
          <g data-mech="generation" data-id={generation.id} data-state={state} data-values={generationValues(generation.id)} class:current-field={state === 'current'}>
            <rect x={x} y="182" width="212" height="290" rx="12" fill={state === 'current' ? 'var(--accent-soft)' : 'var(--panel)'} stroke={state === 'current' ? 'var(--accent)' : 'var(--line)'} stroke-width={state === 'current' ? 2 : 1} />
            <text x={x + 14} y="206" class="boxtitle">{generation.name}</text>
            <text x={x + 14} y="226" class="tag">{t(generation.subtitleEn, generation.subtitleZh)}</text>
            {#if state !== 'waiting'}
              <rect x={x + 10} y="236" width="192" height="64" rx="7" fill={inputs === 'source' ? 'var(--accent-soft)' : 'var(--bg)'} stroke={inputs === 'source' ? 'var(--accent)' : 'var(--line)'} />
              <text x={x + 14} y="250" class="small">{t(generation.sourceEn, generation.sourceZh)}</text>
              <text x={x + 14} y="266" class="tag">{t(generation.sourceSecondEn, generation.sourceSecondZh)}</text>
              <rect x={x + 10} y="308" width="192" height="64" rx="7" fill={inputs === 'instruction' && state === 'current' ? 'var(--accent-soft)' : 'var(--bg)'} stroke={inputs === 'instruction' && state === 'current' ? 'var(--accent)' : 'var(--line)'} />
              <text x={x + 14} y="322" class="small">{generation.instruction}</text>
              {#if phase >= generation.start + 1}<text x={x + 14} y="364" class="small">{calculationText}</text>{/if}
              <g data-mech="path-inputs" data-id={`${generation.id}-inputs`} data-state={inputs} data-values={`${inputText};from=${generation.sourceEn};to=${generation.instruction}`}>
                <text x={x + 14} y={inputs === 'source' ? 286 : 344} class="mono">{inputText}</text>
              </g>
              <rect x={x + 10} y="380" width="192" height="48" rx="7" fill={result !== 'waiting' && result !== 'complete' ? 'var(--accent-soft)' : 'var(--bg)'} stroke={result !== 'waiting' && result !== 'complete' ? 'var(--accent)' : 'var(--line)'} />
              <text x={x + 14} y="394" class="small">WRITE · {generation.result}</text>
              {#if generation.id === 'blackwell'}
                <rect x={x + 10} y="436" width="192" height="34" rx="7" fill={phase === generation.end ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === generation.end ? 'var(--accent)' : 'var(--line)'} />
                <text x={x + 14} y="448" class="tag">tcgen05.ld → registers</text>
              {/if}
              {#if result !== 'waiting'}
                <g data-mech="path-result" data-id={`${generation.id}-D0`} data-state={result} data-values={`${resultText};at=${resultLocation(generation)}`}>
                  <text x={x + 14} y={generation.id === 'blackwell' && phase >= generation.end ? 465 : 416} class="mono">{resultText}</text>
                </g>
              {/if}
            {/if}
          </g>
        {/each}
      {:else}
        {#each generations as generation, index}
          {@const y = 112 + index * 64}
          {@const state = generationState(index)}
          {@const inputs = inputState(generation.start)}
          {@const result = resultState(generation)}
          <g data-mech="generation" data-id={generation.id} data-state={state} data-values={generationValues(generation.id)} class:current-field={state === 'current'}>
            <rect x="6" y={y} width="288" height="58" rx="8" fill={state === 'current' ? 'var(--accent-soft)' : 'var(--panel)'} stroke={state === 'current' ? 'var(--accent)' : 'var(--line)'} stroke-width={state === 'current' ? 2 : 1} />
            <text x="14" y={y + 10} class="boxtitle">{generation.name} · {t(generation.subtitleEn, generation.subtitleZh)}</text>
            {#if state !== 'waiting'}
              <text x="14" y={y + 24} class="small">{generation.id === 'blackwell' && phase >= generation.end ? t('A,B:SMEM · C:TMEM · tcgen05.ld:D0→registers', 'A、B：SMEM · C：TMEM · tcgen05.ld：D0→register') : generation.id === 'hopper' ? t('A: registers or SMEM · B: SMEM · C: registers', 'A：register 或 SMEM · B：SMEM · C：register') : generation.id === 'blackwell' ? t('A,B: SMEM · C: TMEM', 'A、B：SMEM · C：TMEM') : t(generation.sourceEn, generation.sourceZh)}</text>
              <g data-mech="path-inputs" data-id={`${generation.id}-inputs`} data-state={inputs} data-values={`${inputText};from=${generation.sourceEn};to=${generation.instruction}`}>
                <text x={inputs === 'source' ? 14 : 46} y={y + 39} class="mono">{inputText}</text>
              </g>
              <text x="154" y={y + 39} class="small">→</text>
              <text x="170" y={y + 39} class="small">{generation.phoneInstruction}</text>
              {#if result !== 'waiting'}
                <g data-mech="path-result" data-id={`${generation.id}-D0`} data-state={result} data-values={`${resultText};at=${resultLocation(generation)}`}>
                  <text x={generation.id === 'blackwell' && phase >= generation.end ? 170 : 174} y={y + 55} class="mono">{generation.id === 'blackwell' && phase < generation.end ? 'D0=10→TMEM' : 'D0=10→registers'}</text>
                </g>
              {/if}
              <text x="14" y={y + 55} class="tag">{generation.id === 'blackwell' ? t('TMEM = lane + column storage', 'TMEM = lane + column 存储') : generation.id === 'hopper' ? t('SMEM = shared on-chip storage', 'SMEM = 芯片内共享存储') : t('registers = per-lane storage', 'register = lane 私有存储')}</text>
            {/if}
          </g>
        {/each}
      {/if}

      <g data-mech="blue-key">
        <rect x={phone ? 8 : 20} y={phone ? 308 : 490} width="12" height="12" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 28 : 40} y={phone ? 318 : 501} class="tag">{t('blue = the current change', '蓝色 = 当前变化')}</text>
      </g>
      <g data-mech="next-preview" data-state={phase === FINAL_PHASE ? 'current' : 'waiting'} data-values={`${TENSOR_PATH_AMPERE_OUTPUT_VALUES}/${TENSOR_PATH_AMPERE_LANES}=${TENSOR_PATH_AMPERE_VALUES_PER_LANE}`} class:current-field={phase === FINAL_PHASE}>
        {#if phase === FINAL_PHASE}
          <rect x={phone ? 6 : 20} y={phone ? 324 : 510} width={phone ? 288 : 680} height={phone ? 38 : 52} rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 150 : 360} y={phone ? 338 : 533} class={phone ? 'small' : 'total'} text-anchor="middle">{t(`Ampere preview · ${TENSOR_PATH_AMPERE_OUTPUT_ROWS} × ${TENSOR_PATH_AMPERE_OUTPUT_COLUMNS} result tile = ${TENSOR_PATH_AMPERE_OUTPUT_VALUES} values`, `Ampere 预览 · ${TENSOR_PATH_AMPERE_OUTPUT_ROWS} × ${TENSOR_PATH_AMPERE_OUTPUT_COLUMNS} 结果 tile = ${TENSOR_PATH_AMPERE_OUTPUT_VALUES} 个值`)}</text>
          <text x={phone ? 150 : 360} y={phone ? 354 : 556} class="small" text-anchor="middle">{t(`${TENSOR_PATH_AMPERE_LANES} lanes = ${TENSOR_PATH_AMPERE_LANES} workers · ${TENSOR_PATH_AMPERE_OUTPUT_VALUES} ÷ ${TENSOR_PATH_AMPERE_LANES} = ${TENSOR_PATH_AMPERE_VALUES_PER_LANE} values per lane`, `${TENSOR_PATH_AMPERE_LANES} lanes = ${TENSOR_PATH_AMPERE_LANES} 个计算单元 · ${TENSOR_PATH_AMPERE_OUTPUT_VALUES} ÷ ${TENSOR_PATH_AMPERE_LANES} = 每个 lane ${TENSOR_PATH_AMPERE_VALUES_PER_LANE} 个值`)}</text>
        {/if}
      </g>
      {#if !phone}<text x="360" y="574" class="footnote" text-anchor="middle">{t('SMEM = shared on-chip storage · common paths; some Blackwell modes read A from TMEM', 'SMEM = 芯片内共享存储 · 常见路径；部分 Blackwell 模式从 TMEM 读取 A')}</text>{/if}
      <text x={W / 2} y={H - 10} class="footnote" text-anchor="middle">{phone ? t('common paths · Blackwell A can also use TMEM · no GPU ran', '常见路径 · Blackwell 的 A 也可在 TMEM · 未运行 GPU') : t('constructed values from the pinned paths · no kernel or GPU ran', '按固定路径构造数值例 · 未运行 kernel 或 GPU')}</text>
      {:else if step === 1}
        <text x={phone ? 8 : 20} y={phone ? 18 : 30} class="title">{phone ? t('Ampere C/D · owner lanes', 'Ampere C/D · 持有 lane') : t(`Ampere C/D · ${TENSOR_PATH_AMPERE_OUTPUT_VALUES} values, ${TENSOR_PATH_AMPERE_LANES} owner lanes`, `Ampere C/D · ${TENSOR_PATH_AMPERE_OUTPUT_VALUES} 个值，${TENSOR_PATH_AMPERE_LANES} 个持有 lane`)}</text>
        <text x={phone ? 8 : 20} y={phone ? 34 : 52} class="label">{phone ? t('C/D owner map · number = lane ID', 'C/D 所有者图 · 数字 = lane ID') : t('C and D share this map; each grid number is a lane ID.', 'C 和 D 共用这张图；格中数字是 lane ID。')}</text>
        {#if phase === FINAL_PHASE}
          <g data-mech="next-ab" data-state="current" data-values="A=8;B=4"><text x={phone ? 8 : 20} y={phone ? 52 : 74} class="action">{actionText}</text></g>
        {:else}
          <text x={phone ? 8 : 20} y={phone ? 52 : 74} class="action">{actionText}</text>
        {/if}

        {#if phone}
          {#each [0, 1] as half}
            <text x={half === 0 ? 16 : 164} y="66" class="small">{half === 0 ? t('rows 0–7 · columns →', '第 0–7 行 · 列 →') : t('rows 8–15 · columns →', '第 8–15 行 · 列 →')}</text>
            {#each Array(TENSOR_PATH_AMPERE_OUTPUT_COLUMNS) as _, column}
              <text x={(half === 0 ? 16 : 164) + column * 15 + 7.5} y="80" class="small" text-anchor="middle">{column}</text>
            {/each}
          {/each}
        {:else}
          <text x="90" y="98" class="small">{t('column →', '列 →')}</text>
          <text x="12" y="98" class="small">{t('row ↓', '行 ↓')}</text>
          {#each Array(TENSOR_PATH_AMPERE_OUTPUT_COLUMNS) as _, column}
            <text x={gridX(0, column) + 17} y="122" class="small" text-anchor="middle">{column}</text>
          {/each}
        {/if}
        {#each Array(TENSOR_PATH_AMPERE_OUTPUT_ROWS) as _, row}
          <text x={phone ? (row < TENSOR_PATH_AMPERE_LOCAL_ROWS ? 8 : 156) : 28} y={gridY(row) + (phone ? 10 : 14)} class="small" text-anchor="end">{row}</text>
        {/each}
        <g data-mech="cd-grid" data-state={phase === 0 ? 'current' : 'complete'} data-values={`${TENSOR_PATH_AMPERE_OUTPUT_ROWS}x${TENSOR_PATH_AMPERE_OUTPUT_COLUMNS};${TENSOR_PATH_AMPERE_LANES}lanes;${TENSOR_PATH_AMPERE_VALUES_PER_LANE}each`}>
          {#each gridCells as { row, column }}
            {@const state = cellState(row, column)}
            {@const owner = TENSOR_PATH_AMPERE_CD_LANE(row, column)}
            {@const isExample = owner === TENSOR_PATH_AMPERE_EXAMPLE_LANE}
            <g data-owner={owner} data-coordinate={`${row},${column}`}
              data-mech={isExample ? 'cd-value' : undefined} data-id={isExample ? `${row},${column}` : undefined}
              data-state={isExample ? (phase < 3 ? 'waiting' : 'selected') : undefined}
              data-values={isExample ? `${row},${column};lane=${owner}` : undefined}>
              <rect x={gridX(row, column)} y={gridY(row)} width={phone ? 15 : 34} height={phone ? 14 : 20}
                fill={state === 'idle' ? 'var(--panel)' : 'var(--accent-soft)'}
                stroke={state === 'idle' ? 'var(--line)' : 'var(--accent)'} stroke-width={state === 'idle' ? 0.6 : 1.6} />
              <text x={gridX(row, column) + (phone ? 7.5 : 17)} y={gridY(row) + (phone ? 10 : 14)} class="cellvalue" text-anchor="middle">{owner}</text>
            </g>
          {/each}
        </g>

        {#if !phone}
          <g data-mech="group-rule" data-state={ruleState(1)} data-values={`${TENSOR_PATH_AMPERE_EXAMPLE_LANE}//${TENSOR_PATH_AMPERE_GROUP_SIZE}=${TENSOR_PATH_AMPERE_EXAMPLE_GROUP};rows=${TENSOR_PATH_AMPERE_EXAMPLE_ROWS.join(',')}`} class:current-field={phase === 1}>
            <rect x="340" y="118" width="350" height="92" rx="9" fill={phase === 1 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
            <text x="354" y="139" class="boxtitle">{t(`GROUP · ${TENSOR_PATH_AMPERE_GROUP_SIZE} consecutive lanes`, `分组 · 每 ${TENSOR_PATH_AMPERE_GROUP_SIZE} 个连续 lane 一组`)}</text>
            <text x="354" y="163" class="total">g = lane // {TENSOR_PATH_AMPERE_GROUP_SIZE}</text>
            <text x="354" y="183" class="small">{t('// = whole groups, without the remainder', '// = 整组数，不要余数')}</text>
            {#if phase >= 1}<text x="354" y="201" class="mono">{TENSOR_PATH_AMPERE_EXAMPLE_LANE} // {TENSOR_PATH_AMPERE_GROUP_SIZE} = {TENSOR_PATH_AMPERE_EXAMPLE_GROUP} → {t('rows', '行')} {TENSOR_PATH_AMPERE_EXAMPLE_ROWS.join(', ')}</text>{/if}
          </g>
          <g data-mech="position-rule" data-state={ruleState(2)} data-values={`${TENSOR_PATH_AMPERE_EXAMPLE_LANE}%${TENSOR_PATH_AMPERE_GROUP_SIZE}=${TENSOR_PATH_AMPERE_EXAMPLE_POSITION};columns=${TENSOR_PATH_AMPERE_EXAMPLE_COLUMNS.join(',')}`} class:current-field={phase === 2}>
            <rect x="340" y="220" width="350" height="92" rx="9" fill={phase === 2 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} />
            <text x="354" y="241" class="boxtitle">{t('POSITION · place inside that group', '组内位置 · 在这一组里的第几个')}</text>
            <text x="354" y="265" class="total">t = lane % {TENSOR_PATH_AMPERE_GROUP_SIZE}</text>
            <text x="354" y="285" class="small">{t('% = remainder after whole groups', '% = 分完整组后剩下的个数')}</text>
            {#if phase >= 2}<text x="354" y="303" class="mono">{TENSOR_PATH_AMPERE_EXAMPLE_LANE} % {TENSOR_PATH_AMPERE_GROUP_SIZE} = {TENSOR_PATH_AMPERE_EXAMPLE_POSITION} → {t('columns', '列')} {TENSOR_PATH_AMPERE_EXAMPLE_COLUMNS.join(', ')}</text>{/if}
          </g>
          <g data-mech="coordinate-rule" data-state={ruleState(3)} data-values={exampleCoordinateText} class:current-field={phase === 3}>
            <rect x="340" y="322" width="350" height="70" rx="9" fill={phase === 3 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 3 ? 'var(--accent)' : 'var(--line)'} />
            <text x="354" y="343" class="boxtitle">{t('THE TWO RULES TOGETHER', '两条规则合起来')}</text>
            <text x="354" y="365" class="mono">{t('rows', '行')} = g, g + {TENSOR_PATH_AMPERE_LOCAL_ROWS} · {t('columns', '列')} = 2t, 2t + 1</text>
            <text x="354" y="385" class="small">{t('(row, column) · same C/D map', '（行，列）· C 和 D 共用')}</text>
            {#if phase >= 3}
              <rect x="340" y="402" width="350" height="62" rx="9" fill="var(--panel)" stroke="var(--line)" />
              <text x="354" y="426" class="total">lane {TENSOR_PATH_AMPERE_EXAMPLE_LANE} C/D: ({TENSOR_PATH_AMPERE_EXAMPLE_ROWS[0]},{TENSOR_PATH_AMPERE_EXAMPLE_COLUMNS[0]}) ({TENSOR_PATH_AMPERE_EXAMPLE_ROWS[0]},{TENSOR_PATH_AMPERE_EXAMPLE_COLUMNS[1]})</text>
              <text x="354" y="450" class="total">({TENSOR_PATH_AMPERE_EXAMPLE_ROWS[1]},{TENSOR_PATH_AMPERE_EXAMPLE_COLUMNS[0]}) ({TENSOR_PATH_AMPERE_EXAMPLE_ROWS[1]},{TENSOR_PATH_AMPERE_EXAMPLE_COLUMNS[1]})</text>
            {/if}
          </g>
          {#if phase >= 1}
            <g data-mech="blue-key">
              <rect x="40" y="466" width="12" height="12" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="60" y="477" class="tag">{t('blue = the row or column selection for lane 5', '蓝色 = lane 5 的行或列选择')}</text>
            </g>
          {/if}
          <g>
            {#if phase === FINAL_PHASE}
              <text x="365" y="522" class="total" text-anchor="middle">{t(`Next · lane ${TENSOR_PATH_AMPERE_EXAMPLE_LANE} also owns A and B values`, `下一步 · lane ${TENSOR_PATH_AMPERE_EXAMPLE_LANE} 也持有 A、B 值`)}</text>
              <text x="365" y="543" class="small" text-anchor="middle">{t('Their coordinate rules come next.', '下一页推导它们的坐标规则。')}</text>
            {/if}
          </g>
        {:else}
          {#if phase >= 1}
            <g data-mech="blue-key">
              <text x="232" y="52" class="tag">{t('blue', '蓝色')}</text>
              <rect x="270" y="44" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
            </g>
          {/if}
          <g data-mech="group-rule" data-state={ruleState(1)} data-values={`${TENSOR_PATH_AMPERE_EXAMPLE_LANE}//${TENSOR_PATH_AMPERE_GROUP_SIZE}=${TENSOR_PATH_AMPERE_EXAMPLE_GROUP};rows=${TENSOR_PATH_AMPERE_EXAMPLE_ROWS.join(',')}`} class:current-field={phase === 1}>
            <rect x="6" y="210" width="138" height="60" rx="7" fill={phase === 1 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
            <text x="14" y="223" class="boxtitle">{t(`GROUPS OF ${TENSOR_PATH_AMPERE_GROUP_SIZE}`, `每 ${TENSOR_PATH_AMPERE_GROUP_SIZE} 个一组`)}</text>
            <text x="14" y="238" class="mono">g = lane // {TENSOR_PATH_AMPERE_GROUP_SIZE}</text>
            <text x="14" y="252" class="small">{t('// = whole groups', '// = 整组数')}</text>
            {#if phase >= 1}<text x="14" y="265" class="small">{TENSOR_PATH_AMPERE_EXAMPLE_LANE}//{TENSOR_PATH_AMPERE_GROUP_SIZE}={TENSOR_PATH_AMPERE_EXAMPLE_GROUP} → {t('rows', '行')} {TENSOR_PATH_AMPERE_EXAMPLE_ROWS.join(',')}</text>{/if}
          </g>
          <g data-mech="position-rule" data-state={ruleState(2)} data-values={`${TENSOR_PATH_AMPERE_EXAMPLE_LANE}%${TENSOR_PATH_AMPERE_GROUP_SIZE}=${TENSOR_PATH_AMPERE_EXAMPLE_POSITION};columns=${TENSOR_PATH_AMPERE_EXAMPLE_COLUMNS.join(',')}`} class:current-field={phase === 2}>
            <rect x="156" y="210" width="138" height="60" rx="7" fill={phase === 2 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} />
            <text x="164" y="223" class="boxtitle">{t('POSITION IN GROUP', '组内位置')}</text>
            <text x="164" y="238" class="mono">t = lane % {TENSOR_PATH_AMPERE_GROUP_SIZE}</text>
            <text x="164" y="252" class="small">{t('% = remainder', '% = 余数')}</text>
            {#if phase >= 2}<text x="164" y="265" class="small">{TENSOR_PATH_AMPERE_EXAMPLE_LANE}%{TENSOR_PATH_AMPERE_GROUP_SIZE}={TENSOR_PATH_AMPERE_EXAMPLE_POSITION} → {t('cols', '列')} {TENSOR_PATH_AMPERE_EXAMPLE_COLUMNS.join(',')}</text>{/if}
          </g>
          <g data-mech="coordinate-rule" data-state={ruleState(3)} data-values={exampleCoordinateText} class:current-field={phase === 3}>
            <rect x="6" y="276" width="288" height="44" rx="7" fill={phase === 3 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 3 ? 'var(--accent)' : 'var(--line)'} />
            <text x="14" y="289" class="mono">{t('rows', '行')} = g,g+{TENSOR_PATH_AMPERE_LOCAL_ROWS} · {t('cols', '列')} = 2t,2t+1</text>
            <text x="14" y="303" class="small">{t('(row,column) · same map for C and D', '（行，列）· C 和 D 共用')}</text>
            {#if phase >= 3}<text x="14" y="317" class="mono">lane {TENSOR_PATH_AMPERE_EXAMPLE_LANE}: {exampleCoordinateText}</text>{/if}
          </g>
        {/if}
        <text x={W / 2} y={H - 10} class="footnote" text-anchor="middle">{phone ? t('pinned m16n8k16 map · no GPU ran', '固定 m16n8k16 映射 · 未运行 GPU') : t('constructed from the pinned m16n8k16 C/D map · no instruction or GPU ran', '按固定的 m16n8k16 C/D 映射构造 · 未运行指令或 GPU')}</text>
      {:else if step === 2}
        <text x={phone ? 8 : 20} y={phone ? 18 : 30} class="title">{phone ? t('A/B fragments + ldmatrix', 'A/B fragment + ldmatrix') : t('Lane 5 · A/B fragments and ldmatrix', 'lane 5 · A/B fragment 与 ldmatrix')}</text>
        <text x={phone ? 8 : 20} y={phone ? 34 : 52} class="label">{phone ? t('m16n8k16 · fp16/bf16', 'm16n8k16 · fp16/bf16') : t('mma.sync.m16n8k16 · A row-major · B column-major · fp16/bf16 inputs', 'mma.sync.m16n8k16 · A 按行排列 · B 按列排列 · fp16/bf16 输入')}</text>
        <text x={phone ? 8 : 20} y={phone ? 52 : 76} class="action">{actionText}</text>
        <g data-mech="blue-key">
          <rect x={phone ? 210 : 560} y={phone ? 310 : 392} width={phone ? 10 : 12} height={phone ? 10 : 12} rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 224 : 578} y={phone ? 320 : 404} class="tag">{t('blue = current', '蓝 = 当前')}</text>
        </g>

        {#if !phone}
          <g data-mech="a-fragment" data-state={ruleState(0)} data-values={aCoordinateText} class:current-field={phase === 0}>
            <rect x="20" y="100" width="335" height="250" rx="10" fill={phase === 0 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} />
            <text x="36" y="126" class="boxtitle">{t('A · row-major · (m,k) · 8 values', 'A · 按行 · (m,k) · 8 个值')}</text>
            <text x="36" y="152" class="mono">{t('rows', '行')} = g, g + 8 · {t('K pairs', 'K 段')} = 2t, 2t + 8</text>
            <text x="36" y="176" class="small">{t('each pair includes start, start + 1', '每段包含 start、start + 1')}</text>
            {#each TENSOR_PATH_AMPERE_A_EXAMPLE_REGISTERS as { register, row, columns }}
              <text x="36" y={208 + register * 28} class="mono">r{register} · ({row},{columns[0]}) ({row},{columns[1]})</text>
            {/each}
            <text x="36" y="326" class="small">{t('2 × 16-bit values per 32-bit register', '每个 32-bit register 装 2 个 16-bit 值')}</text>
          </g>
          <g data-mech="b-fragment" data-state={ruleState(1)} data-values={bCoordinateText} class:current-field={phase === 1}>
            <rect x="365" y="100" width="335" height="250" rx="10" fill={phase === 1 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
            <text x="381" y="126" class="boxtitle">{t('B · column-major · (k,n) · 4 values', 'B · 按列 · (k,n) · 4 个值')}</text>
            <text x="381" y="152" class="mono">{t('N column', 'N 列')} = g · {t('K pairs', 'K 段')} = 2t, 2t + 8</text>
            <text x="381" y="176" class="small">{t('each pair includes start, start + 1', '每段包含 start、start + 1')}</text>
            {#if phase >= 1}
              {#each TENSOR_PATH_AMPERE_B_EXAMPLE_REGISTERS as { register, n, rows }}
                <text x="381" y={208 + register * 32} class="mono">r{register} · ({rows[0]},{n}) ({rows[1]},{n})</text>
              {/each}
              <text x="381" y="294" class="mono">g = 1 → N = 1 · t = 1 → K = 2, 10</text>
            {:else}
              <text x="381" y="216" class="small">{t('same g = 1, t = 1 · B coordinates come next', '同样 g=1、t=1 · 下一步看 B 坐标')}</text>
            {/if}
            <text x="381" y="326" class="small">{t('2 × 16-bit values per 32-bit register', '每个 32-bit register 装 2 个 16-bit 值')}</text>
          </g>

          <rect x="20" y="380" width="680" height="212" rx="10" fill="var(--panel)" stroke="var(--line)" />
          <text x="40" y="410" class="boxtitle">{t('ldmatrix.x1 · SMEM → registers · one 8 × 8 tile · 32 lanes', 'ldmatrix.x1 · SMEM → register · 1 个 8 × 8 tile · 32 个 lane')}</text>
          <g data-mech="ldmatrix-address" data-state={ruleState(2)} data-values={`lane=${TENSOR_PATH_AMPERE_EXAMPLE_LANE};row=${TENSOR_PATH_LDMATRIX_X1_ADDRESS_ROW}`} class:current-field={phase === 2}>
            <rect x="40" y="432" width="300" height="106" rx="8" fill={phase === 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} />
            <text x="56" y="458" class="boxtitle">{t('ADDRESS', '地址')} · lanes 0–7</text>
            <text x="56" y="482" class="small">{t('each supplies where one row starts', '每个 lane 指出一行的起始位置')}</text>
            {#if phase >= 2}<text x="56" y="514" class="total">lane 5 → {t('row', '第')} {TENSOR_PATH_LDMATRIX_X1_ADDRESS_ROW} {t('address', '行地址')}</text>{/if}
          </g>
          <g data-mech="ldmatrix-receive" data-state={ruleState(3)} data-values={`lane=${TENSOR_PATH_AMPERE_EXAMPLE_LANE};row=${TENSOR_PATH_LDMATRIX_X1_VALUE_ROW};columns=${TENSOR_PATH_LDMATRIX_X1_VALUE_COLUMNS.join(',')}`} class:current-field={phase === 3}>
            <rect x="380" y="432" width="300" height="106" rx="8" fill={phase === 3 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 3 ? 'var(--accent)' : 'var(--line)'} />
            <text x="396" y="458" class="boxtitle">{t('RECEIVE', '接收')} · row = lane // 4</text>
            <text x="396" y="482" class="small">{t('columns', '列')} = 2t, 2t + 1</text>
            {#if phase >= 3}<text x="396" y="514" class="total">lane 5 → {t('row', '第')} {TENSOR_PATH_LDMATRIX_X1_VALUE_ROW}{t(', columns', ' 行，第')} {TENSOR_PATH_LDMATRIX_X1_VALUE_COLUMNS.join(', ')}{t('', ' 列')}</text>{/if}
          </g>
          {#if phase >= 3}<text x="360" y="570" class="small" text-anchor="middle">{t("lane 5 supplies row 5's address, but receives row 1's columns 2 and 3.", 'lane 5 提供第 5 行地址，却收到第 1 行的第 2、3 列。')}</text>{/if}
          <text x="360" y={H - 26} class="footnote" text-anchor="middle">{t('Next · how does WGMMA find B in SMEM?', '下一步 · WGMMA 怎样在 SMEM 中找到 B？')}</text>
        {:else}
          <g data-mech="a-fragment" data-state={ruleState(0)} data-values={aCoordinateText} class:current-field={phase === 0}>
            <rect x="6" y="64" width="288" height="110" rx="8" fill={phase === 0 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} />
            <text x="14" y="80" class="boxtitle">{t('A · row-major · (m,k) · 8 values', 'A · 按行 · (m,k) · 8 个值')}</text>
            <text x="14" y="96" class="small">{t('rows', '行')} g,g+8 · {t('K pairs', 'K 段')} 2t,2t+8 · +0,1</text>
            {#each TENSOR_PATH_AMPERE_A_EXAMPLE_REGISTERS as { register, row, columns }}
              <text x="14" y={114 + register * 15} class="mono">r{register} · ({row},{columns[0]}) ({row},{columns[1]})</text>
            {/each}
          </g>
          <g data-mech="b-fragment" data-state={ruleState(1)} data-values={bCoordinateText} class:current-field={phase === 1}>
            <rect x="6" y="180" width="288" height="110" rx="8" fill={phase === 1 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
            <text x="14" y="196" class="boxtitle">{t('B · column-major · (k,n) · 4 values', 'B · 按列 · (k,n) · 4 个值')}</text>
            <text x="14" y="212" class="small">N = g · {t('K pairs', 'K 段')} 2t,2t+8 · +0,1</text>
            {#if phase >= 1}
              {#each TENSOR_PATH_AMPERE_B_EXAMPLE_REGISTERS as { register, n, rows }}
                <text x="14" y={232 + register * 20} class="mono">r{register} · ({rows[0]},{n}) ({rows[1]},{n})</text>
              {/each}
              <text x="14" y="276" class="small">g=1 → N=1 · t=1 → K=2,10</text>
            {:else}
              <text x="14" y="238" class="small">{t('same g,t · B coordinates come next', '同样 g,t · 下一步看 B 坐标')}</text>
            {/if}
          </g>
          <rect x="6" y="296" width="288" height="82" rx="8" fill="var(--panel)" stroke="var(--line)" />
          <text x="14" y="306" class="boxtitle">ldmatrix.x1 · SMEM → {t('registers', 'register')}</text>
          <text x="14" y="320" class="small">{t('one 8 × 8 tile', '1 个 8 × 8 tile')}</text>
          <g data-mech="ldmatrix-address" data-state={ruleState(2)} data-values={`lane=${TENSOR_PATH_AMPERE_EXAMPLE_LANE};row=${TENSOR_PATH_LDMATRIX_X1_ADDRESS_ROW}`} class:current-field={phase === 2}>
            <text x="14" y="334" class="small" fill={phase === 2 ? 'var(--accent)' : 'var(--fg)'}>{t('ADDRESS', '地址')} · lanes 0–7 {#if phase >= 2}· lane 5 → {t('row', '第')} {TENSOR_PATH_LDMATRIX_X1_ADDRESS_ROW}{t('', ' 行')}{/if}</text>
          </g>
          <g data-mech="ldmatrix-receive" data-state={ruleState(3)} data-values={`lane=${TENSOR_PATH_AMPERE_EXAMPLE_LANE};row=${TENSOR_PATH_LDMATRIX_X1_VALUE_ROW};columns=${TENSOR_PATH_LDMATRIX_X1_VALUE_COLUMNS.join(',')}`} class:current-field={phase === 3}>
            <text x="14" y="352" class="small" fill={phase === 3 ? 'var(--accent)' : 'var(--fg)'}>{t('RECEIVE', '接收')} · row=lane//4, cols=2t,2t+1</text>
            {#if phase >= 3}<text x="14" y="368" class="mono" fill="var(--accent)">lane 5 → {t('row', '第')} {TENSOR_PATH_LDMATRIX_X1_VALUE_ROW}{t(', columns', ' 行，第')} {TENSOR_PATH_LDMATRIX_X1_VALUE_COLUMNS.join(', ')}{t('', ' 列')}</text>{/if}
          </g>
        {/if}
        <text x={W / 2} y={H - 10} class="footnote" text-anchor="middle">{phone ? t('next: Hopper descriptor · no instruction or GPU ran', '下一步：Hopper descriptor · 未运行指令或 GPU') : t('pinned mappings and ldmatrix rule · no instruction or GPU ran', '固定映射与 ldmatrix 规则 · 未运行指令或 GPU')}</text>
      {:else if step === 3}
        <text x={phone ? 8 : 20} y={phone ? 18 : 30} class="title">{phone ? t('Hopper descriptor → B tile', 'Hopper descriptor → B tile') : t('Hopper · one descriptor finds the B tile', 'Hopper · 一份 descriptor 找到 B tile')}</text>
        <text x={phone ? 8 : 20} y={phone ? 34 : 52} class="label">{phone ? t('64-bit recipe · A0=2 · C0=4 · D→registers', '64 位寻址说明 · A0=2 · C0=4 · D→registers') : t('B stays in SMEM; C and D stay in registers.', 'B 留在 SMEM；C、D 留在 register。')}</text>
        <text x={phone ? 8 : 20} y={phone ? 52 : 76} class="action">{actionText}</text>

        {#if !phone}
          <rect x="20" y="100" width="420" height="390" rx="10" fill="var(--panel)" stroke="var(--line)" />
          <text x="36" y="126" class="boxtitle">SMEM · K-major · {TENSOR_PATH_HOPPER_SWIZZLE_BYTES} B swizzle</text>
          <text x="36" y="148" class="small">{t('K-major = K across each row · one group = 8 rows', 'K-major = K 沿每行向右 · 一组有 8 行')}</text>
          <g data-mech="hopper-b-tile" data-state={phase === 0 ? 'current' : 'complete'} data-values={`B0=${TENSOR_PATH_B0};at=${TENSOR_PATH_HOPPER_START_TEXT};layout=K-major;swizzle=${TENSOR_PATH_HOPPER_SWIZZLE_BYTES}B`} class:current-field={phase === 0}>
            <rect x="40" y="170" width="380" height="112" rx="8" fill={phase === 0 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} />
            <text x="54" y="194" class="small strong">group 0 · start {TENSOR_PATH_HOPPER_START_TEXT}</text>
            {#each Array(TENSOR_PATH_HOPPER_GROUP_ROWS) as _, row}
              <rect data-hopper-row={`0-${row}`} x="54" y={206 + row * 8} width="150" height="5" rx="1" fill="var(--bg)" stroke="var(--line)" />
            {/each}
            <text x="230" y="222" class="total">B0={TENSOR_PATH_B0}</text>
            <text x="230" y="248" class="small">{TENSOR_PATH_HOPPER_GROUP_ROWS} rows × {TENSOR_PATH_HOPPER_ROW_BYTES} B</text>
          </g>
          <g data-mech="hopper-next-group" data-state={ruleState(2)} data-values={`${TENSOR_PATH_HOPPER_GROUP_ROWS}x${TENSOR_PATH_HOPPER_ROW_BYTES}=${TENSOR_PATH_HOPPER_GROUP_BYTES};sdo=${TENSOR_PATH_HOPPER_SDO};${TENSOR_PATH_HOPPER_SDO}x${TENSOR_PATH_HOPPER_ADDRESS_UNIT_BYTES}=${TENSOR_PATH_HOPPER_GROUP_BYTES};next=${TENSOR_PATH_HOPPER_NEXT_GROUP_TEXT}`} class:current-field={phase === 2}>
            <rect x="40" y="300" width="380" height="112" rx="8" fill={phase === 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} />
            <text x="54" y="324" class="small strong">{phase >= 2 ? `next group · ${TENSOR_PATH_HOPPER_NEXT_GROUP_TEXT}` : 'next group · address ?'}</text>
            {#each Array(TENSOR_PATH_HOPPER_GROUP_ROWS) as _, row}
              <rect data-hopper-row={`1-${row}`} x="54" y={336 + row * 8} width="150" height="5" rx="1" fill="var(--bg)" stroke="var(--line)" />
            {/each}
            <text x="230" y="352" class="small">{TENSOR_PATH_HOPPER_GROUP_ROWS} rows × {TENSOR_PATH_HOPPER_ROW_BYTES} B</text>
            {#if phase >= 2}<text x="230" y="378" class="mono">+{TENSOR_PATH_HOPPER_NEXT_GROUP_TEXT}</text>{/if}
          </g>
          {#if phase >= 2}
            <text x="54" y="442" class="small">{TENSOR_PATH_HOPPER_GROUP_ROWS}×{TENSOR_PATH_HOPPER_ROW_BYTES}={TENSOR_PATH_HOPPER_GROUP_BYTES.toLocaleString('en-US')} B · sdo {TENSOR_PATH_HOPPER_SDO}×{TENSOR_PATH_HOPPER_ADDRESS_UNIT_BYTES}={TENSOR_PATH_HOPPER_GROUP_BYTES.toLocaleString('en-US')} B</text>
            <text x="54" y="468" class="total">next = {TENSOR_PATH_HOPPER_START_TEXT} + {TENSOR_PATH_HOPPER_GROUP_BYTES.toLocaleString('en-US')} B = {TENSOR_PATH_HOPPER_NEXT_GROUP_TEXT}</text>
          {/if}

          <g data-mech="hopper-descriptor" data-state={ruleState(1)} data-values={`bits=${TENSOR_PATH_HOPPER_DESCRIPTOR_BITS};start=${TENSOR_PATH_HOPPER_START_TEXT};ldo=${TENSOR_PATH_HOPPER_LDO};sdo=${TENSOR_PATH_HOPPER_SDO};base=${TENSOR_PATH_HOPPER_BASE_OFFSET};swizzle=${TENSOR_PATH_HOPPER_SWIZZLE_BYTES}B;unit=${TENSOR_PATH_HOPPER_ADDRESS_UNIT_BYTES}B;tmaRow=${TENSOR_PATH_HOPPER_TMA_ROW};tmaSlot=${TENSOR_PATH_HOPPER_TMA_SLOT};wrongSlot=${TENSOR_PATH_HOPPER_MISMATCH_SLOT};wrongChunk=${TENSOR_PATH_HOPPER_MISMATCH_CHUNK};wrongB=${TENSOR_PATH_HOPPER_MISMATCH_B0}`} class:current-field={phase === 1}>
            <rect x="460" y="100" width="240" height="390" rx="10" fill={phase === 1 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
            <text x="476" y="126" class="boxtitle">{TENSOR_PATH_HOPPER_DESCRIPTOR_BITS}-bit descriptor</text>
            <text x="476" y="148" class="small">{t('recipe held in a register', 'register 里的寻址说明')}</text>
            {#if phase >= 1}
              <text x="476" y="184" class="mono">start = {TENSOR_PATH_HOPPER_START_TEXT} · first byte</text>
              <text x="476" y="216" class="mono">ldo = {TENSOR_PATH_HOPPER_LDO} · fixed jump in group</text>
              <text x="476" y="248" class="mono">sdo = {TENSOR_PATH_HOPPER_SDO} · next 8-row group</text>
              <text x="476" y="280" class="mono">base offset = {TENSOR_PATH_HOPPER_BASE_OFFSET} · pattern edge</text>
              <text x="476" y="312" class="mono">swizzle = {TENSOR_PATH_HOPPER_SWIZZLE_BYTES} B · moved slots</text>
              <text x="476" y="340" class="small">Ch. 46 Step 5 · row {TENSOR_PATH_HOPPER_TMA_ROW}</text>
              <text x="476" y="364" class="small">slot = {TENSOR_PATH_HOPPER_TMA_LOGICAL_CHUNK} XOR ({TENSOR_PATH_HOPPER_TMA_ROW} mod 8) = {TENSOR_PATH_HOPPER_TMA_SLOT}</text>
              <text x="476" y="388" class="small">slot {TENSOR_PATH_HOPPER_MISMATCH_SLOT} holds logical {TENSOR_PATH_HOPPER_MISMATCH_CHUNK} = {TENSOR_PATH_HOPPER_MISMATCH_B0}</text>
              <text x="476" y="420" class="small">start / ldo / sdo: {TENSOR_PATH_HOPPER_ADDRESS_UNIT_BYTES} B units</text>
              <text x="476" y="448" class="small">{t('descriptor ≠ matrix data', 'descriptor 不是矩阵数据')}</text>
            {/if}
          </g>

          <g data-mech="blue-key">
            <rect x="580" y="466" width="12" height="12" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="598" y="478" class="tag">{t('blue = current', '蓝 = 当前')}</text>
          </g>

          <g data-mech="hopper-mismatch" data-state={ruleState(3)} data-values={`row=${TENSOR_PATH_HOPPER_TMA_ROW};request=${TENSOR_PATH_HOPPER_TMA_LOGICAL_CHUNK};slot=${TENSOR_PATH_HOPPER_MISMATCH_SLOT};read=${TENSOR_PATH_HOPPER_MISMATCH_CHUNK};B=${TENSOR_PATH_HOPPER_MISMATCH_B0};D=${TENSOR_PATH_HOPPER_MISMATCH_D0}`} class:current-field={phase === 3}>
            <rect x="20" y="510" width="330" height="126" rx="10" fill={phase === 3 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 3 ? 'var(--accent)' : 'var(--line)'} />
            <text x="36" y="534" class="boxtitle">WRONG · no swizzle</text>
            {#if phase >= 3}
              <text x="36" y="556" class="small">same WGMMA · row {TENSOR_PATH_HOPPER_TMA_ROW} · logical {TENSOR_PATH_HOPPER_TMA_LOGICAL_CHUNK}</text>
              <text x="36" y="578" class="small">slot {TENSOR_PATH_HOPPER_MISMATCH_SLOT} → logical {TENSOR_PATH_HOPPER_MISMATCH_CHUNK} = {TENSOR_PATH_HOPPER_MISMATCH_B0}</text>
              <text x="36" y="604" class="small strong">Dwrong = {TENSOR_PATH_A0} × {TENSOR_PATH_HOPPER_MISMATCH_B0} + {TENSOR_PATH_C0} = {TENSOR_PATH_HOPPER_MISMATCH_D0} ≠ {TENSOR_PATH_D0}</text>
            {/if}
          </g>
          <g data-mech="hopper-wgmma" data-state={ruleState(4)} data-values={`A0=${TENSOR_PATH_A0}@registers;B0=${TENSOR_PATH_B0}@SMEM;C0=${TENSOR_PATH_C0}@registers;row=${TENSOR_PATH_HOPPER_TMA_ROW};slot=${TENSOR_PATH_HOPPER_TMA_SLOT};logical=${TENSOR_PATH_HOPPER_TMA_LOGICAL_CHUNK};warps=${WGMMA_WARPGROUP_WARPS};threadsPerWarp=${WGMMA_WARP_THREADS};threads=${WGMMA_WARPGROUP_THREADS};scope=warpgroup`} class:current-field={phase === 4}>
            <rect x="370" y="510" width="330" height="126" rx="10" fill={phase === 4 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 4 ? 'var(--accent)' : 'var(--line)'} />
            <text x="386" y="532" class="boxtitle">wgmma · MATCH · {TENSOR_PATH_HOPPER_SWIZZLE_BYTES} B</text>
            {#if phase >= 4}
              <text x="386" y="554" class="small">{t(`warpgroup: ${WGMMA_WARPGROUP_WARPS} × ${WGMMA_WARP_THREADS} = ${WGMMA_WARPGROUP_THREADS} threads · together`, `warpgroup：${WGMMA_WARPGROUP_WARPS}×${WGMMA_WARP_THREADS}=${WGMMA_WARPGROUP_THREADS} 线程 · 一起执行`)}</text>
              <text x="386" y="576" class="small">A0={TENSOR_PATH_A0} · C0={TENSOR_PATH_C0} · row {TENSOR_PATH_HOPPER_TMA_ROW}</text>
              <text x="386" y="596" class="small">logical {TENSOR_PATH_HOPPER_TMA_LOGICAL_CHUNK} → slot {TENSOR_PATH_HOPPER_TMA_SLOT} → B0={TENSOR_PATH_B0}</text>
            {/if}
          </g>
          <g data-mech="hopper-result" data-state={phase >= 5 ? 'current' : 'waiting'} data-values={`D0=${TENSOR_PATH_D0};at=registers;consumer=output processing`} class:current-field={phase === 5}>
            {#if phase >= 5}
              <rect x="378" y="606" width="314" height="26" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="386" y="624" class="small strong">D0={TENSOR_PATH_D0} = {TENSOR_PATH_A0}×{TENSOR_PATH_B0}+{TENSOR_PATH_C0} → registers → output</text>
            {/if}
          </g>
        {:else}
          <rect x="6" y="64" width="288" height="110" rx="8" fill="var(--panel)" stroke="var(--line)" />
          <text x="14" y="80" class="boxtitle">{t('K-major = K across rows', 'K-major = K 沿每行向右')} · {TENSOR_PATH_HOPPER_GROUP_ROWS}×{TENSOR_PATH_HOPPER_ROW_BYTES} B</text>
          <g data-mech="hopper-b-tile" data-state={phase === 0 ? 'current' : 'complete'} data-values={`B0=${TENSOR_PATH_B0};at=${TENSOR_PATH_HOPPER_START_TEXT};layout=K-major;swizzle=${TENSOR_PATH_HOPPER_SWIZZLE_BYTES}B`} class:current-field={phase === 0}>
            <rect x="14" y="94" width="130" height="52" rx="6" fill={phase === 0 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} />
            <text x="20" y="108" class="tiny strong">group 0 · {TENSOR_PATH_HOPPER_START_TEXT}</text>
            <text x="20" y="128" class="tiny">B0={TENSOR_PATH_B0} · {TENSOR_PATH_HOPPER_GROUP_ROWS}×{TENSOR_PATH_HOPPER_ROW_BYTES} B</text>
          </g>
          <g data-mech="hopper-next-group" data-state={ruleState(2)} data-values={`${TENSOR_PATH_HOPPER_GROUP_ROWS}x${TENSOR_PATH_HOPPER_ROW_BYTES}=${TENSOR_PATH_HOPPER_GROUP_BYTES};sdo=${TENSOR_PATH_HOPPER_SDO};${TENSOR_PATH_HOPPER_SDO}x${TENSOR_PATH_HOPPER_ADDRESS_UNIT_BYTES}=${TENSOR_PATH_HOPPER_GROUP_BYTES};next=${TENSOR_PATH_HOPPER_NEXT_GROUP_TEXT}`} class:current-field={phase === 2}>
            <rect x="156" y="94" width="130" height="52" rx="6" fill={phase === 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} />
            <text x="162" y="108" class="tiny strong">{phase >= 2 ? `next · ${TENSOR_PATH_HOPPER_NEXT_GROUP_TEXT}` : 'next group · ?'}</text>
            {#if phase >= 2}<text x="162" y="128" class="tiny">sdo {TENSOR_PATH_HOPPER_SDO}×{TENSOR_PATH_HOPPER_ADDRESS_UNIT_BYTES}={TENSOR_PATH_HOPPER_GROUP_BYTES.toLocaleString('en-US')} B</text>{/if}
          </g>
          {#if phase >= 2}
            <text x="14" y="160" class="tiny">{TENSOR_PATH_HOPPER_GROUP_ROWS}×{TENSOR_PATH_HOPPER_ROW_BYTES}={TENSOR_PATH_HOPPER_GROUP_BYTES.toLocaleString('en-US')} B · next={TENSOR_PATH_HOPPER_NEXT_GROUP_TEXT}</text>
          {/if}

          <g data-mech="hopper-descriptor" data-state={ruleState(1)} data-values={`bits=${TENSOR_PATH_HOPPER_DESCRIPTOR_BITS};start=${TENSOR_PATH_HOPPER_START_TEXT};ldo=${TENSOR_PATH_HOPPER_LDO};sdo=${TENSOR_PATH_HOPPER_SDO};base=${TENSOR_PATH_HOPPER_BASE_OFFSET};swizzle=${TENSOR_PATH_HOPPER_SWIZZLE_BYTES}B;unit=${TENSOR_PATH_HOPPER_ADDRESS_UNIT_BYTES}B;tmaRow=${TENSOR_PATH_HOPPER_TMA_ROW};tmaSlot=${TENSOR_PATH_HOPPER_TMA_SLOT};wrongSlot=${TENSOR_PATH_HOPPER_MISMATCH_SLOT};wrongChunk=${TENSOR_PATH_HOPPER_MISMATCH_CHUNK};wrongB=${TENSOR_PATH_HOPPER_MISMATCH_B0}`} class:current-field={phase === 1}>
            <rect x="6" y="180" width="288" height="104" rx="8" fill={phase === 1 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
            <text x="14" y="196" class="boxtitle">{TENSOR_PATH_HOPPER_DESCRIPTOR_BITS}-bit descriptor@register · {TENSOR_PATH_HOPPER_SWIZZLE_BYTES} B</text>
            {#if phase >= 1}
              <text x="14" y="216" class="tiny">start={TENSOR_PATH_HOPPER_START_TEXT} · ldo={TENSOR_PATH_HOPPER_LDO} · fixed jump</text>
              <text x="14" y="236" class="tiny">sdo={TENSOR_PATH_HOPPER_SDO} · base={TENSOR_PATH_HOPPER_BASE_OFFSET} · pattern edge</text>
              <text x="14" y="256" class="tiny">{TENSOR_PATH_HOPPER_ADDRESS_UNIT_BYTES} B units · first byte · Ch.46 Step5 r{TENSOR_PATH_HOPPER_TMA_ROW}</text>
              <text x="14" y="276" class="tiny">{TENSOR_PATH_HOPPER_TMA_LOGICAL_CHUNK} XOR {TENSOR_PATH_HOPPER_TMA_ROW}=slot {TENSOR_PATH_HOPPER_TMA_SLOT} · slot {TENSOR_PATH_HOPPER_MISMATCH_SLOT}=logical {TENSOR_PATH_HOPPER_MISMATCH_CHUNK}({TENSOR_PATH_HOPPER_MISMATCH_B0})</text>
            {/if}
          </g>
          <g data-mech="blue-key">
            <rect x="230" y="10" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="246" y="19" class="tag">{t('blue', '蓝')}</text>
          </g>

          <g data-mech="hopper-mismatch" data-state={ruleState(3)} data-values={`row=${TENSOR_PATH_HOPPER_TMA_ROW};request=${TENSOR_PATH_HOPPER_TMA_LOGICAL_CHUNK};slot=${TENSOR_PATH_HOPPER_MISMATCH_SLOT};read=${TENSOR_PATH_HOPPER_MISMATCH_CHUNK};B=${TENSOR_PATH_HOPPER_MISMATCH_B0};D=${TENSOR_PATH_HOPPER_MISMATCH_D0}`} class:current-field={phase === 3}>
            <rect x="6" y="290" width="288" height="40" rx="7" fill={phase === 3 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 3 ? 'var(--accent)' : 'var(--line)'} />
            <text x="14" y="306" class="tiny strong">WRONG wgmma · logical {TENSOR_PATH_HOPPER_TMA_LOGICAL_CHUNK} · no swizzle</text>
            {#if phase >= 3}
              <text x="14" y="326" class="tiny">slot {TENSOR_PATH_HOPPER_MISMATCH_SLOT}=chunk {TENSOR_PATH_HOPPER_MISMATCH_CHUNK}({TENSOR_PATH_HOPPER_MISMATCH_B0}) · Dwrong={TENSOR_PATH_A0}×{TENSOR_PATH_HOPPER_MISMATCH_B0}+{TENSOR_PATH_C0}={TENSOR_PATH_HOPPER_MISMATCH_D0}</text>
            {/if}
          </g>
          <g data-mech="hopper-wgmma" data-state={ruleState(4)} data-values={`A0=${TENSOR_PATH_A0}@registers;B0=${TENSOR_PATH_B0}@SMEM;C0=${TENSOR_PATH_C0}@registers;row=${TENSOR_PATH_HOPPER_TMA_ROW};slot=${TENSOR_PATH_HOPPER_TMA_SLOT};logical=${TENSOR_PATH_HOPPER_TMA_LOGICAL_CHUNK};warps=${WGMMA_WARPGROUP_WARPS};threadsPerWarp=${WGMMA_WARP_THREADS};threads=${WGMMA_WARPGROUP_THREADS};scope=warpgroup`} class:current-field={phase === 4}>
            <rect x="6" y="334" width="288" height="46" rx="7" fill={phase === 4 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 4 ? 'var(--accent)' : 'var(--line)'} />
            <text x="14" y="350" class="tiny strong">wgmma · warpgroup {WGMMA_WARPGROUP_WARPS}×{WGMMA_WARP_THREADS}={WGMMA_WARPGROUP_THREADS}</text>
          </g>
          <g data-mech="hopper-result" data-state={phase >= 5 ? 'current' : 'waiting'} data-values={`D0=${TENSOR_PATH_D0};at=registers;consumer=output processing`} class:current-field={phase === 5}>
            {#if phase >= 5}
              <text x="14" y="370" class="tiny strong" fill="var(--accent)">slot {TENSOR_PATH_HOPPER_TMA_SLOT}=chunk {TENSOR_PATH_HOPPER_TMA_LOGICAL_CHUNK}({TENSOR_PATH_B0}) · D0={TENSOR_PATH_A0}×{TENSOR_PATH_B0}+{TENSOR_PATH_C0}={TENSOR_PATH_D0}</text>
            {/if}
          </g>
        {/if}
        {#if phase >= 5}
          <text x={W / 2} y={phone ? H - 10 : H - 26} class="small" text-anchor="middle">{phone ? t('next: when can Blackwell read D0?', '下一步：Blackwell 何时能读 D0？') : t('Next · when can Blackwell read D0 from TMEM?', '下一步 · Blackwell 何时能读取 TMEM 中的 D0？')}</text>
        {/if}
        {#if !phone}<text x={W / 2} y={H - 10} class="footnote" text-anchor="middle">{t('constructed addresses and mismatch · no descriptor encoded or GPU ran', '构造地址与错读例 · 未编码 descriptor，未运行 GPU')}</text>{/if}
      {:else if step === 4}
        <text x={phone ? 8 : 20} y={phone ? 18 : 30} class="title">{phone ? t('Blackwell · two waits', 'Blackwell · 两次等待') : t('Blackwell · two waits before output reads D0', 'Blackwell · 输出读取 D0 前要等两次')}</text>
        <text x={phone ? 8 : 20} y={phone ? 34 : 52} class="label">{phone ? t('async = start now, finish later', 'async = 现在开始，稍后完成') : t('MMA = matrix multiply-add · async = start now, finish later', 'MMA = 矩阵乘加 · async = 现在开始，稍后完成')}</text>
        <text x={phone ? 8 : 20} y={phone ? 52 : 76} class="action">{actionText}</text>

        {#if !phone}
          <g data-mech="blackwell-async" data-state={phase === 0 ? 'current' : 'complete'} data-values={`waits=${TENSOR_PATH_BLACKWELL_WAIT_COUNT};mma=${TENSOR_PATH_BLACKWELL_MMA_WAITS};load=${TENSOR_PATH_BLACKWELL_LOAD_WAITS};async=start now,finish later`} class:current-field={phase === 0}>
            <rect x="20" y="96" width="680" height="56" rx="9" fill={phase === 0 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} />
            <text x="36" y="119" class="small">{TENSOR_PATH_BLACKWELL_WAIT_COUNT} waits = {TENSOR_PATH_BLACKWELL_MMA_WAITS} for MMA + {TENSOR_PATH_BLACKWELL_LOAD_WAITS} for the register load</text>
            <text x="36" y="140" class="small">{t('wait = do not read the result yet · async follows Ch. 46 Step 4', 'wait = 还不能读结果 · async 已在第 46 章第 4 步解释')}</text>
          </g>

          <g data-mech="blackwell-mma" data-state={ruleState(1)} data-values={`A0=${TENSOR_PATH_A0}@SMEM;B0=${TENSOR_PATH_B0}@SMEM;C0=${TENSOR_PATH_C0}@TMEM;instruction=tcgen05.mma`} class:current-field={phase === 1}>
            <rect x="20" y="176" width="160" height="250" rx="10" fill={phase === 1 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
            <text x="32" y="202" class="boxtitle">1 · MMA</text>
            <text x="32" y="230" class="mono">A0={TENSOR_PATH_A0} · B0={TENSOR_PATH_B0}</text>
            <text x="32" y="252" class="small">in SMEM</text>
            <text x="32" y="280" class="mono">C0={TENSOR_PATH_C0} in TMEM</text>
            {#if phase >= 1}
              <text x="32" y="318" class="small">tcgen05.mma</text>
              <text x="32" y="346" class="small">{phase === 1 ? t('running · wait', '运行中 · 等待') : t('complete', '已完成')}</text>
            {:else}
              <text x="32" y="330" class="small">{t('not started', '尚未开始')}</text>
            {/if}
            <text x="32" y="398" class="tag">TMEM = lane + column</text>
          </g>

          <g data-mech="blackwell-tmem-result" data-state={ruleState(2)} data-values={`D0=${TENSOR_PATH_D0};at=TMEM;consumer=tcgen05.ld`} class:current-field={phase === 2}>
            <rect x="190" y="176" width="160" height="250" rx="10" fill={phase === 2 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} />
            <text x="202" y="202" class="boxtitle">2 · TMEM RESULT</text>
            {#if phase >= 2}
              <text x="202" y="242" class="total">D0={TENSOR_PATH_D0}</text>
              <text x="202" y="270" class="small">{t('MMA complete', 'MMA 完成')}</text>
              <text x="202" y="306" class="mono">{TENSOR_PATH_A0}×{TENSOR_PATH_B0}+{TENSOR_PATH_C0}={TENSOR_PATH_D0}</text>
              <text x="202" y="352" class="small">{t('load may start', '可以开始装入')}</text>
            {:else}
              <text x="202" y="254" class="small">D0 · {t('not ready', '未准备好')}</text>
              <text x="202" y="294" class="small">{t('wait for MMA', '等待 MMA')}</text>
            {/if}
            <text x="202" y="398" class="tag">{t('result, not a register', '结果不在 register')}</text>
          </g>

          <g data-mech="blackwell-load" data-state={ruleState(3)} data-values={`D0=${TENSOR_PATH_D0};from=TMEM;to=registers;wait=tcgen05.wait::ld`} class:current-field={phase === 3}>
            <rect x="360" y="176" width="160" height="250" rx="10" fill={phase === 3 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 3 ? 'var(--accent)' : 'var(--line)'} />
            <text x="372" y="202" class="boxtitle">3 · REGISTER LOAD</text>
            <text x="372" y="230" class="small">tcgen05.ld</text>
            {#if phase >= 3}
              <text x="372" y="266" class="mono">D0={TENSOR_PATH_D0}</text>
              <text x="372" y="290" class="small">TMEM → registers</text>
              <text x="372" y="326" class="small">{phase === 3 ? t('load running', '装入中') : t('load complete', '装入完成')}</text>
            {:else}
              <text x="372" y="278" class="small">{t('load blocked', '装入未开始')}</text>
            {/if}
            <text x="372" y="366" class="small">{phase >= 4 ? t('usable after wait::ld', '等待后可以使用') : t('not usable yet', '尚不能使用')}</text>
            <text x="372" y="398" class="tag">{t('load is async too', '装入也是 async')}</text>
          </g>

          <g data-mech="blackwell-output" data-state={phase >= 4 ? 'current' : 'waiting'} data-values={`D0=${TENSOR_PATH_D0};at=registers;consumer=output processing`} class:current-field={phase === 4}>
            <rect x="530" y="176" width="160" height="250" rx="10" fill={phase === 4 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 4 ? 'var(--accent)' : 'var(--line)'} />
            <text x="542" y="202" class="boxtitle">4 · OUTPUT</text>
            <text x="542" y="230" class="small">tcgen05.wait::ld</text>
            <text x="542" y="254" class="tag">{t('wait for the load', '等待装入完成')}</text>
            {#if phase >= 4}
              <text x="542" y="292" class="small">{t('wait complete', '等待完成')}</text>
              <text x="542" y="326" class="total">D0={TENSOR_PATH_D0}</text>
              <text x="542" y="350" class="small">in registers</text>
              <text x="542" y="382" class="small">{t('output may read', '输出可以读取')}</text>
            {:else}
              <text x="542" y="322" class="small">{t('output blocked', '输出未开始')}</text>
            {/if}
          </g>

          <g data-mech="blue-key">
            <rect x="20" y="454" width="12" height="12" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="40" y="465" class="tag">{t('blue = current state', '蓝色 = 当前状态')}</text>
          </g>
          {#if phase >= 4}<text x="360" y="510" class="small" text-anchor="middle">{t('Next · where do A and B’s block multipliers live?', '下一步 · A、B 的按块乘数放在哪里？')}</text>{/if}
        {:else}
          <g data-mech="blackwell-async" data-state={phase === 0 ? 'current' : 'complete'} data-values={`waits=${TENSOR_PATH_BLACKWELL_WAIT_COUNT};mma=${TENSOR_PATH_BLACKWELL_MMA_WAITS};load=${TENSOR_PATH_BLACKWELL_LOAD_WAITS};async=start now,finish later`} class:current-field={phase === 0}>
            <text x="292" y="339" class="tag" text-anchor="end" fill={phase === 0 ? 'var(--accent)' : 'var(--fg)'}>{TENSOR_PATH_BLACKWELL_WAIT_COUNT} waits = {TENSOR_PATH_BLACKWELL_MMA_WAITS} MMA + {TENSOR_PATH_BLACKWELL_LOAD_WAITS} load</text>
          </g>
          <g data-mech="blackwell-mma" data-state={ruleState(1)} data-values={`A0=${TENSOR_PATH_A0}@SMEM;B0=${TENSOR_PATH_B0}@SMEM;C0=${TENSOR_PATH_C0}@TMEM;instruction=tcgen05.mma`} class:current-field={phase === 1}>
            <rect x="6" y="70" width="288" height="56" rx="7" fill={phase === 1 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
            <text x="14" y="82" class="boxtitle">1 MMA = {t('matrix multiply-add', '矩阵乘加')}</text>
            <text x="14" y="97" class="small">A0={TENSOR_PATH_A0},B0={TENSOR_PATH_B0}: SMEM · C0={TENSOR_PATH_C0}: TMEM</text>
            {#if phase >= 1}<text x="14" y="121" class="tiny">tcgen05.mma · {phase === 1 ? t('running', '运行中') : t('complete', '完成')}</text>{:else}<text x="14" y="121" class="tiny">{t('not started', '尚未开始')}</text>{/if}
          </g>
          <g data-mech="blackwell-tmem-result" data-state={ruleState(2)} data-values={`D0=${TENSOR_PATH_D0};at=TMEM;consumer=tcgen05.ld`} class:current-field={phase === 2}>
            <rect x="6" y="132" width="288" height="56" rx="7" fill={phase === 2 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} />
            <text x="14" y="145" class="boxtitle">2 TMEM = lane + column</text>
            {#if phase >= 2}
              <text x="14" y="160" class="mono">D0={TENSOR_PATH_D0} = {TENSOR_PATH_A0}×{TENSOR_PATH_B0}+{TENSOR_PATH_C0}</text>
              <text x="14" y="176" class="small">{t('MMA complete · load may start', 'MMA 完成 · 可以开始装入')}</text>
            {:else}<text x="14" y="169" class="small">D0 · {t('not ready; wait for MMA', '未准备好；等待 MMA')}</text>{/if}
          </g>
          <g data-mech="blackwell-load" data-state={ruleState(3)} data-values={`D0=${TENSOR_PATH_D0};from=TMEM;to=registers;wait=tcgen05.wait::ld`} class:current-field={phase === 3}>
            <rect x="6" y="194" width="288" height="56" rx="7" fill={phase === 3 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 3 ? 'var(--accent)' : 'var(--line)'} />
            <text x="14" y="207" class="boxtitle">3 LOAD · tcgen05.ld</text>
            {#if phase >= 3}
              <text x="14" y="222" class="mono">D0={TENSOR_PATH_D0}: TMEM → registers</text>
              <text x="14" y="238" class="small">{phase === 3 ? t('load running · not usable yet', '装入中 · 尚不能使用') : t('load complete', '装入完成')}</text>
            {:else}<text x="14" y="231" class="small">{t('load blocked · registers not usable', '装入未开始 · register 不能用')}</text>{/if}
          </g>
          <g data-mech="blackwell-output" data-state={phase >= 4 ? 'current' : 'waiting'} data-values={`D0=${TENSOR_PATH_D0};at=registers;consumer=output processing`} class:current-field={phase === 4}>
            <rect x="6" y="256" width="288" height="64" rx="7" fill={phase === 4 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 4 ? 'var(--accent)' : 'var(--line)'} />
            <text x="14" y="269" class="boxtitle">4 OUTPUT · tcgen05.wait::ld</text>
            {#if phase >= 4}
              <text x="14" y="284" class="small">{t('load wait complete', '装入等待完成')}</text>
              <text x="14" y="299" class="mono">D0={TENSOR_PATH_D0} → registers</text>
              <text x="14" y="313" class="small">{t('output may read', '输出可以读取')}</text>
            {:else}<text x="14" y="292" class="small">{t('output blocked · load must finish', '输出未开始 · 必须等装入完成')}</text>{/if}
          </g>
          <g data-mech="blue-key">
            <rect x="8" y="330" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="24" y="339" class="tag">{t('blue = current state', '蓝色 = 当前状态')}</text>
          </g>
          {#if phase >= 4}<text x="150" y="366" class="small" text-anchor="middle">{t('next: where do A/B block multipliers live?', '下一步：A、B 的按块乘数放在哪里？')}</text>{/if}
        {/if}
        <text x={W / 2} y={H - 10} class="footnote" text-anchor="middle">{t('constructed record · no instruction or GPU ran', '构造记录 · 未运行指令或 GPU')}</text>
      {:else}
        <text x={phone ? 8 : 20} y={phone ? 18 : 30} class="title">{phone ? t('Scale factors → TMEM', 'scale factor → TMEM') : t('Blackwell · scale factors take one extra hop', 'Blackwell · scale factor 多走一步')}</text>
        <text x={phone ? 8 : 20} y={phone ? 34 : 52} class="label">{phone ? t('A,B direct · scales copied to TMEM', 'A、B 直接读 · 乘数复制到 TMEM') : t('A and B enter from SMEM; their block multipliers must also reach TMEM.', 'A、B 从 SMEM 进入指令，按块乘数还必须到达 TMEM。')}</text>
        <text x={phone ? 8 : 20} y={phone ? 52 : 76} class="action">{actionText}</text>

        <g data-mech="scale-definition" data-state={phase === 0 ? 'current' : 'complete'} data-values={`SFA0=${TENSOR_PATH_SFA0};SFB0=${TENSOR_PATH_SFB0};scaledA=${TENSOR_PATH_SCALED_A0};scaledB=${TENSOR_PATH_SCALED_B0}`} class:current-field={phase === 0}>
          <rect data-scale-card x={phone ? 6 : 20} y={phone ? 64 : 96} width={phone ? 288 : 680} height={phone ? 70 : 92} rx="9" fill={phase === 0 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} />
          {#if phone}
            <text x="14" y="79" class="small">{t('scale factor = 1 multiplier per K block', 'scale factor = 一个 K 块共用的乘数')}</text>
            <text x="14" y="96" class="small">{t('K block shares it · SFA→A · SFB→B', 'K 块共用乘数 · SFA→A · SFB→B')}</text>
            <text x="14" y="119" class="mono">SFA0={TENSOR_PATH_SFA0}: 2→{TENSOR_PATH_SCALED_A0} · SFB0={TENSOR_PATH_SFB0}: 3→{TENSOR_PATH_SCALED_B0}</text>
          {:else}
            <text x="36" y="120" class="small">{t('scale factor = one multiplier shared by every K element in a block', 'scale factor = 一个 K 块中每个元素共用的乘数')}</text>
            <text x="36" y="144" class="small">{t('SFA scales A rows · SFB scales B columns · one scalar from each block', 'SFA 乘 A 的行 · SFB 乘 B 的列 · 本例从每块各取一个元素')}</text>
            <text x="36" y="172" class="mono">SFA0={TENSOR_PATH_SFA0}: A0 {TENSOR_PATH_A0}→{TENSOR_PATH_SCALED_A0} · SFB0={TENSOR_PATH_SFB0}: B0 {TENSOR_PATH_B0}→{TENSOR_PATH_SCALED_B0}</text>
          {/if}
        </g>

        <rect x={phone ? 6 : 20} y={phone ? 140 : 208} width={phone ? 288 : 680} height={phone ? 148 : 296} rx="10" fill="var(--panel)" stroke="var(--line)" />
        <text x={phone ? 14 : 36} y={phone ? 150 : 234} class="boxtitle">{t('DATA PATH', '数据路径')}</text>
        <g data-mech="blue-key">
          <rect x={phone ? 202 : 560} y={phone ? 140 : 222} width={phone ? 10 : 12} height={phone ? 10 : 12} rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 218 : 578} y={phone ? 151 : 234} class="tag">{t('blue = current', '蓝色 = 当前')}</text>
        </g>

        {#if !phone}
          <g data-mech="scale-input" data-state={ruleState(1)} data-values={`A0=${TENSOR_PATH_A0};B0=${TENSOR_PATH_B0};SFA0=${TENSOR_PATH_SFA0};SFB0=${TENSOR_PATH_SFB0};at=GMEM`} class:current-field={phase === 1}>
            <rect x="36" y="272" width="128" height="116" rx="8" fill={phase === 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
            <text x="46" y="292" class="boxtitle">GMEM · global</text>
          </g>
          <g data-mech="scale-tma" data-state={ruleState(2)} data-values={`A0=${TENSOR_PATH_A0};B0=${TENSOR_PATH_B0};SFA0=${TENSOR_PATH_SFA0};SFB0=${TENSOR_PATH_SFB0};from=GMEM;to=SMEM`} class:current-field={phase === 2}>
            <text x="184" y="258" class="tag" text-anchor="middle" fill={phase === 2 ? 'var(--accent)' : 'var(--fg)'}>TMA</text>
            <text x="184" y="314" class="total" text-anchor="middle" fill={phase === 2 ? 'var(--accent)' : 'var(--fg)'}>→</text>
            <rect x="204" y="272" width="140" height="116" rx="8" fill={phase === 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} />
            <text x="214" y="292" class="boxtitle">SMEM</text>
          </g>
          <g data-mech="scale-cp" data-state={ruleState(3)} data-values={`SFA0=${TENSOR_PATH_SFA0};SFB0=${TENSOR_PATH_SFB0};from=SMEM;to=TMEM;instruction=tcgen05.cp`} class:current-field={phase === 3}>
            <text x="364" y="258" class="tag" text-anchor="middle" fill={phase === 3 ? 'var(--accent)' : 'var(--fg)'}>tcgen05.cp</text>
            <text x="364" y="314" class="total" text-anchor="middle" fill={phase === 3 ? 'var(--accent)' : 'var(--fg)'}>→</text>
            <rect x="384" y="272" width="140" height="116" rx="8" fill={phase === 3 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 3 ? 'var(--accent)' : 'var(--line)'} />
            <text x="394" y="292" class="boxtitle">TMEM</text>
          </g>
          <text x="544" y="258" class="tag" text-anchor="middle">scales</text>
          <text x="544" y="314" class="total" text-anchor="middle">→</text>

          {#if phase >= 1}
            <g data-mech="ab-record" data-state={phase === 1 ? 'gmem' : 'smem'} data-values={`A0=${TENSOR_PATH_A0};B0=${TENSOR_PATH_B0};at=${phase === 1 ? 'GMEM' : 'SMEM'}`}>
              <text x={phase === 1 ? 46 : 214} y="322" class="small">A0={TENSOR_PATH_A0} B0={TENSOR_PATH_B0}</text>
            </g>
            <g data-mech="scale-record" data-state={phase === 1 ? 'gmem' : phase === 2 ? 'smem' : 'tmem'} data-values={`SFA0=${TENSOR_PATH_SFA0};SFB0=${TENSOR_PATH_SFB0};at=${phase === 1 ? 'GMEM' : phase === 2 ? 'SMEM' : 'TMEM'}`}>
              <text x={phase === 1 ? 46 : phase === 2 ? 214 : 394} y={phase >= 3 ? 322 : 346} class="small" fill={phase <= 3 ? 'var(--accent)' : 'var(--fg)'}>SFA0={TENSOR_PATH_SFA0} SFB0={TENSOR_PATH_SFB0}</text>
            </g>
          {/if}
          {#if phase >= 3}
            <text x="214" y="346" class="small">SFA,SFB → TMEM</text>
            <path d="M274 388 V438 H624 V392" fill="none" stroke="var(--line)" />
            <text x="450" y="428" class="small" text-anchor="middle">{t('A,B direct · no TMEM hop', 'A、B 直接进入 · 不经过 TMEM')}</text>
            <text x="624" y="414" class="total" text-anchor="middle">↑</text>
          {/if}
          <text x="394" y="346" class="small">C0={TENSOR_PATH_C0}</text>

          <g data-mech="scale-mma" data-state={phase < 4 ? 'waiting' : phase === 4 ? 'current' : 'complete'} data-values={`scaledA=${TENSOR_PATH_SCALED_A0};scaledB=${TENSOR_PATH_SCALED_B0};C0=${TENSOR_PATH_C0};D0=${TENSOR_PATH_SCALED_D0};result=TMEM`} class:current-field={phase === 4}>
            <rect x="564" y="272" width="120" height="116" rx="8" fill={phase === 4 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 4 ? 'var(--accent)' : 'var(--line)'} />
            <text x="574" y="292" class="boxtitle">tcgen05.mma</text>
            {#if phase >= 4}
              <text x="394" y="372" class="total" fill={phase === 4 ? 'var(--accent)' : 'var(--fg)'}>D0={TENSOR_PATH_SCALED_D0}</text>
              <text x="574" y="322" class="small">A,B: SMEM</text>
              <text x="574" y="346" class="small">scales: TMEM</text>
              <text x="574" y="372" class="mono">{TENSOR_PATH_SCALED_A0}×{TENSOR_PATH_SCALED_B0}+{TENSOR_PATH_C0}={TENSOR_PATH_SCALED_D0}</text>
            {:else}
              <text x="574" y="330" class="small">{t('waiting for scales', '等待乘数')}</text>
            {/if}
          </g>
          <text x="36" y="474" class="small">{t('TMA = bulk copy into SMEM · tcgen05.cp = copy scale factors into TMEM', 'TMA = 批量搬入 SMEM · tcgen05.cp = 把 scale factor 复制到 TMEM')}</text>
        {:else}
          <g data-mech="scale-input" data-state={ruleState(1)} data-values={`A0=${TENSOR_PATH_A0};B0=${TENSOR_PATH_B0};SFA0=${TENSOR_PATH_SFA0};SFB0=${TENSOR_PATH_SFB0};at=GMEM`} class:current-field={phase === 1}>
            <rect x="6" y="174" width="60" height="64" rx="6" fill={phase === 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
            <text x="12" y="188" class="boxtitle">GMEM</text>
          </g>
          <g data-mech="scale-tma" data-state={ruleState(2)} data-values={`A0=${TENSOR_PATH_A0};B0=${TENSOR_PATH_B0};SFA0=${TENSOR_PATH_SFA0};SFB0=${TENSOR_PATH_SFB0};from=GMEM;to=SMEM`} class:current-field={phase === 2}>
            <text x="72" y="172" class="tiny" text-anchor="middle" fill={phase === 2 ? 'var(--accent)' : 'var(--fg)'}>TMA</text>
            <text x="72" y="196" class="small" text-anchor="middle" fill={phase === 2 ? 'var(--accent)' : 'var(--fg)'}>→</text>
            <rect x="78" y="174" width="68" height="64" rx="6" fill={phase === 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} />
            <text x="84" y="188" class="boxtitle">SMEM</text>
          </g>
          <g data-mech="scale-cp" data-state={ruleState(3)} data-values={`SFA0=${TENSOR_PATH_SFA0};SFB0=${TENSOR_PATH_SFB0};from=SMEM;to=TMEM;instruction=tcgen05.cp`} class:current-field={phase === 3}>
            <text x="152" y="172" class="tiny" text-anchor="middle" fill={phase === 3 ? 'var(--accent)' : 'var(--fg)'}>cp</text>
            <text x="152" y="196" class="small" text-anchor="middle" fill={phase === 3 ? 'var(--accent)' : 'var(--fg)'}>→</text>
            <rect x="158" y="174" width="68" height="64" rx="6" fill={phase === 3 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 3 ? 'var(--accent)' : 'var(--line)'} />
            <text x="164" y="188" class="boxtitle">TMEM</text>
          </g>
          <text x="232" y="172" class="tiny" text-anchor="middle">SF</text>
          <text x="232" y="196" class="small" text-anchor="middle">→</text>

          {#if phase >= 1}
            <g data-mech="ab-record" data-state={phase === 1 ? 'gmem' : 'smem'} data-values={`A0=${TENSOR_PATH_A0};B0=${TENSOR_PATH_B0};at=${phase === 1 ? 'GMEM' : 'SMEM'}`}>
              <text x={phase === 1 ? 12 : 84} y="204" class="small">A,B</text>
            </g>
            <g data-mech="scale-record" data-state={phase === 1 ? 'gmem' : phase === 2 ? 'smem' : 'tmem'} data-values={`SFA0=${TENSOR_PATH_SFA0};SFB0=${TENSOR_PATH_SFB0};at=${phase === 1 ? 'GMEM' : phase === 2 ? 'SMEM' : 'TMEM'}`}>
              <text x={phase === 1 ? 12 : phase === 2 ? 84 : 164} y={phase >= 3 ? 204 : 220} class="small" fill={phase <= 3 ? 'var(--accent)' : 'var(--fg)'}>{phase >= 3 ? 'SF,C0' : 'SFA,SFB'}</text>
            </g>
          {/if}
          {#if phase >= 3}
            <path d="M112 238 V258 H266 V240" fill="none" stroke="var(--line)" />
            <text x="150" y="270" class="small" text-anchor="middle">{phase === 3 ? t('A,B direct · tcgen05.cp: SF→TMEM', 'A、B 直接读 · tcgen05.cp：乘数→TMEM') : t(`tcgen05.cp→TMEM→tcgen05.mma: ${TENSOR_PATH_SCALED_A0}×${TENSOR_PATH_SCALED_B0}+${TENSOR_PATH_C0}=${TENSOR_PATH_SCALED_D0}`, `tcgen05.cp→TMEM→tcgen05.mma：${TENSOR_PATH_SCALED_A0}×${TENSOR_PATH_SCALED_B0}+${TENSOR_PATH_C0}=${TENSOR_PATH_SCALED_D0}`)}</text>
          {/if}

          <g data-mech="scale-mma" data-state={phase < 4 ? 'waiting' : phase === 4 ? 'current' : 'complete'} data-values={`scaledA=${TENSOR_PATH_SCALED_A0};scaledB=${TENSOR_PATH_SCALED_B0};C0=${TENSOR_PATH_C0};D0=${TENSOR_PATH_SCALED_D0};result=TMEM`} class:current-field={phase === 4}>
            <rect x="238" y="174" width="56" height="64" rx="6" fill={phase === 4 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 4 ? 'var(--accent)' : 'var(--line)'} />
            <text x="242" y="188" class="boxtitle">MMA</text>
            {#if phase >= 4}
              <text x="164" y="226" class="small" fill={phase === 4 ? 'var(--accent)' : 'var(--fg)'}>D0={TENSOR_PATH_SCALED_D0}</text>
              <text x="242" y="210" class="tiny">A,B+SF</text>
              <text x="242" y="230" class="tiny">D={TENSOR_PATH_SCALED_D0}</text>
            {:else}
              <text x="242" y="214" class="tiny">{t('wait SF', '等乘数')}</text>
            {/if}
          </g>
        {/if}

        <g data-mech="generation-summary" data-state={phase === FINAL_PHASE ? 'current' : 'waiting'} data-values="Ampere=D@registers;Hopper=D@registers;Blackwell=D+scales@TMEM" class:current-field={phase === FINAL_PHASE}>
          <rect data-scale-card x={phone ? 6 : 20} y={phone ? 294 : 516} width={phone ? 288 : 680} height={phone ? 64 : 124} rx="9" fill={phase === FINAL_PHASE ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === FINAL_PHASE ? 'var(--accent)' : 'var(--line)'} />
          {#if phone}
            <text x="14" y="310" class="small">AMPERE · A,B,C,D: registers</text>
            <text x="14" y="330" class="small">HOPPER · B: SMEM+descriptor · D: registers</text>
            <text x="14" y="350" class="small">BLACKWELL · scales+D: TMEM</text>
          {:else}
            <text x="100" y="542" class="boxtitle" text-anchor="middle">AMPERE</text>
            <text x="360" y="542" class="boxtitle" text-anchor="middle">HOPPER</text>
            <text x="600" y="542" class="boxtitle" text-anchor="middle">BLACKWELL</text>
            {#if phase >= 5}
              <text x="100" y="570" class="small" text-anchor="middle">A,B,C: registers</text>
              <text x="100" y="596" class="small" text-anchor="middle">D: registers</text>
              <text x="100" y="620" class="tag" text-anchor="middle">ldmatrix builds inputs</text>
              <text x="360" y="570" class="small" text-anchor="middle">B: SMEM + descriptor</text>
              <text x="360" y="596" class="small" text-anchor="middle">D: registers</text>
              <text x="360" y="620" class="tag" text-anchor="middle">A: registers or SMEM</text>
              <text x="600" y="570" class="small" text-anchor="middle">A,B: SMEM + descriptors</text>
              <text x="600" y="596" class="small" text-anchor="middle">D + scale factors: TMEM</text>
              <text x="600" y="620" class="tag" text-anchor="middle">tcgen05.ld → output</text>
            {/if}
          {/if}
        </g>
        {#if phase >= 5}
          <text x={W / 2} y={H - 26} class="footnote" text-anchor="middle">{phone ? t('next draft: K slices update one TMEM result?', '下一草稿：K 分片怎样更新同一 TMEM 结果？') : t('Next draft · how do K slices update one TMEM result?', '下一章草稿 · K 分片怎样更新同一个 TMEM 结果？')}</text>
        {/if}
        <text x={W / 2} y={H - 10} class="footnote" text-anchor="middle">{phone ? t('scalar per block · no scale_vec packing · no GPU ran', '每块取一个元素 · 不展开 scale_vec · 未运行 GPU') : t('constructed scalar from each K block · scale_vec packing and performance not expanded · no GPU ran', '构造每块一个元素的标量例 · 不展开 scale_vec 打包和性能 · 未运行 GPU')}</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} {caption} {captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  @media (min-width: 601px) {
    .mono, .boxtitle, .tag, .footnote { font-size: 12px; }
    .cellvalue { font-size: 11px; }
  }
  @media (max-width: 600px) {
    .canvas > svg { max-height: 400px; }
    .boxtitle, .mono, .tag, .small, .footnote { font-size: 10px; }
    .cellvalue { font-size: 10.5px; }
    .title, .label { font-size: 10.5px; }
    .action { font-size: 11px; }
    .total { font-size: 12px; }
    :global(.controls .buttons > .chapter) { max-width: 132px; }
  }
</style>
