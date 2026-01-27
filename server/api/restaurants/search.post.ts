import { createClient } from '@supabase/supabase-js'

interface GooglePlaceResult {
  place_id: string
  name: string
  formatted_address?: string
  geometry?: {
    location: {
      lat: number
      lng: number
    }
  }
  rating?: number
  user_ratings_total?: number
  price_level?: number
  types?: string[]
  photos?: Array<{
    photo_reference: string
  }>
  opening_hours?: {
    open_now?: boolean
    weekday_text?: string[]
  }
}

interface SearchParams {
  latitude: number
  longitude: number
  radius?: number
  query?: string
}

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const body = await readBody<SearchParams>(event)

  const { latitude, longitude, radius = 5000, query } = body

  if (!latitude || !longitude) {
    throw createError({
      statusCode: 400,
      message: 'Latitude and longitude are required'
    })
  }

  // Create Supabase client with service role key for writing
  const supabase = createClient(
    process.env.SUPABASE_URL!,
    config.supabaseServiceKey || process.env.SUPABASE_SERVICE_KEY!
  )

  // First, check if we have cached results for this search area
  const { data: cachedSearchId } = await supabase.rpc('check_search_cache', {
    search_lat: latitude,
    search_lng: longitude,
    radius_meters: radius,
    max_distance_meters: 500 // Consider cached if within 500m of same search
  })

  // If we have a cached search, return those results
  if (cachedSearchId) {
    const { data: cachedResults } = await supabase
      .from('search_results')
      .select(`
        rank,
        restaurant:restaurants(*)
      `)
      .eq('search_id', cachedSearchId)
      .order('rank', { ascending: true })

    if (cachedResults && cachedResults.length > 0) {
      // Calculate distances for cached results
      const restaurants = cachedResults.map((r) => {
        const rest = r.restaurant as Record<string, unknown>
        return {
          ...rest,
          distance_meters: calculateDistance(
            latitude,
            longitude,
            rest.latitude as number,
            rest.longitude as number
          )
        }
      })

      return {
        restaurants,
        cached: true,
        cache_id: cachedSearchId
      }
    }
  }

  // Also check for nearby restaurants in cache (even without exact search match)
  const { data: nearbyRestaurants } = await supabase.rpc('find_nearby_restaurants', {
    search_lat: latitude,
    search_lng: longitude,
    radius_meters: radius,
    limit_count: 50
  })

  // If we have enough cached restaurants, return them without API call
  if (nearbyRestaurants && nearbyRestaurants.length >= 10) {
    return {
      restaurants: nearbyRestaurants,
      cached: true,
      cache_type: 'nearby'
    }
  }

  // No sufficient cache - call Google Places API
  if (!config.googlePlacesApiKey) {
    throw createError({
      statusCode: 500,
      message: 'Google Places API key not configured'
    })
  }

  // Build Google Places Nearby Search URL
  const baseUrl = 'https://maps.googleapis.com/maps/api/place/nearbysearch/json'
  const params = new URLSearchParams({
    location: `${latitude},${longitude}`,
    radius: radius.toString(),
    type: 'restaurant',
    key: config.googlePlacesApiKey
  })

  if (query) {
    params.set('keyword', query)
  }

  const response = await fetch(`${baseUrl}?${params}`)
  const data = await response.json()

  if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
    throw createError({
      statusCode: 500,
      message: `Google Places API error: ${data.status}`
    })
  }

  const results: GooglePlaceResult[] = data.results || []

  // Cache the search
  const { data: searchRecord } = await supabase
    .from('search_cache')
    .insert({
      search_query: query || null,
      latitude,
      longitude,
      location: `POINT(${longitude} ${latitude})`,
      radius_meters: radius,
      result_count: results.length
    })
    .select('id')
    .single()

  // Process and cache each restaurant
  const restaurants = []

  for (let i = 0; i < results.length; i++) {
    const place = results[i]

    // Build photo URL if available
    let photoUrl = null
    if (place.photos?.[0]?.photo_reference) {
      photoUrl = `https://maps.googleapis.com/maps/api/place/photo?maxwidth=400&photo_reference=${place.photos[0].photo_reference}&key=${config.googlePlacesApiKey}`
    }

    const restaurantData = {
      place_id: place.place_id,
      name: place.name,
      address: place.formatted_address || null,
      latitude: place.geometry?.location.lat || null,
      longitude: place.geometry?.location.lng || null,
      location: place.geometry
        ? `POINT(${place.geometry.location.lng} ${place.geometry.location.lat})`
        : null,
      rating: place.rating || null,
      user_ratings_total: place.user_ratings_total || null,
      price_level: place.price_level || null,
      types: place.types || [],
      photo_reference: place.photos?.[0]?.photo_reference || null,
      photo_url: photoUrl,
      opening_hours: place.opening_hours || null
    }

    // Upsert restaurant (update if exists, insert if not)
    const { data: restaurant, error } = await supabase
      .from('restaurants')
      .upsert(restaurantData, {
        onConflict: 'place_id',
        ignoreDuplicates: false
      })
      .select()
      .single()

    if (!error && restaurant) {
      // Link to search results
      if (searchRecord) {
        await supabase.from('search_results').insert({
          search_id: searchRecord.id,
          restaurant_id: restaurant.id,
          rank: i
        })
      }

      restaurants.push({
        ...restaurant,
        distance_meters: calculateDistance(
          latitude,
          longitude,
          restaurant.latitude,
          restaurant.longitude
        )
      })
    }
  }

  // Sort by distance
  restaurants.sort((a, b) => (a.distance_meters || 0) - (b.distance_meters || 0))

  return {
    restaurants,
    cached: false,
    total: results.length
  }
})

// Haversine formula for distance calculation
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000 // Earth's radius in meters
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

function toRad(deg: number): number {
  return deg * (Math.PI / 180)
}
