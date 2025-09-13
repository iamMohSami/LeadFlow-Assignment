-- Create buyer_history table for audit trail
CREATE TABLE IF NOT EXISTS buyer_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    buyer_id UUID NOT NULL REFERENCES buyers(id) ON DELETE CASCADE,
    changed_by VARCHAR NOT NULL REFERENCES users(id),
    changed_at TIMESTAMP DEFAULT NOW(),
    diff JSONB NOT NULL
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_buyer_history_buyer_id ON buyer_history (buyer_id);
CREATE INDEX IF NOT EXISTS idx_buyer_history_changed_at ON buyer_history (changed_at DESC);
CREATE INDEX IF NOT EXISTS idx_buyer_history_changed_by ON buyer_history (changed_by);

-- Create GIN index for JSONB diff column
CREATE INDEX IF NOT EXISTS idx_buyer_history_diff ON buyer_history USING GIN (diff);

-- Create partial index for recent changes (last 30 days)
CREATE INDEX IF NOT EXISTS idx_buyer_history_recent ON buyer_history (buyer_id, changed_at DESC) 
WHERE changed_at > NOW() - INTERVAL '30 days';
