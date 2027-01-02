const test=require('node:test')
const assert=require('node:assert/strict')
const {createReader,detect,manifest}=require('./activity.cjs')
test('no access until enabled',async()=>{
 let count=0
 const read=createReader(()=>count++,()=>count++)
 assert.deepEqual(await read({}),{game:null,track:'',errors:[]})
 assert.equal(count,0)
})
test('catalog, unknown processes and custom mac app',async()=>{
 const games={games:true}
 assert.equal(await detect(['/bin/private'],games),null)
 assert.equal((await detect(['C:\\Riot\\VALORANT-Win64-Shipping.exe'],games)).name,'VALORANT')
 assert.equal((await detect(['/Applications/X.app/Contents/MacOS/start'],{...games,custom:[{file:'/Applications/X.app',name:'Teste'}]})).name,'Teste')
})
test('Steam only matches game folder in running process',async()=>{
 const data='"name" "Example" "installdir" "Game"'
 assert.equal(manifest(data,'Other'),undefined)
 for (const root of ['C:/Steam','/Library/Steam']) {
   const entry=await detect([root+'/steamapps/common/Game/bin/app.exe'],{steam:true},async(d,f)=>manifest(data,f))
   assert.deepEqual(entry,{name:'Example',source:'Steam'})
 }
})
test('game clock survives refresh, both activities clear when stopped',async()=>{
 let active=true
 const read=createReader(async()=>active?['cs2.exe']:[],async()=>active?'Song — Artist':'')
 const p={games:true,spotify:true}
 const a=await read(p)
 assert.equal(a.track,'Song — Artist')
 assert.equal((await read(p)).game.since,a.game.since)
 active=false
 assert.deepEqual(await read(p),{game:null,track:'',errors:[]})
})
test('Spotify denial does not expose local data or block detection',async()=>{
 const result=await createReader(async()=>['dota2'],async()=>{throw Error('private')})({games:true,spotify:true})
 assert.deepEqual(result.errors,['spotify'])
 assert.equal(result.game.name,'Dota 2')
 assert(!JSON.stringify(result).includes('private'))
})
