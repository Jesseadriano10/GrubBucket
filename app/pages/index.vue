<script setup lang="ts">
const user = useSupabaseUser()
</script>

<template>
  <div>
    <UPageHero
      title="Where should we eat? 🎰"
      description="Can't decide on a restaurant? Create a group with friends, build your bucket list of places to try, and spin the wheel to pick your next adventure!"
      :links="user ? [{
        label: 'Go to Dashboard',
        to: '/dashboard',
        trailingIcon: 'i-lucide-arrow-right',
        size: 'xl'
      }, {
        label: 'My Groups',
        to: '/groups',
        size: 'xl',
        color: 'neutral',
        variant: 'subtle'
      }] : [{
        label: 'Get Started Free',
        to: '/login?tab=signup',
        trailingIcon: 'i-lucide-arrow-right',
        size: 'xl'
      }, {
        label: 'Sign In',
        to: '/login',
        size: 'xl',
        color: 'neutral',
        variant: 'subtle'
      }]"
    />

    <UPageSection
      id="features"
      title="How GrubBucket Works"
      description="From creating your group to picking your next meal, here's how to get started."
      :features="[{
        icon: 'i-lucide-users',
        title: 'Create or Join a Group',
        description: 'Start a group for your friend circle, family, or coworkers. Share an invite code and everyone can join in seconds.'
      }, {
        icon: 'i-lucide-search',
        title: 'Build Your Bucket List',
        description: 'Search for restaurants by location and add them to your group\'s bucket list. Everyone can contribute their favorites.'
      }, {
        icon: 'i-lucide-dices',
        title: 'Spin to Decide',
        description: 'Can\'t agree? Let fate decide! Spin the wheel and get a random pick from your bucket list. No more endless debates.'
      }, {
        icon: 'i-lucide-map-pin',
        title: 'Location-Aware',
        description: 'Filter your bucket list by distance. Find places near you or plan ahead for a specific area.'
      }, {
        icon: 'i-lucide-history',
        title: 'Track Your Adventures',
        description: 'Keep a history of everywhere your group has been. Rate your experiences and build memories together.'
      }, {
        icon: 'i-lucide-share-2',
        title: 'Share the Fun',
        description: 'Invite friends with a simple code. The more people contribute, the better your bucket list becomes.'
      }]"
    />

    <UPageSection>
      <UPageCTA
        title="Ready to end the 'Where should we eat?' debate?"
        description="Create your first group and start building your restaurant bucket list today. It's free!"
        variant="subtle"
        :links="user ? [{
          label: 'Create a Group',
          to: '/groups/create',
          trailingIcon: 'i-lucide-plus',
          color: 'neutral'
        }] : [{
          label: 'Sign Up Free',
          to: '/login?tab=signup',
          trailingIcon: 'i-lucide-arrow-right',
          color: 'neutral'
        }]"
      />
    </UPageSection>
  </div>
</template>
