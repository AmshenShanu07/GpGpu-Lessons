varying vec2 vUv;

uniform sampler2D uTexture;


void main() {
  vec4 position = texture2D(uTexture, vUv);

  position.xy += normalize(position.xy - vec2(1,1)) * 0.01;

  gl_FragColor = position;
}