import type { CSSProperties } from 'react'
import type { LayerKey, Metric, WardRecord } from '../../api/types'
import Sides from '../../components/Sides'
import { fmt } from '../../lib/format'
import { late } from '../../lib/late'
import { standing, type StandingKey } from '../../lib/standing'
import { useApp } from '../../store/app'

const ROW: Record<StandingKey, { name: string; unit: string; digits: number; layer: LayerKey; metric?: Metric }> = {
  density: { name: 'Mật độ dân', unit: 'người/km²', digits: 0, layer: 'population', metric: 'density' },
  road_density: { name: 'Mật độ đường', unit: 'km/km²', digits: 1, layer: 'population', metric: 'road_density' },
  poi_count: { name: 'Điểm quan tâm', unit: 'điểm', digits: 0, layer: 'pois' },
  site_count: { name: 'Công ty (mẫu)', unit: 'cơ sở', digits: 0, layer: 'company_sites' },
}

/** One ward among all of them. A row shows its subject on the map. */
export default function Standing({ ward, all }: { ward: WardRecord; all: WardRecord[] }) {
  const app = useApp()
  const places = standing(all, ward)
  const words = (side: string) => places.filter((p) => p.side === side).map((p) => p.word)
  return (
    <>
      <Sides good={words('up')} bad={words('down')} />
      <div className="spans">
        {places.map(({ key, rank, side }, i) => {
          const { name, unit, digits, layer, metric } = ROW[key]
          return (
            <button key={key} className={'span ' + side} title="Xem trên bản đồ" style={{ ...late(i, 70), '--at': (1 - (rank - 1) / Math.max(1, all.length - 1)) * 100 + '%' } as CSSProperties}
              onClick={() => app.set({ ...(metric && { metric }), visibleLayers: [...new Set([...app.visibleLayers, layer])] })}>
              <span>{name}</span><b>{side === 'gap' ? <small>chưa ghi nhận</small> : <><small>{fmt(ward[key], digits)} {unit}</small>hạng {rank}</>}</b><span className="span-track" aria-hidden="true">{side !== 'gap' && <i />}</span>
            </button>
          )
        })}
        <p className="spans-ends" aria-hidden="true"><span>hạng {all.length}</span><span>hạng 1</span></p>
      </div>
    </>
  )
}
