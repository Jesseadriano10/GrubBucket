<script setup lang="ts">
import type { BucketListItem } from '~/stores/restaurants'

const route = useRoute()
const groupsStore = useGroupsStore()
const restaurantsStore = useRestaurantsStore()
const client = useSupabaseClient()
const user = useSupabaseUser()
const toast = useToast()

const groupId = route.params.id as string

useSeoMeta({
  title: 'Pick Restaurant - GrubBucket'
})

// Fetch data
onMounted(async () => {
  if (!groupsStore.currentGroup || groupsStore.currentGroup.id !== groupId) {
    await groupsStore.fetchGroup(groupId)
  }
  await restaurantsStore.fetchBucketList(groupId)
})

const group = computed(() => groupsStore.currentGroup)
const eligibleItems = computed(() =>
  restaurantsStore.bucketList.filter(i => i.status === 'want_to_try')
)

// Picker state
const isSpinning = ref(false)
const spinDuration = 3000 // 3 seconds
const selectedItem = ref<BucketListItem | null>(null)
const currentHighlight = ref<number>(-1)

// Spin animation
async function spin() {
  if (eligibleItems.value.length === 0) {
    toast.add({
      title: 'No restaurants to pick from',
      description: 'Add some restaurants to your bucket list first!',
      color: 'warning'
    })
    return
  }

  isSpinning.value = true
  selectedItem.value = null

  // Animate through items
  const totalSpins = 20 + Math.floor(Math.random() * 10)
  let currentSpin = 0
  const baseDelay = 50
  const maxDelay = 300

  const spinInterval = () => {
    currentHighlight.value = currentSpin % eligibleItems.value.length
    currentSpin++

    if (currentSpin < totalSpins) {
      // Gradually slow down
      const progress = currentSpin / totalSpins
      const delay = baseDelay + (maxDelay - baseDelay) * Math.pow(progress, 2)
      setTimeout(spinInterval, delay)
    } else {
      // Final selection
      const finalIndex = Math.floor(Math.random() * eligibleItems.value.length)
      currentHighlight.value = finalIndex
      selectedItem.value = eligibleItems.value[finalIndex]
      isSpinning.value = false
    }
  }

  spinInterval()
}

// Save pick to history
async function savePick() {
  if (!selectedItem.value || !user.value) return

  try {
    const restaurant = selectedItem.value.restaurant
    if (!restaurant) return

    await client.from('pick_history').insert({
      group_id: groupId,
      picked_by: user.value.id,
      restaurant_name: restaurant.name,
      restaurant_address: restaurant.address,
      restaurant_place_id: restaurant.place_id,
      restaurant_image_url: restaurant.photo_url,
      restaurant_rating: restaurant.rating
    })

    // Optionally mark as visited
    await restaurantsStore.updateBucketListItem(selectedItem.value.id, {
      status: 'visited',
      visited_at: new Date().toISOString()
    })

    toast.add({
      title: 'Pick saved!',
      description: `"${restaurant.name}" has been added to your history and marked as visited.`,
      color: 'success'
    })
  } catch (error) {
    console.error('Error saving pick:', error)
    toast.add({
      title: 'Error',
      description: 'Could not save pick to history',
      color: 'error'
    })
  }
}

// Reset picker
function reset() {
  selectedItem.value = null
  currentHighlight.value = -1
}
</script>

