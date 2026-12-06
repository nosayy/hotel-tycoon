const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const root = path.resolve(__dirname, "../..");
const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
};
const mockRooms = new Map();
let nextMockMessageId = 1;

function handleMockNetwork(request, response, room, url) {
  if (request.method === "POST") {
    let body = "";
    request.on("data", (chunk) => {
      body += chunk;
      if (body.length > 2_000_000) request.destroy();
    });
    request.on("end", () => {
      let message;
      try {
        message = JSON.parse(body);
      } catch {
        response.writeHead(400).end("Invalid message");
        return;
      }
      if (
        !message ||
        typeof message.id !== "string" ||
        typeof message.from !== "string" ||
        !message.data ||
        typeof message.data !== "object"
      ) {
        response.writeHead(400).end("Invalid message");
        return;
      }
      const messages = mockRooms.get(room) || [];
      messages.push({ ...message, sequence: nextMockMessageId++ });
      if (messages.length > 1000) messages.splice(0, messages.length - 1000);
      mockRooms.set(room, messages);
      response.writeHead(204).end();
    });
    return;
  }

  if (request.method === "GET") {
    const client = url.searchParams.get("client");
    const since = Number(url.searchParams.get("since"));
    if (!client || !Number.isSafeInteger(since) || since < 0) {
      response.writeHead(400).end("Invalid poll");
      return;
    }
    const messages = (mockRooms.get(room) || []).filter(
      (message) => message.sequence > since && message.from !== client,
    );
    response.writeHead(200, {
      "Cache-Control": "no-store",
      "Content-Type": "application/json; charset=utf-8",
    });
    response.end(JSON.stringify({ messages }));
    return;
  }

  response.writeHead(405).end("Method not allowed");
}

const server = http.createServer((request, response) => {
  let pathname;
  try {
    pathname = decodeURIComponent(
      new URL(request.url, "http://localhost").pathname,
    );
  } catch {
    response.writeHead(400).end("Bad request");
    return;
  }

  const mockNetwork = pathname.match(/^\/__mocknet\/(\d{4})$/);
  if (mockNetwork) {
    handleMockNetwork(
      request,
      response,
      mockNetwork[1],
      new URL(request.url, "http://localhost"),
    );
    return;
  }

  const file = path.resolve(root, `.${pathname}`);
  if (file !== root && !file.startsWith(`${root}${path.sep}`)) {
    response.writeHead(403).end("Forbidden");
    return;
  }

  let target = file;
  try {
    if (fs.statSync(target).isDirectory())
      target = path.join(target, "index.html");
    const body = fs.readFileSync(target);
    response.writeHead(200, {
      "Cache-Control": "no-store",
      "Content-Type":
        contentTypes[path.extname(target)] || "application/octet-stream",
    });
    response.end(body);
  } catch {
    response.writeHead(404).end("Not found");
  }
});

server.listen(Number(process.env.PORT) || 4173, "127.0.0.1");
