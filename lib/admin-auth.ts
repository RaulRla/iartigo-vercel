import { NextRequest } from 'next/server'
import jwt from 'jsonwebtoken'
import { UserService } from '@/lib/services/user.service'

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key'

interface DecodedToken {
  userId: string
  email: string
  name: string
  plan: string
  iat?: number
  exp?: number
}

/**
 * Verifica se o usuário está autenticado e é administrador
 */
export async function requireAdmin(request: NextRequest) {
  try {
    // Obter token do cookie
    const token = request.cookies.get('token')?.value
    
    if (!token) {
      return {
        isAdmin: false,
        error: 'Token de autenticação não encontrado',
        status: 401
      }
    }

    // Verificar e decodificar token
    const decoded = jwt.verify(token, JWT_SECRET) as DecodedToken
    
    if (!decoded.userId) {
      return {
        isAdmin: false,
        error: 'Token inválido',
        status: 401
      }
    }

    // Buscar usuário no banco de dados
    const user = await UserService.getById(decoded.userId)
    
    if (!user) {
      return {
        isAdmin: false,
        error: 'Usuário não encontrado',
        status: 401
      }
    }

    // Verificar se é administrador
    if (user.role !== 'admin') {
      return {
        isAdmin: false,
        error: 'Acesso negado. Permissão de administrador necessária',
        status: 403
      }
    }

    return {
      isAdmin: true,
      user,
      status: 200
    }
  } catch (error) {
    console.error('Erro na verificação de admin:', error)
    
    if (error instanceof jwt.JsonWebTokenError) {
      return {
        isAdmin: false,
        error: 'Token inválido ou expirado',
        status: 401
      }
    }
    
    return {
      isAdmin: false,
      error: 'Erro interno do servidor',
      status: 500
    }
  }
}

/**
 * Middleware para proteger rotas administrativas
 */
export async function adminMiddleware(request: NextRequest) {
  const authResult = await requireAdmin(request)
  
  if (!authResult.isAdmin) {
    return {
      success: false,
      error: authResult.error,
      status: authResult.status
    }
  }

  return {
    success: true,
    user: authResult.user
  }
}

/**
 * Verifica se o usuário atual é administrador (para uso em componentes)
 */
export async function isUserAdmin(request: NextRequest): Promise<boolean> {
  const authResult = await requireAdmin(request)
  return authResult.isAdmin
}
