import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Trophy, Target, Flame, Star } from "lucide-react"
import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import { getUserAchievements, calculateUserProgress } from "@/lib/achievements-engine"

// Icon mapping for achievement categories
const categoryIcons: Record<string, any> = {
  workouts: Target,
  consistency: Flame,
  strength: Trophy,
  endurance: Star,
  milestone: Trophy,
}

// Color mapping for achievement categories
const categoryColors: Record<string, string> = {
  workouts: "text-primary",
  consistency: "text-orange-500",
  strength: "text-accent",
  endurance: "text-purple-500",
  milestone: "text-cyan-500",
}

export default async function StudentAchievementsPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login")
  }

  // Get user achievements and progress
  const achievementsData = await getUserAchievements(user.id)
  const userProgress = await calculateUserProgress(user.id)

  const stats = [
    {
      label: "Conquistas Desbloqueadas",
      value: `${achievementsData.unlockedCount}/${achievementsData.totalCount}`,
      icon: Trophy,
    },
    { label: "Dias Consecutivos", value: userProgress.streakDays.toString(), icon: Flame },
    { label: "Total de Treinos", value: userProgress.workoutCount.toString(), icon: Target },
    { label: "Pontos Totais", value: achievementsData.totalPoints.toString(), icon: Star },
  ]

  const unlockedAchievements = achievementsData.achievements.filter((a) => a.isUnlocked)
  const lockedAchievements = achievementsData.achievements.filter((a) => !a.isUnlocked)

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-black text-balance">Conquistas</h2>
        <p className="text-muted-foreground">Desbloqueie medalhas e mostre seu progresso</p>
      </div>

      <div className="grid gap-6 md:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label} className="border-border/50">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.label}</CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="border-border/50">
          <CardHeader>
            <CardTitle>Conquistas Desbloqueadas</CardTitle>
            <CardDescription>Parabéns por essas conquistas! 🎉</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {unlockedAchievements.length > 0 ? (
              unlockedAchievements.map((achievement) => {
                const IconComponent = categoryIcons[achievement.category || "workouts"] || Trophy
                const colorClass = categoryColors[achievement.category || "workouts"]

                return (
                  <div
                    key={achievement.id}
                    className="flex items-start gap-4 p-4 rounded-lg border border-border/50 bg-card/50"
                  >
                    <div className={`p-3 rounded-full bg-accent/10 ${colorClass}`}>
                      <IconComponent className="h-6 w-6" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold">{achievement.name}</h3>
                        <Badge variant="secondary" className="text-xs">
                          +{achievement.points} pts
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">{achievement.description}</p>
                      {achievement.unlockedAt && (
                        <p className="text-xs text-muted-foreground mt-2">
                          Desbloqueada em {new Date(achievement.unlockedAt).toLocaleDateString("pt-BR")}
                        </p>
                      )}
                    </div>
                    <div className="text-4xl">{achievement.icon}</div>
                  </div>
                )
              })
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <p>Nenhuma conquista desbloqueada ainda.</p>
                <p className="text-sm mt-2">Complete seu primeiro treino para começar!</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardHeader>
            <CardTitle>Em Progresso</CardTitle>
            <CardDescription>Continue treinando para desbloquear 💪</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {lockedAchievements.length > 0 ? (
              lockedAchievements.map((achievement) => {
                const IconComponent = categoryIcons[achievement.category || "workouts"] || Trophy
                const colorClass = categoryColors[achievement.category || "workouts"]

                return (
                  <div key={achievement.id} className="flex items-start gap-4 p-4 rounded-lg border border-border/50">
                    <div className={`p-3 rounded-full bg-muted ${colorClass} opacity-50`}>
                      <IconComponent className="h-6 w-6" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold">{achievement.name}</h3>
                        <Badge variant="outline" className="text-xs">
                          {achievement.points} pts
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">{achievement.description}</p>
                      <div className="mt-3 space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">
                            {achievement.currentProgress}/{achievement.requirement_value}
                          </span>
                          <span className="font-bold">{Math.round(achievement.progressPercentage)}%</span>
                        </div>
                        <Progress value={achievement.progressPercentage} className="h-2" />
                      </div>
                    </div>
                    <div className="text-4xl opacity-30">{achievement.icon}</div>
                  </div>
                )
              })
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <p>Todas as conquistas desbloqueadas! 🎉</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