<template>
  <UContainer class="py-8">
    <div class="mb-6">
      <UButton :to="`/groups/${groupId}`" variant="ghost" icon="i-lucide-arrow-left" class="mb-2">
        Back to {{ group?.name || 'Group' }}
      </UButton>
      <h1 class="text-2xl font-bold">
        🎰 Restaurant Picker
      </h1>
      <p class="text-muted mt-1">
        Let fate decide where to eat!
      </p>
    </div>

    <!-- No restaurants message -->
    <div v-if="eligibleItems.length === 0 && !restaurantsStore.isLoadingBucketList" class="text-center py-16">
      <UIcon name="i-lucide-utensils" class="w-16 h-16 mx-auto text-muted mb-4" />
      <h2 class="text-xl font-semibold mb-2">
        No restaurants to pick from
      </h2>
      <p class="text-muted mb-6 max-w-md mx-auto">
        Add some restaurants to your bucket list with "Want to Try" status to use the picker.
      </p>
      <UButton :to="`/groups/${groupId}/search`" icon="i-lucide-search">
        Search Restaurants
      </UButton>
    </div>

    <template v-else>
      <!-- Picker Display -->
      <UCard class="mb-6">
        <div class="text-center py-8">
          <!-- Selected Result -->
          <div v-if="selectedItem && !isSpinning" class="animate-fade-in">
            <div class="mb-6">
              <div class="text-6xl mb-4">
                🎉
              </div>
              <h2 class="text-2xl font-bold text-primary">
                {{ selectedItem.restaurant?.name }}
              </h2>
              <p v-if="selectedItem.restaurant?.address" class="text-muted mt-2">
                {{ selectedItem.restaurant.address }}
              </p>
              <div class="flex items-center justify-center gap-4 mt-3 text-sm text-muted">
                <span v-if="selectedItem.restaurant?.rating" class="flex items-center gap-1">
                  <UIcon name="i-lucide-star" class="w-4 h-4 text-yellow-500" />
                  {{ selectedItem.restaurant.rating }}
                </span>
                <span v-if="selectedItem.restaurant?.price_level">
                  {{ '$'.repeat(selectedItem.restaurant.price_level) }}
                </span>
              </div>
            </div>

            <div class="flex justify-center gap-3">
              <UButton @click="savePick">
                <UIcon name="i-lucide-check" class="w-4 h-4 mr-2" />
                Accept & Save
              </UButton>
              <UButton variant="outline" color="neutral" @click="spin">
                <UIcon name="i-lucide-refresh-cw" class="w-4 h-4 mr-2" />
                Spin Again
              </UButton>
              <UButton variant="ghost" color="neutral" @click="reset">
                Cancel
              </UButton>
            </div>
          </div>

          <!-- Spinning State -->
          <div v-else-if="isSpinning" class="py-8">
            <div class="text-6xl animate-bounce mb-4">
              🎰
            </div>
            <p class="text-lg font-medium text-muted">
              Spinning...
            </p>
          </div>

          <!-- Ready to Spin -->
          <div v-else>
            <div class="text-6xl mb-6">
              🎲
            </div>
            <h2 class="text-xl font-semibold mb-2">
              Ready to pick?
            </h2>
            <p class="text-muted mb-6">
              {{ eligibleItems.length }} restaurants to choose from
            </p>
            <UButton size="lg" @click="spin">
              <UIcon name="i-lucide-dices" class="w-5 h-5 mr-2" />
              Spin!
            </UButton>
          </div>
        </div>
      </UCard>

      <!-- Restaurant List (shows during spin) -->
      <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        <UCard
          v-for="(item, index) in eligibleItems"
          :key="item.id"
          :class="[
            'transition-all duration-150',
            currentHighlight === index
              ? 'ring-2 ring-primary scale-105 shadow-lg'
              : 'opacity-70'
          ]"
        >
          <div class="flex items-center gap-3">
            <img
              v-if="item.restaurant?.photo_url"
              :src="item.restaurant.photo_url"
              :alt="item.restaurant.name"
              class="w-12 h-12 object-cover rounded"
            >
            <div v-else class="w-12 h-12 bg-muted/50 rounded flex items-center justify-center shrink-0">
              <UIcon name="i-lucide-utensils" class="w-5 h-5 text-muted" />
            </div>
            <div class="min-w-0">
              <p class="font-medium text-sm truncate">
                {{ item.restaurant?.name }}
              </p>
              <p v-if="item.restaurant?.rating" class="text-xs text-muted flex items-center gap-1">
                <UIcon name="i-lucide-star" class="w-3 h-3 text-yellow-500" />
                {{ item.restaurant.rating }}
              </p>
            </div>
          </div>
        </UCard>
      </div>
    </template>
  </UContainer>
</template>

<style scoped>
.animate-fade-in {
  animation: fadeIn 0.3s ease-in-out;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: scale(0.95);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}
</style>
