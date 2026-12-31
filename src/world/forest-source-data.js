// Fixed little-endian source-derived render asset format: FST1, nine records,
// followed by nonindexed position/normal/UV arrays. Never gameplay authority.
export function parseForestSource(buffer){
 if(!(buffer instanceof ArrayBuffer)||buffer.byteLength<8||buffer.byteLength>3_000_000)throw Error('Invalid source forest file');
 const view=new DataView(buffer);
 if(view.getUint32(0,true)!==0x31545346||view.getUint32(4,true)!==11)throw Error('Invalid source forest header');
 let offset=8;const result=[];
 for(let i=0;i<11;i++){
  if(offset+12>buffer.byteLength)throw Error('Truncated source mesh');
  const variant=view.getUint32(offset,true),level=view.getUint32(offset+4,true),count=view.getUint32(offset+8,true);offset+=12;
  if(variant!==(i<9?Math.floor(i/3):3)||level!==(i<9?i%3:i-9)||count<3||count%3!==0||count>15_000||offset+count*32>buffer.byteLength)throw Error('Invalid source mesh record');
  const positions=new Float32Array(buffer,offset,count*3);offset+=count*12;
  const normals=new Float32Array(buffer,offset,count*3);offset+=count*12;
  const uv=new Float32Array(buffer,offset,count*2);offset+=count*8;
  if(!positions.every(Number.isFinite)||!normals.every(Number.isFinite)||!uv.every(Number.isFinite))throw Error('Nonfinite source mesh');
  result.push({positions,normals,uv});
 }
 if(offset!==buffer.byteLength)throw Error('Unexpected source mesh data');
 return result;
}
