import test from "node:test";
import assert from "node:assert/strict";
import { createCatalog, normalize } from "../src/lib/igdb.mjs";
const env = {
  IGDB_ENABLED: "true",
  TWITCH_CLIENT_ID: "client",
  TWITCH_CLIENT_SECRET: "mock-only",
};
const game = {
  id: 4,
  slug: "roblox",
  name: "Roblox",
  cover: { image_id: "a123" },
  videos: [{ name: "Trailer", video_id: "abcdefghijk" }],
};
test("disabled mode, token renewal, cache and safe output", async () => {
  let calls = 0;
  const catalog = createCatalog(async (url, options) => {
    calls++;
    if (url.includes("twitch.tv"))
      return Response.json({ access_token: "fake", expires_in: 3600 });
    if (calls === 2) return new Response(null, { status: 401 });
    assert.match(options.body, /where slug/);
    return Response.json([game]);
  });
  assert.deepEqual(await catalog({}), {});
  assert.equal(calls, 0);
  const [a, b] = await Promise.all([catalog(env), catalog(env)]);
  assert.deepEqual(a, b);
  assert.equal(a.Roblox.video, "abcdefghijk");
  assert.match(a.Roblox.cover, /a123.jpg$/);
  assert.equal(calls, 4);
  assert.deepEqual(await catalog(env), a);
  assert.equal(calls, 4);
});
test("search and paging", async () => {
  const catalog = createCatalog(async (url, options) => {
    if (url.includes("twitch.tv"))
      return Response.json({ access_token: "fake" });
    assert.match(options.body, /search "Teste"; limit 24; offset 24;/);
    return Response.json([{ ...game, name: "Teste", slug: "teste" }]);
  });
  assert.equal((await catalog(env, "Teste", 1))["Teste · #4"].title, "Teste");
});
test("reject malformed media and recover from outage", async () => {
  const item = normalize([
    {
      ...game,
      cover: { image_id: "../bad" },
      videos: [{ name: "Trailer", video_id: "//example.com" }],
    },
  ]).Roblox;
  assert.equal(item.video, null);
  assert.equal(item.cover, null);
  assert.deepEqual(
    await createCatalog(async () => {
      throw Error();
    })(env),
    {},
  );
});
test("restore saved game via numeric id only", async () => {
  const catalog = createCatalog(async (url, options) => {
    if (url.includes("twitch.tv"))
      return Response.json({ access_token: "fake" });
    assert.match(options.body, /where id = 4; limit 1;/);
    return Response.json([{ ...game, name: "Teste", slug: "teste" }]);
  });
  assert.deepEqual(await catalog(env, "", 0, "4;"), {});
  assert.equal((await catalog(env, "", 0, "4"))["Teste · #4"].title, "Teste");
});

test("upcoming releases request future dates and preserve milliseconds", async () => {
  const catalog = createCatalog(async (url, options) => {
    if (url.includes("twitch.tv")) return Response.json({ access_token: "fake", expires_in: 3600 });
    assert.match(options.body, /where first_release_date >= \d+ & cover != null; sort first_release_date asc; limit 24/);
    return Response.json([{...game,first_release_date:1900000000}]);
  }, {});
  const rows = await catalog(env, "", 0, "", true);
  assert.equal(Object.values(rows)[0].release,1900000000000);
});
