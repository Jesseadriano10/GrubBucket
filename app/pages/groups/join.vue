<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'

useSeoMeta({
  title: 'Join Group - GrubBucket'
})

const route = useRoute()
const groupsStore = useGroupsStore()
const toast = useToast()
const router = useRouter()

const isLoading = ref(false)

// Get code from query param if present
const initialCode = (route.query.code as string) || ''

const schema = z.object({
  inviteCode: z.string().min(1, 'Please enter an invite code')
})

type Schema = z.output<typeof schema>

const state = reactive<Schema>({
  inviteCode: initialCode
})

async function onSubmit(event: FormSubmitEvent<Schema>) {
  isLoading.value = true
  try {
    const groupId = await groupsStore.joinGroup(event.data.inviteCode)
    toast.add({
      title: 'Joined Group! 🎉',
      description: 'You are now a member of this group.',
      color: 'success'
    })
    await router.push(`/groups/${groupId}`)
  } catch (error: unknown) {
    toast.add({
      title: 'Could Not Join',
      description: error instanceof Error ? error.message : 'Invalid invite code',
      color: 'error'
    })
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <UContainer class="py-8 max-w-xl">
    <div class="mb-8">
      <UButton to="/groups" variant="ghost" icon="i-lucide-arrow-left" class="mb-4">
        Back to Groups
      </UButton>
      <h1 class="text-3xl font-bold">
        Join a Group
      </h1>
      <p class="text-muted mt-2">
        Enter the invite code shared by a group member to join their restaurant crew.
      </p>
    </div>

    <UCard>
      <UForm
        :schema="schema"
        :state="state"
        class="space-y-6"
        @submit="onSubmit"
      >
        <UFormField label="Invite Code" name="inviteCode" required>
          <UInput
            v-model="state.inviteCode"
            placeholder="e.g., abc12345"
            icon="i-lucide-ticket"
            size="lg"
            class="font-mono"
          />
        </UFormField>

        <div class="flex gap-3 pt-4">
          <UButton
            type="submit"
            size="lg"
            :loading="isLoading"
          >
            Join Group
          </UButton>
          <UButton
            to="/groups"
            size="lg"
            color="neutral"
            variant="ghost"
          >
            Cancel
          </UButton>
        </div>
      </UForm>
    </UCard>

    <div class="mt-6 p-4 bg-muted/30 rounded-lg">
      <div class="flex items-start gap-3">
        <UIcon name="i-lucide-info" class="w-5 h-5 text-primary mt-0.5" />
        <div>
          <p class="font-medium">
            Don't have a code?
          </p>
          <p class="text-sm text-muted mt-1">
            Ask a group leader to share their invite code with you, or
            <NuxtLink to="/groups/create" class="text-primary hover:underline">
              create your own group
            </NuxtLink>.
          </p>
        </div>
      </div>
    </div>
  </UContainer>
</template>
