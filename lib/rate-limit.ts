interface RateLimitConfig {
  max: number
  windowMs: number
  message?: string
}

interface RateLimitStore {
  [key: string]: {
    count: number
    resetTime: number
  }
}

class RateLimiter {
  private store: RateLimitStore = {}
  private cleanupInterval: NodeJS.Timeout | null = null

  constructor() {
    // Limpar registros expirados a cada hora
    this.cleanupInterval = setInterval(() => {
      this.cleanup()
    }, 60 * 60 * 1000) // 1 hora
  }

  private cleanup() {
    const now = Date.now()
    for (const key in this.store) {
      if (this.store[key].resetTime < now) {
        delete this.store[key]
      }
    }
  }

  check(key: string, config: RateLimitConfig): { allowed: boolean; remaining: number; resetTime: number } {
    const now = Date.now()
    const windowStart = now - config.windowMs

    // Limpar registros antigos para esta chave
    if (!this.store[key] || this.store[key].resetTime < windowStart) {
      this.store[key] = {
        count: 0,
        resetTime: now + config.windowMs
      }
    }

    const record = this.store[key]

    if (record.count >= config.max) {
      return {
        allowed: false,
        remaining: 0,
        resetTime: record.resetTime
      }
    }

    record.count++

    return {
      allowed: true,
      remaining: Math.max(0, config.max - record.count),
      resetTime: record.resetTime
    }
  }

  destroy() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval)
    }
  }
}

// Instância global do rate limiter
export const rateLimiter = new RateLimiter()

/**
 * Middleware de rate limiting para APIs
 */
export function rateLimit(config: RateLimitConfig = {
  max: parseInt(process.env.RATE_LIMIT_MAX || '100'),
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW || '900000') // 15 minutos padrão
}) {
  return function(req: Request) {
    // Obter IP do cliente (simplificado para Vercel)
    const forwarded = req.headers.get('x-forwarded-for')
    const realIp = req.headers.get('x-real-ip')
    const ip = forwarded?.split(',')[0] || realIp || 'unknown'

    // Usar IP como chave para rate limiting
    const key = `rate_limit:${ip}`
    
    const result = rateLimiter.check(key, config)

    if (!result.allowed) {
      return {
        success: false,
        error: config.message || 'Rate limit exceeded',
        remaining: result.remaining,
        resetTime: result.resetTime
      }
    }

    return {
      success: true,
      remaining: result.remaining,
      resetTime: result.resetTime
    }
  }
}

/**
 * Rate limiting específico para autenticação
 */
export const authRateLimit = rateLimit({
  max: 10, // 10 tentativas
  windowMs: 15 * 60 * 1000, // 15 minutos
  message: 'Muitas tentativas de login. Tente novamente em 15 minutos.'
})

/**
 * Rate limiting para geração de artigos científicos
 * IMPORTANTE: Não deve interromper pesquisas científicas
 */
export const articleGenerationRateLimit = rateLimit({
  max: 50, // 50 artigos por hora (mais generoso para pesquisas)
  windowMs: 60 * 60 * 1000, // 1 hora
  message: 'Limite de geração de artigos atingido. Para pesquisas científicas contínuas, entre em contato com o suporte.'
})

/**
 * Rate limiting para usuários premium (sem limites práticos)
 */
export const premiumArticleGenerationRateLimit = rateLimit({
  max: 1000, // Praticamente ilimitado para premium
  windowMs: 60 * 60 * 1000, // 1 hora
  message: 'Contate o suporte para aumentar seu limite de geração.'
})

/**
 * Rate limiting para uploads
 */
export const uploadRateLimit = rateLimit({
  max: 50, // 50 uploads
  windowMs: 60 * 60 * 1000, // 1 hora
  message: 'Limite de uploads atingido. Tente novamente em 1 hora.'
})

/**
 * Rate limiting para APIs públicas
 */
export const publicApiRateLimit = rateLimit({
  max: 100, // 100 requisições
  windowMs: 15 * 60 * 1000, // 15 minutos
  message: 'Limite de requisições atingido. Tente novamente em 15 minutos.'
})
