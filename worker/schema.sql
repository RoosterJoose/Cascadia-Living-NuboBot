CREATE TABLE IF NOT EXISTS receipts (id TEXT PRIMARY KEY, digest TEXT NOT NULL UNIQUE, payload TEXT NOT NULL, created TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'queued', contact TEXT, note TEXT, updated TEXT NOT NULL); CREATE INDEX IF NOT EXISTS pending ON receipts(state,created);
CREATE TABLE IF NOT EXISTS delivery_checks (id TEXT PRIMARY KEY, stage TEXT NOT NULL, http_status INTEGER NOT NULL, checked TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS operations_snapshot (slot INTEGER PRIMARY KEY CHECK(slot=1), checked TEXT NOT NULL, report TEXT NOT NULL);
CREATE VIEW IF NOT EXISTS intake_exceptions_v1 AS
SELECT r.id, r.state, r.created, r.updated,
 CASE WHEN r.state='review' THEN 'Check CRM before retry'
 WHEN r.state='accepted' THEN 'Missing contact or note'
 WHEN r.state='processing' THEN 'Inspect worker claim'
 ELSE 'Check scheduled delivery' END AS action,
 CASE WHEN d.checked>=r.updated OR r.state='review' THEN d.stage END AS failure_stage
FROM receipts r LEFT JOIN delivery_checks d ON d.id=r.id
WHERE r.state='review'
 OR (r.state='accepted' AND (coalesce(r.note,'')='' OR coalesce(r.contact,'')=''))
 OR (r.state IN ('pending','processing') AND (datetime(r.updated) IS NULL OR datetime(r.updated)<=datetime('now','-3 minutes')))
 OR r.state NOT IN ('accepted','pending','processing','review','preview');
