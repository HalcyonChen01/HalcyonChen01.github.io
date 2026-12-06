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
  root.position.set(1.03,1.62,.65);
  rig.add(root);
  const points=starShape(.185).getPoints(10).map(p=>new THREE.Vector3(p.x,p.y,0));
  points.push(points[0].clone());
  const curve=new THREE.CatmullRomCurve3(points,false,'centripetal',.1);
  mesh(root,new THREE.TubeGeometry(curve,100,.020,10,false),chrome,0,-.145,0);
  const connector=ring(root,.055,0,-.415,.015);connector.scale.y=1.55;
  const clasp=ring(root,.075,0,-.51,.02);
  clasp.rotation.z=.35;
  const physics=new KeychainPhysics(),anchor=physics.add(new THREE.Vector3(0,-.52,.02),.04,0);
  const leftAnchor=physics.add(new THREE.Vector3(-.17,-.43,.02),.03,0);
  const rightAnchor=physics.add(new THREE.Vector3(.17,-.43,.02),.03,0);
  const pendants=[],links=[];
  function pendant(model,x,y,z,radius,parent=anchor){
    const body=physics.add(new THREE.Vector3(x,y,z),radius);
    physics.link(parent,body);
    root.add(model);
    ring(model,.043,0,radius+.035,0);
    const link=new THREE.InstancedMesh(new THREE.TorusGeometry(.029,.009,6,16),chrome,14);
    link.castShadow=true;
    link.receiveShadow=true;
    root.add(link);
    links.push({a:parent,b:body,mesh:link,radius});
    model.traverse(o=>{if(o.isMesh)o.userData.body=body;
    });
    pendants.push({model,body,parent,radius});
    return body;
  }
  const camera=pendant(createMoonFilm(moonImage,chrome),-.38,-1.00,.10,.29,leftAnchor);
  const lettering=new THREE.Group();
  lettering.add(textModel(letteringTexture));
  lettering.children[0].rotation.z=.14;
  lettering.traverse(part=>{if(part.isMesh)part.userData.alphaMask=letteringAlpha;});
  pendant(lettering,.02,-1.36,.22,.29);
  const tag=new THREE.Group();
  slab(tag,.46,.73,.052,.045,glass);
  const showcaseMap=labelTexture(['Work','Showcase'],'#ffffff');
  const print=new THREE.MeshBasicMaterial({map:bakedChrome(showcaseMap.image,{bevel:4}),toneMapped:false,transparent:true,alphaTest:.04,depthWrite:false});
  mesh(tag,new THREE.PlaneGeometry(.44,.69),print,0,0,.044).name='showcase-baked-silver-print';
  pendant(tag,.49,-1.04,.02,.29,rightAnchor);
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
  const plane=new THREE.Plane(),worldPoint=new THREE.Vector3(),localPoint=new THREE.Vector3();
  let selected=null,pointerId=null,offset=new THREE.Vector3();
  function update(){
    const wireTransform=new THREE.Object3D();
    for(let i=0;i<beadPath.length-1;i++){
      const a=beadPath[i].position.clone(),b=beadPath[i+1].position.clone(),direction=b.clone().sub(a).normalize();
      if(i===0)a.addScaledVector(direction,.26);if(i===beadPath.length-2)b.addScaledVector(direction,-.26);
      wireTransform.position.copy(a).lerp(b,.5);wireTransform.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction);
      wireTransform.scale.set(1,Math.max(.001,a.distanceTo(b)),1);wireTransform.updateMatrix();wire.setMatrixAt(i,wireTransform.matrix);
    }
    wire.instanceMatrix.needsUpdate=true;wire.computeBoundingSphere();
    for(const {model,body,parent}of pendants){model.position.copy(body.position);
      const dir=body.position.clone().sub(parent.position).normalize();
      model.quaternion.setFromUnitVectors(DOWN,dir);
    }
    for(const {a,b,mesh:chain,radius}of links){
      const direction=b.position.clone().sub(a.position).normalize();
      const end=b.position.clone().addScaledVector(direction,-radius);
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
  return {root,physics,hit,start,move,end,sync:update,get dragging(){return selected!==null;
    },get pointerId(){return pointerId;
    },update(dt){physics.update(dt);
      update();
    },reset(){end();
      physics.reset();
      for(let i=0; i<240; i++)physics.step(1/120);
      update();
    }};
}
