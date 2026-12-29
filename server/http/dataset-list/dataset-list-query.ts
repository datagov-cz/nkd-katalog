import { DEFAULT_FACET_SIZE, DEFAULT_PAGE_SIZE } from "../../constants.ts";
import type { NavigationEntry } from "../../service/navigation-service.ts";

export function parseDatasetListQuery(
  navigation: NavigationEntry,
  query: Record<string, string | string[]>,
): DatasetListQuery {
  const clientSort = navigation.queryArgumentFromClient(query, "sort");
  const sort = selectArgumentFromClientQueryOrDefault(
    navigation, SORT_OPTIONS, clientSort,
    DEFAULT_SORT);

  const clientSortDirection = navigation.queryArgumentFromClient(
    query, "sort-direction");
  const sortDirection = selectArgumentFromClientQueryOrDefault(
    navigation, SORT_DIRECTION_OPTIONS, clientSortDirection,
    DEFAULT_SORT_DIRECTION);

  const page = navigation.queryArgumentFromClient(query, "page");
  const pageSize = navigation.queryArgumentFromClient(query, "page-size");
  const publisherLimit = navigation.queryArgumentFromClient(query, "publisher-limit");
  const themeLimit = navigation.queryArgumentFromClient(query, "theme-limit");
  const keywordLimit = navigation.queryArgumentFromClient(query, "keyword-limit");
  const formatLimit = navigation.queryArgumentFromClient(query, "format-limit");
  const hvdCategoryLimit = navigation.queryArgumentFromClient(query, "hvd-category-limit");
  const datasetType = navigation.queryArgumentArrayFromClient(query, "dataset-type");
  const datasetTypeLimit= navigation.queryArgumentFromClient(query, "dataset-type-limit");

  const isvs = navigation.queryArgumentArrayFromClient(query, "isvs");
  const isvsLimit= navigation.queryArgumentFromClient(query, "isvs-limit");

  const vdfPublicData = navigation.queryArgumentFromClient(query, "vdf-public-data") === "1";
  const vdfCodelist = navigation.queryArgumentFromClient(query, "vdf-codelist") === "1";
  const hvdDataset = navigation.queryArgumentFromClient(query, "hdf-dataset") === "1";

  // We keep this for backward compatibility.
  // There use to be a separate setting option for dynamic-data.
  const dynamicData =
    query["dynamická-data"] === "1" || query["dynamic-data"] === "1";
  if (dynamicData) {
    datasetType.push("https://data.dia.gov.cz/zdroj/číselníky/typ-datové-sady/položky/dynamická-data");
  }

  return {
    "searchQuery": navigation.queryArgumentFromClient(query, "query"),
    "publisher": navigation.queryArgumentArrayFromClient(query, "publisher"),
    "publisherLimit": asPositiveNumber(publisherLimit, DEFAULT_FACET_SIZE),
    "theme": navigation.queryArgumentArrayFromClient(query, "theme"),
    "themeLimit": asPositiveNumber(themeLimit, DEFAULT_FACET_SIZE),
    "keyword": navigation.queryArgumentArrayFromClient(query, "keyword"),
    "keywordLimit": asPositiveNumber(keywordLimit, DEFAULT_FACET_SIZE),
    "format": navigation.queryArgumentArrayFromClient(query, "format"),
    "formatLimit": asPositiveNumber(formatLimit, DEFAULT_FACET_SIZE),
    "dataServiceType": navigation.queryArgumentArrayFromClient(query, "data-service-type"),
    "dataServiceTypeLimit": -1, // We never limit this facet.
    "temporalStart": asDate(navigation.queryArgumentFromClient(query, "temporal-start")),
    "temporalEnd": asDate(navigation.queryArgumentFromClient(query, "temporal-end")),
    "vdfPublicData": vdfPublicData,
    "vdfCodelist": vdfCodelist,
    "isPartOf": navigation.queryArgumentArrayFromClient(query, "is-part-of"),
    "sort": sort,
    "sortDirection": sortDirection,
    "page": asPositiveNumber(page, 1) - 1,
    "pageSize": asPositiveNumber(pageSize, DEFAULT_PAGE_SIZE),
    //
    "hvdDataset": hvdDataset,
    "datasetType": datasetType,
    "datasetTypeLimit": asPositiveNumber(datasetTypeLimit, DEFAULT_FACET_SIZE),
    "hvdCategory": navigation.queryArgumentArrayFromClient(query, "hvd-category"),
    "hvdCategoryLimit": asPositiveNumber(hvdCategoryLimit, DEFAULT_FACET_SIZE),
    "isvs": isvs,
    "isvsLimit": asPositiveNumber(isvsLimit, DEFAULT_FACET_SIZE),
  };
}


export interface DatasetListQuery {
  vdfPublicData: boolean;
  vdfCodelist: boolean;
  hvdDataset: boolean;

  // Text query.
  searchQuery: string | null;
  // Sort.
  sort: string;
  sortDirection: string;
  // Pagination.
  page: number;
  pageSize: number;
  // Support for dataset series.
  isPartOf: string[];
  // Temporal search, dates as YYYY-MM-DD.
  temporalStart: string | null;
  temporalEnd: string | null;
  // Theme facet.
  theme: string[];
  themeLimit: number;
  // Keywords facet.
  keyword: string[];
  keywordLimit: number;
  // Format facet.
  format: string[];
  formatLimit: number;
  // Data service type facet.
  dataServiceType: string[];
  dataServiceTypeLimit: number;
  // Publisher facet.
  publisher: string[];
  publisherLimit: number;
  // Dataset type facet.
  datasetType: string[];
  datasetTypeLimit: number;
  // HVD category facet.
  hvdCategory: string[];
  hvdCategoryLimit: number;
  // ISVS facet.
  isvs: string[];
  isvsLimit: number;
}

