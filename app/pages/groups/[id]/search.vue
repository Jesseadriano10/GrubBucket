<script setup lang="ts">
const route = useRoute()
const groupsStore = useGroupsStore()
const restaurantsStore = useRestaurantsStore()
const toast = useToast()

const groupId = route.params.id as string

useSeoMeta({
  title: 'Search Restaurants - GrubBucket'
})

// Fetch group data
onMounted(async () => {
  if (!groupsStore.currentGroup || groupsStore.currentGroup.id !== groupId) {
    await groupsStore.fetchGroup(groupId)
  }
  await restaurantsStore.fetchBucketList(groupId)
})

const group = computed(() => groupsStore.currentGroup)

// Search state
const searchQuery = ref('')
const searchRadius = ref(5000) // 5km default
const isUsingLocation = ref(false)
const userLocation = ref<{ latitude: number; longitude: number } | null>(null)
const locationError = ref<string | null>(null)

// Manual location input
const manualLocation = ref('')
const isGeocodingLocation = ref(false)

// Get user's current location
async function getUserLocation() {
  isUsingLocation.value = true
  locationError.value = null

  try {
    const position = await new Promise<GeolocationPosition>((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 10000
      })
    })

    userLocation.value = {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude
    }
  } catch (error) {
    locationError.value = 'Could not get your location. Please enter a location manually.'
    console.error('Geolocation error:', error)
  } finally {
    isUsingLocation.value = false
  }
}

// Geocode manual location (simplified - in production use Google Geocoding API)
async function geocodeLocation() {
  if (!manualLocation.value.trim()) return

  isGeocodingLocation.value = true
  try {
    // For now, use a simple geocoding approach
    // In production, you'd call Google Geocoding API
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(manualLocation.value)}`
    )
    const data = await response.json()

    if (data.length > 0) {
      userLocation.value = {
        latitude: parseFloat(data[0].lat),
        longitude: parseFloat(data[0].lon)
      }
      locationError.value = null
    } else {
      locationError.value = 'Could not find that location. Try a different search.'
    }
  } catch {
    locationError.value = 'Error looking up location.'
  } finally {
    isGeocodingLocation.value = false
  }
}

// Search restaurants
async function searchRestaurants() {
  if (!userLocation.value) {
    locationError.value = 'Please set a location first'
    return
  }

  try {
    await restaurantsStore.searchRestaurants({
      latitude: userLocation.value.latitude,
      longitude: userLocation.value.longitude,
      radius: searchRadius.value,
      query: searchQuery.value || undefined
    })
  } catch {
    toast.add({
      title: 'Search Failed',
      description: 'Could not search for restaurants. Please try again.',
      color: 'error'
    })
  }
}

// Check if restaurant is already in bucket list
function isInBucketList(placeId: string): boolean {
  return restaurantsStore.bucketList.some(
    item => item.restaurant?.place_id === placeId
  )
}

// Add to bucket list
const addingIds = ref<Set<string>>(new Set())

async function addToBucketList(restaurantId: string) {
  addingIds.value.add(restaurantId)
  try {
    await restaurantsStore.addToBucketList(groupId, restaurantId)
    toast.add({
      title: 'Added!',
      description: 'Restaurant added to bucket list',
      color: 'success'
    })
  } catch (error: unknown) {
    toast.add({
      title: 'Error',
      description: error instanceof Error ? error.message : 'Could not add restaurant',
      color: 'error'
    })
  } finally {
    addingIds.value.delete(restaurantId)
  }
}

// Radius options
const radiusOptions = [
  { label: '1 km', value: 1000 },
  { label: '2 km', value: 2000 },
  { label: '5 km', value: 5000 },
  { label: '10 km', value: 10000 },
  { label: '25 km', value: 25000 }
]

// Format distance
function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)}m`
  }
  return `${(meters / 1000).toFixed(1)}km`
}
</script>

