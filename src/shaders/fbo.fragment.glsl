varying vec2 vUv;

uniform sampler2D uInitialPosition;
uniform sampler2D uInitialPosition1;
uniform sampler2D uCurrentPosition;
uniform vec3 uMousePosition;
uniform float uProgress;
uniform float uTime;

float rand(vec2 co){
    return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  float offset = rand(vUv);
  vec2 position = texture2D(uCurrentPosition, vUv).xy;
  vec2 initialPos = texture2D(uInitialPosition, vUv).xy;
  vec2 initialPos1 = texture2D(uInitialPosition1, vUv).xy;

  vec2 velocity = texture2D(uCurrentPosition, vUv).zw;
  velocity *= 0.98; //friction

  vec2 finalInitialPos = mix(initialPos, initialPos1, uProgress);

  //particle attraction
  vec2 direction = normalize(finalInitialPos - position);
  float dist = length(finalInitialPos - position);

  if( dist > 0.01) {
    velocity += direction * 0.0001;
  }

  //mouse repel
  float mouseDistance = distance(position, uMousePosition.xy);
  float maxDistance = 0.1;
  if( mouseDistance < maxDistance) {
    vec2 direction = normalize(position - uMousePosition.xy);
    velocity += direction * (1.0 - mouseDistance/maxDistance) * 0.001;
  }


  float lifespan = 10.0;
  float age = mod(uTime + lifespan * offset, lifespan);

  if(age < 0.1) {
    velocity = vec2(0.0, 0.001);
    position.xy = finalInitialPos;

  }

  
  position.xy += velocity;

  gl_FragColor = vec4(position, velocity);
}