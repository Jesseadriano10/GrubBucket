<script setup lang="ts">
const authStore = useAuthStore()
const groupsStore = useGroupsStore()

useSeoMeta({
  title: 'Dashboard - GrubBucket'
})

// Fetch groups on mount
onMounted(() => {
  groupsStore.fetchGroups()
})

const recentGroups = computed(() => groupsStore.groups.slice(0, 3))
</script>

<template>
  <UContainer class="py-8">
    <div class="mb-8">
      <h1 class="text-3xl font-bold">
        Welcome back, {{ authStore.displayName }}! 👋
      </h1>
      <p class="text-muted mt-2">
        Ready to discover your next great meal?
      </p>
    </div>

    <!-- Quick Actions -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
      <UCard>
        <div class="flex items-center gap-4">
          <div class="p-3 bg-primary/10 rounded-lg">
            <UIcon name="i-lucide-plus-circle" class="w-6 h-6 text-primary" />
          </div>
          <div class="flex-1">
            <h3 class="font-semibold">
              Create Group
            </h3>
            <p class="text-sm text-muted">
              Start a new dining crew
            </p>
          </div>
        </div>
        <template #footer>
          <UButton to="/groups/create" block variant="soft">
            Create
          </UButton>
        </template>
      </UCard>

      <UCard>
        <div class="flex items-center gap-4">
          <div class="p-3 bg-primary/10 rounded-lg">
            <UIcon name="i-lucide-user-plus" class="w-6 h-6 text-primary" />
          </div>
          <div class="flex-1">
            <h3 class="font-semibold">
              Join Group
            </h3>
            <p class="text-sm text-muted">
              Enter an invite code
            </p>
          </div>
        </div>
        <template #footer>
          <UButton to="/groups/join" block variant="soft">
            Join
          </UButton>
        </template>
      </UCard>

      <UCard>
        <div class="flex items-center gap-4">
          <div class="p-3 bg-primary/10 rounded-lg">
            <UIcon name="i-lucide-dices" class="w-6 h-6 text-primary" />
          </div>
          <div class="flex-1">
            <h3 class="font-semibold">
              Quick Pick
            </h3>
            <p class="text-sm text-muted">
              Random restaurant now
            </p>
          </div>
        </div>
        <template #footer>
          <UButton
            :to="recentGroups.length ? `/groups/${recentGroups[0].id}/pick` : '/groups'"
            block
            variant="soft"
            :disabled="!recentGroups.length"
          >
            Spin!
          </UButton>
        </template>
      </UCard>
    </div>

    <!-- Recent Groups -->
    <div>
      <div class="flex items-center justify-between mb-4">
        <h2 class="text-xl font-semibold">
          Your Groups
        </h2>
        <UButton to="/groups" variant="ghost" trailing-icon="i-lucide-arrow-right">
          View All
        </UButton>
      </div>

      <div v-if="groupsStore.isLoading" class="flex justify-center py-8">
        <UIcon name="i-lucide-loader-2" class="w-8 h-8 animate-spin text-primary" />
      </div>

      <div v-else-if="recentGroups.length === 0" class="text-center py-12 bg-muted/30 rounded-lg">
        <UIcon name="i-lucide-users" class="w-12 h-12 mx-auto text-muted mb-4" />
        <h3 class="font-semibold mb-2">
          No groups yet
        </h3>
        <p class="text-muted mb-4">
          Create a group or join one with an invite code to get started.
        </p>
        <div class="flex justify-center gap-2">
          <UButton to="/groups/create">
            Create Group
          </UButton>
          <UButton to="/groups/join" variant="outline" color="neutral">
            Join Group
          </UButton>
        </div>
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <UCard
          v-for="group in recentGroups"
          :key="group.id"
          :to="`/groups/${group.id}`"
          class="hover:shadow-lg transition-shadow cursor-pointer"
        >
          <div class="flex items-start justify-between">
            <div>
              <h3 class="font-semibold">
                {{ group.name }}
              </h3>
              <p v-if="group.description" class="text-sm text-muted mt-1 line-clamp-2">
                {{ group.description }}
              </p>
            </div>
          </div>
          <template #footer>
            <div class="flex items-center justify-between text-sm text-muted">
              <span class="flex items-center gap-1">
                <UIcon name="i-lucide-users" class="w-4 h-4" />
                {{ group.member_count }} {{ group.member_count === 1 ? 'member' : 'members' }}
              </span>
              <UButton
                :to="`/groups/${group.id}`"
                size="xs"
                variant="soft"
              >
                View
              </UButton>
            </div>
          </template>
        </UCard>
      </div>
    </div>
  </UContainer>
</template>
