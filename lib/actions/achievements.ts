"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { checkAndUnlockAchievements, getUserAchievements, getAchievementCategories } from "@/lib/achievements-engine"

/**
 * Get all achievements for the current user with unlock status and progress
 */
export async function getUserAchievementsAction() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    throw new Error("Not authenticated")
  }

  return await getUserAchievements(user.id)
}

/**
 * Get achievement categories with statistics
 */
export async function getAchievementCategoriesAction() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    throw new Error("Not authenticated")
  }

  return await getAchievementCategories(user.id)
}

/**
 * Check for new achievements and unlock them
 * This should be called after significant user actions (completing workout, etc.)
 */
export async function checkNewAchievementsAction() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    throw new Error("Not authenticated")
  }

  const newAchievements = await checkAndUnlockAchievements(user.id)

  revalidatePath("/dashboard/student/achievements")
  revalidatePath("/dashboard/student")

  return newAchievements
}

/**
 * Manually unlock an achievement (for testing or special cases)
 */
export async function unlockAchievementAction(achievementId: string) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    throw new Error("Not authenticated")
  }

  // Check if already unlocked
  const { data: existing } = await supabase
    .from("user_achievements")
    .select("id")
    .eq("user_id", user.id)
    .eq("achievement_id", achievementId)
    .single()

  if (existing) {
    return { success: false, message: "Achievement already unlocked" }
  }

  // Unlock achievement
  const { error } = await supabase.from("user_achievements").insert({
    user_id: user.id,
    achievement_id: achievementId,
  })

  if (error) {
    throw error
  }

  revalidatePath("/dashboard/student/achievements")

  return { success: true }
}

/**
 * Get recent unlocked achievements (for notifications)
 */
export async function getRecentAchievementsAction(limit: number = 5) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    throw new Error("Not authenticated")
  }

  const { data: recentAchievements } = await supabase
    .from("user_achievements")
    .select(`
      unlocked_at,
      achievement:achievements(*)
    `)
    .eq("user_id", user.id)
    .order("unlocked_at", { ascending: false })
    .limit(limit)

  return recentAchievements || []
}
