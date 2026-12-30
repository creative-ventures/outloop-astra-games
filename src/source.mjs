import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {readFileSync} from 'node:fs'
const f=readFileSync('node_modules/open-anatomy-3d/models/anatomy-male.glb')
const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(f.buffer.slice(f.byteOffset,f.byteOffset+f.byteLength),'')
scene.updateMatrixWorld(true)
export default scene
