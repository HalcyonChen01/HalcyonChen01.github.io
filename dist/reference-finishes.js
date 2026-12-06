// Reference pixels retain the patina and embossed highlights on real 3D solids.
export function silverBadgeArtwork(image) {
 const c=document.createElement('canvas');c.width=474;c.height=880;
 const ctx=c.getContext('2d',{willReadFrequently:true});
 ctx.drawImage(image,image.naturalWidth*278/1024,image.naturalHeight*38/1024,image.naturalWidth*474/1024,image.naturalHeight*880/1024,0,0,c.width,c.height);
 const pixels=ctx.getImageData(0,0,c.width,c.height),{data}=pixels;
 for(let i=0;i<data.length;i+=4){const low=Math.min(data[i],data[i+1],data[i+2]);if(low>246)data[i+3]=0;else if(low>232)data[i+3]*=(246-low)/14;}
 ctx.putImageData(pixels,0,0);c.naturalWidth=c.width;c.naturalHeight=c.height;return c;
}

export function archiveMetalArtwork(artwork) {
 const c=document.createElement('canvas');c.width=artwork.naturalWidth;c.height=artwork.naturalHeight;
 const ctx=c.getContext('2d'),reference=artwork.metalReference;
 if(reference){
  ctx.drawImage(reference,reference.naturalWidth*66/1536,reference.naturalHeight*350/2048,reference.naturalWidth*1435/1536,reference.naturalHeight*1275/2048,0,0,c.width,c.height);
  ctx.globalCompositeOperation='destination-in';ctx.drawImage(artwork,0,0,c.width,c.height);
 }else ctx.drawImage(artwork,0,0);
 c.naturalWidth=c.width;c.naturalHeight=c.height;return c;
}
