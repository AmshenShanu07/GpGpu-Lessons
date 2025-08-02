varying vec2 vUv;

uniform sampler2D uInitialPosition;
uniform sampler2D uInitialPosition1;
uniform sampler2D uCurrentPosition;
uniform vec3 uMousePosition;
uniform float uProgress;

void main() {
  vec2 position = texture2D(uCurrentPosition, vUv).xy;
  vec2 initialPos = texture2D(uInitialPosition, vUv).xy;
  vec2 initialPos1 = texture2D(uInitialPosition1, vUv).xy;

  vec2 finalInitialPos = mix(initialPos, initialPos1, uProgress);



  vec2 force = finalInitialPos - uMousePosition.xy;
  float len = length(force);
  float forceFactor = 1.0 / max(1.0, len * 5.0);

  vec2 targetPos = finalInitialPos + normalize(force) * forceFactor * 0.15;

  position.xy += (targetPos - position) * 0.1;

  gl_FragColor = vec4(position, 0.0, 1.0);
}