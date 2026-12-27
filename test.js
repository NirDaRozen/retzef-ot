import handler from './api/referrals.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import write from 'write-excel-file/universal-single-thread'
import {unzipSync} from 'fflate'
test('reject unauthenticated access and unconfigured intake',async()=>{
for(const [method,headers,expected] of [['GET',{},401],['POST',{},415],['POST',{'content-type':'application/json','x-intake-secret':'bad'},403]]){
let res={setHeader(){},status(s){this.s=s;return this},json(){}}
await handler({method,headers},res);assert.equal(res.s,expected)
}})
test('Excel contains Hebrew and no formulas',async()=>{
const b=await write([[{value:'הפניות'},{value:'=10+1'}]],{rightToLeft:true}).toBlob()
const content=Object.values(unzipSync(new Uint8Array(await b.arrayBuffer()))).map(x=>new TextDecoder().decode(x)).join('')
assert.ok(content.includes('הפניות')&&!content.includes('<f>'))
})
