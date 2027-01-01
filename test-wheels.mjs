import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// Every car from the 911 on needs a steering wheel that turns: a named bone in the model,
// an entry in the table of wheels, or a cabin built by the game.
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const cars=read('drive.js').match(/const models=\[(.*?)\]/s)[1].split("','").length
const cockpit=read('cockpit.js'),table=cockpit.slice(cockpit.indexOf('const rims={'),cockpit.indexOf('export function rigWheel'))
const ids=text=>[...text.matchAll(/(?:^|[\s,{])(\d+):[[{]/g)].map(m=>Number(m[1]))
const rims=new Set([...ids(table),...[...table.matchAll(/rims\[(\d+)\]=/g)].map(m=>Number(m[1]))]),bare=new Set([...read('consoles.js').matchAll(/(\d+):\{[^\n]*bare:/g)].map(m=>Number(m[1])))
const bones=new Set([4,5,36]),built=new Set([...cockpit.matchAll(/if\(id===(\d+)\)\{build/g)].map(m=>Number(m[1])))
for(let id=3;id<cars;id++)assert.equal([rims,bare,bones,built].filter(set=>set.has(id)).length,1,'car '+id+' has exactly one steering wheel')
// An empty car gets a full cabin, not only a dashboard.
const cabin=read('cabin.js'),shells=new Set(ids(cabin.slice(cabin.indexOf('const shells={'),cabin.indexOf('// A door lining'))))
assert.deepEqual([...shells].sort((a,b)=>a-b),[...bare].sort((a,b)=>a-b))
// German driving: every driver sits on the left.
for(const [,x] of read('garage.js').matchAll(/eye:\[(-?[\d.]+),/g))assert.ok(Number(x)<0,'driver on the left: '+x)
for(const [,x] of table.matchAll(/\d+:\[(-?[\d.]+),/g))assert.ok(Number(x)<0,'wheel on the left: '+x)
for(const [,row] of table.matchAll(/\d+:\[([^\]]+)\]/g)){
 const [,y,,r,tilt]=row.split(',').map(Number)
 assert.ok(y>.5&&y<1.4&&r>.12&&r<.3&&tilt>=0&&tilt<1,row)
}
console.log('wheels ok')
