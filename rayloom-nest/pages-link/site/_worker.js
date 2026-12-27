// rayloom-nest.pages.dev: hands every request to the shop (service binding APP).
export default { fetch: (request, env) => env.APP.fetch(request) };
