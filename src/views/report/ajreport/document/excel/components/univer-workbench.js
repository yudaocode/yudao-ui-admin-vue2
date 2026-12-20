import {
  attachUniverEntryStyle,
  loadUniverEntry,
  loadUniverManifest
} from '@/views/report/ajreport/document/utils'
export const UNIVER_WORKBENCH_ENTRY = 'sheets-workbench' // 工作台入口名
const AJ_FORMAT_KEY = 'ajFormat' // 快照格式版本标记，同后端 AjUniverSnapshotUtil
const AJ_FORMAT = { type: 'univer', version: 1 }
/** 绘图资源的名称；浮动 DOM 的绘图类型；图表的组件键，同后端 AjUniverSnapshotUtil */
const RESOURCE_DRAWING = 'SHEET_DRAWING_PLUGIN'
const DRAWING_TYPE_DOM = 8
export const AJ_CHART_COMPONENT_KEY = 'AjExcelChart'
/** 挂载前：快照没有格式标记时补上 ajFormat */
const ajPrepareSnapshot = (snapshot) => {
  snapshot.custom = snapshot.custom || {}
  if (!snapshot.custom[AJ_FORMAT_KEY]) {
    snapshot.custom[AJ_FORMAT_KEY] = { ...AJ_FORMAT }
  }
  return snapshot
}
/** 保存时：写回 ajFormat（后端据此识别 Univer 快照） */
const ajTransformSavedSnapshot = (snapshot) => {
  snapshot.custom = snapshot.custom || {}
  snapshot.custom[AJ_FORMAT_KEY] = { ...AJ_FORMAT }
  return snapshot
}
export const AJ_SHEETS_CONTRACT_OPTIONS = {
  // 单元格属性只写顶层 expand、group（'1'、'0'）、hideIf、auto（'1'），不写 yudaoMeta
  cellMetaLayout: 'flat',
  // 固定 #{数据集.字段}
  placeholderSyntax: 'hash',
  // 没设 expand 的占位符按纵向扩展（角标同）：只有 'h' 横向
  implicitExpand: 'v',
  chartComponentKey: AJ_CHART_COMPONENT_KEY,
  prepareSnapshot: ajPrepareSnapshot,
  transformSavedSnapshot: ajTransformSavedSnapshot
} // Excel 经典（sheets）、工作台（sheets-workbench）两个入口共用的 AJ 合同选项
/**
 * 工作台的界面裁剪：只留数据集绑定与 AJ 后端读取的单元格属性，其余面板项关闭；
 * contextualCellBinding：属性面板按单元格区分，绑定格只显示 expand、group、hideIf，静态格只显示 auto，合并格不能新设横向扩展、分组（已有的保留）
 */
