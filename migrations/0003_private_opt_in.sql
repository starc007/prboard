-- Private repos are opt-in. 1 = the user granted the `repo` scope and chose to include private PRs.
ALTER TABLE users ADD COLUMN include_private INTEGER NOT NULL DEFAULT 0;
-- Everyone who signed in before this change granted the `repo` scope.
UPDATE users SET include_private = 1 WHERE id > 0;
