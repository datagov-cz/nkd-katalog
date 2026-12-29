const LANGUAGES = ["cs", "en"];

/**
 * @param {import('../../../../service/service.mjs').Services} services
 * @returns {{ path: string, handler: (request: any, reply: any) => Promise<void> }}
 */
export default function createHandler(services) {
  // Create handler.
  return {
    "path": "api/v2/catalog/v1/statistics",
    "handler": (request, reply) => handleRequest(services, request, reply),
  };
}

async function handleRequest(services, request, reply) {
  const language = request.query?.language ?? "cs";
  // The language is used in a name of a Solr field.
  if (!LANGUAGES.includes(language)) {
    reply
      .code(400)
      .header("Content-Type", "application/json; charset=utf-8")
      .send({});
    return;
  }
  const responseData = {};
  await Promise.all([
    (async () => {
      const statistics = await services.solrDataset.fetchStatistics(language);
      responseData.numberOfDatasets = statistics.datasetsCount;
      responseData.numberOfKeywords = statistics.keywordsCount;
      responseData.numberOfPublishers = statistics.publishersCount;
    })(),
    (async () => {
      responseData.numberOfApplications =
        await services.solrApplication.fetchApplicationsCount();
    })(),
  ]);
  reply
    .code(200)
    .header("Content-Type", "application/json; charset=utf-8")
    .header("Cache-Control", `public, max-age=${5 * 60}`)
    .send({ "data": responseData });
}
