/**
 * Custom GLSL Shaders for EarthOrbitalCanvas
 *
 * Includes:
 * 1. Earth Surface Shader:
 *    - Physically inspired Day / Terminator / NASA Black Marble Night transition
 *    - Zero ambient light floor so the night hemisphere preserves deep-space black
 *    - Ocean specular sunlight reflection (Blinn-Phong) and drifting 4K cloud layer
 *    - Inner Rayleigh Fresnel rim scatter for a realistic orbital horizon curve
 * 2. Outer Atmosphere Halo Shader (BackSide additive Fresnel scatter)
 * 3. 3D Starfield Shader (depth-attenuated twinkling star points)
 * 4. Solar Corona & Horizon Flare Shader (emerges during Contact daylight finale)
 */

export const earthVertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;

  void main() {
    vUv = uv;
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPosition.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`

export const earthFragmentShader = /* glsl */ `
  uniform sampler2D uDayTexture;
  uniform sampler2D uNightTexture;
  uniform sampler2D uSpecularTexture;
  uniform sampler2D uCloudsTexture;
  uniform vec3 uSunDirection;
  uniform float uTime;
  uniform float uNightIntensity;
  uniform float uDayExposure;

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;

  void main() {
    vec3 normal = normalize(vWorldNormal);
    vec3 viewDir = normalize(cameraPosition - vWorldPosition);
    vec3 sunDir = normalize(uSunDirection);

    // Solar incidence angle across the sphere
    float sunDot = dot(normal, sunDir);
    float dayFactor = smoothstep(-0.14, 0.28, sunDot);
    float nightFactor = smoothstep(0.08, -0.26, sunDot);
    float diffuse = max(sunDot, 0.0);

    // Sample surface textures (clouds wrap seamlessly via RepeatWrapping)
    vec3 dayAlbedo = texture2D(uDayTexture, vUv).rgb;
    vec3 nightLights = texture2D(uNightTexture, vUv).rgb;
    float oceanMask = texture2D(uSpecularTexture, vUv).r;
    float clouds = texture2D(uCloudsTexture, vUv + vec2(uTime * 0.004, 0.0)).r;

    // 1. Daytime hemisphere: diffuse sunlight + ocean Blinn-Phong specular + white clouds
    vec3 halfVec = normalize(sunDir + viewDir);
    float specAngle = max(dot(normal, halfVec), 0.0);
    float specular = pow(specAngle, 36.0) * oceanMask * (1.0 - clouds * 0.75) * 0.72;
    vec3 specularColor = vec3(0.95, 0.98, 1.0) * specular * dayFactor;

    vec3 daySurface = mix(dayAlbedo, vec3(0.96, 0.98, 1.0), clouds * 0.82);
    vec3 litDay = daySurface * (diffuse * 1.18 * uDayExposure) + specularColor;

    // 2. Terminator twilight scattering band (subtle warm amber-to-cobalt transition)
    float terminatorBand = exp(-pow((sunDot + 0.02) * 7.5, 2.0));
    vec3 terminatorTint = vec3(0.95, 0.42, 0.16) * terminatorBand * (0.14 + clouds * 0.18);

    // 3. Nighttime hemisphere: deep space void (ambient = 0) + NASA Black Marble city lights
    // Clouds gently veil city lights underneath for natural orbital depth
    float cloudVeil = 1.0 - clouds * 0.55;
    vec3 cityGlow = pow(max(nightLights, vec3(0.0)), vec3(1.15)) * vec3(1.15, 0.88, 0.56);
    vec3 litNight = cityGlow * nightFactor * cloudVeil * uNightIntensity;

    // 4. Inner atmospheric Fresnel limb scatter (crisp ISS blue horizon edge)
    float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 3.6);
    float limbSunMask = smoothstep(-0.55, 0.45, sunDot);
    vec3 limbColor = mix(vec3(0.10, 0.36, 0.78), vec3(0.42, 0.80, 1.0), limbSunMask);
    // Keep a subtle blue orbital horizon edge even on the night side when backlit by the sun
    float rimStrength = mix(0.28, 0.92, limbSunMask);
    vec3 innerAtmosphere = limbColor * fresnel * rimStrength;

    vec3 finalColor = litDay + terminatorTint + litNight + innerAtmosphere;

    gl_FragColor = vec4(finalColor, 1.0);

    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export const atmosphereVertexShader = /* glsl */ `
  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;

  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPosition.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`

export const atmosphereFragmentShader = /* glsl */ `
  uniform vec3 uSunDirection;
  uniform float uDayProgress;

  varying vec3 vWorldNormal;
  varying vec3 vWorldPosition;

  void main() {
    vec3 normal = normalize(vWorldNormal);
    vec3 viewDir = normalize(cameraPosition - vWorldPosition);
    vec3 sunDir = normalize(uSunDirection);

    // BackSide sphere: dot(viewDir, -normal) is 0 at the outer silhouette and rises inward.
    // Using a smooth inward power curve eliminates any hard outer boundary ring.
    float inward = clamp(dot(viewDir, -normal), 0.0, 1.0);
    float halo = pow(inward, 2.35) * smoothstep(0.0, 0.14, inward);

    float sunDot = dot(normal, sunDir);
    float sunPresence = smoothstep(-0.65, 0.45, sunDot);

    // Subtle deep cobalt rim at night (Hero), radiant sky-cyan corona in daylight (Contact)
    vec3 nightRim = vec3(0.16, 0.54, 0.98);
    vec3 dayRim = vec3(0.38, 0.80, 1.0);
    vec3 color = mix(nightRim, dayRim, mix(sunPresence, 1.0, uDayProgress * 0.55));

    float intensity = halo * mix(0.55, 1.55, sunPresence) * mix(0.85, 1.3, uDayProgress);
    gl_FragColor = vec4(color * intensity, intensity);

    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export const starfieldVertexShader = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aBrightness;

  uniform float uPixelRatio;
  uniform float uTime;

  varying float vAlpha;

  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float twinkle = 0.82 + 0.18 * sin(uTime * 1.15 + aPhase);
    vAlpha = aBrightness * twinkle;

    gl_PointSize = aSize * uPixelRatio * (180.0 / max(-mvPosition.z, 1.0));
  }
`

export const starfieldFragmentShader = /* glsl */ `
  uniform float uOpacity;

  varying float vAlpha;

  void main() {
    vec2 centered = gl_PointCoord - vec2(0.5);
    float dist = length(centered);
    if (dist > 0.5) discard;

    // Soft circular star core with crisp pinpoint falloff
    float strength = pow(1.0 - dist * 2.0, 2.2);
    vec3 starColor = vec3(0.95, 0.97, 1.0);
    gl_FragColor = vec4(starColor, strength * vAlpha * uOpacity);
  }
`

export const sunVertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export const sunFragmentShader = /* glsl */ `
  uniform float uOpacity;
  uniform float uTime;

  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);

    // Bright incandescent solar disc + warm golden radial corona + subtle horizontal anamorphic streak
    float core = exp(-r * r * 64.0);
    float innerGlow = exp(-r * 6.0) * 1.15;
    float outerHalo = exp(-r * 2.7) * 0.42;
    float anamorphicStreak = exp(-abs(p.y) * 28.0) * exp(-abs(p.x) * 2.4) * 0.52;

    // Gentle organic solar shimmer
    float angle = atan(p.y, p.x);
    float rays = 0.92 + 0.08 * sin(angle * 8.0 + uTime * 0.6) * cos(angle * 5.0 - uTime * 0.4);

    vec3 coreColor = vec3(1.0, 0.98, 0.90);
    vec3 coronaColor = vec3(1.0, 0.76, 0.36);
    vec3 streakColor = vec3(0.55, 0.84, 1.0);

    // Smoothly feather the quad boundary to zero so no rectangular edge ever appears
    float edgeMask = smoothstep(1.0, 0.32, r);
    vec3 color = (
      coreColor * core * 3.4 +
      coronaColor * (innerGlow + outerHalo) * rays * 1.25 +
      streakColor * anamorphicStreak
    ) * edgeMask;

    float alpha = clamp((core + innerGlow + outerHalo + anamorphicStreak) * edgeMask * uOpacity, 0.0, 1.0);
    gl_FragColor = vec4(color * uOpacity, alpha);

    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`
