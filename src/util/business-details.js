export const BUSINESS_DETAILS_FIELDS = [
  { key: 'business_experience', label: 'businessDetails.hasBusiness', fullWidth: true },
  { key: 'type_of_business', label: 'businessDetails.typeOrSector', fullWidth: true },
  { key: 'business_period', label: 'businessDetails.period' },
  { key: 'business_capital', label: 'businessDetails.capital' },
  { key: 'business_skills', label: 'businessDetails.skills', fullWidth: true },
];

export const canShowBusinessDetails = (modulesManager, individual) => Boolean(individual?.id)
  && modulesManager?.getConf('fe-individual', 'business_details_enabled', false) === true;

export const isMissingBusinessValue = (value) => value === null || value === undefined
  || (typeof value === 'string' && !value.trim());

export const parseBusinessDetails = (jsonExt) => {
  if (isMissingBusinessValue(jsonExt)) return { status: 'empty', data: {} };
  let data = jsonExt;
  if (typeof data === 'string') {
    try {
      data = JSON.parse(data);
    } catch {
      return { status: 'invalid', data: {} };
    }
  }
  if (data === null) return { status: 'empty', data: {} };
  if (typeof data !== 'object' || Array.isArray(data)
    || ![Object.prototype, null].includes(Object.getPrototypeOf(data))) {
    return { status: 'invalid', data: {} };
  }
  const hasAnswers = BUSINESS_DETAILS_FIELDS.some(({ key }) => !isMissingBusinessValue(data[key]));
  return { status: hasAnswers ? 'ready' : 'empty', data };
};

export const businessYesNo = (value) => {
  if (value === true || value === 1) return true;
  if (value === false || value === 0) return false;
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toLowerCase();
  if (['yes', 'y', 'true', '1'].includes(normalized)) return true;
  if (['no', 'n', 'false', '0'].includes(normalized)) return false;
  return null;
};

export const formatBusinessField = ({ key }, data, translate) => {
  const value = data[key];
  if (isMissingBusinessValue(value)) {
    const notApplicable = key !== 'business_experience' && businessYesNo(data.business_experience) === false;
    return translate(notApplicable ? 'businessDetails.notApplicable' : 'businessDetails.notCaptured');
  }
  if (!['string', 'number', 'boolean'].includes(typeof value)
    || (typeof value === 'number' && !Number.isFinite(value))) {
    return translate('businessDetails.unavailable');
  }
  if (key === 'business_experience') {
    const answer = businessYesNo(value);
    if (answer !== null) return translate(answer ? 'businessDetails.yes' : 'businessDetails.no');
  }
  // Older workbooks store numbers in years; current RMEP answers are month-band
  // descriptions. The current JSON has no per-answer source/unit metadata.
  if (key === 'business_period' && typeof value === 'number') {
    return translate('businessDetails.periodWithoutUnit', { value: String(value) });
  }
  return String(value);
};
