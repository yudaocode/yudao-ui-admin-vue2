import { generateUUID } from '@/utils'

/**
 * AI 短剧画布：节点、连线规则，分组、复制，以及按项目业务数据构建的资源关系图
 *
 * 节点执行（保存剧本、出图、生成视频等）调用各自的业务接口，并把业务编号记在节点的 business 中；画布只保存文档
 */
export const DRAMA_CANVAS_LABELS = {
  text: '文本',
  script: '剧本',
  image: '图片',
  video: '视频',
  audio: '声音',
  previs: '3D 导演',
  group: '分组'
}
export const DRAMA_CANVAS_ICONS = {
  text: 'ep:edit-pen',
  script: 'ep:document',
  image: 'ep:picture',
  video: 'ep:video-camera',
  audio: 'ep:microphone',
  previs: 'ep:film',
  group: 'ep:folder'
}
export const DRAMA_CANVAS_ADD_KINDS = ['text', 'script', 'image', 'video', 'audio', 'previs'] // 可从工具条添加的节点：分组由「成组」产生
export const DRAMA_IMAGE_PURPOSES = [
  { label: '角色', value: 'character' },
  { label: '场景', value: 'location' },
  { label: '道具', value: 'prop' },
  { label: '起始帧', value: 'frame' }
]
const CANVAS_INPUTS = {
  text: [],
  script: ['text'],
  image: ['text', 'script', 'image'],
  video: ['text', 'script', 'image', 'audio', 'video'],
  audio: ['text', 'image'],
  group: [],
  previs: ['text', 'script']
} // 每种节点允许的输入节点
/** 生成节点编号：n- 前缀加 UUID */
function newId() {
  return `n-${generateUUID()}`
}
/** 空白画布文档 */
export function emptyDramaCanvas() {
  return { schema: 1, nodes: [], edges: [] }
}
/** 新建画布节点 */
export function newDramaCanvasNode(kind, position) {
  return {
    id: newId(),
    kind,
    position,
    data: {
      title: `${DRAMA_CANVAS_LABELS[kind]}节点`,
      content: '',
      prompt: '',
      url: '',
      ...(kind === 'image' ? { purpose: 'character' } : {}),
      ...(kind === 'group' ? { width: 650, height: 430 } : {})
    }
  }
}
/** 连线的问题：为空表示可以连接 */
export function getDramaConnectionIssue(doc, source, target) {
  const from = doc.nodes.find((item) => item.id === source)
  const to = doc.nodes.find((item) => item.id === target)
  if (!from || !to || source === target) {
    return '请连接两个不同的节点'
  }
  if (from.kind === 'previs') {
    return '预演不直接作为输入：请在 3D 导演中导出视频，加入动作参考后在镜头中选用'
  }
  if (!CANVAS_INPUTS[to.kind].includes(from.kind)) {
    return '这两种节点不能建立输入关系'
  }
  if (to.kind === 'audio' && from.kind === 'image') {
    if (from.data.purpose !== 'character') {
      return '声音只能关联角色图片'
    }
    const linked = doc.edges.some(
      (edge) => edge.target === target && doc.nodes.find((item) => item.id === edge.source)?.kind === 'image'
    )
    if (linked) {
      return '一个声音节点只能关联一个角色'
    }
  }
  if (doc.edges.some((edge) => edge.source === source && edge.target === target)) {
    return '连线已存在'
  }
  // 从 target 出发能回到 source，则形成循环
  const visited = new Set()
  const reaches = (id) => {
    if (id === source) {
      return true
    }
    if (visited.has(id)) {
      return false
    }
    visited.add(id)
    return doc.edges.filter((edge) => edge.source === id).some((edge) => reaches(edge.target))
  }
  return reaches(target) ? '连线不能形成循环' : ''
}
/** 可以作为该种节点下游的节点种类：从连接点拖到空白处时供选择 */
export function getDramaCanvasDownstreamKinds(kind) {
  return DRAMA_CANVAS_ADD_KINDS.filter((item) => CANVAS_INPUTS[item].includes(kind))
}
/** 获得节点的输入节点 */
export function getDramaCanvasInputs(doc, id) {
  return doc.edges
    .filter((edge) => edge.target === id)
    .map((edge) => doc.nodes.find((item) => item.id === edge.source))
    .filter(Boolean)
}
/** 删除节点：删除分组时解散分组，组内节点保留 */
export function removeDramaCanvasNodes(doc, ids) {
  const removed = new Set(ids)
  doc.nodes = doc.nodes
    .filter((item) => !removed.has(item.id))
    .map((item) => (item.parentId && removed.has(item.parentId) ? { ...item, parentId: undefined } : item))
  doc.edges = doc.edges.filter((edge) => !removed.has(edge.source) && !removed.has(edge.target))
}
/**
 * 复制节点：选中分组时连同组内节点；复制品不关联业务数据（避免两个节点改同一份剧本、分镜），保留输入连线
 */
