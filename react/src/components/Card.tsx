import type { ComponentProps } from 'react'
import { GlassCard } from '@/components/liquid-glass'
import type { GlassOptics } from '@/components/liquid-glass/glass-layer'

// One place to tune the card glass for the whole app: clear (low tint, no frost, no blur), a thick
// bevel that bends the line grid behind it, a split of colour at the rim and a white edge shine.
// Checked at a phone's pixel density (2.75x), where thin or blurred glass washes the grid out.
const OPTICS: GlassOptics = {
  bendMode: 'bezel', bendDepth: 1, refraction: 3.5, dispersion: 0, rimShine: 1.2, light: 0.7, zoom: 1.04,
  saturation: 1, clearBlur: 0, clearBlurEdge: 0, inner: 0, fresnel: 0.25, reflection: 0.1, caustic: 0, shadow: 0.8,
  borderColor: '#000000', borderAlpha: 0.1, borderWidth: 1,
}
export function Card(props: ComponentProps<typeof GlassCard>) {
  return <GlassCard tint={0.04} blur={0} {...props} optics={{ ...OPTICS, ...props.optics }} />
}