const SORT_OPTIONS = ["title"]

const SORT_DIRECTION_OPTIONS = ["asc", "desc"];

const DEFAULT_SORT = "title";

const DEFAULT_SORT_DIRECTION = "asc";

const DEFAULT_PAGE = 0;


/**
 * A query is empty when no filter is applied, i.e. every property other
 * than pagination (page, pageSize), sorting (sort, sortDirection), and the
 * facet-size settings (the *Limit properties) is at its empty/default value.
 */
export function isDatasetListQueryEmpty(query: DatasetListQuery): boolean {
  return isEmptyString(query.searchQuery)
    && query.publisher.length === 0
    && query.theme.length === 0
    && query.keyword.length === 0
    && query.format.length === 0
    && query.dataServiceType.length === 0
    && isEmptyString(query.temporalStart)
    && isEmptyString(query.temporalEnd)
    && !query.vdfPublicData
    && !query.vdfCodelist
    && query.isPartOf.length === 0
    && !query.hvdDataset
    && query.datasetType.length === 0
    && query.hvdCategory.length === 0
    && query.isvs.length === 0;
}

function isEmptyString(value: string | null): boolean {
  return value === null || value === "";
}

function selectArgumentFromClientQueryOrDefault(
  navigation, options, clientValue, defaultValue
) {
  for (const value of options) {
    const valueAsClient = navigation.argumentFromServer(value);
    if (valueAsClient == clientValue) {
      return value;
    }
  }
  return defaultValue;
}

function asPositiveNumber(value, defaultValue) {
  if (value === undefined || value === null) {
    return defaultValue;
  }
  let result = parseInt(value,10);
  if (isNaN(result)) {
    return defaultValue;
  } else {
    return Math.max(1, result);
  }
}

/**
 * The value is inserted to a Solr query, so we accept only an existing date
 * in the YYYY-MM-DD format. Any other value is ignored.
 */
function asDate(value: string | null | undefined): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? "")) {
    return null;
  }
  // For a date like 2026-02-30, the result is an invalid or a different date.
  const date = new Date(value + "T00:00:00Z");
  if (isNaN(date.getTime()) || !date.toISOString().startsWith(value)) {
    return null;
  }
  return value;
}

export function beforeLinkCallback(
  navigation: NavigationEntry,
  serverQuery: DatasetListQuery,
): Record<string, string | number> {
  const result = {};
  setIfNotEmpty(result, "query", serverQuery.searchQuery);
  setIfNotEmpty(result, "publisher", serverQuery.publisher);
  setIfNotDefault(result, "publisher-limit", serverQuery.publisherLimit, DEFAULT_FACET_SIZE);
  setIfNotEmpty(result, "theme", serverQuery.theme);
  setIfNotDefault(result, "theme-limit", serverQuery.themeLimit, DEFAULT_FACET_SIZE);
  setIfNotEmpty(result, "keyword", serverQuery.keyword);
  setIfNotDefault(result, "keyword-limit", serverQuery.keywordLimit, DEFAULT_FACET_SIZE);
  setIfNotEmpty(result, "format", serverQuery.format);
  setIfNotDefault(result, "format-limit", serverQuery.formatLimit, DEFAULT_FACET_SIZE);
  setIfNotEmpty(result, "data-service-type", serverQuery.dataServiceType);
  setIfNotEmpty(result, "temporal-start", serverQuery.temporalStart);
  setIfNotEmpty(result, "temporal-end", serverQuery.temporalEnd);
  setIfTrue(result, "vdf-public-data", serverQuery.vdfPublicData);
  setIfTrue(result, "vdf-codelist", serverQuery.vdfCodelist);
  setIfNotEmpty(result, "is-part-of", serverQuery.isPartOf);
  setIfTrue(result, "hdf-dataset", serverQuery.hvdDataset);
  setIfNotEmpty(result, "dataset-type", serverQuery.datasetType);
  setIfNotDefault(result, "dataset-type-limit", serverQuery.datasetTypeLimit, DEFAULT_FACET_SIZE);
  setIfNotEmpty(result, "isvs", serverQuery.isvs);
  setIfNotDefault(result, "isvs-limit", serverQuery.isvsLimit, DEFAULT_FACET_SIZE);
  setIfNotEmpty(result, "hvd-category", serverQuery.hvdCategory);
  setIfNotDefault(result, "hvd-category-limit", serverQuery.hvdCategoryLimit, DEFAULT_FACET_SIZE);

  if (serverQuery.sort !== DEFAULT_SORT) {
    result["sort"] = navigation.argumentFromServer(serverQuery.sort);
  }
  if (serverQuery.sortDirection !== DEFAULT_SORT_DIRECTION) {
    result["sort-direction"] = navigation.argumentFromServer(serverQuery.sortDirection);
  }
  setIfNotDefault(result, "page", serverQuery.page, DEFAULT_PAGE);
  setIfNotDefault(result, "page-size", serverQuery.pageSize, DEFAULT_PAGE_SIZE);
  return result;
}

function setIfNotDefault(query, key, value, defaultValue) {
  if (value === undefined || value === null || value === defaultValue) {
    return;
  }
  query[key] = value;
}

function setIfNotEmpty(query, key, value) {
  if (value === undefined || value === null || value.length === 0) {
    return;
  }
  query[key] = value;
}

function setIfTrue(query, key, value) {
  if (value === true) {
    query[key] = 1;
  }
}
