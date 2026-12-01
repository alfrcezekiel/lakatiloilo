// @vitest-environment node
import { createServer, type IncomingHttpHeaders, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { http, passthrough } from "msw";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ADMIN_COOKIE } from "./admin-cookie";
import { server as pretendBackend } from "../../test/mocks/server";

// The staging pass (x-vercel-protection-bypass) never follows a redirect to
// another site (2026-12-01, found while reading the npm audit). Two small
// servers on this computer: the "backend" redirects, the other one records
// what it was sent. The website's SERVER calls it, so this runs in Node.
const PASS = "pretend-staging-pass";
let backend: Server;
let elsewhere: Server;
let redirectTo: () => string;
let seen: { backend: IncomingHttpHeaders[]; elsewhere: IncomingHttpHeaders[] };
const address = (server: Server) => `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
const listen = (server: Server) => new Promise<void>((done) => server.listen(0, "127.0.0.1", done));

beforeEach(async () => {
  seen = { backend: [], elsewhere: [] };
  elsewhere = createServer((req, res) => {
    seen.elsewhere.push(req.headers);
    res.setHeader("content-type", "application/json").end("[]");
  });
  backend = createServer((req, res) => {
    seen.backend.push(req.headers);
    if (req.url?.startsWith("/moved")) res.setHeader("content-type", "application/json").end("[]");
    else res.writeHead(307, { location: redirectTo() }).end();
  });
  await listen(elsewhere);
  await listen(backend);
  // Only these two are really called; anything else still fails the test.
  pretendBackend.use(...[backend, elsewhere].map((server) => http.all(`${address(server)}/*`, () => passthrough())));
  vi.resetModules();
  vi.stubEnv("API_URL", address(backend));
  vi.stubEnv("BACKEND_PROTECTION_BYPASS", PASS);
});
afterEach(() => {
  vi.unstubAllEnvs();
  backend.close();
  elsewhere.close();
});

describe("the staging pass and redirects", () => {
  it("is sent to the backend, but not to another site it redirects to", async () => {
    redirectTo = () => `${address(elsewhere)}/login`;
    const { getDestinations } = await import("./api");

    await getDestinations().catch(() => undefined);

    expect(seen.backend[0]["x-vercel-protection-bypass"]).toBe(PASS);
    expect(JSON.stringify(seen.elsewhere)).not.toContain(PASS);
  });

  it("still follows a redirect on the backend itself", async () => {
    redirectTo = () => `${address(backend)}/moved`;
    const { getDestinations } = await import("./api");

    await expect(getDestinations()).resolves.toEqual([]);

    expect(seen.backend.map((headers) => headers["x-vercel-protection-bypass"])).toEqual([PASS, PASS]);
  });

  it("does not travel with the admin check, and another site's 200 does not make an admin", async () => {
    redirectTo = () => `${address(elsewhere)}/login`;
    const { proxy } = await import("../proxy");
    const request = new NextRequest("http://localhost:3000/admin/reviews", {
      headers: { cookie: `${ADMIN_COOKIE}=header.pretend.token` },
    });

    const response = await proxy(request);

    // The not-found page, not the admin page.
    expect(response.headers.get("x-middleware-rewrite")).not.toBeNull();
    expect(seen.backend[0]["x-vercel-protection-bypass"]).toBe(PASS);
    expect(seen.elsewhere).toEqual([]);
  });

  it("does not travel with the website's /api proxy", async () => {
    redirectTo = () => `${address(elsewhere)}/login`;
    const { GET } = await import("../app/api/[...path]/route");

    await GET(new Request("http://localhost:3000/api/v1/destinations"), { params: Promise.resolve({ path: ["v1", "destinations"] }) });

    expect(seen.backend[0]["x-vercel-protection-bypass"]).toBe(PASS);
    expect(seen.elsewhere).toEqual([]);
  });
});
