import {
  attachUniverEntryStyle,
  checkUniverEntry,
  getUniverIoCapabilities,
  loadUniverEntry
} from '@/views/report/ajreport/document/utils'
export const PDF_MIME_TYPE = 'application/pdf' // PDF 的文件类型
export const UNIVER_PDF_ENTRY = 'pdf' // 查看器入口名
export const UNIVER_PDF_WORKBENCH_ENTRY = 'pdf-workbench' // 设计器工作台入口名
// ========== AJ 合同（宿主侧，挂载、编解码时传入） ==========
export const AJ_PDF_SCOPE = {
  elementTypes: ['text', 'image', 'shape', 'line', 'ellipse'],
  shapeTypes: ['rect', 'line', 'ellipse']
} // AJ PDF 合同范围：浏览器能生成的元素类型与图形类型
export const AJ_PDF_DESIGN_SCOPE = {
  elementTypes: [...AJ_PDF_SCOPE.elementTypes, 'table'],
  shapeTypes: AJ_PDF_SCOPE.shapeTypes
} // 设计器的设计范围：浏览器范围另开放后端已支持的单页表格
const ELEMENT_LABELS = {
  text: '文本',
  list: '列表',
  image: '图片',
  svg: 'SVG',
  table: '表格',
  qrcode: '二维码',
  barcode: '条码',
  shape: '图形',
  line: '直线',
  ellipse: '椭圆',
  polygon: '多边形',
  stamp: '印章',
  ink: '手写笔迹',
  checkbox: '复选框',
  radioGroup: '单选组',
  select: '下拉框',
  annotation: '审阅批注',
  redaction: '脱敏涂黑'
}
/** 元素类型的显示名，未登记的类型原样返回 */
const describeElement = (type) => ELEMENT_LABELS[type] || String(type)
const UNSUPPORTED_METADATA = {
  watermarkText: '防伪水印',
  excludeBasePdfOnExport: '导出时去掉底图',
  startPageNumber: '起始页码',
  bookmarks: '书签',
  batesConfig: 'Bates 编号',
  nativeTextSpansByPage: '底图原生文字编辑'
} // 合同外的模板元数据：组件能设置，但 AJ 后端不处理
const PDF_DATA_URI_PREFIX = 'data:application/pdf;base64,'
const IMAGE_DATA_URI_RE = /^data:image\/(png|jpe?g);base64,/i
/** 元素与页面没有交集：导出时不会出现在纸面上 */
const isOutsidePage = (element, size) => {
  const t = element === null || element === void 0 ? void 0 : element.transform
  if (!t || !size) {
    return false
  }
  return t.left >= size.width || t.top >= size.height || t.left + t.width <= 0 || t.top + t.height <= 0
}
/**
 * 按 AJ 合同检查快照，逐条列出范围外的内容（纯函数，不改快照）。
 * scopeLabel 是提示里范围的名称
 */
