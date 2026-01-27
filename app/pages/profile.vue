<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'

useSeoMeta({
  title: 'Profile - GrubBucket'
})

const authStore = useAuthStore()
const client = useSupabaseClient()
const user = useSupabaseUser()
const toast = useToast()

const isLoading = ref(false)
const isEditing = ref(false)

const schema = z.object({
  display_name: z.string().min(2, 'Display name must be at least 2 characters').max(50),
  username: z.string().min(3, 'Username must be at least 3 characters').max(30)
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores')
})

type Schema = z.output<typeof schema>

const state = reactive<Partial<Schema>>({
  display_name: '',
  username: ''
})

// Initialize form with profile data
watch(() => authStore.profile, (profile) => {
  if (profile) {
    state.display_name = profile.display_name || ''
    state.username = profile.username || ''
  }
}, { immediate: true })

async function onSubmit(event: FormSubmitEvent<Schema>) {
  isLoading.value = true
  try {
    await authStore.updateProfile({
      display_name: event.data.display_name,
      username: event.data.username
    })
    toast.add({
      title: 'Profile Updated',
      description: 'Your changes have been saved.',
      color: 'success'
    })
    isEditing.value = false
  } catch (error: unknown) {
    toast.add({
      title: 'Error',
      description: error instanceof Error ? error.message : 'Could not update profile',
      color: 'error'
    })
  } finally {
    isLoading.value = false
  }
}

// Sign out
async function signOut() {
  await client.auth.signOut()
  await navigateTo('/login')
}

// Account created date
const accountCreated = computed(() => {
  if (!user.value?.created_at) return null
  return new Date(user.value.created_at).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
})
</script>

<template>
  <UContainer class="py-8 max-w-2xl">
    <div class="mb-8">
      <h1 class="text-3xl font-bold">
        Profile
      </h1>
      <p class="text-muted mt-1">
        Manage your account settings
      </p>
    </div>

    <!-- Profile Card -->
    <UCard class="mb-6">
      <template #header>
        <div class="flex items-center justify-between">
          <h2 class="font-semibold">
            Account Information
          </h2>
          <UButton
            v-if="!isEditing"
            variant="ghost"
            size="sm"
            @click="isEditing = true"
          >
            Edit
          </UButton>
        </div>
      </template>

      <div v-if="authStore.isLoadingProfile" class="flex justify-center py-8">
        <UIcon name="i-lucide-loader-2" class="w-6 h-6 animate-spin text-primary" />
      </div>

      <template v-else-if="isEditing">
        <UForm
          :schema="schema"
          :state="state"
          class="space-y-4"
          @submit="onSubmit"
        >
          <UFormField label="Display Name" name="display_name">
            <UInput
              v-model="state.display_name"
              placeholder="Your display name"
              icon="i-lucide-user"
            />
          </UFormField>

          <UFormField label="Username" name="username">
            <UInput
              v-model="state.username"
              placeholder="your_username"
              icon="i-lucide-at-sign"
            />
          </UFormField>

          <UFormField label="Email">
            <UInput
              :model-value="user?.email"
              disabled
              icon="i-lucide-mail"
            />
            <template #hint>
              Email cannot be changed
            </template>
          </UFormField>

          <div class="flex gap-2 pt-4">
            <UButton
              type="submit"
              :loading="isLoading"
            >
              Save Changes
            </UButton>
            <UButton
              variant="ghost"
              color="neutral"
              @click="isEditing = false"
            >
              Cancel
            </UButton>
          </div>
        </UForm>
      </template>

      <template v-else>
        <dl class="space-y-4">
          <div>
            <dt class="text-sm text-muted">
              Display Name
            </dt>
            <dd class="font-medium">
              {{ authStore.profile?.display_name || '—' }}
            </dd>
          </div>
          <div>
            <dt class="text-sm text-muted">
              Username
            </dt>
            <dd class="font-medium">
              @{{ authStore.profile?.username }}
            </dd>
          </div>
          <div>
            <dt class="text-sm text-muted">
              Email
            </dt>
            <dd class="font-medium">
              {{ user?.email }}
            </dd>
          </div>
          <div>
            <dt class="text-sm text-muted">
              Member Since
            </dt>
            <dd class="font-medium">
              {{ accountCreated }}
            </dd>
          </div>
        </dl>
      </template>
    </UCard>

    <!-- Connected Accounts -->
    <UCard class="mb-6">
      <template #header>
        <h2 class="font-semibold">
          Connected Accounts
        </h2>
      </template>

      <div class="space-y-3">
        <div class="flex items-center justify-between py-2">
          <div class="flex items-center gap-3">
            <UIcon name="i-simple-icons-google" class="w-5 h-5" />
            <span>Google</span>
          </div>
          <UBadge
            v-if="user?.app_metadata?.provider === 'google'"
            color="success"
            variant="subtle"
          >
            Connected
          </UBadge>
          <UButton v-else size="sm" variant="outline" color="neutral" disabled>
            Connect
          </UButton>
        </div>
        <USeparator />
        <div class="flex items-center justify-between py-2">
          <div class="flex items-center gap-3">
            <UIcon name="i-simple-icons-github" class="w-5 h-5" />
            <span>GitHub</span>
          </div>
          <UBadge
            v-if="user?.app_metadata?.provider === 'github'"
            color="success"
            variant="subtle"
          >
            Connected
          </UBadge>
          <UButton v-else size="sm" variant="outline" color="neutral" disabled>
            Connect
          </UButton>
        </div>
      </div>
    </UCard>

    <!-- Danger Zone -->
    <UCard>
      <template #header>
        <h2 class="font-semibold text-error">
          Danger Zone
        </h2>
      </template>

      <div class="space-y-4">
        <div class="flex items-center justify-between">
          <div>
            <p class="font-medium">
              Sign Out
            </p>
            <p class="text-sm text-muted">
              Sign out of your account on this device
            </p>
          </div>
          <UButton
            color="error"
            variant="outline"
            @click="signOut"
          >
            Sign Out
          </UButton>
        </div>
      </div>
    </UCard>
  </UContainer>
</template>
