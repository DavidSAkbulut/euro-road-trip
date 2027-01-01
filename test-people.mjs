import assert from 'node:assert/strict'
import {existsSync,readFileSync,statSync} from 'node:fs'

// Five drivers, three men and two women. Each has a model, a portrait and a credit.
const at=name=>new URL(name,import.meta.url),read=name=>readFileSync(at(name),'utf8')
const source=read('people.js'),block=source.slice(source.indexOf('export const people=['),source.indexOf('\n]'))
const ids=[...block.matchAll(/\bid:'(\w+)'/g)].map(m=>m[1])
assert.deepEqual([...ids].sort(),['adam','carla','claudia','dennis','officer'])
assert.equal(ids[0],'adam','the default driver comes first')
for(const id of ids){
 for(const type of ['glb','webp'])assert.ok(existsSync(at('assets/people/'+id+'.'+type)),id+'.'+type)
 assert.ok(statSync(at('assets/people/'+id+'.glb')).size<2_000_000,id+' stays small enough for a phone')
 assert.equal(readFileSync(at('assets/people/'+id+'.glb')).toString('latin1',0,4),'glTF')
}
for(const author of ['Sunny','PropShop','Renderpeople'])assert.ok(read('CREDITS.md').includes(author),author+' is credited')
// The picker sits on the start screen; the cars in the garage stay empty.
assert.ok(read('index.html').includes('id="drivers"'))
assert.ok(!/driverSeat/.test(read('showroom.js')))
console.log('people ok')
