type Params = Record<string, unknown>;

/**
 * The lists start at the row number in `skip` and do not look at `page`, so
 * asking for page 2 used to return page 1 again. This adds the `skip` that
 * starts the page you asked for. Not for `transactions.paginate`, which reads it.
 */
export const withSkip = (params?: object): Params | undefined => {
  const { page, limit, skip } = (params ?? {}) as Params;
  if (!(Number(page) > 1) || skip !== undefined) return params as Params | undefined;
  return { ...params, skip: (Number(page) - 1) * (Number(limit) || 10) };
};

/**
 * The server filters on `dateFrom` and `dateTo`. Before 1.2.0 this SDK sent
 * `from` and `to`, which it ignored, so a list for one month held every month.
 * Both are accepted here, and the one the server reads is sent.
 */
export const withDates = (params?: object): Params | undefined => {
  if (!params) return undefined;
  const { from, to, ...rest } = params as Params;
  return { ...rest, dateFrom: rest.dateFrom ?? from, dateTo: rest.dateTo ?? to };
};
