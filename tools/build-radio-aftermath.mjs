// Reproducible, offline excerpts of the game's own original LUMEN recording.
// Requires only FFmpeg with libopus; no speech synthesis, external assets or API.
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const asset=name=>fileURLToPath(new URL('../assets/audio/'+name,import.meta.url));
const common=['-hide_banner','-loglevel','error','-y','-i',asset('narration-lumen.ogg')];
const crop='atrim=start=9.55:end=11.15,asetpts=PTS-STARTPTS,highpass=f=320,lowpass=f=2600';
const codec=['-ar','24000','-ac','1','-c:a','libopus','-b:a','32k'];
execFileSync('ffmpeg',[...common,'-af',crop+',volume=1.18,afade=t=in:st=0:d=0.06,afade=t=out:st=1.40:d=0.18,alimiter=limit=0.72:level=false',...codec,asset('narration-radio-answer.ogg')]);
// A second, pitch-shifted and offset reception of the identical synthetic line,
// never a clone of a teammate or an actual recorded person.
execFileSync('ffmpeg',[...common,'-filter_complex',`[0:a]${crop},asplit=2[a][b];[a]volume=.78[main];[b]asetrate=44100,aresample=48000,adelay=155,volume=.5[echo];[main][echo]amix=inputs=2:normalize=0,volume=1.38,alimiter=limit=0.72:level=false,afade=t=out:st=1.70:d=0.18[out]`,'-map','[out]',...codec,asset('narration-radio-discord.ogg')]);
