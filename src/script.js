import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/Addons.js';

import vertexShader from './shaders/vertex.glsl';
import fragmentShader from './shaders/fragment.glsl';
import texture from '../static/test.jpg';

export default class World {
  constructor(options) {
    this.canvas = options.canvas;
    this.scene = new THREE.Scene();

    this.width = this.canvas.offsetWidth;
    this.height = this.canvas.offsetHeight;

    this.renderer = new THREE.WebGLRenderer({ alpha: true });
    this.renderer.setSize(this.width, this.height);
    this.canvas.appendChild(this.renderer.domElement);

    this.camera = new THREE.PerspectiveCamera(70, this.width/this.height, 0.001, 10);
    this.camera.position.z = 1;

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);

    this.time = 0;

    this.addObject();
    this.setResize();
    this.render();
  }

  setResize() {
    addEventListener('resize', () => this.resize());
  }

  resize() {
    this.width = this.canvas.offsetWidth;
    this.height = this.canvas.offsetHeight;

    this.renderer.setSize(this.width, this.height);
    this.camera.aspect = this.width/this.height;

    this.camera.updateProjectionMatrix();
  }

  addObject() {
    this.geometry = new THREE.PlaneGeometry(1,1,50,50);
    this.material = new THREE.MeshNormalMaterial();

    this.size = 32;
    this.number = this.size * this.size;

    //Geometry
    this.geometry = new THREE.BufferGeometry();
    const position = new Float32Array(this.number * 3);
    const uvs = new Float32Array(this.number * 2);

    for(let i = 0; i < this.size; i++)
    for(let j = 0; j < this.size; j++) {
      const index = i * this.size + j;

      position[3 * index + 0] = (j / this.size) - 0.5;
      position[3 * index + 1] = (i / this.size) - 0.5;
      position[3 * index + 2] = 0

      uvs[2 * index + 0] = j / (this.size - 1);
      uvs[2 * index + 1] = i / (this.size - 1);

    }

    this.geometry.setAttribute('position', new THREE.BufferAttribute(position,3));
    this.geometry.setAttribute('uv', new THREE.BufferAttribute(uvs,2));

    //Data Texture
    const data = new Float32Array(4 * this.number);

    for(let i = 0; i < this.size; i++)
    for(let j = 0; j < this.size; j++) {
      const index = i * this.size + j;

      data[4 * index + 0] = Math.random() * 2 - 1;
      data[4 * index + 1] = Math.random() * 2 - 1;
      data[4 * index + 2] = 0;
      data[4 * index + 3] = 1;

    }

    this.dataTexture = new THREE.DataTexture(data, this.size, this.size, THREE.RGBAFormat, THREE.FloatType);
    this.dataTexture.needsUpdate = true;


    this.material = new THREE.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        // uTexture: { value: new THREE.TextureLoader().load(texture) }
        uTexture: { value: this.dataTexture }
      },
      vertexShader: vertexShader,
      fragmentShader: fragmentShader,
    });

    this.mesh = new THREE.Points(this.geometry, this.material);
    // this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.scene.add(this.mesh);
  }

  render() {
    this.time += 0.05;

    this.material.uniforms.time.value = this.time;
    this.renderer.render(this.scene, this.camera);

    requestAnimationFrame(() => this.render());
  }
}

new World({
  canvas: document.getElementById('container')
});