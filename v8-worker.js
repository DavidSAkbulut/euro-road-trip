import {allLoops} from './v8.js'
const loops=allLoops()
postMessage(loops,loops.map(loop=>loop.data.buffer))