export const createAjPdfValidator =
  (scope, scopeLabel = 'AJ PDF 合同') =>
    (snapshot) => {
      var _a, _b, _c, _d
      const problems = []
      const add = (code, message, extra) => problems.push({ code, message, ...(extra || {}) })
      const doc = snapshot.document
      const ref = snapshot.sourceDocumentRef
      let basePdfPageCount = 0
      if (ref) {
        if (!ref.dataUri) {
          add('BASE_PDF_MISSING', '底图没有内容（sourceDocumentRef.dataUri 为空）')
        } else if (!ref.dataUri.startsWith(PDF_DATA_URI_PREFIX)) {
          add('BASE_PDF_EXTERNAL', '底图必须内嵌为 data:application/pdf;base64，不支持外部地址')
        }
        basePdfPageCount = Number(ref.pageCount) || 0
      }
      doc.pageOrder.forEach((pageId, index) => {
        var _a, _b, _c
        const page = doc.pages[pageId]
        const label = `第 ${index + 1} 页`
        if (page.sourcePageNumber != null) {
          if (!ref) {
            add('BASE_PDF_PAGE', `${label}引用了底图第 ${page.sourcePageNumber} 页，但模板没有底图`, {
              pageId
            })
          } else if (basePdfPageCount && page.sourcePageNumber > basePdfPageCount) {
            add(
              'BASE_PDF_PAGE',
              `${label}引用了底图第 ${page.sourcePageNumber} 页，底图只有 ${basePdfPageCount} 页`,
              { pageId }
            )
          }
        }
        if (page.rotation) {
          add('PAGE_ROTATION', `${label}设置了旋转 ${page.rotation}°，不在 AJ PDF 合同里`, { pageId })
        }
        if (page.cropBox) {
          add('PAGE_CROP_BOX', `${label}设置了裁剪框，不在 AJ PDF 合同里`, { pageId })
        }
        const elements =
        ((_b = (_a = snapshot.editState) === null || _a === void 0 ? void 0 : _a.elementsByPage) === null ||
        _b === void 0
          ? void 0
          : _b[pageId]) || {}
        const size = page.pageSize || doc.pageSize
        for (const [elementId, element] of Object.entries(elements)) {
          const where = { pageId, elementId }
          const name = `${label}的${describeElement(element.type)}「${element.name || elementId}」`
          if (!element.hidden && isOutsidePage(element, size)) {
            add(
              'ELEMENT_OUT_OF_PAGE',
              `${name}：整个在页面之外（页面 ${Math.round(size.width)}×${Math.round(
                size.height
              )} pt），不会输出`,
              where
            )
          }
          if (!scope.elementTypes.includes(element.type)) {
            add('ELEMENT_TYPE', `${name}：${describeElement(element.type)}不在${scopeLabel}里`, where)
            continue
          }
          if (element.type === 'shape' && !scope.shapeTypes.includes(element.shapeType || 'rect')) {
            add('SHAPE_TYPE', `${name}：形状 ${element.shapeType} 不在${scopeLabel}里`, where)
          }
          if (element.type === 'image') {
            let src = element.src || ''
            if (element.resourceId) {
              const binding =
              (_c = snapshot.resourceBindings) === null || _c === void 0 ? void 0 : _c[element.resourceId]
              if (!binding) {
                add('IMAGE_RESOURCE', `${name}：引用的资源 ${element.resourceId} 不存在`, where)
              } else {
                src = binding.dataUri || ''
              }
            }
            if (src && !IMAGE_DATA_URI_RE.test(src)) {
              add(
                'IMAGE_SOURCE',
                `${name}：图片必须内嵌为 PNG 或 JPEG（data URI），不支持外部地址、SVG、WebP、GIF`,
                where
              )
            } else if (!src && !element.bindingField) {
              add('IMAGE_EMPTY', `${name}：没有图片内容，也没有绑定字段`, where)
            }
          }
          if (element.type === 'text' && Array.isArray(element.richSpans) && element.richSpans.length) {
            add('TEXT_FEATURE', `${name}：富文本片段（richSpans）不在 AJ PDF 合同里`, where)
          }
          if (element.type === 'text' && Number(element.columns) > 1) {
            add('TEXT_FEATURE', `${name}：多栏文本（columns=${element.columns}）不在 AJ PDF 合同里`, where)
          }
          if (element.type === 'table' && (element.showPageSubtotal || element.showGrandTotal)) {
            add('TABLE_FEATURE', `${name}：表格的页小计、总计不在 AJ PDF 合同里`, where)
          }
          if (element.linkUrl || element.linkPageIndex != null) {
            add('ELEMENT_LINK', `${name}：设置了链接，导出的 PDF 不保留链接等活动内容`, where)
          }
        }
      })
      for (const [key, label] of Object.entries(UNSUPPORTED_METADATA)) {
        const value = (_a = snapshot.metadata) === null || _a === void 0 ? void 0 : _a[key]
        if (value === undefined || value === null || value === false || value === '') {
          continue
        }
        if (typeof value === 'object' && !Array.isArray(value) && !Object.keys(value).length) {
          continue
        }
        if (Array.isArray(value) && !value.length) {
          continue
        }
        add('METADATA', `模板设置了${label}（metadata.${key}），不在 AJ PDF 合同里`)
      }
      if (
        Object.keys(
          ((_b = snapshot.editState) === null || _b === void 0 ? void 0 : _b.nativeTextSpansByPage) || {}
        ).length
      ) {
        add('METADATA', '模板带有底图原生文字编辑（editState.nativeTextSpansByPage），不在 AJ PDF 合同里')
      }
      if (
        (_d = (_c = snapshot.editState) === null || _c === void 0 ? void 0 : _c.suppressedSourceIds) === null ||
      _d === void 0
          ? void 0
          : _d.length
      ) {
        add('METADATA', '模板隐藏了底图原生文字（editState.suppressedSourceIds），不在 AJ PDF 合同里')
      }
      return problems
    }
