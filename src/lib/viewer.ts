import {
    Box3, Color, DirectionalLight, Group, HemisphereLight, Mesh, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Scene,
    ShadowMaterial, Vector3, WebGLRenderer,
} from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';

/** What the page knows about a model. Loaded only when a visitor asks for the 3D view, because three.js is large. */
export interface Plan { url: string; view: number[]; parts: {color: string; apart: number[]}[] }
export type Viewer = Awaited<ReturnType<typeof show>>;

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const ease = (t: number) => 1 - (1 - t) ** 3;

export async function show(stage: HTMLElement, plan: Plan, label: string) {
    const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(plan.url);
    const renderer = new WebGLRenderer({antialias: true, alpha: true});
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    const canvas = renderer.domElement;
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'application');
    canvas.setAttribute('aria-label', `${label}. Arrow keys turn it, plus and minus zoom.`);

    const scene = new Scene(), camera = new PerspectiveCamera(28, 1, 1, 10000), model = new Group();
    scene.add(model);
    // The parts are in the order of the data file. Their own scale comes from the compression, so they move in a group.
    const parts = [...gltf.scene.children].map((node, i) => {
        const {color, apart} = plan.parts[i], group = new Group(), material = new MeshStandardMaterial({color, roughness: 0.78});
        node.traverse((one) => {
            if (!(one instanceof Mesh)) return;
            one.material = material;
            one.castShadow = one.receiveShadow = true;
        });
        group.add(node);
        model.add(group);
        return {group, material, apart: new Vector3(...apart)};
    });
    const box = new Box3().setFromObject(model), middle = box.getCenter(new Vector3()), radius = box.getSize(new Vector3()).length() / 2;
    const openBox = new Box3();
    for (const {group, apart} of parts) openBox.union(new Box3().setFromObject(group).translate(apart));

    scene.add(new HemisphereLight('#ffffff', '#8b8a86', 1.7));
    const sun = new DirectionalLight('#fffaf0', 2.3), back = new DirectionalLight('#dfe9ff', 0.7);
    sun.position.copy(middle).add(new Vector3(0.9, 1.9, 1.2).normalize().multiplyScalar(radius * 4));
    back.position.copy(middle).add(new Vector3(-2, 0.6, -1.5));
    sun.target.position.copy(middle);
    back.target.position.copy(middle);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.normalBias = radius / 250;
    sun.shadow.radius = 5;
    const reach = radius * 1.7;
    Object.assign(sun.shadow.camera, {left: -reach, right: reach, top: reach, bottom: -reach, near: radius, far: radius * 8});
    const floor = new Mesh(new PlaneGeometry(radius * 30, radius * 30), new ShadowMaterial({opacity: 0.2}));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(sun, sun.target, back, back.target, floor);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = !calm.matches;
    controls.enablePan = false;
    controls.minDistance = radius * 0.6;
    controls.maxDistance = radius * 14;
    let open = 0, frame = 0, stopped = false, move: ((now: number) => boolean) | undefined;

    /** Draws only when something changes, so an open viewer costs nothing. */
    const ask = () => { if (!frame && !stopped) frame = requestAnimationFrame(draw); };
    function draw(now: number) {
        frame = 0;
        if (move && !move(now)) move = undefined;
        const turning = controls.update();
        renderer.render(scene, camera);
        if (move || turning) ask();
    }
    const boxNow = () => new Box3(box.min.clone().lerp(openBox.min, open), box.max.clone().lerp(openBox.max, open));
    /** The shortest distance from which the whole box is in the picture. */
    function distance(direction: Vector3, around: Box3) {
        const center = around.getCenter(new Vector3()), right = new Vector3(0, 1, 0).cross(direction).normalize(), up = direction.clone().cross(right);
        const high = Math.tan((camera.fov * Math.PI) / 360) * 0.86, wide = high * camera.aspect;
        let far = 0;
        for (const x of [around.min.x, around.max.x]) for (const y of [around.min.y, around.max.y]) for (const z of [around.min.z, around.max.z]) {
            const corner = new Vector3(x, y, z).sub(center);
            far = Math.max(far, corner.dot(direction) + Math.max(Math.abs(corner.dot(right)) / wide, Math.abs(corner.dot(up)) / high));
        }
        return far;
    }
    function place() {
        for (const {group, apart} of parts) group.position.copy(apart).multiplyScalar(open);
        floor.position.y = boxNow().min.y - radius / 500;
    }
    function animate(step: (t: number) => void) {
        const from = performance.now(), length = calm.matches ? 0 : 450;
        move = (now) => {
            const t = length ? Math.min(1, Math.max(0, (now - from) / length)) : 1;
            step(ease(t));
            return t < 1;
        };
        ask();
    }
    /** Goes to a view and shows all of it. The camera travels around the model, not through it. */
    function look(direction: number[] | undefined, opened = open, at = 1) {
        const start = camera.position.clone().sub(controls.target), startAt = controls.target.clone(), startOpen = open;
        const to = (direction ? new Vector3(...direction) : start.clone()).normalize();
        open = opened;
        const goal = boxNow(), goalAt = goal.getCenter(new Vector3()), far = distance(to, goal);
        open = startOpen;
        const angle = (v: Vector3) => [Math.atan2(v.x, v.z), Math.acos(Math.min(1, Math.max(-1, v.y / v.length())))];
        const [a0, b0] = angle(start), [a1, b1] = angle(to), turn = ((a1 - a0 + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        const step = (t: number) => {
            const a = a0 + turn * t, b = Math.max(0.001, b0 + (b1 - b0) * t), d = start.length() + (far - start.length()) * t;
            open = startOpen + (opened - startOpen) * t;
            controls.target.lerpVectors(startAt, goalAt, t);
            camera.position.set(Math.sin(a) * Math.sin(b), Math.cos(b), Math.cos(a) * Math.sin(b)).multiplyScalar(d).add(controls.target);
            place();
        };
        if (at) animate(step);
        else { step(1); ask(); }
    }
    function zoom(factor: number) {
        const start = camera.position.clone().sub(controls.target);
        const length = Math.min(controls.maxDistance, Math.max(controls.minDistance, start.length() * factor));
        animate((t) => camera.position.copy(start).setLength(start.length() + (length - start.length()) * t).add(controls.target));
    }
    function turn(sideways: number, upwards: number) {
        const v = camera.position.clone().sub(controls.target), d = v.length();
        const a = Math.atan2(v.x, v.z) + sideways, b = Math.min(Math.PI - 0.01, Math.max(0.01, Math.acos(v.y / d) + upwards));
        camera.position.set(Math.sin(a) * Math.sin(b), Math.cos(b), Math.cos(a) * Math.sin(b)).multiplyScalar(d).add(controls.target);
        ask();
    }

    canvas.addEventListener('keydown', (event) => {
        const action = {
            ArrowLeft: () => turn(-0.15, 0), ArrowRight: () => turn(0.15, 0), ArrowUp: () => turn(0, -0.12), ArrowDown: () => turn(0, 0.12),
            '+': () => zoom(0.8), '=': () => zoom(0.8), '-': () => zoom(1.25),
        }[event.key];
        if (!action || event.ctrlKey || event.metaKey || event.altKey) return;
        event.preventDefault();
        move = undefined;
        action();
    });
    controls.addEventListener('start', () => { move = undefined; });
    controls.addEventListener('change', ask);

    let shaped = false;
    const watcher = new ResizeObserver(() => {
        const {clientWidth: width, clientHeight: height} = stage;
        if (!width || !height) return;
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height, false);
        if (!shaped) camera.position.set(...(plan.view as [number, number, number])).add(controls.target.copy(middle));
        // Setting the size clears the picture, so it is drawn in the same step.
        look(shaped ? undefined : plan.view, open, 0);
        shaped = true;
        cancelAnimationFrame(frame);
        draw(performance.now());
    });
    stage.append(canvas);
    watcher.observe(stage);

    return {
        canvas, look, zoom,
        takeApart: (yes: boolean) => look(undefined, yes ? 1 : 0),
        paint(value: string) { parts.forEach(({material}) => material.color = new Color(value)); ask(); },
        /** On the page a finger that moves up or down scrolls. In full screen it turns the model. */
        touch(all: boolean) { canvas.style.touchAction = all ? 'none' : 'pan-y'; },
        stop() {
            stopped = true;
            cancelAnimationFrame(frame);
            watcher.disconnect();
            controls.dispose();
            scene.traverse((one) => { if (one instanceof Mesh) { one.geometry.dispose(); one.material.dispose(); } });
            renderer.dispose();
            renderer.forceContextLoss();
            canvas.remove();
        },
    };
}
