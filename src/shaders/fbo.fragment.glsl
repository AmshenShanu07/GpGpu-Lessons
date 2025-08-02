varying vec2 vUv;

uniform sampler2D uInitialPosition;
uniform sampler2D uCurrentPosition;
uniform vec3 uMousePosition;


void main() {
  vec2 position = texture2D(uCurrentPosition, vUv).xy;
  vec2 initialPos = texture2D(uInitialPosition, vUv).xy;

  vec2 force = initialPos - uMousePosition.xy;
  float len = length(force);
  float forceFactor = 1.0 / max(1.0, len * 0.5);

  vec2 targetPos = initialPos + normalize(force) * forceFactor * 0.1;

  position.xy += (targetPos - position) * 0.1;

  gl_FragColor = vec4(position, 0.0, 1.0);
}