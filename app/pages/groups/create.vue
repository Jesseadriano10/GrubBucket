<script setup lang="ts">
import { z } from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'

useSeoMeta({
  title: 'Create Group - GrubBucket'
})

const groupsStore = useGroupsStore()
const toast = useToast()
const router = useRouter()

const isLoading = ref(false)

const schema = z.object({
  name: z.string().min(2, 'Group name must be at least 2 characters').max(50, 'Group name is too long'),
  description: z.string().max(200, 'Description is too long').optional()
})

type Schema = z.output<typeof schema>

const state = reactive<Partial<Schema>>({
  name: '',
  description: ''
})

async function onSubmit(event: FormSubmitEvent<Schema>) {
  isLoading.value = true
  try {
    const group = await groupsStore.createGroup(event.data.name, event.data.description)
    toast.add({
      title: 'Group Created! 🎉',
      description: `"${event.data.name}" is ready. Share the invite code with friends!`,
      color: 'success'
    })
    await router.push(`/groups/${group.id}`)
  } catch (error: unknown) {
    toast.add({
      title: 'Error',
      description: error instanceof Error ? error.message : 'Failed to create group',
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
        Create a Group
      </h1>
      <p class="text-muted mt-2">
        Start a new group to share restaurant picks with friends, family, or coworkers.
      </p>
    </div>

    <UCard>
      <UForm
        :schema="schema"
        :state="state"
        class="space-y-6"
        @submit="onSubmit"
      >
        <UFormField label="Group Name" name="name" required>
          <UInput
            v-model="state.name"
            placeholder="e.g., Friday Lunch Crew"
            icon="i-lucide-users"
            size="lg"
          />
        </UFormField>

        <UFormField label="Description" name="description" hint="Optional">
          <UTextarea
            v-model="state.description"
            placeholder="What's this group about?"
            :rows="3"
          />
        </UFormField>

        <div class="flex gap-3 pt-4">
          <UButton
            type="submit"
            size="lg"
            :loading="isLoading"
          >
            Create Group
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
            After creating your group:
          </p>
          <ul class="text-sm text-muted mt-2 space-y-1">
            <li>• You'll get an invite code to share with friends</li>
            <li>• Start adding restaurants to your bucket list</li>
            <li>• Use the picker to randomly choose where to eat</li>
          </ul>
        </div>
      </div>
    </div>
  </UContainer>
</template>
