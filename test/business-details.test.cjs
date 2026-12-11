const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const babel = require('@babel/core');
const loadEsModule = require('./load-es-module.cjs');
const messages = require('../src/translations/en.json');

const constants = loadEsModule(path.join(__dirname, '../src/constants.js'));
const helpers = loadEsModule(path.join(__dirname, '../src/util/business-details.js'));
const {
  BUSINESS_DETAILS_FIELDS, businessYesNo, canShowBusinessDetails,
  formatBusinessField, parseBusinessDetails,
} = helpers;
const { BUSINESS_DETAILS_TAB_VALUE } = constants;
const translate = (key, values = {}) => {
  assert.ok(Object.hasOwn(messages, key), `Missing translation: ${key}`);
  return messages[key].replace(/\{(\w+)\}/g, (_, name) => values[name]);
};
const field = (key) => BUSINESS_DETAILS_FIELDS.find((item) => item.key === key);
const display = (key, data) => formatBusinessField(field(key), data, translate);
const enabledManager = { getConf: (module, key, fallback) => (
  module === 'fe-individual' && key === 'business_details_enabled' ? true : fallback
) };

test('the deployment flag is opt-in and requires a saved individual, not enrolment or business answers', () => {
  assert.equal(canShowBusinessDetails(enabledManager, { id: 'person', programs: [], jsonExt: '{}' }), true);
  assert.equal(canShowBusinessDetails(enabledManager, { id: 'person', jsonExt: { business_experience: false } }), true);
  assert.equal(canShowBusinessDetails(enabledManager, {}), false);
  assert.equal(canShowBusinessDetails(enabledManager, null), false);
  assert.equal(canShowBusinessDetails(undefined, { id: 'person' }), false);
  const defaultManager = { getConf: (_module, _key, fallback) => fallback };
  assert.equal(canShowBusinessDetails(defaultManager, { id: 'person' }), false);
  for (const configured of [undefined, null, false, 'true', 1, {}]) {
    assert.equal(canShowBusinessDetails({ getConf: () => configured }, { id: 'person' }), false);
  }
});

test('both JSON strings and objects expose exactly the five recorded business answers', () => {
  const data = {
    business_experience: 'Yes',
    type_of_business: 'Strong alignment with a priority sector, with demonstrated market demand',
    business_period: 'Operating for 12 - 23 months',
    business_capital: 'MK250,000 - MK499,999',
    business_skills: 'Formal training',
    national_id: 'NOT-A-BUSINESS-FIELD',
  };
  for (const jsonExt of [data, JSON.stringify(data)]) {
    const parsed = parseBusinessDetails(jsonExt);
    assert.equal(parsed.status, 'ready');
    assert.deepEqual(BUSINESS_DETAILS_FIELDS.map(({ key }) => display(key, parsed.data)), [
      'Yes', data.type_of_business, data.business_period, data.business_capital, data.business_skills,
    ]);
  }
  assert.deepEqual(BUSINESS_DETAILS_FIELDS.map(({ key }) => key), [
    'business_experience', 'type_of_business', 'business_period', 'business_capital', 'business_skills',
  ]);
});

test('absent business data is empty even when unrelated individual JSON is present', () => {
  for (const jsonExt of [undefined, null, '', '   ', 'null', '{}', {}, { national_id: 'ID' },
    { business_experience: ' ', business_capital: null }]) {
    assert.equal(parseBusinessDetails(jsonExt).status, 'empty');
  }
});

test('malformed JSON and non-object roots are errors instead of empty records', () => {
  for (const jsonExt of ['{bad', '[]', 'false', '42', '"text"', [], false, 42, new Date()]) {
    assert.equal(parseBusinessDetails(jsonExt).status, 'invalid');
  }
});

test('No/false/zero values are retained and only unambiguous business answers become Yes or No', () => {
  for (const yes of [true, 1, 'Yes', ' y ', 'TRUE', '1']) {
    assert.equal(businessYesNo(yes), true);
    assert.equal(display('business_experience', { business_experience: yes }), 'Yes');
  }
  for (const no of [false, 0, 'No', ' n ', 'FALSE', '0']) {
    const data = { business_experience: no };
    assert.equal(parseBusinessDetails(data).status, 'ready');
    assert.equal(businessYesNo(no), false);
    assert.equal(display('business_experience', data), 'No');
    assert.equal(display('business_capital', data), 'Not applicable');
  }
  assert.equal(display('business_experience', { business_experience: 'Unknown response' }), 'Unknown response');
  assert.equal(businessYesNo(2), null);
  assert.equal(businessYesNo({}), null);
});

