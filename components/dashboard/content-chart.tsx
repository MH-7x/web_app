"use client"

import { useState } from "react"
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select } from "@/components/ui/input"
import type { ChartPeriod, ChartPoint } from "@/lib/dashboard"

const PERIODS: { value: ChartPeriod; label: string }[] = [
  { value: "6m", label: "Last 6 months" },
  { value: "month", label: "This month" },
  { value: "quarter", label: "This quarter" },
  { value: "year", label: "This year" },
]

export function ContentChart({ series }: { series: Record<ChartPeriod, ChartPoint[]> }) {
  const [period, setPeriod] = useState<ChartPeriod>("6m")
  const data = series[period]
  const total = data.reduce((sum, d) => sum + d.count, 0)

  return (
    <Card className="min-w-0 lg:col-span-2">
      <CardHeader className="flex-wrap">
        <div>
          <CardTitle>Content activity</CardTitle>
          <p className="text-sm text-muted-foreground">
            {total} {total === 1 ? "item" : "items"} generated
          </p>
        </div>
        <Select aria-label="Chart period" value={period} onChange={(e) => setPeriod(e.target.value as ChartPeriod)} className="w-40">
          {PERIODS.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </Select>
      </CardHeader>
      <CardContent>
        <div aria-hidden className="h-52 md:h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--border)" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "var(--text-secondary)", fontSize: 12 }} />
              <YAxis allowDecimals={false} width={32} tickLine={false} axisLine={false} tick={{ fill: "var(--text-secondary)", fontSize: 12 }} />
              <Tooltip
                cursor={{ fill: "var(--muted)" }}
                contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8, fontSize: 12 }}
                labelStyle={{ color: "var(--text-primary)" }}
                itemStyle={{ color: "var(--text-secondary)" }}
              />
              <Bar dataKey="count" name="Items" fill="var(--primary)" radius={[6, 6, 0, 0]} maxBarSize={48} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        {/* the same figures for screen readers */}
        <table className="sr-only">
          <caption>Content generated, {PERIODS.find((p) => p.value === period)?.label}</caption>
          <tbody>
            {data.map((d) => (
              <tr key={d.label}>
                <th scope="row">{d.label}</th>
                <td>{d.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  )
}
