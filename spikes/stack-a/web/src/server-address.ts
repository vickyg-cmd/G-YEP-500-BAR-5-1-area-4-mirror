function readServerAddress(): string {
  const address = import.meta.env.VITE_SERVER_ADDRESS
  if (!address) {
    throw new Error('VITE_SERVER_ADDRESS is not set')
  }
  return address
}

export const serverAddress = readServerAddress()
