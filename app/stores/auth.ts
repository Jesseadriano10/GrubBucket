import { defineStore } from 'pinia'

export interface Profile {
  id: string
  username: string
  display_name: string | null
  avatar_url: string | null
  created_at: string
}

export const useAuthStore = defineStore('auth', () => {
  const client = useSupabaseClient()
  const user = useSupabaseUser()

  const profile = ref<Profile | null>(null)
  const isLoadingProfile = ref(false)

  const isAuthenticated = computed(() => !!user.value)
  const displayName = computed(() =>
    profile.value?.display_name
    || user.value?.user_metadata?.display_name
    || user.value?.email?.split('@')[0]
    || 'User'
  )

  async function fetchProfile() {
    if (!user.value) {
      profile.value = null
      return
    }

    isLoadingProfile.value = true
    try {
      const { data, error } = await client
        .from('profiles')
        .select('*')
        .eq('id', user.value.id)
        .single()

      if (error) throw error
      profile.value = data
    } catch (error) {
      console.error('Error fetching profile:', error)
    } finally {
      isLoadingProfile.value = false
    }
  }

  async function updateProfile(updates: Partial<Profile>) {
    if (!user.value) return

    const { data, error } = await client
      .from('profiles')
      .update(updates)
      .eq('id', user.value.id)
      .select()
      .single()

    if (error) throw error
    profile.value = data
    return data
  }

  // Watch for user changes and fetch profile
  watch(user, (newUser) => {
    if (newUser) {
      fetchProfile()
    } else {
      profile.value = null
    }
  }, { immediate: true })

  return {
    user,
    profile,
    isLoadingProfile,
    isAuthenticated,
    displayName,
    fetchProfile,
    updateProfile
  }
})
