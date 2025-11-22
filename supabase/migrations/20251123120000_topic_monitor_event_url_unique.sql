-- Remove any existing duplicates so the unique constraint can be added safely.
DELETE FROM topic_monitor_events t1
USING topic_monitor_events t2
WHERE t1.id < t2.id
  AND t1.topic_monitor_id = t2.topic_monitor_id
  AND t1.url IS NOT DISTINCT FROM t2.url;

ALTER TABLE topic_monitor_events
ADD CONSTRAINT topic_monitor_events_topic_monitor_id_url_unique
UNIQUE (topic_monitor_id, url);
