import { Audio, Sequence, staticFile } from 'remotion'

/** Narration with its effects, and the music, each mixed to the second of the film by `audio/full/mix.py`. */
export const FullSound: React.FC<{ bgm: boolean }> = ({ bgm }) => <>
  <Sequence name="Giọng đọc" layout="none"><Audio src={staticFile('audio/full/voice.wav')} /></Sequence>
  <Sequence name="Hiệu ứng" layout="none"><Audio src={staticFile('audio/full/effects.wav')} /></Sequence>
  {bgm && <Sequence name="Nhạc" layout="none"><Audio src={staticFile('audio/full/music.wav')} /></Sequence>}
</>
