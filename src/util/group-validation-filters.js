export const getGroupValidationFilterVisibility = (modulesManager) => ({
  status: modulesManager.getConf('fe-individual', 'show_group_validation_status_filter', false) === true,
  uploadDate: modulesManager.getConf('fe-individual', 'show_group_validation_upload_date_filter', false) === true,
});

export const groupValidationStatusChange = (value) => ({
  id: 'validationStatus',
  value: value || null,
  filter: value ? `validationStatus: ${JSON.stringify(value)}` : null,
});

export const groupValidationUploadDateChange = (value) => {
  if (value && (!/^\d{4}-\d{2}-\d{2}$/.test(value)
    || Number.isNaN(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value)) {
    return null;
  }
  // Upload timestamps are written in UTC. Match their calendar date, not the
  // field-validation date (last_verified_date) or the household update time.
  const predicates = value ? [`validation_uploaded_at__istartswith__string=${JSON.stringify(value)}`] : [];
  return {
    id: 'validationUploadDate',
    value: value || null,
    filter: value ? `customFilters: ${JSON.stringify(predicates)}` : null,
  };
};

// Searcher stores the date and the Advanced Filters dialog independently.
// GraphQL permits only one customFilters argument; combine them at the query
// boundary for both paginated searches and CSV exports.
export const mergeGroupCustomFilterParams = (parameters = []) => {
  const otherParameters = [];
  const predicates = [];
  let hasCustomFilters = false;
  (parameters || []).forEach((parameter) => {
    const match = parameter.match(/^\s*customFilters\s*:\s*([\s\S]*)$/);
    if (!match) {
      otherParameters.push(parameter);
      return;
    }
    hasCustomFilters = true;
    const parsed = JSON.parse(match[1]);
    if (parsed !== null && (!Array.isArray(parsed) || parsed.some((entry) => typeof entry !== 'string'))) {
      throw new Error('Group customFilters must be an array of strings.');
    }
    predicates.push(...(parsed || []));
  });
  return hasCustomFilters
    ? [...otherParameters, `customFilters: ${JSON.stringify([...new Set(predicates)])}`]
    : otherParameters;
};
