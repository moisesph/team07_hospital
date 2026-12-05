BEGIN;

WITH unique_email_matches AS (
  SELECT
    u.id AS user_id,
    MIN(p.id) AS patient_id
  FROM users AS u
  JOIN patients AS p
    ON lower(trim(p.email)) = lower(trim(u.email))
  WHERE u.role = 'patient'
    AND u.patient_id IS NULL
  GROUP BY u.id
  HAVING COUNT(*) = 1
)
UPDATE users AS u
SET patient_id = matches.patient_id
FROM unique_email_matches AS matches
WHERE u.id = matches.user_id
  AND u.patient_id IS NULL
  AND NOT EXISTS (
    SELECT 1
    FROM users AS linked
    WHERE linked.patient_id = matches.patient_id
  );

COMMIT;