/** 浏览器生成范围的校验：浏览器导出（io.encodePdf）、浏览器预览、inspect().browserProblems */
export const ajPdfBrowserValidator = createAjPdfValidator(AJ_PDF_SCOPE, '浏览器生成范围')
export const AJ_PDF_BLOCKED_COMMANDS = {
  'pdfs-ui.operation.upload-base-pdf':
    '组件自带的导入不能选择处理方式；请用顶部「导入PDF」（按次选择服务端或浏览器）',
  'pdfs-ui.operation.open-preview':
    '组件自带的预览、JSON 交换在浏览器填数或整体改写模板；请用顶部「预览」，导出在预览里',
  'pdfs-ui.operation.save-to-host': '保存请用顶部「保存」（带 AJ 的版本号）',
  'pdfs.command.replace-snapshot': '整体替换模板（AI 生成、JSON 应用）会覆盖整个模板，不在 AJ PDF 合同里',
  'pdfs.command.save-version': '组件的内存版本与 AJ 的保存版本号（乐观锁）是两套，工作台不开放',
  'pdfs.command.restore-version': '组件的内存版本与 AJ 的保存版本号（乐观锁）是两套，工作台不开放',
  'pdfs.command.set-bates-config': 'Bates 编号不在 AJ PDF 合同里，服务端导出不处理',
  'pdfs.command.set-bookmarks': '书签不在 AJ PDF 合同里，服务端导出不处理',
  'pdfs.command.set-native-text-spans': '底图原生文字编辑不在 AJ PDF 合同里，服务端导出不处理',
  'pdfs.command.replace-native-text': '底图原生文字编辑不在 AJ PDF 合同里，服务端导出不处理',
  'pdfs.command.set-page-crop-box': '页面裁剪不在 AJ PDF 合同里，服务端导出不处理',
  'pdfs.command.rotate-page': '页面旋转不在 AJ PDF 合同里，服务端导出不处理'
} // 工作台里不开放的组件能力：命令编号 → 原因（blockedCommands）
/** 元素（形状再看形状类型）是否在当前范围内允许 */
const isAllowedElement = (scope, type, shapeType) =>
  scope.elementTypes.includes(type) && (type !== 'shape' || scope.shapeTypes.includes(shapeType || 'rect'))
