// Retain the pre-v34 hover response and each sheet's original bend/sway.
export function updateHomeHover(page,target,dt,deform,reduce=false){
 if(reduce)target=0;
 if(page.hover===target)return;
 const damping=reduce?1:1-Math.exp(-13*dt);
 page.hover+=(target-page.hover)*damping;
 if(Math.abs(target-page.hover)<.001)page.hover=target;
 page.mesh.rotation.z=page.restAngle+page.sway*page.hover;
 deform(page,0,page.bend*page.hover);
}

// Freeze the clock while reading, dragging, or transitioning. Resuming never
// jumps to a new wind phase, even after a long visit to an inner page.
export function createHomeClock(){
 let time=0;
 return {get time(){return time;},advance(dt,paused=false){if(!paused)time+=Math.min(.05,Math.max(0,dt))*1000;return time;}};
}
