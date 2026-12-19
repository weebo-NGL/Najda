import assert from 'node:assert/strict'
import {rank} from '../core/events.mjs'
const hospitals=[
 {id:'A',services:['General'],minutes:4,beds:6},
 {id:'B',services:['Trauma'],minutes:12,beds:2}
]
const first=rank(hospitals,'Trauma')[0]
assert.equal(first.id,'B')
assert.equal(first.score,64)
hospitals[1].beds=0
assert.equal(rank(hospitals,'Trauma')[0].id,'A')
console.log('PASS hospitals')