/** 动态命令检查（commandGuard）：命令越出合同时返回原因 */
export const createAjPdfCommandGuard = (scope) => (info, context) => {
  var _a, _b, _c, _d
  const params = info.params || {}
  switch (info.id) {
    case 'pdfs.command.add-element': {
      const type =
        params.elementType || ((_a = params.element) === null || _a === void 0 ? void 0 : _a.type) || 'text'
      const shapeType = (_b = params.element) === null || _b === void 0 ? void 0 : _b.shapeType
      if (isAllowedElement(scope, type, shapeType)) {
        return ''
      }
      return `${describeElement(type)}${
        type === 'shape' && shapeType ? '（' + shapeType + '）' : ''
      }不在 AJ PDF 合同里，服务端导出不处理`
    }
    case 'pdfs.command.update-elements': {
      const linked = (params.updates || []).some((item) => {
        const value = item.patch || item.element || {}
        return !!value.linkUrl || (value.linkPageIndex !== undefined && value.linkPageIndex !== null)
      })
      return linked ? '元素链接是 PDF 活动内容，AJ PDF 合同不保留' : ''
    }
    case 'pdfs-ui.operation.set-interaction-mode':
      return params.mode === 'ink' || params.mode === 'form' ? '手写笔迹、表单填写模式不在 AJ PDF 合同里' : ''
    case 'pdfs.command.find-and-replace-text': {
      if (params.includeNativeText === false) {
        return ''
      }
      const spans =
        (_d = (_c = context.getSnapshot()) === null || _c === void 0 ? void 0 : _c.editState) === null ||
        _d === void 0
          ? void 0
          : _d.nativeTextSpansByPage
      return spans && Object.keys(spans).length
        ? '替换底图原生文字不在 AJ PDF 合同里；请取消「包含底图文字」后再替换'
        : ''
    }
    default:
      return ''
  }
}
const INSERT_MENUS = {
  'pdfs-ui.menu.insert-text': ['text'],
  'pdfs-ui.menu.start-insert-text': ['text'],
  'pdfs-ui.menu.insert-paragraph': ['text'],
  'pdfs-ui.menu.insert-list': ['list'],
  'pdfs-ui.menu.insert-divider': ['shape', 'line'],
  'pdfs-ui.menu.insert-image': ['image'],
  'pdfs-ui.menu.insert-image-2': ['image'],
  'pdfs-ui.menu.insert-table': ['table'],
  'pdfs-ui.menu.insert-table-2': ['table'],
  'pdfs-ui.menu.insert-static-table': ['table'],
  'pdfs-ui.menu.insert-qrcode': ['qrcode'],
  'pdfs-ui.menu.insert-qrcode-2': ['qrcode'],
  'pdfs-ui.menu.insert-barcode': ['barcode'],
  'pdfs-ui.menu.insert-barcode-2': ['barcode'],
  'pdfs-ui.menu.insert-shape': ['shape', 'rect'],
  'pdfs-ui.menu.insert-stamp': ['stamp'],
  'pdfs-ui.menu.insert-stamp-2': ['stamp']
} // 插入类菜单 → [元素类型, 形状]：不在范围内的隐藏
const ALWAYS_HIDDEN_MENUS = [
  'pdfs-ui.operation.upload-base-pdf',
  'pdfs-ui.operation.open-preview',
  'pdfs-ui.menu.open-json',
  'pdfs-ui.menu.mode-ink',
  'pdfs-ui.menu.annotate-highlight',
  'pdfs-ui.menu.annotate-underline',
  'pdfs-ui.menu.annotate-strike',
  'pdfs-ui.menu.annotate-stamp'
] // 始终隐藏的组件菜单：导入、预览、JSON 交换、手写笔迹与批注
/** mountPdf 的 AJ 宿主选项：界面裁剪、菜单与命令限制、校验、导入导出必须显式指定 target、保存剥离临时元数据 */
export const buildAjPdfHostOptions = (scope = AJ_PDF_DESIGN_SCOPE) => ({
  features: {
    datasetBinding: true,
    reportWidgets: {
      qrcode: scope.elementTypes.includes('qrcode'),
      barcode: scope.elementTypes.includes('barcode'),
      dynamicTable: scope.elementTypes.includes('table')
    },
    // 组件自带的底图上传、移除按钮：导入只走宿主按钮
    basePdfOverlay: false
  },
  hiddenMenus: [
    ...ALWAYS_HIDDEN_MENUS,
    ...Object.entries(INSERT_MENUS)
      .filter(([, [type, shapeType]]) => !isAllowedElement(scope, type, shapeType))
      .map(([id]) => id)
  ],
  blockedCommands: AJ_PDF_BLOCKED_COMMANDS,
  commandGuard: createAjPdfCommandGuard(scope),
  disallowedInteractionModes: ['ink', 'form'],
  validator: createAjPdfValidator(scope),
  browserValidator: ajPdfBrowserValidator,
  // 导入、导出必须显式指定 target，不自动选择
  requireExplicitIoTarget: true,
  rejectRotatedOrCroppedBasePdf: true,
  flattenBasePdfAcroForm: true,
  // 字段树、示例数据不写进模板；不传 data 时不用快照里的示例数据填数
  stripTransientMetadataOnSave: true,
  stripSampleDataWhenNoData: true
})
/**
 * 浏览器严格解析 PDF 的选项（io.decodePdf 的第三个参数）：拒绝旋转、裁剪、页面框原点不是 (0, 0) 的页面，
 * 表单域固化进底图（固化失败报 PDF_FORM_FLATTEN）
 */
