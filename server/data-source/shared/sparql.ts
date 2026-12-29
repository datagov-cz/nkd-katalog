/**
 * Absolute HTTP(S) IRI, without characters that are not allowed in `<...>`.
 * https://www.w3.org/TR/sparql11-query/#rIRIREF
 */
const SPARQL_IRI = /^https?:\/\/[^<>"{}|^`\\\u0000-\u0020]+$/i;

/**
 * Check a value from a user before it is inserted as `<value>` to a query.
 * As the value may come from URL query, it can also be missing or an array.
 */
export function isSafeSparqlIri(value: unknown): value is string {
  return typeof value === "string" && SPARQL_IRI.test(value);
}
