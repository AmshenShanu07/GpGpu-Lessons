import * as THREE from 'three';
import { DRACOLoader, GLTFLoader, MeshSurfaceSampler, OrbitControls } from 'three/examples/jsm/Addons.js';

import vertexShader from './shaders/vertex.glsl';
import fragmentShader from './shaders/fragment.glsl';
import fboFragmentPositionShader from './shaders/fbo.fragment.glsl';
import fboFragmentVelocityShader from './shaders/fbo.fragmentVelocity.glsl';

import { GPUComputationRenderer } from 'three/examples/jsm/misc/GPUComputationRenderer.js';

import GUI from 'lil-gui';
import gsap from 'gsap';


export default class World {

  constructor(options) {
    this.size = 1024;
    this.number = this.size * this.size;
    this.canvas = options.canvas;
    this.scene = new THREE.Scene();
    this.modelIndex = 0;
    this.samplers = [];

    this.width = this.canvas.offsetWidth;
    this.height = this.canvas.offsetHeight;
 
    this.renderer = new THREE.WebGLRenderer({ alpha: true });
    this.renderer.setSize(this.width, this.height);
    this.renderer.setClearColor(0x222222, 1);
    this.canvas.appendChild(this.renderer.domElement);

    this.camera = new THREE.PerspectiveCamera(70, this.width/this.height, 0.001, 10);
    this.camera.position.set(0,0,2);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);

    this.time = 0;
    this.setupDebugger();
    this.gltfLoader = new GLTFLoader()
    const dracoLoader = new DRACOLoader();

    dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
    this.gltfLoader.setDRACOLoader(dracoLoader);

    Promise.all(
      [this.gltfLoader.loadAsync('/models.glb')]
    ).then(([data]) => {
      this.loadSamplers(data.scene.children);

      this.textureOne = this.getPixelDataFromSphere();
      this.textureTwo = this.getPixelDataFromSphere();
      
      this.initGpgpu();
      this.addObject();
      this.setResize();
      this.setupRaycast();
      this.render();
    });
  }

  loadSamplers(models) {
    const material = new THREE.MeshBasicMaterial();
    models.forEach(model => {
      const mesh = model;
      mesh.geometry.scale(0.25, 0.25, 0.25);
      mesh.material = material;

      const sampler = new MeshSurfaceSampler(mesh).build();
      const texture = this.getPixelDataFromModel(sampler);

      this.samplers.push({ texture, mesh});
    })
  }

  setupDebugger() {
    this.settings = {
      progress: 0,
      button: () => {
        
        
        this.modelIndex += 1;
        if(this.modelIndex > 3) {
          this.modelIndex = 0;
        }

        
        gsap.to(this.velocityUniform.uProgress, { 
          value: 1, 
          duration: 0.5,
          onComplete: () => {
            this.mouseObj = this.samplers[this.modelIndex].mesh;
            this.velocityUniform.uInitialPosition.value = this.velocityUniform.uInitialPosition1.value
            this.velocityUniform.uInitialPosition1.value = this.samplers[this.modelIndex].texture;
            this.velocityUniform.uProgress.value = 0;
          }
        });
      }
    }

    this.gui = new GUI();
    // this.gui.add(this.settings, 'progress', 0, 1, 0.01).onChange(v => {
    //   this.positionUniform.uProgress.value = v;
    //   this.velocityUniform.uProgress.value = v;
    // })

    this.gui.add(this.settings,'button').name("Click")


  }

  getVelocityDataFromSphere(){
    const data = new Float32Array( 4 * this.number);

    for(let i = 0; i < this.size; i ++) {
      for(let j = 0; j < this.size; j ++) {
        const index = i * this.size +j;

        // let theta = Math.random() * Math.PI * 2;
        // let phi = Math.acos(Math.random() * 2 -1);
        // let x = Math.sin(phi) * Math.cos(theta);
        // let y = Math.sin(phi) * Math.sin(theta);
        // let z = Math.cos(phi);

        data[4 * index + 0] = 0;
        data[4 * index + 1] = 0;
        data[4 * index + 2] = 0;
        data[4 * index + 3] = 0;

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
  
  getPixelDataFromModel(sampler){
    const data = new Float32Array( 4 * this.number);
    const _position = new THREE.Vector3();

    for(let i = 0; i < this.size; i ++) {
      for(let j = 0; j < this.size; j ++) {
        const index = i * this.size +j;
        sampler.sample(_position);

        data[4 * index + 0] = _position.x;
        data[4 * index + 1] = _position.y;
        data[4 * index + 2] = _position.z;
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


    this.mouseObj = new THREE.Mesh(
      this.samplers[this.modelIndex].mesh.geometry,
      new THREE.MeshBasicMaterial()
    );

    // this.scene.add(dummy);

    addEventListener('mousemove', (event) => {
      this.rayPoint.x = (event.clientX /innerWidth) * 2 - 1;
      this.rayPoint.y = - (event.clientY /innerHeight) * 2 + 1;
      this.ray.setFromCamera(this.rayPoint, this.camera);
      const intersect = this.ray.intersectObjects([this.mouseObj]);
      
      if(intersect.length > 0) {
        // dummy.position.copy(intersect[0].point);
        // this.fboMaterial.uniforms.uMousePosition.value = intersect[0].point
        this.velocityUniform.uMousePosition.value = intersect[0].point;
        this.positionUniform.uMousePosition.value = intersect[0].point;
      }

    })
  }

  initGpgpu() {
    this.gpgpu = new GPUComputationRenderer(this.size, this.size, this.renderer);
    this.pointOnSphere = this.samplers[this.modelIndex].texture;

    this.positionVar = this.gpgpu.addVariable('uCurrentPosition',fboFragmentPositionShader, this.pointOnSphere);
    this.velocityVar = this.gpgpu.addVariable('uCurrentVelocity',fboFragmentVelocityShader, this.getVelocityDataFromSphere());

    this.gpgpu.setVariableDependencies(this.positionVar, [ this.positionVar, this.velocityVar ]);
    this.gpgpu.setVariableDependencies(this.velocityVar, [ this.positionVar, this.velocityVar ]);

    this.positionUniform = this.positionVar.material.uniforms;
    this.velocityUniform = this.velocityVar.material.uniforms;

    this.positionUniform.uTime = { value: 0 };
    this.positionUniform.uMousePosition = { value: new THREE.Vector3(0,0,0) };
    this.positionUniform.uInitialPosition = { value: this.pointOnSphere };
    this.positionUniform.uInitialPosition1 = { value: this.getPixelDataFromSphere() };
    this.positionUniform.uProgress = { value: 0 };
    
    this.velocityUniform.uTime = { value: 0 };
    this.velocityUniform.uMousePosition = { value: new THREE.Vector3(0,0,0) };
    this.velocityUniform.uInitialPosition = { value: this.pointOnSphere };
    this.velocityUniform.uInitialPosition1 = { value: this.samplers[this.modelIndex + 1].texture };
    this.velocityUniform.uProgress = { value: 0 };

    this.gpgpu.init();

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

    this.renderer.render(this.scene, this.camera);

    this.gpgpu.compute()

    this.material.uniforms.uTexture.value = this.gpgpu.getCurrentRenderTarget(this.positionVar).texture;

    this.positionUniform.uTime.value = this.time;
    // this.velocityUniform.uTime.value = this.time;

    // this.debugPlane.material.map = this.gpgpu.getCurrentRenderTarget(this.velocityVar).texture;
    // this.debugPlane.material.needsUpdate = true;


    requestAnimationFrame(() => this.render());
  }
}

new World({
  canvas: document.getElementById('container')
});