<script setup lang="ts">
const route = useRoute()
const groupsStore = useGroupsStore()
const restaurantsStore = useRestaurantsStore()
const user = useSupabaseUser()
const toast = useToast()

const groupId = route.params.id as string

useSeoMeta({
  title: computed(() => groupsStore.currentGroup?.name ? `${groupsStore.currentGroup.name} - GrubBucket` : 'Group - GrubBucket')
})

// Fetch group data
onMounted(async () => {
  await groupsStore.fetchGroup(groupId)
  await restaurantsStore.fetchBucketList(groupId)
})

onUnmounted(() => {
  groupsStore.clearCurrentGroup()
  restaurantsStore.clearBucketList()
})

const group = computed(() => groupsStore.currentGroup)
const members = computed(() => groupsStore.currentGroupMembers)
const bucketList = computed(() => restaurantsStore.bucketList)
const isLeader = computed(() => groupsStore.isLeader(groupId))

// Copy invite code
const inviteLink = computed(() => {
  if (!group.value) return ''
  const baseUrl = window.location.origin
  return `${baseUrl}/groups/join?code=${group.value.invite_code}`
})

async function copyInviteCode() {
  if (!group.value) return
  try {
    await navigator.clipboard.writeText(group.value.invite_code)
    toast.add({
      title: 'Copied!',
      description: 'Invite code copied to clipboard',
      color: 'success'
    })
  } catch {
    toast.add({
      title: 'Copy Failed',
      description: 'Could not copy to clipboard',
      color: 'error'
    })
  }
}

async function copyInviteLink() {
  try {
    await navigator.clipboard.writeText(inviteLink.value)
    toast.add({
      title: 'Copied!',
      description: 'Invite link copied to clipboard',
      color: 'success'
    })
  } catch {
    toast.add({
      title: 'Copy Failed',
      description: 'Could not copy to clipboard',
      color: 'error'
    })
  }
}

// Leave group
const showLeaveDialog = ref(false)
const isLeaving = ref(false)

async function leaveGroup() {
  isLeaving.value = true
  try {
    await groupsStore.leaveGroup(groupId)
    toast.add({
      title: 'Left Group',
      description: 'You have left the group',
      color: 'info'
    })
    await navigateTo('/groups')
  } catch (error: unknown) {
    toast.add({
      title: 'Error',
      description: error instanceof Error ? error.message : 'Could not leave group',
      color: 'error'
    })
  } finally {
    isLeaving.value = false
    showLeaveDialog.value = false
  }
}

// Bucket list stats
const stats = computed(() => {
  const wantToTry = bucketList.value.filter(i => i.status === 'want_to_try').length
  const visited = bucketList.value.filter(i => i.status === 'visited').length
  return { wantToTry, visited, total: bucketList.value.length }
})

// Active tab
const activeTab = ref('bucket-list')
</script>

