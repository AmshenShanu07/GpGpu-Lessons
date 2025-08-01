import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/Addons.js';

import vertexShader from './shaders/vertex.glsl';
import fragmentShader from './shaders/fragment.glsl';
import fboVertexShader from './shaders/fbo.vertex.glsl';
import fboFragmentShader from './shaders/fbo.fragment.glsl';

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

    this.setupFbo();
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

  setupFbo() {
    this.size = 32;
    this.number = this.size * this.size;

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


    this.sceneFbo = new THREE.Scene();
    this.cameraFbo = new THREE.OrthographicCamera(-1, 1, 1, -1, -2, 2);
    this.cameraFbo.position.z = 1;
    this.cameraFbo.lookAt(new THREE.Vector3(0,0,0));

    this.fboPlane = new THREE.PlaneGeometry(2,2,2,2);
    this.fboMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTexture: { value: this.dataTexture },
        time: { value: this.time }
      },
      vertexShader: fboVertexShader,
      fragmentShader: fboFragmentShader
    });

    this.fboMesh = new THREE.Mesh(this.fboPlane, this.fboMaterial);
    this.sceneFbo.add(this.fboMesh)

    this.renderTarget = new THREE.WebGLRenderTarget(
      this.size, this.size,
      {
        minFilter: THREE.NearestFilter,
        maxilter: THREE.NearestFilter,
        format: THREE.RGBAFormat,
        type: THREE.FloatType
      }
    )
    
    this.renderTarget1 = new THREE.WebGLRenderTarget(
      this.size, this.size,
      {
        minFilter: THREE.NearestFilter,
        maxilter: THREE.NearestFilter,
        format: THREE.RGBAFormat,
        type: THREE.FloatType
      }
    )
  }

  addObject() {
    this.geometry = new THREE.PlaneGeometry(1,1,50,50);
    this.material = new THREE.MeshNormalMaterial();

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

    this.renderer.setRenderTarget(this.renderTarget);
    this.renderer.render(this.sceneFbo, this.cameraFbo);
    this.renderer.setRenderTarget(null);

    this.renderer.render(this.scene, this.camera);

    let temp = this.renderTarget;
    this.renderTarget = this.renderTarget1;
    this.renderTarget1 = temp

    this.material.uniforms.uTexture.value = this.renderTarget.texture;
    this.fboMaterial.uniforms.uTexture.value = this.renderTarget1.texture


    requestAnimationFrame(() => this.render());
  }
}

new World({
  canvas: document.getElementById('container')
});