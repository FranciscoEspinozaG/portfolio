'use client';

import { useEffect, useRef } from 'react';
import { useLanguage } from '../../LanguageProvider';
import { assetPath } from '../../../lib/asset-path';

export default function Character() {
  const { language } = useLanguage();
  const host = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const el = host.current!;
    let disposed = false;
    let cleanup = () => {};

    async function start() {
      const [T, { GLTFLoader }] = await Promise.all([
        import('three'), import('three/examples/jsm/loaders/GLTFLoader.js')
      ]);
      if (disposed) return;
      const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
      cleanup = () => renderer.dispose();
      const { scene, animations } = await new GLTFLoader().loadAsync(assetPath('/models/fran.glb'));
      const release = () => {
        scene.traverse(obj => {
          if (obj instanceof T.Mesh) {
            obj.geometry.dispose();
            for (const mat of [obj.material].flat()) {
              mat.map?.dispose();
              mat.dispose();
            }
          }
        });
        renderer.dispose();
        renderer.domElement.remove();
      };
      if (disposed) return release();
      cleanup = release;
      const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 20);
      camera.position.set(0, 0.48, 4.5);
      camera.lookAt(0, 0, 0);
      scene.rotation.y = 0.49;
      // The bind pose puts the hands outside this narrow portrait.
      scene.traverse(obj => {
        if (obj instanceof T.SkinnedMesh) obj.frustumCulled = false;
      });
      const world = new T.Scene();
      const key = new T.DirectionalLight(0xfff4ec, 1.12);
      key.position.set(-3, 4, 5);
      world.add(scene, new T.HemisphereLight(0xffffff, 0xe2e6ff, 1.86), key);
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
      const draw = () => renderer.render(world, camera);
      const resize = () => {
        const { clientWidth: w, clientHeight: h } = el;
        if (!w || !h) return;
        // Leave room for the elbows without shifting the headline.
        const width = Math.round(w * 1.5);
        camera.right = width / h;
        camera.left = -camera.right;
        camera.updateProjectionMatrix();
        renderer.setSize(width, h);
        draw();
      };
      resize();
      el.append(renderer.domElement);
      const observer = new ResizeObserver(resize);
      observer.observe(el);
      const motion = matchMedia('(prefers-reduced-motion: reduce)');
      const mixer = new T.AnimationMixer(scene);
      const idle = T.AnimationClip.findByName(animations, 'Reposo');
      const actions = ['Reposo', 'Scratch', 'Dance', 'Think', 'Wave']
        .map(name => T.AnimationClip.findByName(animations, name))
        .filter((clip): clip is import('three').AnimationClip => Boolean(clip))
        .map(clip => mixer.clipAction(clip));
      let current = 0;
      actions[0]?.play();
      let drag: { id: number; x: number; angle: number } | undefined;
      let dragged = false;
      let clicks = 0;
      let leaving = false;
      const finish = () => {
        el.style.visibility = 'hidden';
        cleanup();
        cleanup = () => {};
      };
      const leave = () => {
        leaving = true;
        el.disabled = true;
        viewport.disconnect();
        const bored = T.AnimationClip.findByName(animations, 'FedUp');
        const walk = T.AnimationClip.findByName(animations, 'WalkAway');
        if (motion.matches || !bored || !walk) return finish();
        const sigh = mixer.clipAction(bored).setLoop(T.LoopOnce, 1);
        sigh.clampWhenFinished = true;
        actions.forEach(action => action.fadeOut(0.3));
        sigh.reset().fadeIn(0.3).play();
        const angle = Math.atan2(Math.sin(scene.rotation.y), Math.cos(scene.rotation.y));
        let elapsed = 0;
        let distance = 0;
        let walking = false;
        let previous = performance.now();
        renderer.setAnimationLoop(now => {
          const dt = T.MathUtils.clamp((now - previous) / 1000, 0, 0.1);
          previous = now;
          elapsed += dt;
          const turn = T.MathUtils.smoothstep(elapsed, 1.55, 2.12);
          scene.rotation.y = angle * (1 - T.MathUtils.smoothstep(elapsed, 0, 0.42)) - turn * Math.PI / 2;
          if (!walking && elapsed >= 1.8) {
            walking = true;
            mixer.clipAction(walk).reset().fadeIn(0.32).play();
            sigh.fadeOut(0.32);
          }
          if (walking) {
            // The exported gait covers 48 cm per cycle.
            distance += dt * 0.24 * el.clientHeight * turn;
            renderer.domElement.style.translate = `-${distance}px 0`;
            if (distance > el.getBoundingClientRect().right + el.clientWidth * 0.25) return finish();
          }
          mixer.update(dt);
          draw();
        });
      };
      const cycle = (event: MouseEvent) => {
        if (leaving || (dragged && event.detail > 0)) return;
        if (++clicks === 10) return leave();
        if (actions.length < 2) return;
        const previous = actions[current];
        current = (current + 1) % actions.length;
        const next = actions[current].reset().play();
        if (motion.matches) {
          previous.stop();
          next.time = next.getClip().duration * 0.45;
          mixer.update(0);
          draw();
        } else {
          previous.fadeOut(0.32);
          next.fadeIn(0.32);
        }
      };
      el.addEventListener('click', cycle);
      let visible = false;
      let last = 0;
      const animate = (now: number) => {
        if (last) mixer.update(Math.min((now - last) / 1000, 0.1));
        last = now;
        draw();
      };
      const syncMotion = () => {
        if (leaving) {
          if (motion.matches) finish();
          return;
        }
        last = 0;
        renderer.setAnimationLoop(visible && idle && !motion.matches ? animate : null);
        if (motion.matches) {
          mixer.stopAllAction();
          current = 0;
          actions[0]?.play();
          mixer.update(0);
          draw();
        }
      };
      const viewport = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        syncMotion();
      });
      viewport.observe(el);
      motion.addEventListener('change', syncMotion);
      const startDrag = (event: PointerEvent) => {
        if (leaving || !event.isPrimary || event.button !== 0 || drag) return;
        el.setPointerCapture(event.pointerId);
        dragged = false;
        drag = { id: event.pointerId, x: event.clientX, angle: scene.rotation.y };
      };
      const turn = (event: PointerEvent) => {
        if (!drag || event.pointerId !== drag.id) return;
        const dx = event.clientX - drag.x;
        if (!dragged && Math.abs(dx) < 6) return;
        dragged = true;
        scene.rotation.y = drag.angle + dx * Math.PI / (el.clientWidth * 1.6);
        draw();
      };
      const endDrag = (event: PointerEvent) => {
        if (event.pointerId === drag?.id) drag = undefined;
      };
      const onKey = (event: KeyboardEvent) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        scene.rotation.y += (event.key === 'ArrowLeft' ? -1 : 1) * Math.PI / 8;
        draw();
      };
      el.addEventListener('pointerdown', startDrag);
      el.addEventListener('pointermove', turn);
      el.addEventListener('lostpointercapture', endDrag);
      el.addEventListener('keydown', onKey);
      cleanup = () => {
        el.removeEventListener('pointerdown', startDrag);
        el.removeEventListener('pointermove', turn);
        el.removeEventListener('lostpointercapture', endDrag);
        el.removeEventListener('keydown', onKey);
        el.removeEventListener('click', cycle);
        observer.disconnect();
        viewport.disconnect();
        motion.removeEventListener('change', syncMotion);
        renderer.setAnimationLoop(null);
        mixer.stopAllAction();
        release();
      };
    }
    start().catch(() => cleanup());
    return () => { disposed = true; cleanup(); };
  }, []);

  const label = language === 'es'
    ? 'Arrastra o usa las flechas izquierda y derecha para girar a Francisco. Pulsa para cambiar la animación.'
    : 'Drag or use the left and right arrows to rotate Francisco. Press to change animation.';
  return <button type="button" className="portrait" ref={host} aria-label={label} title={label}>
    <img src={assetPath('/models/fran.png')} alt="Francisco Espinoza" />
  </button>;
}
