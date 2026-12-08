export function json(value, status = 200) {
  return Response.json(value, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
export function failure(error) {
  return json(
    {
      error:
        error.publicMessage ||
        error.message ||
        "Something went wrong. Try again.",
      ...(error.current || {}),
    },
    error.status || 400,
  );
}
export function asNodeFunction(handlers) {
  return async (req, res) => {
    try {
      const method = (req.method || "GET").toUpperCase();
      if (!handlers[method]) {
        res.setHeader("Allow", Object.keys(handlers).join(", "));
        res.statusCode = 405;
        return res.end();
      }
      const headers = new Headers();
      for (const [key, value] of Object.entries(req.headers || {}))
        if (value !== undefined)
          headers.set(
            key,
            Array.isArray(value) ? value.join(", ") : String(value),
          );
      const proto = headers.get("x-forwarded-proto")?.split(",")[0] || "http";
      const host = headers.get("host") || "localhost";
      const url = proto + "://" + host + (req.url || "/");
      let body;
      if (!["GET", "HEAD"].includes(method)) {
        if (req.body !== undefined)
          body =
            typeof req.body === "string" ? req.body : JSON.stringify(req.body);
        else {
          const parts = [];
          let size = 0;
          for await (const chunk of req) {
            size += chunk.length;
            if (size > 160000)
              throw Object.assign(Error("Save request is too large."), {
                status: 413,
              });
            parts.push(chunk);
          }
          body = Buffer.concat(parts).toString("utf8");
        }
        if (Buffer.byteLength(body || "") > 160000)
          throw Object.assign(Error("Save request is too large."), {
            status: 413,
          });
      }
      const response = await handlers[method](
        new Request(url, { method, headers, ...(body ? { body } : {}) }),
      );
      res.statusCode = response.status;
      response.headers.forEach((value, key) => res.setHeader(key, value));
      res.end(Buffer.from(await response.arrayBuffer()));
    } catch (error) {
      const response = failure(error);
      res.statusCode = response.status;
      response.headers.forEach((value, key) => res.setHeader(key, value));
      res.end(await response.text());
    }
  };
}
