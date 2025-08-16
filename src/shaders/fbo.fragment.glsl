// varying vec2 vUv;

uniform sampler2D uInitialPosition;
// uniform sampler2D uInitialPosition1;
// uniform sampler2D uCurrentPosition;
uniform vec3 uMousePosition;
uniform float uProgress;
uniform float uTime;

float rand(vec2 co){
    return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  vec2 vUv = gl_FragCoord.xy / resolution.xy;
  float offset = rand(vUv);
  vec3 position = texture2D(uCurrentPosition, vUv).xyz;
  vec3 velocity = texture2D(uCurrentVelocity, vUv).xyz;

  position += velocity;




  gl_FragColor = vec4(position, 1.0);
}