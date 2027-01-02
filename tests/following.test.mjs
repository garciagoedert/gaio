import test from "node:test";
import assert from "node:assert/strict";
import {followedStreams} from "../src/lib/twitch.mjs";
test("only requested Twitch logins can trigger a live alert", async()=>{
 const streams=await followedStreams({TWITCH_CLIENT_ID:"demo",TWITCH_CLIENT_SECRET:"mock"},["Foo","foo","bad&filter","bar"],async url=>{
 if(url.includes("oauth2"))return Response.json({access_token:"mock",expires_in:3600});
 assert.deepEqual(new URL(url).searchParams.getAll("user_login"),["foo","bar"]);
 return Response.json({data:[{id:"fake1",user_login:"foo"},{id:"fake2",user_login:"other"}]});
 });
 assert.deepEqual(streams.map(s=>s.login),["foo"]);
});
