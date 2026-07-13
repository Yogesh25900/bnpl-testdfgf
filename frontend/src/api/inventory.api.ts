import client from './client';

export type InventoryStatus = 'active' | 'draft' | 'out_of_stock' | 'archived';

export type EmiPlan = {
  termMonths: 3 | 6 | 9 | 12;
  interestRate: number;
};

export type InventoryItem = {
  id: string;
  name: string;
  sku: string;
  price: number;
  quantity: number;
  status: InventoryStatus;
  vendor: string;
  category: string;
  imageUrl: string | null;
  emiPlans: EmiPlan[];
  features: string[];
  updatedAt: string;
};

export type InventoryListResponse = {
  data: any[];
  total: number;
  limit: number;
  offset: number;
};

export type InventoryUpsertPayload = {
  name: string;
  sku: string;
  price: number;
  quantity: number;
  status?: InventoryStatus;
  vendor: string;
  category: string;
  image_url?: string;
  emiPlans: EmiPlan[];
  features: string[];
};

const mapItem = (raw: any): InventoryItem => {
  return {
    id: raw.id,
    name: raw.name,
    sku: raw.sku,
    price: Number(raw.price),
    quantity: Number(raw.quantity),
    status: raw.status,
    vendor: raw.vendor,
    category: raw.category,
    imageUrl: raw.image_url ?? raw.imageUrl ?? null,
    emiPlans: raw.emiPlans || raw.emi_plans || [],
    features: raw.features || [],
    updatedAt: raw.updated_at || raw.updatedAt || new Date().toISOString(),
  };
};

export const inventoryApi = {
  getById: async (id: string) => {
    const response = await client.get(`/inventory/${id}`);
    return mapItem(response.data);
  },

  list: async (params?: {
    search?: string;
    status?: InventoryStatus;
    vendor?: string;
    category?: string;
    limit?: number;
    offset?: number;
  }) => {
    const response = await client.get<InventoryListResponse>('/inventory', { params });
    return {
      ...response.data,
      data: response.data.data.map(mapItem),
    };
  },

  create: async (payload: InventoryUpsertPayload) => {
    const response = await client.post('/inventory', payload);
    return mapItem(response.data);
  },

  update: async (id: string, payload: InventoryUpsertPayload) => {
    const response = await client.put(`/inventory/${id}`, payload);
    return mapItem(response.data);
  },

  remove: async (id: string) => {
    await client.delete(`/inventory/${id}`);
  },

  /** Upload a product image; returns the stored path to save on the item. */
  uploadImage: async (file: File) => {
    const formData = new FormData();
    formData.append('image', file);

    const response = await client.post('/inventory/image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });

    const payload = response.data?.data ?? response.data;
    return payload.url as string;
  },
};
