import logger from "../logger.ts";
import { hasRequestFailed, HttpConnector, HttpFailed } from "./http-connector.ts";
import {
  SolrResponse,
  SuccessSolrResponse,
  isErrorSolrResponse,
  isSuccessSolrResponse,
} from "./solr-connector-model.ts";

export type SolrQuery = Record<string, string | string[] | number | boolean>;

export interface SolrConnector {
  query<T>(core: string, query: SolrQuery): Promise<SuccessSolrResponse<T>>;
}

class DefaultSolrConnector implements SolrConnector {
  private http: HttpConnector;

  private solrUrl: string;

  /**
   * Value of the Authorization header, must not be logged.
   */
  private authorization: string;

  constructor(http: HttpConnector, options: SolrConnectorOptions) {
    this.http = http;
    this.solrUrl = options.url;
    const token = Buffer
      .from(`${options.user}:${options.password}`, "utf8")
      .toString("base64");
    this.authorization = `Basic ${token}`;
  }

  async query<T>(
    core: string,
    query: SolrQuery,
  ): Promise<SuccessSolrResponse<T>> {
    const url =
      this.solrUrl + "/" + core + "/query?" + solrQueryToUrlQuery(query);
    const response = await this.http.fetch(url, {
      headers: { authorization: this.authorization },
      redirect: "error",
    });
    // We do not log the URL or the query, they contain user's search text.
    if (response.status === 401 || response.status === 403) {
      logger.error({ core, status: response.status },
        "Solr rejected the login, check SOLR_READER_USER and SOLR_READER_PASSWORD.");
    }
    if (hasRequestFailed(response)) {
      throw new HttpFailed(
        response, `Failed to fetch data from Solr core '${core}'.`);
    }
    const payload = await response.json() as SolrResponse;
    if (isErrorSolrResponse(payload)) {
      logger.info({ core, status: payload.responseHeader.status },
        "Solr request failed.");
      throw new Error("Solr request failed.");
    } else if (isSuccessSolrResponse<T>(payload)) {
      return payload;
    } else {
      logger.warn({ core }, "Solr request failed with unknown response.");
      throw new Error("Solr request failed.");
    }
  }
}

interface SolrConnectorOptions {
  url: string;
  user: string;
  password: string;
}

function solrQueryToUrlQuery(query: SolrQuery): string {
  return Object.entries(query)
    .map(([key, value]) => {
      if (Array.isArray(value)) {
        return value
          .map((item) => key + "=" + encodeURIComponent(item))
          .join("&");
      } else {
        return key + "=" + encodeURIComponent(value);
      }
    })
    .join("&");
}

export function createSolrConnector(
  http: HttpConnector,
  options: SolrConnectorOptions,
): SolrConnector {
  return new DefaultSolrConnector(http, options);
}
