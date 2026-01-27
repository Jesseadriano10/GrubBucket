import { defineStore } from 'pinia'

export interface Restaurant {
  id: string
  place_id: string
  name: string
  address: string | null
  phone: string | null
  website: string | null
  latitude: number | null
  longitude: number | null
  price_level: number | null
  rating: number | null
  user_ratings_total: number | null
  types: string[]
  photo_url: string | null
  opening_hours: Record<string, unknown> | null
  distance_meters?: number
}

export interface BucketListItem {
  id: string
  group_id: string
  restaurant_id: string
  added_by: string
  status: 'want_to_try' | 'visited' | 'skip'
  notes: string | null
  added_at: string
  visited_at: string | null
  restaurant?: Restaurant
  added_by_profile?: {
    id: string
    display_name: string | null
    avatar_url: string | null
  }
}

export const useRestaurantsStore = defineStore('restaurants', () => {
  const searchResults = ref<Restaurant[]>([])
  const bucketList = ref<BucketListItem[]>([])
  const isSearching = ref(false)
  const isLoadingBucketList = ref(false)
  const searchError = ref<string | null>(null)

  // Search for restaurants
  async function searchRestaurants(params: {
    latitude: number
    longitude: number
    radius?: number
    query?: string
  }) {
    isSearching.value = true
    searchError.value = null

    try {
      const response = await $fetch('/api/restaurants/search', {
        method: 'POST',
        body: params
      })

      searchResults.value = response.restaurants
      return response
    } catch (e) {
      searchError.value = e instanceof Error ? e.message : 'Search failed'
      throw e
    } finally {
      isSearching.value = false
    }
  }

  // Fetch bucket list for a group
  async function fetchBucketList(groupId: string) {
    const client = useSupabaseClient()
    isLoadingBucketList.value = true

    try {
      const { data, error } = await client
        .from('bucket_list_items')
        .select(`
          *,
          restaurant:restaurants(*),
          added_by_profile:profiles!added_by(id, display_name, avatar_url)
        `)
        .eq('group_id', groupId)
        .order('added_at', { ascending: false })

      if (error) throw error
      bucketList.value = data
    } catch (e) {
      console.error('Error fetching bucket list:', e)
      throw e
    } finally {
      isLoadingBucketList.value = false
    }
  }

  // Add restaurant to bucket list
  async function addToBucketList(groupId: string, restaurantId: string, notes?: string) {
    const client = useSupabaseClient()
    const user = useSupabaseUser()

    if (!user.value) throw new Error('Must be logged in')

    const { data, error } = await client
      .from('bucket_list_items')
      .insert({
        group_id: groupId,
        restaurant_id: restaurantId,
        added_by: user.value.id,
        notes
      })
      .select(`
        *,
        restaurant:restaurants(*),
        added_by_profile:profiles!added_by(id, display_name, avatar_url)
      `)
      .single()

    if (error) throw error

    bucketList.value.unshift(data)
    return data
  }

  // Update bucket list item status
  async function updateBucketListItem(itemId: string, updates: {
    status?: 'want_to_try' | 'visited' | 'skip'
    notes?: string
    visited_at?: string
  }) {
    const client = useSupabaseClient()

    const { data, error } = await client
      .from('bucket_list_items')
      .update(updates)
      .eq('id', itemId)
      .select(`
        *,
        restaurant:restaurants(*),
        added_by_profile:profiles!added_by(id, display_name, avatar_url)
      `)
      .single()

    if (error) throw error

    const index = bucketList.value.findIndex(i => i.id === itemId)
    if (index !== -1) {
      bucketList.value[index] = data
    }

    return data
  }

  // Remove from bucket list
  async function removeFromBucketList(itemId: string) {
    const client = useSupabaseClient()

    const { error } = await client
      .from('bucket_list_items')
      .delete()
      .eq('id', itemId)

    if (error) throw error

    bucketList.value = bucketList.value.filter(i => i.id !== itemId)
  }

  // Get a random restaurant from bucket list (for spinning)
  function getRandomFromBucketList(status: 'want_to_try' | 'all' = 'want_to_try') {
    const eligible = status === 'all'
      ? bucketList.value
      : bucketList.value.filter(i => i.status === status)

    if (eligible.length === 0) return null

    const randomIndex = Math.floor(Math.random() * eligible.length)
    return eligible[randomIndex]
  }

  // Filter bucket list by distance
  function filterByDistance(
    latitude: number,
    longitude: number,
    maxDistanceMeters: number
  ) {
    return bucketList.value.filter((item) => {
      if (!item.restaurant?.latitude || !item.restaurant?.longitude) return false

      const distance = calculateDistance(
        latitude,
        longitude,
        item.restaurant.latitude,
        item.restaurant.longitude
      )

      return distance <= maxDistanceMeters
    })
  }

  // Haversine formula to calculate distance between two points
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

  function clearSearch() {
    searchResults.value = []
    searchError.value = null
  }

  function clearBucketList() {
    bucketList.value = []
  }

  return {
    searchResults,
    bucketList,
    isSearching,
    isLoadingBucketList,
    searchError,
    searchRestaurants,
    fetchBucketList,
    addToBucketList,
    updateBucketListItem,
    removeFromBucketList,
    getRandomFromBucketList,
    filterByDistance,
    clearSearch,
    clearBucketList
  }
})
