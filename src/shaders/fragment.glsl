uniform sampler2D uTexture;

varying vec2 vUv;

void main() {
    gl_FragColor = vec4( 1.,1.,1., .2 );
    // gl_FragColor = texture2D(uTexture, vUv);
}