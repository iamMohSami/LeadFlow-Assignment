-- Create sessions table for Replit Auth
CREATE TABLE IF NOT EXISTS sessions (
    sid VARCHAR PRIMARY KEY,
    sess JSONB NOT NULL,
    expire TIMESTAMP NOT NULL
);

-- Create index for session expiration cleanup
CREATE INDEX IF NOT EXISTS IDX_session_expire ON sessions (expire);
