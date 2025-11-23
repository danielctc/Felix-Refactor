-- Add unique constraint to monitor_updates to prevent duplicate entries
-- and enable proper upsert operations
ALTER TABLE monitor_updates 
ADD CONSTRAINT monitor_updates_monitor_source_unique 
UNIQUE (monitor_id, source_url);