const AJ_WORKBENCH_FEATURES = {
  datasetBinding: true,
  printTemplate: false,
  sampleDataFill: false,
  syntaxSelector: false,
  advancedCellBinding: false,
  contextualCellBinding: true,
  visualTab: false,
  analyticsTab: false,
  fillTab: false,
  aiCopilot: false,
  versionHistory: false,
  loopBlocks: false,
  outlines: false,
  queryParamsConfig: false,
  builtinPreviewModal: false
}
const AJ_WORKBENCH_HIDDEN_MENUS = [
  'yudao-sheets-ui.menu.import',
  'yudao-sheets-ui.menu.export',
  'yudao-sheets-ui.menu.fill-dataset',
  'yudao-sheets-ui.menu.print-preview'
] // 隐藏的组件菜单，保留「属性面板」开关
/** 工作台里不开放的组件命令：命令编号 → 原因。菜单隐藏之外，执行前再拦一次 */
const AJ_WORKBENCH_BLOCKED_COMMANDS = {
  'yudao-sheets-ui.operation.import-file':
    '组件自带的导入只应用第一张工作表；请用顶部「导入xlsx」（整个工作簿替换）',
  'yudao-sheets.command.apply-imported-sheet':
    '只替换当前（第一张）工作表的数据，会丢其他工作表；导入请用顶部「导入xlsx」',
  'yudao-sheets-ui.operation.open-modal':
    '组件自带的动态展开预览、套打与导出在浏览器里填数；请用顶部「预览」，导出、打印在查看器里',
  'yudao-sheets-ui.operation.fill-sample-dataset':
    '样例填数会把示例数据写进模板；AJ 的数据由服务端预览按数据集取数',
  'yudao-sheets.command.fill-dataset': '浏览器填数会把数据写进模板；AJ 的数据由服务端预览按数据集取数',
  'yudao-sheets.command.generate-pivot-sheet': '透视表不在 AJ 的 Excel 合同里，后端不处理',
  'yudao-sheets.command.toggle-group-collapse': '分组折叠不在 AJ 的 Excel 合同里，后端不处理',
  'sheets.command.toggle-tree-node': '树形折叠不在 AJ 的 Excel 合同里，后端不处理',
  'yudao-sheets.command.insert-fill-row': '填报行不在 AJ 的 Excel 合同里，后端不处理',
  'yudao-sheets.command.delete-fill-row': '填报行不在 AJ 的 Excel 合同里，后端不处理',
  'yudao-sheets.command.save-version': '组件的内存版本与 AJ 的保存版本号（乐观锁）是两套，不开放',
  'yudao-sheets.command.restore-version': '组件的内存版本与 AJ 的保存版本号（乐观锁）是两套，不开放',
  'yudao-sheets-ui.operation.update-features': '工作台的能力开关由 AJ 宿主决定'
}
export const AJ_WORKBENCH_OPTIONS = {
  ...AJ_SHEETS_CONTRACT_OPTIONS,
  // 组件左栏字段树的 MIME，外加 AJ 字段的 MIME
  dragFieldMimeTypes: ['application/x-yudao-sheet-field', 'application/x-aj-field'],
  features: AJ_WORKBENCH_FEATURES,
  hiddenMenus: AJ_WORKBENCH_HIDDEN_MENUS,
  blockedCommands: AJ_WORKBENCH_BLOCKED_COMMANDS,
  // 打印配置不开放：标题只说绑定与扩展
  localeOverrides: {
    yudaoSheets: {
      ribbon: { inspector: '单元格属性' },
      sidebar: { inspectorTitle: '单元格绑定与扩展' }
    }
  }
} // 工作台的 AJ 合同选项：在 AJ_SHEETS_CONTRACT_OPTIONS 之上加拖拽字段、界面裁剪、菜单与命令限制
/**
 * 合同摘要（保存前检查）：工作表、图表、格式标记、绑定格，以及不该出现在 AJ 快照里的 yudao 键
 * （cell.custom.yudaoMeta、_yudao* 填报跟踪、sheet.custom.yudao*、YUDAO_* 资源）
 */
