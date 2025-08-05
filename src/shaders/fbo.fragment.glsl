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
  vec3 position = texture2D(uCurrentPosition, vUv).xyz;
  vec3 initialPos = texture2D(uInitialPosition, vUv).xyz;
  vec3 initialPos1 = texture2D(uInitialPosition1, vUv).xyz;

  vec2 velocity = texture2D(uCurrentPosition, vUv).zw;
  velocity *= 0.98; //friction

  vec3 finalInitialPos = mix(initialPos, initialPos1, uProgress);

  //particle attraction
  vec3 direction = normalize(finalInitialPos - position);
  float dist = length(finalInitialPos - position);

  if( dist > 0.01) {
    position += direction * 0.001;
  }

  // //mouse repel
  float mouseDistance = distance(position, uMousePosition);
  float maxDistance = 0.1;
  if( mouseDistance < maxDistance) {
    vec3 direction = normalize(position - uMousePosition);
    position += direction * (1.0 - mouseDistance/maxDistance) * 0.01;
  }


  float lifespan = 10.0;
  float age = mod(uTime + lifespan * offset, lifespan);

  if(age < 0.1) {
    // velocity = vec2(0.0, 0.001);
    position = finalInitialPos;

  }

  
  // position.xy += velocity;

  gl_FragColor = vec4(position, 1.0);
}