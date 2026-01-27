<script setup>
const user = useSupabaseUser()

useHead({
  meta: [
    { name: 'viewport', content: 'width=device-width, initial-scale=1' }
  ],
  link: [
    { rel: 'icon', href: '/favicon.ico' }
  ],
  htmlAttrs: {
    lang: 'en'
  }
})

const title = 'GrubBucket - Social Restaurant Picker'
const description = 'Create groups with friends, discover restaurants, and let the spinner decide where to eat! Your social bucket list for dining adventures.'

useSeoMeta({
  title,
  description,
  ogTitle: title,
  ogDescription: description,
  twitterCard: 'summary_large_image'
})
</script>

<template>
  <UApp>
    <UHeader>
      <template #left>
        <NuxtLink to="/" class="flex items-center gap-2">
          <span class="text-2xl">🍽️</span>
          <span class="font-bold text-xl">GrubBucket</span>
        </NuxtLink>
      </template>

      <template #right>
        <template v-if="user">
          <UButton
            to="/dashboard"
            variant="ghost"
            color="neutral"
          >
            Dashboard
          </UButton>
          <UButton
            to="/groups"
            variant="ghost"
            color="neutral"
          >
            My Groups
          </UButton>
          <UserMenu />
        </template>
        <template v-else>
          <UButton
            to="/login"
            variant="ghost"
            color="neutral"
          >
            Sign In
          </UButton>
          <UButton
            to="/login?tab=signup"
            color="primary"
          >
            Get Started
          </UButton>
        </template>

        <UColorModeButton />
      </template>
    </UHeader>

    <UMain>
      <NuxtPage />
    </UMain>

    <USeparator />

    <UFooter>
      <template #left>
        <p class="text-sm text-muted">
          GrubBucket • © {{ new Date().getFullYear() }}
        </p>
      </template>

      <template #right>
        <UColorModeButton />
      </template>
    </UFooter>
  </UApp>
</template>
