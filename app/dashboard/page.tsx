"use client"

import { useState, useEffect } from "react"
import { useAuth } from "@/components/auth-provider"
import { Navigation } from "@/components/navigation"
import { Footer } from "@/components/footer"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"
import { getOrders, ORDER_STATUSES, type Order, type OrderStatus } from "@/lib/orders"
import Link from "next/link"
import { formatDistanceToNow, format } from "date-fns"
import {
  Package,
  CheckCircle,
  ArrowRight,
  Plus,
  User,
  ShoppingBag,
  CreditCard,
  Loader2,
  Shield,
} from "lucide-react"

function StatusDot({ status }: { status: string }) {
  const colors: Record<string, string> = {
    pending: "bg-yellow-500",
    confirmed: "bg-blue-500",
    in_progress: "bg-primary",
    review: "bg-purple-500",
    revision: "bg-orange-500",
    completed: "bg-green-500",
    delivered: "bg-emerald-500",
    cancelled: "bg-destructive",
  }
  return <span className={`inline-block h-2 w-2 rounded-full ${colors[status] || "bg-muted-foreground"}`} />
}

export default function CustomerDashboard() {
  const { user, profile, isLoading: authLoading } = useAuth()
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    async function loadData() {
      setLoading(true)
      const ordersData = await getOrders({ userId: user!.id, limit: 10 })
      setOrders(ordersData)
      setLoading(false)
    }
    loadData()
  }, [user])

  const activeOrders = orders.filter(o => !["completed", "delivered", "cancelled"].includes(o.status))
  const completedOrders = orders.filter(o => ["completed", "delivered"].includes(o.status))
  const totalSpent = orders.filter(o => o.paid).reduce((sum, o) => sum + (o.price || 0), 0)

  const getStatusLabel = (status: OrderStatus) => {
    const s = ORDER_STATUSES.find(st => st.value === status)
    return s?.label || status
  }

  if (authLoading) {
    return (
      <div className="flex min-h-screen flex-col">
        <Navigation />
        <main className="flex-1">
          <section className="border-b border-border bg-card pt-24">
            <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
              <div className="flex items-center gap-4">
                <div className="h-14 w-14 rounded-full bg-muted animate-pulse" />
                <div className="space-y-2">
                  <div className="h-6 w-48 rounded bg-muted animate-pulse" />
                  <div className="h-4 w-32 rounded bg-muted/60 animate-pulse" />
                </div>
              </div>
            </div>
          </section>
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-24 rounded-xl bg-muted/40 animate-pulse" style={{ animationDelay: `${i * 100}ms` }} />
              ))}
            </div>
            <div className="mt-6 h-48 rounded-xl bg-muted/30 animate-pulse" />
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col">
        <Navigation />
        <main className="flex-1 flex items-center justify-center px-4">
          <Card className="max-w-md w-full">
            <CardHeader className="text-center">
              <Shield className="h-12 w-12 text-muted-foreground mx-auto mb-2" />
              <CardTitle>Sign in to access your dashboard</CardTitle>
              <CardDescription>View your orders and account information.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <Button asChild>
                <Link href="/auth/login">Sign In</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/auth/sign-up">Create Account</Link>
              </Button>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navigation />
      <main className="flex-1">
        {/* Header */}
        <section className="border-b border-border bg-card pt-24">
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <Avatar className="h-14 w-14 border-2 border-primary/20">
                  <AvatarImage src={profile?.avatar_url || undefined} alt={profile?.display_name || ""} />
                  <AvatarFallback className="bg-primary/10 text-primary text-lg font-bold">
                    {(profile?.display_name || profile?.username || "U").charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h1 className="text-2xl font-bold text-foreground">
                    Welcome back, {profile?.display_name || profile?.username}
                  </h1>
                  <p className="text-sm text-muted-foreground">{profile?.email}</p>
                </div>
              </div>
              <Button asChild size="sm" className="gap-1.5">
                <Link href="/order"><Plus className="h-3.5 w-3.5" />New Order</Link>
              </Button>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
          {/* Stats */}
          <div className="grid grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                    <Package className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{activeOrders.length}</p>
                    <p className="text-xs text-muted-foreground">Active</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10">
                    <CheckCircle className="h-5 w-5 text-emerald-500" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{completedOrders.length}</p>
                    <p className="text-xs text-muted-foreground">Completed</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sky-500/10">
                    <CreditCard className="h-5 w-5 text-sky-500" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">${totalSpent.toFixed(0)}</p>
                    <p className="text-xs text-muted-foreground">Spent</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Orders + Sidebar */}
          <div className="grid gap-8 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-foreground">Your Orders</h2>
              </div>

              {loading ? (
                <Card>
                  <CardContent className="flex items-center justify-center py-12">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  </CardContent>
                </Card>
              ) : orders.length === 0 ? (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                    <ShoppingBag className="h-10 w-10 text-muted-foreground/50 mb-3" />
                    <p className="text-sm font-medium text-foreground">No orders yet</p>
                    <p className="text-xs text-muted-foreground mt-1">Place your first order to get started.</p>
                    <Button size="sm" className="mt-4 gap-1.5" asChild>
                      <Link href="/order"><Plus className="h-3.5 w-3.5" />Browse Services</Link>
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-3">
                  {orders.map(order => (
                    <Link key={order.id} href={`/orders/${order.id}`} className="block">
                      <Card className="transition-colors hover:border-primary/30">
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <StatusDot status={order.status} />
                              <div className="min-w-0">
                                <p className="text-sm font-medium truncate">{order.service_type}</p>
                                <p className="text-xs text-muted-foreground">
                                  {getStatusLabel(order.status)}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3 shrink-0">
                              {order.price != null && (
                                <span className="text-sm font-medium">${order.price.toFixed(2)}</span>
                              )}
                              <span className="text-xs text-muted-foreground hidden sm:block">
                                {formatDistanceToNow(new Date(order.created_at), { addSuffix: true })}
                              </span>
                              <ArrowRight className="h-4 w-4 text-muted-foreground" />
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Sidebar */}
            <div className="space-y-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium">Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {[
                    { href: "/order", icon: Plus, label: "Place New Order" },
                    { href: "/portfolio", icon: Package, label: "View Portfolio" },
                    { href: "/pricing", icon: CreditCard, label: "View Pricing" },
                    { href: "/contact", icon: User, label: "Contact Us" },
                  ].map(action => (
                    <Link key={action.href} href={action.href} className="flex items-center gap-3 rounded-lg p-2.5 text-sm transition-colors hover:bg-secondary/60">
                      <action.icon className="h-4 w-4 text-muted-foreground" />
                      <span>{action.label}</span>
                    </Link>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium">Account</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Email</span>
                    <span className="text-xs truncate max-w-[150px]">{profile?.email}</span>
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Username</span>
                    <span className="text-xs">@{profile?.username}</span>
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Member Since</span>
                    <span className="text-xs">
                      {profile?.created_at ? format(new Date(profile.created_at), "MMM yyyy") : "N/A"}
                    </span>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-primary/20 bg-primary/5">
                <CardContent className="p-4">
                  <h3 className="text-sm font-semibold text-foreground">Need design work?</h3>
                  <p className="text-xs text-muted-foreground mt-1">Browse our services and pricing.</p>
                  <div className="flex gap-2 mt-3">
                    <Button size="sm" asChild className="text-xs h-7">
                      <Link href="/pricing">Pricing</Link>
                    </Button>
                    <Button variant="outline" size="sm" asChild className="text-xs h-7">
                      <Link href="/portfolio">Portfolio</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}
