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

## Programme-specific household search

Separate deployments can continue using the two boolean settings above. A
deployment serving several programmes can additionally configure:

```json
{
  "show_group_validation_status_filter": true,
  "show_group_validation_upload_date_filter": true,
  "group_search_validation_filters": {
    "showProgramPicker": true,
    "defaults": { "status": false, "uploadDate": false },
    "programmes": {
      "ACTUAL_RMEP_CODE": { "status": true, "uploadDate": true },
      "ACTUAL_UPG_CODE": { "status": true, "uploadDate": false }
    }
  }
}
```

Precedence is: legacy boolean settings, then `defaults`, then the selected
programme's explicit boolean overrides. Omitted override fields inherit. Keys
match the actual BenefitPlan `code` (trimmed, case-insensitive), never its display
name; use numeric codes where the deployment's programmes have numeric codes.
No selection and unmatched programmes use the defaults. The example codes above
are placeholders to replace with values from the target database. Setting
`showProgramPicker` to false omits the picker and retains deployment-level defaults.

The optional picker lists accessible household Benefit Plans using the existing
Social Protection picker and sends the selected plan's decoded ID through the
existing `benefitPlanId` query argument. Changing or clearing it also deletes
normal validation restrictions whose controls become hidden, while keeping name,
code, geography, Advanced Filters and still-visible validation criteria. Clear
Filters returns to the unselected deployment defaults.

A parent screen can instead pass `programme={{id, code}}` to `GroupSearcher`.
That fixed context supplies the membership query filter and visibility override,
hides the optional picker, and uses separate Searcher/cache state per programme.
Changing the parent context starts a fresh search, and Clear Filters retains its
fixed programme. `id` is the GraphQL ID; `code` is the real programme code.

Programme scope means **household membership in that Benefit Plan**. Validation
controls still search the household's current status and current recorded upload
timestamp; they do not assert that the assessment was performed for the selected
programme or search historical assessments. Backend programme/location access
checks remain authoritative. The existing KYC export dialog can deliberately
override membership scope with its own Phase selection, as before; normal CSV
export retains the search's selected programme and validation criteria.
