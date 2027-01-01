import {allLoops} from './ambience.js'
const loops=allLoops()
postMessage(loops,Object.values(loops).flatMap(loop=>loop.channels.map(c=>c.buffer)))
