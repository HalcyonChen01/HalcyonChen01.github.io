import * as THREE from 'three';

// Blur the installation pass only. The selected paper is rendered sharply above it.
export function createSceneBlur(renderer){
 const targets=[new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType}),new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType})];
 const size=new THREE.Vector2(),camera=new THREE.OrthographicCamera(-1,1,1,-1,0,2),scene=new THREE.Scene();camera.position.z=1;
 const material=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{map:{value:null},step:{value:new THREE.Vector2()},layerOpacity:{value:1}},vertexShader:'varying vec2 uvScreen; void main(){uvScreen=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:
  'uniform sampler2D map;uniform vec2 step;uniform float layerOpacity;varying vec2 uvScreen;void main(){vec4 c=vec4(0.);float sum=0.;for(int i=-8;i<=8;i++){float weight=exp(-float(i*i)/18.);c+=texture2D(map,uvScreen+step*float(i))*weight;sum+=weight;}c/=sum;gl_FragColor=vec4(c.a>.00001?c.rgb/c.a:vec3(0.),c.a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\ngl_FragColor.rgb*=gl_FragColor.a;gl_FragColor*=layerOpacity;\n}'
 });
 scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),material));
 return {render(source,sourceCamera,radius,opacity=1){
  renderer.getDrawingBufferSize(size);const w=Math.max(1,Math.round(size.x)),h=Math.max(1,Math.round(size.y));
  for(const target of targets)if(target.width!==w||target.height!==h)target.setSize(w,h);
  const previous=renderer.getRenderTarget(),auto=renderer.autoClear;renderer.autoClear=false;
  renderer.setRenderTarget(targets[0]);renderer.clear();renderer.render(source,sourceCamera);
  material.uniforms.layerOpacity.value=1;
  material.uniforms.map.value=targets[0].texture;material.uniforms.step.value.set(radius/(4.*w),0);
  renderer.setRenderTarget(targets[1]);renderer.clear();renderer.render(scene,camera);
  material.uniforms.map.value=targets[1].texture;material.uniforms.step.value.set(0,radius/(4.*h));
  material.uniforms.layerOpacity.value=opacity;
  renderer.setRenderTarget(previous);renderer.clear();renderer.render(scene,camera);renderer.autoClear=auto;
 }};
}
