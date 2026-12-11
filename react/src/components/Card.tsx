import type { ComponentProps } from 'react'
import { GlassCard } from '@/components/liquid-glass'
import type { GlassOptics } from '@/components/liquid-glass/glass-layer'

// One place to tune the card glass for the whole app: clear (low tint, no frost, no blur), a thick
// bevel that bends the line grid behind it, a split of colour at the rim and a white edge shine.
// Checked at a phone's pixel density (2.75x), where thin or blurred glass washes the grid out.
const OPTICS: GlassOptics = {
  bendMode: 'bezel', bendDepth: 0.8, refraction: 3, dispersion: 0, rimShine: 1.2, light: 1, zoom: 1,
  saturation: 1, clearBlur: 0, clearBlurEdge: 0, inner: 0, fresnel: 0.7, reflection: 0.8, caustic: 0, shadow: 0.8,
}
export function Card(props: ComponentProps<typeof GlassCard>) {
  return <GlassCard tint={0.12} blur={0} {...props} optics={{ ...OPTICS, ...props.optics }} />
}
