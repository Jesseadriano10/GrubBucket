<script setup lang="ts">
const user = useSupabaseUser()
const client = useSupabaseClient()

const items = computed(() => [
  [{
    label: user.value?.email || 'Account',
    slot: 'account',
    disabled: true
  }],
  [{
    label: 'Dashboard',
    icon: 'i-lucide-layout-dashboard',
    to: '/dashboard'
  }, {
    label: 'My Groups',
    icon: 'i-lucide-users',
    to: '/groups'
  }, {
    label: 'Profile',
    icon: 'i-lucide-user',
    to: '/profile'
  }],
  [{
    label: 'Sign out',
    icon: 'i-lucide-log-out',
    click: signOut
  }]
])

async function signOut() {
  await client.auth.signOut()
  await navigateTo('/login')
}
</script>

<template>
  <UDropdownMenu :items="items">
    <UButton
      icon="i-lucide-user-circle"
      color="neutral"
      variant="ghost"
      aria-label="User menu"
    />

    <template #account>
      <div class="text-left">
        <p class="truncate font-medium text-highlighted">
          {{ user?.user_metadata?.display_name || user?.email?.split('@')[0] }}
        </p>
        <p class="truncate text-xs text-muted">
          {{ user?.email }}
        </p>
      </div>
    </template>
  </UDropdownMenu>
</template>
