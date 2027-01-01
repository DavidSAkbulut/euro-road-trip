import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
const models=vm.runInNewContext(read('drive.js').match(/^const models=(\[.*\])/m)[1])
const source=read('horn.js')
const {horns,hornKinds}=vm.runInNewContext(source.slice(0,source.indexOf('// Starts a horn'))+';({horns,hornKinds})')
assert.equal(horns.length,models.length,'one horn per car')
assert.equal(new Set(horns.map(h=>h.join())).size,horns.length,'no two cars share a horn')
for(const [i,[kind,...notes]] of horns.entries()){
 assert.ok(hornKinds[kind],models[i])
 assert.ok(notes.length>=1&&notes.every(n=>n>=240&&n<=900),models[i])
 assert.equal(kind==='beep',notes.length===1,models[i])
}
console.log('horn ok')
