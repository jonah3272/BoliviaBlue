-- BigQuery Standard SQL. Substitute the actual project, dataset, experiment
-- and complete day range. Export newline-delimited JSON, including nulls.
-- Use only the daily tables. Avoid overlap with intraday exports.
WITH events AS (
  SELECT event_name AS event, event_timestamp AS micros,
    (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'mb_doc') AS doc,
    (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'mb_test') AS experiment,
    (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'mb_arm') AS arm,
    (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'mb_mode') AS mode,
    (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'mb_lang') AS lang,
    (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'mb_stage') AS stage,
    (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'metric_name') AS metric,
    (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'metric_id') AS metric_id,
    (SELECT COALESCE(value.double_value, value.float_value, CAST(value.int_value AS FLOAT64))
     FROM UNNEST(event_params) WHERE key = 'metric_value') AS score,
    (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'partner') AS partner,
    (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'placement') AS placement,
    (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'offer_id') AS offer,
    (SELECT value.string_value FROM UNNEST(event_params) WHERE key = 'variant') AS variant
  FROM `PROJECT.analytics_PROPERTY.events_*`
  WHERE _TABLE_SUFFIX BETWEEN '20270101' AND '20270114'
    AND event_name IN ('mb_assigned','mb_stage','offer_viewed','referral_clicked','web_vital')
)
SELECT * FROM events WHERE experiment = 'guide_v1' AND doc IS NOT NULL
