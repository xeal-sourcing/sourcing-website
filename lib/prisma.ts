import { PrismaClient } from '@prisma/client'

let prismaInstance: PrismaClient

if (process.env.NODE_ENV === 'production') {
  prismaInstance = new PrismaClient()
} else {
  if (!global.prismaInstance) {
    global.prismaInstance = new PrismaClient()
  }
  prismaInstance = global.prismaInstance
}

export const prisma = prismaInstance

declare global {
  var prismaInstance: PrismaClient | undefined
}
