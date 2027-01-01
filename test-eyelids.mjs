import assert from 'node:assert/strict'
import {createGaze} from './eyelids.js'

const seen=[];let now
const gaze=createGaze((dark,lids)=>{now={dark,lids}})
const run=(outside,seconds)=>{const list=[];for(let s=0;s<seconds;s+=1/60){const boom=gaze(1/60,outside);list.push({boom,...now})}return list}
assert.deepEqual(run(true,.5).at(-1),{boom:1,dark:0,lids:1},'nothing happens while driving outside')
const enter=run(false,2)
// The camera stays well behind the car until the picture is black, then sits in the seat.
for(const f of enter)assert.ok(f.boom===0||f.boom>.5,'never inside the bodywork: '+f.boom)
const jump=enter.findIndex(f=>f.boom===0)
assert.ok(enter[jump-1].dark>.95&&enter[jump].lids<.01,'the jump happens in the dark')
for(let i=jump+1;i<enter.length;i++)assert.ok(enter[i].lids>=enter[i-1].lids,'the lids only open')
assert.deepEqual(enter.at(-1),{boom:0,dark:0,lids:1})
assert.ok(enter.findIndex(f=>f.boom===0&&f.lids===1)/60<.8,'it does not keep the player waiting')
const leave=run(true,2),out=leave.findIndex(f=>f.boom>0)
for(const f of leave)assert.ok(f.boom===0||f.boom>.5)
assert.ok(leave[out-1].dark>.95&&leave.at(-1).boom===1&&leave.at(-1).dark===0)
// Changing one's mind halfway still ends in a clear picture.
run(false,.1);assert.deepEqual(run(true,2).at(-1),{boom:1,dark:0,lids:1})
console.log('eyelids ok')
