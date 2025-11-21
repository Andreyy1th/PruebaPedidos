export class CreateOrderItemDto {
  productId: number;
  variantId: number;
  quantity: number;
}

export class CreateOrderDto {
  code?: string; // podemos generarlo si no viene
  customerIdNumber?: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  orderType: string;
  branch: string;
  address?: string;
  pickupDatetime?: string; // la convertimos a Date
  paymentMethod: string;
  items: CreateOrderItemDto[];
}
