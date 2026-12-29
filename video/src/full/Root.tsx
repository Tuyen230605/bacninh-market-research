import { Composition } from 'remotion'
import { FullFilm } from './FullFilm'
import { FPS, TOTAL } from './timeline'

export const FullRoot: React.FC = () => <Composition id="FullFilm" component={FullFilm} durationInFrames={TOTAL} fps={FPS} width={1920} height={1080} defaultProps={{ subs: true, bgm: true, sound: true }} />
