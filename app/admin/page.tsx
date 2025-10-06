"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Users,
  FileText,
  CreditCard,
  Database,
  RefreshCw,
  Eye,
  Trash2,
  Edit,
  Shield,
  AlertTriangle,
} from "lucide-react"

interface User {
  id: string
  name: string
  email: string
  plan: string
  planType: string
  articlesUsed: number
  articlesLimit?: number
  creditsRemaining: number
  lastLoginAt?: string
  createdAt: string
  _count?: {
    articles: number
    payments: number
  }
}

interface Article {
  id: string
  title: string
  status: string
  wordCount: number
  createdAt: string
  user: {
    name: string
    email: string
  }
}

interface Payment {
  id: string
  amount: number
  status: string
  planType: string
  createdAt: string
  user: {
    name: string
    email: string
  }
}

export default function AdminPage() {
  const router = useRouter()
  const [users, setUsers] = useState<User[]>([])
  const [articles, setArticles] = useState<Article[]>([])
  const [payments, setPayments] = useState<Payment[]>([])
  const [loading, setLoading] = useState(true)
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null)
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalArticles: 0,
    totalRevenue: 0,
    completedArticles: 0,
    usersByPlan: {
      'Por Artigo': 0,
      'Profissional': 0,
      'Institucional': 0,
      'Administrador': 0,
    },
    revenueByPlan: {
      'per-article': 0,
      'monthly': 0,
      'annual': 0,
    },
    activeUsers: 0,
    newUsersToday: 0,
  })

  const fetchData = async () => {
    setLoading(true)
    try {
      // Fetch users
      const usersRes = await fetch('/api/users')
      const usersData = await usersRes.json()
      setUsers(usersData.users || [])

      // Fetch articles (get first user's articles as example)
      let articlesData = { articles: [] }
      if (usersData.users && usersData.users.length > 0) {
        const articlesRes = await fetch(`/api/articles?userId=${usersData.users[0].id}`)
        articlesData = await articlesRes.json()
        setArticles(articlesData.articles || [])
      }

      // Fetch payments
      const paymentsRes = await fetch('/api/payments')
      const paymentsData = await paymentsRes.json()
      setPayments(paymentsData.payments || [])

      // Calculate detailed stats
      const totalUsers = usersData.users?.length || 0
      const totalRevenue = paymentsData.payments?.reduce((sum: number, p: Payment) => 
        p.status === 'completed' ? sum + p.amount : sum, 0) || 0

      // Calculate users by plan
      const usersByPlan = {
        'Por Artigo': 0,
        'Profissional': 0,
        'Institucional': 0,
        'Administrador': 0,
      }
      
      usersData.users?.forEach((user: User) => {
        usersByPlan[user.plan as keyof typeof usersByPlan]++
      })

      // Calculate revenue by plan type
      const revenueByPlan = {
        'per-article': 0,
        'monthly': 0,
        'annual': 0,
      }
      
      paymentsData.payments?.forEach((payment: Payment) => {
        if (payment.status === 'completed') {
          revenueByPlan[payment.planType as keyof typeof revenueByPlan] += payment.amount
        }
      })

      // Calculate active users (logged in last 30 days)
      const thirtyDaysAgo = new Date()
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
      const activeUsers = usersData.users?.filter((user: User) => {
        if (!user.lastLoginAt) return false
        return new Date(user.lastLoginAt) > thirtyDaysAgo
      }).length || 0

      // Calculate new users today
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const newUsersToday = usersData.users?.filter((user: User) => {
        return new Date(user.createdAt) >= today
      }).length || 0
      
      setStats({
        totalUsers,
        totalArticles: articlesData?.articles?.length || 0,
        totalRevenue,
        completedArticles: articlesData?.articles?.filter((a: Article) => a.status === 'completed').length || 0,
        usersByPlan,
        revenueByPlan,
        activeUsers,
        newUsersToday,
      })

    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  // Verificar se usuário é admin
  useEffect(() => {
    const checkAdminAccess = async () => {
      try {
        const response = await fetch('/api/auth/me')
        if (response.ok) {
          const data = await response.json()
          if (data.user?.role === 'admin') {
            setIsAdmin(true)
            fetchData()
          } else {
            setIsAdmin(false)
          }
        } else {
          setIsAdmin(false)
        }
      } catch (error) {
        console.error('Erro ao verificar acesso admin:', error)
        setIsAdmin(false)
      }
    }

    checkAdminAccess()
  }, [])

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800'
      case 'generating':
        return 'bg-blue-100 text-blue-800'
      case 'pending':
        return 'bg-yellow-100 text-yellow-800'
      case 'failed':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR')
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(amount)
  }

  // Verificar se usuário não é admin
  if (isAdmin === false) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center">
            <div className="flex justify-center mb-4">
              <AlertTriangle className="h-12 w-12 text-red-500" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Acesso Negado</h2>
            <p className="text-gray-600 mb-6">
              Você não tem permissão para acessar o painel administrativo.
            </p>
            <Button onClick={() => router.push('/dashboard')}>
              Voltar ao Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <RefreshCw className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto py-8 px-4">
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Painel Administrativo</h1>
              <p className="text-gray-600 mt-2">Gerencie usuários, artigos e pagamentos</p>
            </div>
            <Button onClick={fetchData} className="flex items-center gap-2">
              <RefreshCw className="h-4 w-4" />
              Atualizar
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <Users className="h-8 w-8 text-blue-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Total Usuários</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.totalUsers}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <Shield className="h-8 w-8 text-green-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Usuários Ativos</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.activeUsers}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <CreditCard className="h-8 w-8 text-purple-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Receita Total</p>
                  <p className="text-2xl font-bold text-gray-900">{formatCurrency(stats.totalRevenue)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <FileText className="h-8 w-8 text-orange-600" />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-500">Novos Hoje</p>
                  <p className="text-2xl font-bold text-gray-900">{stats.newUsersToday}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Additional Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <Card>
            <CardHeader>
              <CardTitle>Distribuição por Plano</CardTitle>
              <CardDescription>Usuários cadastrados por tipo de plano</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {Object.entries(stats.usersByPlan).map(([plan, count]) => (
                  <div key={plan} className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-600">{plan}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-bold text-gray-900">{count as number}</span>
                      <span className="text-sm text-gray-500">
                        ({Math.round(((count as number) / stats.totalUsers) * 100 || 0)}%)
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Receita por Tipo de Plano</CardTitle>
              <CardDescription>Valor arrecadado por categoria</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {Object.entries(stats.revenueByPlan).map(([planType, amount]) => {
                  const planName = {
                    'per-article': 'Por Artigo',
                    'monthly': 'Profissional',
                    'annual': 'Institucional'
                  }[planType] || planType
                  
                  return (
                    <div key={planType} className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-600">{planName}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-bold text-gray-900">
                          {formatCurrency(amount as number)}
                        </span>
                        <span className="text-sm text-gray-500">
                          ({Math.round(((amount as number) / stats.totalRevenue) * 100 || 0)}%)
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="users" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="users">Usuários</TabsTrigger>
            <TabsTrigger value="articles">Artigos</TabsTrigger>
            <TabsTrigger value="payments">Pagamentos</TabsTrigger>
          </TabsList>

          <TabsContent value="users">
            <Card>
              <CardHeader>
                <CardTitle>Usuários Cadastrados</CardTitle>
                <CardDescription>
                  Gerencie todos os usuários da plataforma
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Nome</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Plano</TableHead>
                      <TableHead>Artigos</TableHead>
                      <TableHead>Créditos</TableHead>
                      <TableHead>Cadastro</TableHead>
                      <TableHead>Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell className="font-medium">{user.name}</TableCell>
                        <TableCell>{user.email}</TableCell>
                        <TableCell>
                          <Badge variant="secondary">{user.plan}</Badge>
                        </TableCell>
                        <TableCell>
                          {user.articlesUsed}/{user.articlesLimit || '∞'}
                        </TableCell>
                        <TableCell>{user.creditsRemaining}</TableCell>
                        <TableCell>{formatDate(user.createdAt)}</TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button variant="ghost" size="sm">
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm">
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="articles">
            <Card>
              <CardHeader>
                <CardTitle>Artigos Gerados</CardTitle>
                <CardDescription>
                  Visualize todos os artigos criados na plataforma
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Título</TableHead>
                      <TableHead>Autor</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Palavras</TableHead>
                      <TableHead>Criado</TableHead>
                      <TableHead>Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {articles.map((article) => (
                      <TableRow key={article.id}>
                        <TableCell className="font-medium max-w-xs truncate">
                          {article.title}
                        </TableCell>
                        <TableCell>{article.user.name}</TableCell>
                        <TableCell>
                          <Badge className={getStatusColor(article.status)}>
                            {article.status}
                          </Badge>
                        </TableCell>
                        <TableCell>{article.wordCount}</TableCell>
                        <TableCell>{formatDate(article.createdAt)}</TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button variant="ghost" size="sm">
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm">
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="payments">
            <Card>
              <CardHeader>
                <CardTitle>Pagamentos</CardTitle>
                <CardDescription>
                  Acompanhe todos os pagamentos da plataforma
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Cliente</TableHead>
                      <TableHead>Valor</TableHead>
                      <TableHead>Plano</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Data</TableHead>
                      <TableHead>Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {payments.map((payment) => (
                      <TableRow key={payment.id}>
                        <TableCell className="font-medium">{payment.user.name}</TableCell>
                        <TableCell>{formatCurrency(payment.amount)}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{payment.planType}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={getStatusColor(payment.status)}>
                            {payment.status}
                          </Badge>
                        </TableCell>
                        <TableCell>{formatDate(payment.createdAt)}</TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button variant="ghost" size="sm">
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm">
                              <Edit className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
