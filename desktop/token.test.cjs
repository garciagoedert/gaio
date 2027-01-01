const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const {AccessToken} = require("livekit-server-sdk");
const source = fs.readFileSync(__dirname+"/../src/app/api/livekit/token/route.js","utf8")
  .replace(/^import .*$/gm,"").replace("export async function POST","async function POST");
const room = "11111111-1111-1111-1111-111111111111";
function request({member=false,owner=false,channel=true,auth=true,id=room,valid=true}={}){
  const tables = {channels:channel?{server_id:"community"}:null,members:member?{}:null,servers:owner?{}:null,profiles:{display_name:"Teste"}};
  const db = {auth:{getUser:async()=>({data:{user:valid?{id:"real"}:null}})},
    from:table=>({select(){return this},eq(){return this},in(){return this},maybeSingle(){return {data:tables[table]}}})};
  const post=vm.runInNewContext(source+"\nPOST",{NextResponse:Response,AccessToken,createClient:()=>db,
    process:{env:{LIVEKIT_API_KEY:"mock",LIVEKIT_API_SECRET:"x".repeat(40),NEXT_PUBLIC_LIVEKIT_URL:"wss://example.invalid"}}});
  return post({headers:new Headers(auth?{authorization:"Bearer mock"}:{}),json:async()=>({room:id,identity:"fake",name:"fake"})});
}
for(const [label,input,status] of [["sem sessão",{auth:false},401],["sessão inválida",{valid:false},401],["canal local",{id:"demo"},400],["fora da comunidade",{},403],["sem canal de voz",{channel:false},403]]){
 test(label,async()=>assert.equal((await request(input)).status,status));
}
for(const role of ["owner","member"])test(role+" usa identidade autenticada",async()=>{
  const res=await request({[role]:true});
  assert.equal(res.status,200);
  const {token}=await res.json();
  const claims=JSON.parse(Buffer.from(token.split(".")[1],"base64url"));
  assert.equal(claims.sub,"real");
  assert.equal(claims.name,"Teste");
  assert.equal(claims.video.room,"gaio-"+room);
});
