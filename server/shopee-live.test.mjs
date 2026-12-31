import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { Readable } from "node:stream";
import { shopeeLive } from "./shopee-live.ts";
import { liveEndpoints } from "../src/common/constant/shopee-livestream.ts";
import { encodeRequest } from "../src/common/util/shopee-live-request.ts";
import { example, createMock } from "../src/service/marketplace/shopee/live-review.service.ts";

test("all documented operations have working mock handlers and valid example inputs", () => {
  const mock = createMock();
  assert.equal(new Set(liveEndpoints.map(e => e.name)).size,25);
  for (const endpoint of liveEndpoints) {
    JSON.parse(encodeRequest(endpoint,example));
    assert.ok(mock(endpoint.name,example));
  }
});

test("int64, pagination and required fields", () => {
  const endpoint = liveEndpoints.find(e=>e.name==="get_item_list");
  const session_id="9223372036854775807";
  assert.equal(encodeRequest(endpoint,{...example,session_id}), '{"session_id":9223372036854775807,"offset":0,"page_size":20}');
  for (const patch of [{session_id:""},{session_id:"9223372036854775808"},{page_size:"101"},{offset:"-1"}]) {
    assert.throws(()=>encodeRequest(endpoint,{...example,...patch}));
  }
});

test("local gateway signs user calls, preserves IDs, filters stream secrets and blocks writes by default", async t=>{
  let middleware;
  const env={SHOPEE_PARTNER_ID:"123",SHOPEE_USER_ID:"987",SHOPEE_PARTNER_KEY:"unit",SHOPEE_ACCESS_TOKEN:"token"};
  shopeeLive(env).configureServer({middlewares:{use:(_,fn)=>{middleware=fn}}});
  const send=async (name,values)=>{
    const req=Readable.from([Buffer.from(JSON.stringify(values))]);
    Object.assign(req,{url:"/"+name,method:"POST",headers:{host:"localhost:5173",origin:"http://localhost:5173","x-live-review":"1","x-live-env":"test"},socket:{remoteAddress:"127.0.0.1"}});
    let result;
    await middleware(req,{setHeader(){},end(value){result=JSON.parse(value)}});
    return result;
  };
  const fn=t.mock.method(globalThis,"fetch",async()=>new Response('{"response":{"session_id":9223372036854775807,"push_key":"sensitive"}}'));
  assert.equal((await send("end_session",example)).error,"local_error");
  assert.equal(fn.mock.calls.length,0);
  const result=await send("get_session_detail",example);
  assert.equal(result.response.session_id,"9223372036854775807");
  assert.equal(result.response.push_key,"***");
  const [url,options]=fn.mock.calls[0].arguments;
  assert.equal(options.method,"GET");
  assert.equal(url.searchParams.get("user_id"),"987");
  assert.equal(url.searchParams.get("sign"),createHmac("sha256","unit").update("123"+url.pathname+url.searchParams.get("timestamp")+"token987").digest("hex"));
  env.SHOPEE_ALLOW_WRITE="true";
  await send("post_comment",{session_id:"9223372036854775807",content:"Xin chào"});
  assert.equal(fn.mock.calls[1].arguments[1].body,'{"session_id":9223372036854775807,"content":"Xin chào"}');
});