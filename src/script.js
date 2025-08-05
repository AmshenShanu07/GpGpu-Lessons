import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/Addons.js';

import vertexShader from './shaders/vertex.glsl';
import fragmentShader from './shaders/fragment.glsl';
import fboVertexShader from './shaders/fbo.vertex.glsl';
import fboFragmentShader from './shaders/fbo.fragment.glsl';

import t1 from '../static/logo.png';
import t2 from '../static/super.png';
import GUI from 'lil-gui';


function lerp(a, b, n) {
  return (1-n) * a + n *b
}


const loadImage = path => {
  return new Promise((resolve, reject) => {
    const img = new Image();

    img.src = path;

    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
  })
}


export default class World {

  constructor(options) {
    this.size = 1024;
    this.number = this.size * this.size;
    this.canvas = options.canvas;
    this.scene = new THREE.Scene();

    this.width = this.canvas.offsetWidth;
    this.height = this.canvas.offsetHeight;
 
    this.renderer = new THREE.WebGLRenderer({ alpha: true });
    this.renderer.setSize(this.width, this.height);
    this.renderer.setClearColor(0x222222, 1);
    this.canvas.appendChild(this.renderer.domElement);

    this.camera = new THREE.PerspectiveCamera(70, this.width/this.height, 0.001, 10);
    this.camera.position.z = 1.5;

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);

    this.time = 0;
    this.setupDebugger();
    Promise.all(
      [this.getPixelDataFromImage(t1), this.getPixelDataFromImage(t2)]
    ).then((data) => {
      // this.textureOne = data[0];
      // this.textureTwo = data[1];
      this.textureOne = this.getPixelDataFromSphere();
      this.textureTwo = this.getPixelDataFromSphere();

      this.setupFbo();  
      this.setupRaycast();
      this.addObject();
      this.setResize();
      this.render();
    });
  }

  setupDebugger() {
    this.settings = {
      progress: 0
    }

    this.gui = new GUI();
    this.gui.add(this.settings, 'progress', 0, 1, 0.01).onChange(v => {
      this.fboMaterial.uniforms.uProgress.value = v
    })


    this.debugPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1,1),
      new THREE.MeshBasicMaterial()
    )

    this.debugPlane.position.set(-1.45,0.8,-1)

    // this.scene.add(this.debugPlane);
  }

  getPixelDataFromSphere(){
    const data = new Float32Array( 4 * this.number);

    for(let i = 0; i < this.size; i ++) {
      for(let j = 0; j < this.size; j ++) {
        const index = i * this.size +j;
        let theta = Math.random() * Math.PI * 2;
        let phi = Math.acos(Math.random() * 2 -1);

        let x = Math.sin(phi) * Math.cos(theta);
        let y = Math.sin(phi) * Math.sin(theta);
        let z = Math.cos(phi);

        data[4 * index + 0] = x;
        data[4 * index + 1] = y;
        data[4 * index + 2] = z;
        data[4 * index + 3] = (Math.random() - 0.5) * 0.01;

      }
    }

    const dataTexture = new THREE.DataTexture(
      data, 
      this.size, 
      this.size,
      THREE.RGBAFormat, 
      THREE.FloatType
    )
    dataTexture.needsUpdate = true;

    return dataTexture
  }

  async getPixelDataFromImage(url) {
    let img = await loadImage(url);

    let width = 200;

    let canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = width;
    let ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0,0, width, width);
    let imgData = ctx.getImageData(0,0, width, width).data;
    let pixels = [];

    for(let i = 0; i < imgData.length; i+=4) {
      let x = (i/4) % width;
      let y = Math.floor((i/4) /width);
      
      if(imgData[i] < 5) {
        pixels.push({
          x: x / width - 0.5,
          y: 0.5 - y / width
        })
      }
    }
    
    const data = new Float32Array( 4 * this.number );

    for(let i = 0; i < this.size; i++) {
      for(let j = 0; j < this.size; j++) {
        const index = i * this.size + j;
        let randomPixel = pixels[Math.floor(Math.random() * pixels.length)];

        if(Math.random() > 0.9) {
          randomPixel = {
            x: 3 * (Math.random() - 0.5),
            y: 3 * (Math.random() - 0.5),
          }
        }

        data[ 4 * index + 0] = randomPixel.x + (Math.random() - 0.5) * 0.01;
        data[ 4 * index + 1] = randomPixel.y + (Math.random() - 0.5) * 0.01;
        data[ 4 * index + 2] = (Math.random() - 0.5) * 0.01;
        data[ 4 * index + 3] = (Math.random() - 0.5) * 0.01;

      }
    }

    const dataTexture = new THREE.DataTexture(
      data, 
      this.size, 
      this.size, 
      THREE.RGBAFormat, 
      THREE.FloatType
    );
    dataTexture.needsUpdate = true;

    return dataTexture;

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

  setupRaycast() {
    this.ray = new THREE.Raycaster();
    this.rayPoint = new THREE.Vector2();

    const dummy = new THREE.Mesh(
      new THREE.SphereGeometry(0.025, 5,5),
      new THREE.MeshNormalMaterial()
    )

    const plane = new THREE.Mesh(
      new THREE.SphereGeometry(1,30, 30),
      new THREE.MeshBasicMaterial()
    );

    this.scene.add(dummy);

    addEventListener('mousemove', (event) => {
      this.rayPoint.x = (event.clientX /innerWidth) * 2 - 1;
      this.rayPoint.y = - (event.clientY /innerHeight) * 2 + 1;
      this.ray.setFromCamera(this.rayPoint, this.camera);

      const intersect = this.ray.intersectObjects([plane]);

      if(intersect.length > 0) {
        dummy.position.copy(intersect[0].point);
        this.fboMaterial.uniforms.uMousePosition.value = intersect[0].point
      }

    })
  }

  setupFbo() {
    
     //Data Texture
    const data = new Float32Array(4 * this.number);

    for(let i = 0; i < this.size; i++)
    for(let j = 0; j < this.size; j++) {
      const index = i * this.size + j;

      data[4 * index + 0] = lerp( -0.5, 0.5, j / (this.size - 1));
      data[4 * index + 1] = lerp( -0.5, 0.5, i / (this.size - 1));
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
        uInitialPosition: { value: this.textureOne },
        uInitialPosition1: { value: this.textureTwo },
        uCurrentPosition: { value: this.textureOne },
        uProgress: { value: 0 },
        uMousePosition: { value: new THREE.Vector3(0) },
        uTime: { value: 0 }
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
        magFilter: THREE.NearestFilter,
        format: THREE.RGBAFormat,
        type: THREE.FloatType
      }
    )
    
    this.renderTarget1 = new THREE.WebGLRenderTarget(
      this.size, this.size,
      {
        minFilter: THREE.NearestFilter,
        magFilter: THREE.NearestFilter,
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
      depthWrite: false,
      depthTest: false, 
      transparent: true,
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
    this.fboMaterial.uniforms.uCurrentPosition.value = this.renderTarget1.texture
    this.fboMaterial.uniforms.uTime.value = this.time;

    this.debugPlane.material.map = this.renderTarget1.texture;
    this.debugPlane.material.needsUpdate = true;


    requestAnimationFrame(() => this.render());
  }
}

new World({
  canvas: document.getElementById('container')
});