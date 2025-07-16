'use server';

import { z } from 'zod';

// Schema untuk data klien, sekarang dengan ID.
export const clientSchema = z.object({
  id: z.string().optional(), // ID akan dibuat di server
  name: z.string().min(2, { message: "Company name must be at least 2 characters." }),
  email: z.string().email({ message: "Invalid email address." }).optional().or(z.literal('')),
  phone: z.string().optional(),
  address: z.string().optional(),
});

export type Client = z.infer<typeof clientSchema> & { id: string };

// Simulasi database di memori server
let clients: Client[] = [];
let nextId = 1;

// Server Action untuk mendapatkan semua klien
export async function getClients(): Promise<Client[]> {
  // Dalam aplikasi nyata, ini akan mengambil data dari database.
  return clients;
}

// Server Action untuk menambahkan klien baru
export async function addClient(clientData: z.infer<typeof clientSchema>): Promise<Client> {
  const newClient: Client = {
    ...clientData,
    id: (nextId++).toString(),
  };
  clients.push(newClient);
  // Dalam aplikasi nyata, ini akan menyimpan data ke database.
  return newClient;
}

// Server Action untuk memperbarui klien yang ada
export async function updateClient(id: string, clientData: Partial<Client>): Promise<Client | null> {
    const clientIndex = clients.findIndex(c => c.id === id);
    if (clientIndex === -1) {
        return null;
    }
    const updatedClient = { ...clients[clientIndex], ...clientData };
    clients[clientIndex] = updatedClient;
    // Dalam aplikasi nyata, ini akan memperbarui data di database.
    return updatedClient;
}

// Server Action untuk menghapus klien
export async function deleteClient(id: string): Promise<boolean> {
    const initialLength = clients.length;
    clients = clients.filter(c => c.id !== id);
    // Dalam aplikasi nyata, ini akan menghapus data dari database.
    return clients.length < initialLength;
}
