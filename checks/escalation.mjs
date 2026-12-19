import assert from 'node:assert/strict'
import {startEscalation,minute} from '../core/events.mjs'
const d={accounts:[]}
const e={contacts:[{phone:'A'},{phone:'B'},{phone:'C'}],at:0,advance:0,status:'Open',deliveries:[]}
startEscalation(d,e,0)
assert.equal(e.deliveries.length,1)
startEscalation(d,e,minute)
assert.match(e.deliveries[1].channel,/SMS/)
startEscalation(d,e,5*minute)
assert.equal(e.deliveries.at(-1).to,'B')
const answered=structuredClone(e)
answered.status='Responded'
startEscalation(d,answered,10*minute)
assert.equal(answered.deliveries.length,3)
startEscalation(d,e,10*minute)
assert.equal(e.deliveries.at(-1).to,'C')
assert.equal(e.status,'Escalated')
console.log('PASS escalation')
