// Analytic critically damped spring: stable at 30/60/144 Hz, without bounce.
export function settle(value,velocity,target,dt,frequency=10){
 const h=Math.max(0,Math.min(dt,.05)),offset=value-target,b=velocity+frequency*offset,e=Math.exp(-frequency*h);
 return {value:target+(offset+b*h)*e,velocity:(velocity-frequency*b*h)*e};
}

export const homeMotionProfiles={
 about:{tilt:.012,swing:0,curl:0},
 works:{tilt:.055,swing:.025,curl:.10},
 'works-index':{tilt:.028,swing:.006,curl:.018},
 'works-final':{tilt:.035,swing:.008,curl:.035},
 contact:{tilt:.025,swing:-.012,curl:.045},
 archive:{tilt:0,swing:0,curl:0},
 'project-keychain':{tilt:0,swing:0,curl:0},
};

export function updateHomeHover(page,target,dt,deform,reduce=false){
 const profile=homeMotionProfiles[page.id]??homeMotionProfiles.contact;
 if((page.hover??0)===(reduce?0:target)&&!(page.hoverVelocity??0))return;
 if(reduce){page.hover=0;page.hoverVelocity=0;}
 else{
  const next=settle(page.hover??0,page.hoverVelocity??0,target,dt,target?12:9);
  page.hover=Math.min(1,Math.max(0,next.value));page.hoverVelocity=next.velocity;
  if(Math.abs(page.hover-target)<.0001&&Math.abs(page.hoverVelocity)<.001){page.hover=target;page.hoverVelocity=0;}
 }
 page.mesh.rotation.z=page.restAngle+profile.swing*page.hover;
 deform(page,0,profile.curl*page.hover);
 if(!page.rigid)page.mesh.rotation.x-=profile.tilt*page.hover;
}

// Freeze the clock while reading, dragging, or transitioning. Resuming never
// jumps to a new wind phase, even after a long visit to an inner page.
export function createHomeClock(){
 let time=0;
 return {get time(){return time;},advance(dt,paused=false){if(!paused)time+=Math.min(.05,Math.max(0,dt))*1000;return time;}};
}
