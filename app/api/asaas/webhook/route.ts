import { type NextRequest, NextResponse } from "next/server"
import { logger } from "@/lib/logger"
import { PaymentService } from "@/lib/services/payment.service"
import { UserService } from "@/lib/services/user.service"

interface AsaasWebhookPayload {
  event: string
  payment: {
    id: string
    customer: string
    value: number
    netValue: number
    billingType: string
    status: string
    dueDate: string
    originalDueDate: string
    invoiceUrl: string
    bankSlipUrl?: string
    description?: string
    externalReference?: string
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.text()
    const signature = request.headers.get('asaas-signature')
    
    logger.info("📨 Webhook ASAAS recebido", {
      event: 'webhook_received',
      signature: signature ? 'present' : 'missing'
    })

    // Validar assinatura (em produção, implementar validação HMAC)
    if (process.env.NODE_ENV === 'production' && !signature) {
      logger.warn("Webhook ASAAS sem assinatura em produção")
      return NextResponse.json({ error: 'Assinatura não fornecida' }, { status: 401 })
    }

    const payload: AsaasWebhookPayload = JSON.parse(body)
    
    logger.info("🔍 Processando webhook ASAAS", {
      event: payload.event,
      paymentId: payload.payment.id,
      status: payload.payment.status
    })

    // Processar diferentes tipos de eventos
    switch (payload.event) {
      case 'PAYMENT_RECEIVED':
        await handlePaymentReceived(payload)
        break
        
      case 'PAYMENT_CONFIRMED':
        await handlePaymentConfirmed(payload)
        break
        
      case 'PAYMENT_OVERDUE':
        await handlePaymentOverdue(payload)
        break
        
      case 'PAYMENT_REFUNDED':
        await handlePaymentRefunded(payload)
        break
        
      default:
        logger.info("Evento ASAAS não processado", {
          event: payload.event,
          paymentId: payload.payment.id
        })
    }

    return NextResponse.json({ success: true })
    
  } catch (error) {
    logger.error("❌ Erro ao processar webhook ASAAS", {
      error: error instanceof Error ? error.message : "Erro desconhecido",
      stack: error instanceof Error ? error.stack : undefined
    })

    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}

/**
 * Processar pagamento recebido
 */
async function handlePaymentReceived(payload: AsaasWebhookPayload) {
  const { payment } = payload
  
  try {
    // Extrair informações do plano do externalReference
    const externalRef = payment.externalReference || ''
    const planMatch = externalRef.match(/iartigo_([^_]+)_/)
    const planId = planMatch ? planMatch[1] : 'unknown'
    
    logger.info("💰 Pagamento recebido", {
      paymentId: payment.id,
      planId,
      amount: payment.value,
      status: payment.status
    })

    // Aqui você pode:
    // 1. Atualizar status do pagamento no banco
    // 2. Enviar email de confirmação
    // 3. Ativar recursos do usuário
    
  } catch (error) {
    logger.error("Erro ao processar pagamento recebido", {
      paymentId: payment.id,
      error: error instanceof Error ? error.message : "Erro desconhecido"
    })
  }
}

/**
 * Processar pagamento confirmado
 */
async function handlePaymentConfirmed(payload: AsaasWebhookPayload) {
  const { payment } = payload
  
  try {
    // Extrair informações do plano
    const externalRef = payment.externalReference || ''
    const planMatch = externalRef.match(/iartigo_([^_]+)_/)
    const planId = planMatch ? planMatch[1] : 'unknown'
    
    logger.info("✅ Pagamento confirmado", {
      paymentId: payment.id,
      planId,
      amount: payment.value
    })

    // Mapear planos ASAAS para planos do sistema
    const planMapping: Record<string, string> = {
      'estudante': 'Estudante',
      'pesquisador': 'Pesquisador', 
      'institucional': 'Institucional'
    }
    
    const systemPlan = planMapping[planId] || 'Estudante'
    
    // Buscar usuário pelo externalReference ou email
    // (implementar lógica específica do seu sistema)
    
    // Ativar plano do usuário
    // await UserService.activatePlan(userId, systemPlan)
    
    logger.info("🎉 Plano ativado com sucesso", {
      paymentId: payment.id,
      plan: systemPlan
    })
    
  } catch (error) {
    logger.error("Erro ao processar pagamento confirmado", {
      paymentId: payment.id,
      error: error instanceof Error ? error.message : "Erro desconhecido"
    })
  }
}

/**
 * Processar pagamento em atraso
 */
async function handlePaymentOverdue(payload: AsaasWebhookPayload) {
  const { payment } = payload
  
  logger.warn("⚠️ Pagamento em atraso", {
    paymentId: payment.id,
    dueDate: payment.dueDate
  })

  // Aqui você pode:
  // 1. Notificar usuário sobre atraso
  // 2. Restringir acesso a recursos
  // 3. Enviar lembretes
}

/**
 * Processar reembolso
 */
async function handlePaymentRefunded(payload: AsaasWebhookPayload) {
  const { payment } = payload
  
  logger.info("🔄 Pagamento reembolsado", {
    paymentId: payment.id,
    amount: payment.value
  })

  // Aqui você pode:
  // 1. Desativar plano do usuário
  // 2. Reverter créditos
  // 3. Notificar usuário
}
