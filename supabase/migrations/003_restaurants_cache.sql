-- =============================================
-- Restaurant Picker - Restaurants Cache & Bucket Lists
-- =============================================
-- This table caches restaurant data from Google Places API
-- to minimize API calls and enable geospatial queries.

-- Enable PostGIS extension for geospatial queries
CREATE EXTENSION IF NOT EXISTS postgis;

-- =============================================
-- 1. CACHED RESTAURANTS TABLE
-- Stores restaurant data from Google Places API
-- =============================================
CREATE TABLE public.restaurants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Google Places identifiers
  place_id TEXT UNIQUE NOT NULL,  -- Google Places ID (primary lookup key)
  
  -- Basic info
  name TEXT NOT NULL,
  address TEXT,
  phone TEXT,
  website TEXT,
  
  -- Location (PostGIS point for geospatial queries)
  location GEOGRAPHY(POINT, 4326),  -- Stores lat/lng as geography type
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  
  -- Restaurant details
  price_level INTEGER CHECK (price_level BETWEEN 0 AND 4),  -- 0=Free, 1=$, 2=$$, 3=$$$, 4=$$$$
  rating DECIMAL(2, 1) CHECK (rating BETWEEN 0 AND 5),
  user_ratings_total INTEGER DEFAULT 0,
  
  -- Categories/types (stored as array)
  types TEXT[] DEFAULT '{}',
  
  -- Images
  photo_reference TEXT,  -- Google Places photo reference
  photo_url TEXT,        -- Cached photo URL
  
  -- Operating hours (JSON for flexibility)
  opening_hours JSONB,
  
  -- Cache metadata
  cached_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  cache_expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '30 days') NOT NULL,
  last_accessed_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  access_count INTEGER DEFAULT 1,
  
  -- Source tracking
  source TEXT DEFAULT 'google_places' CHECK (source IN ('google_places', 'manual', 'yelp'))
);

-- Indexes for efficient lookups
CREATE INDEX idx_restaurants_place_id ON public.restaurants(place_id);
CREATE INDEX idx_restaurants_location ON public.restaurants USING GIST(location);
CREATE INDEX idx_restaurants_rating ON public.restaurants(rating DESC);
CREATE INDEX idx_restaurants_cache_expires ON public.restaurants(cache_expires_at);
CREATE INDEX idx_restaurants_types ON public.restaurants USING GIN(types);

-- =============================================
-- 2. BUCKET LIST ITEMS TABLE
-- Restaurants saved to group bucket lists
-- =============================================
CREATE TABLE public.bucket_list_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  added_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  
  -- Item status
  status TEXT NOT NULL DEFAULT 'want_to_try' CHECK (status IN ('want_to_try', 'visited', 'skip')),
  
  -- Optional notes
  notes TEXT,
  
  -- Timestamps
  added_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  visited_at TIMESTAMPTZ,
  
  -- Prevent duplicate entries per group
  UNIQUE(group_id, restaurant_id)
);

CREATE INDEX idx_bucket_list_group ON public.bucket_list_items(group_id);
CREATE INDEX idx_bucket_list_restaurant ON public.bucket_list_items(restaurant_id);
CREATE INDEX idx_bucket_list_status ON public.bucket_list_items(status);

-- =============================================
-- 3. SEARCH HISTORY TABLE
-- Track searches to avoid redundant API calls
-- =============================================
CREATE TABLE public.search_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Search parameters (used as cache key)
  search_query TEXT,              -- Text query if any
  location GEOGRAPHY(POINT, 4326), -- Center point of search
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  radius_meters INTEGER,          -- Search radius
  
  -- Cache metadata
  result_count INTEGER DEFAULT 0,
  cached_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  cache_expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '24 hours') NOT NULL
);

CREATE INDEX idx_search_cache_location ON public.search_cache USING GIST(location);
CREATE INDEX idx_search_cache_expires ON public.search_cache(cache_expires_at);

-- =============================================
-- 4. SEARCH RESULTS JUNCTION TABLE
-- Links searches to their restaurant results
-- =============================================
CREATE TABLE public.search_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  search_id UUID NOT NULL REFERENCES public.search_cache(id) ON DELETE CASCADE,
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  rank INTEGER,  -- Order in original results
  
  UNIQUE(search_id, restaurant_id)
);

CREATE INDEX idx_search_results_search ON public.search_results(search_id);

-- =============================================
-- FUNCTIONS
-- =============================================

