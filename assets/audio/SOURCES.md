# Audio asset credits — CC0 1.0

The following are non-musical sound-effect recordings. Each original source page was checked for the Creative Commons Zero 1.0 license on 2026-12-31. Only public audio previews were used; no account or paid service was needed. All were trimmed, high-pass filtered, gain-balanced, faded, converted to mono, and encoded together as Ogg Opus at 48 kbps. Original creators remain credited even where attribution is not required.

License: https://creativecommons.org/publicdomain/zero/1.0/

| Recording purpose | Creator | Source |
|---|---|---|
| bag | FOSSarts | [763462](https://freesound.org/people/FOSSarts/sounds/763462/) |
| bandage | Rudmer_Rotteveel | [536231](https://freesound.org/people/Rudmer_Rotteveel/sounds/536231/) |
| breath | AbuNijmeh | [319103](https://freesound.org/people/AbuNijmeh/sounds/319103/) |
| cave | Fission9 | [521590](https://freesound.org/people/Fission9/sounds/521590/) |
| creak | Rudmer_Rotteveel | [502511](https://freesound.org/people/Rudmer_Rotteveel/sounds/502511/) |
| door | soundofsong | [647646](https://freesound.org/people/soundofsong/sounds/647646/) |
| flashlight | Rudmer_Rotteveel | [457463](https://freesound.org/people/Rudmer_Rotteveel/sounds/457463/) |
| forest | audioninja001 | [455061](https://freesound.org/people/audioninja001/sounds/455061/) |
| gate | qubodup | [184935](https://freesound.org/people/qubodup/sounds/184935/) |
| growl | jackieAZ | [262431](https://freesound.org/people/jackieAZ/sounds/262431/) |
| keys | dslrguide | [321476](https://freesound.org/people/dslrguide/sounds/321476/) |
| latch | mm4wood | [760626](https://freesound.org/people/mm4wood/sounds/760626/) |
| metal | IENBA | [834029](https://freesound.org/people/IENBA/sounds/834029/) |
| paper | HenKonen | [757221](https://freesound.org/people/HenKonen/sounds/757221/) |
| river | Antonio_Lai | [517419](https://freesound.org/people/Antonio_Lai/sounds/517419/) |
| roar | colorsCrimsonTears | [537883](https://freesound.org/people/colorsCrimsonTears/sounds/537883/) |
| trail | SpliceSound | [218304](https://freesound.org/people/SpliceSound/sounds/218304/) |
| wind | BranndyBottle | [464694](https://freesound.org/people/BranndyBottle/sounds/464694/) |
| wood | audioninja001 | [455068](https://freesound.org/people/audioninja001/sounds/455068/) |

## Source cut map
Times are seconds into the public preview; loops have 0.8 s end-to-start crossfade.

- `step-forest`: forest 6.470–6.870s, forest 12.000–12.380s, forest 15.400–15.820s, forest 18.280–18.680s, forest 21.050–21.450s
- `step-trail`: trail 0.460–0.830s, trail 15.780–16.180s, trail 20.670–21.060s, trail 25.000–25.360s, trail 30.640–31.040s
- `step-wood`: wood 0.850–1.250s, wood 6.000–6.410s, wood 10.530–10.920s, wood 12.820–13.200s, wood 17.320–17.740s
- `step-cave`: cave 0.015–0.415s, cave 0.630–1.020s, cave 1.180–1.580s, cave 1.720–2.140s, cave 2.310–2.720s
- `step-metal`: metal 0.540–0.970s, metal 1.050–1.480s, metal 1.540–1.980s, metal 3.720–4.160s, metal 4.900–5.350s
- `wood-creak`: creak 0.010–1.160s
- `door`: door 0.000–1.200s
- `paper`: paper 0.000–0.930s
- `keys`: keys 2.040–2.690s, keys 5.250–5.900s
- `bag-open`: bag 0.050–0.970s
- `bag-close`: bag 1.050–2.010s
- `switch`: flashlight 0.000–0.160s
- `bandage`: bandage 0.000–1.000s
- `latch`: latch 41.000–41.450s, latch 33.850–34.250s
- `gate`: gate 0.060–2.460s, gate 2.900–4.800s
- `growl`: growl 0.310–1.590s, growl 1.420–2.660s
- `roar`: roar 0.050–1.750s
- `breath`: breath 3.760–4.940s, breath 6.380–7.520s, breath 10.550–11.790s
- `wind-loop`: wind 1.000–13.800s
- `water-loop`: river 1.000–13.800s

The project’s other effects are the existing original procedural Web Audio sound design with new original layers, not samples taken from any commercial horror game. No songs or music were downloaded.

- entity-mimic.ogg — original synthetic voice effect created locally with FFmpeg's libflite voice (“help me”), then lowered, filtered, warped and reverberated. No recordings or voice clones used.

## Local Slovak evidence voices

`narration-field.ogg` (18.06 s), `narration-watchman.ogg` (8.39 s),
`narration-lumen.ogg` (11.28 s): original synthetic readings of the game's
own field recording, watchman's entry and LUMEN transmission. No third-party
recordings, copyrighted music, cloned real person, remote voice API or
commercial-game assets. Created with the Slovak voice of [eSpeak NG 1.52.0](https://github.com/espeak-ng/espeak-ng)
(software GPL-3.0-or-later; only generated recordings are shipped), followed by
FFmpeg band-pass, compression and Opus encoding. Reproducible command:
`node tools/build-narration.mjs` with eSpeak NG + FFmpeg installed. Exact
original text, variants and speaking settings in `src/audio/narration.js`.
The recordings are deliberately band-limited to resemble archival radio audio.
The game supplies exact transcripts and keeps the original story documents.

### Final radio readback (DEEP-11)

`narration-radio-answer.ogg` (~1.6 s) is an offline excerpt (9.55–11.15 s) of the game's own original `narration-lumen.ogg`, carrying the existing sentence „Ja som ešte vonku.“. `narration-radio-discord.ogg` (~1.9 s) layers the identical excerpt with a slight pitch transformation and 155 ms offset; it contains no sampled or cloned teammate voice. Both are filtered into the radio band with headroom. Reproduce with `node tools/build-radio-aftermath.mjs` (FFmpeg only). The silence response uses the existing local radio squelch and switch cue; no new speech. No external service, music or additional story chapter.
