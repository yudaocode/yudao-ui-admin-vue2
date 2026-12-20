const AiImagePlatformEnum = {
  BYTEDANCE: 'BYTEDANCE',
  MIDJOURNEY: 'MIDJOURNEY',
  OPENAI: 'OPENAI',
  ALIBABA: 'ALIBABA',
  SILICONFLOW: 'SILICONFLOW',
  STABILITYAI: 'STABILITYAI'
}
/**
 * AI 绘图：模型能力常量
 *
 * 1. 能力只在代码中维护，不新增后台配置；新模型上线 = 在这里加一项
 * 2. 只按 `${platform}:${model}` 精确匹配，不做子串、前缀猜测
 * 3. 决定表单显示哪些字段、可选值与上限；后端只做 VO 的必要校验
 * 4. 「已登记」不代表已与真实上游联调
 */
export const AiImageInputRoleLabels = {
  reference: '参考图',
  blend: '融图',
  swap_source: '来源脸',
  swap_target: '目标图',
  cref: '角色参考',
  sref: '风格参考',
  mask: '蒙版'
} // AI 绘图输入图片角色的名称
const PROMPT_MAX = 1200 // 与 AiImageDrawReqVO.prompt 上限一致
const IMAGE_ACCEPT = ['image/png', 'image/jpeg']
const TONG_YI_PIXEL = {
  sizeMode: 'pixel',
  sizes: ['1024x1024', '1280x720', '720x1280', '1152x768'],
  custom: { min: 512, max: 1440, step: 8 }
}
const SEEDREAM_BASE = {
  client: 'ARK_SEEDREAM',
  sizeMode: 'tier',
  negativePrompt: false,
  fixed: [
    { name: 'sequential_image_generation', value: '不传', note: '官方默认 disabled，每任务 1 张' },
    { name: 'response_format', value: 'url', note: '结果转存文件服务' },
    { name: 'watermark', value: 'false', note: '不加水印' },
    { name: 'optimize_prompt_options', value: '{ mode: standard }', note: '标准提示词优化' }
  ],
  guide: [
    '0 张参考图 = 文生图；1 张 = 图片编辑（含改字）；2–10 张 = 多图参考，提示词中用“图1、图2”指代',
    '结构：主体描述 + 风格 + 美学；关键信息靠前；用正向表达代替“不要 xxx”',
    '需要文字时明确“生成文字”，写清位置、风格、材质，文字用引号包裹',
    '编辑时一次只做一件事，多实体时写明“对谁做什么”'
  ]
}
export const IMAGE_MODEL_CAPABILITIES = {
  'OPENAI:gpt-image-1': {
    client: 'OPENAI_IMAGE',
    sizeMode: 'fixed',
    sizes: ['1024x1024', '1536x1024', '1024x1536'],
    qualities: ['auto', 'high', 'medium', 'low'],
    promptMax: PROMPT_MAX,
    negativePrompt: false,
    reference: { max: 0 },
    status: { legacy: '官方有该模型的历史下线公告，上线前按官方模型页核实' }
  },
  'ALIBABA:wanx2.1-t2i-turbo': {
    client: 'DASHSCOPE_IMAGE',
    ...TONG_YI_PIXEL,
    promptMax: PROMPT_MAX,
    negativePrompt: false,
    reference: { max: 0 }
  },
  'SILICONFLOW:Kwai-Kolors/Kolors': {
    client: 'SILICONFLOW_IMAGE',
    sizeMode: 'pixel',
    sizes: ['1024x1024', '960x1280', '768x1024', '720x1440', '720x1280'],
    promptMax: PROMPT_MAX,
    negativePrompt: true,
    reference: { max: 1, maxMb: 10, accept: [...IMAGE_ACCEPT, 'image/webp'] },
    advanced: [
      {
        key: 'seed',
        label: '随机种子',
        type: 'number',
        min: 0,
        max: 9999999999,
        placeholder: '留空随机'
      },
      { key: 'steps', label: '推理步数', type: 'number', min: 1, max: 50, default: 20 },
      {
        key: 'cfgScale',
        label: '引导系数',
        type: 'number',
        min: 0,
        max: 20,
        step: 0.5,
        default: 7.5
      }
    ]
  },
  // Seedream 5.0 flash：本期只开放已实测的 2K 文生图；参考图、其它档位未实测，暂不开放
  'BYTEDANCE:doubao-seedream-5-0-flash-260915': {
    ...SEEDREAM_BASE,
    tiers: ['2K'],
    promptMax: 1000,
    reference: { max: 0 },
    guide: SEEDREAM_BASE.guide?.slice(1) // 不开放参考图：去掉参考图的写法建议
  },
  'BYTEDANCE:doubao-seedream-5-0-260128': {
    ...SEEDREAM_BASE,
    tiers: ['2K', '3K'],
    promptMax: 1000,
    reference: { max: 10, maxMb: 10, accept: IMAGE_ACCEPT }
  },
  'BYTEDANCE:doubao-seedream-4-5-251128': {
    ...SEEDREAM_BASE,
    tiers: ['2K', '4K'],
    promptMax: 800,
    reference: { max: 10, maxMb: 5, accept: IMAGE_ACCEPT }
  },
  'BYTEDANCE:doubao-seedream-4-0-250828': {
    ...SEEDREAM_BASE,
    tiers: ['1K', '2K', '4K'],
    promptMax: 800,
    reference: { max: 10, maxMb: 5, accept: IMAGE_ACCEPT }
  }
} // 已登记模型的能力：键 = `${platform}:${model}`，只做精确匹配
export const PLATFORM_FALLBACK = {
  [AiImagePlatformEnum.OPENAI]: {
    client: 'OPENAI_IMAGE',
    sizeMode: 'fixed',
    sizes: ['1024x1024'],
    promptMax: PROMPT_MAX,
    negativePrompt: false,
    reference: { max: 0 }
  },
  [AiImagePlatformEnum.ALIBABA]: {
    client: 'DASHSCOPE_IMAGE',
    sizeMode: 'fixed',
    sizes: ['1024x1024'],
    promptMax: PROMPT_MAX,
    negativePrompt: false,
    reference: { max: 0 }
  },
  [AiImagePlatformEnum.SILICONFLOW]: {
    client: 'SILICONFLOW_IMAGE',
    sizeMode: 'fixed',
    sizes: ['1024x1024'],
    promptMax: PROMPT_MAX,
    negativePrompt: false,
    reference: { max: 0 }
  },
  [AiImagePlatformEnum.STABILITYAI]: {
    client: 'STABILITY_IMAGE',
    sizeMode: 'fixed',
    sizes: ['1024x1024'],
    promptMax: PROMPT_MAX,
    negativePrompt: false,
    reference: { max: 0 }
  },
  [AiImagePlatformEnum.BYTEDANCE]: null
} // 未登记的模型标识：按平台保守能力（仅文生图、无参考图）；ByteDance 没有默认客户端，不可选
export const DOU_BAO_UNREGISTERED = '未登记的豆包图片模型：只有登记的 Seedream 版本可用' // 未登记的豆包模型的不可用说明
/** 查找模型能力；null 表示不可选 */
export function getImageModelCapability(platform, model) {
  const capability = IMAGE_MODEL_CAPABILITIES[`${platform}:${model}`]
  if (capability) {
    return capability
  }
  return PLATFORM_FALLBACK[platform] ?? null
}
/** 是否为 AI 绘图支持的平台（其它平台不出现在模型下拉） */
export function isImagePlatform(platform) {
  return platform === AiImagePlatformEnum.MIDJOURNEY || platform in PLATFORM_FALLBACK
}
/** 尺寸 宽x高 换算为最简比例，例如 1792x1024 → 7:4 */
export function getSizeRatio(width, height) {
  if (!width || !height) {
    return ''
  }
  const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b))
  const divisor = gcd(width, height)
  return `${width / divisor}:${height / divisor}`
}
/** 解析 宽x高 */
export function parseSize(size) {
  const [width, height] = size.split('x').map(Number)
  return { width, height }
}
