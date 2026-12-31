# Researcher upper-face anatomy source — CC0 1.0
The optional face anatomy is derived solely from the upper-face polygons of MakeHuman hm08 core base mesh. No third-party/non-core artwork, original game from another studio, textures, animation or scripts are included. Original field clothing, rig, PBR maps, eyes, pose clips and face coloration are generated in this repository.

- Original: [pinned MakeHuman base.obj](https://raw.githubusercontent.com/makehumancommunity/makehuman/3c701a8e52f09e69922e8b598d23be2d7dfc49e3/makehuman/data/3dobjs/base.obj)
- SHA-256 of exact downloaded file: `8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c`
- The source file header explicitly states CC0, released September 2020; copyright holders named in that header: Data Collection AB, Joel Palmius and Jonas Hauquier.
- [Official project licensing](https://static.makehumancommunity.org/about/license.html) and [commercial use FAQ](https://static.makehumancommunity.org/makehuman/faq/can_i_sell_models_created_with_makehuman.html) explain CC0 core asset and commercial output rights.
- [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/) public domain dedication.
- Processing: retained only `body` group polygons whose every vertex is within source y=7.03..7.85 and z>=0.65, compacted vertex indices, no other body/heads/accessories were copied; generator maps source coordinates into the existing rig and adds original vertex coloration, eyes and field mask.
- Source JSON is included for repeatable offline generation. No runtime network request or dependency.
