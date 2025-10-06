const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

const prisma = new PrismaClient()

async function createAdminUser() {
  try {
    console.log('🔄 Criando usuário administrador...')
    
    // Verificar se já existe um usuário admin
    const existingAdmin = await prisma.user.findFirst({
      where: {
        role: 'admin'
      }
    })
    
    if (existingAdmin) {
      console.log('⚠️  Já existe um usuário administrador no sistema:')
      console.log(`   Email: ${existingAdmin.email}`)
      console.log(`   Nome: ${existingAdmin.name}`)
      return
    }
    
    // Dados do usuário admin
    const adminData = {
      email: 'admin@iartigo.com',
      password: await bcrypt.hash('admin123', 12),
      name: 'Administrador IArtigo',
      role: 'admin',
      institution: 'IArtigo',
      country: 'Brasil',
      plan: 'Administrador',
      planType: 'admin',
      creditsRemaining: 999,
      articlesLimit: null,
      isEmailVerified: true
    }
    
    // Criar usuário admin
    const adminUser = await prisma.user.create({
      data: adminData
    })
    
    console.log('✅ Usuário administrador criado com sucesso!')
    console.log(`   Email: ${adminUser.email}`)
    console.log(`   Nome: ${adminUser.name}`)
    console.log(`   Senha: admin123`)
    console.log('')
    console.log('⚠️  IMPORTANTE: Altere a senha após o primeiro login!')
    
  } catch (error) {
    console.error('❌ Erro ao criar usuário administrador:', error)
  } finally {
    await prisma.$disconnect()
  }
}

createAdminUser()
