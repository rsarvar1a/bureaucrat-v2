-- How many games each Discord server has, by state. Read-only.
--
--   bun prodsql < docs/queries/games-by-server.sql
--
-- The database holds no server names: Bureaucrat knows a server only by its
-- id. `queues` is the nearest thing to a name it does hold, the names of the
-- server's queues, which usually say which community it is. For the real
-- name, look the id up in Discord (Developer Mode, then Copy Server ID on
-- the server you think it is).
--
-- `completed` leaves out withdrawn games, which were never played out; they
-- are counted on their own. `first` and `last` are when the server's first
-- and latest games were created.

SELECT g.guild AS server,
       coalesce((SELECT string_agg(q.name, ', ' ORDER BY q.name) FROM core."Queue" q WHERE q.guild = g.guild), '') AS queues,
       count(*) AS games,
       count(*) FILTER (WHERE g.state = 'completed' AND g."withdrawnAt" IS NULL) AS completed,
       count(*) FILTER (WHERE g.state = 'running') AS running,
       count(*) FILTER (WHERE g.state = 'signups') AS signups,
       count(*) FILTER (WHERE g."withdrawnAt" IS NOT NULL) AS withdrawn,
       min(g."createdAt")::date AS first,
       max(g."createdAt")::date AS last
FROM core."Game" g
GROUP BY g.guild
ORDER BY games DESC, g.guild;
