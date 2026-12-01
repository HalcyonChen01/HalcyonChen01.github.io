import * as THREE from 'three';

// Fixed-step position-based dynamics. Each rigid pendant has a spherical contact
// proxy and an inextensible tether. Contacts are resolved in all three axes.
export class KeychainPhysics {
 constructor() { this.bodies=[]; this.links=[]; this.time=0; this.dragged=null; this.contacts=0; }
 add(position,radius,mass=1) {
  const body={position:position.clone(),previous:position.clone(),origin:position.clone(),radius,weight:mass?1/mass:0};
  this.bodies.push(body); return body;
 }
 link(a,b,length=a.position.distanceTo(b.position)) { this.links.push({a,b,length}); }
 reset() { for(const b of this.bodies){b.position.copy(b.origin);b.previous.copy(b.origin);} this.dragged=null;this.time=0; }
 update(dt) {
  this.time+=Math.min(dt,.05);
  while(this.time>=1/120){this.step(1/120);this.time-=1/120;}
 }
 step(dt) {
  for(const b of this.bodies){
   if(!b.weight || b===this.dragged)continue;
   const velocity=b.position.clone().sub(b.previous).multiplyScalar(.979);
   b.previous.copy(b.position);
   b.position.add(velocity); b.position.y-=5*dt*dt;
  }
  for(let iteration=0;iteration<10;iteration++){
   for(const {a,b,length} of this.links){
    const wa=a===this.dragged?0:a.weight,wb=b===this.dragged?0:b.weight;
    if(!wa&&!wb)continue;
    const delta=b.position.clone().sub(a.position),distance=delta.length();
    if(distance<1e-8)continue;
    delta.multiplyScalar((distance-length)/(distance*(wa+wb)));
    a.position.addScaledVector(delta,wa); b.position.addScaledVector(delta,-wb);
   }
   for(let i=0;i<this.bodies.length;i++){
    const a=this.bodies[i]; if(!a.weight)continue;
    // Calendar paper is a rear contact plane; pendants cannot fall into it.
    a.position.z=Math.max(a.radius-.36,a.position.z);
    for(let j=i+1;j<this.bodies.length;j++){
     const b=this.bodies[j]; if(!b.weight)continue;
     const delta=b.position.clone().sub(a.position);
     const distance=delta.length(),minimum=(a.radius+b.radius)*.72;
     if(distance>=minimum)continue;
     const wa=a===this.dragged?0:a.weight,wb=b===this.dragged?0:b.weight;
     if(!wa&&!wb)continue;
     if(distance<1e-8)delta.set(1,0,0);else delta.divideScalar(distance);
     const correction=.28*(minimum-distance)/(wa+wb);
     a.position.addScaledVector(delta,-correction*wa);b.position.addScaledVector(delta,correction*wb);
     this.contacts++;
    }
   }
  }
 }
}
