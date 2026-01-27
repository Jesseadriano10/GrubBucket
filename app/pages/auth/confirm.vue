<script setup lang="ts">
definePageMeta({
  layout: false
})

const route = useRoute()
const client = useSupabaseClient()
const toast = useToast()

const isLoading = ref(true)
const error = ref<string | null>(null)

onMounted(async () => {
  try {
    // Handle the OAuth or email confirmation callback
    const { error: authError } = await client.auth.getSession()
    
    if (authError) {
      error.value = authError.message
    } else {
      // Check if this is a password reset
      if (route.hash.includes('type=recovery')) {
        await navigateTo('/auth/reset-password')
        return
      }
      
      // Successful auth - redirect to dashboard
      toast.add({
        title: 'Welcome!',
        description: 'You have been signed in successfully.',
        color: 'success'
      })
      await navigateTo('/dashboard')
    }
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'An unexpected error occurred'
  } finally {
    isLoading.value = false
  }
})
</script>

<template>
  <div class="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
    <UCard class="w-full max-w-md text-center">
      <template v-if="isLoading">
        <div class="py-8">
          <UIcon name="i-lucide-loader-2" class="w-8 h-8 animate-spin mx-auto text-primary" />
          <p class="mt-4 text-muted">
            Confirming your account...
          </p>
        </div>
      </template>

      <template v-else-if="error">
        <div class="py-8">
          <UIcon name="i-lucide-alert-circle" class="w-12 h-12 mx-auto text-error" />
          <h2 class="mt-4 text-lg font-semibold">
            Something went wrong
          </h2>
          <p class="mt-2 text-muted">
            {{ error }}
          </p>
          <UButton
            to="/login"
            class="mt-6"
          >
            Back to Sign In
          </UButton>
        </div>
      </template>
    </UCard>
  </div>
</template>
