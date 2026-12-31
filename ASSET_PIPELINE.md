# Blender → Three.js asset pipeline

This document defines the hand-off contract for production character and creature assets. The approved LUMEN predator is integrated. The legacy model and a procedural presentation are fallbacks; future player and prop models must follow the same export contract.

## Delivery format and file layout

- Runtime format: binary glTF `.glb`, exported from Blender.
- Keep source `.blend` files outside the runtime bundle unless a separate source-artifact policy is agreed.
- Current runtime assets:
  - `assets/entities/forest-predator-v4.glb` — production predator (14 clips).
  - `assets/entities/forest-entity.glb` — legacy five-clip fallback.
- Proposed future paths: `assets/characters/player-one.glb`, `assets/characters/player-two.glb`, `assets/props/<asset-name>.glb`. These are conventions, not committed assets.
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

An asset may omit clips that do not apply to its role. Required clips must be declared per asset in its manifest entry; do not assume every character and enemy shares the same action set. Animation names are case-sensitive. The runtime entity bridge also recognizes common imported aliases: `Walking` for `Walk`, `Running`/`Sprint` for `Run`, `Attacking`/`Claw Attack` for `Attack`, and `Dead`/`Dying` for the `dead` gameplay phase. Canonical names above remain preferred for reviewed exports.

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

## Original legacy animation source pack

The follow-up user-supplied archive `Meshy_AI_white_mesh_20261230_animated_mixamo.zip` contains five separate binary GLB exports:

| Export | Clip name | Duration (approx.) |
|---|---|---:|
| `..._Idle.glb` | `Idle` | 4.00 s |
| `..._Walking.glb` | `Walking` | 1.03 s |
| `..._Running.glb` | `Running` | 0.63 s |
| `..._Attack.glb` | `Attack` | 2.80 s |
| `..._Dead.glb` | `Dead` | 2.97 s |

Structural inspection confirms that all five exports share the same mesh data and the same 52-joint Mixamo skeleton. Each contains one skinned mesh, one animation clip, and approximately 40,000 triangles. Each export is about 5.6–5.8 MB. No materials are embedded, so the final appearance still needs material work in Blender or the runtime.

This supersedes the earlier geometry-only review of the separately supplied `white_mesh.glb`: that earlier file had no skin or animation, while the newer archive contains rigged exports. The five original user-provided files remain separately committed in `assets/source/legacy-entity/` as source inputs. They are never downloaded by gameplay. Do not load all five into the scene: this would duplicate the same mesh and skeleton five times. The source consolidation is reproducible with `tools/merge-entity-glb.py`.

## Current status

The primary runtime creature is the original Blender-authored quadruped LUMEN V4, with one skinned mesh, one PBR material, 51 bones, 49,300 triangles and 14 fixed-root actions. Its runtime loader fits the existing 1.12 m doorway, validates the clip names and durations, and preserves animation stride scaling. See [Predator V4](docs/world-design/PREDATOR-V4.md) and [integration evidence](docs/PREDATOR-INTEGRATION.md). The five-clip legacy model is loaded only if the primary GLB fails; the procedural rig is the final fallback. Physical Android performance remains a separate acceptance step.

## Consolidated legacy fallback

The five original user uploads are retained unchanged. `python tools/merge-entity-glb.py` consolidates their clips against the identical node hierarchy into `assets/entities/forest-entity.glb`, with one skinned mesh and canonical `Idle`, `Walk`, `Run`, `Attack`, `Death` clips. The runtime loads this file asynchronously only if the primary V4 model cannot load; the procedural rig stays available if the legacy load or validation also fails. Movement, height, collision, and attack damage remain governed by the existing gameplay code; `Death` is supplied for future presentation, not a new mechanic that kills the entity. The original source has no material, so a dark neutral runtime material is supplied. Visual acceptance and physical Android testing remain separate.
