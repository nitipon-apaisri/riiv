import { type CSSProperties } from 'react'
import { DEFAULT_BLUR, MAX_BLUR, MIN_OPACITY, ZOOMS, type Look } from '@shared/look'
import { changeLook, useStore } from '../../store'
import { Select } from '../Dialog'
import { ActionButton, Row, Title } from './parts'

type SliderProps = {
  label: string
  min: number
  max: number
  value: number
  onChange: (value: number) => void
}
function Slider({ label, min, max, value, onChange }: SliderProps) {
  return (
    <input
      type="range"
      aria-label={label}
      min={min}
      max={max}
      value={value}
      onChange={(event) => onChange(event.target.valueAsNumber)}
      style={{ '--fill': `${((value - min) / (max - min)) * 100}%` } as CSSProperties}
      className="w-60 flex-none"
    />
  )
}

export function Window() {
  const { opacity, blur, zoom } = useStore((s) => s.look)
  return (
    <>
      <Title>Window</Title>
      <Row title={`Window opacity: ${opacity}`} hint="Fades the background, not the text">
        <Slider
          label="Window opacity"
          min={MIN_OPACITY}
          max={100}
          value={opacity}
          onChange={(value) => changeLook({ opacity: value })}
        />
      </Row>
      <Row
        title={`Window blur radius: ${blur}`}
        hint={opacity === 100 ? 'Lower the opacity to see the blur' : 'Softens what shows through'}
      >
        <Slider
          label="Window blur radius"
          min={0}
          max={MAX_BLUR}
          value={blur}
          onChange={(value) => changeLook({ blur: value })}
        />
      </Row>
      <Row title="Zoom" hint="Makes everything in the app larger or smaller">
        <div className="w-60 flex-none">
          <Select
            aria-label="Zoom"
            value={zoom}
            onChange={(event) => changeLook({ zoom: Number(event.target.value) as Look['zoom'] })}
            className="h-9 w-full rounded-lg bg-accent px-2.5"
          >
            {ZOOMS.map((value) => (
              <option key={value} value={value}>
                {value}%
              </option>
            ))}
          </Select>
        </div>
      </Row>
      <div className="flex justify-end pt-4">
        <ActionButton onClick={() => changeLook({ opacity: 100, blur: DEFAULT_BLUR, zoom: 100 })}>
          Reset to default
        </ActionButton>
      </div>
    </>
  )
}
