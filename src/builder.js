import * as T from 'three'
import {city,planet} from './terrain.js'
import {atoms} from './molecules.js'
import {cells} from './scales.js'
import {cosmos} from './cosmos.js'

export function buildScale(env,index){
  const base=new T.Scene(),dynamic=new T.Group()
  const make=[atoms,cells,null,city,planet,cosmos,cosmos][index]
  make(env,base,dynamic,index)
  return {base,dynamic}
}
