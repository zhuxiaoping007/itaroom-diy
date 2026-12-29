import { useThree } from '@react-three/fiber';
import { forwardRef, useImperativeHandle, useLayoutEffect, useRef } from 'react';
import { Bloom, EffectComposer, SSAO } from '@react-three/postprocessing';
import { EffectPass, SSAOEffect, type EffectComposer as Composer } from 'postprocessing';

export const RoomEffects = forwardRef<Composer>((_, ref) => {
  const gl = useThree((state) => state.gl);
  const autoClear = useRef(gl.autoClear);
  const composer = useRef<Composer>(null);
  const occlusion = useRef<SSAOEffect>(null);
  useImperativeHandle(ref, () => composer.current!, []);

  useLayoutEffect(() => {
    const active = composer.current;
    return () => {
      // EffectComposer disables autoClear on the shared renderer. Direct rendering
      // needs it back before the very first frame after a quality switch.
      gl.setRenderTarget(null);
      gl.autoClear = autoClear.current;

      // React removes effect passes before composer.dispose(). Keep them until
      // refs detach so StrictMode can remount without losing its buffers.
      const passes = active?.passes.filter((pass) => pass instanceof EffectPass);
      const ao = occlusion.current;
      queueMicrotask(() => {
        if (!active || active === composer.current) return;
        if (ao) {
          // The SSAO wrapper sets dispose={null} to opt out of R3F disposal.
          // Restore it for EffectPass and release the nested noise map as well.
          ao.dispose ??= SSAOEffect.prototype.dispose;
          ao.ssaoMaterial.uniforms.noiseTexture?.value?.dispose();
        }
        passes?.forEach((pass) => pass.dispose());
        active.dispose();
      });
    };
  }, [gl]);

  return (
    <EffectComposer ref={composer} enableNormalPass multisampling={2} stencilBuffer>
      <SSAO
        ref={occlusion}
        worldDistanceThreshold={0.95}
        worldDistanceFalloff={0.35}
        worldProximityThreshold={0.45}
        worldProximityFalloff={0.12}
        samples={8}
        rings={3}
        radius={0.12}
        intensity={1.2}
        luminanceInfluence={0.45}
      />
      <Bloom mipmapBlur luminanceThreshold={1.46} intensity={0.16} />
    </EffectComposer>
  );
});
