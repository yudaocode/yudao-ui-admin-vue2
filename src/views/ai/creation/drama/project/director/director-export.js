// AI 短剧 3D 导演：逐帧渲染，导出 MP4 视频、单帧图片

import { BufferTarget, CanvasSource, Mp4OutputFormat, Output } from 'mediabunny/dist/bundles/mediabunny.mjs'

import { totalFrames } from './director'
import {
  createDirectorWorld,
  applyDirectorFrame,
  directorRenderer,
  disposeDirectorWorld
} from './director-scene'

/** Encode each designed frame explicitly, independent of monitor refresh rate or tab throttling. */
export async function exportDirectorVideo(doc, progress, signal) {
  let renderer, world, output, source
  try {
    renderer = directorRenderer()
    world = createDirectorWorld(doc)
    world.guides.visible = false
    renderer.setSize(doc.aspect === '16:9' ? 1280 : 720, doc.aspect === '16:9' ? 720 : 1280)
    output = new Output({ format: new Mp4OutputFormat(), target: new BufferTarget() })
    source = new CanvasSource(renderer.domElement, { codec: 'avc', bitrate: 5000000 })
    output.addVideoTrack(source, { frameRate: doc.fps })
    await output.start()
    for (let frame = 0; frame < totalFrames(doc); frame++) {
      if (signal.aborted) {
        throw new Error('导出已取消')
      }
      applyDirectorFrame(world, doc, frame)
      renderer.render(world.scene, world.camera)
      await source.add(frame / doc.fps, 1 / doc.fps)
      progress((frame + 1) / totalFrames(doc))
      if (frame % 8 === 0) {
        await new Promise((resolve) => setTimeout(resolve, 0))
      }
    }
    await output.finalize()
    if (!output.target.buffer) {
      throw new Error('视频编码未返回数据')
    }
    return new Blob([output.target.buffer], { type: 'video/mp4' })
  } catch (e) {
    if (output?.state === 'started') await output.cancel().catch(() => {})
    throw e
  } finally {
    source?.close()
    if (world) disposeDirectorWorld(world)
    renderer?.dispose()
    renderer?.forceContextLoss()
  }
}
