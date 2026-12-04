import { OrderEntity } from "./order.entity";
import { OrderDetailEntity } from "./order-detail.entity";
import { QueryOptions } from "../common";

export type DriverAssignmentMode = 'ADMIN_ONLY' | 'DRIVER_SELF_CLAIM' | 'BOTH';

export interface OrderRepository {
    getOrders(cmp_uuid: string, options?: QueryOptions): Promise<OrderEntity[] | null>;
    getOrdersAndCount(cmp_uuid: string, options?: QueryOptions): Promise<{ count: number; rows: OrderEntity[] } | null>;
    findOrderById(cmp_uuid: string, ord_uuid: string, options?: QueryOptions): Promise<OrderEntity | null>;
    getNextOrderNumber(cmp_uuid: string, options?: QueryOptions): Promise<number>;
    getCreditOrdersByCustomer(cmp_uuid: string, cus_uuid: string, options?: QueryOptions): Promise<OrderEntity[]>;
    createOrder(order: OrderEntity, options?: QueryOptions): Promise<OrderEntity | null>;
    updateOrder(cmp_uuid: string, ord_uuid: string, order: Partial<OrderEntity>, options?: QueryOptions): Promise<OrderEntity | null>;
    deleteOrder(cmp_uuid: string, ord_uuid: string, options?: QueryOptions): Promise<OrderEntity | null>;
    replaceOrderDetails(cmp_uuid: string, ord_uuid: string, details: OrderDetailEntity[], options?: QueryOptions): Promise<void>;
    claimOrderIfUnassigned(
        cmp_uuid: string,
        ord_uuid: string,
        usr_uuid_driver: string,
        nonClaimableStatuses: string[],
        options?: QueryOptions
    ): Promise<number>;
    releaseOrderByDriver(
        cmp_uuid: string,
        ord_uuid: string,
        usr_uuid_driver: string,
        nonReleasableStatuses: string[],
        options?: QueryOptions
    ): Promise<number>;
}
