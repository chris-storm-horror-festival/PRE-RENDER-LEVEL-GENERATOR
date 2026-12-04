const MESHY_API = "https://api.meshy.ai/openapi/v2";
const DEFAULT_ORIGIN = "https://chris-storm-horror-festival.github.io";
const MAX_IMAGE_DATA_URI_CHARS = 13_500_000;

function json(data, status, origin) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Vary": "Origin"
  };
  if (origin) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Content-Type";
  }
  return new Response(JSON.stringify(data), { status, headers });
}

function validImageDataUri(value) {
  return typeof value === "string" &&
    value.length <= MAX_IMAGE_DATA_URI_CHARS &&
    /^data:image\/(?:jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(value);
}

async function meshyFetch(path, apiKey, method = "GET", payload) {
  const response = await fetch(MESHY_API + path, {
    method,
    headers: {
      "Authorization": "Bearer " + apiKey,
      ...(payload ? { "Content-Type": "application/json" } : {})
    },
    ...(payload ? { body: JSON.stringify(payload) } : {})
  });
  const raw = await response.text();
  let data;
  try { data = raw ? JSON.parse(raw) : {}; }
  catch { data = { message: raw.slice(0, 1000) }; }
  if (!response.ok) {
    const message = data.message || data.error || data.task_error?.message || ("Meshy API returned " + response.status);
    return { ok: false, status: response.status, data: { error: message, details: data } };
  }
  return { ok: true, status: response.status, data };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowedOrigin = env.ALLOWED_ORIGIN || DEFAULT_ORIGIN;
    const localOrigin = /^http:\/\/localhost(?::\d+)?$/.test(origin);
    const originAllowed = origin === allowedOrigin || localOrigin;

    if (request.method === "OPTIONS") {
      if (!originAllowed) return new Response(null, { status: 403 });
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": origin,
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type, X-Studio-Access-Code",
          "Access-Control-Max-Age": "86400",
          "Vary": "Origin"
        }
      });
    }
    if (!originAllowed) return json({ error: "Origin not allowed." }, 403, null);
    if (env.STUDIO_ACCESS_CODE && request.headers.get("X-Studio-Access-Code") !== env.STUDIO_ACCESS_CODE) {
      return json({ error: "Studio-Zugangscode fehlt oder ist falsch." }, 401, origin);
    }

    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";

    if (path === "/health" && request.method === "GET") {
      return json({ ok: true, configured: Boolean(env.MESHY_API_KEY) }, 200, origin);
    }
    if (!env.MESHY_API_KEY) {
      return json({ error: "MESHY_API_KEY is not configured in the Cloudflare Worker." }, 503, origin);
    }

    try {
      let result;
      if (path === "/generate" && request.method === "POST") {
        const body = await request.json();
        if (!validImageDataUri(body.imageDataUri)) {
          return json({ error: "Invalid or oversized image. Use JPEG, PNG or WebP (maximum 13.5 MB data URI)." }, 400, origin);
        }
        const target = Math.max(1500, Math.min(20000, Math.round(Number(body.targetPolycount) || 5000)));
        result = await meshyFetch("/image-to-3d", env.MESHY_API_KEY, "POST", {
          image_url: body.imageDataUri,
          ai_model: "meshy-7.1",
          should_texture: false,
          should_remesh: true,
          target_polycount: target,
          target_formats: ["glb"],
          multi_view_thumbnails: true,
          thumbnail_resolution: 1024,
          origin_at: "bottom"
        });
      } else if (path === "/edit" && request.method === "POST") {
        const body = await request.json();
        const taskId = String(body.taskId || "");
        const prompt = String(body.prompt || "").trim();
        if (!/^[a-zA-Z0-9-]{8,80}$/.test(taskId)) return json({ error: "Invalid Meshy task ID." }, 400, origin);
        if (!prompt || prompt.length > 600) return json({ error: "Model edit prompt must contain 1–600 characters." }, 400, origin);
        const payload = { input_task_id: taskId, prompt };
        if (body.referenceImage) {
          if (!validImageDataUri(body.referenceImage)) return json({ error: "Invalid reference image." }, 400, origin);
          payload.reference_image_urls = [body.referenceImage];
        }
        result = await meshyFetch("/model-edit", env.MESHY_API_KEY, "POST", payload);
      } else if (path === "/retexture-image" && request.method === "POST") {
        const body = await request.json();
        const taskId = String(body.taskId || "");
        if (!/^[a-zA-Z0-9-]{8,80}$/.test(taskId)) return json({ error: "Invalid Meshy task ID." }, 400, origin);
        if (!validImageDataUri(body.imageDataUri)) return json({ error: "Invalid source image." }, 400, origin);
        result = await meshyFetch("/retexture", env.MESHY_API_KEY, "POST", {
          input_task_id: taskId,
          texture_model: "meshy-n1",
          texture_image_url: body.imageDataUri,
          target_formats: ["glb"],
          thumbnail_resolution: 1024
        });
      } else if (path === "/retexture-prompt" && request.method === "POST") {
        const body = await request.json();
        const taskId = String(body.taskId || "");
        const prompt = String(body.prompt || "").trim();
        if (!/^[a-zA-Z0-9-]{8,80}$/.test(taskId)) return json({ error: "Invalid Meshy task ID." }, 400, origin);
        if (!prompt || prompt.length > 800) return json({ error: "Texture prompt must contain 1–800 characters." }, 400, origin);
        result = await meshyFetch("/retexture", env.MESHY_API_KEY, "POST", {
          input_task_id: taskId,
          texture_model: "meshy-7",
          texture_prompt: prompt,
          texture_resolution: "2k",
          target_formats: ["glb"],
          thumbnail_resolution: 1024
        });
      } else if (path === "/task" && request.method === "GET") {
        const taskId = String(url.searchParams.get("id") || "");
        if (!/^[a-zA-Z0-9-]{8,80}$/.test(taskId)) return json({ error: "Invalid Meshy task ID." }, 400, origin);
        result = await meshyFetch("/tasks/" + encodeURIComponent(taskId), env.MESHY_API_KEY);
      } else {
        return json({ error: "Route not found." }, 404, origin);
      }
      return json(result.data, result.status, origin);
    } catch (error) {
      return json({ error: error?.message || "Unexpected proxy error." }, 500, origin);
    }
  }
};
