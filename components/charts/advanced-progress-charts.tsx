"use client"

import {
  LineChart,
  Line,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  Legend,
} from "recharts"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"

interface WeightDataPoint {
  date: string
  weight: number
}

interface WorkoutFrequencyDataPoint {
  week: string
  workouts: number
  goal?: number
}

interface TotalLoadDataPoint {
  date: string
  totalKg: number
}

interface BodyMeasurementsDataPoint {
  date: string
  chest?: number
  waist?: number
  hips?: number
  bicep?: number
}

interface AdvancedProgressChartsProps {
  weightData?: WeightDataPoint[]
  workoutFrequencyData?: WorkoutFrequencyDataPoint[]
  totalLoadData?: TotalLoadDataPoint[]
  bodyMeasurementsData?: BodyMeasurementsDataPoint[]
  type: "weight" | "frequency" | "load" | "measurements"
}

/**
 * Advanced progress charts component with multiple chart types.
 * 
 * This component displays different types of progress charts based on the data provided:
 * - Weight progression over time (line chart)
 * - Workout frequency per week (bar chart with goal line)
 * - Total load lifted over time (area chart)
 * - Body measurements evolution (multi-line chart)
 * 
 * @param props - Chart configuration and data
 * @returns Rendered chart component
 */
export function AdvancedProgressCharts({
  weightData = [],
  workoutFrequencyData = [],
  totalLoadData = [],
  bodyMeasurementsData = [],
  type,
}: AdvancedProgressChartsProps) {
  // Weight progression chart
  if (type === "weight") {
    return (
      <ChartContainer
        config={{
          weight: {
            label: "Peso (kg)",
            color: "hsl(var(--accent))",
          },
        }}
        className="h-[300px]"
      >
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={weightData}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
            <XAxis dataKey="date" className="text-xs" />
            <YAxis className="text-xs" domain={["dataMin - 2", "dataMax + 2"]} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Line
              type="monotone"
              dataKey="weight"
              stroke="var(--color-weight)"
              strokeWidth={3}
              dot={{ fill: "var(--color-weight)", r: 5 }}
              activeDot={{ r: 7 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </ChartContainer>
    )
  }

  // Workout frequency chart
  if (type === "frequency") {
    return (
      <ChartContainer
        config={{
          workouts: {
            label: "Treinos",
            color: "hsl(var(--primary))",
          },
          goal: {
            label: "Meta",
            color: "hsl(var(--accent))",
          },
        }}
        className="h-[300px]"
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={workoutFrequencyData}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
            <XAxis dataKey="week" className="text-xs" />
            <YAxis className="text-xs" />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Legend />
            <Bar dataKey="workouts" fill="var(--color-workouts)" radius={[8, 8, 0, 0]} />
            {workoutFrequencyData.some((d) => d.goal) && (
              <Line
                type="monotone"
                dataKey="goal"
                stroke="var(--color-goal)"
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={false}
              />
            )}
          </BarChart>
        </ResponsiveContainer>
      </ChartContainer>
    )
  }

  // Total load chart
  if (type === "load") {
    return (
      <ChartContainer
        config={{
          totalKg: {
            label: "Carga Total (kg)",
            color: "hsl(var(--primary))",
          },
        }}
        className="h-[300px]"
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={totalLoadData}>
            <defs>
              <linearGradient id="colorLoad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--color-totalKg)" stopOpacity={0.8} />
                <stop offset="95%" stopColor="var(--color-totalKg)" stopOpacity={0.1} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
            <XAxis dataKey="date" className="text-xs" />
            <YAxis className="text-xs" />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Area
              type="monotone"
              dataKey="totalKg"
              stroke="var(--color-totalKg)"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#colorLoad)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </ChartContainer>
    )
  }

  // Body measurements chart
  if (type === "measurements") {
    return (
      <ChartContainer
        config={{
          chest: {
            label: "Peito (cm)",
            color: "hsl(var(--primary))",
          },
          waist: {
            label: "Cintura (cm)",
            color: "hsl(var(--accent))",
          },
          hips: {
            label: "Quadril (cm)",
            color: "hsl(var(--secondary))",
          },
          bicep: {
            label: "Bíceps (cm)",
            color: "hsl(var(--destructive))",
          },
        }}
        className="h-[350px]"
      >
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={bodyMeasurementsData}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
            <XAxis dataKey="date" className="text-xs" />
            <YAxis className="text-xs" />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Legend />
            {bodyMeasurementsData.some((d) => d.chest) && (
              <Line
                type="monotone"
                dataKey="chest"
                stroke="var(--color-chest)"
                strokeWidth={2}
                dot={{ r: 4 }}
              />
            )}
            {bodyMeasurementsData.some((d) => d.waist) && (
              <Line
                type="monotone"
                dataKey="waist"
                stroke="var(--color-waist)"
                strokeWidth={2}
                dot={{ r: 4 }}
              />
            )}
            {bodyMeasurementsData.some((d) => d.hips) && (
              <Line type="monotone" dataKey="hips" stroke="var(--color-hips)" strokeWidth={2} dot={{ r: 4 }} />
            )}
            {bodyMeasurementsData.some((d) => d.bicep) && (
              <Line type="monotone" dataKey="bicep" stroke="var(--color-bicep)" strokeWidth={2} dot={{ r: 4 }} />
            )}
          </LineChart>
        </ResponsiveContainer>
      </ChartContainer>
    )
  }

  return null
}
