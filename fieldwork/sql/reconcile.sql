-- Select the revision at the FILE grain. A replaced row may disappear altogether.
CREATE VIEW current_files AS
WITH visible AS (
    SELECT d.*, max(revision) OVER (PARTITION BY period, service) AS latest
    FROM delivery AS d WHERE arrival <= (SELECT cutoff FROM replay)
)
SELECT id, period, service, revision FROM visible WHERE revision = latest;

CREATE VIEW variants AS
SELECT f.period, f.service, f.revision, r.line, r.local_id, r.zone, r.cents,
       count(*) AS copies
FROM current_files f JOIN receipt r ON f.id = r.delivery
GROUP BY f.period, f.service, f.revision, r.line, r.local_id, r.zone, r.cents;

-- An ambiguous line has no payable amount, even when one variant matches the catalog.
CREATE VIEW ledger AS
WITH grouped AS (
    SELECT period, service, revision, line, count(*) AS versions, sum(copies) AS copies,
           CASE WHEN count(*) = 1 THEN min(local_id) END AS local_id,
           CASE WHEN count(*) = 1 THEN min(zone) END AS zone,
           CASE WHEN count(*) = 1 THEN min(cents) END AS reported
    FROM variants
    GROUP BY period, service, revision, line
)
SELECT g.*, m.recording,
       CASE WHEN g.line > s.expected_lines THEN 'Unexpected line'
            WHEN g.versions > 1 THEN 'Conflicting rows'
            WHEN m.recording IS NULL THEN 'Unknown ID'
       END AS reason,
       CASE WHEN g.line <= s.expected_lines AND m.recording IS NOT NULL
            THEN g.reported END AS payable
FROM grouped g
JOIN manifest s USING (period, service)
LEFT JOIN mapping m USING (service, local_id);

CREATE VIEW close_status AS
WITH totals AS (
    SELECT period, service, revision, count(*) AS seen, count(reason) AS held,
           sum(copies - versions) AS retries, sum(payable) AS cents
    FROM ledger GROUP BY period, service, revision
)
SELECT e.*, t.revision, coalesce(t.seen, 0) AS seen, coalesce(t.held, 0) AS held,
       coalesce(t.retries, 0) AS retries, coalesce(t.cents, 0) AS cents,
       CASE WHEN t.seen IS NULL THEN 'Missing'
            WHEN t.held > 0 OR t.seen <> e.expected_lines THEN 'Review'
            ELSE 'Closed' END AS state
FROM manifest e LEFT JOIN totals t USING (period, service);
