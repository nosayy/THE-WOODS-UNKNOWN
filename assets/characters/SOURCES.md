# Original researcher assets

`researcher.glb` generated from project-authored `tools/build-researcher-avatar.py` using Blender 4.3.2. No downloaded meshes, textures, motion capture or third-party assets. Reproduce from repository root with `blender -b -t 2 -P tools/build-researcher-avatar.py`.

One 17-joint skin, 9 pose clips (Idle, Walk, Run, CrouchIdle, CrouchWalk, Airborne, Downed, Interact, Revive), 8,068 triangles, 10 material primitives and ~381 KiB. Distinct host/guest jacket tint is determined by slot. Model loads only when a peer is visible and the former basic figure remains load-failure fallback. Interact is triggered only by a newly accepted peer world action; Revive follows the host state. Animation is visual; no collision, physics, inventory or network authority changes.

First-person field kit geometry is original runtime code in `src/player/first-person-kit.js`. It batches into one draw call, remains at a screen edge and is absent while gameplay is paused. No music or audio assets included.
