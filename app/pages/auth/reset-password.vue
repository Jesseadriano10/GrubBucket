<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'

definePageMeta({
  layout: false
})

useSeoMeta({
  title: 'Reset Password - GrubBucket'
})

const client = useSupabaseClient()
const toast = useToast()

const isLoading = ref(false)
const isSuccess = ref(false)
const showPassword = ref(false)

const schema = z.object({
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string()
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword']
})

type Schema = z.output<typeof schema>

const state = reactive<Partial<Schema>>({
  password: '',
  confirmPassword: ''
})

async function onSubmit(event: FormSubmitEvent<Schema>) {
  isLoading.value = true
  try {
    const { error } = await client.auth.updateUser({
      password: event.data.password
    })
    if (error) throw error
    
    isSuccess.value = true
    toast.add({
      title: 'Password Updated',
      description: 'Your password has been reset successfully.',
      color: 'success'
    })
    
    // Redirect after a short delay
    setTimeout(() => {
      navigateTo('/dashboard')
    }, 2000)
  } catch (error: unknown) {
    toast.add({
      title: 'Error',
      description: error instanceof Error ? error.message : 'Could not reset password',
      color: 'error'
    })
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 px-4">
    <UCard class="w-full max-w-md">
      <template #header>
        <NuxtLink to="/" class="flex items-center justify-center gap-2 mb-4">
          <span class="text-3xl">🍽️</span>
          <span class="font-bold text-2xl">GrubBucket</span>
        </NuxtLink>
        <h1 class="text-xl font-semibold text-center">
          Reset Your Password
        </h1>
      </template>

      <template v-if="isSuccess">
        <div class="text-center py-4">
          <UIcon name="i-lucide-check-circle" class="w-12 h-12 mx-auto text-success" />
          <p class="mt-4">
            Your password has been updated!
          </p>
          <p class="text-muted text-sm mt-2">
            Redirecting to dashboard...
          </p>
        </div>
      </template>

      <UForm
        v-else
        :schema="schema"
        :state="state"
        class="space-y-4"
        @submit="onSubmit"
      >
        <UFormField label="New Password" name="password">
          <UInput
            v-model="state.password"
            :type="showPassword ? 'text' : 'password'"
            placeholder="At least 8 characters"
            icon="i-lucide-lock"
            autocomplete="new-password"
            :ui="{ trailing: 'pr-10' }"
          >
            <template #trailing>
              <UButton
                :icon="showPassword ? 'i-lucide-eye-off' : 'i-lucide-eye'"
                color="neutral"
                variant="ghost"
                size="xs"
                :padded="false"
                @click="showPassword = !showPassword"
              />
            </template>
          </UInput>
        </UFormField>

        <UFormField label="Confirm Password" name="confirmPassword">
          <UInput
            v-model="state.confirmPassword"
            :type="showPassword ? 'text' : 'password'"
            placeholder="Confirm your password"
            icon="i-lucide-lock"
            autocomplete="new-password"
          />
        </UFormField>

        <UButton
          type="submit"
          block
          :loading="isLoading"
        >
          Update Password
        </UButton>
      </UForm>

      <template #footer>
        <div class="text-center">
          <UButton to="/login" variant="ghost" color="neutral">
            Back to Sign In
          </UButton>
        </div>
      </template>
    </UCard>
  </div>
</template>
