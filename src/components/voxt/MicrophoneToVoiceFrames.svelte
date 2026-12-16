<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { fade } from 'svelte/transition';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXT_CAPTURE_FRAME_BYTES,
    VOXT_CAPTURE_FRAME_COUNT,
    VOXT_CAPTURE_FRAME_MS,
    VOXT_CAPTURE_FRAME_SAMPLES,
    VOXT_CAPTURE_SAMPLE_RATE,
    VOXT_DEVICE_CHANNELS,
    VOXT_DEVICE_NUMBERS_PER_SECOND,
    VOXT_DEVICE_SAMPLE_RATE,
    VOXT_DEVICE_SAMPLE_RATE_ALT,
    VOXT_RESAMPLE_DIVISOR,
    VOXT_RESAMPLE_RATIO_ALT,
    VOXT_DEMO_RESAMPLE_INPUT,
    VOXT_DEMO_RESAMPLE_LOWER_INDEX,
    VOXT_DEMO_RESAMPLE_FRACTION,
    VOXT_DEMO_RESAMPLE_OUTPUT,
    VOXT_BYTE_STATES,
    VOXT_DEMO_AUDIO_MS,
    VOXT_DEMO_CHANNEL_A,
    VOXT_DEMO_CHANNEL_B,
    VOXT_DEMO_FULL_FRAME_COUNT,
    VOXT_DEMO_HIGH_BYTE,
    VOXT_DEMO_LOW_BYTE,
    VOXT_DEMO_MONO,
    VOXT_DEMO_PCM_VALUE,
    VOXT_DEMO_SAMPLE,
    VOXT_PCM_MAX,
    VOXT_DEMO_TAIL_BYTES,
    VOXT_DEMO_TAIL_SAMPLES,
    VOXT_DEMO_TOTAL_SAMPLES,
    VOXT_HIGH_PASS_CLEAR_HZ,
    VOXT_HIGH_PASS_CORNER_HZ,
    VOXT_HIGH_PASS_CORNER_RESPONSE_DB,
    VOXT_HIGH_PASS_HUM_HZ,
    VOXT_HIGH_PASS_HUM_RESPONSE_DB,
    VOXT_HIGH_PASS_HUM_RATIO,
    VOXT_LIMITER_CEILING_DB,
    VOXT_LIMITER_CEILING_RATIO,
    VOXT_LIMITER_RECOVERY_MS,
    VOXT_QUIET_GAIN_DB,
    VOXT_QUIET_GAIN_RATIO,
    VOXT_QUIET_SPEECH_DB,
    VOXT_TARGET_SPEECH_DB,
    VOXT_GAIN_TARGET_LIMIT_DB,
    VOXT_GAIN_MAX_BOOST_DB,
    VOXT_GAIN_NOISE_LIMIT_DB,
    VOXT_GAIN_CAP_LIMIT_DB,
    VOXT_VAD_FRAME_MS,
    VOXT_VAD_FRAME_SAMPLES,
    VOXT_VAD_ONSET_FRAMES,
    VOXT_VAD_ONSET_MS,
    VOXT_VAD_ONSET_OVER_NOISE_DB,
    VOXT_VAD_ABS_FLOOR_DBFS,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const u = (n: number) => String(n).replace('-', '−');
  const steps = [{
    caption: 'Continuous sound arrives as rows of numbers, one per channel. The helper averages the two rows into one.',
    captionZh: '连续的声音变成一行行数字，每个声道一行。helper 把两行平均成一行。',
  }, {
    caption: 'A second example uses a 44,100-a-second mic. It computes 16,000 numbers a second; sound, speed, and length stay the same.',
    captionZh: '第二个例子用一台每秒 44,100 个的麦克风。它算出每秒 16,000 个数；声音、速度和长度都不变。',
  }, {
    caption: 'The helper cuts the row into 100 ms frames, 1,600 numbers in each. A live stream takes each frame as it is cut; a file waits for Stop.',
    captionZh: 'helper 把这一行切成 100 毫秒一帧，每帧 1,600 个数。实时流切一帧拿一帧；文件等到停止。',
  }, {
    caption: 'Each sound measurement is stored in two bytes. The remainder byte goes first.',
    captionZh: '每次声音测量存成 2 个字节。装余数的字节先放。',
  }, {
    caption: 'When you stop the recording, the remaining 100 samples still form a final frame.',
    captionZh: '你停下录音时，剩下的 100 个样本也装成最后一帧。',
  }, {
    caption: 'The kept history recording stays unchanged. Processing changes a separate copy for the speech model.',
    captionZh: '保留的历史录音不变。处理只改送给识别模型的副本。',
  }, {
    caption: 'A high-pass filter reduces slow hum in the model copy. The saved recording does not change.',
    captionZh: '高通滤波减弱副本里的低沉嗡声。保存的录音不变。',
  }, {
    caption: 'The voice detector waits for three louder 20 ms slices in a row. That is 60 ms, so one key click does not start speech.',
    captionZh: '语音检测要连续三个比噪声响的 20 ms 小段。共 60 ms，一次按键声还不够。',
  }, {
    caption: 'Gain raises this quiet voice by 7 dB. Its wave becomes about 2.24 times taller.',
    captionZh: '增益把这次较轻的说话声提高 7 dB。波形高度约变成 2.24 倍。',
  }, {
    caption: 'The limiter turns down peaks that cross the safety ceiling. This peak lands at −1 dBFS.',
    captionZh: '限幅器把越界尖峰降到 −1 dBFS 上限。',
  }];
  const ariaLabels = [{
    en: 'Two rows of numbers appear, channel A and channel B, with three instants each; a number is the wave height at that instant, and a channel is one signal path for the same sound, not a second microphone. An arrow averages each column in turn, lighting one column\u2019s two inputs, its formula and one output at a time: 0.18, then 0.30, then 0.42, and the last phase keeps all three outputs. Two rows at 48,000 numbers a second make 96,000 arriving; after the average one row carries 48,000. A path under the rows names the capture chain from the microphone: mic → one track → 16 kHz → frames, with the average marked as where this step stands.',
    zh: '先出现两行带数字的格子，声道 A 和声道 B，各三个瞬间；一个数是那一刻波的高度，一个声道是同一声音的一条信号线，不是第二支麦克风。一个箭头逐列取平均，每次点亮同一列的两个输入、一个算式和一个输出：先是 0.18，再是 0.30，再是 0.42，最后一相保留三个输出。两行每秒各 48,000 个，合起来每秒 96,000 个进来；平均之后一路每秒 48,000 个。格子下面画出采集这条路：麦克风 → 一路 → 16 kHz → 帧，并标出这一步站在取平均。',
  }, {
    en: 'A second constructed example uses a 44,100-a-second mic, not Step 1\u2019s 48,000 row. Its numbers are blue dots on a time line. Two output times appear as amber diamonds; the first lands on the first input dot, the second between the third and fourth input dots. The stage labels the first output output 0 = 0.10 and the second output 1 ≈ 0.35. It labels the two neighbours input 0.20 and input 0.40, derives the weights: 44,100 ÷ 16,000 = 2.75625, 2.75625 − 2 = 0.75625, 1 − 0.75625 = 0.24375, then blends the two inputs as 0.24375 × 0.20 + 0.75625 × 0.40 ≈ 0.35. The formula shows 2.75625 is not a whole number of inputs per output. A second line gives a 48,000-a-second mic, where 48,000 ÷ 16,000 = 3, a whole spacing, still computed the same way.',
    zh: '第二个构造例子用一台每秒 44,100 个的麦克风，不是第 1 步那行 48,000 的数。它的数画成时间轴上的蓝点。两个输出时间画成琥珀色菱形；第一个落在第一个输入点上，第二个落在第三、第四个输入点之间。舞台把第一个输出标成 输出 0 = 0.10，把第二个标成 输出 1 ≈ 0.35；两个邻居标成 输入 0.20 和 输入 0.40，再推权重：44,100 ÷ 16,000 = 2.75625，2.75625 − 2 = 0.75625，1 − 0.75625 = 0.24375，最后把两个输入按 0.24375 × 0.20 + 0.75625 × 0.40 ≈ 0.35 合起来。算式说明 2.75625 不是整数个输入对应一个输出。第二行换成每秒 48,000 个的麦克风，48,000 ÷ 16,000 = 3 是整数间隔，算法仍一样。',
  }, {
    en: 'The helper sends sound in 100 millisecond messages, cut from the 16,000-a-second row; each holds 1,600 numbers, and this constructed one-second example shows ten messages in order. A live stream can receive each message before Stop, while a file transcriber waits for the whole recording and receives it after Stop.',
    zh: 'helper 把这每秒 16,000 个的一行装进 100 毫秒的消息，每条消息 1,600 个数；画面把一秒声音切成十条消息，按顺序出现。实时流在停止前就能逐条收到；文件转写要等整段录完才收到。',
  }, {
    en: 'A worked positive example: the sample value 0.5 times 32,767, truncated (trunc drops the fraction and keeps the whole number), gives 16,383. That 16,383 appears first, then the split by 256 with result 63 remainder 255, then byte 1 holding 255 and byte 2 holding 63 in storage order. Two closing lines rebuild 16,383 = 255 + 63 × 256 and name the format PCM16 little-endian: the low byte goes first. Only this non-negative sample is expanded.',
    zh: '一个正数算例：样本值 0.5 乘 32,767 再截断（trunc 去掉小数，只留整数），得到 16,383。先出现 16,383，再出现按 256 分组、结果 63 余 255，随后第 1 个字节存 255、第 2 个字节存 63，按存放顺序出现。最后两行把 16,383 = 255 + 63 × 256 拼回去，并说明格式是 PCM16 小端：低字节先放。本例只展开这个非负数。',
  }, {
    en: 'The total 3300 samples split into 1600 plus 1600 plus 100. Two full frames appear one at a time, then you stop the recording, and the leftover 100 samples form a shorter final frame. Only a stop, not silence, calls flush; the final frame goes flush → capture.pcm → session (this recording). At 16,000 a second the 100 samples are 100 ÷ 16,000 = 0.00625 s = 6.25 ms and take 100 × 2 = 200 bytes, not padded.',
    zh: '共 3300 个样本拆成 1600 加 1600 加 100。两个完整帧依次出现，随后你停下录音，剩下的 100 个样本装成更短的最后一帧。是停止、不是安静，才调用 flush；这最后一帧走 flush → capture.pcm → session（这次录音）。按每秒 16,000 个算，100 个样本是 100 ÷ 16,000 = 0.00625 秒 = 6.25 毫秒，占 100 × 2 = 200 字节，不补齐。',
  }, {
    en: 'The audio frames from the helper appear first, then split two ways: the kept history box keeps the original sound unchanged, and the model copy box holds the copy that processing changes. The frames come from the capture path drawn in Step 1, after the 16 kHz resample and the cut at Step 3; here the model copy becomes two.',
    zh: '先出现 helper 送来的音频帧，再分成两路：保留的历史录音框原样保存，识别模型副本框装的是处理会修改的副本。这些帧来自第 1 步那条采集路：第 2 步重采样成 16 kHz，第 3 步切成帧；到这里模型副本分成两份。',
  }, {
    en: 'The 50 Hz wave appears first, then a copy appears beside it at the same height and drops to the smaller filtered height, 50 Hz becomes about −16.4 dB = 0.151 times the input height, quieter but not gone. Then the 200 Hz row appears, and its copy keeps the same height, about 0 dB. dB is a change in loudness, and a negative value means quieter; the corner is 80 Hz at −3 dB, shown in the footnote; below the corner sound is turned down, not removed.',
    zh: '先出现 50 Hz 的波形，旁边再出现一份同样高的副本，然后副本降到滤波后更小的高度，50 Hz 变成约 −16.4 dB = 输入高度的 0.151 倍，变小但没消失。随后出现 200 Hz 这一行，它的副本保持同样高，约 0 dB。dB 是响度的变化，负数是变小；拐点在 80 Hz、−3 dB，写在脚注里；拐点以下的声音只是被调小，不是消失。',
  }, {
    en: 'Both panels show three measured slices under a dotted room-noise line. A dashed threshold line appears. A highlight scans the one-click panel first: the loud slice turns blue with a bracket of 20 milliseconds, then the next quiet slice turns faint and the bracket clears. Then the same scan runs on the speech panel, where the bracket stays and grows to 20, 40, then 60 milliseconds. The one-click panel has a current run of zero; its longest run was one 20 millisecond slice. The speech panel reaches three in a row. A closing line derives one 100 ms frame into five 20 ms slices, each 320 samples, names the two onset floors (10 dB over the noise and −60 dBFS), and gives the destinations: the file route merges speech regions, while the streaming gate opens after three slices and backfills the start.',
    zh: '两块面板各画出三个测量的小段，还有一条点线表示房间噪声。随后出现一条虚线门槛。高亮先扫过按键声那块：较响的小段变蓝，上面出现 20 毫秒的括号；下一个安静小段变淡，括号也就消失。然后同样的扫描在说话那块进行，括号一路留着，从 20 长到 40、再到 60 毫秒。按键声那块最后的当前连续段是 0，最长只连过 1 个 20 毫秒小段；说话那块凑够三段。结尾一行把一帧 100 毫秒拆成五个 20 毫秒小段、每段 320 个样本，点出两条起判门槛（高出噪声 10 dB、且高于 −60 dBFS），并写出去向：文件路合并各段语音，实时流凑够三片才打开并补回起点。',
  }, {
    en: 'The quiet wave appears before processing, then the same wave 2.24 times taller after 7 decibels of gain. Lines show where 7 comes from: min(target −23−(−30)=7, max 12, noise 15, headroom 17) = 7 dB, and 10^(7/20) ≈ 2.24.',
    zh: '先出现处理前较轻的波形，增加 7 分贝增益后，同一波形变成约 2.24 倍高。随后几行给出 7 的来源：min(目标 −23−(−30)=7、最大 12、噪声 15、余量 17) = 7 dB，再由 10^(7/20) ≈ 2.24 得到波形比。',
  }, {
    en: 'The dashed ceiling and the crossing peak appear before processing, then the peak after processing, lowered to touch the ceiling. The limiter\u2019s multiplier drops to about 0.58 at the crossing, then a strip shows it recovering to 1 over 50 ms rather than clipping the top flat. A closing line sends this model copy to the speech model for a live stream or a file, and sends the kept recording from Step 6 to Retry, which runs the recording again.',
    zh: '先出现虚线上限和处理前越界的尖峰，随后出现处理后的尖峰，降到刚好碰到上限。限幅器的乘数在越界时降到约 0.58，随后一条小轨道画出它在 50 ms 内回到 1，不是把波峰削平。最后一行写明：这份模型副本交给识别模型，用于实时流或一个文件；第 6 步保留的录音交给重试，重试会把这段录音再跑一遍。',
  }];
  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  let phone = $state(false);
  let mounted = $state(false);
  onMount(() => {
    mounted = true;
    const query = window.matchMedia('(max-width: 600px)');
    const update = () => (phone = query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  });
  const cur = $derived(steps[step]);
  const W = $derived(phone ? 300 : 720);
  const DESKTOP_H = [500, 490, 430, 320, 340, 370, 420, 430, 300, 420];
  const PHONE_H = [282, 305, 276, 306, 306, 305, 306, 306, 305, 274];
  const H = $derived((phone ? PHONE_H : DESKTOP_H)[step]);
  const frames = Array.from({ length: VOXT_CAPTURE_FRAME_COUNT }, (_, i) => ({
    seq: i,
    start: i * VOXT_CAPTURE_FRAME_MS,
    end: (i + 1) * VOXT_CAPTURE_FRAME_MS,
  }));
  const wave = (width: number, base: number) => Array.from({ length: 121 }, (_, i) => {
    const x = i / 120;
    const envelope = 0.3 + 0.7 * Math.sin(Math.PI * x) ** 2;
    const y = base + envelope * (27 * Math.sin(x * Math.PI * 14) + 13 * Math.sin(x * Math.PI * 34));
    return `${i ? 'L' : 'M'}${(x * width).toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  const sine = (width: number, base: number, amplitude: number, cycles: number) => Array.from({ length: 161 }, (_, i) => {
    const x = i / 160;
    const y = base + amplitude * Math.sin(x * Math.PI * 2 * cycles);
    return `${i ? 'L' : 'M'}${(x * width).toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  const spike = (width: number, base: number, height: number) => `M0,${base} L${width / 2 - 18},${base} L${width / 2},${base - height} L${width / 2 + 18},${base} L${width},${base}`;
  // Step 2: one time line carries the 44,100 mic's numbers and the output times
  // at 16,000. The second output falls between two inputs; its drawn value is a
  // straight-line blend of both. The converter's own filter is not drawn.
  const resamplePoints = $derived(
    (phone ? VOXT_DEMO_RESAMPLE_INPUT.slice(0, 5) : VOXT_DEMO_RESAMPLE_INPUT).map((v, i) => ({
      x: (phone ? 30 : 80) + i * (phone ? 55 : 100),
      y: (phone ? 140 : 210) - v * (phone ? 70 : 120),
      v,
    })),
  );
  const resampleOut1 = $derived({
    x: (phone ? 30 : 80) + VOXT_RESAMPLE_RATIO_ALT * (phone ? 55 : 100),
    y: (phone ? 140 : 210) - VOXT_DEMO_RESAMPLE_OUTPUT * (phone ? 70 : 120),
  });
  const resampleLowerValue = VOXT_DEMO_RESAMPLE_INPUT[VOXT_DEMO_RESAMPLE_LOWER_INDEX];
  const resampleUpperValue = VOXT_DEMO_RESAMPLE_INPUT[VOXT_DEMO_RESAMPLE_LOWER_INDEX + 1];
  const resampleWeightLow = 1 - VOXT_DEMO_RESAMPLE_FRACTION;
  const resampleWeightHigh = VOXT_DEMO_RESAMPLE_FRACTION;
  const resampleRatioText = $derived(`${VOXT_DEVICE_SAMPLE_RATE_ALT.toLocaleString('en-US')} ÷ ${VOXT_CAPTURE_SAMPLE_RATE.toLocaleString('en-US')} = ${VOXT_RESAMPLE_RATIO_ALT.toFixed(5)} ${t('inputs per output', '个输入对应一个输出')}`);
  const resampleFractionText = $derived(`${VOXT_RESAMPLE_RATIO_ALT.toFixed(5)} − ${VOXT_DEMO_RESAMPLE_LOWER_INDEX} ${t('(input before)', '（前一个输入）')} = ${VOXT_DEMO_RESAMPLE_FRACTION.toFixed(5)}`);
  const resampleLowWeightText = `1 − ${VOXT_DEMO_RESAMPLE_FRACTION.toFixed(5)} = ${resampleWeightLow.toFixed(5)}`;
  const resampleBlendDesktop = `${resampleWeightLow.toFixed(5)} × ${resampleLowerValue.toFixed(2)} + ${resampleWeightHigh.toFixed(5)} × ${resampleUpperValue.toFixed(2)} ≈ ${VOXT_DEMO_RESAMPLE_OUTPUT.toFixed(2)}`;
  const resampleBlendPhone = `${resampleWeightLow.toFixed(3)} × ${resampleLowerValue.toFixed(2)} + ${resampleWeightHigh.toFixed(3)} × ${resampleUpperValue.toFixed(2)} ≈ ${VOXT_DEMO_RESAMPLE_OUTPUT.toFixed(2)}`;
  const resampleProductText = `${(resampleWeightLow * resampleLowerValue).toFixed(5)} + ${(resampleWeightHigh * resampleUpperValue).toFixed(5)} = ${VOXT_DEMO_RESAMPLE_OUTPUT.toFixed(5)} ≈ ${VOXT_DEMO_RESAMPLE_OUTPUT.toFixed(2)}`;
  // Phones show 3-decimal weights, so their product line must use those same rounded weights.
  const resampleWeightLowPhone = Number(resampleWeightLow.toFixed(3));
  const resampleWeightHighPhone = Number(resampleWeightHigh.toFixed(3));
  const resampleProductPhone = `${(resampleWeightLowPhone * resampleLowerValue).toFixed(4)} + ${(resampleWeightHighPhone * resampleUpperValue).toFixed(4)} = ${(resampleWeightLowPhone * resampleLowerValue + resampleWeightHighPhone * resampleUpperValue).toFixed(4)} ≈ ${VOXT_DEMO_RESAMPLE_OUTPUT.toFixed(2)}`;
  const resampleWholeText = $derived(`${VOXT_RESAMPLE_RATIO_ALT.toFixed(5)} ${t('is not whole: output between inputs', '不是整数：输出落在输入之间')}`);
  // Step 7 responses, built in script like the resample texts so hydration sees plain strings.
  const hpCornerText = $derived(t(`Hz = per second · dB = loudness change, − = quieter`, `Hz = 每秒次数 · dB = 响度变化，负数是变小`));
  const hpHumAfterText = $derived(t(phone ? `becomes ≈ ${VOXT_HIGH_PASS_HUM_RESPONSE_DB} dB = ${VOXT_HIGH_PASS_HUM_RATIO.toFixed(3)}× height` : `50 Hz becomes ≈ ${VOXT_HIGH_PASS_HUM_RESPONSE_DB} dB = ${VOXT_HIGH_PASS_HUM_RATIO.toFixed(3)}× input height`, phone ? `变成 ≈ ${VOXT_HIGH_PASS_HUM_RESPONSE_DB} dB = ${VOXT_HIGH_PASS_HUM_RATIO.toFixed(3)}× 高度` : `50 Hz 变成 ≈ ${VOXT_HIGH_PASS_HUM_RESPONSE_DB} dB = ${VOXT_HIGH_PASS_HUM_RATIO.toFixed(3)}× 输入高度`));
  const hpClearAfterText = $derived(t(`${VOXT_HIGH_PASS_CLEAR_HZ} Hz ≈ 0 dB · passes unchanged`, `${VOXT_HIGH_PASS_CLEAR_HZ} Hz ≈ 0 dB · 原样通过`));
  const vadPanels = $derived([0, 1].map((pi) => {
    const x = phone ? 15 : 40 + pi * 340;
    const y = phone ? 94 + pi * 170 : 92;
    const width = phone ? 270 : 300;
    const height = phone ? 162 : 190;
    const base = y + (phone ? 122 : 158);
    const barW = phone ? 40 : 44;
    const gap = phone ? 24 : 26;
    const start = x + (width - (barW * 3 + gap * 2)) / 2;
    const levels = pi === 0 ? [true, false, false] : [true, true, true];
    return {
      x,
      y,
      width,
      height,
      base,
      bracketY: y + (phone ? 44 : 46),
      labelY: y + (phone ? 36 : 38),
      msY: y + (phone ? 140 : 180),
      verdictY: y + (phone ? 153 : 208),
      noiseY: y + (phone ? 98 : 122),
      thresholdY: y + (phone ? 82 : 104),
      levels,
      bars: levels.map((isLoud, j) => {
        const h = isLoud ? (phone ? 68 : 86) : phone ? 20 : 24;
        const bx = start + j * (barW + gap);
        return { x: bx, y: base - h, width: barW, height: h, cx: bx + barW / 2 };
      }),
    };
  }));
  const partialLayout = $derived(Array.from({ length: VOXT_DEMO_FULL_FRAME_COUNT + 1 }, (_, i) => {
    const full = i < VOXT_DEMO_FULL_FRAME_COUNT;
    const width = phone ? 220 : 240;
    return {
      full,
      seq: i,
      samples: full ? VOXT_CAPTURE_FRAME_SAMPLES : VOXT_DEMO_TAIL_SAMPLES,
      bytes: full ? VOXT_CAPTURE_FRAME_BYTES : VOXT_DEMO_TAIL_BYTES,
      x: phone ? 25 : 40 + i * 260,
      y: phone ? 70 + i * 44 : 115,
      width: full ? width : width * VOXT_DEMO_TAIL_SAMPLES / VOXT_CAPTURE_FRAME_SAMPLES,
      height: phone ? 40 : 90,
    };
  }));
  // Every step builds its mechanism as a looping process, in the capture code's
  // order: Step 1 averages channel A and channel B column by column into one
  // track, the first thing the helper does; Step 2 resamples that track's strip
  // of numbers from the device rate to 16,000 a second; Step 3 draws the wave
  // 100 ms at a time and drops one frame per finished piece; Step 4 walks the
  // number into the split and then the two bytes in storage order; Step 5 fills
  // two full frames, stops, and flushes the tail; Step 6 splits the frames into
  // kept history and model copy; Step 7 copies the wave to the after side and
  // turns its height down to the filtered value (or leaves it); Step 8 scans the
  // one-click panel, then the speech panel, against a fixed threshold; Steps 9
  // and 10 play before then after on each row.
  const PHASE_COUNTS = [4, 5, 12, 7, 6, 4, 6, 9, 4, 4];
  // Phone LoopProgress spot per step, kept clear of rows, legends and footnotes.
  const LP_PHONE: [number, number][] = [[222, 112], [225, 116], [222, 48], [222, 2], [225, 2], [225, 2], [225, 2], [232, 100], [225, 265], [232, 96]];
  const PHASE_MS = 900;
  const REST_MS = 2200;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0), reduced = $state(false);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const s = step;
    reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) { phase = PHASE_COUNTS[s] - 1; return; }
    phase = 0;
    const count = PHASE_COUNTS[s];
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      phase = 0;
      for (let i = 1; i < count; i++) timers.push(setTimeout(() => (phase = i), i * PHASE_MS));
      const ms = count * PHASE_MS + REST_MS;
      timers.push(setTimeout(run, ms));
      nextLap(ms);
    };
    run();
    return () => timers.forEach(clearTimeout);
  });
  // Step 1: the wave is revealed up to the current 100 ms piece.
  const waveW = $derived(phone ? 250 : 620);
  const revealW = $derived(Math.min(Math.max(phase, 0), VOXT_CAPTURE_FRAME_COUNT) / VOXT_CAPTURE_FRAME_COUNT * waveW);
  // Step 1: averaging lights one column's two inputs, one formula and one output at a time.
  const avgCol = $derived(Math.min(Math.max(phase - 1, 0), VOXT_DEMO_MONO.length - 1));
  // Step 8: the slice count per 100 ms frame, the samples per slice, and the two onset floors.
  const vadSliceDesktop = $derived(t(
    `${VOXT_CAPTURE_FRAME_MS} ms frame = ${VOXT_CAPTURE_FRAME_MS / VOXT_VAD_FRAME_MS} × ${VOXT_VAD_FRAME_MS} ms slices · ${VOXT_VAD_FRAME_MS} ms × ${VOXT_CAPTURE_SAMPLE_RATE.toLocaleString('en-US')}/s = ${VOXT_VAD_FRAME_SAMPLES} samples`,
    `${VOXT_CAPTURE_FRAME_MS} 毫秒一帧 = ${VOXT_CAPTURE_FRAME_MS / VOXT_VAD_FRAME_MS} 个 ${VOXT_VAD_FRAME_MS} 毫秒小段 · ${VOXT_VAD_FRAME_MS} 毫秒 × 每秒 ${VOXT_CAPTURE_SAMPLE_RATE.toLocaleString('en-US')} 个 = ${VOXT_VAD_FRAME_SAMPLES} 个样本`,
  ));
  const vadSlicePhone = $derived(t(
    `${VOXT_CAPTURE_FRAME_MS} ms = ${VOXT_CAPTURE_FRAME_MS / VOXT_VAD_FRAME_MS} × ${VOXT_VAD_FRAME_MS} ms · ${VOXT_VAD_FRAME_MS} ms × ${VOXT_CAPTURE_SAMPLE_RATE.toLocaleString('en-US')}/s = ${VOXT_VAD_FRAME_SAMPLES}`,
    `${VOXT_CAPTURE_FRAME_MS} ms = ${VOXT_CAPTURE_FRAME_MS / VOXT_VAD_FRAME_MS}×${VOXT_VAD_FRAME_MS} ms · ${VOXT_VAD_FRAME_MS} ms×${VOXT_CAPTURE_SAMPLE_RATE.toLocaleString('en-US')}/s = ${VOXT_VAD_FRAME_SAMPLES}`,
  ));
  const vadThresholdText = $derived(t(
    `to start, level > noise + ${VOXT_VAD_ONSET_OVER_NOISE_DB} dB and > ${u(VOXT_VAD_ABS_FLOOR_DBFS)} dBFS (0 dBFS = loudest)`,
    `要开始，音量要 > 噪声 + ${VOXT_VAD_ONSET_OVER_NOISE_DB} dB，且 > ${u(VOXT_VAD_ABS_FLOOR_DBFS)} dBFS（0 dBFS = 最响）`,
  ));
  const vadRouteText = $derived(t(
    `file: merge speech regions · streaming: opens after ${VOXT_VAD_ONSET_FRAMES} slices, backfills the start`,
    `文件：合并各段语音 · 实时流：凑够 ${VOXT_VAD_ONSET_FRAMES} 片才打开，再补回起点`,
  ));
  // Step 9: the four gain limits; the applied gain is their minimum.
  const gainCapsText = $derived(t(
    `min(target ${u(VOXT_TARGET_SPEECH_DB)}−(${u(VOXT_QUIET_SPEECH_DB)})=${VOXT_GAIN_TARGET_LIMIT_DB}, max ${VOXT_GAIN_MAX_BOOST_DB}, noise ${VOXT_GAIN_NOISE_LIMIT_DB}, headroom ${VOXT_GAIN_CAP_LIMIT_DB}) = ${VOXT_QUIET_GAIN_DB} dB`,
    `min(目标 ${u(VOXT_TARGET_SPEECH_DB)}−(${u(VOXT_QUIET_SPEECH_DB)})=${VOXT_GAIN_TARGET_LIMIT_DB}，最大 ${VOXT_GAIN_MAX_BOOST_DB}，噪声 ${VOXT_GAIN_NOISE_LIMIT_DB}，余量 ${VOXT_GAIN_CAP_LIMIT_DB}) = ${VOXT_QUIET_GAIN_DB} dB`,
  ));
  const gainCapsPhoneA = $derived(t(
    `${u(VOXT_TARGET_SPEECH_DB)}−(${u(VOXT_QUIET_SPEECH_DB)})=${VOXT_GAIN_TARGET_LIMIT_DB} · max ${VOXT_GAIN_MAX_BOOST_DB} · noise ${VOXT_GAIN_NOISE_LIMIT_DB} · headroom ${VOXT_GAIN_CAP_LIMIT_DB}`,
    `${u(VOXT_TARGET_SPEECH_DB)}−(${u(VOXT_QUIET_SPEECH_DB)})=${VOXT_GAIN_TARGET_LIMIT_DB} · 最大 ${VOXT_GAIN_MAX_BOOST_DB} · 噪声 ${VOXT_GAIN_NOISE_LIMIT_DB} · 余量 ${VOXT_GAIN_CAP_LIMIT_DB}`,
  ));
  const gainCapsPhoneB = $derived(
    `min(${VOXT_GAIN_TARGET_LIMIT_DB}, ${VOXT_GAIN_MAX_BOOST_DB}, ${VOXT_GAIN_NOISE_LIMIT_DB}, ${VOXT_GAIN_CAP_LIMIT_DB}) = ${VOXT_QUIET_GAIN_DB} dB`,
  );
  const gainRatioText = $derived(`10^(${VOXT_QUIET_GAIN_DB}/20) ≈ ${VOXT_QUIET_GAIN_RATIO.toFixed(2)} ×`);
  // Step 10: the limiter's multiplier drops at the crossing, then recovers over the release.
  const limiterDropRatio = 35 / 60;
  const limiterG = $derived(phase < 2 ? 1 : phase === 2 ? limiterDropRatio : 1);
  const limiterRecoveryText = $derived(t(
    `then the times-by number g recovers to 1 over ${VOXT_LIMITER_RECOVERY_MS} ms (no flat clip)`,
    `随后倍数 g 再花 ${VOXT_LIMITER_RECOVERY_MS} ms 恢复到 1（不是削平）`,
  ));
  const limiterRecoveryPhone = $derived(t(
    `g ${limiterDropRatio.toFixed(2)} → 1 · recovers over ${VOXT_LIMITER_RECOVERY_MS} ms`,
    `g ${limiterDropRatio.toFixed(2)} → 1 · ${VOXT_LIMITER_RECOVERY_MS} ms 内恢复`,
  ));
  // Step 8 phone: one speech panel plus the counterexample, short enough for the phone first screen.
  const vadThresholdPhone = $derived(t(
    `to start: > noise + ${VOXT_VAD_ONSET_OVER_NOISE_DB} dB · > ${u(VOXT_VAD_ABS_FLOOR_DBFS)} dBFS`,
    `要开始：> 噪声 + ${VOXT_VAD_ONSET_OVER_NOISE_DB} dB · > ${u(VOXT_VAD_ABS_FLOOR_DBFS)} dBFS`,
  ));
  const vadRouteFilePhone = $derived(t('file: merge speech regions', '文件：合并各段语音'));
  const vadRouteStreamPhone = $derived(t(
    `streaming: opens after ${VOXT_VAD_ONSET_FRAMES} slices, backfills start`,
    `实时流：凑够 ${VOXT_VAD_ONSET_FRAMES} 片才打开，再补回起点`,
  ));
  const phoneVadBars = [0, 1, 2].map((j) => ({ x: 64 + j * 66, w: 40, cx: 84 + j * 66 }));
  const phJudged = $derived(Math.min(Math.max(phase - 1, 0), 3));
  // Step 5: the after copy keeps full height, then drops to the filtered ratio.
  const humAfter = (full: number) => phase >= 3 ? full * VOXT_HIGH_PASS_HUM_RATIO : phase === 2 ? full * Math.sqrt(VOXT_HIGH_PASS_HUM_RATIO) : full;
  // Step 6: the one-click panel is scanned at phases 2-4, the speech panel at 5-7.
  const vadJudged = (pi: number) => pi === 0 ? (phase >= 2 ? Math.min(phase - 1, 3) : 0) : (phase >= 5 ? Math.min(phase - 4, 3) : 0);
  const vadState = (pi: number, j: number) => j >= vadJudged(pi) ? 'open' : vadPanels[pi].levels[j] ? 'kept' : 'skipped';
  // vad.go:239-278 resets run to 0 whenever a slice fails onset, so the bracket clears too.
  const vadRun = (pi: number) => {
    let run = 0;
    for (let j = 0; j < vadJudged(pi); j++) run = vadPanels[pi].levels[j] ? run + 1 : 0;
    return run;
  };
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1} data-hydrated={mounted}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      <defs>
        <marker id="frame-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--accent)" />
        </marker>
        <marker id="byte-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--muted)" />
        </marker>
        <marker id="original-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--gen)" />
        </marker>
        <clipPath id="wave-reveal">
          <rect x="-5" y={phone ? 40 : 100} width={revealW + 5} height={phone ? 100 : 120} />
        </clipPath>
      </defs>
      {#if !reduced}
        {#if phone}<LoopProgress ms={lapMs} {lap} x={LP_PHONE[step][0]} y={LP_PHONE[step][1]} />{:else}<LoopProgress ms={lapMs} {lap} />{/if}
      {/if}
      {#if step === 0}
      <text x={W / 2} y={phone ? 18 : 30} text-anchor="middle" class="title">{phone ? t('THE MIC SENDS TWO ROWS', '麦克风送来两行数字') : t('THE MIC SENDS TWO ROWS, ONE PER CHANNEL', '麦克风送来两行数字，每个声道一行')}</text>
      <text x={W / 2} y={phone ? 36 : 53} text-anchor="middle" class="definition">{phone ? t('a number = the wave height then', '一个数 = 那一刻的波高') : t('channel = one signal path for the same sound · a stereo mic has two', '声道 = 同一段声音的一条信号线 · 立体声麦克风有两条')}</text>
      <text x={W / 2} y={phone ? 50 : 74} text-anchor="middle" class="definition">{phone ? t('channel = one signal line, not a second mic', '声道 = 一条信号线，不是第二支麦克风') : t('each number = the wave height at that instant', '每个数 = 那一刻波的高度')}</text>
      {#if phone}
      <text x={W / 2} y="68" text-anchor="middle" class="label">{t('CHANNEL A', 'CHANNEL A')}</text>
      {#each VOXT_DEMO_CHANNEL_A as v, k}
        <rect x={40 + k * 80} y="76" width="60" height="26" rx="6" fill={phase >= 1 && k === avgCol ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 && k === avgCol ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 1 && k === avgCol ? 2 : 1} />
        <text x={70 + k * 80} y="94" text-anchor="middle" class="detail">{v.toFixed(2)}</text>
      {/each}
      <text x={W / 2} y="116" text-anchor="middle" class="label">CHANNEL B</text>
      {#each VOXT_DEMO_CHANNEL_B as v, k}
        <rect x={40 + k * 80} y="124" width="60" height="26" rx="6" fill={phase >= 1 && k === avgCol ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 && k === avgCol ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 1 && k === avgCol ? 2 : 1} />
        <text x={70 + k * 80} y="142" text-anchor="middle" class="detail">{v.toFixed(2)}</text>
      {/each}
      {#if phase >= 1}
      <text in:fade={{ duration: 250 }} x="14" y="164" class="cut">{t('average each column', '每一列取平均')}</text>
      <line in:fade={{ duration: 250 }} x1="286" y1="156" x2="286" y2="178" stroke="var(--muted)" stroke-width="2" marker-end="url(#byte-arrow)" />
      {/if}
      {#if phase >= 1}
      <g in:fade={{ duration: 250 }}>
      <text x={W / 2} y="182" text-anchor="middle" class="label">{t('ONE TRACK', '并成的一路')}</text>
      {#each VOXT_DEMO_MONO as v, k}
        {#if k <= avgCol}
        <g in:fade={{ duration: 200 }} data-mono-row>
        <rect x={40 + k * 80} y="190" width="60" height="26" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width={k === avgCol ? 2.5 : 1.5} />
        <text x={70 + k * 80} y="208" text-anchor="middle" class="detail">{v.toFixed(2)}</text>
        </g>
        {/if}
      {/each}
      </g>
      {/if}
      {#if phase >= 1}
      <text in:fade={{ duration: 250 }} x={W / 2} y="230" text-anchor="middle" class="formula">{t(`(${VOXT_DEMO_CHANNEL_A[avgCol].toFixed(2)} + ${VOXT_DEMO_CHANNEL_B[avgCol].toFixed(2)}) ÷ 2 = ${VOXT_DEMO_MONO[avgCol].toFixed(2)}`, `(${VOXT_DEMO_CHANNEL_A[avgCol].toFixed(2)} + ${VOXT_DEMO_CHANNEL_B[avgCol].toFixed(2)}) ÷ 2 = ${VOXT_DEMO_MONO[avgCol].toFixed(2)}`)}</text>
      {/if}
      {#if phase >= 3}
      <text x={W / 2} y="246" text-anchor="middle" class="cut">{t(`${VOXT_DEVICE_CHANNELS} rows × ${VOXT_DEVICE_SAMPLE_RATE.toLocaleString('en-US')} = ${VOXT_DEVICE_NUMBERS_PER_SECOND.toLocaleString('en-US')} in · 48,000 out`, `${VOXT_DEVICE_CHANNELS} 行 × ${VOXT_DEVICE_SAMPLE_RATE.toLocaleString('en-US')} = 进来 ${VOXT_DEVICE_NUMBERS_PER_SECOND.toLocaleString('en-US')} 个 · 出去 48,000 个`)}</text>
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('later: 16 kHz at Step 2 · copies at Step 6', '后面：16 kHz 在第 2 步 · 副本在第 6 步')}</text>
            {:else}
      <text x="30" y="118" class="label">{t('CHANNEL A', 'CHANNEL A')}</text>
      {#each VOXT_DEMO_CHANNEL_A as v, k}
        <rect x={300 + k * 100} y="98" width="70" height="40" rx="7" fill={phase >= 1 && k === avgCol ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 && k === avgCol ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 1 && k === avgCol ? 2 : 1} />
        <text x={335 + k * 100} y="124" text-anchor="middle" class="detail">{v.toFixed(2)}</text>
      {/each}
      <text x="30" y="184" class="label">CHANNEL B</text>
      {#each VOXT_DEMO_CHANNEL_B as v, k}
        <rect x={300 + k * 100} y="164" width="70" height="40" rx="7" fill={phase >= 1 && k === avgCol ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 && k === avgCol ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 1 && k === avgCol ? 2 : 1} />
        <text x={335 + k * 100} y="190" text-anchor="middle" class="detail">{v.toFixed(2)}</text>
      {/each}
      {#if phase >= 1}
      <g in:fade={{ duration: 250 }}>
      <line x1="450" y1="212" x2="450" y2="234" stroke="var(--muted)" stroke-width="2" marker-end="url(#byte-arrow)" />
      <text x="466" y="228" class="cut">{t('average each column', '每一列取平均')}</text>
      </g>
      {/if}
      {#if phase >= 1}
      <g in:fade={{ duration: 250 }}>
      <text x="30" y="258" class="label">{t('ONE TRACK', '并成的一路')}</text>
      {#each VOXT_DEMO_MONO as v, k}
        {#if k <= avgCol}
        <g in:fade={{ duration: 200 }} data-mono-row>
        <rect x={300 + k * 100} y="238" width="70" height="40" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width={k === avgCol ? 2.5 : 1.5} />
        <text x={335 + k * 100} y="264" text-anchor="middle" class="detail">{v.toFixed(2)}</text>
        </g>
        {/if}
      {/each}
      </g>
      {/if}
      {#if phase >= 1}
      <text in:fade={{ duration: 250 }} x={W / 2} y="308" text-anchor="middle" class="formula">{t(`(${VOXT_DEMO_CHANNEL_A[avgCol].toFixed(2)} + ${VOXT_DEMO_CHANNEL_B[avgCol].toFixed(2)}) ÷ 2 = ${VOXT_DEMO_MONO[avgCol].toFixed(2)} · column ${avgCol + 1} of ${VOXT_DEMO_MONO.length}`, `(${VOXT_DEMO_CHANNEL_A[avgCol].toFixed(2)} + ${VOXT_DEMO_CHANNEL_B[avgCol].toFixed(2)}) ÷ 2 = ${VOXT_DEMO_MONO[avgCol].toFixed(2)} · 第 ${avgCol + 1} 列，共 ${VOXT_DEMO_MONO.length} 列`)}</text>
      {/if}
      {#if phase >= 3}
      <text x={W / 2} y="332" text-anchor="middle" class="cut">{t(`${VOXT_DEVICE_CHANNELS} rows × ${VOXT_DEVICE_SAMPLE_RATE.toLocaleString('en-US')} = ${VOXT_DEVICE_NUMBERS_PER_SECOND.toLocaleString('en-US')} a second · after the average, one row: ${VOXT_DEVICE_SAMPLE_RATE.toLocaleString('en-US')}`, `${VOXT_DEVICE_CHANNELS} 行 × ${VOXT_DEVICE_SAMPLE_RATE.toLocaleString('en-US')} = 每秒 ${VOXT_DEVICE_NUMBERS_PER_SECOND.toLocaleString('en-US')} 个 · 平均后一行：每秒 ${VOXT_DEVICE_SAMPLE_RATE.toLocaleString('en-US')} 个`)}</text>
      {/if}
      <text x={W / 2} y="368" text-anchor="middle" class="maphead">{t('THE CAPTURE PATH · you are here: the average', '采集这条路 · 现在在这里：取平均')}</text>
      <text x={W / 2} y="386" text-anchor="middle" class="mapid">{t('a channel is one signal line for the same sound, not a second microphone', '声道是同一段声音的一条信号线，不是第二支麦克风')}</text>
      {#each [['MIC · 2 CHANNELS', 'mic'], ['ONE TRACK', 'one'], ['16 kHz SOUND', 'pcm'], ['100 ms FRAMES', 'frames']] as [label, key], i}
        <rect x={25 + i * 170} y="396" width="150" height="34" rx="8" fill={key === 'one' ? 'var(--gen-soft)' : 'var(--bg)'} stroke={key === 'one' ? 'var(--gen)' : 'var(--line)'} stroke-width={key === 'one' ? 2 : 1} />
        <text x={100 + i * 170} y="418" text-anchor="middle" class={key === 'one' ? 'mapnode amber' : 'mapnode'}>{label}</text>
        {#if i < 3}<text x={183 + i * 170} y="418" text-anchor="middle" class="detail">→</text>{/if}
      {/each}
      <text x={W / 2} y="450" text-anchor="middle" class="detail">{t('the mic sends two rows of wave heights; the helper averages them into one', '麦克风送来两行波高；helper 把它们平均成一行')}</text>
      <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{t('later: 16 kHz at Step 2 · frames at Step 3 · the two copies at Step 6', '后面：16 kHz 在第 2 步 · 帧在第 3 步 · 两份副本在第 6 步')}</text>
      <text x={W / 2} y={H - 14} text-anchor="middle" class="footnote">{t('Values constructed to show the average; the code divides by the channel count (CaptureSource.swift downmix).', '这些是构造的值，只为让平均看得见；代码按声道数相除（CaptureSource.swift downmix）。')}</text>
      {/if}
      {:else if step === 1}
      <text x={W / 2} y={phone ? 20 : 30} text-anchor="middle" class="title">{phone ? t('NEW NUMBERS AT 16,000 A SECOND', '每秒 16,000 个新数') : t('RESAMPLED: NEW NUMBERS AT 16,000 A SECOND', '重采样：每秒 16,000 个新数')}</text>
      <text x={W / 2} y={phone ? 38 : 53} text-anchor="middle" class="definition">{phone ? t('resample = new numbers at new times, same speed', '重采样 = 在新的时间上算新数，速度不变') : t('resample = put output numbers at their own times, using the mic numbers near them · same speed, same length', '重采样 = 在输出自己的时间上，用附近的麦克风数算新数 · 速度不变，长度不变')}</text>
      <text x={phone ? W / 2 : 40} y={phone ? 56 : 84} text-anchor={phone ? 'middle' : 'start'} class="label">{phone ? t('NEW EXAMPLE · 44,100 A SECOND', '新例子 · 每秒 44,100 个') : t('NEW EXAMPLE · A 44,100-A-SECOND MIC', '新例子 · 每秒 44,100 个的麦克风')}</text>
      <text x={phone ? W / 2 : 40} y={phone ? 84 : 102} text-anchor={phone ? 'middle' : 'start'} class="detail">{t('same length · 44,100 in → 16,000 out', '长度不变 · 44,100 进 → 16,000 出')}</text>
      {#if phone}
      <circle cx="30" cy="66" r="3.5" fill="var(--accent)" />
      <text x="38" y="70" class="detail">{t('mic number', '麦克风数')}</text>
      <path d="M150,62 L154,66 L150,70 L146,66 z" fill="var(--gen)" />
      <text x="160" y="70" class="detail">{t('output', '输出')}</text>
      {:else}
      <circle cx="470" cy="80" r="4" fill="var(--accent)" />
      <text x="480" y="84" class="detail">{t('mic number', '麦克风数')}</text>
      <path d="M570,72 L578,80 L570,88 L562,80 z" fill="var(--gen)" />
      <text x="586" y="84" class="detail">{t('output number', '输出数')}</text>
      {/if}
      <line x1={phone ? 20 : 60} y1={phone ? 140 : 210} x2={phone ? 280 : 660} y2={phone ? 140 : 210} stroke="var(--line)" />
      {#if phase >= 1}
      <g in:fade={{ duration: 250 }} data-resample-points>
        <path d={resamplePoints.map((p, i) => `${i ? 'L' : 'M'}${p.x},${p.y}`).join(' ')} fill="none" stroke="var(--accent)" stroke-width="2.5" opacity="0.35" />
        {#each resamplePoints as p}
          <line x1={p.x} y1={phone ? 140 : 210} x2={p.x} y2={p.y} stroke="var(--accent-soft)" stroke-width="3" />
          <circle cx={p.x} cy={p.y} r="4" fill="var(--accent)" />
        {/each}
      </g>
      {/if}
      {#if phase >= 2}
      <g in:fade={{ duration: 250 }} data-resample-out>
        <line x1={resampleOut1.x} y1={resampleOut1.y} x2={resampleOut1.x} y2={phone ? 140 : 210} stroke="var(--gen)" stroke-dasharray="3 4" opacity="0.7" />
        <path d={`M${resamplePoints[0].x},${resamplePoints[0].y - 6} L${resamplePoints[0].x + 6},${resamplePoints[0].y} L${resamplePoints[0].x},${resamplePoints[0].y + 6} L${resamplePoints[0].x - 6},${resamplePoints[0].y} z`} fill="var(--gen)" />
        <path d={`M${resampleOut1.x},${resampleOut1.y - 6} L${resampleOut1.x + 6},${resampleOut1.y} L${resampleOut1.x},${resampleOut1.y + 6} L${resampleOut1.x - 6},${resampleOut1.y} z`} fill="var(--gen)" />
        <text x={phone ? 18 : 80} y={phone ? 152 : 232} text-anchor={phone ? 'start' : 'middle'} class="detail amber">{t(`output 0 = ${resamplePoints[0].v.toFixed(2)}`, `输出 0 = ${resamplePoints[0].v.toFixed(2)}`)}</text>
        <text x={resampleOut1.x} y={phone ? 152 : 232} text-anchor="middle" class="detail amber">{t(`output 1 ≈ ${VOXT_DEMO_RESAMPLE_OUTPUT.toFixed(2)}`, `输出 1 ≈ ${VOXT_DEMO_RESAMPLE_OUTPUT.toFixed(2)}`)}</text>
      </g>
      {/if}
      {#if phase >= 3}
      <g in:fade={{ duration: 250 }}>
        <line x1={resamplePoints[VOXT_DEMO_RESAMPLE_LOWER_INDEX].x} y1={resamplePoints[VOXT_DEMO_RESAMPLE_LOWER_INDEX].y} x2={resamplePoints[VOXT_DEMO_RESAMPLE_LOWER_INDEX + 1].x} y2={resamplePoints[VOXT_DEMO_RESAMPLE_LOWER_INDEX + 1].y} stroke="var(--accent)" stroke-width="4" opacity="0.7" />
        <text x={resamplePoints[VOXT_DEMO_RESAMPLE_LOWER_INDEX].x} y={resamplePoints[VOXT_DEMO_RESAMPLE_LOWER_INDEX].y - 12} text-anchor={phone ? 'end' : 'middle'} class="detail" style="fill: var(--accent)">{t(`input ${VOXT_DEMO_RESAMPLE_INPUT[VOXT_DEMO_RESAMPLE_LOWER_INDEX].toFixed(2)}`, `输入 ${VOXT_DEMO_RESAMPLE_INPUT[VOXT_DEMO_RESAMPLE_LOWER_INDEX].toFixed(2)}`)}</text>
        <text x={resamplePoints[VOXT_DEMO_RESAMPLE_LOWER_INDEX + 1].x} y={resamplePoints[VOXT_DEMO_RESAMPLE_LOWER_INDEX + 1].y - 12} text-anchor={phone ? 'start' : 'middle'} class="detail" style="fill: var(--accent)">{t(`input ${VOXT_DEMO_RESAMPLE_INPUT[VOXT_DEMO_RESAMPLE_LOWER_INDEX + 1].toFixed(2)}`, `输入 ${VOXT_DEMO_RESAMPLE_INPUT[VOXT_DEMO_RESAMPLE_LOWER_INDEX + 1].toFixed(2)}`)}</text>
      </g>
      {/if}
      {#if phase >= 3}
      <g in:fade={{ duration: 250 }} data-resample-formula>
        <text x={W / 2} y={phone ? 170 : 250} text-anchor="middle" class="formula">{resampleRatioText}</text>
        <text x={W / 2} y={phone ? 185 : 268} text-anchor="middle" class="formula">{resampleFractionText}</text>
        <text x={W / 2} y={phone ? 200 : 286} text-anchor="middle" class="formula">{resampleLowWeightText}</text>
        <text x={W / 2} y={phone ? 218 : 310} text-anchor="middle" class="formula">{phone ? resampleBlendPhone : resampleBlendDesktop}</text>
        <text x={W / 2} y={phone ? 233 : 332} text-anchor="middle" class="formula">{phone ? resampleProductPhone : resampleProductText}</text>
        <text x={W / 2} y={phone ? 249 : 354} text-anchor="middle" class="cut">{resampleWholeText}</text>
      </g>
      {/if}
      {#if phase >= 4}
      <g in:fade={{ duration: 250 }}>
        {#if phone}
        <text x={W / 2} y="276" text-anchor="middle" class="detail">{t(`${VOXT_DEVICE_SAMPLE_RATE.toLocaleString('en-US')} ÷ ${VOXT_CAPTURE_SAMPLE_RATE.toLocaleString('en-US')} = ${VOXT_RESAMPLE_DIVISOR} · coincide ≠ copy`, `${VOXT_DEVICE_SAMPLE_RATE.toLocaleString('en-US')} ÷ ${VOXT_CAPTURE_SAMPLE_RATE.toLocaleString('en-US')} = ${VOXT_RESAMPLE_DIVISOR} · 重合 ≠ 复制`)}</text>
        {:else}
        <text x="40" y="390" class="label">{t('A 48,000-A-SECOND MIC', '每秒 48,000 个的麦克风')}</text>
        <text x="40" y="412" class="detail">{t(`${VOXT_DEVICE_SAMPLE_RATE.toLocaleString('en-US')} ÷ ${VOXT_CAPTURE_SAMPLE_RATE.toLocaleString('en-US')} = ${VOXT_RESAMPLE_DIVISOR}: output times coincide with every third input time`, `${VOXT_DEVICE_SAMPLE_RATE.toLocaleString('en-US')} ÷ ${VOXT_CAPTURE_SAMPLE_RATE.toLocaleString('en-US')} = ${VOXT_RESAMPLE_DIVISOR}：输出时间与每第三个输入时间重合`)}</text>
        <text x="40" y="434" class="detail">{t('coinciding is not copying; the converter filters nearby inputs (not drawn)', '重合不等于复制；转换器把附近的输入过滤起来（图中不画）')}</text>
        {/if}
      </g>
      {/if}
      {#if phone}
      <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('straight-line blend drawn; real filter not drawn', '图中画直线混合；真实滤波器不画')}</text>
      {:else}
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('A straight-line blend is drawn; the converter uses its own filter (AVAudioQuality.medium).', '图中画的是直线混合；转换器用自己的滤波器（AVAudioQuality.medium）。')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('44,100 and 48,000 are example device rates; the input reports its own.', '44,100 和 48,000 是例子的设备速率；真实速率由输入报告。')}</text>
      {/if}
      {:else if step === 2}
      <text x={W / 2} y={phone ? 18 : 30} text-anchor="middle" class="title">{phone ? t(`${VOXT_DEMO_AUDIO_MS / 1000} SECOND → ${VOXT_CAPTURE_FRAME_COUNT} FRAMES`, `${VOXT_DEMO_AUDIO_MS / 1000} 秒 → ${VOXT_CAPTURE_FRAME_COUNT} 帧`) : t(`${VOXT_DEMO_AUDIO_MS / 1000} SECOND OF SOUND → ${VOXT_CAPTURE_FRAME_COUNT} SHORT PIECES`, `${VOXT_DEMO_AUDIO_MS / 1000} 秒连续声音 → ${VOXT_CAPTURE_FRAME_COUNT} 小段声音`)}</text>
      <text x={W / 2} y={phone ? 34 : 52} text-anchor="middle" class="subtitle">{phone ? t('audio frame = 100 ms of sound', '音频帧 = 100 毫秒声音') : t('audio frame = a short sound slice · ms = milliseconds', '音频帧 = 一小段声音 · ms = 毫秒')}</text>
      {#if phone}
      <rect x="15" y="42" width="270" height="88" rx="10" fill="var(--bg)" stroke="var(--line)" />
      <text x="30" y="58" class="detail">{t('mic · 1 second of sound', '麦克风 · 一秒声音')}</text>
      <g transform="translate(25 0)">
        <line x1="0" y1="88" x2="250" y2="88" stroke="var(--line)" />
        <g clip-path="url(#wave-reveal)">
          <path d={wave(250, 88)} fill="none" stroke="var(--accent)" stroke-width="2.5" />
        </g>
        {#each Array.from({ length: VOXT_CAPTURE_FRAME_COUNT + 1 }, (_, i) => i) as tick}
          {#if phase >= 1 && tick <= Math.min(phase, VOXT_CAPTURE_FRAME_COUNT)}
            {@const x = tick * 25}
            <line in:fade={{ duration: 200 }} x1={x} y1="78" x2={x} y2="118" stroke="var(--line)" stroke-dasharray="3 4" />
          {/if}
        {/each}
        {#if phase >= 1}<text in:fade={{ duration: 200 }} x="0" y="130" text-anchor="middle" class="detail">0 ms</text>{/if}
        {#if phase >= 6}<text in:fade={{ duration: 200 }} x="125" y="130" text-anchor="middle" class="detail">500 ms</text>{/if}
        {#if phase >= 10}<text in:fade={{ duration: 200 }} x="250" y="130" text-anchor="middle" class="detail">1000 ms</text>{/if}
      </g>
      <text x={W / 2} y="144" text-anchor="middle" class="cut">{t('cut every 100 ms', '每 100 ms 切一下')}</text>
      <g data-frame-boxes>
      {#each frames as frame, i}
        {#if phase >= i + 1}
        {@const x = 21 + i * 26}
        <g in:fade={{ duration: 200 }}>
          <rect x={x} y="154" width="24" height="30" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={x + 12} y="173" text-anchor="middle" class="detail">{frame.seq}</text>
        </g>
        {/if}
      {/each}
      </g>
      <text x={W / 2} y="198" text-anchor="middle" class="detail">{t('boxes = the 10 frames, 100 ms each', '格子 = 10 帧，每帧 100 ms')}</text>
      {#if phase >= 11}
      <g in:fade={{ duration: 250 }} data-frame-formulas>
      <text x={W / 2} y="216" text-anchor="middle" class="formula">{VOXT_DEMO_AUDIO_MS / 1000} {t('s', '秒')} ÷ {VOXT_CAPTURE_FRAME_MS / 1000} {t('s', '秒')} = {VOXT_CAPTURE_FRAME_COUNT} {t('frames', '帧')}</text>
      <text x={W / 2} y="230" text-anchor="middle" class="formula">{VOXT_CAPTURE_SAMPLE_RATE.toLocaleString('en-US')} × {VOXT_CAPTURE_FRAME_MS / 1000} {t('s', '秒')} = {VOXT_CAPTURE_FRAME_SAMPLES.toLocaleString('en-US')} {t('each', '个一帧')}</text>
      <text x={W / 2} y="246" text-anchor="middle" class="cut">{t('live stream: each frame as it is cut · a file: after Stop', '实时流切一帧拿一帧 · 文件等到停止')}</text>
      </g>
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('waveform constructed', '波形是示意图')}</text>
      {:else}
      <rect x="30" y="75" width="660" height="150" rx="12" fill="var(--bg)" stroke="var(--line)" />
      <text x="360" y="97" text-anchor="middle" class="label">{t('MICROPHONE · SOUND KEEPS COMING', '麦克风 · 声音连续进来')}</text>
      <text x="360" y="117" text-anchor="middle" class="detail">{t('blue line = sound strength changing over time', '蓝线 = 声音强弱随时间变化')}</text>
      <g transform="translate(50 0)">
        <line x1="0" y1="160" x2="620" y2="160" stroke="var(--line)" />
        <g clip-path="url(#wave-reveal)">
          <path d={wave(620, 160)} fill="none" stroke="var(--accent)" stroke-width="2.5" />
        </g>
        {#each Array.from({ length: VOXT_CAPTURE_FRAME_COUNT + 1 }, (_, i) => i) as tick}
          {#if phase >= 1 && tick <= Math.min(phase, VOXT_CAPTURE_FRAME_COUNT)}
            {@const x = tick * 62}
            <line in:fade={{ duration: 200 }} x1={x} y1="123" x2={x} y2="197" stroke="var(--line)" stroke-dasharray="3 4" />
          {/if}
        {/each}
        {#if phase >= 1}<text in:fade={{ duration: 200 }} x="0" y="214" text-anchor="middle" class="detail">0 ms</text>{/if}
        {#if phase >= 6}<text in:fade={{ duration: 200 }} x="310" y="214" text-anchor="middle" class="detail">500 ms</text>{/if}
        {#if phase >= 10}<text in:fade={{ duration: 200 }} x="620" y="214" text-anchor="middle" class="detail">1000 ms</text>{/if}
      </g>
      {#if phase >= 11}
      <g in:fade={{ duration: 250 }} data-frame-formulas>
      <line x1={W / 2} y1="228" x2={W / 2} y2="248" stroke="var(--accent)" stroke-width="2" marker-end="url(#frame-arrow)" />
      <text x={W / 2 + 10} y="244" class="cut">{t(`helper cuts every ${VOXT_CAPTURE_FRAME_MS} ms`, `helper 每 ${VOXT_CAPTURE_FRAME_MS} ms 切一段`)}</text>
      <text x={W / 2} y="270" text-anchor="middle" class="formula">{VOXT_DEMO_AUDIO_MS / 1000} {t('s', '秒')} ÷ {VOXT_CAPTURE_FRAME_MS / 1000} {t('s', '秒')} = {VOXT_CAPTURE_FRAME_COUNT} {t('frames', '帧')}</text>
      <text x={W / 2} y="290" text-anchor="middle" class="formula">{VOXT_CAPTURE_SAMPLE_RATE.toLocaleString('en-US')} × {VOXT_CAPTURE_FRAME_MS / 1000} {t('s', '秒')} = {VOXT_CAPTURE_FRAME_SAMPLES.toLocaleString('en-US')} {t('numbers in each', '个数一帧')}</text>
      </g>
      {/if}
      <g data-frame-boxes>
      {#each frames as frame, i}
        {#if phase >= i + 1}
        {@const x = 30 + i * 66}
        <g in:fade={{ duration: 250 }}>
        <rect x={x} y="306" width="60" height="52" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={x + 30} y="326" text-anchor="middle" class="frame-title">{t(`frame ${frame.seq}`, `第 ${frame.seq} 帧`)}</text>
        <text x={x + 30} y="346" text-anchor="middle" class="frame-time">{frame.start}–{frame.end}</text>
        </g>
        {/if}
      {/each}
      </g>
      <text x={W / 2} y="378" text-anchor="middle" class="cut">{t('a live stream takes each frame as it is cut · a file waits for Stop', '实时流切好一帧拿一帧 · 文件等到停止')}</text>
      <text x={W / 2} y={H - 28} text-anchor="middle" class="footnote">{t('the row and its rate came from Step 1 and Step 2; the frame is the helper’s capture.pcm message.', '这一行和速率来自第 1、2 步；帧就是 helper 的 capture.pcm 消息。')}</text>
      <text x={W / 2} y={H - 14} text-anchor="middle" class="footnote">{t('default frame 100 ms · waveform constructed', '默认每帧 100 ms · 波形是示意图')}</text>
      {/if}
      {:else if step === 3}
      <text x={W / 2} y={phone ? 27 : 30} text-anchor="middle" class="title">{t('ONE SOUND MEASUREMENT = TWO BYTES', '一次声音测量 = 两个字节')}</text>
      <text x={W / 2} y={phone ? 44 : 54} text-anchor="middle" class="definition">{t('byte = a box holding 0–255 · 0 through 255 = 256 values', '字节 = 能存 0–255 的格子 · 共 256 种数')}</text>
      <text x={W / 2} y={phone ? 58 : 72} text-anchor="middle" class="detail">{t('trunc = drop the fraction, keep the whole number', 'trunc = 去掉小数，只留整数')}</text>

      <rect x={phone ? 35 : 30} y={phone ? 64 : 85} width={phone ? 110 : 130} height={phone ? 64 : 145} rx="10" fill="var(--bg)" stroke="var(--line)" />
      <text x={phone ? 90 : 95} y={phone ? 82 : 110} text-anchor="middle" class="label">{t('EXAMPLE', '例子')}</text>
      <text data-pcm-int={VOXT_DEMO_PCM_VALUE} x={phone ? 90 : 95} y={phone ? 114 : 153} text-anchor="middle" class="number">{VOXT_DEMO_PCM_VALUE.toLocaleString('en-US')}</text>
      {#if !phone}<text x="95" y="190" text-anchor="middle" class="detail">{t('whole-number form', '整数形式')}</text>{/if}
      {#if phase >= 1}
      <line in:fade={{ duration: 250 }} x1={phone ? 145 : 163} y1={phone ? 96 : 150} x2={phone ? 165 : 220} y2={phone ? 96 : 150} stroke="var(--muted)" stroke-width="2" marker-end="url(#byte-arrow)" />
      {/if}

      {#if phase >= 2}
      <g in:fade={{ duration: 250 }}>
      <rect x={phone ? 165 : 225} y={phone ? 64 : 85} width={phone ? 110 : 130} height={phone ? 64 : 145} rx="10" fill="var(--bg)" stroke="var(--line)" />
      <text x={phone ? 220 : 290} y={phone ? 82 : 110} text-anchor="middle" class="label">{t('SPLIT BY 256', '按 256 分组')}</text>
      <text x={phone ? 220 : 290} y={phone ? 102 : 148} text-anchor="middle" class="small-formula">{VOXT_DEMO_PCM_VALUE.toLocaleString('en-US')} ÷ {VOXT_BYTE_STATES}</text>
      {#if phase >= 3}
      <text in:fade={{ duration: 250 }} x={phone ? 220 : 290} y={phone ? 118 : 181} text-anchor="middle" class="detail">{t('= 63 remainder 255', '= 63 余 255')}</text>
      {/if}
      </g>
      {/if}
      {#if phase >= 4}
      <line in:fade={{ duration: 250 }} x1={phone ? 150 : 358} y1={phone ? 130 : 150} x2={phone ? 150 : 420} y2={phone ? 140 : 150} stroke="var(--muted)" stroke-width="2" marker-end="url(#byte-arrow)" />

      <g in:fade={{ duration: 250 }}>
      <rect x={phone ? 35 : 445} y={phone ? 142 : 85} width={phone ? 110 : 105} height={phone ? 84 : 145} rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2" />
      <text x={phone ? 90 : 497.5} y={phone ? 160 : 110} text-anchor="middle" class="label">{t('BYTE 1', '第 1 个字节')}</text>
      <text data-byte1={VOXT_DEMO_LOW_BYTE} x={phone ? 90 : 497.5} y={phone ? 188 : 153} text-anchor="middle" class="number">{VOXT_DEMO_LOW_BYTE}</text>
      <text x={phone ? 90 : 497.5} y={phone ? 206 : 184} text-anchor="middle" class="detail">{t('leftover', '余下的数')}</text>
      <text x={phone ? 90 : 497.5} y={phone ? 220 : 208} text-anchor="middle" class="order">{t('1st', '先放')}</text>
      </g>
      {/if}

      {#if phase >= 5}
      <g in:fade={{ duration: 250 }}>
      <rect x={phone ? 165 : 575} y={phone ? 142 : 85} width={phone ? 110 : 105} height={phone ? 84 : 145} rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2" />
      <text x={phone ? 220 : 627.5} y={phone ? 160 : 110} text-anchor="middle" class="label">{t('BYTE 2', '第 2 个字节')}</text>
      <text data-byte2={VOXT_DEMO_HIGH_BYTE} x={phone ? 220 : 627.5} y={phone ? 188 : 153} text-anchor="middle" class="number">{VOXT_DEMO_HIGH_BYTE}</text>
      <text x={phone ? 220 : 627.5} y={phone ? 206 : 184} text-anchor="middle" class="detail">{t('how many 256s', '有几个 256')}</text>
      <text x={phone ? 220 : 627.5} y={phone ? 220 : 208} text-anchor="middle" class="order">{t('2nd', '后放')}</text>
      </g>
      {/if}

      {#if phase >= 6}
      <g in:fade={{ duration: 250 }}>
      <text x={W / 2} y={phone ? 238 : 248} text-anchor="middle" class="formula">trunc({VOXT_DEMO_SAMPLE} × {VOXT_PCM_MAX.toLocaleString('en-US')}) = {VOXT_DEMO_PCM_VALUE.toLocaleString('en-US')}</text>
      <text x={W / 2} y={phone ? 254 : 270} text-anchor="middle" class="formula">{VOXT_DEMO_PCM_VALUE.toLocaleString('en-US')} = {VOXT_DEMO_LOW_BYTE} + {VOXT_DEMO_HIGH_BYTE} × 256</text>
      <text x={W / 2} y={phone ? 272 : 290} text-anchor="middle" class="label">{t(`LE = little-endian · low byte first: ${VOXT_DEMO_LOW_BYTE} → ${VOXT_DEMO_HIGH_BYTE}`, `LE = little-endian（小端）· 低字节先存：${VOXT_DEMO_LOW_BYTE} → ${VOXT_DEMO_HIGH_BYTE}`)}</text>
      </g>
      {/if}
      <text x={W / 2} y={H - 14} text-anchor="middle" class="footnote">{t('Non-negative sample only; negatives are left out.', '本例只展开非负数；负数的存法这里不讲。')}</text>
      {:else if step === 4}
      <text x={W / 2} y={phone ? 27 : 30} text-anchor="middle" class="title">{t('STOP KEEPS THE LAST PARTIAL FRAME', '停止时，末尾不足一帧也保留')}</text>
      <text x={W / 2} y={phone ? 44 : 55} text-anchor="middle" class="subtitle">{t(`${VOXT_DEMO_TOTAL_SAMPLES.toLocaleString('en-US')} samples · ${VOXT_CAPTURE_FRAME_SAMPLES.toLocaleString('en-US')} fill one frame`, `共 ${VOXT_DEMO_TOTAL_SAMPLES.toLocaleString('en-US')} 个样本 · 每 ${VOXT_CAPTURE_FRAME_SAMPLES.toLocaleString('en-US')} 个装满一帧`)}</text>
      <text in:fade={{ duration: 250 }} x={W / 2} y={phone ? 62 : 88} text-anchor="middle" class="formula">{VOXT_DEMO_TOTAL_SAMPLES.toLocaleString('en-US')} = {VOXT_CAPTURE_FRAME_SAMPLES.toLocaleString('en-US')} + {VOXT_CAPTURE_FRAME_SAMPLES.toLocaleString('en-US')} + {VOXT_DEMO_TAIL_SAMPLES}</text>
      {#each partialLayout as frame}
        {@const showAt = frame.full ? frame.seq + 1 : 4}
        {#if phase >= showAt}
        <g in:fade={{ duration: 250 }}>
        <rect data-frame={frame.seq} data-full={frame.full ? '1' : '0'} data-samples={frame.samples} data-bytes={frame.bytes} x={frame.x} y={frame.y} width={frame.width} height={frame.height} rx="7" fill={frame.full ? 'var(--accent-soft)' : 'var(--gen-soft)'} stroke={frame.full ? 'var(--accent)' : 'var(--gen)'} stroke-width={frame.full ? 1.5 : 2.5} />
        {#if frame.full}
          <text x={frame.x + frame.width / 2} y={frame.y + (phone ? 12 : 27)} text-anchor="middle" class="label">{t(`FULL FRAME ${frame.seq}`, `完整帧 ${frame.seq}`)}</text>
          {#if phone}
          <text x={frame.x + frame.width / 2} y={frame.y + 36} text-anchor="middle" class="detail">{frame.samples.toLocaleString('en-US')} {t('samples', '个样本')} · {frame.bytes.toLocaleString('en-US')} {t('bytes', '个字节')}</text>
          {:else}
          <text x={frame.x + frame.width / 2} y={frame.y + 52} text-anchor="middle" class="detail">{frame.samples.toLocaleString('en-US')} {t('samples', '个样本')}</text>
          <text x={frame.x + frame.width / 2} y={frame.y + 73} text-anchor="middle" class="detail">{frame.bytes.toLocaleString('en-US')} {t('bytes', '个字节')}</text>
          {/if}
        {:else}
          <text x={frame.x + (phone ? 30 : 27)} y={frame.y + (phone ? 11 : 23)} class="label amber">{t(`FINAL FRAME ${frame.seq}`, `最后一帧 ${frame.seq}`)}</text>
          {#if phone}
          <text x={frame.x + 30} y={frame.y + 34} class="detail">{frame.samples} {t('samples', '个样本')} · {frame.bytes} {t('bytes', '个字节')}</text>
          {:else}
          <text x={frame.x + 27} y={frame.y + 48} class="detail">{frame.samples} {t('samples', '个样本')}</text>
          <text x={frame.x + 27} y={frame.y + 70} class="detail">{frame.bytes} {t('bytes', '个字节')}</text>
          {/if}
        {/if}
        </g>
        {/if}
      {/each}
      {#if phase >= 3}
      <text in:fade={{ duration: 250 }} x={W / 2} y={phone ? 216 : 235} text-anchor="middle" class="cut amber">{t('Stop (not silence) → flush (send the rest)', '停止、不是安静 → flush（送出剩下的）')}</text>
      <text in:fade={{ duration: 250 }} x={W / 2} y={phone ? 232 : 255} text-anchor="middle" class="detail">{t('flush → capture.pcm → session (this recording)', 'flush → capture.pcm → session（这次录音）')}</text>
      {/if}
      {#if phase >= 5}
      <g in:fade={{ duration: 250 }}>
      <text x={W / 2} y={phone ? 250 : 275} text-anchor="middle" class="formula">{VOXT_DEMO_TAIL_SAMPLES} ÷ {VOXT_CAPTURE_SAMPLE_RATE.toLocaleString('en-US')} = {(VOXT_DEMO_TAIL_SAMPLES / VOXT_CAPTURE_SAMPLE_RATE).toFixed(5)} s</text>
      <text x={W / 2} y={phone ? 266 : 293} text-anchor="middle" class="formula">= {(VOXT_DEMO_TAIL_SAMPLES / VOXT_CAPTURE_SAMPLE_RATE * 1000).toFixed(2)} ms · {VOXT_DEMO_TAIL_SAMPLES} × 2 = {VOXT_DEMO_TAIL_BYTES} B</text>
      </g>
      {/if}
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('capture.pcm = the helper’s frame message', 'capture.pcm = helper 送的帧消息')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Public test example; the last frame is shorter, not padded.', '公开测试示例；最后一帧更短，不补齐。')}</text>
      {:else if step === 5}
      <text x={W / 2} y={phone ? 27 : 30} text-anchor="middle" class="title">{t('ONE RECORDING, TWO COPIES', '同一段录音，分成两份')}</text>
      <text x={W / 2} y={phone ? 44 : 55} text-anchor="middle" class="subtitle">{t('on the path: helper → 16 kHz → here, two copies', '这条路：helper → 16 kHz → 到这里，分成两份')}</text>
      <rect x={phone ? 35 : 250} y={phone ? 56 : 80} width={phone ? 230 : 220} height={phone ? 54 : 70} rx="10" fill="var(--bg)" stroke="var(--line)" />
      <text x={W / 2} y={phone ? 73 : 108} text-anchor="middle" class="label">{t('AUDIO FRAMES FROM HELPER', 'helper 送来的音频帧')}</text>
      <text x={W / 2} y={phone ? 93 : 131} text-anchor="middle" class="detail">{t('16 kHz (Step 2) · PCM16 bytes (Step 4)', '16 kHz（第 2 步）· PCM16 字节（第 4 步）')}</text>
      {#if phase >= 1}
      <line in:fade={{ duration: 250 }} x1={phone ? 105 : 310} y1={phone ? 110 : 151} x2={phone ? 80 : 180} y2={phone ? 128 : 184} stroke="var(--gen)" stroke-width="2" marker-end="url(#original-arrow)" />
      <g in:fade={{ duration: 250 }}>
      <rect x={phone ? 15 : 40} y={phone ? 134 : 195} width={phone ? 130 : 290} height={phone ? 118 : 105} rx="10" fill="var(--gen-soft)" stroke="var(--gen)" stroke-width="2" />
      <text x={phone ? 80 : 185} y={phone ? 155 : 224} text-anchor="middle" class="label amber">{t('KEPT HISTORY', '保留的历史录音')}</text>
      <text x={phone ? 80 : 185} y={phone ? 177 : 252} text-anchor="middle" class="detail">{t('ORIGINAL SOUND', '原来的声音')}</text>
      <text x={phone ? 80 : 185} y={phone ? 197 : 275} text-anchor="middle" class="detail">{t('unchanged', '保持原样')}</text>
      {#if phone}
        <text x="80" y="214" text-anchor="middle" class="detail">{t('same bytes', '同样的字节')}</text>
        <text x="80" y="234" text-anchor="middle" class="detail">{t('as received', '按收到的保存')}</text>
      {:else}
        <text x="185" y="294" text-anchor="middle" class="detail">{t('same bytes as received', '按收到的字节保存')}</text>
      {/if}
      </g>
      {/if}
      {#if phase >= 2}
      <line in:fade={{ duration: 250 }} x1={phone ? 195 : 410} y1={phone ? 110 : 151} x2={phone ? 220 : 540} y2={phone ? 128 : 184} stroke="var(--accent)" stroke-width="2" marker-end="url(#frame-arrow)" />
      <g in:fade={{ duration: 250 }}>
      <rect x={phone ? 155 : 390} y={phone ? 134 : 195} width={phone ? 130 : 290} height={phone ? 118 : 105} rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2" />
      <text x={phone ? 220 : 535} y={phone ? 155 : 224} text-anchor="middle" class="label">{t('MODEL COPY', '识别模型副本')}</text>
      <text x={phone ? 220 : 535} y={phone ? 177 : 252} text-anchor="middle" class="detail">{t('COPIED SOUND', '复制出的声音')}</text>
      <text x={phone ? 220 : 535} y={phone ? 197 : 275} text-anchor="middle" class="detail">{t('processing changes it', '处理只改这份')}</text>
      {#if phone}
        <text x="220" y="212" text-anchor="middle" class="detail">{t('same sound', '同样的声音')}</text>
        <text x="220" y="230" text-anchor="middle" class="detail">{t('new storage', '另存一份')}</text>
        <text x="220" y="248" text-anchor="middle" class="detail">{t('for the model', '送给模型')}</text>
      {:else}
        <text x="535" y="294" text-anchor="middle" class="detail">{t('same sound, new storage', '同样的声音，另存一份')}</text>
      {/if}
      </g>
      {/if}
      {#if phase >= 3}
      <text in:fade={{ duration: 250 }} x={W / 2} y={phone ? 264 : 328} text-anchor="middle" class="formula">{t('ORIGINAL STAYS · COPY CHANGES', '原件不动 · 副本处理')}</text>
      {/if}
      {#if phone}
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Processing is on here;', '图中开启处理；')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('keeping audio is a separate setting.', '是否保存录音由另一项设置决定。')}</text>
      {:else}
      <text x={W / 2} y={H - 14} text-anchor="middle" class="footnote">{t('Processing is on here; keeping audio is a separate setting.', '图中开启处理；是否保存录音由另一项设置决定。')}</text>
      {/if}
      {:else if step === 6}
      <text x={W / 2} y={phone ? 27 : 30} text-anchor="middle" class="title">{t('HIGH-PASS REDUCES LOW HUM', '高通滤波减弱低沉嗡声')}</text>
      <text x={W / 2} y={phone ? 44 : 53} text-anchor="middle" class="subtitle">{t('high-pass = turns down below a corner (where it starts)', '高通 = 拐点以下调小（拐点就是开始变小的地方）')}</text>
      <text x={W / 2} y={phone ? 60 : 75} text-anchor="middle" class="definition">{hpCornerText}</text>
      <text x={W / 2} y={phone ? 76 : 103} text-anchor="middle" class="label">{VOXT_HIGH_PASS_HUM_HZ} Hz {t('hum', '低沉嗡声')}</text>
      <text x={phone ? 75 : 190} y={phone ? 90 : 126} text-anchor="middle" class="detail">{t('BEFORE', '处理前')}</text>
      <line x1={phone ? 20 : 80} y1={phone ? 124 : 168} x2={phone ? 130 : 300} y2={phone ? 124 : 168} stroke="var(--line)" />
      <g transform={`translate(${phone ? 20 : 80} 0)`}><path data-wave="hum-before" data-amp="34" d={sine(phone ? 110 : 220, phone ? 124 : 168, 34, 3)} fill="none" stroke="var(--accent)" stroke-width="2.5" /></g>
      {#if phase >= 1}
      <line in:fade={{ duration: 250 }} x1={phone ? 137 : 330} y1={phone ? 124 : 168} x2={phone ? 158 : 390} y2={phone ? 124 : 168} stroke="var(--muted)" stroke-width="2" marker-end="url(#byte-arrow)" />
      <g in:fade={{ duration: 250 }}>
      <text x={phone ? 225 : 530} y={phone ? 90 : 126} text-anchor="middle" class="detail">{t('AFTER', '处理后')}</text>
      <line x1={phone ? 170 : 420} y1={phone ? 124 : 168} x2={phone ? 280 : 640} y2={phone ? 124 : 168} stroke="var(--line)" />
      <g transform={`translate(${phone ? 170 : 420} 0)`}><path data-wave="hum-after" data-amp={humAfter(34).toFixed(2)} d={sine(phone ? 110 : 220, phone ? 124 : 168, humAfter(34), 3)} fill="none" stroke="var(--accent)" stroke-width="2.5" /></g>
      </g>
      {/if}
      {#if phase >= 3}
      <text in:fade={{ duration: 250 }} x={phone ? W / 2 : 530} y={phone ? 172 : 218} text-anchor="middle" class="cut">{hpHumAfterText}</text>
      {/if}
      {#if phase >= 4}
      <g in:fade={{ duration: 250 }}>
      <text x={W / 2} y={phone ? 194 : 263} text-anchor="middle" class="label">{VOXT_HIGH_PASS_CLEAR_HZ} Hz {t('sound', '声音')}</text>
      <text x={phone ? 75 : 190} y={phone ? 208 : 286} text-anchor="middle" class="detail">{t('BEFORE', '处理前')}</text>
      <line x1={phone ? 20 : 80} y1={phone ? 242 : 328} x2={phone ? 130 : 300} y2={phone ? 242 : 328} stroke="var(--line)" />
      <g transform={`translate(${phone ? 20 : 80} 0)`}><path data-wave="clear-before" data-amp="25" d={sine(phone ? 110 : 220, phone ? 242 : 328, 25, 10)} fill="none" stroke="var(--accent)" stroke-width="2.5" /></g>
      </g>
      {/if}
      {#if phase >= 5}
      <g in:fade={{ duration: 250 }}>
      <line x1={phone ? 137 : 330} y1={phone ? 242 : 328} x2={phone ? 158 : 390} y2={phone ? 242 : 328} stroke="var(--muted)" stroke-width="2" marker-end="url(#byte-arrow)" />
      <text x={phone ? 225 : 530} y={phone ? 208 : 286} text-anchor="middle" class="detail">{t('AFTER', '处理后')}</text>
      <line x1={phone ? 170 : 420} y1={phone ? 242 : 328} x2={phone ? 280 : 640} y2={phone ? 242 : 328} stroke="var(--line)" />
      <g transform={`translate(${phone ? 170 : 420} 0)`}><path data-wave="clear-after" data-amp="25" d={sine(phone ? 110 : 220, phone ? 242 : 328, 25, 10)} fill="none" stroke="var(--accent)" stroke-width="2.5" /></g>
      <text x={phone ? W / 2 : 530} y={phone ? 266 : 378} text-anchor="middle" class="cut">{hpClearAfterText}</text>
      </g>
      {/if}
      <text x={W / 2} y={H - 14} text-anchor="middle" class="footnote">{t(`corner ${VOXT_HIGH_PASS_CORNER_HZ} Hz = ${VOXT_HIGH_PASS_CORNER_RESPONSE_DB} dB · public response`, `拐点 ${VOXT_HIGH_PASS_CORNER_HZ} Hz = ${VOXT_HIGH_PASS_CORNER_RESPONSE_DB} dB · 按公开响应`)}</text>
      {:else if step === 7}
      <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('VOICE DETECTION COUNTS 60 MS IN A ROW', '语音检测要连续数到 60 ms')}</text>
      <text x={W / 2} y={phone ? 41 : 53} text-anchor="middle" class="subtitle">{t('VAD = voice activity detection · finds speech', 'VAD = 语音活动检测，找出说话声')}</text>
      {#if phone}
      <text x={W / 2} y="55" text-anchor="middle" class="definition">{t('grey dotted = room noise · amber dashed = must pass', '灰点线 = 噪声 · 琥珀虚线 = 门槛')}</text>
      <text x={W / 2} y="68" text-anchor="middle" class="definition">{t('blue = loud enough · faint = skipped', '蓝色 = 够响 · 淡框 = 跳过')}</text>
      {:else}
      <text x={W / 2} y="75" text-anchor="middle" class="definition">{t('grey dotted = room noise · amber dashed = must pass · blue = loud enough · faint = skipped', '灰点线 = 房间噪声 · 琥珀虚线 = 必须越过 · 蓝色 = 够响 · 淡框 = 跳过')}</text>
      {/if}
      {#if phone}
      <g in:fade={{ duration: 250 }}>
        <rect x="15" y="74" width="270" height="100" rx="10" fill="var(--bg)" stroke="var(--accent)" stroke-width="2" />
        <text x={W / 2} y="88" text-anchor="middle" class="label">{t('THREE VOICE SLICES', '连续三个说话小段')}</text>
        <line x1="31" y1="132" x2="269" y2="132" stroke="var(--muted)" stroke-dasharray="2 4" />
        {#if phase >= 1}
        <line in:fade={{ duration: 250 }} x1="31" y1="116" x2="269" y2="116" stroke="var(--gen)" stroke-dasharray="6 4" />
        {/if}
        {#each phoneVadBars as bar, j}
          {@const kept = j < phJudged}
          <rect x={bar.x} y="112" width={bar.w} height="40" rx="4" fill={kept ? 'var(--accent-soft)' : 'var(--bg)'} stroke={kept ? 'var(--accent)' : 'var(--line)'} stroke-width={kept ? 2 : 1} />
          <text x={bar.cx} y="166" text-anchor="middle" class="detail">{VOXT_VAD_FRAME_MS} ms</text>
        {/each}
        {#if phase >= 1 && phase <= 3}
        <rect in:fade={{ duration: 200 }} x={phoneVadBars[Math.min(phase - 1, 2)].x - 8} y="96" width={phoneVadBars[Math.min(phase - 1, 2)].w + 16} height="56" rx="6" fill="var(--accent)" opacity="0.08" stroke="var(--accent)" stroke-dasharray="4 3" />
        {/if}
        {#if phJudged > 0}
        {@const x0 = phoneVadBars[0].x + 2}
        {@const x1 = phoneVadBars[phJudged - 1].x + phoneVadBars[phJudged - 1].w - 2}
        <path d={`M${x0},108 L${x0},116 L${x1},116 L${x1},108`} fill="none" stroke="var(--accent)" stroke-width="2" />
        <text x={(x0 + x1) / 2} y="104" text-anchor="middle" class="cut">{phJudged * VOXT_VAD_FRAME_MS} ms</text>
        {/if}
      </g>
      {:else}
      {#each vadPanels as panel, pi}
        {@const run = vadRun(pi)}
        <g in:fade={{ duration: 250 }}>
        <rect x={panel.x} y={panel.y} width={panel.width} height={panel.height} rx="10" fill="var(--bg)" stroke={pi === 0 ? 'var(--line)' : 'var(--accent)'} stroke-width={pi === 0 ? 1 : 2} />
        <text x={panel.x + panel.width / 2} y={panel.y + (phone ? 18 : 20)} text-anchor="middle" class="label">{pi === 0 ? t('ONE KEY CLICK', '一次按键声') : t('THREE VOICE SLICES', '连续三个说话小段')}</text>
        <line x1={panel.x + 16} y1={panel.noiseY} x2={panel.x + panel.width - 16} y2={panel.noiseY} stroke="var(--muted)" stroke-dasharray="2 4" />
        {#if phase >= 1}
        <line in:fade={{ duration: 250 }} x1={panel.x + 16} y1={panel.thresholdY} x2={panel.x + panel.width - 16} y2={panel.thresholdY} stroke="var(--gen)" stroke-dasharray="6 4" />
        {/if}
        {#if pi === 0 ? phase >= 2 && phase <= 4 : phase >= 5 && phase <= 7}
        {@const cursor = panel.bars[pi === 0 ? phase - 2 : phase - 5]}
        <rect in:fade={{ duration: 200 }} x={cursor.x - 8} y={panel.y + (phone ? 26 : 30)} width={cursor.width + 16} height={panel.base - panel.y - (phone ? 22 : 26)} rx="6" fill="var(--accent)" opacity="0.08" stroke="var(--accent)" stroke-dasharray="4 3" />
        {/if}
        {#each panel.bars as bar, j}
          {@const state = vadState(pi, j)}
          <rect x={bar.x} y={bar.y} width={bar.width} height={bar.height} rx="4" fill={state === 'kept' ? 'var(--accent-soft)' : 'var(--bg)'} stroke={state === 'kept' ? 'var(--accent)' : 'var(--line)'} stroke-width={state === 'kept' ? 2 : 1} stroke-dasharray={state === 'skipped' ? '3 3' : 'none'} opacity={state === 'skipped' ? 0.55 : 1} />
          <text x={bar.cx} y={panel.msY} text-anchor="middle" class="detail">{VOXT_VAD_FRAME_MS} ms</text>
        {/each}
        {#if run > 0}
        {@const x0 = panel.bars[0].x + 2}
        {@const x1 = panel.bars[run - 1].x + panel.bars[run - 1].width - 2}
        <path d={`M${x0},${panel.bracketY - 8} L${x0},${panel.bracketY} L${x1},${panel.bracketY} L${x1},${panel.bracketY - 8}`} fill="none" stroke="var(--accent)" stroke-width="2" />
        <text x={(x0 + x1) / 2} y={panel.labelY} text-anchor="middle" class="cut">{run * VOXT_VAD_FRAME_MS} ms</text>
        {/if}
        {#if phase >= 8}
        <text in:fade={{ duration: 250 }} x={panel.x + panel.width / 2} y={panel.verdictY} text-anchor="middle" class={pi === 0 ? 'detail' : 'cut'}>{pi === 0 ? t(`longest run 1 × ${VOXT_VAD_FRAME_MS} = ${VOXT_VAD_FRAME_MS} ms < ${VOXT_VAD_ONSET_MS} ms · NOT YET`, `最长连续 1 × ${VOXT_VAD_FRAME_MS} = ${VOXT_VAD_FRAME_MS} ms < ${VOXT_VAD_ONSET_MS} ms · 还不够`) : t(`${VOXT_VAD_ONSET_FRAMES} × ${VOXT_VAD_FRAME_MS} = ${VOXT_VAD_ONSET_MS} ms · SPEECH`, `${VOXT_VAD_ONSET_FRAMES} × ${VOXT_VAD_FRAME_MS} = ${VOXT_VAD_ONSET_MS} ms · 说话段`)}</text>
        {/if}
        </g>
      {/each}
      {/if}
      {#if phone}
      {#if phase >= 4}
      <text in:fade={{ duration: 250 }} x={W / 2} y="190" text-anchor="middle" class="cut">{t(`${VOXT_VAD_ONSET_FRAMES} × ${VOXT_VAD_FRAME_MS} = ${VOXT_VAD_ONSET_MS} ms · SPEECH`, `${VOXT_VAD_ONSET_FRAMES} × ${VOXT_VAD_FRAME_MS} = ${VOXT_VAD_ONSET_MS} ms · 说话段`)}</text>
      <text in:fade={{ duration: 250 }} x={W / 2} y="204" text-anchor="middle" class="detail">{t(`one click = 1 × ${VOXT_VAD_FRAME_MS} = ${VOXT_VAD_FRAME_MS} ms < ${VOXT_VAD_ONSET_MS} ms → not yet`, `一次按键 = 1 × ${VOXT_VAD_FRAME_MS} = ${VOXT_VAD_FRAME_MS} ms < ${VOXT_VAD_ONSET_MS} ms → 还不够`)}</text>
      {/if}
      {#if phase >= 8}
      <text in:fade={{ duration: 250 }} x={W / 2} y="220" text-anchor="middle" class="formula">{vadSlicePhone}</text>
      <text in:fade={{ duration: 250 }} x={W / 2} y="236" text-anchor="middle" class="detail">{vadThresholdPhone}</text>
      <text in:fade={{ duration: 250 }} x={W / 2} y="252" text-anchor="middle" class="detail">{vadRouteFilePhone}</text>
      <text in:fade={{ duration: 250 }} x={W / 2} y="268" text-anchor="middle" class="detail">{vadRouteStreamPhone}</text>
      {/if}
      {:else}
      {#if phase >= 8}
      <text in:fade={{ duration: 250 }} x={W / 2} y="320" text-anchor="middle" class="formula">{VOXT_VAD_ONSET_MS} ms ÷ {VOXT_VAD_FRAME_MS} ms = {VOXT_VAD_ONSET_FRAMES} {t('slices in a row', '个连续小段')}</text>
      <text in:fade={{ duration: 250 }} x={W / 2} y="344" text-anchor="middle" class="detail">{vadSliceDesktop}</text>
      <text in:fade={{ duration: 250 }} x={W / 2} y="366" text-anchor="middle" class="detail">{vadThresholdText}</text>
      <text in:fade={{ duration: 250 }} x={W / 2} y="388" text-anchor="middle" class="detail">{vadRouteText}</text>
      {/if}
      {/if}
      <text x={W / 2} y={H - 14} text-anchor="middle" class="footnote">{t('Constructed slices; public detector defaults.', '构造示例；采用公开检测器默认值。')}</text>
      {:else if step === 8}
      <text x={W / 2} y={phone ? 27 : 30} text-anchor="middle" class="title">{t('GAIN RAISES QUIET SPEECH', '增益让较轻的说话声变响')}</text>
      <text x={W / 2} y={phone ? 47 : 53} text-anchor="middle" class="subtitle">{t('gain = makes sound stronger · dB = a sound-level unit', '增益 = 让声音变强 · dB = 分贝，音量单位')}</text>
      <text x={W / 2} y={phone ? 69 : 75} text-anchor="middle" class="definition">+{VOXT_QUIET_GAIN_DB} dB ≈ {VOXT_QUIET_GAIN_RATIO.toFixed(2)} × {t('wave height', '波形高度')}</text>
      <g in:fade={{ duration: 250 }}>
      <text x={phone ? 75 : 190} y="120" text-anchor="middle" class="detail">{t('BEFORE', '处理前')}</text>
      <line x1={phone ? 20 : 80} y1="175" x2={phone ? 130 : 300} y2="175" stroke="var(--line)" />
      <g transform={`translate(${phone ? 20 : 80} 0)`}><path d={sine(phone ? 110 : 220, 175, 20, 5)} fill="none" stroke="var(--accent)" stroke-width="2.5" /></g>
      </g>
      {#if phase >= 1}
      <line in:fade={{ duration: 250 }} x1={phone ? 137 : 330} y1="175" x2={phone ? 158 : 390} y2="175" stroke="var(--muted)" stroke-width="2" marker-end="url(#byte-arrow)" />
      {/if}
      {#if phase >= 2}
      <g in:fade={{ duration: 250 }}>
      <text x={phone ? 225 : 530} y="120" text-anchor="middle" class="detail">{t('AFTER', '处理后')}</text>
      <line x1={phone ? 170 : 420} y1="175" x2={phone ? 280 : 640} y2="175" stroke="var(--line)" />
      <g transform={`translate(${phone ? 170 : 420} 0)`}><path d={sine(phone ? 110 : 220, 175, 20 * VOXT_QUIET_GAIN_RATIO, 5)} fill="none" stroke="var(--accent)" stroke-width="2.5" /></g>
      </g>
      {/if}
      {#if phase >= 3}
      {#if phone}
      <text in:fade={{ duration: 250 }} x={W / 2} y="222" text-anchor="middle" class="formula">{gainRatioText}</text>
      <text in:fade={{ duration: 250 }} x={W / 2} y="240" text-anchor="middle" class="detail">{gainCapsPhoneA}</text>
      <text in:fade={{ duration: 250 }} x={W / 2} y="256" text-anchor="middle" class="formula">{gainCapsPhoneB}</text>
      {:else}
      <text in:fade={{ duration: 250 }} x={W / 2} y="214" text-anchor="middle" class="formula">{gainRatioText}</text>
      <text in:fade={{ duration: 250 }} x={W / 2} y="244" text-anchor="middle" class="detail">{gainCapsText}</text>
      {/if}
      {/if}
      <text x={W / 2} y={H - 14} text-anchor="middle" class="footnote">{t('Public gain value; constructed waves share one scale.', '增益数值来自公开测试；波形同尺度构造。')}</text>
      {:else}
      <text x={W / 2} y={phone ? 16 : 30} text-anchor="middle" class="title">{t('LIMITER TURNS DOWN CROSSING PEAKS', '限幅器调低越过上限的尖峰')}</text>
      <text x={W / 2} y={phone ? 32 : 53} text-anchor="middle" class="subtitle">{t('0 dBFS = full scale (maximum)', '0 dBFS = 满幅（最大刻度）')}</text>
      <text x={W / 2} y={phone ? 48 : 75} text-anchor="middle" class="definition">{u(VOXT_LIMITER_CEILING_DB)} dBFS ≈ {VOXT_LIMITER_CEILING_RATIO.toFixed(2)} × {t('full scale', '满幅')}</text>
      {#if phone}
      <text x={W / 2} y="62" text-anchor="middle" class="detail">{t('BEFORE dashed · AFTER solid', '虚线 处理前 · 实线 处理后')}</text>
      <line x1="20" y1="125" x2="280" y2="125" stroke="var(--gen)" stroke-dasharray="4 3" />
      <text x="280" y="120" text-anchor="end" class="detail amber">{t('CEILING', '上限')}</text>
      <g transform="translate(20 0)"><path d={spike(260, 160, 60)} fill="none" stroke="var(--accent)" stroke-width="2" stroke-dasharray="5 3" opacity="0.6" /></g>
      <line x1="20" y1="160" x2="280" y2="160" stroke="var(--line)" />
      {#if phase >= 2}
      <g in:fade={{ duration: 250 }}>
      <g transform="translate(20 0)"><path d={spike(260, 160, 35)} fill="none" stroke="var(--accent)" stroke-width="2.5" /></g>
      </g>
      {/if}
      {#if phase >= 2}
      <text in:fade={{ duration: 250 }} x={W / 2} y="176" text-anchor="middle" class="cut">{t(`times-by g drops to ${limiterDropRatio.toFixed(2)}`, `倍数 g 降到 ${limiterDropRatio.toFixed(2)}`)}</text>
      {/if}
      {#if phase >= 2}
      <line x1="40" y1="206" x2="260" y2="206" stroke="var(--line)" />
      <text x="40" y="220" text-anchor="middle" class="detail">0</text>
      <text x="260" y="220" text-anchor="middle" class="detail">{VOXT_LIMITER_RECOVERY_MS} ms</text>
      {#if phase >= 3}
      <text in:fade={{ duration: 250 }} x={W / 2} y="190" text-anchor="middle" class="detail">{limiterRecoveryPhone}</text>
      <path in:fade={{ duration: 250 }} d={Array.from({ length: 21 }, (_, i) => { const t = i / 20; const g = 1 - (1 - limiterDropRatio) * Math.exp(-4 * t); const p = (g - limiterDropRatio) / (1 - limiterDropRatio); return `${i ? 'L' : 'M'}${(40 + p * 220).toFixed(1)},${(206 - p * 14).toFixed(1)}`; }).join(' ')} fill="none" stroke="var(--accent)" stroke-width="2" />
      {/if}
      <circle data-limiter-g={limiterG.toFixed(2)} cx={(40 + ((limiterG - limiterDropRatio) / (1 - limiterDropRatio)) * 220).toFixed(1)} cy={(206 - ((limiterG - limiterDropRatio) / (1 - limiterDropRatio)) * 14).toFixed(1)} r="4" fill="var(--accent)" />
      {/if}
      <text x={W / 2} y="238" text-anchor="middle" class="cut">{t('copy → speech model · kept → Retry', '副本 → 识别模型 · 保留的 → 重试')}</text>
      {:else}
      <g in:fade={{ duration: 250 }}>
      <text x="190" y="120" text-anchor="middle" class="detail">{t('BEFORE', '处理前')}</text>
      <line x1="80" y1="190" x2="300" y2="190" stroke="var(--gen)" stroke-dasharray="4 3" />
      <text x="300" y="185" text-anchor="end" class="detail amber">{t('CEILING', '上限')}</text>
      <g transform="translate(80 0)"><path d={spike(220, 225, 60)} fill="none" stroke="var(--accent)" stroke-width="2.5" /></g>
      </g>
      {#if phase >= 1}
      <line in:fade={{ duration: 250 }} x1="330" y1="225" x2="390" y2="225" stroke="var(--muted)" stroke-width="2" marker-end="url(#byte-arrow)" />
      {/if}
      {#if phase >= 2}
      <g in:fade={{ duration: 250 }}>
      <text x="530" y="120" text-anchor="middle" class="detail">{t('AFTER', '处理后')}</text>
      <line x1="420" y1="190" x2="640" y2="190" stroke="var(--gen)" stroke-dasharray="4 3" />
      <text x="640" y="185" text-anchor="end" class="detail amber">{t('CEILING', '上限')}</text>
      <g transform="translate(420 0)"><path d={spike(220, 225, 35)} fill="none" stroke="var(--accent)" stroke-width="2.5" /></g>
      </g>
      <text in:fade={{ duration: 250 }} x="530" y="255" text-anchor="middle" class="cut">{t('peak at the ceiling', '尖峰降到上限')}</text>
      <text in:fade={{ duration: 250 }} x={W / 2} y="278" text-anchor="middle" class="detail">{limiterRecoveryText}</text>
      {/if}
      {#if phase >= 2}
      <line x1="80" y1="316" x2="640" y2="316" stroke="var(--line)" />
      <text x="80" y="334" text-anchor="middle" class="detail">0</text>
      <text x="640" y="334" text-anchor="middle" class="detail">{VOXT_LIMITER_RECOVERY_MS} ms</text>
      <text x="86" y="306" text-anchor="start" class="detail">{`g ${limiterDropRatio.toFixed(2)}`}</text>
      <text x="634" y="286" text-anchor="end" class="detail">{t('g 1', 'g 1')}</text>
      {#if phase >= 3}
      <path in:fade={{ duration: 250 }} d={Array.from({ length: 21 }, (_, i) => { const t = i / 20; const g = 1 - (1 - limiterDropRatio) * Math.exp(-4 * t); const p = (g - limiterDropRatio) / (1 - limiterDropRatio); return `${i ? 'L' : 'M'}${(80 + p * 560).toFixed(1)},${(316 - p * 24).toFixed(1)}`; }).join(' ')} fill="none" stroke="var(--accent)" stroke-width="2" />
      {/if}
      <circle data-limiter-g={limiterG.toFixed(2)} cx={(80 + ((limiterG - limiterDropRatio) / (1 - limiterDropRatio)) * 560).toFixed(1)} cy={(316 - ((limiterG - limiterDropRatio) / (1 - limiterDropRatio)) * 24).toFixed(1)} r="4" fill="var(--accent)" />
      {/if}
      <text x={W / 2} y="358" text-anchor="middle" class="cut">{t('model copy → speech model (live or file)', '模型副本 → 识别模型（实时流或文件）')}</text>
      <text x={W / 2} y="380" text-anchor="middle" class="detail muted">{t('kept recording (Step 6) → Retry (run it again)', '保留的录音（第 6 步）→ 重试（再跑一次）')}</text>
      {/if}
      <text x={W / 2} y={H - 14} text-anchor="middle" class="footnote">{t('Public ceiling; constructed peak; same scale.', '公开默认上限；尖峰同尺度构造。')}</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 16px; font-weight: 650; fill: var(--fg); }
  .subtitle { font-size: 13px; font-weight: 600; fill: var(--accent); }
  .label { font-size: 12px; font-weight: 700; fill: var(--fg); }
  .detail { font-size: 11px; fill: var(--fg); }
  .cut { font-size: 12px; font-weight: 650; fill: var(--accent); }
  .formula { font-family: var(--mono); font-size: 12px; font-weight: 650; fill: var(--fg); }
  .frame-title { font-size: 11px; font-weight: 650; fill: var(--fg); }
  .frame-time { font-family: var(--mono); font-size: 10px; fill: var(--fg); }
  .definition { font-size: 13px; font-weight: 600; fill: var(--muted); }
  .small-formula { font-family: var(--mono); font-size: 15px; font-weight: 650; fill: var(--fg); }
  .number { font-family: var(--mono); font-size: 27px; font-weight: 700; fill: var(--fg); }
  .order { font-size: 12px; font-weight: 700; fill: var(--fg); }
  .maphead { font-size: 12px; font-weight: 650; fill: var(--muted); }
  .mapid { font-size: 12px; fill: var(--fg); }
  .mapnode { font-size: 12px; font-weight: 700; fill: var(--fg); }
  .amber { fill: var(--gen); }
  .footnote { font-size: 10.5px; }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .label, .detail, .cut, .formula, .frame-title, .frame-time, .order, .definition, .footnote { font-size: 11px; }
    .maphead, .mapnode { font-size: 11px; }
    .mapid { font-size: 11px; }
    .small-formula { font-size: 13px; }
    .number { font-size: 24px; }
  }
</style>
