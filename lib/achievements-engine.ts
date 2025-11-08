/**
 * Achievements Engine - Logic for checking and unlocking achievements
 * 
 * This module handles the business logic for determining when a user has met
 * the requirements for unlocking achievements. It supports various achievement
 * types and automatically checks for new unlocks after relevant user actions.
 */

import { createClient } from "@/lib/supabase/server"

export interface Achievement {
  id: string
  name: string
  description: string | null
  icon: string | null
  category: string | null
  requirement_type: string
  requirement_value: number
  points: number | null
}

export interface UserProgress {
  workoutCount: number
  streakDays: number
  totalWeightKg: number
  consecutiveDays: number[]
}

/**
 * Check if a user meets the requirements for a specific achievement
 */
export function checkAchievementRequirement(achievement: Achievement, progress: UserProgress): boolean {
  switch (achievement.requirement_type) {
    case "workout_count":
      return progress.workoutCount >= achievement.requirement_value

    case "streak_days":
      return progress.streakDays >= achievement.requirement_value

    case "total_weight_kg":
      return progress.totalWeightKg >= achievement.requirement_value

    default:
      return false
  }
}

/**
 * Calculate user's current progress statistics
 */
export async function calculateUserProgress(userId: string): Promise<UserProgress> {
  const supabase = await createClient()

  // Get all workout sessions
  const { data: sessions } = await supabase
    .from("workout_sessions")
    .select("started_at, exercise_logs(weight_kg, reps)")
    .eq("user_id", userId)
    .order("started_at", { ascending: true })

  const workoutCount = sessions?.length || 0

  // Calculate total weight lifted
  let totalWeightKg = 0
  sessions?.forEach((session) => {
    const logs = session.exercise_logs as any[]
    logs?.forEach((log) => {
      totalWeightKg += (log.weight_kg || 0) * (log.reps || 0)
    })
  })

  // Calculate streak days
  const dates = sessions?.map((s) => new Date(s.started_at).toDateString()) || []
  const uniqueDates = [...new Set(dates)].sort()

  let streakDays = 0
  let currentStreak = 0

  for (let i = uniqueDates.length - 1; i >= 0; i--) {
    const currentDate = new Date(uniqueDates[i])
    const nextDate = i < uniqueDates.length - 1 ? new Date(uniqueDates[i + 1]) : new Date()

    const diffDays = Math.floor((nextDate.getTime() - currentDate.getTime()) / (1000 * 60 * 60 * 24))

    if (diffDays <= 1) {
      currentStreak++
    } else {
      break
    }
  }

  streakDays = currentStreak

  return {
    workoutCount,
    streakDays,
    totalWeightKg,
    consecutiveDays: uniqueDates.map((d) => new Date(d).getDate()),
  }
}

/**
 * Check and unlock all eligible achievements for a user
 */
export async function checkAndUnlockAchievements(userId: string): Promise<Achievement[]> {
  const supabase = await createClient()

  // Get all achievements
  const { data: allAchievements } = await supabase.from("achievements").select("*")

  if (!allAchievements) return []

  // Get already unlocked achievements
  const { data: unlockedAchievements } = await supabase
    .from("user_achievements")
    .select("achievement_id")
    .eq("user_id", userId)

  const unlockedIds = new Set(unlockedAchievements?.map((ua) => ua.achievement_id) || [])

  // Get achievements that are not yet unlocked
  const lockedAchievements = allAchievements.filter((a) => !unlockedIds.has(a.id))

  // Calculate user progress
  const progress = await calculateUserProgress(userId)

  // Check each locked achievement
  const newlyUnlocked: Achievement[] = []

  for (const achievement of lockedAchievements) {
    if (checkAchievementRequirement(achievement, progress)) {
      // Unlock the achievement
      const { error } = await supabase.from("user_achievements").insert({
        user_id: userId,
        achievement_id: achievement.id,
      })

      if (!error) {
        newlyUnlocked.push(achievement)
      }
    }
  }

  return newlyUnlocked
}

/**
 * Get user's achievement progress (locked and unlocked)
 */
export async function getUserAchievements(userId: string) {
  const supabase = await createClient()

  // Get all achievements
  const { data: allAchievements } = await supabase.from("achievements").select("*").order("points", { ascending: true })

  // Get user's unlocked achievements
  const { data: unlockedAchievements } = await supabase
    .from("user_achievements")
    .select("achievement_id, unlocked_at")
    .eq("user_id", userId)

  const unlockedMap = new Map(unlockedAchievements?.map((ua) => [ua.achievement_id, ua.unlocked_at]) || [])

  // Calculate progress
  const progress = await calculateUserProgress(userId)

  // Map achievements with progress
  const achievementsWithProgress = allAchievements?.map((achievement) => {
    const isUnlocked = unlockedMap.has(achievement.id)
    const unlockedAt = unlockedMap.get(achievement.id)

    let currentProgress = 0
    switch (achievement.requirement_type) {
      case "workout_count":
        currentProgress = progress.workoutCount
        break
      case "streak_days":
        currentProgress = progress.streakDays
        break
      case "total_weight_kg":
        currentProgress = progress.totalWeightKg
        break
    }

    const progressPercentage = Math.min((currentProgress / achievement.requirement_value) * 100, 100)

    return {
      ...achievement,
      isUnlocked,
      unlockedAt,
      currentProgress,
      progressPercentage,
    }
  })

  return {
    achievements: achievementsWithProgress || [],
    totalPoints: achievementsWithProgress
      ?.filter((a) => a.isUnlocked)
      .reduce((sum, a) => sum + (a.points || 0), 0) || 0,
    unlockedCount: achievementsWithProgress?.filter((a) => a.isUnlocked).length || 0,
    totalCount: achievementsWithProgress?.length || 0,
  }
}

/**
 * Get achievement categories with statistics
 */
export async function getAchievementCategories(userId: string) {
  const data = await getUserAchievements(userId)

  const categories = {
    workouts: { total: 0, unlocked: 0, points: 0 },
    consistency: { total: 0, unlocked: 0, points: 0 },
    strength: { total: 0, unlocked: 0, points: 0 },
    endurance: { total: 0, unlocked: 0, points: 0 },
    milestone: { total: 0, unlocked: 0, points: 0 },
  }

  data.achievements.forEach((achievement) => {
    const category = achievement.category as keyof typeof categories
    if (category && categories[category]) {
      categories[category].total++
      if (achievement.isUnlocked) {
        categories[category].unlocked++
        categories[category].points += achievement.points || 0
      }
    }
  })

  return categories
}
