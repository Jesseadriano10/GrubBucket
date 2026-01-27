import { defineStore } from 'pinia'

export interface Group {
  id: string
  name: string
  description: string | null
  invite_code: string
  created_by: string
  created_at: string
  member_count?: number
}

export interface GroupMember {
  id: string
  group_id: string
  user_id: string
  role: 'leader' | 'member'
  joined_at: string
  profile?: {
    id: string
    username: string
    display_name: string | null
    avatar_url: string | null
  }
}

export const useGroupsStore = defineStore('groups', () => {
  const client = useSupabaseClient()
  const user = useSupabaseUser()

  const groups = ref<Group[]>([])
  const currentGroup = ref<Group | null>(null)
  const currentGroupMembers = ref<GroupMember[]>([])
  const isLoading = ref(false)
  const error = ref<string | null>(null)

  // Fetch all groups the user is a member of
  async function fetchGroups() {
    if (!user.value) return

    isLoading.value = true
    error.value = null

    try {
      // Get group IDs the user is a member of
      const { data: memberData, error: memberError } = await client
        .from('group_members')
        .select('group_id')
        .eq('user_id', user.value.id)

      if (memberError) throw memberError

      const groupIds = memberData.map(m => m.group_id)

      if (groupIds.length === 0) {
        groups.value = []
        return
      }

      // Fetch the groups
      const { data: groupData, error: groupError } = await client
        .from('groups')
        .select('*')
        .in('id', groupIds)
        .order('created_at', { ascending: false })

      if (groupError) throw groupError

      // Get member counts for each group
      const { data: countData } = await client
        .from('group_members')
        .select('group_id')
        .in('group_id', groupIds)

      const memberCounts = countData?.reduce((acc, { group_id }) => {
        acc[group_id] = (acc[group_id] || 0) + 1
        return acc
      }, {} as Record<string, number>) || {}

      groups.value = groupData.map(g => ({
        ...g,
        member_count: memberCounts[g.id] || 0
      }))
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Failed to fetch groups'
      console.error('Error fetching groups:', e)
    } finally {
      isLoading.value = false
    }
  }

  // Fetch a single group with its members
  async function fetchGroup(groupId: string) {
    isLoading.value = true
    error.value = null

    try {
      // Fetch group details
      const { data: groupData, error: groupError } = await client
        .from('groups')
        .select('*')
        .eq('id', groupId)
        .single()

      if (groupError) throw groupError
      currentGroup.value = groupData

      // Fetch members with profiles
      const { data: memberData, error: memberError } = await client
        .from('group_members')
        .select(`
          *,
          profile:profiles(id, username, display_name, avatar_url)
        `)
        .eq('group_id', groupId)
        .order('joined_at', { ascending: true })

      if (memberError) throw memberError
      currentGroupMembers.value = memberData
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Failed to fetch group'
      console.error('Error fetching group:', e)
    } finally {
      isLoading.value = false
    }
  }

  // Create a new group
  async function createGroup(name: string, description?: string) {
    if (!user.value) throw new Error('Must be logged in')

    const { data, error: createError } = await client
      .from('groups')
      .insert({
        name,
        description,
        created_by: user.value.id
      })
      .select()
      .single()

    if (createError) throw createError

    // Refresh groups list
    await fetchGroups()
    return data
  }

  // Join a group by invite code
  async function joinGroup(inviteCode: string) {
    if (!user.value) throw new Error('Must be logged in')

    // Find group by invite code
    const { data: groupData, error: findError } = await client
      .from('groups')
      .select('id')
      .eq('invite_code', inviteCode.toLowerCase().trim())
      .single()

    if (findError) throw new Error('Invalid invite code')

    // Check if already a member
    const { data: existing } = await client
      .from('group_members')
      .select('id')
      .eq('group_id', groupData.id)
      .eq('user_id', user.value.id)
      .single()

    if (existing) throw new Error('You are already a member of this group')

    // Join the group
    const { error: joinError } = await client
      .from('group_members')
      .insert({
        group_id: groupData.id,
        user_id: user.value.id,
        role: 'member'
      })

    if (joinError) throw joinError

    // Refresh groups list
    await fetchGroups()
    return groupData.id
  }

  // Leave a group
  async function leaveGroup(groupId: string) {
    if (!user.value) throw new Error('Must be logged in')

    const { error: leaveError } = await client
      .from('group_members')
      .delete()
      .eq('group_id', groupId)
      .eq('user_id', user.value.id)

    if (leaveError) throw leaveError

    // Refresh groups list
    await fetchGroups()
  }

  // Update group details (leader only)
  async function updateGroup(groupId: string, updates: { name?: string; description?: string }) {
    const { data, error: updateError } = await client
      .from('groups')
      .update(updates)
      .eq('id', groupId)
      .select()
      .single()

    if (updateError) throw updateError

    // Update local state
    if (currentGroup.value?.id === groupId) {
      currentGroup.value = data
    }
    const index = groups.value.findIndex(g => g.id === groupId)
    if (index !== -1) {
      groups.value[index] = { ...groups.value[index], ...data }
    }

    return data
  }

  // Check if current user is leader of a group
  function isLeader(groupId: string) {
    if (!user.value) return false
    const member = currentGroupMembers.value.find(
      m => m.group_id === groupId && m.user_id === user.value!.id
    )
    return member?.role === 'leader'
  }

  // Clear current group when navigating away
  function clearCurrentGroup() {
    currentGroup.value = null
    currentGroupMembers.value = []
  }

  return {
    groups,
    currentGroup,
    currentGroupMembers,
    isLoading,
    error,
    fetchGroups,
    fetchGroup,
    createGroup,
    joinGroup,
    leaveGroup,
    updateGroup,
    isLeader,
    clearCurrentGroup
  }
})