export const summarizeContract = (snapshot) => {
  var _a, _b, _c, _d
  const result = {
    sheets: [],
    charts: 0,
    drawings: 0,
    ajFormat: null,
    boundCells: 0,
    foreignKeys: [],
    resources: []
  }
  if (!snapshot) {
    return result
  }
  result.ajFormat = ((_a = snapshot.custom) === null || _a === void 0 ? void 0 : _a[AJ_FORMAT_KEY]) || null
  result.resources = (snapshot.resources || [])
    .map((item) => (item === null || item === void 0 ? void 0 : item.name))
    .filter(Boolean)
  for (const name of result.resources) {
    if (/^YUDAO/i.test(name)) {
      result.foreignKeys.push({ where: 'resources', key: name })
    }
  }
  // 绘图资源：{ 工作表编号: { data: { 绘图编号: 绘图项 } } }，data 是 JSON 字符串
  let drawings = {}
  const resource = (snapshot.resources || []).find(
    (item) => (item === null || item === void 0 ? void 0 : item.name) === RESOURCE_DRAWING
  )
  if (resource === null || resource === void 0 ? void 0 : resource.data) {
    try {
      drawings = JSON.parse(resource.data) || {}
    } catch {
      drawings = {}
    }
  }
  for (const sheetId of Object.keys(drawings)) {
    const data = ((_b = drawings[sheetId]) === null || _b === void 0 ? void 0 : _b.data) || {}
    for (const id of Object.keys(data)) {
      result.drawings++
      if (
        ((_c = data[id]) === null || _c === void 0 ? void 0 : _c.drawingType) === DRAWING_TYPE_DOM &&
        ((_d = data[id]) === null || _d === void 0 ? void 0 : _d.componentKey) === AJ_CHART_COMPONENT_KEY
      ) {
        result.charts++
      }
    }
  }
  const order = snapshot.sheetOrder || []
  for (const sheetId of Object.keys(snapshot.sheets || {})) {
    const sheet = snapshot.sheets[sheetId] || {}
    let cells = 0
    for (const key of Object.keys(sheet.custom || {})) {
      if (/^_?yudao/i.test(key)) {
        result.foreignKeys.push({ where: sheet.name || sheetId, key })
      }
    }
    const cellData = sheet.cellData || {}
    for (const r of Object.keys(cellData)) {
      for (const c of Object.keys(cellData[r] || {})) {
        const cell = cellData[r][c]
        if (!cell) {
          continue
        }
        cells++
        if (typeof cell.v === 'string' && cell.v.includes('#{')) {
          result.boundCells++
        }
        for (const key of Object.keys(cell.custom || {})) {
          if (/^_?yudao/i.test(key)) {
            result.foreignKeys.push({ where: `${sheet.name || sheetId}!${r},${c}`, key })
          }
        }
      }
    }
    result.sheets.push({
      id: sheetId,
      name: sheet.name || '',
      inOrder: order.includes(sheetId),
      cells,
      merges: (sheet.mergeData || []).length
    })
  }
  return result
}
/**
 * 检查 AJ 合同（工作台保存前、导入替换前）：每张工作表都在 sheetOrder 里、带 ajFormat、没有 yudao 的元数据键
 * （yudaoMeta、填报跟踪、YUDAO_* 资源）。返回全部问题，空为通过；有问题时不保存、不替换。
 * 导入的文件还没挂载，格式标记由挂载时补上（见 ajPrepareSnapshot），检查时传 requireFormat: false
 */
export const checkContract = (summary, options = {}) => {
  const problems = []
  if (options.requireFormat !== false && !summary.ajFormat) {
    problems.push('快照缺少格式标记 ajFormat')
  }
  const lost = summary.sheets.filter((sheet) => !sheet.inOrder)
  if (lost.length) {
    problems.push(`工作表 ${lost.map((sheet) => sheet.name || sheet.id).join('、')} 不在工作表顺序里`)
  }
  if (summary.foreignKeys.length) {
    const first = summary.foreignKeys
      .slice(0, 3)
      .map((item) => `${item.where} 的 ${item.key}`)
      .join('、')
    problems.push(
      `快照里有 AJ 后端不认识的组件数据（${first}${summary.foreignKeys.length > 3 ? ' 等' : ''}）`
    )
  }
  return problems
}
/** 加载工作台入口脚本（不挂样式，样式见 attachUniverWorkbenchStyle）；并发调用共用同一次加载 */
export const loadUniverWorkbench = async() => {
  const runtime = await loadUniverEntry(
    UNIVER_WORKBENCH_ENTRY,
    (module) => typeof module.mountWorkbench === 'function',
    { withStyle: false }
  )
  return { runtime, manifest: await loadUniverManifest() }
}
/**
 * 挂上工作台的样式（带完整性校验），返回释放函数：组件离开时调用，样式不留在其他页面上（引用计数见 document/utils/univer-runtime.ts）
 */
export const attachUniverWorkbenchStyle = () => attachUniverEntryStyle(UNIVER_WORKBENCH_ENTRY)
