export function createKeychainPage(keychain) {
  const mesh=keychain.root;
  return {
    id:'project-keychain', label:'AR · Keychain', mesh,
    width:1.5, height:2.25, restAngle:0, sway:0, bend:0,
    origin:mesh.position.clone(), corner:1, progress:0, curl:0, hover:0,
    deform(progress,curl=0) {
      this.progress=progress;
      this.curl=curl;
      mesh.rotation.x=-progress*Math.PI*.90-curl*.12;
    },
  };
}

export function syncKeychainVisibility(page,cover) {
  page.mesh.visible=page.progress<1 && !cover.mesh.visible;
}
