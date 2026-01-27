<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'

definePageMeta({
  layout: false
})

useSeoMeta({
  title: 'Sign In - GrubBucket'
})

const route = useRoute()
const client = useSupabaseClient()
const toast = useToast()

// Tab state from query param
const activeTab = ref(route.query.tab === 'signup' ? 'signup' : 'signin')

// Form states
const isLoading = ref(false)
const showPassword = ref(false)

// Sign In Schema
const signInSchema = z.object({
  email: z.string().email('Please enter a valid email'),
  password: z.string().min(1, 'Password is required')
})

type SignInSchema = z.output<typeof signInSchema>

const signInState = reactive<Partial<SignInSchema>>({
  email: '',
  password: ''
})

// Sign Up Schema
const signUpSchema = z.object({
  email: z.string().email('Please enter a valid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  displayName: z.string().min(2, 'Display name must be at least 2 characters')
})

type SignUpSchema = z.output<typeof signUpSchema>

const signUpState = reactive<Partial<SignUpSchema>>({
  email: '',
  password: '',
  displayName: ''
})

// OAuth providers
async function signInWithProvider(provider: 'google' | 'github') {
  isLoading.value = true
  try {
    const { error } = await client.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/confirm`
      }
    })
    if (error) throw error
  } catch (error: unknown) {
    toast.add({
      title: 'Error',
      description: error instanceof Error ? error.message : 'Failed to sign in',
      color: 'error'
    })
  } finally {
    isLoading.value = false
  }
}

// Email/Password sign in
async function onSignIn(event: FormSubmitEvent<SignInSchema>) {
  isLoading.value = true
  try {
    const { error } = await client.auth.signInWithPassword({
      email: event.data.email,
      password: event.data.password
    })
    if (error) throw error
    await navigateTo('/dashboard')
  } catch (error: unknown) {
    toast.add({
      title: 'Sign In Failed',
      description: error instanceof Error ? error.message : 'Invalid credentials',
      color: 'error'
    })
  } finally {
    isLoading.value = false
  }
}

// Email/Password sign up
async function onSignUp(event: FormSubmitEvent<SignUpSchema>) {
  isLoading.value = true
  try {
    const { error } = await client.auth.signUp({
      email: event.data.email,
      password: event.data.password,
      options: {
        data: {
          display_name: event.data.displayName
        },
        emailRedirectTo: `${window.location.origin}/auth/confirm`
      }
    })
    if (error) throw error
    toast.add({
      title: 'Check Your Email',
      description: 'We sent you a confirmation link. Please check your email to complete signup.',
      color: 'success'
    })
    activeTab.value = 'signin'
  } catch (error: unknown) {
    toast.add({
      title: 'Sign Up Failed',
      description: error instanceof Error ? error.message : 'Could not create account',
      color: 'error'
    })
  } finally {
    isLoading.value = false
  }
}

// Forgot password
const forgotPasswordEmail = ref('')
const showForgotPassword = ref(false)

async function onForgotPassword() {
  if (!forgotPasswordEmail.value) return
  isLoading.value = true
  try {
    const { error } = await client.auth.resetPasswordForEmail(forgotPasswordEmail.value, {
      redirectTo: `${window.location.origin}/auth/reset-password`
    })
    if (error) throw error
    toast.add({
      title: 'Password Reset Sent',
      description: 'Check your email for a password reset link.',
      color: 'success'
    })
    showForgotPassword.value = false
  } catch (error: unknown) {
    toast.add({
      title: 'Error',
      description: error instanceof Error ? error.message : 'Could not send reset email',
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
      </template>

      <!-- OAuth Buttons -->
      <div class="space-y-3 mb-6">
        <UButton
          block
          color="neutral"
          variant="outline"
          icon="i-simple-icons-google"
          :loading="isLoading"
          @click="signInWithProvider('google')"
        >
          Continue with Google
        </UButton>
        <UButton
          block
          color="neutral"
          variant="outline"
          icon="i-simple-icons-github"
          :loading="isLoading"
          @click="signInWithProvider('github')"
        >
          Continue with GitHub
        </UButton>
      </div>

      <USeparator label="or" />

      <!-- Tabs for Sign In / Sign Up -->
      <UTabs
        v-model="activeTab"
        :items="[
          { label: 'Sign In', value: 'signin' },
          { label: 'Sign Up', value: 'signup' }
        ]"
        class="mt-6"
      >
        <template #content="{ item }">
          <!-- Sign In Form -->
          <UForm
            v-if="item.value === 'signin'"
            :schema="signInSchema"
            :state="signInState"
            class="space-y-4 mt-4"
            @submit="onSignIn"
          >
            <UFormField label="Email" name="email">
              <UInput
                v-model="signInState.email"
                type="email"
                placeholder="you@example.com"
                icon="i-lucide-mail"
                autocomplete="email"
              />
            </UFormField>

            <UFormField label="Password" name="password">
              <UInput
                v-model="signInState.password"
                :type="showPassword ? 'text' : 'password'"
                placeholder="••••••••"
                icon="i-lucide-lock"
                autocomplete="current-password"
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

            <div class="flex justify-end">
              <UButton
                variant="link"
                color="neutral"
                size="sm"
                @click="showForgotPassword = true"
              >
                Forgot password?
              </UButton>
            </div>

            <UButton
              type="submit"
              block
              :loading="isLoading"
            >
              Sign In
            </UButton>
          </UForm>

          <!-- Sign Up Form -->
          <UForm
            v-else-if="item.value === 'signup'"
            :schema="signUpSchema"
            :state="signUpState"
            class="space-y-4 mt-4"
            @submit="onSignUp"
          >
            <UFormField label="Display Name" name="displayName">
              <UInput
                v-model="signUpState.displayName"
                placeholder="Your name"
                icon="i-lucide-user"
                autocomplete="name"
              />
            </UFormField>

            <UFormField label="Email" name="email">
              <UInput
                v-model="signUpState.email"
                type="email"
                placeholder="you@example.com"
                icon="i-lucide-mail"
                autocomplete="email"
              />
            </UFormField>

            <UFormField label="Password" name="password">
              <UInput
                v-model="signUpState.password"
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

            <UButton
              type="submit"
              block
              :loading="isLoading"
            >
              Create Account
            </UButton>

            <p class="text-xs text-center text-muted">
              By signing up, you agree to our Terms of Service and Privacy Policy.
            </p>
          </UForm>
        </template>
      </UTabs>

      <template #footer>
        <div class="text-center">
          <UButton to="/" variant="ghost" color="neutral">
            Back to Home
          </UButton>
        </div>
      </template>
    </UCard>

    <!-- Forgot Password Modal -->
    <UModal v-model:open="showForgotPassword">
      <template #content>
        <UCard>
          <template #header>
            <h3 class="text-lg font-semibold">
              Reset Password
            </h3>
          </template>

          <div class="space-y-4">
            <p class="text-muted">
              Enter your email address and we'll send you a link to reset your password.
            </p>
            <UInput
              v-model="forgotPasswordEmail"
              type="email"
              placeholder="you@example.com"
              icon="i-lucide-mail"
            />
          </div>

          <template #footer>
            <div class="flex justify-end gap-2">
              <UButton
                color="neutral"
                variant="ghost"
                @click="showForgotPassword = false"
              >
                Cancel
              </UButton>
              <UButton
                :loading="isLoading"
                :disabled="!forgotPasswordEmail"
                @click="onForgotPassword"
              >
                Send Reset Link
              </UButton>
            </div>
          </template>
        </UCard>
      </template>
    </UModal>
  </div>
</template>
