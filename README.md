# openIMIS Frontend Individual module
This repository holds the files of the openIMIS Frontend Individual module.
It is dedicated to be bootstrap development of [openimis-fe_js](https://github.com/openimis/openimis-fe_js) modules, providing an empty (yet deployable) module.

Please refer to [openimis-fe_js](https://github.com/openimis/openimis-fe_js) to see how to build and and deploy (in developement or server mode).

The module is built with [rollup](https://rollupjs.org/).
In development mode, you can use `npm link` and `npm start` to continuously scan for changes and automatically update your development server.

[![License: AGPL v3](https://img.shields.io/badge/License-AGPL%20v3-blue.svg)](https://www.gnu.org/licenses/agpl-3.0)
[![Total alerts](https://img.shields.io/lgtm/alerts/g/openimis/openimis-fe-individual_js.svg?logo=lgtm&logoWidth=18)](https://lgtm.com/projects/g/openimis/openimis-fe-individual_js/alerts/)

## Main Menu Contributions
* **Beneficiares and Households** (individual.mainMenu translation key)

  **Individuals** (individual.menu.individuals key), displayed if user has the right `159001`
  **Groups** (individual.menu.groups key), displayed if user has the right `159001`

## Other Contributions
* `core.Router`: registering `individuals`, `individual`, routes in openIMIS client-side router

## Available Contribution Points
* `individual.TabPanel.label`, labels for tab panels displaying Individuals
* `individual.TabPanel.panel`, panels for tab panels displaying Individuals

## Dispatched Redux Actions
* `INDIVIDUAL_MUTATION_{REQ|ERR}`, sending a mutation
* `INDIVIDUAL_DELETE_INDIVIDUAL_RESP` receiving a result of delete Individual mutation
* `INDIVIDUAL_UPDATE_INDIVIDUAL_RESP` receiving a result of update Individual mutation
* `GROUP_DELETE_GROUP_RESP` receiving a result of delete Group mutation
* `GROUP_UPDATE_GROUP_RESP` receiving a result of update Group mutation
* `GROUP_INDIVIDUAL_DELETE_GROUP_INDIVIDUAL_RESP` receiving a result of delete GroupIndividual mutation
* `GROUP_INDIVIDUAL_UPDATE_GROUP_INDIVIDUAL_RESP` receiving a result of update GroupIndividual mutation
* `INDIVIDUAL_INDIVIDUALS_{REQ|RESP|ERR}` fetching Individuals (as triggered by the searcher)
* `INDIVIDUAL_INDIVIDUAL_{REQ|RESP|ERR}` fetching chosen Individual
* `GROUP_GROUPS_{REQ|RESP|ERR}` fetching Groups (as triggered by th searcher)
* `GROUP_GROUP_{REQ|RESP|ERR}` fetching chosen Group
* `GROUP_INDIVIDUAL_GROUP_INDIVIDUALS_{REQ|RESP|ERR}` fetching GroupIndividuals (as triggered by th searcher)
* `INDIVIDUAL_EXPORT_{REQ|RESP|ERR}` export of Individuals
* `GROUP_EXPORT_{REQ|RESP|ERR}` export of Groups
* `GROUP_INDIVIDUAL_EXPORT_{REQ|RESP|ERR}` export of GroupIndividuals
## Other Modules Listened Redux Actions
None

## Other Modules Redux State Bindings
* `state.core.user`, to access user info (rights,...)

## Configurations Options
* `fe-individual.business_details_enabled`: defaults to `false`. Set the JSON boolean `true` to show the read-only Business Details tab after Household History on every existing individual profile in that deployment, including individuals with zero programmes and no business answers. No enrolment or business-Yes condition is applied.
* `fe-individual.individual_default_tab`: the tab the Individual page opens on; defaults to `BenefitPlansListTab` (Programs). Set it when an installation removes that tab, e.g. `msrEtlKoboApplicationTab` for the Kobo application.
* `fe-individual."individual.TabPanel.label"` and `fe-individual."individual.TabPanel.panel"`: like any contribution key, set in the module configuration to replace this module's Individual page tabs; `[]` removes them all (Programs, Change log, Tasks, Benefits, Household history), leaving tabs other modules contribute.
* `fe-individual.group_export_fields`: group export fields; defaults to `["id", "code"]`.
* `fe-individual.group_export_field_labels`: map of field names to `individual` translation IDs; defaults to `{"id": "group.id", "code": "group.code"}`.
* `fe-individual.group_kyc_export`: optional object that enables the KYC group export when its `fields` array is non-empty. It accepts `fields`, `columnLabels` (field-to-translation-ID map), and optional `label`, `pickerLabel`, `pickerPubRef`, `pickerProps`, and `parameters`. It is omitted by default so installations without KYC support do not show the option.

The KYC export requires the configured fields and corresponding backend export support to be available in the installation.

## Household validation search filters (UAT-022)

The `fe-individual` frontend ModuleConfiguration (`layer=fe`, `is_exposed=true`)
can opt into two standard Household search controls:

```json
{
  "show_group_validation_status_filter": true,
  "show_group_validation_upload_date_filter": true
}
```

Both settings default to `false`. The status dropdown (All, Verified, Not verified)
and clearable upload-date picker appear immediately after Last Name. Missing
Location stays in the existing options row below the geographic selectors.

Status queries use the existing backend `validationStatus` argument. Upload date
matches the UTC calendar-date prefix of `Group.json_ext.validation_uploaded_at`;
it does not search `last_verified_date` (field-validation date), household update
time, or all historical upload attempts. Households without an upload timestamp
do not match a selected date. Clearing either control removes its restriction.
Search, pagination and CSV export merge upload-date predicates with Advanced
Filters into a single `customFilters` argument, preserving both interfaces' state.
The backend must support the existing string custom-filter protocol and
`validationStatus`; no new backend argument or database migration is needed.

### Business Details (UAT-023)

Deploy the supporting frontend, then merge this setting into the exposed `fe-individual`
ModuleConfiguration (`layer: fe`):

```json
{
  "business_details_enabled": true
}
```

The default individual tabs are Programs, Change log, Tasks, Benefits, Household
History, and Business Details. The new tab reads the already loaded individual's
`jsonExt`; it does not issue another query, update data, mark the form dirty, or
change the default opening tab. Show Additional Fields continues to display the
same underlying JSON. Reopen/reload a profile after a validation-list upload to
retrieve its latest saved answers.

| Individual JSON key | Profile label |
| --- | --- |
| `business_experience` | Does member have a business |
| `type_of_business` | Business Type / Priority Sector Alignment |
| `business_period` | Business Operating Period |
| `business_capital` | Business Capital |
| `business_skills` | Business Skills |

Both object and JSON-string representations are supported. Empty records retain
the tab with a clear message. Partial records show missing answers as Not captured;
empty dependent answers with business No show Not applicable. Existing dependent
answers are still displayed even when the business answer is No. Boolean and
numeric Yes/No representations are supported, and zero remains visible. Malformed
JSON shows an error within the tab; unsupported compound field values show
Unavailable without affecting the other answers.

These keys are shared by older business imports and current RMEP validation.
The tab displays current recorded values, not a programme-specific assessment or
upload history. Month-band and capital-band descriptions are shown as saved.
Numeric business periods display their value with “unit not recorded”; the view
does not infer months or convert older values. It does not infer an RMEP upload
date or approval from the individual's general modification date or validation status.

The feature inherits existing profile/query access. The deployment setting controls
presentation; it is not a new permission or a restriction on Show Additional Fields.
In a shared Jobs Now deployment, enabling it shows the tab on all accessible
individual profiles, not only enrolled RMEP participants.

Custom `individual.TabPanel.label` / `.panel` arrays still replace this module's
defaults. To include Business Details in a custom layout, add the published refs
`individual.BusinessDetailsTabLabel` and `individual.BusinessDetailsTabPanel` to
the respective arrays, keeping the label after Household History and the flag
enabled. Empty arrays, including the UMEP layout, continue to suppress the default
tabs. Omit the setting or set it to `false` to hide the tab without removing data.
