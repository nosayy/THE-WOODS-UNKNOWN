// Device-gated architecture texture transcoding. Unsupported devices retain
// exactly the original CC0 JPEG fallback. No GPU compression is claimed on
// contexts without a supported block-compressed target.
const names=new Set(['boards','timber','painted','roof','roofMetal','stone','concrete','canvas','floor','steel']);
const kinds=new Set(['color','normal','orm']);
const extensions=['WEBGL_compressed_texture_astc','WEBGL_compressed_texture_etc','WEBGL_compressed_texture_etc1','WEBGL_compressed_texture_s3tc','WEBGL_compressed_texture_pvrtc','EXT_texture_compression_bptc'];
export function shouldUseArchitectureCompression(hasExtension){return typeof hasExtension==='function'&&extensions.some(ext=>hasExtension(ext));}
export function architectureTransfer(kind){if(!kinds.has(kind))throw RangeError('Unknown architecture map channel');return kind==='color'?'srgb':'linear';}
export function architectureCompressedName(name,kind){if(!names.has(name))throw RangeError('Unknown architecture surface');architectureTransfer(kind);return name+'-'+kind+'.ktx2';}
