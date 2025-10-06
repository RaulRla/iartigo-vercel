type LogLevel = 'error' | 'warn' | 'info' | 'debug'

interface LogEntry {
  timestamp: string
  level: LogLevel
  message: string
  context?: Record<string, any>
  userId?: string
  requestId?: string
  ip?: string
  userAgent?: string
}

class Logger {
  private level: LogLevel

  constructor() {
    // Definir nível de log baseado em ambiente
    this.level = (process.env.LOG_LEVEL as LogLevel) || 
      (process.env.NODE_ENV === 'production' ? 'info' : 'debug')
  }

  private shouldLog(level: LogLevel): boolean {
    const levels: Record<LogLevel, number> = {
      error: 0,
      warn: 1,
      info: 2,
      debug: 3
    }
    return levels[level] <= levels[this.level]
  }

  private formatLog(level: LogLevel, message: string, context?: Record<string, any>): LogEntry {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      context
    }

    // Adicionar informações de request se disponíveis
    if (typeof window === 'undefined') {
      // Server-side: tentar obter informações do request
      try {
        // Em produção, essas informações viriam do contexto do request
        entry.requestId = this.generateRequestId()
      } catch (error) {
        // Ignorar erros em ambiente de desenvolvimento
      }
    }

    return entry
  }

  private generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  private output(entry: LogEntry) {
    const { timestamp, level, message, context, ...rest } = entry
    
    const logData = {
      timestamp,
      level: level.toUpperCase(),
      message,
      ...(context && { context }),
      ...rest
    }

    // Em produção, enviar para serviço de logging
    if (process.env.NODE_ENV === 'production') {
      // Aqui você pode integrar com Sentry, DataDog, etc.
      console.log(JSON.stringify(logData))
    } else {
      // Em desenvolvimento, log colorido
      const colors = {
        error: '\x1b[31m', // Red
        warn: '\x1b[33m',  // Yellow
        info: '\x1b[36m',  // Cyan
        debug: '\x1b[90m'  // Gray
      }
      
      const reset = '\x1b[0m'
      const levelColor = colors[level] || reset
      
      console.log(
        `${levelColor}[${timestamp}] ${level.toUpperCase()}: ${message}${reset}`,
        context ? context : ''
      )
    }
  }

  error(message: string, context?: Record<string, any>) {
    if (this.shouldLog('error')) {
      const entry = this.formatLog('error', message, context)
      this.output(entry)
      
      // Em produção, enviar erros para serviço de monitoramento
      if (process.env.NODE_ENV === 'production' && process.env.SENTRY_DSN) {
        // Integração com Sentry seria implementada aqui
        // Sentry.captureException(new Error(message), { extra: context })
      }
    }
  }

  warn(message: string, context?: Record<string, any>) {
    if (this.shouldLog('warn')) {
      const entry = this.formatLog('warn', message, context)
      this.output(entry)
    }
  }

  info(message: string, context?: Record<string, any>) {
    if (this.shouldLog('info')) {
      const entry = this.formatLog('info', message, context)
      this.output(entry)
    }
  }

  debug(message: string, context?: Record<string, any>) {
    if (this.shouldLog('debug')) {
      const entry = this.formatLog('debug', message, context)
      this.output(entry)
    }
  }

  // Métodos específicos para diferentes contextos
  apiRequest(method: string, path: string, statusCode: number, duration: number, userId?: string) {
    this.info('API Request', {
      method,
      path,
      statusCode,
      duration,
      userId
    })
  }

  userAction(action: string, userId: string, details?: Record<string, any>) {
    this.info('User Action', {
      action,
      userId,
      ...details
    })
  }

  paymentEvent(event: string, paymentId: string, amount: number, status: string) {
    this.info('Payment Event', {
      event,
      paymentId,
      amount,
      status
    })
  }

  articleGeneration(userId: string, articleId: string, wordCount: number, duration: number) {
    this.info('Article Generated', {
      userId,
      articleId,
      wordCount,
      duration
    })
  }

  securityEvent(event: string, userId?: string, ip?: string, details?: Record<string, any>) {
    this.warn('Security Event', {
      event,
      userId,
      ip,
      ...details
    })
  }
}

// Instância global do logger
export const logger = new Logger()

// Helper para criar logger com contexto
export function createLogger(context: string) {
  return {
    error: (message: string, extra?: Record<string, any>) => 
      logger.error(`[${context}] ${message}`, extra),
    warn: (message: string, extra?: Record<string, any>) => 
      logger.warn(`[${context}] ${message}`, extra),
    info: (message: string, extra?: Record<string, any>) => 
      logger.info(`[${context}] ${message}`, extra),
    debug: (message: string, extra?: Record<string, any>) => 
      logger.debug(`[${context}] ${message}`, extra)
  }
}