export function cloneDramaCanvasNodes(doc, selected) {
  const ids = new Set(selected)
  doc.nodes.filter((item) => item.parentId && ids.has(item.parentId)).forEach((item) => ids.add(item.id))
  const idMap = new Map([...ids].map((id) => [id, newId()]))
  const nodes = doc.nodes
    .filter((item) => ids.has(item.id))
    .map((item) => {
      const clone = JSON.parse(JSON.stringify(item))
      clone.id = idMap.get(item.id)
      clone.position = { x: item.position.x + 40, y: item.position.y + 40 }
      clone.parentId = item.parentId ? idMap.get(item.parentId) : undefined
      if (clone.data.actorNodeId) {
        clone.data.actorNodeId = idMap.get(clone.data.actorNodeId) || clone.data.actorNodeId
      }
      clone.data.title += ' · 副本'
      delete clone.data.business
      if (clone.kind === 'previs') {
        clone.data.directorSourceId = item.data.directorSourceId || item.id
      }
      return clone
    })
  const edges = doc.edges
    .filter((edge) => ids.has(edge.target))
    .map((edge) => ({
      id: generateUUID(),
      source: idMap.get(edge.source) || edge.source,
      target: idMap.get(edge.target)
    }))
  doc.nodes.push(...nodes)
  doc.edges.push(...edges)
  return nodes
}
/** 选中的节点成组：分组不嵌套 */
export function groupDramaCanvasNodes(doc, ids) {
  const children = doc.nodes.filter((item) => ids.includes(item.id) && item.kind !== 'group')
  if (!children.length) {
    return undefined
  }
  const minX = Math.min(...children.map((item) => item.position.x))
  const minY = Math.min(...children.map((item) => item.position.y))
  const group = newDramaCanvasNode('group', { x: minX - 30, y: minY - 52 })
  group.data.width = Math.max(...children.map((item) => item.position.x + 320)) - minX + 60
  group.data.height = Math.max(...children.map((item) => item.position.y + 270)) - minY + 85
  doc.nodes.unshift(group)
  children.forEach((item) => (item.parentId = group.id))
  return group
}
/** 视频节点的镜头顺序：优先按视频之间的连线，其余按填写的顺序 */
export function getOrderedDramaCanvasVideos(doc) {
  const videos = doc.nodes
    .filter((item) => item.kind === 'video')
    .sort((a, b) => (a.data.order || 0) - (b.data.order || 0))
  const result = []
  const pending = new Set(videos.map((item) => item.id))
  while (pending.size) {
    const next = videos.find(
      (item) =>
        pending.has(item.id) && !doc.edges.some((edge) => edge.target === item.id && pending.has(edge.source))
    )
    if (!next) {
      break
    }
    result.push(next)
    pending.delete(next.id)
  }
  return result
}
// ========== 资源关系图：按项目业务数据构建，连线即镜头的引用 ==========
