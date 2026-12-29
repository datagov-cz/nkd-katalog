// Load values from .env file and put them into process.env.
import cron from "node-cron";
import { z } from "zod";

/**
 * Non-empty string, the error message contains only the variable name.
 */
function requiredVariable(name: string) {
  const message = `Environment variable ${name} is required.`;
  return z.string(message).min(1, message);
}

function hasUrlCredentials(value: string): boolean {
  if (!URL.canParse(value)) {
    return false;
  }
  const { username, password } = new URL(value);
  return username !== "" || password !== "";
}

const ConfigurationZod = z.object({
  development: z.boolean(),
  http: z.object({
    port: z.number().positive(),
    host: z.string(),
    /*
     * https://fastify.dev/docs/latest/Reference/Server/#trustproxy
     */
    trustProxy: z.boolean(),
  }),
  server: z.object({
    /**
     * True to set static assets with this application.
     * You should not use this option in production.
     */
    serverAssets: z.boolean(),
    /**
     * Reload templates for every request.
     * You must not use this option in production!
     */
    reloadTemplates: z.boolean(),
    /**
     * Cron expression for cache reloading.
     * Use an empty value to disable the reloading.
     */
    labelReloadCron: z.string().refine(
      (value) => value === "" || cron.validate(value),
      "LABEL_CACHE_RELOAD_CRON is not a valid cron expression."),
    /**
     * URL to partials for header and footer.
     */
    partialsUrl: z.url(),
  }),
  services: z.object({
    /**
     * Must not contain credentials, as the URL may be logged.
     */
    solrUrl: z.string().url().refine(
      (value) => !hasUrlCredentials(value),
      "SOLR_URL must not contain a user name or a password, "
      + "use SOLR_READER_USER and SOLR_READER_PASSWORD."),
    solrUser: requiredVariable("SOLR_READER_USER"),
    solrPassword: requiredVariable("SOLR_READER_PASSWORD"),
    couchDbUrl: z.string().url(),
    /**
     * URL of SPARQL endpoint with quality measures.
     */
    qualitySparqlUrl: z.string().url(),
  }),
  client: z.object({
    catalogFormUrl: z.string().url(),
    applicationFormUrl: z.string().url(),
    suggestionFormUrl: z.string().url(),
    /**
     * Replace {} with publisher URL.
     */
    publisherDashboardDailyTemplate: z.string(),
    /**
     * Replace {} with publisher URL.
     */
    publisherDashboardMonthlyTemplate: z.string(),
    /**
     * Replace {} with publisher URL.
     */
    dereferenceTemplate: z.string(),
    sparqlEditorUrl: z.string().url(),
    sparqlDefaultQuery: z.string(),
    /**
     * Replace {} with publisher URL.
     */
    sparqlClassAndPropertiesTemplate: z.string(),
    /**
     * URL of Matomo instance to report user interaction to.
     */
    matomoUrl: z.string().nullable(),
    /**
     * Value of siteId used for Matomo reporting.
     */
    matomoSiteId: z.string().nullable(),
    /**
     * Link to local catalog validator landing page.
     */
    catalogValidator: z.string(),
    /**
     * Replace {} with catalog endpoint.
     */
    catalogValidatorTemplate: z.string(),
    /**
     * Replace {} with the concept.
     */
    conceptTemplate: z.string(),
    /**
     * URL of SPARQL endpoint with concepts.
     */
    conceptSparql: z.string(),
    /**
     * URL of the design system.
     */
    govDesignSystem: z.string(),
    /**
     * Public origin of this application, e.g. "https://data.gov.cz".
     * Used to build absolute canonical and hreflang URLs.
     */
    siteOrigin: z.string().url(),
  }),
});

export type Configuration = z.infer<typeof ConfigurationZod>;

const createConfiguration = (): Configuration => {
  return ConfigurationZod.parse({
    development: process.env.NODE_ENV === "development",
    http: {
      port: Number(process.env.PORT ?? "9000"),
      host: process.env.HOST ?? "127.0.0.1",
      trustProxy: false,
    },
    server: {
      serverAssets:
        process.env.NODE_ENV === "development" ||
        process.env.HTTP_SERVE_STATIC === "1",
      reloadTemplates: process.env.NODE_ENV === "development",
      labelReloadCron: process.env.LABEL_CACHE_RELOAD_CRON ?? "*/15 * * * *",
      partialsUrl: process.env.PARTIALS_URL,
    },
    services: {
      solrUrl: stripTrailingSlash(process.env.SOLR_URL),
      solrUser: process.env.SOLR_READER_USER,
      solrPassword: process.env.SOLR_READER_PASSWORD,
      couchDbUrl: stripTrailingSlash(process.env.COUCHDB_URL),
      qualitySparqlUrl: process.env.QUALITY_SPARQL_URL,
    },
    client: {
      catalogFormUrl: process.env.CLIENT_CATALOG_FORM_URL ?? "",
      applicationFormUrl: process.env.CLIENT_APPLICATION_FORM_URL ?? "",
      suggestionFormUrl: process.env.CLIENT_SUGGESTION_FORM_URL ?? "",
      publisherDashboardDailyTemplate:
        process.env.CLIENT_DASHBOARD_PUBLISHER_DAILY ?? "",
      publisherDashboardMonthlyTemplate:
        process.env.CLIENT_DASHBOARD_PUBLISHER_MONTHLY ?? "",
      dereferenceTemplate: process.env.CLIENT_DEREFERENCE ?? "",
      sparqlEditorUrl: process.env.CLIENT_SPARQL_EDITOR_URL ?? null,
      sparqlDefaultQuery: process.env.CLIENT_SPARQL_DEFAULT_QUERY ?? null,
      sparqlClassAndPropertiesTemplate:
        process.env.CLIENT_DATA_SERVICE_CLASS_AND_PROPERTIES_TEMPLATE ?? null,
      matomoUrl: process.env.CLIENT_MATOMO_URL ?? null,
      matomoSiteId: process.env.CLIENT_MATOMO_SITE_ID ?? null,
      catalogValidator: process.env.CLIENT_CATALOG_VALIDATOR_LANDING_PAGE ?? null,
      catalogValidatorTemplate : process.env.CLIENT_CATALOG_VALIDATOR_RUN_VALIDATION ?? null,
      conceptTemplate: process.env.CONCEPT_VIEWER_URL_TEMPLATE ?? null,
      conceptSparql: process.env.CONCEPT_SPARQL,
      govDesignSystem: stripTrailingSlash(process.env.GOV_DESIGN_SYSTEM_BASE) + "/",
      siteOrigin: stripTrailingSlash(process.env.SITE_ORIGIN),
    },
  });
};

function stripTrailingSlash(value: string | undefined) {
  return value?.endsWith("/") ? value.slice(0, -1) : value;
}

const configuration = createConfiguration();
export default configuration;
