// Cloudflare Pages project scntun. PORTAL is a service binding to the
// production scntun Worker. Preserve the original origin, path and headers.
export default {
  fetch(request, env) {
    if (new URL(request.url).hostname !== "scntun.pages.dev")
      return new Response(null, { status: 404 });
    return env.PORTAL.fetch(request);
  },
};
