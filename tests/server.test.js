import { describe, it, expect, afterAll, beforeAll } from "vitest";
import { io as ioClient } from "socket.io-client";
import { createServer } from "../server/index.js";

describe("QuickClip Server", () => {
  let server, serverUrl;

  beforeAll(async () => {
    server = await createServer(0);
    const { port } = server.address();
    serverUrl = `http://localhost:${port}`;
  });

  afterAll(() => {
    server.close();
  });

  it("serves index.html with QuickClip UI elements", async () => {
    const res = await fetch(`${serverUrl}/`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/html");
    const text = await res.text();
    expect(text).toContain("QuickClip");
    expect(text).toContain("socket.io");
    expect(text).toContain("app.js");
    expect(text).toContain("linkInput");
    expect(text).toContain("linkList");
  });

  it("assigns a room code on connection", (done) => {
    const client = ioClient(serverUrl);
    client.on("room_created", (code) => {
      expect(code).toBeDefined();
      expect(code.length).toBe(6);
      client.close();
      done();
    });
  });

  it("client can join a room by code", (done) => {
    const clientA = ioClient(serverUrl);
    clientA.on("room_created", (code) => {
      const clientB = ioClient(serverUrl);
      clientB.emit("join_room", code);
      clientB.on("room_joined", (joinedCode) => {
        expect(joinedCode).toBe(code);
        clientA.close();
        clientB.close();
        done();
      });
    });
  });

  it("relays links to other room members", (done) => {
    const clientA = ioClient(serverUrl);
    clientA.on("room_created", (code) => {
      const clientB = ioClient(serverUrl);
      clientB.emit("join_room", code);
      clientB.on("room_joined", () => {
        const link = "https://example.com";
        clientA.emit("send_link", { url: link, room: code });
        clientB.on("link_received", (data) => {
          expect(data.url).toBe(link);
          clientA.close();
          clientB.close();
          done();
        });
      });
    });
  });

  it("does not relay links to clients outside the room", (done) => {
    const clientA = ioClient(serverUrl);
    clientA.on("room_created", (codeA) => {
      const clientB = ioClient(serverUrl);
      clientB.on("room_created", (codeB) => {
        let received = false;
        clientB.on("link_received", () => { received = true; });
        const link = "https://example.com";
        clientA.emit("send_link", { url: link, room: codeA });
        setTimeout(() => {
          expect(received).toBe(false);
          clientA.close();
          clientB.close();
          done();
        }, 100);
      });
    });
  });
});
