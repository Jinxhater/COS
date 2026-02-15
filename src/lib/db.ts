import { PrismaClient } from '@prisma/client'

// In-memory store for Vercel/serverless environments
export interface Dream {
  id: string
  title: string
  description: string
  mood?: string | null
  interpretation?: string | null
  imageUrl?: string | null
  imagePrompt?: string | null
  audioUrl?: string | null
  isFavorite: boolean
  starredAt?: Date | null
  createdAt: Date
  updatedAt: Date
}

// Check if we're in a serverless environment (Vercel)
const isServerless = process.env.VERCEL === '1'

// In-memory database for Vercel
let memoryDb: Dream[] = []
let prismaInstance: PrismaClient | null = null

function getPrismaClient(): PrismaClient | null {
  if (isServerless) return null
  if (!prismaInstance) {
    try {
      prismaInstance = new PrismaClient()
    } catch (e) {
      console.log('Prisma not available, using in-memory database')
      return null
    }
  }
  return prismaInstance
}

export const db = {
  dream: {
    create: async (data: { data: Omit<Dream, 'id' | 'createdAt' | 'updatedAt'> }) => {
      const prisma = getPrismaClient()
      if (prisma) {
        return prisma.dream.create(data as any)
      }
      const dream: Dream = {
        id: `dream_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        ...data.data,
        createdAt: new Date(),
        updatedAt: new Date(),
      }
      memoryDb.push(dream)
      return dream
    },
    findMany: async (options?: { orderBy?: { createdAt: 'desc' | 'asc' }, skip?: number, take?: number }) => {
      const prisma = getPrismaClient()
      if (prisma) {
        return prisma.dream.findMany(options as any)
      }
      let result = [...memoryDb]
      if (options?.orderBy?.createdAt === 'desc') {
        result.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      }
      const skip = options?.skip || 0
      const take = options?.take || result.length
      return result.slice(skip, skip + take)
    },
    findUnique: async (options: { where: { id: string } }) => {
      const prisma = getPrismaClient()
      if (prisma) {
        return prisma.dream.findUnique(options as any)
      }
      return memoryDb.find(d => d.id === options.where.id) || null
    },
    update: async (options: { where: { id: string }, data: Partial<Dream> }) => {
      const prisma = getPrismaClient()
      if (prisma) {
        return prisma.dream.update(options as any)
      }
      const index = memoryDb.findIndex(d => d.id === options.where.id)
      if (index === -1) throw new Error('Dream not found')
      memoryDb[index] = { ...memoryDb[index], ...options.data, updatedAt: new Date() }
      return memoryDb[index]
    },
    delete: async (options: { where: { id: string } }) => {
      const prisma = getPrismaClient()
      if (prisma) {
        return prisma.dream.delete(options as any)
      }
      const index = memoryDb.findIndex(d => d.id === options.where.id)
      if (index === -1) throw new Error('Dream not found')
      const deleted = memoryDb[index]
      memoryDb.splice(index, 1)
      return deleted
    },
  }
}

export default db
