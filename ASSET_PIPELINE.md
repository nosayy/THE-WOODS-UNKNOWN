# Blender → Three.js asset pipeline

This document defines the hand-off contract for production character and creature assets. It deliberately does not claim that final models already exist. Until approved GLB files are committed, the current procedural entity remains a temporary fallback.

## Delivery format and file layout

- Runtime format: binary glTF `.glb`, exported from Blender.
- Keep source `.blend` files outside the runtime bundle unless a separate source-artifact policy is agreed.
- Proposed runtime paths:
  - `public/assets/characters/player-one.glb`
  - `public/assets/characters/player-two.glb`
  - `public/assets/entities/forest-entity.glb`
  - `public/assets/props/<asset-name>.glb`
- Do not add placeholder GLB files or rename unrelated files to these paths. Update the manifest only when a real reviewed export is available.

## Coordinate, scale and rig contract

- Apply object transforms in Blender before export; use one consistent character height and ground-contact origin.
- Character forward direction must be documented and consistent across all exports. The runtime adapter must not guess or silently rotate assets.
- Root object at the ground/feet; local up is +Y after glTF import. Keep the rig root stable and avoid animated object-level scale.
- Use a deform skeleton with skin weights; avoid separate rigid primitive body pieces as the production character.
- Keep mesh names, armature names and action names stable between revisions.
- Use deformation-safe weights around shoulders, elbows, hips, knees, neck and wrists. Validate extreme poses before export.
- Separate meshes/materials only where it serves animation, visibility or draw-call batching. Prefer a small number of materials and atlased textures.
- Export only required actions and remove unused cameras, lights and hidden authoring objects.

## Standard animation clip names

Use these exact action names in Blender so runtime mapping stays deterministic:

| Clip | Purpose | Loop |
|---|---|---|
| `Idle` | Neutral breathing / ready stance | yes |
| `Walk` | Normal movement | yes |
| `Run` | Sprint movement | yes |
| `Attack` | Entity attack or character action | no |
| `HitReact` | Damage reaction | no |
| `Death` | Death / downed transition | no |
| `Interact` | Contextual interaction | no |

An asset may omit clips that do not apply to its role. Required clips must be declared per asset in its manifest entry; do not assume every character and enemy shares the same action set. Animation names are case-sensitive. The runtime entity bridge also recognizes common imported aliases: `Walking` for `Walk`, `Running`/`Sprint` for `Run`, and `Attacking`/`Claw Attack` for `Attack`. Canonical names above remain preferred for reviewed exports.

## Android performance acceptance

Before an asset is accepted:
- Check triangle count, material count, texture dimensions and compressed download size.
- Provide sensible texture atlases and avoid unnecessary 4K textures for mobile characters.
- Test skinning and animation on a physical Android device in landscape orientation.
- Check sustained frame pacing, memory after repeated scene loads, and cleanup after an entity is removed.
- Add LODs only after measuring the real camera distances and GPU cost. Keep silhouettes readable at gameplay distance.
- Test host and guest presentation for matching animation phase without moving gameplay authority into the animation layer.

## Integration checklist

1. Review the Blender source and confirm scale, orientation, skeleton and action names.
2. Export GLB and place it in the agreed runtime path.
3. Add a manifest entry with the asset URL, role and required clips.
4. Validate the manifest and animation names in automated tests.
5. Integrate with the GLB loader and animation controller.
6. Verify fallback behavior if loading fails; never block the game loop on an asset request.
7. Profile on Android and test both CO-OP roles before marking the asset complete.

## Candidate mesh review (not integrated)

A user-supplied file named `white_mesh.glb` was inspected locally during development. It is a geometry-only candidate, not a production entity asset:

- 1 mesh, 2 nodes, approximately 19,752 vertices and 40,000 triangles.
- 0 skins / armatures and 0 animation clips.
- 0 materials; appearance must be authored or assigned in Blender.
- The file has not been committed to the repository or loaded by the game.

Do not rename this file to `forest-entity.glb` or treat it as rigged. Before runtime integration, review its silhouette, orientation, scale and topology in Blender, add a deform armature and weights, author the required actions, assign optimized materials, and export a reviewed GLB. The existing procedural entity remains the runtime presentation until that complete asset is available.

## Current status

The repository currently has no GLB/GLTF/FBX production assets. The GLB loader and animation controller are implemented, but no final character or creature is integrated. The procedural forest entity is still a temporary placeholder.
