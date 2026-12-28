import { forwardRef } from 'react';
import { Bloom, EffectComposer, SSAO } from '@react-three/postprocessing';
import type { EffectComposer as Composer } from 'postprocessing';

export const RoomEffects = forwardRef<Composer>((_, ref) => (
  <EffectComposer ref={ref} enableNormalPass multisampling={2} stencilBuffer>
    <SSAO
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
));
