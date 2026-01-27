<script setup lang="ts">
import type { BucketListItem } from '~/stores/restaurants'

const props = defineProps<{
  item: BucketListItem
}>()

const emit = defineEmits<{
  update: [updates: { status?: 'want_to_try' | 'visited' | 'skip'; notes?: string; visited_at?: string }]
  remove: []
}>()

const restaurant = computed(() => props.item.restaurant)

const statusOptions = [
  { label: 'Want to Try', value: 'want_to_try', icon: 'i-lucide-bookmark', color: 'primary' as const },
  { label: 'Visited', value: 'visited', icon: 'i-lucide-check-circle', color: 'success' as const },
  { label: 'Skip', value: 'skip', icon: 'i-lucide-x-circle', color: 'neutral' as const }
]

const currentStatus = computed(() =>
  statusOptions.find(s => s.value === props.item.status) || statusOptions[0]
)

function updateStatus(status: 'want_to_try' | 'visited' | 'skip') {
  const updates: { status: typeof status; visited_at?: string } = { status }
  if (status === 'visited') {
    updates.visited_at = new Date().toISOString()
  }
  emit('update', updates)
}

// Price level display
const priceLevel = computed(() => {
  if (!restaurant.value?.price_level) return null
  return '$'.repeat(restaurant.value.price_level)
})

// Format distance
const formattedDistance = computed(() => {
  if (!restaurant.value?.distance_meters) return null
  const km = restaurant.value.distance_meters / 1000
  return km < 1
    ? `${Math.round(restaurant.value.distance_meters)}m`
    : `${km.toFixed(1)}km`
})

const showDeleteDialog = ref(false)
</script>

<template>
  <UCard :class="{ 'opacity-60': item.status === 'skip' }">
    <div class="flex gap-4">
      <!-- Restaurant Image -->
      <div class="shrink-0">
        <img
          v-if="restaurant?.photo_url"
          :src="restaurant.photo_url"
          :alt="restaurant.name"
          class="w-24 h-24 object-cover rounded-lg"
        >
        <div v-else class="w-24 h-24 bg-muted/50 rounded-lg flex items-center justify-center">
          <UIcon name="i-lucide-utensils" class="w-8 h-8 text-muted" />
        </div>
      </div>

      <!-- Restaurant Info -->
      <div class="flex-1 min-w-0">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <h3 class="font-semibold truncate">
              {{ restaurant?.name }}
            </h3>
            <p v-if="restaurant?.address" class="text-sm text-muted truncate">
              {{ restaurant.address }}
            </p>
          </div>

          <!-- Status Dropdown -->
          <UDropdownMenu
            :items="[[
              ...statusOptions.map(s => ({
                label: s.label,
                icon: s.icon,
                click: () => updateStatus(s.value as 'want_to_try' | 'visited' | 'skip'),
                active: item.status === s.value
              }))
            ], [{
              label: 'Remove',
              icon: 'i-lucide-trash-2',
              color: 'error' as const,
              click: () => showDeleteDialog = true
            }]]"
          >
            <UBadge
              :color="currentStatus.color"
              variant="subtle"
              class="cursor-pointer"
            >
              <UIcon :name="currentStatus.icon" class="w-3 h-3 mr-1" />
              {{ currentStatus.label }}
            </UBadge>
          </UDropdownMenu>
        </div>

        <!-- Meta Info -->
        <div class="flex flex-wrap items-center gap-3 mt-2 text-sm text-muted">
          <span v-if="restaurant?.rating" class="flex items-center gap-1">
            <UIcon name="i-lucide-star" class="w-4 h-4 text-yellow-500" />
            {{ restaurant.rating }}
            <span v-if="restaurant.user_ratings_total" class="text-xs">
              ({{ restaurant.user_ratings_total }})
            </span>
          </span>
          <span v-if="priceLevel">
            {{ priceLevel }}
          </span>
          <span v-if="formattedDistance" class="flex items-center gap-1">
            <UIcon name="i-lucide-map-pin" class="w-4 h-4" />
            {{ formattedDistance }}
          </span>
          <span v-if="restaurant?.types?.length" class="truncate">
            {{ restaurant.types.slice(0, 2).join(', ') }}
          </span>
        </div>

        <!-- Notes -->
        <p v-if="item.notes" class="text-sm mt-2 text-muted italic">
          "{{ item.notes }}"
        </p>

        <!-- Added By -->
        <p class="text-xs text-muted mt-2">
          Added by {{ item.added_by_profile?.display_name || 'Unknown' }}
          <span v-if="item.visited_at">
            • Visited {{ new Date(item.visited_at).toLocaleDateString() }}
          </span>
        </p>
      </div>
    </div>

    <!-- Delete Confirmation -->
    <UModal v-model:open="showDeleteDialog">
      <template #content>
        <UCard>
          <template #header>
            <h3 class="text-lg font-semibold">
              Remove from Bucket List?
            </h3>
          </template>

          <p class="text-muted">
            Remove "{{ restaurant?.name }}" from the bucket list? This can't be undone.
          </p>

          <template #footer>
            <div class="flex justify-end gap-2">
              <UButton
                color="neutral"
                variant="ghost"
                @click="showDeleteDialog = false"
              >
                Cancel
              </UButton>
              <UButton
                color="error"
                @click="emit('remove'); showDeleteDialog = false"
              >
                Remove
              </UButton>
            </div>
          </template>
        </UCard>
      </template>
    </UModal>
  </UCard>
</template>
