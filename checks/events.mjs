import assert from 'node:assert/strict'
import {profile,tick,minute} from '../core/events.mjs'
const p=profile('owner','Demo Patient','Self','F-1')
p.check='08:00'
p.due=Date.now()
const state={profiles:[p],events:[],messages:[]}
tick(state,p.due+59*minute)
assert.equal(state.events.length,0)
const now=p.due+60*minute
tick(state,now)
assert.equal(state.events.length,1)
assert.equal(state.events[0].trigger,'Missed check-in')
tick(state,now)
assert.equal(state.events.length,1)
console.log('PASS events')