export const AJ_PDF_DECODE_OPTIONS = { rejectRotatedOrCroppedPages: true, flattenAcroForm: true }
export const AJ_PDF_ENCODE_OPTIONS = {
  validator: ajPdfBrowserValidator,
  stripSampleDataWhenNoData: true
} // 浏览器生成 PDF 的选项（io.encodePdf 的第二个参数）：限定在浏览器生成范围
// ========== 浏览器生成 PDF ==========
/** 中文字体地址：可选配置 VUE_APP_AJREPORT_PDF_FONT_URL（见 .env），为空时用资源包的默认字库 */
export const getAjPdfBrowserFontUrl = () => (process.env.VUE_APP_AJREPORT_PDF_FONT_URL || '').trim()
/** 浏览器生成 PDF 的范围：同设计范围（表格按资源包自动分页、续页重复表头；页小计、总计不开放） */
export const ajPdfBrowserRenderValidator = createAjPdfValidator(AJ_PDF_DESIGN_SCOPE, '浏览器生成范围')
let fontLoading = null // 字体字节：同一页面只下载一次；失败后清掉，下次预览重试
/** 下载配置地址上的中文 TrueType 字体（不带登录凭据）；地址无效、下载失败或内容为空时报错 */
export const loadAjPdfFontBytes = () => {
  const url = getAjPdfBrowserFontUrl()
  if (!fontLoading) {
    fontLoading = (async() => {
      let href
      try {
        href = new URL(url, window.location.href).href
      } catch {
        throw new Error(`中文字体地址无效（${url}）`)
      }
      let response
      try {
        response = await fetch(href, { credentials: 'omit' })
      } catch (error) {
        throw new Error(`中文字体下载失败（${url}）：${error.message}`)
      }
      if (!response.ok) {
        throw new Error(`中文字体下载失败（${url}）：HTTP ${response.status}`)
      }
      const bytes = new Uint8Array(await response.arrayBuffer())
      if (!bytes.length) {
        throw new Error(`中文字体是空文件（${url}）`)
      }
      return bytes
    })()
    fontLoading.catch(() => {
      fontLoading = null
    })
  }
  return fontLoading
}
/**
 * 中文字体（交给 render.fonts；显式字体时资源包不读快照自带的字体，不可用、缺字都报错）：
 * 1. 配置了 VUE_APP_AJREPORT_PDF_FONT_URL 时只用它，不带凭据下载后交字节；
 * 2. 否则用资源包 io.createCjkFontSources 的默认字库（固定版本、带完整性摘要，由资源包下载、校验）。
 *    只要常规体，粗体由资源包描边模拟
 *
 * @return fonts 交给 render.fonts；label 是字体来源，用于提示
 */
export const resolveAjPdfFonts = async(runtime) => {
  const url = getAjPdfBrowserFontUrl()
  if (url) {
    const bytes = await loadAjPdfFontBytes()
    return {
      fonts: [{ family: 'AJ PDF 中文字体', weight: 'normal', bytes }],
      label: `配置的中文字体 ${url}`
    }
  }
  // 入口能力已由 loadAjPdfBrowserRuntime 校验
  const fonts = runtime.io.createCjkFontSources()
  if (!(fonts === null || fonts === void 0 ? void 0 : fonts.length) || fonts.some((font) => !font.url)) {
    throw new Error('资源包的默认字库没有返回字体地址')
  }
  return { fonts, label: `默认字库 ${fonts.map((font) => font.url).join('、')}` }
}
/**
 * 渲染选项：嵌入字体子集（subset-ttf），字体不可用、缺字都报错（fallback、missingGlyph 都是 error）；
 * 表格超出元素高度时自动分页、续页重复表头
 */
