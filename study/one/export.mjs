import {asPairs,oneCheck} from '../../src/one.mjs'
import {readFileSync} from 'node:fs'
const cases=JSON.parse(readFileSync(new URL('cases.json',import.meta.url)))
console.log(JSON.stringify(cases.map(s=>{
  const {values,pick}=oneCheck(asPairs(s.sheet),s.flags,s.bounds,s.cost)
  return [values,pick]
})))
