-- =============================================
-- Restaurant Picker - Row Level Security (RLS)
-- =============================================

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pick_history ENABLE ROW LEVEL SECURITY;

-- =============================================
-- PROFILES POLICIES
-- =============================================

-- Anyone can view profiles
CREATE POLICY "Profiles are viewable by everyone"
  ON public.profiles FOR SELECT
  USING (true);

-- Users can update their own profile
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

-- =============================================
-- GROUPS POLICIES
-- =============================================

-- Members can view their groups
CREATE POLICY "Members can view their groups"
  ON public.groups FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.group_members
      WHERE group_id = id AND user_id = auth.uid()
    )
  );

-- Anyone can view a group by invite code (for joining)
CREATE POLICY "Anyone can view group by invite code"
  ON public.groups FOR SELECT
  USING (true); -- We'll filter by invite_code in the query

-- Authenticated users can create groups
CREATE POLICY "Authenticated users can create groups"
  ON public.groups FOR INSERT
  WITH CHECK (auth.uid() = created_by);

-- Group creator can update their group
CREATE POLICY "Creator can update group"
  ON public.groups FOR UPDATE
  USING (auth.uid() = created_by);

-- Group creator can delete their group
CREATE POLICY "Creator can delete group"
  ON public.groups FOR DELETE
  USING (auth.uid() = created_by);

-- =============================================
-- GROUP MEMBERS POLICIES
-- =============================================

-- Members can view other members in their groups
CREATE POLICY "Members can view group members"
  ON public.group_members FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.group_members gm
      WHERE gm.group_id = group_members.group_id
      AND gm.user_id = auth.uid()
    )
  );

-- Users can join groups (insert themselves)
CREATE POLICY "Users can join groups"
  ON public.group_members FOR INSERT
  WITH CHECK (auth.uid() = user_id AND role = 'member');

-- Leaders can add members
CREATE POLICY "Leaders can add members"
  ON public.group_members FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.group_members
      WHERE group_id = group_members.group_id
      AND user_id = auth.uid()
      AND role = 'leader'
    )
  );

-- Leaders can update member roles
CREATE POLICY "Leaders can update members"
  ON public.group_members FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.group_members gm
      WHERE gm.group_id = group_members.group_id
      AND gm.user_id = auth.uid()
      AND gm.role = 'leader'
    )
  );

-- Users can leave groups (delete themselves)
CREATE POLICY "Users can leave groups"
  ON public.group_members FOR DELETE
  USING (auth.uid() = user_id);

-- Leaders can remove members
CREATE POLICY "Leaders can remove members"
  ON public.group_members FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.group_members gm
      WHERE gm.group_id = group_members.group_id
      AND gm.user_id = auth.uid()
      AND gm.role = 'leader'
    )
  );

-- =============================================
-- PICK HISTORY POLICIES
-- =============================================

-- Members can view their group's pick history
CREATE POLICY "Members can view pick history"
  ON public.pick_history FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.group_members
      WHERE group_id = pick_history.group_id
      AND user_id = auth.uid()
    )
  );

-- Leaders can add to pick history
CREATE POLICY "Leaders can add picks"
  ON public.pick_history FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.group_members
      WHERE group_id = pick_history.group_id
      AND user_id = auth.uid()
      AND role = 'leader'
    )
    AND auth.uid() = picked_by
  );

-- Leaders can delete pick history
CREATE POLICY "Leaders can delete picks"
  ON public.pick_history FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.group_members
      WHERE group_id = pick_history.group_id
      AND user_id = auth.uid()
      AND role = 'leader'
    )
  );
