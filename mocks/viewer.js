// Small shared 3D stage for the viewer mocks. Needs three.js 0.147, GLTFLoader, OrbitControls and models.js.
function stage(el, {bg = null, spin = false} = {}) {
  const renderer = new THREE.WebGLRenderer({antialias: true, alpha: !bg});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  el.prepend(renderer.domElement);
  renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:none';
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .1, 5000);
  if (bg) scene.background = new THREE.Color(bg);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x77777f, .5));
  const key = new THREE.DirectionalLight(0xffffff, .55); key.position.set(3, 5, 4); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, .15); rim.position.set(-4, 2, -3); scene.add(rim);
  const ctl = new THREE.OrbitControls(cam, renderer.domElement);
  ctl.enableDamping = true; ctl.enablePan = false; ctl.autoRotate = spin && !calm(); ctl.autoRotateSpeed = 1.2;
  ctl.addEventListener('start', () => ctl.autoRotate = false);
  let root = null, size = 1; const S = {parts: [], ctl, scene};
  S.view = (x, y, z) => { const d = size * 3.5 / Math.min(1, cam.aspect * 1.1); cam.position.set(x, y, z).normalize().multiplyScalar(d); ctl.target.set(0, 0, 0); ctl.update(); };
  // up: the model axis that points up
  S.load = (name, {up = 'y', colors = ['#d9d4c8'], flip = false} = {}) => new Promise((ok, no) => {
    const raw = Uint8Array.from(atob(MODELS[name]), c => c.charCodeAt(0));
    new THREE.GLTFLoader().parse(raw.buffer, '', g => {
      if (root) scene.remove(root);
      const inner = new THREE.Group(), found = [];
      g.scene.updateMatrixWorld(true);
      g.scene.traverse(o => { if (o.isMesh) found.push(o); });
      S.parts = found.map((o, i) => {
        const m = new THREE.Mesh(o.geometry, new THREE.MeshStandardMaterial({color: colors[i % colors.length], roughness: .75, side: THREE.DoubleSide, flatShading: true}));
        m.applyMatrix4(o.matrixWorld); m.name = (o.name || o.parent.name).replace(/_/g, ' '); inner.add(m); return m;
      });
      if (up == 'z') inner.rotation.x = flip ? Math.PI / 2 : -Math.PI / 2;
      inner.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(inner), c = box.getCenter(new THREE.Vector3());
      size = box.getSize(new THREE.Vector3()).length() / 2;
      root = new THREE.Group(); inner.position.sub(c); root.add(inner); scene.add(root); root.updateMatrixWorld(true);
      S.parts.forEach(m => { m.userData.home = m.position.clone(); });
      S.dims = box.getSize(new THREE.Vector3()); S.size = size; S.view(1, .7, 1.4); ok(S);
    }, no);
  });
  const fit = () => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  const ro = new ResizeObserver(fit); ro.observe(el); fit();
  renderer.setAnimationLoop(() => { ctl.update(); renderer.render(scene, cam); });
  return S;
}
