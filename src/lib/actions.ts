'use server';

import { z } from 'zod';
import type { Client } from '@/lib/schema';
import { clientFormSchema } from '@/lib/schema';

// Simulasi database di memori server
let clients: Client[] = [];
let nextId = 1;

// Helper function to filter out empty contact persons
const filterEmptyContactPersons = (contactPersons: any[] | undefined) => {
  if (!contactPersons) return [];
  return contactPersons.filter(p => p.firstName || p.lastName || p.email || p.phone || p.address || p.occupation);
};

// Server Action untuk mendapatkan semua klien
export async function getClients(): Promise<Client[]> {
  // Dalam aplikasi nyata, ini akan mengambil data dari database.
  return JSON.parse(JSON.stringify(clients));
}

// Server Action untuk mendapatkan klien berdasarkan ID
export async function getClientById(id: string): Promise<Client | undefined> {
  const client = clients.find(c => c.id === id);
  if (!client) return undefined;
  return JSON.parse(JSON.stringify(client));
}

// Server Action untuk menambahkan klien baru
export async function addClient(clientData: z.infer<typeof clientFormSchema>): Promise<Client> {
  const newClient: Client = {
    ...clientData,
    contactPersons: filterEmptyContactPersons(clientData.contactPersons),
    id: (nextId++).toString(),
  };
  clients.push(newClient);
  // Dalam aplikasi nyata, ini akan menyimpan data ke database.
  return JSON.parse(JSON.stringify(newClient));
}

// Server Action untuk memperbarui klien yang ada
export async function updateClient(id: string, clientData: z.infer<typeof clientFormSchema>): Promise<Client | null> {
    const clientIndex = clients.findIndex(c => c.id === id);
    if (clientIndex === -1) {
        return null;
    }
    const updatedClient = { 
      ...clients[clientIndex], 
      ...clientData,
      contactPersons: filterEmptyContactPersons(clientData.contactPersons),
    };
    clients[clientIndex] = updatedClient;
    // Dalam aplikasi nyata, ini akan memperbarui data di database.
    return JSON.parse(JSON.stringify(updatedClient));
}

// Server Action untuk menghapus klien
export async function deleteClient(id: string): Promise<boolean> {
    const initialLength = clients.length;
    clients = clients.filter(c => c.id !== id);
    // Dalam aplikasi nyata, ini akan menghapus data dari database.
    return clients.length < initialLength;
}
