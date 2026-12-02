import * as THREE from 'three';

export async function loadAnimatedPaper(url) {
  const response=await fetch(url);
  if(!response.ok)throw new Error('Could not load animated paper');
  const data=await response.arrayBuffer();
  const signature=new Uint8Array(data,0,Math.min(6,data.byteLength));
  const isGif=String.fromCharCode(...signature).startsWith('GIF8');
  // A static upload remains a normal texture, including a mislabeled GIF.
  if(!isGif || typeof ImageDecoder==='undefined')return new THREE.ImageLoader().loadAsync(url);
  const decoder=new ImageDecoder({data,type:'image/gif',preferAnimation:true});
  await decoder.tracks.ready;
  await decoder.completed;
  const count=decoder.tracks.selectedTrack.frameCount;
  const first=await decoder.decode({frameIndex:0});
  const canvas=document.createElement('canvas');
  canvas.width=first.image.displayWidth;
  canvas.height=first.image.displayHeight;
  canvas.naturalWidth=canvas.width;
  canvas.naturalHeight=canvas.height;
  const context=canvas.getContext('2d');
  context.drawImage(first.image,0,0);
  const initial=await createImageBitmap(canvas);
  let duration=Math.max(20,(first.image.duration??100000)/1000);
  first.image.close();
  let index=0,nextAt=0,busy=false,paused=false;
  canvas.paperAnimation={
    tick(now,enabled,onFrame) {
      if(!enabled){
        nextAt=0;
        if(!paused){context.clearRect(0,0,canvas.width,canvas.height);context.drawImage(initial,0,0);onFrame();paused=true;}
        return;
      }
      paused=false;
      if(!nextAt){nextAt=now+duration;return;}
      if(busy || now<nextAt || count<2)return;
      busy=true;
      const nextIndex=(index+1)%count;
      decoder.decode({frameIndex:nextIndex}).then(({image})=>{
        if(!paused){
          context.clearRect(0,0,canvas.width,canvas.height);
          context.drawImage(image,0,0);
          duration=Math.max(20,(image.duration??100000)/1000);
          index=nextIndex;
          onFrame();
        }
        image.close();
        nextAt=now+duration;
      }).catch(()=>{nextAt=now+1000;}).finally(()=>{busy=false;});
    },
  };
  return canvas;
}

export function updateAnimatedPaper(pages,now,reducedMotion) {
  for(const page of pages){
    const map=page.mesh.material?.map;
    const animation=map?.image?.paperAnimation;
    if(animation)animation.tick(now,page.mesh.visible&&!reducedMotion,()=>{map.needsUpdate=true;});
  }
}