export const buildAjPdfRenderOptions = (fonts, onWarning) => ({
  cjkTextMode: 'subset-ttf',
  fonts,
  fallback: 'error',
  missingGlyph: 'error',
  onWarning,
  tablePagination: 'auto',
  repeatHeader: true
})
/** 生成失败的说明：字体不可用、缺字（资源包的 PdfRenderError）标明原因，其余原样 */
export const describeAjPdfRenderError = (error) => {
  const message = (error === null || error === void 0 ? void 0 : error.message) || String(error)
  if ((error === null || error === void 0 ? void 0 : error.code) === 'FONT_UNAVAILABLE') {
    return `中文字体不可用（下载失败、校验不符、损坏或不是 TrueType 字体）：${message}`
  }
  if ((error === null || error === void 0 ? void 0 : error.code) === 'MISSING_GLYPH') {
    return `中文字体缺少文档要用的字：${message}`
  }
  return message
}
/**
 * 加载查看入口用于生成 PDF（同一页面只加载一次，失败可重试）。入口须有 io.encodePdf、io.createCjkFontSources、
 * io.calculateTableRowCapacity，缺任一项即报错：自配字体时也不能用只带旧 encodePdf 的资源包
 */
export const loadAjPdfBrowserRuntime = async() => {
  const runtime = await loadUniverPdfRuntime()
  const io = runtime.io
  if (
    typeof (io === null || io === void 0 ? void 0 : io.encodePdf) !== 'function' ||
    typeof io.createCjkFontSources !== 'function' ||
    typeof io.calculateTableRowCapacity !== 'function'
  ) {
    throw new Error('资源包的 PDF 入口不支持严格浏览器生成')
  }
  return runtime
}
/** 是否 PDF 运行时入口 */
const isPdfRuntime = (runtime) => typeof runtime.mountPdf === 'function' && !!runtime.io
/** 加载查看入口（不挂样式）；同一页面只加载一次 */
export const loadUniverPdfRuntime = () =>
  loadUniverEntry(UNIVER_PDF_ENTRY, isPdfRuntime, { withStyle: false })
/** 加载查看入口并挂上它的样式（只读查看器用，样式一直保留，同 sheets、docs）；与上面共用同一次加载 */
export const loadUniverPdfView = () => loadUniverEntry(UNIVER_PDF_ENTRY, isPdfRuntime)
/** 加载设计器工作台入口（不挂样式，样式见 attachPdfWorkbenchStyle）；并发调用共用同一次加载 */
export const loadUniverPdfWorkbench = () =>
  loadUniverEntry(UNIVER_PDF_WORKBENCH_ENTRY, isPdfRuntime, {
    withStyle: false
  })
/** 资源包里有没有接口版本一致的工作台入口；不能用（含没有配置资源地址、清单读不到）时返回原因 */
export const checkPdfWorkbench = () => checkUniverEntry(UNIVER_PDF_WORKBENCH_ENTRY)
/** 挂上工作台样式，返回释放函数：设计器离开时调用（引用计数见 document/utils/univer-runtime.ts） */
export const attachPdfWorkbenchStyle = () => attachUniverEntryStyle(UNIVER_PDF_WORKBENCH_ENTRY)
/** 入口声明的浏览器处理能力；未声明时只有服务端 */
export const getPdfIoCapabilities = (entry) => getUniverIoCapabilities(entry)
/** 解析 PDF 快照（JSON 字符串）；空内容返回 null，不是 PDF 快照时抛错 */
export const parsePdfSnapshot = (content) => {
  if (!content) {
    return null
  }
  const snapshot = JSON.parse(content)
  if (
    !snapshot ||
    typeof snapshot !== 'object' ||
    snapshot.schema !== 'univer-pdf-unit' ||
    !snapshot.document
  ) {
    throw new Error('报表内容不是 PDF 报表快照')
  }
  return snapshot
}
export const AJ_PDF_CONTENT_MAX_BYTES = 16777215 // 报表内容（content 列 mediumtext）的上限：JSON 的 UTF-8 字节数
/** 快照的 JSON 超过 content 列上限时报错（浏览器导入替换当前内容前检查；服务端导入由后端校验） */
export const assertContentSize = (snapshot) => {
  const size = new TextEncoder().encode(JSON.stringify(snapshot)).length
  if (size > AJ_PDF_CONTENT_MAX_BYTES) {
    throw new Error(
      `导入后的内容有 ${size} 字节，超过报表内容上限 ${AJ_PDF_CONTENT_MAX_BYTES} 字节，无法保存`
    )
  }
}
/** 短随机编号，形如 pdf-xxxxxxxx */
const randomId = (prefix) => {
  const bytes = crypto.getRandomValues(new Uint8Array(4))
  return prefix + '-' + Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}
