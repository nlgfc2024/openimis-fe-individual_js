import React from 'react';
import { Grid, Tab, Typography } from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import { PublishedComponent, useModulesManager, useTranslations } from '@openimis/fe-core';
import { BUSINESS_DETAILS_TAB_VALUE, INDIVIDUAL_MODULE_NAME } from '../constants';
import {
  BUSINESS_DETAILS_FIELDS, canShowBusinessDetails, formatBusinessField, parseBusinessDetails,
} from '../util/business-details';

const useStyles = makeStyles((theme) => ({
  content: { padding: theme.spacing(2) },
  details: { margin: 0, width: '100%' },
  field: { marginTop: theme.spacing(2) },
  answer: {
    margin: 0,
    marginTop: theme.spacing(0.5),
    whiteSpace: 'pre-wrap',
    overflowWrap: 'anywhere',
  },
}));

function BusinessDetailsTabLabel({
  onChange, tabStyle, isSelected, individual,
}) {
  const modulesManager = useModulesManager();
  const { formatMessage } = useTranslations(INDIVIDUAL_MODULE_NAME, modulesManager);
  if (!canShowBusinessDetails(modulesManager, individual)) return null;
  return (
    <Tab
      onChange={onChange}
      className={tabStyle(BUSINESS_DETAILS_TAB_VALUE)}
      selected={isSelected(BUSINESS_DETAILS_TAB_VALUE)}
      value={BUSINESS_DETAILS_TAB_VALUE}
      label={formatMessage('businessDetails.label')}
    />
  );
}

function BusinessDetailsTabPanel({ value, individual }) {
  const modulesManager = useModulesManager();
  const { formatMessageWithValues: translate } = useTranslations(INDIVIDUAL_MODULE_NAME, modulesManager);
  const classes = useStyles();
  if (!canShowBusinessDetails(modulesManager, individual) || value !== BUSINESS_DETAILS_TAB_VALUE) return null;
  const { status, data } = parseBusinessDetails(individual.jsonExt);

  return (
    <PublishedComponent
      pubRef="policyHolder.TabPanel"
      module={INDIVIDUAL_MODULE_NAME}
      index={BUSINESS_DETAILS_TAB_VALUE}
      value={value}
    >
      <div className={classes.content}>
        <Typography variant="h6" component="h2">{translate('businessDetails.label')}</Typography>
        <Typography variant="body2" color="textSecondary">{translate('businessDetails.description')}</Typography>
        {status === 'invalid' && (
          <Typography role="alert" className={classes.field}>{translate('businessDetails.error')}</Typography>
        )}
        {status === 'empty' && (
          <div className={classes.field}>
            <Typography>{translate('businessDetails.empty')}</Typography>
            <Typography variant="body2" color="textSecondary">{translate('businessDetails.emptyHint')}</Typography>
          </div>
        )}
        {status === 'ready' && (
          <Grid container component="dl" spacing={2} className={classes.details}>
            {BUSINESS_DETAILS_FIELDS.map((field) => (
              <Grid item component="div" xs={12} sm={field.fullWidth ? 12 : 6} key={field.key}>
                <Typography component="dt" variant="body2" color="textSecondary">{translate(field.label)}</Typography>
                <Typography component="dd" className={classes.answer}>
                  {formatBusinessField(field, data, translate)}
                </Typography>
              </Grid>
            ))}
          </Grid>
        )}
      </div>
    </PublishedComponent>
  );
}

export { BusinessDetailsTabLabel, BusinessDetailsTabPanel };