<template>
  <UContainer class="py-8">
    <div class="mb-6">
      <UButton :to="`/groups/${groupId}`" variant="ghost" icon="i-lucide-arrow-left" class="mb-2">
        Back to {{ group?.name || 'Group' }}
      </UButton>
      <h1 class="text-2xl font-bold">
        Search Restaurants
      </h1>
      <p class="text-muted mt-1">
        Find restaurants to add to your group's bucket list
      </p>
    </div>

    <!-- Search Controls -->
    <UCard class="mb-6">
      <div class="space-y-4">
        <!-- Location -->
        <div>
          <label class="block text-sm font-medium mb-2">Location</label>
          <div class="flex gap-2">
            <UInput
              v-model="manualLocation"
              placeholder="Enter city or address"
              icon="i-lucide-map-pin"
              class="flex-1"
              @keyup.enter="geocodeLocation"
            />
            <UButton
              :loading="isGeocodingLocation"
              variant="outline"
              color="neutral"
              @click="geocodeLocation"
            >
              Search
            </UButton>
            <UButton
              :loading="isUsingLocation"
              variant="outline"
              color="neutral"
              icon="i-lucide-locate"
              @click="getUserLocation"
            >
              Use My Location
            </UButton>
          </div>
          <p v-if="userLocation" class="text-sm text-success mt-2">
            ✓ Location set ({{ userLocation.latitude.toFixed(4) }}, {{ userLocation.longitude.toFixed(4) }})
          </p>
          <p v-if="locationError" class="text-sm text-error mt-2">
            {{ locationError }}
          </p>
        </div>

        <!-- Search Query & Radius -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div class="md:col-span-2">
            <label class="block text-sm font-medium mb-2">Search (optional)</label>
            <UInput
              v-model="searchQuery"
              placeholder="e.g., sushi, pizza, Italian..."
              icon="i-lucide-search"
            />
          </div>
          <div>
            <label class="block text-sm font-medium mb-2">Radius</label>
            <USelect
              v-model="searchRadius"
              :items="radiusOptions"
              value-key="value"
            />
          </div>
        </div>

        <UButton
          :loading="restaurantsStore.isSearching"
          :disabled="!userLocation"
          @click="searchRestaurants"
        >
          <UIcon name="i-lucide-search" class="w-4 h-4 mr-2" />
          Search Restaurants
        </UButton>
      </div>
    </UCard>

    <!-- Search Results -->
    <div v-if="restaurantsStore.isSearching" class="flex justify-center py-12">
      <UIcon name="i-lucide-loader-2" class="w-8 h-8 animate-spin text-primary" />
    </div>

    <div v-else-if="restaurantsStore.searchError" class="text-center py-12">
      <UIcon name="i-lucide-alert-circle" class="w-12 h-12 mx-auto text-error mb-4" />
      <p class="text-error">
        {{ restaurantsStore.searchError }}
      </p>
    </div>

    <div v-else-if="restaurantsStore.searchResults.length > 0">
      <div class="flex items-center justify-between mb-4">
        <h2 class="font-semibold">
          {{ restaurantsStore.searchResults.length }} restaurants found
        </h2>
        <UButton
          variant="ghost"
          size="sm"
          @click="restaurantsStore.clearSearch"
        >
          Clear Results
        </UButton>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <UCard
          v-for="restaurant in restaurantsStore.searchResults"
          :key="restaurant.id"
        >
          <div class="flex gap-4">
            <!-- Image -->
            <div class="shrink-0">
              <img
                v-if="restaurant.photo_url"
                :src="restaurant.photo_url"
                :alt="restaurant.name"
                class="w-20 h-20 object-cover rounded-lg"
              >
              <div v-else class="w-20 h-20 bg-muted/50 rounded-lg flex items-center justify-center">
                <UIcon name="i-lucide-utensils" class="w-6 h-6 text-muted" />
              </div>
            </div>

            <!-- Info -->
            <div class="flex-1 min-w-0">
              <h3 class="font-semibold truncate">
                {{ restaurant.name }}
              </h3>
              <p v-if="restaurant.address" class="text-sm text-muted truncate">
                {{ restaurant.address }}
              </p>

              <div class="flex flex-wrap items-center gap-2 mt-2 text-sm text-muted">
                <span v-if="restaurant.rating" class="flex items-center gap-1">
                  <UIcon name="i-lucide-star" class="w-4 h-4 text-yellow-500" />
                  {{ restaurant.rating }}
                </span>
                <span v-if="restaurant.price_level">
                  {{ '$'.repeat(restaurant.price_level) }}
                </span>
                <span v-if="restaurant.distance_meters" class="flex items-center gap-1">
                  <UIcon name="i-lucide-map-pin" class="w-4 h-4" />
                  {{ formatDistance(restaurant.distance_meters) }}
                </span>
              </div>
            </div>

            <!-- Add Button -->
            <div class="shrink-0">
              <UButton
                v-if="isInBucketList(restaurant.place_id)"
                disabled
                variant="soft"
                color="success"
                size="sm"
              >
                <UIcon name="i-lucide-check" class="w-4 h-4" />
              </UButton>
              <UButton
                v-else
                :loading="addingIds.has(restaurant.id)"
                variant="soft"
                size="sm"
                @click="addToBucketList(restaurant.id)"
              >
                <UIcon name="i-lucide-plus" class="w-4 h-4" />
              </UButton>
            </div>
          </div>
        </UCard>
      </div>
    </div>

    <div v-else class="text-center py-12 text-muted">
      <UIcon name="i-lucide-search" class="w-12 h-12 mx-auto mb-4 opacity-50" />
      <p>Set a location and search to find restaurants</p>
    </div>
  </UContainer>
</template>