/**
 * 浏览器导入的干净快照：与后端 /report/aj/document/import（type 为 pdf）的结果同形（见 pdf-backend/contract.md §3.4），
 * 只有底图、页数与页尺寸，没有元素、资源与 metadata，替换整个模板；两种导入的结果一致
 */
export const buildImportedSnapshot = (decoded, fileName) => {
  var _a
  const { sourceDocumentRef, pageSizes } = decoded.outcome
  if (
    !((_a =
      sourceDocumentRef === null || sourceDocumentRef === void 0 ? void 0 : sourceDocumentRef.dataUri) ===
      null || _a === void 0
      ? void 0
      : _a.startsWith('data:application/pdf;base64,')) ||
    !(pageSizes === null || pageSizes === void 0 ? void 0 : pageSizes.length)
  ) {
    throw new Error('浏览器解析结果没有底图或页面')
  }
  const pages = {}
  const pageOrder = []
  pageSizes.forEach((size, index) => {
    const id = randomId('page')
    pageOrder.push(id)
    pages[id] = {
      id,
      title: 'Page ' + (index + 1),
      sourcePageNumber: index + 1,
      pageSize: { width: size.width, height: size.height, preset: size.preset || 'CUSTOM' },
      backgroundColor: '#ffffff'
    }
  })
  return {
    schema: 'univer-pdf-unit',
    schemaVersion: 1,
    id: randomId('pdf'),
    rev: 1,
    name: fileName.replace(/\.pdf$/i, ''),
    sourceDocumentRef: {
      ...sourceDocumentRef,
      id: sourceDocumentRef.id || randomId('src'),
      fileName: sourceDocumentRef.fileName || fileName,
      pageCount: pageSizes.length
    },
    document: { pageSize: { ...pages[pageOrder[0]].pageSize }, pages, pageOrder },
    editState: {
      elementsByPage: Object.fromEntries(pageOrder.map((id) => [id, {}])),
      elementOrderByPage: Object.fromEntries(pageOrder.map((id) => [id, []]))
    },
    resourceBindings: {},
    metadata: {}
  }
}
const HOST_METADATA_KEYS = ['datasets', 'sampleData'] // 宿主注入到 metadata 的键：字段树、示例数据，不属于模板
/** 记下快照自带（不是宿主注入）的 metadata.datasets、sampleData，保存时还原 */
export const pickBaselineMetadata = (snapshot) => {
  const baseline = {}
  for (const key of HOST_METADATA_KEYS) {
    if ((snapshot === null || snapshot === void 0 ? void 0 : snapshot.metadata) && key in snapshot.metadata) {
      baseline[key] = snapshot.metadata[key]
    }
  }
  return baseline
}
/**
 * 保存前去掉宿主注入的字段树、示例数据（还原快照自带的值）；metadata 因此变空时一并去掉
 */
export const stripHostMetadata = (snapshot, baseline) => {
  if (!snapshot.metadata) {
    return snapshot
  }
  const metadata = { ...snapshot.metadata }
  for (const key of HOST_METADATA_KEYS) {
    if (key in baseline) {
      metadata[key] = baseline[key]
    } else {
      delete metadata[key]
    }
  }
  const rest = { ...snapshot }
  delete rest.metadata
  return Object.keys(metadata).length ? { ...rest, metadata } : rest
}
/** PDF 字节转 Blob：开头不是 %PDF- 时报错（如接口报错的 JSON），不当作 PDF 显示或下载 */
export const toPdfBlob = (bytes, what) => {
  const header = String.fromCharCode(...bytes.subarray(0, 5))
  if (header !== '%PDF-') {
    throw new Error(`${what}不是 PDF 文件`)
  }
  return new Blob([bytes], { type: PDF_MIME_TYPE })
}
