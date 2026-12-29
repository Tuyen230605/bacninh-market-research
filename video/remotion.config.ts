import { Config } from '@remotion/cli/config'
// The 3D scenes need the graphics card; `angle` is the backend that offers WebGL 2 on Linux, macOS and Windows.
Config.setChromiumOpenGlRenderer('angle')
Config.setVideoImageFormat('jpeg')
Config.setJpegQuality(96)
Config.setDelayRenderTimeoutInMilliseconds(180000)
Config.setOverwriteOutput(true)