test('partial records preserve saved answers and distinguish missing answers from recorded No', () => {
  assert.equal(display('business_skills', { business_experience: 'Yes' }), 'Not captured');
  assert.equal(display('business_experience', { business_capital: 'Less than MK100,000' }), 'Not captured');
  const data = { business_experience: 'No', business_skills: 'Earlier recorded skills' };
  assert.equal(display('business_skills', data), 'Earlier recorded skills');
});

test('older numeric periods, including zero, never acquire an assumed months unit', () => {
  for (const value of [0, 0.5, 2]) {
    const data = { business_period: value };
    assert.equal(parseBusinessDetails(data).status, 'ready');
    assert.equal(display('business_period', data), `${value} (unit not recorded)`);
  }
  assert.equal(display('type_of_business', { type_of_business: 'Crop farming' }), 'Crop farming');
  assert.equal(display('business_capital', { business_capital: 0 }), '0');
});

test('unsupported field values do not crash the panel or expose nested data', () => {
  for (const value of [{ secret: 'hidden' }, ['hidden'], NaN, Infinity]) {
    const data = { business_capital: value };
    assert.equal(parseBusinessDetails(data).status, 'ready');
    assert.equal(display('business_capital', data), 'Unavailable');
  }
});

// Exercise the actual JSX components with lightweight framework adapters. This
// keeps the module's Node tests independent of a host app, DOM or API server.
const React = {
  createElement: (type, props, ...children) => ({ type, props: { ...props, children: children.flat() } }),
};
let manager = enabledManager;
const core = {
  PublishedComponent: 'PublishedComponent',
  FormattedMessage: 'FormattedMessage',
  useModulesManager: () => manager,
  useTranslations: () => ({ formatMessage: translate, formatMessageWithValues: translate }),
};
const components = loadEsModule(path.join(__dirname, '../src/components/BusinessDetailsTab.js'), {
  react: React,
  '@material-ui/core': { Grid: 'Grid', Tab: 'Tab', Typography: 'Typography' },
  '@material-ui/core/styles': { makeStyles: () => () => ({}) },
  '@openimis/fe-core': core,
  '../constants': constants,
  '../util/business-details': helpers,
});
const { BusinessDetailsTabLabel, BusinessDetailsTabPanel } = components;
const nodes = (node) => {
  if (!node || typeof node !== 'object') return [];
  return [node, ...(node.props?.children || []).flatMap(nodes)];
};
const text = (node) => {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  return (node?.props?.children || []).map(text).join(' ');
};
const panel = (jsonExt, id = 'person') => BusinessDetailsTabPanel({
  value: BUSINESS_DETAILS_TAB_VALUE, individual: { id, jsonExt, programs: [] },
});

test('label and panel share their visibility gate and an empty profile has an active panel', () => {
  manager = enabledManager;
  const onChange = () => {};
  const labelProps = { individual: { id: 'person' }, onChange, tabStyle: () => 'selected', isSelected: () => true };
  const label = BusinessDetailsTabLabel(labelProps);
  assert.equal(label.type, 'Tab');
  assert.equal(label.props.label, 'Business Details');
  assert.equal(label.props.onChange, onChange);
  assert.equal(label.props.value, BUSINESS_DETAILS_TAB_VALUE);
  assert.match(text(panel('{}')), /No business details have been recorded/);
  assert.equal(BusinessDetailsTabPanel({ value: 'BenefitPlansListTab', individual: labelProps.individual }), null);
  assert.equal(BusinessDetailsTabLabel({ ...labelProps, individual: {} }), null);
  assert.equal(panel('{}', null), null);
  manager = { getConf: () => false };
  assert.equal(BusinessDetailsTabLabel(labelProps), null);
  assert.equal(panel('{}'), null);
  manager = enabledManager;
});

