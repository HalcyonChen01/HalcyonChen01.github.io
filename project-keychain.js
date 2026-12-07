import * as THREE from 'three';
import {KeychainPhysics} from './keychain-physics.js';
import {surfaceGrain} from './surface-materials.js';
import {createMoonFilm} from './moon-film.js';
import {bakedChrome,badgeWalls} from './baked-metal.js';
import {silverBadgeArtwork} from './reference-finishes.js';
const DOWN=new THREE.Vector3(0,-1,0);
const chrome=new THREE.MeshStandardMaterial({color:0xe5e5e8,metalness:1,roughness:.13,envMapIntensity:1.55});
const glass=new THREE.MeshPhysicalMaterial({color:0xe5eceb,roughness:.29,metalness:0,transmission:.52,thickness:.07,ior:1.45,clearcoat:1});
function mesh(parent,geometry,material,x=0,y=0,z=0){
  const m=new THREE.Mesh(geometry,material);
  m.position.set(x,y,z);
  m.castShadow=true;
  m.receiveShadow=true;
  parent.add(m);
  return m;
}
function rounded(w,h,r){const s=new THREE.Shape();
  s.moveTo(-w/2+r,-h/2);
  s.lineTo(w/2-r,-h/2);
  s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);
  s.lineTo(w/2,h/2-r);
  s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);
  s.lineTo(-w/2+r,h/2);
  s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);
  s.lineTo(-w/2,-h/2+r);
  s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);
  return s;
}
function slab(parent,w,h,d,r,material,x=0,y=0,z=0){const g=new THREE.ExtrudeGeometry(rounded(w,h,r),{depth:d,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:3,curveSegments:12});
  g.translate(0,0,-d/2);
  return mesh(parent,g,material,x,y,z);
}
function ring(parent,r,x=0,y=0,z=0,tilt=0){const m=mesh(parent,new THREE.TorusGeometry(r,.014,8,32),chrome,x,y,z);
  m.rotation.y=tilt;
  return m;
}
function starShape(r){const s=new THREE.Shape();
  for(let i=0; i<10; i++){const a=Math.PI/2+i*Math.PI/5,p=new THREE.Vector2(Math.cos(a),Math.sin(a)).multiplyScalar(i%2?r*.46:r);
    if(i)s.lineTo(p.x,p.y);
    else s.moveTo(p.x,p.y);
  }s.closePath();
  return s;
}
function labelTexture(lines,color){const c=document.createElement('canvas');
  c.width=512;
  c.height=768;
  const ctx=c.getContext('2d');
  ctx.fillStyle=color;
  ctx.textAlign='center';
  ctx.font='bold 82px Arial';
  lines.forEach((line,i)=>ctx.fillText(line,256,200+i*130));
  ctx.fillRect(65,470,382,5);
  ctx.font='bold 100px Arial';
  ctx.fillText('22–24',256,610);
  const t=new THREE.CanvasTexture(c);
  t.colorSpace=THREE.SRGBColorSpace;
  return t;
}
function textModel(texture) {
  const group=new THREE.Group(),height=.88,width=height*texture.image.width/texture.image.height,depth=.026;
  const geometry=new THREE.PlaneGeometry(width,height);
  const front=new THREE.MeshBasicMaterial({map:texture,toneMapped:false,alphaTest:.08,side:THREE.FrontSide});
  const back=new THREE.MeshBasicMaterial({map:texture,color:0x66717e,toneMapped:false,alphaTest:.08,side:THREE.BackSide});
  const face=mesh(group,geometry,front,0,0,depth/2);face.name='AR-baked-chrome-front';
  mesh(group,geometry,back,0,0,-depth/2);
  const walls=mesh(group,badgeWalls(texture.image,width,height,depth),new THREE.MeshStandardMaterial({color:0x79818b,metalness:1,roughness:.25,side:THREE.DoubleSide}));walls.name='AR-continuous-metal-edge';
  for(const part of group.children)if(part.material.map)part.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:texture,alphaTest:.08});
  return group;
}
export async function mountProjectKeychain(rig){
  const moonImage=await new THREE.ImageLoader().loadAsync(new URL('./assets/keychain/moon-film-blue.webp',import.meta.url).href);
  const badgeImage=silverBadgeArtwork(await new THREE.ImageLoader().loadAsync(new URL('./assets/keychain/ar-silver-tall.webp',import.meta.url).href));
  const letteringTexture=new THREE.Texture(badgeImage);letteringTexture.needsUpdate=true;
  letteringTexture.colorSpace = THREE.SRGBColorSpace;
  letteringTexture.anisotropy = 4;
  const alphaCanvas = document.createElement('canvas');
  alphaCanvas.width = letteringTexture.image.width;
  alphaCanvas.height = letteringTexture.image.height;
  const alphaContext = alphaCanvas.getContext('2d');
  alphaContext.drawImage(letteringTexture.image,0,0);
  const letteringAlpha = alphaContext.getImageData(0,0,alphaCanvas.width,alphaCanvas.height);
  const root=new THREE.Group();
  root.name='project-keychain';
  root.position.set(1.03,1.62,.44);
  rig.add(root);
  const points=starShape(.185).getPoints(10).map(p=>new THREE.Vector3(p.x,p.y,0));
  points.push(points[0].clone());
  const curve=new THREE.CatmullRomCurve3(points,false,'centripetal',.1);
  const hookZ=.133-root.position.z;
  mesh(root,new THREE.TubeGeometry(curve,100,.020,10,false),chrome,0,-.145,hookZ).name='keychain-star-hook';
  // The bridge starts on the star's lower-left tip and ends inside one master ring.
  const bridgeStart=new THREE.Vector3(-.185*Math.sin(Math.PI/5),-.145-.185*Math.cos(Math.PI/5),hookZ);
  const bridgeEnd=new THREE.Vector3(0,-.33,.02),bridgeDirection=bridgeEnd.clone().sub(bridgeStart).normalize();
  const bridgeAlign=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),bridgeDirection);
  const bridgeCount=Math.ceil(bridgeStart.distanceTo(bridgeEnd)/.039);
  for(let i=0;i<bridgeCount;i++){
    const link=mesh(root,new THREE.TorusGeometry(.027,.007,6,18),chrome);link.name='keychain-connector';
    link.position.copy(bridgeStart).lerp(bridgeEnd,i/(bridgeCount-1));link.quaternion.copy(bridgeAlign);
    if(i%2)link.rotateY(Math.PI/2);
  }
  const clasp=ring(root,.07,0,-.39,.02);clasp.name='keychain-master-ring';
  const physics=new KeychainPhysics(),anchor=physics.add(new THREE.Vector3(0,-.455,.02),.04,0);
  const leftAnchor=physics.add(new THREE.Vector3(-.04,-.44,.02),.03,0);
  const rightAnchor=physics.add(new THREE.Vector3(.04,-.44,.02),.03,0);
  const pendants=[],links=[];
  function pendant(model,x,y,z,radius,parent=anchor,mount=new THREE.Vector3(0,.447,.015)){
    const body=physics.add(new THREE.Vector3(x,y,z),radius*.72);
    physics.link(parent,body);
    root.add(model);
    const jump=ring(model,.043,mount.x,mount.y,mount.z);jump.name='pendant-mount-ring';
    const attachment=mount.clone().add(new THREE.Vector3(0,.028,0));
    const link=new THREE.InstancedMesh(new THREE.TorusGeometry(.029,.009,6,16),chrome,14);
    link.castShadow=true;
    link.receiveShadow=true;
    root.add(link);
    links.push({a:parent,b:body,mesh:link,model,attachment});
    model.traverse(o=>{if(o.isMesh)o.userData.body=body;
    });
    pendants.push({model,body,parent,radius});
    return body;
  }
  const moonModel=createMoonFilm(moonImage,chrome);
  const camera=pendant(moonModel,-.18,-.93,.15,.29,leftAnchor,new THREE.Vector3(.161,.248,.055));
  const beadMount=new THREE.Vector3(.084,-.357,-.012);
  ring(moonModel,.032,...beadMount.toArray()).name='bead-loop-mount';
  const lettering=new THREE.Group();
  lettering.add(textModel(letteringTexture));
  lettering.children[0].rotation.z=.14;
  lettering.traverse(part=>{if(part.isMesh)part.userData.alphaMask=letteringAlpha;});
  pendant(lettering,0,-1.30,.36,.29);
  const tag=new THREE.Group();
  const tagShape=rounded(.46,.73,.045),tagHole=new THREE.Path();tagHole.absarc(0,.30,.026,0,Math.PI*2,true);tagShape.holes.push(tagHole);
  const tagSolid=new THREE.ExtrudeGeometry(tagShape,{depth:.052,bevelEnabled:true,bevelSize:.008,bevelThickness:.008,bevelSegments:3,curveSegments:12});tagSolid.translate(0,0,-.026);
  mesh(tag,tagSolid,glass).name='showcase-drilled-acrylic';
  const showcaseMap=labelTexture(['Work','Showcase'],'#ffffff');
  const print=new THREE.MeshBasicMaterial({map:bakedChrome(showcaseMap.image,{bevel:4}),toneMapped:false,transparent:true,alphaTest:.04,depthWrite:false});
  mesh(tag,new THREE.PlaneGeometry(.44,.69),print,0,0,.044).name='showcase-baked-silver-print';
  pendant(tag,.18,-.96,.20,.29,rightAnchor,new THREE.Vector3(0,.345,.03));
  // A real closed bead loop replaces the coloured star tail.
  const beads=[];
  for(let i=0;i<14;i++){
    const theta=-Math.PI/2+(i+1)/(15)*Math.PI*2;
    const body=physics.add(new THREE.Vector3(camera.position.x+Math.cos(theta)*.145,camera.position.y-.57-Math.sin(theta)*.245,.12),.026,.18);
    const bead=new THREE.Group();bead.name='silver-bead-'+i;
    mesh(bead,new THREE.SphereGeometry(.025,12,10),chrome);
    bead.traverse(o=>{if(o.isMesh)o.userData.body=body;});root.add(bead);
    pendants.push({model:bead,body,parent:camera,radius:.026});beads.push(body);
  }
  physics.link(camera,beads[0]);
  for(let i=1;i<beads.length;i++)physics.link(beads[i-1],beads[i]);
  physics.link(beads[beads.length-1],camera);
  // Two bending constraints retain the soft oval of the wire-supported loop.
  physics.link(beads[3],beads[10]);physics.link(beads[5],beads[8]);
  const beadPath=[camera,...beads,camera];
  const wire=new THREE.InstancedMesh(new THREE.CylinderGeometry(.004,.004,1,6),chrome,beadPath.length-1);wire.name='bead-loop-wire';root.add(wire);
  // Warm-start under gravity so that joints start in a stable hanging pose.
  for(let i=0; i<240; i++)physics.step(1/120);
  for(const b of physics.bodies)b.previous.copy(b.position);
  const fan=links.map((link,i)=>({body:link.b,restX:link.b.position.x,offset:[-.25,0,.27][i]}));
  let spread=0,motionTime=0;
  const plane=new THREE.Plane(),worldPoint=new THREE.Vector3(),localPoint=new THREE.Vector3();
  let selected=null,pointerId=null,offset=new THREE.Vector3();
  function update(){
    for(const {model,body,parent}of pendants){
      model.position.copy(body.position);
      const dir=body.position.clone().sub(parent.position).normalize();
      model.quaternion.setFromUnitVectors(DOWN,dir);
    }
    const beadAttachment=beadMount.clone().applyQuaternion(moonModel.quaternion).add(camera.position);
    const wireTransform=new THREE.Object3D();
    for(let i=0;i<beadPath.length-1;i++){
      const a=i===0?beadAttachment.clone():beadPath[i].position.clone();
      const b=i===beadPath.length-2?beadAttachment.clone():beadPath[i+1].position.clone(),direction=b.clone().sub(a).normalize();
      wireTransform.position.copy(a).lerp(b,.5);wireTransform.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction);
      wireTransform.scale.set(1,Math.max(.001,a.distanceTo(b)),1);wireTransform.updateMatrix();wire.setMatrixAt(i,wireTransform.matrix);
    }
    wire.instanceMatrix.needsUpdate=true;wire.computeBoundingSphere();
    for(const {a,b,mesh:chain,model,attachment}of links){
      const end=attachment.clone().applyQuaternion(model.quaternion).add(b.position);
      const direction=end.clone().sub(a.position).normalize();
      chain.userData.endpoints=[a.position.clone(),end.clone()];
      const length=end.distanceTo(a.position);
      const count=Math.max(1,Math.min(14,Math.ceil(length/.047)));
      chain.count=count;
      const align=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),direction);
      const transform=new THREE.Object3D();
      for(let i=0; i<count; i++){
        transform.position.copy(a.position).lerp(end,(i+.5)/count);
        transform.quaternion.copy(align);
        if(i%2)transform.rotateY(Math.PI/2);
        transform.scale.set(1,Math.max(.6,length/count/.046),1);
        transform.updateMatrix();
        chain.setMatrixAt(i,transform.matrix);
      }
      chain.instanceMatrix.needsUpdate=true;
      chain.computeBoundingSphere();
    }
  }
  function hit(raycaster) {
    if(!root.visible)return null;
    root.updateMatrixWorld(true);
    return raycaster.intersectObjects(pendants.map(p=>p.model),true).find(contact=>{
      if(!contact.object.userData.body)return false;
      const mask=contact.object.userData.alphaMask;
      if(!mask || !contact.uv)return true;
      const x=Math.min(mask.width-1,Math.max(0,Math.floor(contact.uv.x*mask.width)));
      const y=Math.min(mask.height-1,Math.max(0,Math.floor((1-contact.uv.y)*mask.height)));
      return mask.data[(y*mask.width+x)*4+3]>20;
    });
  }
  function start(event,raycaster,camera){const h=hit(raycaster);
    if(!h)return false;
    selected=h.object.userData.body;
    pointerId=event.pointerId;
    physics.dragged=selected;
    selected.previous.copy(selected.position);
    const normal=camera.getWorldDirection(new THREE.Vector3());
    plane.setFromNormalAndCoplanarPoint(normal,h.point);
    offset.copy(selected.position).sub(root.worldToLocal(h.point.clone()));
    return true;
  }
  function move(event,raycaster){if(event.pointerId!==pointerId)return;
    if(raycaster.ray.intersectPlane(plane,worldPoint)){localPoint.copy(root.worldToLocal(worldPoint.clone())).add(offset);
      localPoint.x=THREE.MathUtils.clamp(localPoint.x,-.85,.85);
      localPoint.y=THREE.MathUtils.clamp(localPoint.y,-2.5,-.55);
      localPoint.z=THREE.MathUtils.clamp(localPoint.z,.04,1.2);
      const tether=physics.links.find(link=>link.b===selected);
      if(tether && !tether.a.weight){
        const reach=localPoint.clone().sub(tether.a.position);
        if(reach.length()>tether.length)localPoint.copy(tether.a.position).add(reach.setLength(tether.length));
      }
      selected.position.lerp(localPoint,.65);
      selected.previous.copy(selected.position);
    }}
  function end(event){if(event && event.pointerId!==pointerId)return;
    physics.dragged=null;
    selected=null;
    pointerId=null;
  }
  update();
  return {root,physics,attachments:links,hit,start,move,end,sync:update,get dragging(){return selected!==null;
    },get pointerId(){return pointerId;
    },update(dt,hover=0,reduce=false,active=false){
      const h=Math.min(.05,Math.max(0,dt)),target=reduce||selected?0:THREE.MathUtils.clamp(hover,0,1);
      if(!active&&!reduce)motionTime+=h;
      spread+=(target-spread)*(1-Math.exp(-7*h));
      if(!selected&&!reduce)for(const {body,restX,offset}of fan){
        // A weak lateral spring fans the pendants out; the retained solver keeps
        // their tethers taut and every visible chain attached to its jump ring.
        body.position.x+=(restX+offset*spread-body.position.x)*22*h*h*spread;
        if(!active)body.position.x+=Math.sin(motionTime*.8+offset*3)*.08*h*h;
      }
      physics.update(dt);
      update();
    },get hoverSpread(){return spread;},reset(){end();spread=0;
      physics.reset();
      for(let i=0; i<240; i++)physics.step(1/120);
      update();
    }};
}
