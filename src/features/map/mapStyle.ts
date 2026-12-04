// A quiet map: it shows where a spot is, it isn't for navigation. Grey ground, white streets, soft parks
// and water. No buildings, icons, transit, house numbers or 3D. Street names appear only up close (zoom 17).
// Tiles: OpenFreeMap (free, no key), OpenStreetMap data in the OpenMapTiles schema.
import type { StyleSpecification } from 'maplibre-gl'

const GROUND = '#EEF0F3'
const STREET = '#FFFFFF'
const PARK = '#E1ECE4'
const WATER = '#DCE5EE'
const LABEL = '#8A919B'

export const QUIET_STYLE: StyleSpecification = {
  version: 8,
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: {
    omt: { type: 'vector', url: 'https://tiles.openfreemap.org/planet', attribution: '© OpenStreetMap contributors' },
  },
  layers: [
    { id: 'ground', type: 'background', paint: { 'background-color': GROUND } },
    {
      id: 'parks', type: 'fill', source: 'omt', 'source-layer': 'park',
      paint: { 'fill-color': PARK },
    },
    {
      id: 'green', type: 'fill', source: 'omt', 'source-layer': 'landcover',
      filter: ['in', ['get', 'class'], ['literal', ['grass', 'wood']]],
      paint: { 'fill-color': PARK },
    },
    { id: 'water', type: 'fill', source: 'omt', 'source-layer': 'water', paint: { 'fill-color': WATER } },
    {
      // Big streets from afar, every street up close. No service roads, paths, tracks or rail.
      id: 'streets', type: 'line', source: 'omt', 'source-layer': 'transportation',
      filter: ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor']]],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': STREET,
        'line-width': ['interpolate', ['exponential', 1.6], ['zoom'],
          12, ['match', ['get', 'class'], 'minor', 0.5, 1.5],
          15, ['match', ['get', 'class'], 'minor', 3, 6],
          18, ['match', ['get', 'class'], 'minor', 14, 24]],
      },
    },
    {
      id: 'street-names', type: 'symbol', source: 'omt', 'source-layer': 'transportation_name', minzoom: 17,
      filter: ['in', ['get', 'class'], ['literal', ['primary', 'secondary', 'tertiary', 'minor']]],
      layout: {
        'symbol-placement': 'line',
        'text-field': ['get', 'name'],
        'text-font': ['Noto Sans Regular'],
        'text-size': 12,
        'text-max-angle': 30,
      },
      paint: { 'text-color': LABEL, 'text-halo-color': STREET, 'text-halo-width': 1.5 },
    },
  ],
}
