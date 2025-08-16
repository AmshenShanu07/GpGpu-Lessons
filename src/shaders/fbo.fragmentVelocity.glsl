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
  vec3 initialPos = texture2D(uInitialPosition, vUv).xyz;
  vec3 velocity = texture2D(uCurrentVelocity, vUv).xyz;

  velocity *= 0.9; //friction


  //particle attraction
  vec3 direction = normalize(initialPos - position);
  float dist = length(initialPos - position);
  if( dist > 0.01) {
    velocity += direction * 0.001;
  }

  // //mouse repel
  float mouseDistance = distance(position, uMousePosition);
  float maxDistance = 0.2;
  if( mouseDistance < maxDistance) {
    vec3 direction = normalize(position - uMousePosition);
    velocity += direction * (1.0 - mouseDistance/maxDistance) * 0.01;
  }

  gl_FragColor = vec4(velocity, 1.0);
}