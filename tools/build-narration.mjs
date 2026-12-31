// Reproduce the original local Slovak dialogue assets; no network or AI API.
// Requires eSpeak NG with Slovak data, ffmpeg with libopus. Optional environment:
// ESPEAK_NG executable, ESPEAK_DATA_PARENT directory containing espeak-ng-data.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {NARRATION} from '../src/audio/narration.js';
const work=mkdtempSync(join(tmpdir(),'woods-dialogue-'));
try{
 for(const row of Object.values(NARRATION)){
  // The short radio responses derive from the existing LUMEN clip instead.
  if(row.derived)continue;
  const wav=join(work,'voice.wav');
  const command=process.env.ESPEAK_NG??'espeak-ng';
  const params=process.env.ESPEAK_DATA_PARENT?['--path='+process.env.ESPEAK_DATA_PARENT]:[];
  execFileSync(command,[...params,'-v',row.voice,'-s',String(row.speed),'-p',String(row.pitch),'-a','120','-w',wav,row.transcript]);
  // Band-limited but intelligible radio/archival signal. Keep generous headroom
  // because the runtime compressor and voice mixer also govern playback.
  execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-i',wav,'-af','highpass=f=180,lowpass=f=3000,acompressor=threshold=-16dB:ratio=3:attack=6:release=100,volume=1.55,alimiter=limit=0.72:level=false','-ar','24000','-ac','1','-c:a','libopus','-b:a','32k',fileURLToPath(row.url)]);
 }
}finally{rmSync(work,{recursive:true,force:true});}
