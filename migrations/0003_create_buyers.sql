-- Create enums for buyer fields
DO $$ BEGIN
    CREATE TYPE city AS ENUM ('Chandigarh', 'Mohali', 'Zirakpur', 'Panchkula', 'Other');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE property_type AS ENUM ('Apartment', 'Villa', 'Plot', 'Office', 'Retail');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE bhk AS ENUM ('1', '2', '3', '4', 'Studio');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE purpose AS ENUM ('Buy', 'Rent');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE timeline AS ENUM ('0-3m', '3-6m', '>6m', 'Exploring');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE source AS ENUM ('Website', 'Referral', 'Walk-in', 'Call', 'Other');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE status AS ENUM ('New', 'Qualified', 'Contacted', 'Visited', 'Negotiation', 'Converted', 'Dropped');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Create buyers table
CREATE TABLE IF NOT EXISTS buyers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(80) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(15) NOT NULL,
    city city NOT NULL,
    property_type property_type NOT NULL,
    bhk bhk,
    purpose purpose NOT NULL,
    budget_min INTEGER,
    budget_max INTEGER,
    timeline timeline NOT NULL,
    source source NOT NULL,
    status status NOT NULL DEFAULT 'New',
    notes TEXT,
    tags TEXT[],
    owner_id VARCHAR NOT NULL REFERENCES users(id),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_buyers_owner_id ON buyers (owner_id);
CREATE INDEX IF NOT EXISTS idx_buyers_status ON buyers (status);
CREATE INDEX IF NOT EXISTS idx_buyers_city ON buyers (city);
CREATE INDEX IF NOT EXISTS idx_buyers_property_type ON buyers (property_type);
CREATE INDEX IF NOT EXISTS idx_buyers_timeline ON buyers (timeline);
CREATE INDEX IF NOT EXISTS idx_buyers_updated_at ON buyers (updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_buyers_created_at ON buyers (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_buyers_full_name ON buyers (full_name);
CREATE INDEX IF NOT EXISTS idx_buyers_phone ON buyers (phone);
CREATE INDEX IF NOT EXISTS idx_buyers_email ON buyers (email) WHERE email IS NOT NULL;

-- Create GIN index for full-text search on multiple columns
CREATE INDEX IF NOT EXISTS idx_buyers_search ON buyers USING GIN (
    to_tsvector('english', full_name || ' ' || COALESCE(email, '') || ' ' || phone || ' ' || COALESCE(notes, ''))
);

-- Add constraints
ALTER TABLE buyers ADD CONSTRAINT IF NOT EXISTS chk_budget_min_positive CHECK (budget_min >= 0);
ALTER TABLE buyers ADD CONSTRAINT IF NOT EXISTS chk_budget_max_positive CHECK (budget_max >= 0);
ALTER TABLE buyers ADD CONSTRAINT IF NOT EXISTS chk_budget_max_gte_min CHECK (budget_max IS NULL OR budget_min IS NULL OR budget_max >= budget_min);
ALTER TABLE buyers ADD CONSTRAINT IF NOT EXISTS chk_full_name_length CHECK (char_length(full_name) >= 2);
ALTER TABLE buyers ADD CONSTRAINT IF NOT EXISTS chk_phone_format CHECK (phone ~ '^[0-9]{10,15}$');
ALTER TABLE buyers ADD CONSTRAINT IF NOT EXISTS chk_notes_length CHECK (notes IS NULL OR char_length(notes) <= 1000);
ALTER TABLE buyers ADD CONSTRAINT IF NOT EXISTS chk_bhk_required_for_residential 
    CHECK (
        (property_type IN ('Apartment', 'Villa') AND bhk IS NOT NULL) OR 
        (property_type NOT IN ('Apartment', 'Villa'))
    );
