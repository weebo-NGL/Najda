import assert from 'node:assert/strict'
import {profile,visible,conflicts,freshCodes} from '../core/events.mjs'
const p=profile('owner','Demo Patient','Self','F-1')
p.allergies='Penicillin'
p.medicines='Demo-A and Demo-B'
p.policy.allergies=2
assert.equal(conflicts(p).length,1)
assert(!JSON.stringify(visible(p,0)).includes('Penicillin'))
assert(!visible(p,0).medicines)
assert.equal(visible(p,1).medicines,p.medicines)
assert.equal(visible(p,2).allergies,p.allergies)
assert(freshCodes().token.length>=32)
console.log('PASS privacy')
