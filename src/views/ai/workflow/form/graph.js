/** 新建工作流的默认图：开始 → 内容模板 → 结束 */
export function createDefaultWorkflowGraph() {
  return {
    nodes: [
      {
        id: 'start',
        type: 'start',
        position: { x: 80, y: 200 },
        data: { config: { parameters: [{ name: 'name', required: true }] }}
      },
      {
        id: 'template_1',
        type: 'template',
        position: { x: 400, y: 200 },
        data: { config: { template: '你好，{{start.name}}' }}
      },
      {
        id: 'end',
        type: 'end',
        position: { x: 720, y: 200 },
        data: { config: { outputs: [{ name: 'text', value: '{{template_1.output}}' }] }}
      }
    ],
    edges: [
      { id: 'edge_1', source: 'start', target: 'template_1' },
      { id: 'edge_2', source: 'template_1', target: 'end' }
    ]
  }
}
