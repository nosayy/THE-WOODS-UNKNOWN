# Smrčina field-kit — original hero PBR atlas
Author-generated in this repository via `python tools/make-field-kit-atlas.py` (Pillow + NumPy, fixed seeds).
No photography, pretrained asset, stock texture, borrowed logos or models. Display text is original fictional project signage.
1024×1024, 20 authored 188×240 tiles plus 8px extruded gutters. Three shared textures, no extra point lights.
- `albedo.png`: sRGB base color, procedural twill/cloth, aged steel and document labels.
- `normal.png`: linear tangent-space normal map derived from the same material height fields.
- `orm.png`: linear packed red AO, green roughness, blue metalness. Runtime uses one texture for all three channels.
- The UV atlas contract lives in `src/world/hero-prop-layout.js`. Mesh assembly uses metric source geometry, remapped UVs and batches compatible geometry by visual root.
- Hand/torch use the same material maps with a local near-light compression and restrained ambient floor. Motion, beam, battery consumption and animation timing remain independent.
- Pixel art detail is authored procedurally. Visual and device-specific performance must be confirmed from gameplay renders, not file size. Approximate uncompressed RGBA texture budget: 12 MiB before mipmaps; all world props and first-person kit share the same atlas.