test('the populated panel contains only read-only labelled business values and no save controls', () => {
  const data = Object.freeze({
    business_experience: 'Yes', type_of_business: 'Priority sector answer',
    business_period: 'Operating for 6 - 11 months', business_capital: 'MK100,000 - MK249,999',
    business_skills: 'Formal training', national_id: 'DO-NOT-RENDER',
  });
  const rendered = panel(data);
  assert.equal(rendered.props.pubRef, 'policyHolder.TabPanel');
  assert.equal(nodes(rendered).filter(({ props }) => props.component === 'dt').length, 5);
  assert.equal(nodes(rendered).filter(({ props }) => props.component === 'dd').length, 5);
  assert.ok(nodes(rendered).every(({ type }) => !['input', 'button', 'Button', 'TextField', 'TextInput'].includes(type)));
  assert.match(text(rendered), /Priority sector answer/);
  assert.match(text(rendered), /Operating for 6 - 11 months/);
  assert.doesNotMatch(text(rendered), /DO-NOT-RENDER/);
  assert.equal(data.business_skills, 'Formal training');
});

test('malformed JSON produces a bounded error and switching individuals uses their current JSON', () => {
  const invalid = panel('{bad');
  assert.ok(nodes(invalid).some(({ props }) => props.role === 'alert'));
  assert.match(text(invalid), /Business details could not be displayed/);
  assert.match(text(panel({ business_skills: 'First person' }, 'first')), /First person/);
  const next = text(panel({ business_skills: 'Second person' }, 'second'));
  assert.match(next, /Second person/);
  assert.doesNotMatch(next, /First person/);
});

test('module registration puts Business Details immediately after Household History and respects array overrides', () => {
  const filename = path.join(__dirname, '../src/index.js');
  const ast = babel.parseSync(fs.readFileSync(filename, 'utf8'), { filename });
  const mocks = {};
  for (const statement of ast.program.body.filter((item) => item.type === 'ImportDeclaration')) {
    const exports = { __esModule: true };
    for (const specifier of statement.specifiers) {
      const name = specifier.local.name;
      const stub = Object.defineProperty(() => null, 'name', { value: name });
      exports[specifier.type === 'ImportDefaultSpecifier' ? 'default' : specifier.imported.name] = stub;
    }
    mocks[statement.source.value] = exports;
  }
  Object.assign(mocks, {
    react: React,
    flat: require('flat'),
    '@openimis/fe-core': core,
    './constants': constants,
    './translations/en.json': messages,
    './components/BusinessDetailsTab': components,
    './contributions/getBenefitPlansListTab': () => ({
      BenefitPlansListTabLabel: () => null, BenefitPlansListTabPanel: () => null,
    }),
  });
  const { IndividualModule } = loadEsModule(filename, mocks);
  const defaults = IndividualModule({});
  assert.deepEqual(defaults['individual.TabPanel.label'].map((item) => item.name), [
    'BenefitPlansListTabLabel', 'IndividalChangelogTabLabel', 'IndividalTaskTabLabel',
    'BenefitsTabLabel', 'GroupIndividualHistoryTabLabel', 'BusinessDetailsTabLabel',
  ]);
  for (const [key, history, business] of [
    ['individual.TabPanel.label', 'GroupIndividualHistoryTabLabel', BusinessDetailsTabLabel],
    ['individual.TabPanel.panel', 'GroupIndividualHistoryTabPanel', BusinessDetailsTabPanel],
  ]) {
    const list = defaults[key];
    assert.equal(list.at(-2).name, history);
    assert.equal(list.at(-1), business);
    assert.equal(list.length, 6);
  }
  assert.equal(defaults.refs.find(({ key }) => key === 'individual.BusinessDetailsTabPanel').ref, BusinessDetailsTabPanel);
  const custom = IndividualModule({
    business_details_enabled: true, 'individual.TabPanel.label': [], 'individual.TabPanel.panel': [],
    individual_default_tab: 'msrEtlKoboApplicationTab',
  });
  assert.deepEqual(custom['individual.TabPanel.label'], []);
  assert.deepEqual(custom['individual.TabPanel.panel'], []);
  assert.equal(custom.individual_default_tab, 'msrEtlKoboApplicationTab');
});
