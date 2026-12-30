# THE WOODS: UNKNOWN — World Map

## Approved visual reference

The approved map is [world-map.svg](./world-map.svg). It is an SVG wrapper that displays the original supplied PNG, [1798619439514.png](./1798619439514.png), without redrawing or altering the illustration. Keep both files together in this directory; the SVG references the PNG by a relative filename.

The map illustration labels these areas and landmarks:

- Northern Ridges
- Silent Lake
- Valley Outpost
- Shadow Cave
- Rocky Barrens
- Mine Cavern
- Lumen Facility
- Watchtower
- Darkwood
- Fisher's Camp
- Twin Lakes

The illustrated legend identifies settlements, the watchtower, Lumen facility, caves, bridges, trails and river.

## Implementation status

This is an approved visual reference and world-layout concept, not a playable or coordinate-accurate game level. Do not infer Three.js world coordinates or move existing gameplay objects directly from the image. Any implementation must first establish a deliberate world-coordinate plan and verify the current story locations, collision areas, routes, terrain scale and sightlines against the source code.

The former JSON-driven preview renderer was removed because its input file and output workflow belonged to the discarded draft map.