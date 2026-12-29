import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
/** Folder of these scripts, the app's front end, and a work folder for raw takes (outside git). */
export const HERE = dirname(fileURLToPath(import.meta.url))
export const F = join(HERE, '../../frontend')
export const S = process.env.WORK ?? join(HERE, 'work')
export const FF = process.env.FFMPEG ?? 'ffmpeg'
export const APP = process.env.APP ?? 'http://127.0.0.1:5210/', API = process.env.API ?? 'http://127.0.0.1:8010'
for (const d of ['cap/out', 'cap/env', 'look']) mkdirSync(join(S, d), { recursive: true })
