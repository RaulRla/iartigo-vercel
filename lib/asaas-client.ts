interface AsaasCustomerData {
  name: string
  email: string
  cpfCnpj?: string
  phone?: string
  mobilePhone?: string
  address?: string
  addressNumber?: string
  complement?: string
  province?: string
  postalCode?: string
  externalReference?: string
}

interface AsaasPaymentData {
  customer: string // ID do cliente no ASAAS
  billingType: 'BOLETO' | 'CREDIT_CARD' | 'PIX' | 'UNDEFINED'
  value: number
  dueDate: string // YYYY-MM-DD
  description?: string
  externalReference?: string
  installmentCount?: number
  totalValue?: number
  creditCard?: {
    holderName: string
    number: string
    expiryMonth: string
    expiryYear: string
    ccv: string
  }
  creditCardHolderInfo?: {
    name: string
    email: string
    cpfCnpj: string
    postalCode: string
    addressNumber: string
    phone: string
  }
}

interface AsaasPaymentResponse {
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
  transactionReceiptUrl?: string
  invoiceNumber: string
  externalReference?: string
  description?: string
  pix?: {
    encodedImage: string
    payload: string
    expirationDate: string
  }
}

interface AsaasCustomerResponse {
  id: string
  name: string
  email: string
  phone?: string
  mobilePhone?: string
  address?: string
  addressNumber?: string
  complement?: string
  province?: string
  postalCode?: string
  cpfCnpj?: string
  externalReference?: string
}

class AsaasClient {
  private apiKey: string
  private apiUrl: string
  private environment: string

  constructor() {
    this.apiKey = process.env.ASAAS_API_KEY || ""
    this.apiUrl = process.env.ASAAS_API_URL || "https://sandbox.asaas.com/api/v3"
    this.environment = process.env.ASAAS_ENVIRONMENT || "sandbox"

    if (!this.apiKey) {
      throw new Error("ASAAS_API_KEY não configurada")
    }
  }

  /**
   * Criar cliente no ASAAS
   */
  async createCustomer(data: AsaasCustomerData): Promise<AsaasCustomerResponse> {
    try {
      console.log("🔄 Criando cliente ASAAS:", {
        name: data.name,
        email: data.email,
        environment: this.environment
      })

      const response = await fetch(`${this.apiUrl}/customers`, {
        method: "POST",
        headers: {
          access_token: this.apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      })

      if (!response.ok) {
        const errorText = await response.text()
        console.error("❌ Erro ASAAS API (createCustomer):", {
          status: response.status,
          statusText: response.statusText,
          body: errorText,
        })
        throw new Error(`Erro ASAAS: ${response.status} - ${errorText}`)
      }

      const result = await response.json()
      console.log("✅ Cliente criado:", result.id)
      return result

    } catch (error) {
      console.error("💥 Erro ao criar cliente ASAAS:", error)
      throw error
    }
  }

  /**
   * Buscar cliente por email
   */
  async findCustomerByEmail(email: string): Promise<AsaasCustomerResponse | null> {
    try {
      const response = await fetch(`${this.apiUrl}/customers?email=${encodeURIComponent(email)}`, {
        headers: {
          access_token: this.apiKey,
        },
      })

      if (!response.ok) {
        throw new Error(`Erro ao buscar cliente: ${response.status}`)
      }

      const result = await response.json()
      return result.data && result.data.length > 0 ? result.data[0] : null

    } catch (error) {
      console.error("Erro ao buscar cliente ASAAS:", error)
      throw error
    }
  }

  /**
   * Criar pagamento no ASAAS
   */
  async createPayment(data: AsaasPaymentData): Promise<AsaasPaymentResponse> {
    try {
      console.log("🔄 Criando pagamento ASAAS:", {
        customer: data.customer,
        value: data.value,
        billingType: data.billingType,
        environment: this.environment
      })

      const response = await fetch(`${this.apiUrl}/payments`, {
        method: "POST",
        headers: {
          access_token: this.apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      })

      if (!response.ok) {
        const errorText = await response.text()
        console.error("❌ Erro ASAAS API (createPayment):", {
          status: response.status,
          statusText: response.statusText,
          body: errorText,
        })
        throw new Error(`Erro ASAAS: ${response.status} - ${errorText}`)
      }

      const result = await response.json()
      console.log("✅ Pagamento criado:", result.id)
      return result

    } catch (error) {
      console.error("💥 Erro ao criar pagamento ASAAS:", error)
      throw error
    }
  }

  /**
   * Buscar pagamento por ID
   */
  async getPayment(paymentId: string): Promise<AsaasPaymentResponse> {
    try {
      const response = await fetch(`${this.apiUrl}/payments/${paymentId}`, {
        headers: {
          access_token: this.apiKey,
        },
      })

      if (!response.ok) {
        throw new Error(`Erro ao buscar pagamento: ${response.status}`)
      }

      return await response.json()
    } catch (error) {
      console.error("Erro ao buscar pagamento ASAAS:", error)
      throw error
    }
  }

  /**
   * Cancelar pagamento
   */
  async cancelPayment(paymentId: string): Promise<AsaasPaymentResponse> {
    try {
      const response = await fetch(`${this.apiUrl}/payments/${paymentId}`, {
        method: "DELETE",
        headers: {
          access_token: this.apiKey,
        },
      })

      if (!response.ok) {
        throw new Error(`Erro ao cancelar pagamento: ${response.status}`)
      }

      return await response.json()
    } catch (error) {
      console.error("Erro ao cancelar pagamento ASAAS:", error)
      throw error
    }
  }

  /**
   * Buscar pagamentos por cliente
   */
  async getPaymentsByCustomer(customerId: string, limit: number = 10): Promise<AsaasPaymentResponse[]> {
    try {
      const response = await fetch(
        `${this.apiUrl}/payments?customer=${customerId}&limit=${limit}`,
        {
          headers: {
            access_token: this.apiKey,
          },
        }
      )

      if (!response.ok) {
        throw new Error(`Erro ao buscar pagamentos: ${response.status}`)
      }

      const result = await response.json()
      return result.data || []
    } catch (error) {
      console.error("Erro ao buscar pagamentos ASAAS:", error)
      throw error
    }
  }

  /**
   * Criar webhook (apenas para referência - normalmente configurado no painel ASAAS)
   */
  async createWebhook(url: string, events: string[] = ["PAYMENT_RECEIVED", "PAYMENT_OVERDUE"]) {
    try {
      const webhookData = {
        url,
        email: process.env.ASAAS_NOTIFICATION_EMAIL,
        enabled: true,
        interrupted: false,
        authToken: process.env.ASAAS_WEBHOOK_TOKEN,
        events,
      }

      const response = await fetch(`${this.apiUrl}/webhooks`, {
        method: "POST",
        headers: {
          access_token: this.apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(webhookData),
      })

      if (!response.ok) {
        throw new Error(`Erro ao criar webhook: ${response.status}`)
      }

      return await response.json()
    } catch (error) {
      console.error("Erro ao criar webhook ASAAS:", error)
      throw error
    }
  }
}

// Instância global do cliente ASAAS
export const asaasClient = new AsaasClient()
