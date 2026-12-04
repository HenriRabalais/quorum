// The demo's real footage, shot by Nick in the Eixample (prototype/media). A fix demo is the full bins on
// Provença; a change demo is the spot by the planters on Passeig de Sant Joan, where neighbours want a bench.
export type Story = 'bins' | 'bench'

export const DEMO = {
  bins: { see: '/demo/see-bins.mp4', camera: '/demo/camera-bins.mp4', still: '/demo/bins.jpg', thought: 'These bins are full again.', where: 'Carrer de Provença, 290' },
  bench: { see: '/demo/see-bench.mp4', camera: '/demo/camera-bench.mp4', still: '/demo/bench-spot.jpg', thought: 'Nowhere to sit here. A bench would help.', where: 'Passeig de Sant Joan, 98' },
} as const

export const storyFor = (track: 'fix' | 'change'): Story => (track === 'fix' ? 'bins' : 'bench')

// The walk-up that opens the demo: ?story=bench for the change demo, otherwise the bins.
export const launchStory = (): Story => (new URLSearchParams(location.search).get('story') === 'bench' ? 'bench' : 'bins')

export async function stillAsFile(story: Story): Promise<File> {
  const blob = await fetch(DEMO[story].still).then((r) => r.blob())
  return new File([blob], `${story}.jpg`, { type: 'image/jpeg' })
}
