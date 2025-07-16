'use server';

import { z } from 'zod';
import type { Client } from '@/lib/schema';
import { clientFormSchema } from '@/lib/schema';

// Simulasi database di memori server
let clients: Client[] = [];
let nextId = 1;

// Server Action untuk mendapatkan semua klien
export async function getClients(): Promise<Client[]> {
  // Dalam aplikasi nyata, ini akan mengambil data dari database.
  return clients;
}

// Server Action untuk mendapatkan klien berdasarkan ID
export async function getClientById(id: string): Promise<Client | undefined> {
  return clients.find(c => c.id === id);
}

// Server Action untuk menambahkan klien baru
export async function addClient(clientData: z.infer<typeof clientFormSchema>): Promise<Client> {
  const newClient: Client = {
    ...clientData,
    contactPersons: clientData.contactPersons?.filter(p => p.firstName || p.lastName || p.email || p.phone || p.address),
    id: (nextId++).toString(),
  };
  clients.push(newClient);
  // Dalam aplikasi nyata, ini akan menyimpan data ke database.
  return newClient;
}

// Server Action untuk memperbarui klien yang ada
export async function updateClient(id: string, clientData: Partial<Omit<Client, 'id'>>): Promise<Client | null> {
    const clientIndex = clients.findIndex(c => c.id === id);
    if (clientIndex === -1) {
        return null;
    }
    const updatedClient = { 
      ...clients[clientIndex], 
      ...clientData,
      contactPersons: clientData.contactPersons?.filter(p => p.firstName || p.lastName || p.email || p.phone || p.address),
    };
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
