import { Composition } from 'remotion'
import { Film, PARTS } from './Film'
import { FPS, H, TOTAL, W } from './timeline'

export const Root: React.FC = () => (
  <>
    <Composition id="Film" component={Film} durationInFrames={TOTAL} fps={FPS} width={W} height={H} defaultProps={{ subs: true, bgm: true, sound: true }} />
    {PARTS.map(({ id, picture, duration }) => <Composition key={id} id={id} component={picture} durationInFrames={duration} fps={FPS} width={W} height={H} />)}
  </>
)
