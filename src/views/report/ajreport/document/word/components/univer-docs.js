/**
 * Word 文档运行时（资源包的 docs 入口）的类型与加载：资源地址、清单校验、完整性校验与 Excel 共用一个加载器（见 document/utils/univer-runtime.ts），
 * 本文件只声明 docs 入口的接口。接口说明见资源包 src/docs.js 的 mountDocument 注释。
 */
import { loadUniverEntry } from '@/views/report/ajreport/document/utils'
/** 加载 Word 的 docs 入口；同一页面只加载一次 */
export const loadUniverDocsRuntime = () =>
  loadUniverEntry('docs', (runtime) => typeof runtime.mountDocument === 'function' && !!runtime.io)
/** 解析文档快照（JSON 字符串）；空内容返回 null，不是文档快照时抛错 */
export const parseDocSnapshot = (content) => {
  if (!content) {
    return null
  }
  const snapshot = JSON.parse(content)
  if (!snapshot || typeof snapshot !== 'object' || !snapshot.body) {
    throw new Error('报表内容不是 Word 文档快照')
  }
  return snapshot
}
export const DOCX_MIME_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' // docx 的文件类型
