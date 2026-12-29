import { Audio, Sequence, staticFile } from 'remotion'
import { EFFECTS, MUSIC, VOICE } from '../sound'

/** Voice, music and every effect on its own row of the timeline. */
export const Sound: React.FC<{ bgm: boolean }> = ({ bgm }) => (
  <>
    <Sequence name="Giọng đọc" layout="none"><Audio src={staticFile(VOICE)} /></Sequence>
    {bgm && <Sequence name="Nhạc" layout="none"><Audio src={staticFile(MUSIC)} /></Sequence>}
    {EFFECTS.map((e, i) => <Sequence key={i} name={e.what} from={e.from} durationInFrames={e.duration} layout="none"><Audio src={staticFile(e.src)} trimBefore={e.skip} volume={e.volume} /></Sequence>)}
  </>
)
