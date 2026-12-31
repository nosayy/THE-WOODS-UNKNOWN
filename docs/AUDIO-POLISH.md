# Sound release pass (TW-012 / TW-013)

## Implementation

- Three persistent independently adjustable channels in the existing settings:
  environment, effects/threats, and dialogue. Existing master slider/key and
  global mute remain. Atmosphere ducking is still driven by creature proximity;
  dialogue also yields to nearby danger and actual attack warnings. Dry and wet
  paths both pass through their category; recorded and procedural fallback
  variants use the same category, and every category passes the existing safety
  limiter before master. Predator vocalisations remain danger effects, not
  story dialogue. No extra permanent gameplay button and no music added.
- Three original synthetic Slovak voice clips use the existing field recording,
  watchman entry, and LUMEN transmission text. Field and LUMEN playback are
  triggered only by the local journal open action, not network snapshots. The
  watchman voice is optional in its local journal. All three are replayable by
  explicit input from discovered archive entries and have exact readable
  transcripts. Archives replay through the same audio graph while the game stays
  paused, with world and ambience silent. Close/mute/background interruption
  cancels a source and any in-flight loading; playback has one source and bounded
  three-record cache. No changes to story flags, saves or network messages.
- Voice sources and reproducible local eSpeak NG + FFmpeg build documented in
  `assets/audio/SOURCES.md`; combined assets approximately 146 KB (37.7 s).

## Verification

- `node --test $(find src -name '*.test.js')`: 370 passed, including category
  routing/legacy preference migration, one local source and superseded fetch,
  replay cache and failure, delayed resume/pause race, and preview lifecycle.
- `python tools/check-valley.py THREE CHROMIUM --sound-design`: the existing real
  46-clip bank, 27 recorded/mobile-band cases, real touch DEBUG/pickup and
  default spatial effects regression all passed.
- `python tools/check-audio-release.py THREE CHROMIUM`: real Chromium touch
  settings, reload persistence, normal autoplay (not disabled), actual field
  journal interaction, voice replay while paused, close and resume; 24 offline
  PCM cases (5 zones × near/far/occluded, group silence, every packaged recording,
  dialogue duck and master mute). Near predator RMS ~.0318 vs far ~.0178, wall
  ~.0216; stereo balance >6.68 for near; max peak .675; zero for effects-off,
  atmosphere-off, voice-off and master-muted. Voice RMS field .1087, watchman
  .1199, LUMEN .1470; field with danger duck .0725. These are digital metrics,
  not measured volume or listening quality on physical Android hardware.
- `python tools/check-main-menu.py THREE CHROMIUM`: original 640×360 basic settings remain visible; menu camera, apparition, checkpoint, title/pause settings, solo launch, reload and desktop reduced-motion passed.
- Still requires actual listening on a phone speaker and headphones and the
  broader real two-device CO-OP validation. The synthetic performance has an
  archival radio character; it is not a recorded human actor.
