<script setup lang="ts">
const groupsStore = useGroupsStore()

useSeoMeta({
  title: 'My Groups - GrubBucket'
})

onMounted(() => {
  groupsStore.fetchGroups()
})
</script>

<template>
  <UContainer class="py-8">
    <div class="flex items-center justify-between mb-8">
      <div>
        <h1 class="text-3xl font-bold">
          My Groups
        </h1>
        <p class="text-muted mt-1">
          Manage your dining crews
        </p>
      </div>
      <div class="flex gap-2">
        <UButton to="/groups/join" variant="outline" color="neutral">
          Join Group
        </UButton>
        <UButton to="/groups/create" icon="i-lucide-plus">
          Create Group
        </UButton>
      </div>
    </div>

    <div v-if="groupsStore.isLoading" class="flex justify-center py-16">
      <UIcon name="i-lucide-loader-2" class="w-8 h-8 animate-spin text-primary" />
    </div>

    <div v-else-if="groupsStore.groups.length === 0" class="text-center py-16">
      <UIcon name="i-lucide-users" class="w-16 h-16 mx-auto text-muted mb-4" />
      <h2 class="text-xl font-semibold mb-2">
        No groups yet
      </h2>
      <p class="text-muted mb-6 max-w-md mx-auto">
        Create your first group to start building a restaurant bucket list with friends, family, or coworkers.
      </p>
      <div class="flex justify-center gap-3">
        <UButton to="/groups/create" size="lg">
          Create Your First Group
        </UButton>
        <UButton to="/groups/join" size="lg" variant="outline" color="neutral">
          Join with Code
        </UButton>
      </div>
    </div>

    <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <UCard
        v-for="group in groupsStore.groups"
        :key="group.id"
        class="hover:shadow-lg transition-shadow"
      >
        <div class="flex items-start justify-between mb-4">
          <div class="flex-1 min-w-0">
            <NuxtLink :to="`/groups/${group.id}`" class="hover:text-primary">
              <h3 class="font-semibold text-lg truncate">
                {{ group.name }}
              </h3>
            </NuxtLink>
            <p v-if="group.description" class="text-sm text-muted mt-1 line-clamp-2">
              {{ group.description }}
            </p>
          </div>
        </div>

        <div class="flex items-center gap-4 text-sm text-muted mb-4">
          <span class="flex items-center gap-1">
            <UIcon name="i-lucide-users" class="w-4 h-4" />
            {{ group.member_count }} {{ group.member_count === 1 ? 'member' : 'members' }}
          </span>
          <span class="flex items-center gap-1">
            <UIcon name="i-lucide-calendar" class="w-4 h-4" />
            {{ new Date(group.created_at).toLocaleDateString() }}
          </span>
        </div>

        <template #footer>
          <div class="flex gap-2">
            <UButton :to="`/groups/${group.id}`" block variant="soft">
              View Group
            </UButton>
            <UButton :to="`/groups/${group.id}/pick`" variant="soft" color="neutral" icon="i-lucide-dices">
              Pick
            </UButton>
          </div>
        </template>
      </UCard>
    </div>
  </UContainer>
</template>