-- Function to find nearby restaurants from cache
CREATE OR REPLACE FUNCTION find_nearby_restaurants(
  search_lat DECIMAL,
  search_lng DECIMAL,
  radius_meters INTEGER DEFAULT 5000,
  limit_count INTEGER DEFAULT 50
)
RETURNS TABLE (
  id UUID,
  place_id TEXT,
  name TEXT,
  address TEXT,
  latitude DECIMAL,
  longitude DECIMAL,
  rating DECIMAL,
  price_level INTEGER,
  types TEXT[],
  photo_url TEXT,
  distance_meters DOUBLE PRECISION
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    r.id,
    r.place_id,
    r.name,
    r.address,
    r.latitude,
    r.longitude,
    r.rating,
    r.price_level,
    r.types,
    r.photo_url,
    ST_Distance(
      r.location,
      ST_SetSRID(ST_MakePoint(search_lng, search_lat), 4326)::geography
    ) AS distance_meters
  FROM public.restaurants r
  WHERE 
    r.cache_expires_at > NOW()
    AND ST_DWithin(
      r.location,
      ST_SetSRID(ST_MakePoint(search_lng, search_lat), 4326)::geography,
      radius_meters
    )
  ORDER BY distance_meters
  LIMIT limit_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to update restaurant access stats
CREATE OR REPLACE FUNCTION update_restaurant_access(p_restaurant_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE public.restaurants
  SET 
    last_accessed_at = NOW(),
    access_count = access_count + 1
  WHERE id = p_restaurant_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if search is cached
CREATE OR REPLACE FUNCTION check_search_cache(
  search_lat DECIMAL,
  search_lng DECIMAL,
  radius_meters INTEGER,
  max_distance_meters INTEGER DEFAULT 500  -- How close the cached search needs to be
)
RETURNS UUID AS $$
DECLARE
  cached_search_id UUID;
BEGIN
  SELECT sc.id INTO cached_search_id
  FROM public.search_cache sc
  WHERE 
    sc.cache_expires_at > NOW()
    AND sc.radius_meters >= radius_meters
    AND ST_DWithin(
      sc.location,
      ST_SetSRID(ST_MakePoint(search_lng, search_lat), 4326)::geography,
      max_distance_meters
    )
  ORDER BY sc.cached_at DESC
  LIMIT 1;
  
  RETURN cached_search_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================

ALTER TABLE public.restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bucket_list_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.search_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.search_results ENABLE ROW LEVEL SECURITY;

-- Restaurants are readable by everyone (public cache)
CREATE POLICY "Restaurants are viewable by everyone"
  ON public.restaurants FOR SELECT
  USING (true);

-- Only server can insert/update restaurants (via service role)
CREATE POLICY "Service role can manage restaurants"
  ON public.restaurants FOR ALL
  USING (auth.role() = 'service_role');

-- Bucket list items - members can view their group's items
CREATE POLICY "Members can view bucket list"
  ON public.bucket_list_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.group_members
      WHERE group_id = bucket_list_items.group_id
      AND user_id = auth.uid()
    )
  );

-- Members can add to bucket list
CREATE POLICY "Members can add to bucket list"
  ON public.bucket_list_items FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.group_members
      WHERE group_id = bucket_list_items.group_id
      AND user_id = auth.uid()
    )
    AND auth.uid() = added_by
  );

-- Members can update bucket list items
CREATE POLICY "Members can update bucket list"
  ON public.bucket_list_items FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.group_members
      WHERE group_id = bucket_list_items.group_id
      AND user_id = auth.uid()
    )
  );

-- Item adder or leader can delete
CREATE POLICY "Adder or leader can delete bucket items"
  ON public.bucket_list_items FOR DELETE
  USING (
    auth.uid() = added_by
    OR EXISTS (
      SELECT 1 FROM public.group_members
      WHERE group_id = bucket_list_items.group_id
      AND user_id = auth.uid()
      AND role = 'leader'
    )
  );

-- Search cache is readable by everyone
CREATE POLICY "Search cache is viewable by everyone"
  ON public.search_cache FOR SELECT
  USING (true);

CREATE POLICY "Service role can manage search cache"
  ON public.search_cache FOR ALL
  USING (auth.role() = 'service_role');

-- Search results readable by everyone
CREATE POLICY "Search results are viewable by everyone"
  ON public.search_results FOR SELECT
  USING (true);

CREATE POLICY "Service role can manage search results"
  ON public.search_results FOR ALL
  USING (auth.role() = 'service_role');
