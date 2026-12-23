// alfa-feedback.pages.dev: hands every request to the alfa-feedback app (service binding APP),
// so both addresses always show the same version and the same feedback.
export default { fetch: (request, env) => env.APP.fetch(request) };