<template>
  <UContainer class="py-8">
    <!-- Loading State -->
    <div v-if="groupsStore.isLoading" class="flex justify-center py-16">
      <UIcon name="i-lucide-loader-2" class="w-8 h-8 animate-spin text-primary" />
    </div>

    <!-- Error State -->
    <div v-else-if="groupsStore.error || !group" class="text-center py-16">
      <UIcon name="i-lucide-alert-circle" class="w-16 h-16 mx-auto text-error mb-4" />
      <h2 class="text-xl font-semibold mb-2">
        Group Not Found
      </h2>
      <p class="text-muted mb-6">
        This group doesn't exist or you don't have access to it.
      </p>
      <UButton to="/groups">
        Back to Groups
      </UButton>
    </div>

    <!-- Group Content -->
    <template v-else>
      <!-- Header -->
      <div class="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-8">
        <div>
          <UButton to="/groups" variant="ghost" icon="i-lucide-arrow-left" class="mb-2">
            Back to Groups
          </UButton>
          <h1 class="text-3xl font-bold">
            {{ group.name }}
          </h1>
          <p v-if="group.description" class="text-muted mt-2">
            {{ group.description }}
          </p>
        </div>

        <div class="flex gap-2">
          <UButton
            :to="`/groups/${groupId}/pick`"
            icon="i-lucide-dices"
            :disabled="stats.wantToTry === 0"
          >
            Pick Restaurant
          </UButton>
          <UButton
            :to="`/groups/${groupId}/search`"
            variant="outline"
            color="neutral"
            icon="i-lucide-search"
          >
            Add Restaurants
          </UButton>
        </div>
      </div>

      <!-- Stats Cards -->
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <UCard>
          <div class="text-center">
            <p class="text-3xl font-bold text-primary">
              {{ stats.wantToTry }}
            </p>
            <p class="text-sm text-muted">
              To Try
            </p>
          </div>
        </UCard>
        <UCard>
          <div class="text-center">
            <p class="text-3xl font-bold text-success">
              {{ stats.visited }}
            </p>
            <p class="text-sm text-muted">
              Visited
            </p>
          </div>
        </UCard>
        <UCard>
          <div class="text-center">
            <p class="text-3xl font-bold">
              {{ members.length }}
            </p>
            <p class="text-sm text-muted">
              Members
            </p>
          </div>
        </UCard>
        <UCard class="cursor-pointer hover:bg-muted/20" @click="copyInviteCode">
          <div class="text-center">
            <p class="text-lg font-mono font-bold">
              {{ group.invite_code }}
            </p>
            <p class="text-sm text-muted flex items-center justify-center gap-1">
              <UIcon name="i-lucide-copy" class="w-3 h-3" />
              Copy Code
            </p>
          </div>
        </UCard>
      </div>

      <!-- Tabs -->
      <UTabs
        v-model="activeTab"
        :items="[
          { label: 'Bucket List', value: 'bucket-list', icon: 'i-lucide-list' },
          { label: 'Members', value: 'members', icon: 'i-lucide-users' },
          { label: 'Settings', value: 'settings', icon: 'i-lucide-settings' }
        ]"
      >
        <template #content="{ item }">
          <!-- Bucket List Tab -->
          <div v-if="item.value === 'bucket-list'" class="mt-6">
            <div v-if="restaurantsStore.isLoadingBucketList" class="flex justify-center py-8">
              <UIcon name="i-lucide-loader-2" class="w-6 h-6 animate-spin text-primary" />
            </div>

            <div v-else-if="bucketList.length === 0" class="text-center py-12 bg-muted/30 rounded-lg">
              <UIcon name="i-lucide-utensils" class="w-12 h-12 mx-auto text-muted mb-4" />
              <h3 class="font-semibold mb-2">
                Bucket list is empty
              </h3>
              <p class="text-muted mb-4">
                Start adding restaurants to build your group's bucket list.
              </p>
              <UButton :to="`/groups/${groupId}/search`" icon="i-lucide-search">
                Search Restaurants
              </UButton>
            </div>

            <div v-else class="space-y-4">
              <BucketListItem
                v-for="item in bucketList"
                :key="item.id"
                :item="item"
                @update="restaurantsStore.updateBucketListItem(item.id, $event)"
                @remove="restaurantsStore.removeFromBucketList(item.id)"
              />
            </div>
          </div>

          <!-- Members Tab -->
          <div v-else-if="item.value === 'members'" class="mt-6">
            <div class="space-y-3">
              <UCard v-for="member in members" :key="member.id">
                <div class="flex items-center justify-between">
                  <div class="flex items-center gap-3">
                    <UAvatar
                      :src="member.profile?.avatar_url || undefined"
                      :alt="member.profile?.display_name || member.profile?.username"
                      size="sm"
                    />
                    <div>
                      <p class="font-medium">
                        {{ member.profile?.display_name || member.profile?.username }}
                        <span v-if="member.user_id === user?.id" class="text-muted text-sm">(you)</span>
                      </p>
                      <p class="text-sm text-muted">
                        Joined {{ new Date(member.joined_at).toLocaleDateString() }}
                      </p>
                    </div>
                  </div>
                  <UBadge
                    :color="member.role === 'leader' ? 'primary' : 'neutral'"
                    variant="subtle"
                  >
                    {{ member.role }}
                  </UBadge>
                </div>
              </UCard>
            </div>

            <!-- Invite Section -->
            <UCard class="mt-6">
              <div class="flex items-center justify-between mb-4">
                <h3 class="font-semibold">
                  Invite Friends
                </h3>
              </div>
              <div class="flex gap-2">
                <UInput
                  :model-value="group.invite_code"
                  readonly
                  class="font-mono flex-1"
                />
                <UButton @click="copyInviteCode">
                  Copy Code
                </UButton>
                <UButton variant="outline" color="neutral" @click="copyInviteLink">
                  Copy Link
                </UButton>
              </div>
            </UCard>
          </div>

          <!-- Settings Tab -->
          <div v-else-if="item.value === 'settings'" class="mt-6">
            <UCard v-if="isLeader" class="mb-6">
              <h3 class="font-semibold mb-4">
                Group Settings
              </h3>
              <p class="text-muted text-sm">
                Group editing coming soon...
              </p>
            </UCard>

            <UCard>
              <h3 class="font-semibold mb-4 text-error">
                Danger Zone
              </h3>
              <UButton
                color="error"
                variant="outline"
                @click="showLeaveDialog = true"
              >
                Leave Group
              </UButton>
            </UCard>
          </div>
        </template>
      </UTabs>
    </template>

    <!-- Leave Group Dialog -->
    <UModal v-model:open="showLeaveDialog">
      <template #content>
        <UCard>
          <template #header>
            <h3 class="text-lg font-semibold">
              Leave Group?
            </h3>
          </template>

          <p class="text-muted">
            Are you sure you want to leave "{{ group?.name }}"? You'll need an invite code to rejoin.
          </p>

          <template #footer>
            <div class="flex justify-end gap-2">
              <UButton
                color="neutral"
                variant="ghost"
                @click="showLeaveDialog = false"
              >
                Cancel
              </UButton>
              <UButton
                color="error"
                :loading="isLeaving"
                @click="leaveGroup"
              >
                Leave Group
              </UButton>
            </div>
          </template>
        </UCard>
      </template>
    </UModal>
  </UContainer>
</template>
