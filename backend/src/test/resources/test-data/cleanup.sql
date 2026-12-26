-- Delete data from all tables to have a fresh test environment ---

TRUNCATE TABLE workspace_group_workspaces CASCADE;
TRUNCATE TABLE workspace_groups CASCADE;
TRUNCATE TABLE workspace_members CASCADE;
TRUNCATE TABLE refresh_tokens CASCADE;
TRUNCATE TABLE workspaces CASCADE;
TRUNCATE TABLE users CASCADE;
TRUNCATE TABLE tasks CASCADE;