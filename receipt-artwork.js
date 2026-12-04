// Retain the selected receipt's pixels. Only the connected outer black matte
// becomes transparent; enclosed black lettering and barcode stay opaque.
export function removeReceiptMatte(data,width,height) {
 const visited=new Uint8Array(width*height),queue=new Uint32Array(width*height);let head=0,tail=0;
 const add=p=>{
  if(visited[p])return;visited[p]=1;
  const i=p*4;
  if(data[i]+data[i+1]+data[i+2]>110 && data[i+3]>0)return;
  queue[tail++]=p;
 };
 for(let x=0;x<width;x++){add(x);add((height-1)*width+x);}
 for(let y=0;y<height;y++){add(y*width);add(y*width+width-1);}
 while(head<tail){
  const p=queue[head++],x=p%width,y=Math.floor(p/width);data[p*4+3]=0;
  if(x)add(p-1);if(x<width-1)add(p+1);if(y)add(p-width);if(y<height-1)add(p+width);
 }
 return data;
}

export function receiptArtwork(image) {
 const source=document.createElement('canvas');source.width=image.naturalWidth;source.height=image.naturalHeight;
 const ctx=source.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);
 const pixels=ctx.getImageData(0,0,source.width,source.height);
 removeReceiptMatte(pixels.data,source.width,source.height);ctx.putImageData(pixels,0,0);
 // Fit the whole reference inside the existing tab dimensions, without stretching.
 const c=document.createElement('canvas');c.width=910;c.height=1729;
 const scale=Math.min(c.width/source.width,c.height/source.height),w=source.width*scale,h=source.height*scale;
 c.getContext('2d').drawImage(source,(c.width-w)/2,(c.height-h)/2,w,h);
 c.naturalWidth=c.width;c.naturalHeight=c.height;
 return c;
}
