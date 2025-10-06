import { type NextRequest, NextResponse } from "next/server"
import { asaasClient } from "@/lib/asaas-client"
import { logger } from "@/lib/logger"

export async function POST(request: NextRequest) {
  try {
    logger.info("📨 Nova requisição de pagamento ASAAS")

    const body = await request.json()

    // Validar dados obrigatórios
    const { plan_id, customer, billing_type = "UNDEFINED" } = body

    if (!plan_id || !customer?.email || !customer?.name) {
      return NextResponse.json(
        {
          success: false,
          error: "Dados obrigatórios não fornecidos",
          required: ["plan_id", "customer.email", "customer.name"],
        },
        { status: 400 },
      )
    }

    // Configuração dos planos mensais
    const plans = {
      "estudante": {
        name: "Estudante",
        price: 29.90,
        description: "iArtigo - Plano Estudante Mensal"
      },
      "pesquisador": {
        name: "Pesquisador",
        price: 99.90,
        description: "iArtigo - Plano Pesquisador Mensal"
      },
      "institucional": {
        name: "Institucional",
        price: 297.00,
        description: "iArtigo - Plano Institucional Mensal"
      },
    }

    const plan = plans[plan_id as keyof typeof plans]
    if (!plan) {
      return NextResponse.json(
        {
          success: false,
          error: "Plano não encontrado",
          available_plans: Object.keys(plans),
        },
        { status: 400 },
      )
    }

    // Buscar ou criar cliente no ASAAS
    let asaasCustomer = await asaasClient.findCustomerByEmail(customer.email)
    
    if (!asaasCustomer) {
      asaasCustomer = await asaasClient.createCustomer({
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        mobilePhone: customer.mobilePhone,
        cpfCnpj: customer.document,
        externalReference: `iartigo_${customer.email}`
      })
    }

    // Calcular data de vencimento (3 dias a partir de hoje)
    const dueDate = new Date()
    dueDate.setDate(dueDate.getDate() + 3)
    const dueDateString = dueDate.toISOString().split('T')[0]

    // Criar pagamento no ASAAS
    const paymentData = {
      customer: asaasCustomer.id,
      billingType: billing_type,
      value: plan.price,
      dueDate: dueDateString,
      description: plan.description,
      externalReference: `iartigo_${plan_id}_${Date.now()}`,
    }

    logger.info("🚀 Enviando para ASAAS API...", {
      customerId: asaasCustomer.id,
      plan: plan.name,
      value: plan.price
    })

    const asaasResponse = await asaasClient.createPayment(paymentData)

    // Preparar resposta
    const response = {
      success: true,
      payment_id: asaasResponse.id,
      customer_id: asaasCustomer.id,
      status: asaasResponse.status,
      amount: asaasResponse.value,
      plan_name: plan.name,
      description: plan.description,
      invoice_url: asaasResponse.invoiceUrl,
      bank_slip_url: asaasResponse.bankSlipUrl,
      pix_qr_code: asaasResponse.pix?.encodedImage,
      pix_payload: asaasResponse.pix?.payload,
      due_date: asaasResponse.dueDate,
    }

    logger.info("✅ Pagamento ASAAS criado com sucesso", {
      paymentId: asaasResponse.id,
      status: asaasResponse.status
    })

    return NextResponse.json(response)
    
  } catch (error) {
    logger.error("❌ Erro na API de pagamento ASAAS", {
      error: error instanceof Error ? error.message : "Erro desconhecido",
      stack: error instanceof Error ? error.stack : undefined
    })

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Erro interno do servidor",
        timestamp: new Date().toISOString(),
      },
      { status: 500 },
    )
  }
}
